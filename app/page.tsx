"use client";

import SafetyActions from "@/components/SafetyActions";
import AuthButton from "@/components/AuthButton";
import { SAMPLE_TRIP } from "@/lib/trip";
import { useMyTrip } from "@/lib/useMyTrip";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

const tripStatuses = [
  "picked_up",
  "on_the_way",
  "arrived",
  "handed_over",
] as const;

const stepLabels = {
  picked_up: "Picked up from school",
  on_the_way: "On the way",
  arrived: "Arrived at home",
  handed_over: "Handed over",
};

export default function Home() {
  const { state, role, trip, code } = useMyTrip();
  const isDemo = state === "signed-out";
  const parentTrip = state === "ready" && role === "parent" ? trip : null;
  const showTrip = isDemo || parentTrip !== null;
  const currentStatusIndex = parentTrip
    ? tripStatuses.findIndex((status) => status === parentTrip.status)
    : -1;
  const steps = isDemo
    ? SAMPLE_TRIP.steps
    : parentTrip
      ? tripStatuses.map((status, index) => ({
          status,
          done: index <= currentStatusIndex,
        }))
      : [];
  const displayCode = isDemo
    ? SAMPLE_TRIP.handoverCode
    : code
      ? `${code.slice(0, 4)}-${code.slice(4, 8)}`
      : null;
  const stateMessage =
    state === "loading"
      ? "Loading..."
      : state === "no-role"
        ? "Your account has no role yet. To drive for Mamapickup, apply as a partner."
        : state === "no-trip"
          ? "No trip is assigned to your account yet."
          : state === "ready" && role === "driver"
            ? "Your account has no role yet. To drive for Mamapickup, apply as a partner."
            : "Something went wrong while loading your trip.";

  return (
    <main className="min-h-screen bg-[#fff9f2] px-5 py-8 pb-32 text-[#342a22] sm:py-12 sm:pb-36">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <p className="rounded-xl border border-[#f1dfca] bg-[#fff1df] px-4 py-3 text-center text-xs font-medium leading-relaxed text-[#765b40]">
          Prototype concept. All data shown is sample data.
        </p>
        <AuthButton />

        {showTrip ? (
          <>
            <header className="space-y-2 px-1">
              <h1 className="text-3xl font-semibold tracking-tight text-[#342a22]">
                Today&apos;s trip
              </h1>
              <div>
                <p className="text-lg font-medium text-[#493a2e]">
                  {isDemo ? SAMPLE_TRIP.childName : parentTrip?.childName}
                </p>
                <p className="mt-1 text-sm text-[#897969]">
                  {isDemo ? SAMPLE_TRIP.school : parentTrip?.school}
                </p>
              </div>
            </header>

            <section
              aria-labelledby="partner-heading"
              className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="partner-heading"
                  className="text-lg font-semibold text-[#342a22]"
                >
                  Your driver partner
                </h2>
                {isDemo && (
                  <span className="shrink-0 rounded-full bg-[#edf4eb] px-3 py-1 text-xs font-semibold text-[#4c7049]">
                    {SAMPLE_TRIP.partner.verifiedLabel}
                  </span>
                )}
              </div>

              <p className="mt-5 text-xl font-semibold text-[#493a2e]">
                {isDemo
                  ? SAMPLE_TRIP.partner.name
                  : parentTrip?.partnerName}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#faf6f1] p-3">
                  <p className="text-xs font-medium text-[#9a8979]">Vehicle</p>
                  <p className="mt-1 text-sm font-medium text-[#493a2e]">
                    {isDemo ? SAMPLE_TRIP.partner.vehicle : parentTrip?.vehicle}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#faf6f1] p-3">
                  <p className="text-xs font-medium text-[#9a8979]">
                    License plate
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#493a2e]">
                    {isDemo ? SAMPLE_TRIP.partner.plate : parentTrip?.plate}
                  </p>
                </div>
              </div>
            </section>

            <section
              aria-labelledby="status-heading"
              className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
            >
              <h2
                id="status-heading"
                className="text-lg font-semibold text-[#342a22]"
              >
                Trip status
              </h2>
              <ol className="mt-5">
                {steps.map((step, index) => (
                  <li
                    key={step.status}
                    className={`relative flex gap-4 pb-6 last:pb-0 ${
                      index < steps.length - 1
                        ? "before:absolute before:left-[11px] before:top-6 before:h-[calc(100%-1.5rem)] before:w-px before:bg-[#eadfd3]"
                        : ""
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        step.done
                          ? "border-[#9a7451] bg-[#9a7451]"
                          : "border-[#d7cabb] bg-white"
                      }`}
                    >
                      {step.done && (
                        <span className="size-2 rounded-full bg-white" />
                      )}
                    </span>
                    <span
                      className={`pt-0.5 text-sm ${
                        step.done
                          ? "font-semibold text-[#493a2e]"
                          : "font-medium text-[#a99c8f]"
                      }`}
                    >
                      {stepLabels[step.status]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section
              aria-labelledby="handover-heading"
              className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
            >
              <h2
                id="handover-heading"
                className="text-lg font-semibold text-[#342a22]"
              >
                Handover code
              </h2>
              {displayCode !== null && (
                <>
                  <p
                    aria-label={`Handover code: ${displayCode}`}
                    className="mt-4 flex justify-center gap-5 text-4xl font-bold text-[#493a2e]"
                  >
                    {displayCode.split("").map((digit, index) => (
                      <span key={`${digit}-${index}`} aria-hidden="true">
                        {digit}
                      </span>
                    ))}
                  </p>
                  <div className="mt-4 flex flex-col items-center gap-2">
                    <div className="rounded-xl bg-white p-3">
                      <QRCodeSVG
                        value={displayCode}
                        size={144}
                        level="M"
                        fgColor="#000000"
                        bgColor="#ffffff"
                      />
                    </div>
                    <p className="text-xs text-[#897969]">
                      Show this to the driver to scan.
                    </p>
                  </div>
                </>
              )}
              <p className="mt-4 text-sm leading-relaxed text-[#897969]">
                Give this code only to the adult receiving the child. The driver
                must ask for it before handing the child over.
              </p>
            </section>
          </>
        ) : (
          <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
            <p className="text-sm leading-relaxed text-[#897969]">
              {stateMessage}
            </p>
            {(state === "no-role" ||
              (state === "ready" && role === "driver")) && (
              <Link
                href="/apply"
                className="mt-4 inline-block text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
              >
                Apply as a partner
              </Link>
            )}
            {state === "ready" && role === "driver" && (
              <Link
                href="/driver"
                className="mt-4 inline-block text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
              >
                Go to driver view
              </Link>
            )}
          </section>
        )}

        <Link
          href="/driver"
          className="self-center mb-8 text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
        >
          Switch to driver view (prototype)
        </Link>
      </div>
      <SafetyActions />
    </main>
  );
}
