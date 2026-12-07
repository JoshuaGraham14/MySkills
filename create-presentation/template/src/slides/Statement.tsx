import { AnimatePresence, motion, type Variants } from "motion/react";
import { RevealLine, REVEAL } from "../components/RevealLine";
import type { SlideProps } from "../deck/nav";
import { easeIn, easeOut, slideV } from "../motion";

// A statement in three presses. Press 1: "Every slide makes one point." Press 2: the headline
// makes room and three bad habits get struck out. Press 3: what's left, the real claim.
const AT = [0.2, 0.42];

const dotV: Variants = {
  hidden: { opacity: 0, y: "-30%", scale: 0.4 },
  show: {
    opacity: 1,
    y: "0%",
    scale: 1,
    transition: { delay: AT[1] + REVEAL + 0.05, type: "spring", stiffness: 300, damping: 13 },
  },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

// press 2 starts once the headline has moved up
const MOVE = 0.7;
const NOT = ["Busy", "Wordy", "Forgettable"];

const wordV: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: MOVE + i * 0.22, duration: 0.6, ease: easeOut } }),
  exit: { opacity: 0, y: 16, transition: { duration: 0.25, ease: easeIn } },
};

const strikeV: Variants = {
  hidden: { scaleX: 0 },
  show: (i: number) => ({ scaleX: 1, transition: { delay: MOVE + 0.75 + i * 0.22, duration: 0.45, ease: easeOut } }),
  exit: { scaleX: 0, transition: { duration: 0.2 } },
};

export function Statement({ step }: SlideProps) {
  const more = step >= 1;
  const claim = step >= 2;
  return (
    <motion.section className="slide" initial="hidden" animate="show" exit="exit" variants={slideV}>
      <h2 className={`headline st__h${more ? " is-up" : ""}`} aria-label="Every slide makes one point.">
        <RevealLine delay={AT[0]} order={0} className="st__lead">
          Every slide makes
        </RevealLine>
        <RevealLine delay={AT[1]} order={1} block="var(--pale)" className="st__word">
          one point
          <motion.span className="st__dot" variants={dotV}>
            .
          </motion.span>
        </RevealLine>
      </h2>

      <AnimatePresence propagate>
        {more && (
          <motion.div key="more" className="st__more" exit="exit">
            <ul className="st__not" aria-label="Not busy, wordy or forgettable">
              {NOT.map((w, i) => (
                <motion.li key={w} custom={i} variants={wordV}>
                  {w}
                  <motion.i custom={i} variants={strikeV} aria-hidden="true" />
                </motion.li>
              ))}
            </ul>
            <AnimatePresence propagate>
              {claim && (
                <motion.p key="claim" className="headline st__claim" initial="hidden" animate="show" exit="exit">
                  <RevealLine delay={0.1} order={0}>
                    The talk carries <span className="hl-accent">the rest.</span>
                  </RevealLine>
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
