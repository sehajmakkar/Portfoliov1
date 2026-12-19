// The weather engine behind components/winter/winter.tsx. Plain canvas, no
// libraries.
//
//  - Snow falls in three layers (far, middle, near) for depth. The near
//    flakes part around the cursor, and moving the mouse sideways blows them
//    like wind.
//  - Middle and near flakes can land on "ledges": the text of each h1/h2 and
//    any element marked data-snow-ledge (the pond, the project cards, the desk,
//    the resume button). Snow piles up there in little drifts that slump,
//    melt slowly, and get shaken off when you scroll fast.
//  - On desktop, frost slowly creeps in from the edges of the window over the
//    first half minute. Move the mouse over it to wipe it away; it fogs back
//    up after a while.

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; layer: 0 | 1 | 2 };
type Clump = { x: number; y: number; vx: number; vy: number; r: number; life: number };
type Ledge = { el: Element; x: number; pageY: number; w: number; h: Float32Array; cap: number };

export type Theme = "light" | "dark";

const CELL = 3;
const LAYER_SPEED = [22, 42, 70];
const LAYER_R: [number, number][] = [
  [0.7, 1.3],
  [1.3, 2.1],
  [2.1, 3.3],
];
const LAND_CHANCE = [0, 0.45, 0.85];

const COLORS = {
  dark: {
    flake: ["rgba(255,255,255,0.35)", "rgba(255,255,255,0.65)", "rgba(255,255,255,0.92)"],
    drift: "#f4f7fb",
    edge: "rgba(255,255,255,0.95)",
    shadow: "rgba(0,0,0,0.55)",
    frost: [255, 255, 255],
  },
  light: {
    flake: ["rgba(148,163,184,0.45)", "rgba(148,163,184,0.7)", "rgba(125,141,163,0.85)"],
    drift: "#e3eaf2",
    edge: "rgba(100,116,139,0.6)",
    shadow: "rgba(15,23,42,0.18)",
    frost: [196, 214, 232],
  },
};

