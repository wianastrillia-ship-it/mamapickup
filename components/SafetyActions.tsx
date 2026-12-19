"use client";

import { useState } from "react";

const reportReasons = [
  "The route changed unexpectedly",
  "The driver does not match the profile",
  "The vehicle does not match the details",
  "I felt uncomfortable",
  "Something else",
] as const;

export default function SafetyActions() {
  const [showPrototypeMessage, setShowPrototypeMessage] = useState(false);
  const [reportState, setReportState] = useState<"closed" | "form" | "submitted">(
    "closed",
  );
  const [selectedReason, setSelectedReason] = useState<
    (typeof reportReasons)[number] | null
  >(null);
  const [note, setNote] = useState("");

  const resetReport = () => {
    setReportState("closed");
    setSelectedReason(null);
    setNote("");
  };

  return (
    <div className="sticky bottom-0 z-20 -mx-5 border-t border-[#e8d9c8] bg-[#fff9f2]">
      <div className="mx-auto w-full max-w-md px-5 py-3">
        {showPrototypeMessage && (
          <p className="mb-3 text-center text-sm leading-relaxed text-[#765b40]">
            Prototype: in a real service this would call your saved emergency
            contact. No call was made.
          </p>
        )}
        {reportState !== "closed" && (
          <section
            aria-labelledby="report-panel-heading"
            className="mb-3 max-h-[60vh] overflow-y-auto rounded-2xl border border-[#f0e5d9] bg-white p-4 shadow-[0_8px_24px_rgba(74,49,26,0.07)]"
          >
            <h2
              id="report-panel-heading"
              className="text-base font-semibold text-[#342a22]"
            >
              Report a problem
            </h2>
            {reportState === "submitted" ? (
              <div className="mt-3 space-y-3">
                <p
                  className="text-sm leading-relaxed text-[#765b40]"
                  role="status"
                >
                  Prototype: in a real service this report would go to the
                  safety team. Nothing was sent.
                </p>
                <button
                  className="min-h-11 w-full rounded-xl border border-[#b39b82] bg-transparent px-4 py-2 text-sm font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
                  onClick={resetReport}
                  type="button"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                className="mt-3 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (selectedReason !== null) {
                    setReportState("submitted");
                  }
                }}
              >
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium text-[#493a2e]">
                    Choose a reason (required)
                  </legend>
                  {reportReasons.map((reason) => (
                    <label
                      className="flex items-start gap-2 text-sm leading-relaxed text-[#765b40]"
                      key={reason}
                    >
                      <input
                        checked={selectedReason === reason}
                        className="mt-1 accent-[#8f3d37]"
                        name="report-reason"
                        onChange={() => setSelectedReason(reason)}
                        required
                        type="radio"
                        value={reason}
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </fieldset>
                <div>
                  <label
                    className="mb-1 block text-sm font-medium text-[#493a2e]"
                    htmlFor="report-note"
                  >
                    Add a note (optional)
                  </label>
                  <textarea
                    className="w-full rounded-xl border border-[#e8d9c8] bg-[#fffdfa] px-3 py-2 text-sm text-[#493a2e] outline-none focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20"
                    id="report-note"
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    value={note}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    className="min-h-11 flex-1 rounded-xl bg-[#8f3d37] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7c332e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f3d37] disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={selectedReason === null}
                    type="submit"
                  >
                    Submit report
                  </button>
                  <button
                    className="min-h-11 flex-1 rounded-xl border border-[#b39b82] bg-transparent px-4 py-2 text-sm font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
                    onClick={resetReport}
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
        <div className="flex gap-3">
          <button
            className="min-h-12 flex-1 rounded-xl bg-[#8f3d37] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7c332e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f3d37]"
            onClick={() => setShowPrototypeMessage((visible) => !visible)}
            type="button"
          >
            Emergency contact
          </button>
          <button
            className="min-h-12 flex-1 rounded-xl border border-[#b39b82] bg-transparent px-4 py-3 text-sm font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
            onClick={() => setReportState("form")}
            type="button"
          >
            Report a problem
          </button>
        </div>
      </div>
    </div>
  );
}
