"use client";

import { useSyncExternalStore } from "react";

// Whether the visitor wants snow over the page. On unless they switch it off
// from the footer; the choice is kept in localStorage.

const KEY = "sehaj.snow";
const EVENT = "sehaj:snow";

// Used when localStorage can't be written (private mode, storage full), so the
// toggle still works for this visit.
let fallback: boolean | null = null;

function read() {
  if (fallback !== null) return fallback;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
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
