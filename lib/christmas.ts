"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Christmas on the site is weather: snow falling over the page, settling on
// the headings and cards, and frost creeping in at the edges of the window.
// It shows itself from 16 December to 2 January every year, so nothing needs
// changing next December. Add ?christmas to the URL to see it on other days
// (?christmas=off hides it). The snowflake in the navbar turns it off.

export function inChristmas(now = new Date()) {
  const m = now.getMonth();
  const d = now.getDate();
  return (m === 11 && d >= 16) || (m === 0 && d <= 2);
}

/** False on the server and the first render, so markup always matches. */
export function useChristmas() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("christmas");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock and URL once, after hydration
    setOn(q === null ? inChristmas() : q !== "off" && q !== "0");
  }, []);
  return on;
}

// the visitor's snow switch, remembered between visits (and kept in memory
// when storage is blocked)
const KEY = "sehaj.snow";
const EVENT = "sehaj:snow";
let fallback: boolean | null = null;

function read() {
  if (fallback !== null) return fallback;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSnowOn() {
  return useSyncExternalStore(subscribe, read, () => true);
}

export function setSnowOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
    fallback = null;
  } catch {
    fallback = on;
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribeMotion(cb: () => void) {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}

/** True when the visitor asked for less motion; true on the server too. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}
