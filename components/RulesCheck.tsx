"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc, type DocumentReference } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type CheckKey = "role" | "trip" | "handover";
type CheckResults = Partial<Record<CheckKey, string>>;

export default function RulesCheck() {
  const [user, setUser] = useState<User | null>(null);
  const [results, setResults] = useState<CheckResults>({});

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setResults({});
      }),
    [],
  );

  async function checkDocument(key: CheckKey, reference: DocumentReference) {
    setResults((current) => ({ ...current, [key]: "Checking..." }));

    try {
      await getDoc(reference);
      setResults((current) => ({ ...current, [key]: "Allowed" }));
    } catch (error) {
      const code =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : "unknown";
      const result =
        code === "permission-denied" ? "Denied" : `Error: ${code}`;
      setResults((current) => ({ ...current, [key]: result }));
    }
  }

  if (!user) {
    return null;
  }

  const checks: {
    key: CheckKey;
    label: string;
    reference: DocumentReference;
  }[] = [
    { key: "role", label: "Read my role", reference: doc(db, "users", user.uid) },
    { key: "trip", label: "Read trip", reference: doc(db, "trips", "trip1") },
    {
      key: "handover",
      label: "Read handover code",
      reference: doc(db, "trips", "trip1", "private", "handover"),
    },
  ];

  return (
    <section className="rounded-2xl border border-[#f0e5d9] bg-white p-4 shadow-[0_8px_24px_rgba(74,49,26,0.07)]">
      <h2 className="text-sm font-semibold text-[#342a22]">
        Rules check (temporary)
      </h2>
      <div className="mt-3 space-y-3">
        {checks.map(({ key, label, reference }) => {
          const result = results[key];
          const resultColor =
            result === "Denied" || result?.startsWith("Error:")
              ? "text-[#a33f32]"
              : result === "Allowed"
                ? "text-[#4c7049]"
                : "text-[#897969]";

          return (
            <div key={key}>
              <button
                type="button"
                onClick={() => checkDocument(key, reference)}
                disabled={result === "Checking..."}
                className="rounded-lg border border-[#b39b82] bg-transparent px-3 py-1.5 text-xs font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451] disabled:cursor-wait disabled:opacity-60"
              >
                {label}
              </button>
              {result && (
                <p
                  aria-live="polite"
                  className={`mt-1 text-xs ${resultColor}`}
                >
                  {result}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}