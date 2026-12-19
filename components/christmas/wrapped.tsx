"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useLenis } from "lenis/react";
import { X } from "lucide-react";
import { prettyDate, type ContributionData } from "@/lib/contributions";
import { wrapYear, type Wrapped as WrappedData, type WrappedCode } from "@/lib/wrapped";
import { playFlick, playReveal, playRip, playRustle } from "@/lib/wrapping-sounds";
import { Bow, CREAM, NIGHT, PAPER_DEEP, RIBBON, RIBBON_DEEP, paper } from "./paper";

// "2026, wrapped": a present you open by pulling the bow (or just tapping it),
// then the year in a few cards, the way the apps do their year in review.
// Tap the right of a card to go on, the left to go back, hold to pause.

type Phase = "wrapped" | "opening" | "story";

const EASE = [0.22, 1, 0.36, 1] as const;
const CARD_MS = 5600;

export default function Wrapped({
  year,
  contributions,
  onClose,
}: {
  year: number;
  contributions: ContributionData | null;
  onClose: () => void;
}) {
  const data = useMemo(() => wrapYear(year, contributions), [year, contributions]);
  const [phase, setPhase] = useState<Phase>("wrapped");
  const reduced = useReducedMotion() ?? false;
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);

  // the page stays put underneath
  useEffect(() => {
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      lenis?.start();
      document.body.style.overflow = prev;
    };
  }, [lenis]);

  // focus moves in on open and back to the present's button on close
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, []);

  // Escape closes; Tab stays inside the dialog
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])")];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const open = useCallback(() => {
    if (phase !== "wrapped") return;
    playRip();
    setPhase("opening");
    timer.current = window.setTimeout(
      () => {
        playReveal();
        setPhase("story");
      },
      reduced ? 250 : 1150,
    );
  }, [phase, reduced]);

  const sayHi = () => {
    onClose();
    window.setTimeout(() => {
      const target = document.getElementById("get-in-touch");
      if (!target) return;
      if (lenis) lenis.scrollTo(target);
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  return createPortal(
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${year}, wrapped`}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-neutral-950/80 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-7 right-3 z-30 rounded-full bg-black/25 p-2 text-white/75 transition-colors hover:text-white sm:top-4 sm:right-4 sm:bg-white/10"
      >
        <X size={18} aria-hidden="true" />
      </button>
      {phase === "story" ? (
        <Story data={data} reduced={reduced} onSayHi={sayHi} />
      ) : (
        <Present year={year} opening={phase === "opening"} reduced={reduced} onOpen={open} />
      )}
    </motion.div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* the present                                                          */
/* ------------------------------------------------------------------ */

const ribbonFill = `linear-gradient(90deg, ${RIBBON_DEEP}, ${RIBBON} 28%, ${RIBBON} 72%, ${RIBBON_DEEP})`;

function confetti() {
  // scraps of paper and ribbon that fly out when it tears; seeded so every
  // opening looks the same and render stays pure
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const colors = [RIBBON, CREAM, "#2a6a4e", RIBBON_DEEP, CREAM];
  return Array.from({ length: 18 }, (_, i) => {
    const a = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.5;
    const d = 90 + rnd() * 120;
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      fall: 60 + rnd() * 90,
      rotate: (rnd() - 0.5) * 720,
      w: 6 + rnd() * 8,
      h: 4 + rnd() * 6,
      color: colors[i % colors.length],
      delay: rnd() * 0.12,
    };
  });
}

const BITS = confetti();

function Present({
  year,
  opening,
  reduced,
  onOpen,
}: {
  year: number;
  opening: boolean;
  reduced: boolean;
  onOpen: () => void;
}) {
  const y = useMotionValue(0);
  const stretch = useTransform(y, (v) => Math.max(0, -v));
  const [hint, setHint] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setHint(true), 3200);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="flex flex-col items-center gap-10 select-none">
      <motion.div
        className="relative h-[240px] w-[220px]"
        initial={reduced ? { opacity: 0 } : { scale: 0.55, y: 60, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 210, damping: 17 }}
      >
        {/* light from inside */}
        <motion.div
          className="pointer-events-none absolute top-[130px] left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: `radial-gradient(circle, ${CREAM} 0%, rgba(243,234,216,0) 68%)` }}
          initial={{ opacity: 0, scale: 0.2 }}
          animate={opening ? { opacity: [0, 0.95, 0], scale: [0.2, 2.4, 3.4] } : { opacity: 0 }}
          transition={{ delay: 0.32, duration: 0.95 }}
        />

        {/* a little impatient shake while it waits */}
        <motion.div
          className="absolute inset-0"
          style={{ originY: 1 }}
          animate={opening || reduced ? { rotate: 0 } : { rotate: [0, -2.5, 2.5, -1.5, 1, 0] }}
          transition={opening || reduced ? { duration: 0.2 } : { duration: 0.8, repeat: Infinity, repeatDelay: 2.6 }}
        >
          {/* box */}
          <motion.button
            type="button"
            onClick={onOpen}
            aria-label={`Unwrap ${year}`}
            className="absolute bottom-0 left-[14px] h-[150px] w-[192px] cursor-pointer overflow-hidden rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              ...paper(),
              boxShadow:
                "inset 0 -20px 32px rgba(0,0,0,.3), inset 0 2px 0 rgba(255,255,255,.08), 0 28px 44px -14px rgba(0,0,0,.65)",
            }}
            animate={opening ? { scale: 0.8, y: 46, opacity: 0 } : {}}
            transition={{ delay: 0.5, duration: 0.5, ease: EASE }}
          >
            <motion.span
              className="absolute inset-y-0 left-1/2 w-[26px] -translate-x-1/2"
              style={{ background: ribbonFill, originY: 0 }}
              animate={opening ? { scaleY: 0 } : {}}
              transition={{ duration: 0.22 }}
            />
          </motion.button>

          {/* lid */}
          <motion.div
            className="pointer-events-none absolute bottom-[140px] left-[4px] h-[42px] w-[212px] overflow-hidden rounded-[5px]"
            style={{ ...paper(PAPER_DEEP), boxShadow: "inset 0 -6px 12px rgba(0,0,0,.28), 0 8px 12px rgba(0,0,0,.35)" }}
            animate={opening ? { y: -200, x: 90, rotate: 30, opacity: 0 } : {}}
            transition={{ delay: 0.1, duration: 0.7, ease: EASE }}
          >
            <span className="absolute inset-y-0 left-1/2 w-[28px] -translate-x-1/2" style={{ background: ribbonFill }} />
          </motion.div>

          {/* ribbon stretching up to the bow as it's pulled */}
          <motion.span
            className="pointer-events-none absolute left-1/2 w-[9px] -translate-x-1/2 rounded-full"
            style={{ bottom: 178, height: stretch, background: RIBBON }}
            animate={{ opacity: opening ? 0 : 1 }}
          />

          {/* bow: pull it up, or tap it */}
          <motion.div
            className="absolute bottom-[160px] left-1/2 -ml-[56px] w-[112px]"
            animate={opening ? { y: -280, rotate: -28, opacity: 0 } : {}}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <motion.div
              className="cursor-grab touch-none active:cursor-grabbing"
              style={{ y }}
              drag={opening ? false : "y"}
              dragConstraints={{ top: -110, bottom: 0 }}
              dragElastic={0.1}
              dragSnapToOrigin
              onDragStart={playRustle}
              onDragEnd={() => y.get() < -55 && onOpen()}
              onTap={onOpen}
              whileHover={opening ? undefined : { scale: 1.05 }}
            >
              <Bow className="w-full drop-shadow-[0_6px_6px_rgba(0,0,0,.35)]" />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* scraps */}
        {opening &&
          !reduced &&
          BITS.map((b, i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute top-[150px] left-1/2 rounded-[1px]"
              style={{ width: b.w, height: b.h, background: b.color }}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 0 }}
              animate={{
                x: [0, b.x, b.x * 1.1],
                y: [0, b.y, b.y + b.fall],
                rotate: [0, b.rotate * 0.6, b.rotate],
                opacity: [0, 1, 0],
              }}
              transition={{ delay: 0.34 + b.delay, duration: 1.05, ease: "easeOut", times: [0, 0.45, 1] }}
            />
          ))}
      </motion.div>

      <motion.p
        className="font-pen h-14 text-center text-xl leading-snug text-[#f3ead8]"
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      >
        <span className="inline-block">↑ pull the bow</span>
        <motion.span
          className="block text-base opacity-70"
          initial={{ opacity: 0 }}
          animate={{ opacity: hint ? 0.7 : 0 }}
        >
          or just tap the box
        </motion.span>
      </motion.p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* the cards                                                            */
/* ------------------------------------------------------------------ */

type Card = { key: string; label: string; render: () => React.ReactNode };

function Story({ data, reduced, onSayHi }: { data: WrappedData; reduced: boolean; onSayHi: () => void }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0);
  const pressedAt = useRef(0);

  const cards = useMemo<Card[]>(() => {
    const list: Card[] = [];
    const count = 2 + (data.code ? 1 : 0) + (data.started.length ? 1 : 0) + (data.worked.length ? 1 : 0);
    list.push({ key: "intro", label: "Intro", render: () => <Intro year={data.year} count={count} reduced={reduced} /> });
    if (data.code)
      list.push({ key: "code", label: "Code", render: () => <Code year={data.year} code={data.code!} reduced={reduced} /> });
    if (data.started.length)
      list.push({ key: "started", label: "Started", render: () => <Started items={data.started} reduced={reduced} /> });
    if (data.worked.length)
      list.push({ key: "worked", label: "Worked", render: () => <Worked items={data.worked} reduced={reduced} /> });
    list.push({
      key: "end",
      label: "Merry Christmas",
      render: () => (
        <Ending
          year={data.year}
          reduced={reduced}
          onAgain={() => {
            setRound((r) => r + 1);
            setI(0);
          }}
          onSayHi={onSayHi}
        />
      ),
    });
    return list;
  }, [data, reduced, onSayHi]);

  const last = cards.length - 1;
  const go = useCallback(
    (n: number) => {
      if (n < 0 || n > last || n === i) return;
      playFlick();
      setI(n);
    },
    [i, last],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Space on a focused button presses that button, as usual
      if (e.key === " " && (e.target as HTMLElement | null)?.closest("button, a")) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(i + 1);
      } else if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, i]);

  const auto = !reduced && i < last;

  return (
    <motion.div
      className="relative h-[100dvh] w-screen overflow-hidden shadow-2xl sm:h-[min(680px,90dvh)] sm:w-[min(400px,92vw)] sm:rounded-[22px]"
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 24 }}
      onPointerDown={() => {
        pressedAt.current = performance.now();
        setPaused(true);
      }}
      onPointerUp={(e) => {
        setPaused(false);
        if (performance.now() - pressedAt.current > 280) return; // that was a hold
        const r = e.currentTarget.getBoundingClientRect();
        go(e.clientX - r.left < r.width * 0.3 ? i - 1 : i + 1);
      }}
      onPointerCancel={() => setPaused(false)}
      onPointerLeave={() => setPaused(false)}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={`${round}-${cards[i].key}`}
          className="absolute inset-0 overflow-y-auto overscroll-contain"
          data-lenis-prevent
          initial={{ opacity: 0, scale: reduced ? 1 : 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {cards[i].render()}
        </motion.div>
      </AnimatePresence>

      {/* progress */}
      <div className="absolute inset-x-3 top-3 z-20 flex gap-1" aria-hidden>
        {cards.map((c, n) => (
          <span key={c.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
            {n < i || (n === i && !auto) ? (
              <span className="block h-full w-full bg-white/90" />
            ) : n === i ? (
              <span
                key={`${round}-${i}`}
                className="wrapped-fill block h-full w-full origin-left bg-white/90"
                style={{ animationDuration: `${CARD_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                onAnimationEnd={() => go(i + 1)}
              />
            ) : null}
          </span>
        ))}
      </div>
      <p className="sr-only">
        Card {i + 1} of {cards.length}: {cards[i].label}. Use the arrow keys to move between cards.
      </p>
    </motion.div>
  );
}

