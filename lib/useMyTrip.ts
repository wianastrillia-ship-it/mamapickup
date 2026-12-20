"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";

export type MyTrip = {
  id: string;
  parentId: string;
  driverId: string;
  childName: string;
  school: string;
  destination: string;
  partnerName: string;
  vehicle: string;
  plate: string;
  receiverName: string;
  receiverPhoneHint: string;
  status: string;
};

type TripRole = "parent" | "driver";
type TripState =
  | "loading"
  | "signed-out"
  | "no-role"
  | "no-trip"
  | "ready"
  | "error";

function readString(data: DocumentData, field: keyof Omit<MyTrip, "id">) {
  const value: unknown = data[field];
  if (typeof value !== "string") {
    throw new Error(`Invalid trip field: ${field}`);
  }
  return value;
}

function toMyTrip(id: string, data: DocumentData): MyTrip {
  return {
    id,
    parentId: readString(data, "parentId"),
    driverId: readString(data, "driverId"),
    childName: readString(data, "childName"),
    school: readString(data, "school"),
    destination: readString(data, "destination"),
    partnerName: readString(data, "partnerName"),
    vehicle: readString(data, "vehicle"),
    plate: readString(data, "plate"),
    receiverName: readString(data, "receiverName"),
    receiverPhoneHint: readString(data, "receiverPhoneHint"),
    status: readString(data, "status"),
  };
}

export function useMyTrip() {
  const [state, setState] = useState<TripState>("loading");
  const [role, setRole] = useState<TripRole | null>(null);
  const [trip, setTrip] = useState<MyTrip | null>(null);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let authRevision = 0;
    let unsubscribeTrips: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (user) => {
        const revision = ++authRevision;
        unsubscribeTrips?.();
        unsubscribeTrips = null;
        setRole(null);
        setTrip(null);
        setCode(null);

        if (!user) {
          setState("signed-out");
          return;
        }

        setState("loading");

        const isCurrent = () => active && revision === authRevision;

        void getDoc(doc(db, "users", user.uid))
          .then((userSnapshot) => {
            if (!isCurrent()) {
              return;
            }

            const userRole = userSnapshot.data()?.role;
            if (
              !userSnapshot.exists() ||
              (userRole !== "parent" && userRole !== "driver")
            ) {
              setState("no-role");
              return;
            }

            const currentRole: TripRole = userRole;
            setRole(currentRole);

            const ownerField =
              currentRole === "parent" ? "parentId" : "driverId";
            const tripQuery = query(
              collection(db, "trips"),
              where(ownerField, "==", user.uid),
              limit(1),
            );
            let codeTripId: string | null = null;

            unsubscribeTrips = onSnapshot(
              tripQuery,
              (snapshot) => {
                if (!isCurrent()) {
                  return;
                }

                const tripSnapshot = snapshot.docs[0];
                if (!tripSnapshot) {
                  codeTripId = null;
                  setTrip(null);
                  setCode(null);
                  setState("no-trip");
                  return;
                }

                let currentTrip: MyTrip;
                try {
                  currentTrip = toMyTrip(
                    tripSnapshot.id,
                    tripSnapshot.data(),
                  );
                } catch {
                  setTrip(null);
                  setCode(null);
                  setState("error");
                  return;
                }

                setTrip(currentTrip);
                setState("ready");

                if (currentRole !== "parent") {
                  codeTripId = null;
                  setCode(null);
                  return;
                }

                if (codeTripId === currentTrip.id) {
                  return;
                }

                codeTripId = currentTrip.id;
                setCode(null);
                void getDoc(
                  doc(db, "trips", currentTrip.id, "private", "handover"),
                )
                  .then((handoverSnapshot) => {
                    if (!isCurrent() || codeTripId !== currentTrip.id) {
                      return;
                    }

                    const handoverCode = handoverSnapshot.data()?.code;
                    setCode(
                      typeof handoverCode === "string" ? handoverCode : null,
                    );
                  })
                  .catch(() => {
                    if (isCurrent() && codeTripId === currentTrip.id) {
                      setState("error");
                    }
                  });
              },
              () => {
                if (isCurrent()) {
                  setState("error");
                }
              },
            );
          })
          .catch(() => {
            if (isCurrent()) {
              setState("error");
            }
          });
      },
      () => {
        authRevision += 1;
        unsubscribeTrips?.();
        unsubscribeTrips = null;
        setRole(null);
        setTrip(null);
        setCode(null);
        setState("error");
      },
    );

    return () => {
      active = false;
      authRevision += 1;
      unsubscribeAuth();
      unsubscribeTrips?.();
    };
  }, []);

  return { state, role, trip, code };
}