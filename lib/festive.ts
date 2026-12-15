"use client";

import { useEffect, useState } from "react";

// Festival dressing for the site. Each one switches itself on for its window
// and off again after, so nothing needs undoing.
//
// Diwali: the ladi over the pond, diyas floating on it, the rangoli on the
// first divider, the diyas and marigolds on the desk, and the greeting in the
// footer. Next year: move the dates (Diwali 2027 is on 29 October).
//
// Christmas: snow over the page, a strand of fairy lights and falling snow on
// the pond, a snowflake on the first divider, a tree and a snow globe on the
// desk with the string lights in colour, and a bell in the footer. Next year: move the dates.
//
// To see one outside its window, add ?diwali or ?christmas to the URL
// (?christmas=off hides it).

export const DIWALI = {
  from: new Date(2026, 10, 5), // Dhanteras week
  to: new Date(2026, 10, 16), // through Bhai Dooj, plus a day for stragglers
};

export const CHRISTMAS = {
  from: new Date(2026, 11, 16), // nine days of build-up
  to: new Date(2027, 0, 3), // through 2 January (the end date is exclusive)
};

type Window = { from: Date; to: Date };

function inWindow(w: Window, now = new Date()) {
  return now >= w.from && now < w.to;
}

/** False on the server and the first render, so markup always matches. */
function useFestival(param: string, w: Window) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get(param);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock and URL once, after hydration
    setOn(q === null ? inWindow(w) : q !== "off" && q !== "0");
  }, [param, w]);
  return on;
}

export function useDiwali() {
  return useFestival("diwali", DIWALI);
}

/** Diwali wins if both are ever on at once. */
export function useChristmas() {
  const diwali = useDiwali();
  return useFestival("christmas", CHRISTMAS) && !diwali;
}
