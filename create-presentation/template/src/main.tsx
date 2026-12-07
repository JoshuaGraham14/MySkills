import "@fontsource/bricolage-grotesque/700.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { Deck } from "./Deck";

// Hold the first frame until the fonts are in, so the intro never animates in a fallback face.
// Every face the deck uses is loaded here, not just the opening ones: on a hosted copy a video
// request can block the host for a while (see src/assets.ts), and a face first asked for then
// would never arrive. Add a face here when a slide starts using one.
const FACES = ['700 100px "Bricolage Grotesque"', '400 20px "Inter"', '500 20px "Inter"'];
// Never wait more than 3s, though: if the host isn't answering, start anyway and let them land.
await Promise.race([
  Promise.all(FACES.map((f) => document.fonts.load(f, "Aa1\u00a3"))).catch(() => undefined),
  new Promise((r) => window.setTimeout(r, 3000)),
]);

// No StrictMode: its dev-only double mount can leave a slide stuck mid-transition.
createRoot(document.getElementById("root")!).render(<Deck />);
