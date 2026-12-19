"use client";

import { Snowflake } from "lucide-react";
import { setSnowOn, useChristmas, useReducedMotion, useSnowOn } from "@/lib/christmas";

// The snowflake next to the theme toggle, only at Christmas: turns the snow
// (and the frost) on and off, and remembers the choice.
export default function SnowToggle() {
  const christmas = useChristmas();
  const on = useSnowOn();
  const reduced = useReducedMotion();
  if (!christmas || reduced) return null;
  return (
    <button
      type="button"
      onClick={() => setSnowOn(!on)}
      aria-pressed={on}
      aria-label={on ? "Stop the snow" : "Let it snow"}
      title={on ? "Stop the snow" : "Let it snow"}
      className="relative flex h-8 w-8 items-center justify-center rounded-md text-neutral-800 transition-colors dark:text-neutral-200"
    >
      <Snowflake size={17} strokeWidth={1.8} className={`transition-all duration-300 ${on ? "rotate-0 opacity-100" : "rotate-45 opacity-40"}`} />
      {!on && <span className="absolute h-[1.5px] w-5 rotate-45 rounded-full bg-current opacity-60" />}
    </button>
  );
}