function Rise({
  delay = 0,
  reduced,
  className,
  style,
  children,
}: {
  delay?: number;
  reduced: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: reduced ? 0 : 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: reduced ? 0 : delay, duration: 0.55, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const label = "font-plex text-[11px] uppercase tracking-[0.18em]";

function Intro({ year, count, reduced }: { year: number; count: number; reduced: boolean }) {
  return (
    <div className="relative flex min-h-full flex-col justify-end p-7 pb-10 text-[#f3ead8]" style={paper()}>
      <span className="absolute inset-y-0 left-[18%] w-6" style={{ background: ribbonFill }} />
      <motion.div
        className="absolute top-12 left-[18%] -ml-[46px] w-[116px]"
        initial={{ rotate: -20, opacity: 0, y: -20 }}
        animate={{ rotate: -8, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 180, damping: 12, delay: 0.15 }}
      >
        <Bow className="w-full drop-shadow-[0_6px_6px_rgba(0,0,0,.35)]" />
      </motion.div>
      <div className="relative rounded-2xl bg-[#143426]/80 p-5 backdrop-blur-[2px]">
        <Rise reduced={reduced} delay={0.15} className={`${label} opacity-70`}>
          sehaj.tech · year in review
        </Rise>
        <Rise reduced={reduced} delay={0.3} className="font-custom mt-3 text-[64px] leading-[0.88] tracking-tight">
          {year},
          <br />
          <span className="italic">wrapped.</span>
        </Rise>
        <Rise reduced={reduced} delay={0.55} className="font-custom2 mt-4 text-sm opacity-80">
          What I built this year, in {count} cards. Tap to go on, hold to pause.
        </Rise>
      </div>
    </div>
  );
}

function useCount(to: number, reduced: boolean, ms = 1400) {
  const [n, setN] = useState(reduced ? to : 0);
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, reduced]);
  return n;
}

