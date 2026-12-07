import type { ComponentType } from "react";
import type { SlideProps } from "./nav";
import { Title } from "../slides/Title";
import { Statement } from "../slides/Statement";

// The running order. `id` names the script file (script/<id>.md), so keep it stable when slides
// move around. `steps` is how many arrow presses the slide takes before moving on (reveals).
// `pulse` is where the dot-grid ripple starts when the slide arrives (stage coordinates).
// `theme` is the section's look: Studio unless it says otherwise. The chrome changes over when
// the theme does. A new look adds its name here (docs/engine.md, Looks).

export type Theme = "studio";

export type SlideDef = {
  id: string;
  name: string;
  steps: number;
  pulse: { x: number; y: number };
  theme?: Theme;
  chromeFrom?: number; // the press the look's header comes in on (earlier presses have the screen to themselves)
  Component: ComponentType<SlideProps>;
};

// The demo running order: a title and a headline with reveals, so a new deck starts from
// something that runs. Replace them with the real talk.
export const slides: SlideDef[] = [
  { id: "title", name: "Title, in the Studio look", steps: 1, pulse: { x: 300, y: 820 }, Component: Title },
  { id: "statement", name: "A headline with reveals and a strike-through", steps: 3, pulse: { x: 300, y: 640 }, Component: Statement },
];
