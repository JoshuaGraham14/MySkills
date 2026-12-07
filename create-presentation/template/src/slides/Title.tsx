import { motion, type Variants } from "motion/react";
import { talk } from "../config";
import { RevealLine, REVEAL } from "../components/RevealLine";
import type { SlideProps } from "../deck/nav";
import { easeOut, slideV } from "../motion";

// The title: a two-line headline bottom left, the comma popping in, the presenter bottom right.
const AT = [0.55, 0.78];

const commaV: Variants = {
  hidden: { opacity: 0, y: "-40%", rotate: -24 },
  show: {
    opacity: 1,
    y: "0%",
    rotate: 0,
    transition: { delay: AT[0] + REVEAL + 0.05, type: "spring", stiffness: 300, damping: 14 },
  },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

const metaV: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { delay: 1.75, duration: 0.9, ease: easeOut } },
  exit: { opacity: 0, transition: { duration: 0.25 } },
};

export function Title(_: SlideProps) {
  return (
    <motion.section className="slide" initial="hidden" animate="show" exit="exit" variants={slideV}>
      <h1 className="headline title__h1" aria-label="Big ideas, said simply">
        <RevealLine delay={AT[0]} order={0}>
          Big ideas
          <motion.span className="title__comma" variants={commaV}>
            ,
          </motion.span>
        </RevealLine>
        <RevealLine delay={AT[1]} order={1} block="var(--pale)">
          said simply
        </RevealLine>
      </h1>

      <motion.div className="title__meta" variants={metaV}>
        <span className="name">{talk.presenter}</span>
        <span className="role">{talk.role}</span>
      </motion.div>
    </motion.section>
  );
}
