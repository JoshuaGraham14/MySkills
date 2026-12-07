import { useEffect, useRef } from "react";

// The dot grid behind the Studio look, brought to life: a slow diagonal swell runs through
// it, the dots warm up under the pointer, and each slide change sends a ripple out from the new
// headline.
//
// Positions are in stage coordinates (the 1920 x 1080 slide space, so `origin` and the ripples
// line up with what's on the slide), but the grid carries on out to every edge of the window: on
// a screen that isn't 16:9 the bars either side of the stage have dots too. So mount it in a
// window-level layer, outside the scaled stage (the Deck does, per theme).
const SW = 1920;
const SH = 1080;
const GAP = 26;
const DOT = "255, 255, 255"; // white, faint at rest

export type Pulse = { key: number; x: number; y: number };

type Props = {
  origin?: { x: number; y: number }; // where the first reveal starts
  delay?: number; // seconds before the first reveal
  speed?: number; // how fast the reveal spreads, stage px a second
  pulse?: Pulse;
  rgb?: string; // dot colour, "r, g, b" (a dark look can run it in its own colour)
  base?: number; // resting dot opacity
  paused?: boolean; // stop drawing
};

export function DotField({
  origin = { x: 240, y: 880 },
  delay = 0,
  speed = 1500,
  pulse,
  rgb = DOT,
  base = 0.07,
  paused = false,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pulses = useRef<{ t0: number; x: number; y: number }[]>([]);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // a ripple per slide change, from the moment this grid is up (not the change that brought it in)
  const mountKey = useRef(pulse?.key);
  useEffect(() => {
    if (pulse && pulse.key > 0 && pulse.key !== mountKey.current) pulses.current.push({ t0: performance.now(), x: pulse.x, y: pulse.y });
  }, [pulse?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Slides can send their own ripple (e.g. an impact): dispatchEvent(new CustomEvent("deck:pulse", { detail: { x, y } }))
  useEffect(() => {
    const on = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      pulses.current.push({ t0: performance.now(), x, y });
    };
    window.addEventListener("deck:pulse", on);
    return () => window.removeEventListener("deck:pulse", on);
  }, []);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    // the stage's fit in the window (the same sum as the Deck's), and the window's edges in
    // stage coordinates
    let s = 1;
    let ox = 0;
    let oy = 0;
    const view = { x0: 0, y0: 0, x1: SW, y1: SH };
    let dots: { x: number; y: number; reach: number }[] = [];

    const layout = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      s = Math.min(w / SW, h / SH);
      ox = (w - SW * s) / 2;
      oy = (h - SH * s) / 2;
      view.x0 = -ox / s;
      view.y0 = -oy / s;
      view.x1 = (w - ox) / s;
      view.y1 = (h - oy) / s;
      // the stage's own grid, extended both ways, so the dots past its edges line up with it
      dots = [];
      const k = (v: number) => (v - GAP / 2) / GAP;
      for (let ky = Math.floor(k(view.y0)); ky <= Math.ceil(k(view.y1)); ky++) {
        for (let kx = Math.floor(k(view.x0)); kx <= Math.ceil(k(view.x1)); kx++) {
          const x = GAP / 2 + kx * GAP;
          const y = GAP / 2 + ky * GAP;
          dots.push({ x, y, reach: Math.hypot(x - origin.x, y - origin.y) });
        }
      }
    };
    layout();
    window.addEventListener("resize", layout);

    const pointer = { x: -9999, y: -9999, k: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX - ox) / s;
      pointer.y = (e.clientY - oy) / s;
    };
    window.addEventListener("pointermove", onMove);

    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (pausedRef.current) return;
      const t = (now - t0) / 1000 - delay;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      ctx.clearRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
      pointer.k += ((pointer.x > -999 ? 1 : 0) - pointer.k) * 0.06;
      const front = t * speed; // first reveal front, px from origin

      // live ripples: radius and fade for each
      const live = (pulses.current = pulses.current.filter((p) => now - p.t0 < 1800));
      const rings = live.map((p) => {
        const age = (now - p.t0) / 1000;
        return { x: p.x, y: p.y, r: age * 1500, k: Math.max(0, 1 - age / 1.6) };
      });

      for (const d of dots) {
        const seen = Math.min(1, Math.max(0, (front - d.reach) / 260));
        if (seen <= 0) continue;
        const p1 = (d.x * 0.82 + d.y * 0.57) / 210 - t * 0.55;
        const p2 = (d.x * -0.35 + d.y * 0.94) / 330 - t * 0.31;
        const swell = Math.pow(Math.max(0, Math.sin(p1)), 8) * 0.22 + Math.pow(Math.max(0, Math.sin(p2)), 10) * 0.12;
        const dp = Math.hypot(d.x - pointer.x, d.y - pointer.y);
        const glow = Math.exp(-(dp * dp) / (2 * 150 * 150)) * 0.42 * pointer.k;
        const edge = seen < 1 ? (1 - seen) * 0.5 : 0;
        let ring = 0;
        for (const r of rings) {
          const off = Math.hypot(d.x - r.x, d.y - r.y) - r.r;
          ring += Math.exp(-(off * off) / (2 * 70 * 70)) * 0.55 * r.k;
        }
        const a = (base + swell + glow + edge + ring) * seen;
        const rad = 1.15 + (glow + ring) * 1.6;
        ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, a).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
      window.removeEventListener("pointermove", onMove);
    };
  }, [origin.x, origin.y, delay, speed, rgb, base]);

  return <canvas ref={ref} className="dotfield" aria-hidden="true" />;
}
