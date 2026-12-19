"use client";

import { useEffect, useRef, useState } from "react";
import { playChime } from "@/lib/christmas-audio";

// A snowflake sitting on the first divider, where the rangoli sat for Diwali.
// It grows arm by arm the first time it scrolls into view, the way frost
// creeps across a window. Click it and it turns, with a little glass chime.

const SIZE = 56;
const C = SIZE / 2;

// one arm, pointing up: the spine and three pairs of branches, longest in the
// middle, then a small diamond at the tip
const ARM = [
  `M ${C} ${C - 4} L ${C} ${C - 24}`,
  `M ${C} ${C - 10} l 4.5 -4.5 M ${C} ${C - 10} l -4.5 -4.5`,
  `M ${C} ${C - 15} l 6 -6 M ${C} ${C - 15} l -6 -6`,
  `M ${C} ${C - 20} l 3 -3 M ${C} ${C - 20} l -3 -3`,
].join(" ");

export default function Snowflake() {
  const ref = useRef<HTMLDivElement>(null);
  const [grown, setGrown] = useState(false);
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setGrown(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const arm = (i: number): React.CSSProperties => ({
    transformOrigin: `${C}px ${C}px`,
    transform: `rotate(${i * 60}deg)`,
    strokeDasharray: 80,
    strokeDashoffset: grown ? 0 : 80,
    transition: `stroke-dashoffset 1100ms cubic-bezier(.3,.7,.2,1) ${i * 110}ms`,
  });

  return (
    <div ref={ref} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      <button
        type="button"
        onClick={() => {
          setTurns((n) => n + 1);
          playChime();
        }}
        className="block cursor-pointer rounded-full"
        title="merry christmas"
        aria-label="A snowflake for Christmas. Click to spin it."
      >
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden
          className="rounded-full bg-neutral-50 dark:bg-neutral-950"
          style={{
            transform: `rotate(${turns * 60}deg)`,
            transition: "transform 900ms cubic-bezier(.2,.9,.25,1.2)",
          }}
        >
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#6f93bd] dark:stroke-[#b9d3ef]" strokeWidth={1.5}>
            {Array.from({ length: 6 }, (_, i) => (
              <path key={i} d={ARM} style={arm(i)} />
            ))}
          </g>
          <circle
            cx={C}
            cy={C}
            r={3.2}
            className="fill-[#c8383a]"
            style={{ transform: `scale(${grown ? 1 : 0})`, transformOrigin: `${C}px ${C}px`, transition: "transform 500ms ease 900ms" }}
          />
        </svg>
      </button>
    </div>
  );
}
