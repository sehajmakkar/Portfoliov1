"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useChristmas } from "@/lib/festive";
import { useSnowOn } from "./snow-pref";

// Light snow over the whole page for Christmas. Small, slow and sparse so it
// never gets in the way of reading: most flakes are soft dots, a few near ones
// are proper six-armed crystals that turn as they fall. Near flakes fall
// faster and drift further, which gives it depth. They lean away from the
// cursor and slide a little with the scroll.
// Off for reduced motion, paused in a background tab.

type Flake = {
  x: number;
  y: number;
  z: number; // 0 far .. 1 near
  r: number;
  vy: number;
  sway: number;
  phase: number;
  crystal: boolean;
  a: number;
  spin: number;
  push: number; // sideways shove from the cursor, decays
};

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeMotion(fn: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}
// Followed live, so turning on reduced motion stops snow that is already falling.
const useReducedMotion = () =>
  useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCE).matches, () => true);

export default function Snowfall() {
  const christmas = useChristmas();
  const snowOn = useSnowOn();
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const on = christmas && snowOn && !reduced;

  useEffect(() => {
    if (!on) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let lastScroll = window.scrollY;
    let dark = document.documentElement.classList.contains("dark");
    const mouse = { x: -999, y: -999 };
    const flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => {
      const z = Math.random() ** 1.6; // mostly far, a few near
      const crystal = z > 0.72 && Math.random() < 0.45;
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -10 - Math.random() * 40,
        z,
        r: crystal ? 3.2 + z * 2.6 : 0.7 + z * 2,
        vy: 14 + z * 34 + Math.random() * 6,
        sway: 6 + z * 18,
        phase: Math.random() * Math.PI * 2,
        crystal,
        a: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.8,
        push: 0,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const want = Math.round(Math.max(16, Math.min(W < 640 ? 34 : 70, (W * H) / 24000)));
      while (flakes.length < want) flakes.push(make(true));
      flakes.length = want;
    };

    const crystal = (f: Flake) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.a);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -f.r);
        // two little branches on each arm
        ctx.moveTo(0, -f.r * 0.55);
        ctx.lineTo(f.r * 0.28, -f.r * 0.78);
        ctx.moveTo(0, -f.r * 0.55);
        ctx.lineTo(-f.r * 0.28, -f.r * 0.78);
      }
      ctx.stroke();
      ctx.restore();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const t = now / 1000;
      const scroll = window.scrollY;
      const dScroll = scroll - lastScroll;
      lastScroll = scroll;
      const wind = Math.sin(t * 0.11) * 8 + Math.sin(t * 0.037) * 6;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const rgb = dark ? "255,255,255" : "120,140,168";
      ctx.lineCap = "round";

      for (const f of flakes) {
        f.phase += dt * (0.6 + f.z * 0.6);
        // the cursor makes a little bow wave
        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 90 && d > 0) f.push += (dx / d) * (90 - d) * 0.9 * dt * (0.4 + f.z);
        f.push *= Math.exp(-dt * 1.6);
        f.x += (Math.sin(f.phase) * f.sway * 0.6 + wind * (0.3 + f.z) + f.push * 30) * dt;
        f.y += f.vy * dt - dScroll * (0.08 + f.z * 0.25);
        f.a += f.spin * dt;
        if (f.y > H + 12) Object.assign(f, make(false));
        if (f.y < -60) f.y = H + 10;
        if (f.x < -12) f.x = W + 10;
        if (f.x > W + 12) f.x = -10;

        const alpha = (dark ? 0.32 : 0.42) + f.z * (dark ? 0.5 : 0.4);
        if (f.crystal) {
          ctx.strokeStyle = `rgba(${rgb},${alpha * 0.85})`;
          ctx.lineWidth = 0.9;
          crystal(f);
        } else {
          ctx.fillStyle = `rgba(${rgb},${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onOut = () => {
      mouse.x = mouse.y = -999;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    const mo = new MutationObserver(() => (dark = document.documentElement.classList.contains("dark")));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onOut);
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onOut);
      document.removeEventListener("visibilitychange", onVis);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [on]);

  if (!on) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