const SNOW = [0.1, 0.36, 0.58, 0.8, 1];

// the year's contribution graph, drawn as snow settling week by week, in two
// halves so the dots are big enough to see on a phone
function Snowfield({ code, reduced }: { code: WrappedCode; reduced: boolean }) {
  const weeks = Math.ceil((code.offset + code.levels.length) / 7);
  const half = Math.ceil(weeks / 2);
  const rows = [
    { from: 0, to: half, label: "Jan to Jun" },
    { from: half, to: weeks, label: "Jul to Dec" },
  ];
  const CELL = 11;
  return (
    <div className="space-y-4" role="img" aria-label="Contribution graph for the year, one dot a day">
      {rows.map((row, h) => (
        <div key={row.label}>
          <svg viewBox={`0 0 ${half * CELL} ${7 * CELL}`} className="w-full">
            {Array.from({ length: row.to - row.from }, (_, k) => {
              const c = row.from + k;
              return (
                <g key={c} className={reduced ? undefined : "wrapped-drop"} style={{ animationDelay: `${300 + c * 24}ms` }}>
                  {Array.from({ length: 7 }, (_, r) => {
                    const idx = c * 7 + r - code.offset;
                    if (idx < 0 || idx >= code.levels.length) return null;
                    return (
                      <circle key={r} cx={k * CELL + CELL / 2} cy={r * CELL + CELL / 2} r={3.7} fill={CREAM} fillOpacity={SNOW[code.levels[idx]]} />
                    );
                  })}
                </g>
              );
            })}
          </svg>
          <div className={`${label} mt-1 text-[9px] opacity-40`}>{rows[h].label}</div>
        </div>
      ))}
    </div>
  );
}