// a small seeded generator, so the first drifts and the frost pattern look the
// same on every visit
function seeded(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

export function startWinter(
  snow: HTMLCanvasElement,
  frost: HTMLCanvasElement | null,
  opts: { theme: Theme; mobile: boolean; onFrost?: () => void },
) {
  const sctx = snow.getContext("2d")!;
  const fctx = frost?.getContext("2d") ?? null;
  let theme = opts.theme;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let flakes: Flake[] = [];
  const clumps: Clump[] = [];
  let ledges: Ledge[] = [];
  let raf = 0;
  let last = performance.now();
  let lastScroll = window.scrollY;
  let mouse = { x: -9999, y: -9999, vx: 0, has: false };
  let wind = 0;
  const rnd = Math.random;

  /* ---------- sizes and flakes ---------- */

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    for (const c of [snow, frost]) {
      if (!c) continue;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = opts.mobile ? 55 : Math.round(Math.min(160, (W * H) / 9000));
    const old = flakes;
    flakes = Array.from({ length: count }, (_, i) => old[i] ?? newFlake(true));
    findLedges();
    if (fctx) buildFrost();
  }

  function newFlake(anywhere: boolean): Flake {
    const roll = rnd();
    const layer = (roll < 0.45 ? 0 : roll < 0.8 ? 1 : 2) as 0 | 1 | 2;
    const [r0, r1] = LAYER_R[layer];
    return {
      x: rnd() * W,
      y: anywhere ? rnd() * H : -10 - rnd() * 40,
      r: r0 + rnd() * (r1 - r0),
      vy: LAYER_SPEED[layer] * (0.8 + rnd() * 0.4),
      sway: 6 + rnd() * 14,
      phase: rnd() * Math.PI * 2,
      layer,
    };
  }

  /* ---------- ledges ---------- */

  function measure(el: Element) {
    // headings: just the words, not the full-width block
    if (el.matches("h1, h2") && !el.hasAttribute("data-snow-ledge")) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getClientRects()[0];
      return r ? { x: r.left, y: r.top + 2, w: r.width, cap: 8 } : null;
    }
    const r = el.getBoundingClientRect();
    // keep off the rounded corners
    const inset = Math.min(18, r.width * 0.08);
    return { x: r.left + inset, y: r.top, w: r.width - inset * 2, cap: 14 };
  }

  function findLedges() {
    const prev = new Map(ledges.map((l) => [l.el, l]));
    const next: Ledge[] = [];
    document.querySelectorAll("main h1, main h2, [data-snow-ledge]").forEach((el) => {
      const m = measure(el);
      if (!m || m.w < 30) return;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") return;
      const cells = Math.max(2, Math.round(m.w / CELL));
      const old = prev.get(el);
      let h: Float32Array;
      if (old && old.h.length === cells) h = old.h;
      else {
        h = new Float32Array(cells);
        // a light dusting to start with, so the page already looks snowed on
        const r = seeded(Math.round(m.w * 7 + m.y));
        let v = m.cap * 0.5;
        for (let i = 0; i < cells; i++) {
          v = Math.max(m.cap * 0.3, Math.min(m.cap * 0.7, v + (r() - 0.5) * 1.2));
          h[i] = v * taper(i, cells);
        }
      }
      next.push({ el, x: m.x, pageY: m.y + window.scrollY, w: m.w, h, cap: m.cap });
    });
    ledges = next;
  }

  const taper = (i: number, n: number) => Math.min(1, Math.min(i, n - 1 - i) / 4 + 0.15);

  function deposit(l: Ledge, x: number, amount: number) {
    const c = Math.round((x - l.x) / CELL);
    const spread = [0.5, 0.8, 1, 0.8, 0.5];
    for (let k = -2; k <= 2; k++) {
      const i = c + k;
      if (i < 0 || i >= l.h.length) continue;
      l.h[i] = Math.min(l.cap * taper(i, l.h.length), l.h[i] + amount * spread[k + 2]);
    }
  }

  function settle(l: Ledge, dt: number) {
    const h = l.h;
    for (let i = 0; i < h.length - 1; i++) {
      // snow slumps instead of standing in spikes
      const d = h[i] - h[i + 1];
      if (Math.abs(d) > 1.4) {
        const move = d * 0.2;
        h[i] -= move;
        h[i + 1] += move;
      }
    }
    for (let i = 0; i < h.length; i++) h[i] = Math.max(0, h[i] - 0.025 * dt);
  }

  function shake(l: Ledge, top: number, strength: number) {
    // a fast scroll knocks some of the snow off the edge
    for (let i = 0; i < l.h.length; i++) {
      const lose = Math.max(0, l.h[i] - 0.8) * strength;
      if (lose <= 0) continue;
      l.h[i] -= lose;
      if (clumps.length < 120 && rnd() < 0.12 * lose) {
        clumps.push({
          x: l.x + i * CELL,
          y: top - l.h[i],
          vx: (rnd() - 0.5) * 40,
          vy: -20 - rnd() * 30,
          r: 1 + rnd() * 1.6,
          life: 1,
        });
      }
    }
  }

  /* ---------- frost ---------- */

  let frostPattern: HTMLCanvasElement | null = null;
  let wipe: HTMLCanvasElement | null = null;
  let wctx: CanvasRenderingContext2D | null = null;
  const frostStart = performance.now();
  let frostLevel = 0;
  let frostTick = 0;
  let toldFrost = false;
  const FROST_SCALE = 0.5;
  const WIPE_SCALE = 0.25;

  function buildFrost() {
    const pw = Math.round(W * FROST_SCALE);
    const ph = Math.round(H * FROST_SCALE);
    frostPattern = document.createElement("canvas");
    frostPattern.width = pw;
    frostPattern.height = ph;
    const p = frostPattern.getContext("2d")!;
    const [cr, cg, cb] = COLORS[theme].frost;
    const ink = (a: number) => `rgba(${cr},${cg},${cb},${a})`;

    // fog thickest in the corners and along the edges, clear in the middle
    const edge = (x: number, y: number) => {
      const dx = Math.min(x, pw - x) / pw;
      const dy = Math.min(y, ph - y) / ph;
      return Math.max(0, 1 - Math.min(dx * 6, dy * 14, Math.hypot(dx, dy) * 4.6));
    };
    const fogMax = theme === "light" ? 0.6 : 0.32;
    const img = p.createImageData(pw, ph);
    const r = seeded(11);
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const e = edge(x, y);
        if (e <= 0) continue;
        const i = (y * pw + x) * 4;
        img.data[i] = cr;
        img.data[i + 1] = cg;
        img.data[i + 2] = cb;
        img.data[i + 3] = Math.round(255 * Math.min(fogMax, e * e * fogMax * (0.75 + r() * 0.35)));
      }
    }
    p.putImageData(img, 0, 0);

    // ice crystals: little branching ferns, more of them near the edges
    p.lineCap = "round";
    for (let n = 0; n < 2600; n++) {
      const x = r() * pw;
      const y = r() * ph;
      const e = edge(x, y);
      if (e < 0.2 || r() > e) continue;
      // feathers grow in from the nearest edge
      const inward = Math.atan2(ph / 2 - y, pw / 2 - x) + (r() - 0.5) * 1.6;
      fern(p, x, y, inward, 3 + r() * 9 * e, r() < 0.5 ? 1 : 2, ink(0.15 + e * 0.35), r);
    }

    wipe = document.createElement("canvas");
    wipe.width = Math.round(W * WIPE_SCALE);
    wipe.height = Math.round(H * WIPE_SCALE);
    wctx = wipe.getContext("2d")!;
  }

  function fern(
    p: CanvasRenderingContext2D,
    x: number,
    y: number,
    a: number,
    len: number,
    depth: number,
    color: string,
    r: () => number,
  ) {
    const x2 = x + Math.cos(a) * len;
    const y2 = y + Math.sin(a) * len;
    p.strokeStyle = color;
    p.lineWidth = 0.3 + depth * 0.2;
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(x2, y2);
    p.stroke();
    if (depth <= 0) return;
    const branches = 2 + Math.floor(r() * 2);
    for (let b = 1; b <= branches; b++) {
      const t = b / (branches + 1);
      const bx = x + (x2 - x) * t;
      const by = y + (y2 - y) * t;
      const bl = len * (0.45 - t * 0.2);
      fern(p, bx, by, a + Math.PI / 3, bl, depth - 1, color, r);
      fern(p, bx, by, a - Math.PI / 3, bl, depth - 1, color, r);
    }
  }

  function wipeAt(x: number, y: number) {
    if (!wctx) return;
    const s = WIPE_SCALE;
    const g = wctx.createRadialGradient(x * s, y * s, 0, x * s, y * s, 70 * s);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.6, "rgba(0,0,0,0.8)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    wctx.globalCompositeOperation = "source-over";
    wctx.fillStyle = g;
    wctx.beginPath();
    wctx.arc(x * s, y * s, 70 * s, 0, Math.PI * 2);
    wctx.fill();
  }

  function drawFrost(now: number, dt: number) {
    if (!fctx || !frostPattern || !wipe || !wctx) return;
    frostTick += dt;
    if (frostTick < 1 / 30) return; // 30 fps is plenty for frost
    frostTick = 0;
    // fogs up over the first half minute, the way a window does
    frostLevel = Math.min(1, Math.max(0, (now - frostStart - 3000) / 30000));
    if (frostLevel > 0.35 && !toldFrost) {
      toldFrost = true;
      opts.onFrost?.();
    }
    // wiped glass slowly fogs back over
    wctx.globalCompositeOperation = "destination-out";
    wctx.fillStyle = "rgba(0,0,0,0.012)";
    wctx.fillRect(0, 0, wipe.width, wipe.height);

    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, frost!.width, frost!.height);
    fctx.globalCompositeOperation = "source-over";
    fctx.globalAlpha = frostLevel;
    fctx.drawImage(frostPattern, 0, 0, frost!.width, frost!.height);
    fctx.globalAlpha = 1;
    fctx.globalCompositeOperation = "destination-out";
    fctx.drawImage(wipe, 0, 0, frost!.width, frost!.height);
    fctx.globalCompositeOperation = "source-over";
  }

  /* ---------- the loop ---------- */

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const sy = window.scrollY;
    const dy = sy - lastScroll;
    lastScroll = sy;

    // the mouse's sideways speed becomes wind, which dies down again
    wind += (mouse.vx * 0.9 - wind) * Math.min(1, dt * 2);
    mouse.vx *= Math.pow(0.05, dt);

    const c = COLORS[theme];
    sctx.clearRect(0, 0, W, H);

    // where the ledges are on screen this frame
    const onScreen: { l: Ledge; top: number }[] = [];
    for (const l of ledges) {
      const top = l.pageY - sy;
      if (top > -30 && top < H + 30) onScreen.push({ l, top });
    }

    if (Math.abs(dy) > 45) for (const { l, top } of onScreen) shake(l, top, Math.min(0.5, Math.abs(dy) / 300));

    // flakes
    for (let layer = 0 as 0 | 1 | 2; layer <= 2; layer++) {
      sctx.fillStyle = c.flake[layer];
      sctx.beginPath();
      const depth = 0.3 + layer * 0.35;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.layer !== layer) continue;
        const prevY = f.y;
        f.phase += dt * (0.6 + layer * 0.3);
        f.x += (Math.sin(f.phase) * f.sway + wind * depth) * dt;
        f.y += f.vy * dt - dy * depth * 0.25;

        // near flakes part around the cursor
        if (layer > 0 && mouse.has) {
          const ddx = f.x - mouse.x;
          const ddy = f.y - mouse.y;
          const d2 = ddx * ddx + ddy * ddy;
          const R = 90;
          if (d2 < R * R && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const push = ((R - d) / R) * 160 * depth * dt;
            f.x += (ddx / d) * push;
            f.y += (ddy / d) * push * 0.6;
          }
        }

        // landing on a ledge
        if (layer > 0 && dy === 0) {
          for (const { l, top } of onScreen) {
            if (f.x < l.x || f.x > l.x + l.w) continue;
            const ci = Math.min(l.h.length - 1, Math.max(0, Math.round((f.x - l.x) / CELL)));
            const surface = top - l.h[ci];
            if (prevY < surface && f.y >= surface) {
              if (rnd() < LAND_CHANCE[layer]) {
                deposit(l, f.x, f.r * 0.55);
                flakes[i] = newFlake(false);
              }
              break;
            }
          }
        }

        if (f.y > H + 12 || f.y < -60) {
          flakes[i] = newFlake(false);
          if (dy < 0) flakes[i].y = H + 10 - rnd() * 20; // scrolling up: snow comes from below
          continue;
        }
        if (f.x < -10) f.x += W + 20;
        else if (f.x > W + 10) f.x -= W + 20;
        sctx.moveTo(f.x + f.r, f.y);
        sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      sctx.fill();
    }

    // drifts, drawn as a soft curve through the heights
    for (const { l, top } of onScreen) {
      settle(l, dt);
      const pts = (i: number) => [l.x + i * CELL, top - l.h[i]] as const;
      const surface = () => {
        const [x0, y0] = pts(0);
        sctx.moveTo(x0, y0);
        for (let i = 1; i < l.h.length - 1; i++) {
          const [x, y] = pts(i);
          const [nx, ny] = pts(i + 1);
          sctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        }
        const [xe, ye] = pts(l.h.length - 1);
        sctx.lineTo(xe, ye);
      };
      sctx.beginPath();
      sctx.moveTo(l.x, top + 0.5);
      surface();
      sctx.lineTo(l.x + l.w, top + 0.5);
      sctx.closePath();
      sctx.save();
      sctx.shadowColor = c.shadow;
      sctx.shadowBlur = 4;
      sctx.shadowOffsetY = 1;
      sctx.fillStyle = c.drift;
      sctx.fill();
      sctx.restore();
      sctx.beginPath();
      surface();
      sctx.strokeStyle = c.edge;
      sctx.lineWidth = theme === "light" ? 0.9 : 0.6;
      sctx.stroke();
    }

    // clumps knocked off by scrolling
    sctx.fillStyle = c.drift;
    for (let i = clumps.length - 1; i >= 0; i--) {
      const k = clumps[i];
      k.vy += 420 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt - dy;
      k.life -= dt * 0.9;
      if (k.life <= 0 || k.y > H + 10) {
        clumps.splice(i, 1);
        continue;
      }
      sctx.globalAlpha = Math.max(0, k.life);
      sctx.beginPath();
      sctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
      sctx.fill();
      if (theme === "light") {
        sctx.strokeStyle = c.edge;
        sctx.lineWidth = 0.5;
        sctx.stroke();
      }
    }
    sctx.globalAlpha = 1;

    drawFrost(now, dt);
  }

  /* ---------- input and lifecycle ---------- */

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (mouse.has) mouse.vx = mouse.vx * 0.7 + (e.clientX - mouse.x) * 4 * 0.3;
    mouse = { ...mouse, x: e.clientX, y: e.clientY, has: true };
    wipeAt(e.clientX, e.clientY);
  };
  const onLeave = () => (mouse = { ...mouse, has: false, x: -9999, y: -9999 });
  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  resize();
  const ro = new ResizeObserver(() => findLedges());
  ro.observe(document.body);
  const relayout = window.setInterval(findLedges, 2500); // images and fonts settle late
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    setTheme(t: Theme) {
      if (t === theme) return;
      theme = t;
      if (fctx) buildFrost();
    },
    stop() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.clearInterval(relayout);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
