"use client";

import { useEffect, useState } from "react";
import { useChristmas } from "@/lib/festive";
import { musicBox, playBell, playJingle } from "@/lib/christmas-audio";
import { setSnowOn, useSnowOn } from "./snow-pref";

// A brass bell and a greeting for the footer. Ring the bell; switch the snow
// off if it's in the way; wind up the music box for some carols.
export default function ChristmasGreeting() {
  const christmas = useChristmas();
  const snow = useSnowOn();
  const [ringing, setRinging] = useState(0);
  const [carols, setCarols] = useState(false);

  useEffect(() => musicBox().subscribe((s) => setCarols(s.playing)), []);

  if (!christmas) return null;

  const ring = () => {
    playBell(0.07, 1318.5);
    setTimeout(() => playJingle(0.035, 1), 90);
    setRinging((n) => n + 1);
  };

  const chip = "cursor-pointer underline-offset-2 transition-colors hover:text-neutral-900 hover:underline dark:hover:text-neutral-100";

  return (
    <span className="font-custom2 inline-flex flex-wrap items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-400">
      <button type="button" onClick={ring} title="Ring the bell" aria-label="Ring the bell" className="cursor-pointer">
        <svg
          key={ringing}
          width="16"
          height="18"
          viewBox="0 0 16 18"
          aria-hidden
          className={ringing ? "xmas-bell-ring" : "xmas-bell-idle"}
          style={{ transformOrigin: "8px 2px" }}
        >
          {/* a sprig of holly on the bell's crown */}
          <path d="M8 2.6 C 6.4 0.6, 3.8 1.2, 3.4 2.6 C 4.6 2.2, 5.8 2.8, 8 2.6 Z" fill="#3f7a4d" />
          <path d="M8 2.6 C 9.6 0.6, 12.2 1.2, 12.6 2.6 C 11.4 2.2, 10.2 2.8, 8 2.6 Z" fill="#2f6a3f" />
          <path d="M8 3 C 4.6 3, 4 6.6, 3.6 10 C 3.3 12.2, 2.4 13, 1.6 13.6 L 14.4 13.6 C 13.6 13, 12.7 12.2, 12.4 10 C 12 6.6, 11.4 3, 8 3 Z" fill="#d9a441" />
          <path d="M6 5 C 5.2 6.4, 5 8.4, 4.8 10.4" stroke="#f3d98b" strokeWidth="0.9" fill="none" strokeLinecap="round" />
          <rect x="1.4" y="13.2" width="13.2" height="1.4" rx="0.7" fill="#b9832b" />
          <circle cx="8" cy="15.8" r="1.4" fill="#b9832b" />
          <circle cx="8" cy="2.5" r="1.1" fill="#c8383a" />
        </svg>
      </button>
      <span>merry christmas</span>
      <span aria-hidden className="opacity-50">·</span>
      <button type="button" aria-pressed={snow} onClick={() => setSnowOn(!snow)} className={chip}>
        {snow ? "snow on" : "snow off"}
      </button>
      <span aria-hidden className="opacity-50">·</span>
      <button type="button" aria-pressed={carols} onClick={() => musicBox().toggle()} className={chip}>
        {carols ? "♪ carols playing" : "♪ carols"}
      </button>
    </span>
  );
}