function Code({ year, code, reduced }: { year: number; code: WrappedCode; reduced: boolean }) {
  const n = useCount(code.total, reduced);
  const busiest = code.busiest ? prettyDate(code.busiest.date).replace(/, \d{4}$/, "") : null;
  return (
    <div className="flex min-h-full flex-col justify-between p-7 pt-16 pb-8 text-[#f3ead8]" style={{ background: NIGHT }}>
      <div>
        <Rise reduced={reduced} className={`${label} opacity-60`}>
          On GitHub in {year}
        </Rise>
        <Rise reduced={reduced} delay={0.1} className="font-custom mt-2 text-[88px] leading-none tracking-tight tabular-nums">
          {n.toLocaleString("en-IN")}
        </Rise>
        <Rise reduced={reduced} delay={0.2} className="font-custom2 text-base opacity-80">
          contributions. Each dot is a day, brighter when I pushed more.
        </Rise>
      </div>
      <div className="my-6">
        <Snowfield code={code} reduced={reduced} />
      </div>
      <Rise reduced={reduced} delay={0.9} className="grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
        {busiest && <Fact k="Busiest day" v={busiest} sub={`${code.busiest!.count} in one day`} />}
        <Fact k="Longest streak" v={`${code.streak} days`} sub="in a row" />
        <Fact k="Days with code" v={String(code.activeDays)} sub={`of ${code.levels.length}`} />
      </Rise>
    </div>
  );
}

function Fact({ k, v, sub }: { k: string; v: string; sub: string }) {
  return (
    <div>
      <div className={`${label} text-[9px] leading-tight opacity-55`}>{k}</div>
      <div className="font-custom mt-1 text-2xl leading-none">{v}</div>
      <div className="font-custom2 mt-1 text-[11px] opacity-55">{sub}</div>
    </div>
  );
}

