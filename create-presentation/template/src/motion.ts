import type { Variants } from "motion/react";

// One motion language for the whole deck: a long, smooth ease-out for arrivals.
export const easeOut = [0.16, 1, 0.3, 1] as const;
export const easeInOut = [0.65, 0, 0.35, 1] as const;
export const easeIn = [0.7, 0, 0.84, 0] as const;

// On a slide's own <motion.section>: when it leaves, the whole page fades out together, so
// nothing on it (a bracket in its own AnimatePresence, a plain heading) outlasts the rest and then
// vanishes at once. Its children still play their own exits inside the fade.
// Leave it off a slide whose header is meant to stay put into the next slide: a page fade would
// make the header blink out and back.
export const slideV: Variants = {
  hidden: {},
  show: {},
  exit: { opacity: 0, transition: { duration: 0.35, ease: easeIn } },
};
