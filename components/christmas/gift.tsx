"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { ContributionData } from "@/lib/contributions";
import { useChristmas } from "@/lib/christmas";
import { playRustle } from "@/lib/wrapping-sounds";
import { MiniPresent } from "./paper";

const Wrapped = dynamic(() => import("./wrapped"), { ssr: false });
const preload = () => void import("./wrapped");

// The present next to the resume button. It gives a small shake now and then;
// open it and the year comes out, a few cards long.
export default function Gift({ contributions }: { contributions: ContributionData | null }) {
  const year = useChristmas();
  const [open, setOpen] = useState(false);
  if (!year) return null;
  return (
    <>
      <button
        type="button"
        onPointerEnter={preload}
        onFocus={preload}
        onClick={() => {
          playRustle();
          setOpen(true);
        }}
        className="group inline-flex items-center gap-1.5 font-medium text-neutral-900 dark:text-neutral-100"
        aria-haspopup="dialog"
      >
        <MiniPresent className="gift-wiggle transition-transform group-hover:-translate-y-0.5" />
        <span className="underline decoration-neutral-300 underline-offset-[3px] transition-colors group-hover:decoration-neutral-900 dark:decoration-neutral-600 dark:group-hover:decoration-neutral-100">
          Unwrap {year}
        </span>
      </button>
      {open && <Wrapped year={year} contributions={contributions} onClose={() => setOpen(false)} />}
    </>
  );
}