function Started({ items, reduced }: { items: WrappedData["started"]; reduced: boolean }) {
  return (
    <div className="flex min-h-full flex-col p-7 pt-16 text-[#f3ead8]" style={paper(RIBBON_DEEP)}>
      <Rise reduced={reduced} className={`${label} opacity-70`}>
        New this year
      </Rise>
      <Rise reduced={reduced} delay={0.1} className="font-custom mt-2 text-[64px] leading-[0.9] tracking-tight">
        {items.length} {items.length === 1 ? "project" : "projects"}
        <br />
        <span className="italic">started.</span>
      </Rise>
      <div className="mt-12 flex flex-wrap gap-x-3 gap-y-4">
        {items.map((p, n) => (
          <motion.span
            key={p.slug}
            className="relative inline-flex items-baseline gap-2 py-2 pr-4 pl-7 text-neutral-900 shadow-[0_6px_12px_rgba(0,0,0,.25)]"
            style={{ background: CREAM, clipPath: "polygon(12px 0, 100% 0, 100% 100%, 12px 100%, 0 50%)" }}
            initial={{ opacity: 0, y: reduced ? 0 : -30, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: n % 2 ? 3 : -3 }}
            transition={{ delay: reduced ? 0 : 0.45 + n * 0.16, type: "spring", stiffness: 260, damping: 14 }}
          >
            <span className="absolute top-1/2 left-3 h-2 w-2 -translate-y-1/2 rounded-full" style={{ background: RIBBON_DEEP }} />
            <span className="font-pen text-xl leading-none">{p.title}</span>
            <span className="font-plex text-[10px] uppercase opacity-55">{p.month}</span>
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function Worked({ items, reduced }: { items: WrappedData["worked"]; reduced: boolean }) {
  return (
    <div className="relative flex min-h-full flex-col p-7 pt-16 text-neutral-900" style={{ background: CREAM }}>
      <Rise reduced={reduced} className={`${label} opacity-60`}>
        Where I worked
      </Rise>
      <Rise reduced={reduced} delay={0.1} className="font-custom mt-2 text-[64px] leading-[0.9] tracking-tight">
        {items.length} {items.length === 1 ? "startup" : "startups"}
        <span className="italic">.</span>
      </Rise>
      <div className="mt-8">
        {items.map((w, n) => (
          <Rise key={w.name} reduced={reduced} delay={0.35 + n * 0.15} className="border-b border-neutral-900/15 py-3">
            <div className="font-custom text-3xl leading-none">{w.name}</div>
            <div className={`${label} mt-1.5 text-[10px] opacity-55`}>{w.role}</div>
          </Rise>
        ))}
      </div>
      <span className="absolute inset-x-0 bottom-10 h-6" style={{ background: `linear-gradient(180deg, ${RIBBON_DEEP}, ${RIBBON} 28%, ${RIBBON} 72%, ${RIBBON_DEEP})` }} />
      <Bow className="absolute right-8 bottom-6 w-24 drop-shadow-[0_6px_6px_rgba(0,0,0,.25)]" />
    </div>
  );
}

function Ending({
  year,
  reduced,
  onAgain,
  onSayHi,
}: {
  year: number;
  reduced: boolean;
  onAgain: () => void;
  onSayHi: () => void;
}) {
  // the buttons must not count as taps on the card
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation() };
  return (
    <div className="flex min-h-full flex-col items-center justify-center p-8 text-center text-[#f3ead8]" style={paper()}>
      <motion.div
        initial={{ scale: reduced ? 1 : 0.4, rotate: reduced ? 0 : -30, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 11 }}
      >
        <Bow className="w-28 drop-shadow-[0_6px_6px_rgba(0,0,0,.35)]" />
      </motion.div>
      <Rise reduced={reduced} delay={0.2} className="font-custom mt-6 text-[60px] leading-[0.9] tracking-tight">
        Merry
        <br />
        <span className="italic">Christmas.</span>
      </Rise>
      <Rise reduced={reduced} delay={0.45} className="font-custom2 mt-5 max-w-[17rem] text-sm opacity-80">
        Thanks for unwrapping {year} with me. See you in {year + 1}.
      </Rise>
      <Rise reduced={reduced} delay={0.7} className="mt-8 flex gap-3">
        <button
          type="button"
          {...stop}
          onClick={onAgain}
          className="rounded-full border border-[#f3ead8]/40 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/10"
        >
          Watch again
        </button>
        <button
          type="button"
          {...stop}
          onClick={onSayHi}
          className="rounded-full px-4 py-2 text-sm font-medium text-neutral-900 transition-opacity hover:opacity-85"
          style={{ background: CREAM }}
        >
          Say hi
        </button>
      </Rise>
    </div>
  );
}
