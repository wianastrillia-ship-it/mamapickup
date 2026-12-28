"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { doc, updateDoc } from "firebase/firestore";
import AuthButton from "@/components/AuthButton";
import { auth, db } from "@/lib/firebase";
import { useMyTrip } from "@/lib/useMyTrip";

const Scanner = dynamic(
  () =>
    import("@yudiel/react-qr-scanner").then((module) => module.Scanner),
  { ssr: false },
);

const statusLabels: Record<string, string> = {
  picked_up: "Picked up from school",
  on_the_way: "On the way",
  arrived: "Arrived at home",
  handed_over: "Handed over",
};

export default function DriverPage() {
  const { state, role, trip } = useMyTrip();
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [handoverError, setHandoverError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const cleanedCode = code.replace(/[\s-]/g, "").toUpperCase();

  async function advanceTripStatus() {
    if (!trip) {
      return;
    }

    const nextStatus =
      trip.status === "picked_up"
        ? "on_the_way"
        : trip.status === "on_the_way"
          ? "arrived"
          : null;

    if (!nextStatus) {
      return;
    }

    setStatusUpdateError("");
    setIsUpdatingStatus(true);

    try {
      await updateDoc(doc(db, "trips", trip.id), { status: nextStatus });
    } catch {
      setStatusUpdateError("Could not update the status. Please try again.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function confirmHandover() {
    if (!trip || trip.status !== "arrived" || cleanedCode.length !== 8) {
      return;
    }

    setHandoverError("");
    setIsSubmitting(true);

    try {
      const user = auth.currentUser;
      if (!user) {
        setHandoverError("Please sign in again.");
        return;
      }

      const idToken = await user.getIdToken();
      const response = await fetch("/api/handover/confirm", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tripId: trip.id, code: cleanedCode }),
      });

      const result: unknown = await response.json();
      if (
        response.ok &&
        typeof result === "object" &&
        result !== null &&
        "ok" in result &&
        result.ok === true
      ) {
        return;
      }

      const errorCode =
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        typeof result.error === "string"
          ? result.error
          : "";
      const attemptsLeft =
        typeof result === "object" &&
        result !== null &&
        "attemptsLeft" in result &&
        typeof result.attemptsLeft === "number"
          ? result.attemptsLeft
          : undefined;

      setHandoverError(
        errorCode === "wrong_code"
          ? `That code does not match. Do not hand over the child.${attemptsLeft === undefined ? "" : ` ${attemptsLeft} attempts left.`}`
          : errorCode === "too_many_attempts"
            ? "Too many wrong attempts. This code is locked. Do not hand over the child."
            : errorCode === "code_expired"
              ? "This code has expired. Ask the parent for a new one."
              : errorCode === "not_arrived"
                ? "Mark the trip as arrived first."
                : errorCode === "already_used"
                  ? "This code was already used."
                  : errorCode === "not_signed_in"
                    ? "Please sign in again."
                    : "Something went wrong. Try again.",
      );
    } catch {
      setHandoverError("Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fff9f2] px-5 py-8 text-[#342a22] sm:py-12">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <p className="rounded-xl border border-[#f1dfca] bg-[#fff1df] px-4 py-3 text-center text-xs font-medium leading-relaxed text-[#765b40]">
          Prototype concept. All data shown is sample data.
        </p>

        <header className="space-y-2 px-1">
          <h1 className="text-3xl font-semibold tracking-tight text-[#342a22]">
            Driver view
          </h1>
          {state === "ready" && role === "driver" && trip && (
            <div>
              <p className="text-lg font-medium text-[#493a2e]">
                {trip.childName}
              </p>
              <p className="mt-1 text-sm text-[#897969]">
                {trip.destination}
              </p>
              <div className="mt-3 text-sm text-[#897969]">
                <p className="font-medium text-[#493a2e]">Receiver</p>
                <p>{trip.receiverName}</p>
                <p>{trip.receiverPhoneHint}</p>
              </div>
              <p className="mt-3 text-sm font-medium text-[#765b40]">
                {statusLabels[trip.status] ?? "Unknown trip status"}
              </p>
            </div>
          )}
        </header>

        {state === "loading" && <p className="px-1">Loading...</p>}

        {state === "signed-out" && (
          <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
            <p>Sign in as a driver to use this screen.</p>
            <div className="mt-4">
              <AuthButton />
            </div>
          </section>
        )}

        {(state === "no-role" ||
          (state === "ready" && role !== "driver")) && (
          <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
            <p>This page is for approved drivers.</p>
            <Link
              href="/apply"
              className="mt-4 inline-block text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
            >
              Apply as a partner
            </Link>
            <div className="mt-4">
              <AuthButton />
            </div>
          </section>
        )}

        {state === "no-trip" && <p className="px-1">No trip found.</p>}

        {state === "error" && (
          <p className="px-1">Something went wrong. Please try again.</p>
        )}

        {state === "ready" && role === "driver" && trip && (
          <section
            aria-labelledby="trip-status-heading"
            className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
          >
            <h2
              id="trip-status-heading"
              className="text-lg font-semibold text-[#342a22]"
            >
              Trip status
            </h2>
            <p className="mt-4 text-sm font-medium text-[#765b40]">
              {statusLabels[trip.status] ?? "Unknown trip status"}
            </p>
            {(trip.status === "picked_up" || trip.status === "on_the_way") && (
              <button
                type="button"
                onClick={advanceTripStatus}
                disabled={isUpdatingStatus}
                className="mt-5 w-full rounded-2xl bg-[#9a7451] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#805d3d] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#d7cabb] disabled:text-[#fffdfb]"
              >
                {trip.status === "picked_up"
                  ? "Mark as: On the way"
                  : "Mark as: Arrived at home"}
              </button>
            )}
            {statusUpdateError &&
              (trip.status === "picked_up" || trip.status === "on_the_way") && (
                <p role="alert" className="mt-4 text-sm text-[#a33f32]">
                  {statusUpdateError}
                </p>
              )}
          </section>
        )}

        {state === "ready" && role === "driver" && trip && (
          <section
            aria-labelledby={
              trip.status === "handed_over" ? undefined : "handover-heading"
            }
            aria-label={
              trip.status === "handed_over" ? "Handover recorded" : undefined
            }
            className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
          >
            {trip.status === "handed_over" ? (
              <div className="flex flex-col items-center py-5 text-center">
                <span
                  aria-hidden="true"
                  className="flex size-14 items-center justify-center rounded-full bg-[#edf4eb] text-2xl font-semibold text-[#4c7049]"
                >
                  ✓
                </span>
                <p className="mt-4 text-lg font-semibold text-[#4c7049]">
                  Handover recorded
                </p>
              </div>
            ) : (
              <>
                <h2
                  id="handover-heading"
                  className="text-lg font-semibold text-[#342a22]"
                >
                  Confirm handover
                </h2>
                {trip.status !== "arrived" && (
                  <p className="mt-4 text-sm leading-relaxed text-[#897969]">
                    Handover is available once the trip status is Arrived.
                  </p>
                )}
                {trip.status === "arrived" && !scanning && (
                  <button
                    type="button"
                    onClick={() => {
                      setHandoverError("");
                      setScanning(true);
                    }}
                    className="mt-4 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm font-semibold text-[#765b40] transition hover:bg-[#f4ede4] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2"
                  >
                    Scan QR code
                  </button>
                )}
                {trip.status === "arrived" && scanning && (
                  <div className="mt-4">
                    <div className="overflow-hidden rounded-2xl bg-black">
                      <Scanner
                        formats={["qr_code"]}
                        constraints={{ facingMode: "environment" }}
                        styles={{
                          container: { width: "100%", height: "16rem" },
                          video: {
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          },
                        }}
                        onScan={(codes) => {
                          const rawValue = codes[0]?.rawValue;
                          if (rawValue) {
                            setCode(rawValue.trim());
                            setHandoverError("");
                            setScanning(false);
                          }
                        }}
                        onError={() => {
                          setScanning(false);
                          setHandoverError(
                            "Camera is not available. Enter the code manually.",
                          );
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setScanning(false)}
                      className="mt-3 w-full rounded-2xl border border-[#e5d8ca] px-4 py-3 text-sm font-semibold text-[#765b40] transition hover:bg-[#faf6f1] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <label
                  htmlFor="handover-code"
                  className="mt-4 block text-sm leading-relaxed text-[#897969]"
                >
                  Enter the code from the adult receiving the child
                </label>
                <input
                  id="handover-code"
                  type="text"
                  inputMode="text"
                  autoComplete="one-time-code"
                  value={code}
                  disabled={trip.status !== "arrived" || isSubmitting}
                  onChange={(event) => {
                    setCode(event.target.value);
                    setHandoverError("");
                  }}
                  aria-describedby={
                    handoverError ? "handover-feedback" : undefined
                  }
                  aria-invalid={Boolean(handoverError)}
                  className="mt-4 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-4 text-center text-3xl font-bold tracking-[0.6em] text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20 disabled:cursor-not-allowed disabled:opacity-60"
                />
                {handoverError && (
                  <p
                    id="handover-feedback"
                    role="alert"
                    className="mt-4 text-sm leading-relaxed text-[#a33f32]"
                  >
                    {handoverError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={confirmHandover}
                  disabled={
                    trip.status !== "arrived" ||
                    cleanedCode.length !== 8 ||
                    isSubmitting
                  }
                  className="mt-5 w-full rounded-2xl bg-[#9a7451] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#805d3d] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#d7cabb] disabled:text-[#fffdfb]"
                >
                  Confirm handover
                </button>
              </>
            )}
          </section>
        )}

        {(state !== "loading" &&
          state !== "signed-out" &&
          state !== "no-role" &&
          state !== "no-trip" &&
          state !== "error" &&
          !(
            (state === "ready" && role === "parent") ||
            (state === "ready" && role === "driver" && trip)
          )) && <p className="px-1">Something went wrong. Please try again.</p>}

        <Link
          href="/"
          className="self-center text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
        >
          Back to parent view
        </Link>
      </div>
    </main>
  );
}
