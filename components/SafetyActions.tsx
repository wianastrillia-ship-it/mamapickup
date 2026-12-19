"use client";

import { useState } from "react";

export default function SafetyActions() {
  const [showPrototypeMessage, setShowPrototypeMessage] = useState(false);

  return (
    <div className="sticky bottom-0 z-20 -mx-5 border-t border-[#e8d9c8] bg-[#fff9f2]">
      <div className="mx-auto w-full max-w-md px-5 py-3">
        {showPrototypeMessage && (
          <p className="mb-3 text-center text-sm leading-relaxed text-[#765b40]">
            Prototype: in a real service this would call your saved emergency
            contact. No call was made.
          </p>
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
            type="button"
          >
            Report a problem
          </button>
        </div>
      </div>
    </div>
  );
}
