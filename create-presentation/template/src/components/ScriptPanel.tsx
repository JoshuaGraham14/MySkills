import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SlideDef } from "../deck/slides";
import { easeOut } from "../motion";

// Press S: a box for what you'll say on this slide. Every keystroke is saved (debounced) to
// script/<slide-id>.md through the dev server, with a copy in localStorage in case the server
// isn't there (e.g. a built copy of the deck).

type Status = "loading" | "saving" | "saved" | "local";

const KEY = (id: string) => `script:${id}`;

async function load(id: string): Promise<{ text: string; local: boolean }> {
  const cached = localStorage.getItem(KEY(id)) ?? "";
  try {
    const r = await fetch(`/__script/${id}`);
    if (!r.ok) throw new Error(String(r.status));
    const text = await r.text();
    return { text: text || cached, local: false };
  } catch {
    return { text: cached, local: true };
  }
}

async function store(id: string, text: string): Promise<boolean> {
  localStorage.setItem(KEY(id), text);
  try {
    const r = await fetch(`/__script/${id}`, { method: "PUT", body: text, keepalive: true });
    return r.ok;
  } catch {
    return false;
  }
}

type Props = {
  open: boolean;
  slide: SlideDef;
  index: number;
  total: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
};

export function ScriptPanel({ open, slide, index, total, onClose, onPrev, onNext }: Props) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("loading");
  const area = useRef<HTMLTextAreaElement>(null);
  const idRef = useRef(slide.id);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<{ id: string; text: string } | null>(null);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const p = pending.current;
    pending.current = null;
    if (!p) return;
    void store(p.id, p.text).then((ok) => {
      if (idRef.current === p.id && !pending.current) setStatus(ok ? "saved" : "local");
    });
  }, []);

  // Load the script for whichever slide is current, saving the previous one first.
  useEffect(() => {
    flush();
    idRef.current = slide.id;
    setStatus("loading");
    let live = true;
    void load(slide.id).then(({ text, local }) => {
      if (!live) return;
      setText(text);
      setStatus(local ? "local" : "saved");
    });
    return () => {
      live = false;
    };
  }, [slide.id, flush]);

  useEffect(() => {
    const onUnload = () => flush();
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [flush]);

  useEffect(() => {
    if (open) window.setTimeout(() => area.current?.focus(), 60);
    else flush();
  }, [open, flush]);

  const onChange = (v: string) => {
    setText(v);
    pending.current = { id: slide.id, text: v };
    setStatus("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 450);
  };

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const secs = Math.round((words / 150) * 60); // about 150 words a minute out loud
  const said = secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, "0")}s`;

  const label: Record<Status, string> = {
    loading: "Loading",
    saving: "Saving",
    saved: "Saved",
    local: "In this browser only",
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="script"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: easeOut } }}
          exit={{ opacity: 0, y: 18, transition: { duration: 0.2 } }}
          aria-label="Script"
        >
          <header className="script__head">
            <span className="script__kicker">Script</span>
            <span className="script__slide">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              <b>{slide.name}</b>
            </span>
            <span className={`script__status is-${status}`}>{label[status]}</span>
            <span className="script__nav">
              <button type="button" onClick={onPrev} aria-label="Previous slide">
                ‹
              </button>
              <button type="button" onClick={onNext} aria-label="Next slide">
                ›
              </button>
              <button type="button" onClick={onClose} aria-label="Close script">
                ✕
              </button>
            </span>
          </header>
          <textarea
            ref={area}
            className="script__text"
            value={text}
            spellCheck
            placeholder="What you'll say on this slide…"
            onChange={(e) => onChange(e.target.value)}
          />
          <footer className="script__foot">
            <span>
              {words} words, about {said} out loud
            </span>
            <span>{status === "local" ? "Dev server not reachable" : `script/${slide.id}.md`}</span>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
