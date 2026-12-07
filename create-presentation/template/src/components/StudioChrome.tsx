import { motion, type Variants } from "motion/react";
import { useMemo } from "react";
import { talk } from "../config";
import { easeOut } from "../motion";

// What stays put while the Studio slides change underneath: the header (the dot grid behind it is
// the Deck's, at window level). It animates in on first load, and again whenever the deck comes
// back to this look from another section, `at` seconds in (after the lights-out).
// The mark is a dot and the brand's name from src/config.ts. Swap in a logo the same way: an
// inline SVG whose parts each take a variant, so it can assemble rather than just fade in.

const makeV = (at: number) => ({
  dot: {
    hidden: { scale: 0, opacity: 0 },
    show: { scale: 1, opacity: 1, transition: { delay: at + 0.15, type: "spring", stiffness: 420, damping: 16 } },
  } satisfies Variants,
  word: {
    hidden: { x: -40, opacity: 0 },
    show: { x: 0, opacity: 1, transition: { delay: at + 0.4, duration: 0.9, ease: easeOut } },
  } satisfies Variants,
  tag: {
    hidden: { opacity: 0, y: -12 },
    show: { opacity: 1, y: 0, transition: { delay: at + 0.35, duration: 0.7, ease: easeOut } },
  } satisfies Variants,
});

export function StudioChrome({ at = 0 }: { at?: number }) {
  const v = useMemo(() => makeV(at), [at]);
  return (
    <motion.div
      className="chrome"
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      <header className="chrome__top">
        <span className="mark">
          <motion.span className="mark__dot" variants={v.dot} aria-hidden="true" />
          <motion.span variants={v.word}>{talk.brand}</motion.span>
        </span>
        <motion.span className="chip" variants={v.tag}>
          {talk.tag}
        </motion.span>
      </header>
    </motion.div>
  );
}
