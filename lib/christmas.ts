"use client";

import { useEffect, useState } from "react";

// Christmas on the site is one thing: a wrapped present next to the resume
// button that opens into the year, told in a few cards ("2026, wrapped").
// It shows itself from 16 December to 2 January every year, and always
// unwraps the year that is ending, so nothing needs changing next December.
//
// To see it outside those dates, add ?christmas to the URL (?christmas=off
// hides it).

/** The year being wrapped up, or null outside the Christmas window. */
export function christmasYear(now = new Date()): number | null {
  const m = now.getMonth();
  const d = now.getDate();
  if (m === 11 && d >= 16) return now.getFullYear();
  if (m === 0 && d <= 2) return now.getFullYear() - 1;
  return null;
}

/** False on the server and the first render, so markup always matches. */
export function useChristmas(): number | null {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("christmas");
    const now = new Date();
    let y = christmasYear(now);
    if (q === "off" || q === "0") y = null;
    // forced on outside the window: the latest year that is mostly over
    else if (q !== null && y === null) y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock and URL once, after hydration
    setYear(y);
  }, []);
  return year;
}
