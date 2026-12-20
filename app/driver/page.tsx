"use client";

import { useState } from "react";
import Link from "next/link";
import { SAMPLE_TRIP } from "@/lib/trip";

const MAX_ATTEMPTS = 3;

export default function DriverPage() {
  const [code, setCode] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [handoverRecorded, setHandoverRecorded] = useState(false);

  const locked = attempts >= MAX_ATTEMPTS;

  function confirmHandover() {
    if (code === SAMPLE_TRIP.handoverCode) {
      setHandoverRecorded(true);
      return;
    }

    setAttempts((currentAttempts) => currentAttempts + 1);
    setCode("");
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
          <div>
            <p className="text-lg font-medium text-[#493a2e]">
              {SAMPLE_TRIP.childName}
            </p>
            <p className="mt-1 text-sm text-[#897969]">
              {SAMPLE_TRIP.destination}
            </p>
          </div>
        </header>

        <section
          aria-labelledby={handoverRecorded ? undefined : "handover-heading"}
          aria-label={handoverRecorded ? "Handover recorded" : undefined}
          className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
        >
          {handoverRecorded ? (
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
              <label
                htmlFor="handover-code"
                className="mt-4 block text-sm leading-relaxed text-[#897969]"
              >
                Enter the code from the adult receiving the child
              </label>
              <input
                id="handover-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                value={code}
                disabled={locked}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 4))
                }
                aria-describedby={attempts > 0 ? "handover-feedback" : undefined}
                aria-invalid={attempts > 0}
                className="mt-4 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-4 text-center text-3xl font-bold tracking-[0.6em] text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
              {attempts > 0 && (
                <div
                  id="handover-feedback"
                  aria-live="polite"
                  className="mt-4 space-y-1 text-sm leading-relaxed text-[#a33f32]"
                >
                  <p>
                    That code does not match. Do not hand over the child.
                  </p>
                  <p>Attempts left: {MAX_ATTEMPTS - attempts}</p>
                  {locked && <p>Too many attempts. Contact support.</p>}
                </div>
              )}
              <button
                type="button"
                onClick={confirmHandover}
                disabled={code.length !== 4 || locked}
                className="mt-5 w-full rounded-2xl bg-[#9a7451] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#805d3d] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#d7cabb] disabled:text-[#fffdfb]"
              >
                Confirm handover
              </button>
            </>
          )}
        </section>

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