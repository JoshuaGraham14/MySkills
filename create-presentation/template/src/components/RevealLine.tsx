import { motion, type Variants } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { nav } from "../deck/nav";
import { easeIn, easeInOut } from "../motion";

// The house reveal: a block sweeps across the line, the words appear under it at full cover, and
// it drains away. Used for every headline in the look so the deck has one voice.
export const REVEAL = 0.95;

type Timing = { delay: number; order: number };

const blockV: Variants = {
  hidden: { scaleX: 0, originX: 0 },
  show: ({ delay }: Timing) => ({
    scaleX: [0, 1, 1, 0],
    originX: [0, 0, 1, 1],
    transition: { delay, duration: REVEAL, times: [0, 0.46, 0.54, 1], ease: easeInOut },
  }),
  exit: { scaleX: 0, transition: { duration: 0 } },
};

const wordsV: Variants = {
  hidden: { opacity: 0, y: "0%" },
  show: ({ delay }: Timing) => ({
    opacity: 1,
    y: "0%",
    transition: { opacity: { delay: delay + REVEAL * 0.5, duration: 0.01 }, y: { duration: 0 } },
  }),
  exit: ({ order }: Timing) => ({
    y: nav.dir > 0 ? "-106%" : "106%",
    transition: { delay: order * 0.045, duration: 0.42, ease: easeIn },
  }),
};

type Props = {
  delay: number;
  order?: number; // exit stagger position
  block?: string; // block colour
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};

export function RevealLine({ delay, order = 0, block = "var(--accent)", className, style, children }: Props) {
  const timing: Timing = { delay, order };
  return (
    <span className={`rl ${className ?? ""}`} style={style}>
      <span className="rl__mask">
        <motion.span className="rl__words" custom={timing} variants={wordsV}>
          {children}
        </motion.span>
      </span>
      <motion.span className="rl__block" style={{ background: block }} custom={timing} variants={blockV} aria-hidden="true" />
    </span>
  );
}
