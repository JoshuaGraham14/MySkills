import type { Pulse } from "../components/DotField";

// The contract between the Deck and a section's look. Each look (the template ships Studio)
// has a chrome, drawn inside the 1920 x 1080 stage (the header and anything else that stays put
// while its slides change), and a backdrop, drawn behind the stage at window level so it reaches
// every edge of a screen that isn't 16:9 (the Studio backdrop is its dot grid). The Deck mounts both while a slide of that theme is up and unmounts them, playing
// their exits, when the theme changes.

// `at`: seconds from the theme change until this look should start coming in. 0 on first load.
export type ChromeProps = { at: number };

// `origin`: the arriving slide's pulse point, where a reveal can spread from.
// `pulse`: the Deck's ripple, bumped on every slide change (pass it to a DotField).
export type BackdropProps = { at: number; origin: { x: number; y: number }; pulse: Pulse };

// How the deck changes from one look to another (either direction).
//   hold        seconds between the old slide leaving and the next slide mounting
//   lights      dip the whole window to black in between (LIGHTS_OUT in Deck.tsx)
//   background  seconds the window's own colour takes to fade over, when there's no lights-out
export type Handover = { hold: number; lights: boolean; background: number };
