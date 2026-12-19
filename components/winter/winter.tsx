"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useChristmas, useReducedMotion, useSnowOn } from "@/lib/christmas";
import { startWinter, type Theme } from "./engine";

// Snow over the whole site at Christmas, and frost on the window on desktop.
// See engine.ts for how it behaves, lib/christmas.ts for when it shows.
export default function Winter() {
  const christmas = useChristmas();
  const snowOn = useSnowOn();
  const reduced = useReducedMotion();
  const on = christmas && snowOn && !reduced;
  return on ? <Weather /> : null;
}

function Weather() {
  const snowRef = useRef<HTMLCanvasElement>(null);
  const frostRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof startWinter> | null>(null);
  const { resolvedTheme } = useTheme();
  const theme: Theme = resolvedTheme === "light" ? "light" : "dark";
  const [frostable] = useState(
    // a wide screen with a mouse (or no touch at all): frost needs something to wipe it with
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches &&
      (window.matchMedia("(any-pointer: fine)").matches || navigator.maxTouchPoints === 0),
  );
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const e = startWinter(snowRef.current!, frostable ? frostRef.current : null, {
      theme,
      mobile: !window.matchMedia("(min-width: 768px)").matches,
      onFrost: () => {
        setHint(true);
        window.setTimeout(() => setHint(false), 7000);
      },
    });
    engine.current = e;
    return () => e.stop();
    // the theme is passed on below without restarting the snow
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frostable]);

  useEffect(() => engine.current?.setTheme(theme), [theme]);

  return (
    <>
      <canvas ref={snowRef} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-screen w-screen" />
      {frostable && (
        <>
          <canvas ref={frostRef} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-screen w-screen" />
          <p
            aria-hidden
            className={`font-pen pointer-events-none fixed bottom-6 left-6 z-40 text-lg text-neutral-500 transition-opacity duration-1000 dark:text-neutral-300 ${hint ? "opacity-80" : "opacity-0"}`}
          >
            the glass is frosting up, wipe it with your mouse
          </p>
        </>
      )}
    </>
  );
}
