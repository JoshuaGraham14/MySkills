import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { DotField, type Pulse } from "./components/DotField";
import { ScriptPanel } from "./components/ScriptPanel";
import { StudioChrome } from "./components/StudioChrome";
import { nav } from "./deck/nav";
import { slides, type Theme } from "./deck/slides";
import type { Handover } from "./deck/theme";
import { easeIn, easeInOut } from "./motion";

// Position is (slide, step). Right/clicker steps through a slide's reveals, then moves on; left
// steps back, and arriving on an earlier slide lands on its last step (fully revealed).

type Pos = { index: number; step: number };

// `#/12.3` is slide 12, step 3. `#/statement.1` finds the slide by its id instead, so a link
// to a slide still works after slides are added before it.
function readHash(): Pos {
  const [s, st] = location.hash.replace("#/", "").split(".");
  const byId = slides.findIndex((d) => d.id === s);
  const index = byId >= 0 ? byId : Number(s) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= slides.length) return { index: 0, step: 0 };
  const step = Math.max(0, Math.min(slides[index].steps - 1, Number(st) || 0));
  return { index, step };
}

function writeHash({ index, step }: Pos) {
  history.replaceState(null, "", `#/${index + 1}${step ? `.${step}` : ""}`);
}

function useStageScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  return scale;
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.isContentEditable);

// The handover between looks. PLAIN fades the window's colour over. LIGHTS_OUT dips the whole
// window to black: the old look's slide, chrome and dots leave under it, the window's colour
// changes at the darkest point, and the new look wakes up (its dots spread out from the new slide,
// its header comes in). The next slide only mounts once it's dark, so its entrance plays in the
// light. The template has one look, so only PLAIN is in use; a second look picks its handover here.
const LIGHTS = { down: 0.8, dark: 0.25, up: 0.9 };
const LIGHTS_TOTAL = LIGHTS.down + LIGHTS.dark + LIGHTS.up;
export const LIGHTS_OUT: Handover = { hold: LIGHTS.down + LIGHTS.dark, lights: true, background: 0 };
const PLAIN: Handover = { hold: 0, lights: false, background: 0.8 };

function handoverFor(_from: Theme, _to: Theme): Handover {
  return PLAIN;
}

type Change = Handover & { theme: Theme; n: number; t0: number; origin: { x: number; y: number } };

export function Deck() {
  const [pos, setPos] = useState<Pos>(readHash);
  const [run, setRun] = useState(0); // bump to replay the current slide
  const [scriptOpen, setScriptOpen] = useState(false);
  const [pulse, setPulse] = useState<Pulse>({ key: 0, x: 0, y: 0 });
  const posRef = useRef(pos);
  posRef.current = pos;
  const scale = useStageScale();

  const arrive = useCallback((next: Pos, dir: 1 | -1) => {
    const cur = posRef.current;
    if (next.index === cur.index && next.step === cur.step) return;
    if (next.index !== cur.index) {
      nav.dir = dir;
      const p = slides[next.index].pulse;
      setPulse((q) => ({ key: q.key + 1, x: p.x, y: p.y }));
    }
    setPos(next);
    writeHash(next);
  }, []);

  const next = useCallback(() => {
    const { index, step } = posRef.current;
    if (step < slides[index].steps - 1) arrive({ index, step: step + 1 }, 1);
    else if (index < slides.length - 1) arrive({ index: index + 1, step: 0 }, 1);
  }, [arrive]);

  const prev = useCallback(() => {
    const { index, step } = posRef.current;
    if (step > 0) arrive({ index, step: step - 1 }, -1);
    else if (index > 0) arrive({ index: index - 1, step: slides[index - 1].steps - 1 }, -1);
  }, [arrive]);

  // a link to `#/<slide-id>` (the contents slide's rows) jumps straight to that slide
  useEffect(() => {
    const onHash = () => {
      const p = readHash();
      arrive(p, p.index >= posRef.current.index ? 1 : -1);
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, [arrive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      // Clickers send PageDown/PageUp or the arrow keys.
      if (["arrowright", "pagedown", " ", "enter"].includes(k)) next();
      else if (["arrowleft", "pageup", "backspace"].includes(k)) prev();
      else if (k === "s") setScriptOpen((o) => !o);
      else if (k === "escape") setScriptOpen(false);
      else if (k === "r") setRun((r) => r + 1);
      else if (k === "f") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      } else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [next, prev]);

  const slide = slides[pos.index];
  const { Component } = slide;

  // The section's look, and the last time it changed. Worked out during render (not in an effect)
  // so the very render that changes the theme already holds the next slide back.
  const theme = slide.theme ?? "studio";
  const change = useRef<Change>({ ...PLAIN, hold: 0, theme, n: 0, t0: -1e9, origin: slide.pulse });
  if (change.current.theme !== theme) {
    const h = handoverFor(change.current.theme, theme);
    change.current = { ...h, theme, n: change.current.n + 1, t0: performance.now(), origin: slide.pulse };
  }
  const h = change.current;
  const first = h.n === 0;
  const at = first ? 0 : h.hold; // when the new look starts coming in
  const holding = performance.now() - h.t0 < h.hold * 1000;
  const [, wake] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!holding) return;
    const t = window.setTimeout(wake, h.hold * 1000 - (performance.now() - h.t0) + 16);
    return () => window.clearTimeout(t);
  });

  // the window's own colour: switched at the darkest point under a lights-out, faded otherwise
  const viewportStyle: CSSProperties = {
    transition: h.lights ? `background-color 0s linear ${LIGHTS.down}s` : `background-color ${h.background}s ease`,
  };

  return (
    <div className={`viewport theme-${theme}`} style={viewportStyle}>
      {/* each look's backdrop, behind the stage and out to every edge of the screen */}
      <AnimatePresence>
        {theme === "studio" && (
          <motion.div key="studio" className="backdrop" exit={{ opacity: 0, transition: { duration: 0.6, ease: easeIn } }}>
            <DotField
              origin={first ? { x: 260, y: 860 } : h.origin}
              delay={first ? 0.1 : at}
              speed={first ? 1500 : 1100}
              pulse={pulse}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="stage" style={{ "--scale": scale } as CSSProperties}>
        <AnimatePresence>
          {theme === "studio" && <StudioChrome key="studio" at={at} />}
        </AnimatePresence>
        <AnimatePresence mode="wait">{!holding && <Component key={`${slide.id}-${run}`} step={pos.step} />}</AnimatePresence>
      </div>

      {h.lights && h.n > 0 && (
        <motion.div
          key={h.n}
          className="lights"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{
            duration: LIGHTS_TOTAL,
            times: [0, LIGHTS.down / LIGHTS_TOTAL, (LIGHTS.down + LIGHTS.dark) / LIGHTS_TOTAL, 1],
            ease: [easeInOut, "linear", easeInOut],
          }}
        />
      )}

      <ScriptPanel
        open={scriptOpen}
        slide={slide}
        index={pos.index}
        total={slides.length}
        onClose={() => setScriptOpen(false)}
        onPrev={prev}
        onNext={next}
      />
    </div>
  );
}
