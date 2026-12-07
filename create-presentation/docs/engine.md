# The deck engine

A React + Vite + Motion app that plays a talk like a slide deck: a 1920 x 1080 stage scaled to
fit the window, arrow-key navigation with reveal steps, a look (theme) per section with its own
chrome, backdrop and handover, and a script panel for the speaker notes. Everything below is in
`template/`.

## Files

| file | what |
|---|---|
| `src/deck/slides.ts` | the running order: one `SlideDef` per slide |
| `src/Deck.tsx` | navigation, the hash, the looks and their handovers, the stage fit |
| `src/deck/nav.ts` | `nav.dir` (1 forward, -1 back) and `SlideProps = { step }` |
| `src/deck/theme.ts` | the contract a look implements: `ChromeProps`, `BackdropProps`, `Handover` |
| `src/motion.ts` | the shared easings and `slideV` |
| `src/config.ts` | presenter, role, the brand name top left and the tag top right |
| `src/assets.ts` | every image, built into the bundle |
| `src/main.tsx` | font imports and the startup font load |
| `src/components/StudioChrome.tsx` | the look's header: the mark top left, the tag top right |
| `src/components/ScriptPanel.tsx` + the `script-store` plugin in `vite.config.ts` | press S: the slide's notes, saved to `script/<slide-id>.md` as you type |
| `script/README.md` | how the notes files are named and written |
| `design/posters.sh` | a still for every video (ffmpeg) |

## A slide

```ts
{ id: "statement", name: "A headline with reveals and a strike-through", steps: 3,
  pulse: { x: 300, y: 640 }, Component: Statement }
```

- `id` names the notes file and the hash (`#/statement.2`), so keep it stable. Link and refer
  by id: numbers shift every time a slide goes in.
- `steps` is how many presses the slide takes before the next slide (its reveals). The component
  gets `step` (0-based) and renders what that press shows.
- `pulse` is where the dot-grid ripple starts when it arrives (stage px).
- `theme` is the look (Studio when absent). Changing theme between two slides plays that look's
  handover; `chromeFrom` holds a look's header back for a slide's first presses.

A slide component is a `<motion.section className="slide" initial="hidden" animate="show"
exit="exit" variants={slideV}>`. Its children use variants with the same three names (`hidden`,
`show`, `exit`) and a `custom` delay, so one press reveals things in a written order. Things a
later press adds go in `<AnimatePresence propagate>` keyed by what they are. `src/slides/Statement.tsx`
is the worked example: a headline, then three words struck through, then the real claim.

## Navigation

- Right, PageDown, Space, Enter: next step, then next slide. Left, PageUp, Backspace: back.
- S notes, Esc closes them, R replays the slide, F full screen.
- The hash is `#/<n>.<step>` (1-based) and accepts `#/<id>.<step>`. A link to `#/<id>` jumps there
  (the `hashchange` effect), with the direction worked out, so entrances play the right way.
- Arriving backwards (`nav.dir === -1`) a slide should show its step finished, not replay it: the
  shared reveals (`RevealLine`) already do this.

## Looks

Each look has a chrome (inside the stage, for what stays put: logo, tag) and a backdrop (at window
level, behind the stage, so it reaches every edge of a screen that isn't 16:9). The Deck mounts a
look's pair while its slides are up and plays their exits when the theme changes.
`handoverFor(from, to)` in `Deck.tsx` picks the handover:

| handover | what |
|---|---|
| `PLAIN` | the window colour fades over 0.8s (the template's only look uses this) |
| `LIGHTS_OUT` | down 0.8s, dark 0.25s, the colour switches at the darkest point, the next slide mounts only then, up 0.9s: good for a dramatic change of look |

A new look: a chrome and a backdrop component, a CSS file scoped under `.viewport.theme-<name>`
with its own class prefix, a handover, and a line in each of `Theme` (`slides.ts`), `handoverFor`
and the two `AnimatePresence` blocks in `Deck.tsx`. Import its CSS in `main.tsx` and add its
fonts to the startup list there.

## Patterns worth copying

These worked in a real talk; build them from the engine's pieces.

| pattern | how |
|---|---|
| a tile zooms from a grid into the corner and becomes the next slides' header | a header component rendered on every slide of the run, at the same place, with `slideV` left off those slides so it doesn't fade between them |
| a recorded demo that keeps playing while the points beside it change | one slide with many steps: the video stays mounted, the points are keyed by step in `AnimatePresence` |
| a quiz card: quote, guess, a redaction bar slides off, the clip plays | steps for the reveal; the clip with `useVideoFallback` and its still |
| the same cards piling up, then one red strike through the words | the strike-through in `Statement` (`strikeV`), on more items |
| a real app rebuilt as one continuous slide | one slide, many steps, a clock that stops once the slide starts leaving |
| a contents slide with links | rows that are links to `#/<slide-id>` |

## Gotchas

- `AnimatePresence mode="wait"` blanks the stage between slides. Something that has to carry on
  across a change (an app walkthrough) is one slide with many steps.
- A nested `AnimatePresence` without `propagate` keeps its children at full opacity through the
  slide's exit, then they vanish at once. Use `propagate` and `slideV`.
- `slideV` fades the whole page on exit. A slide whose header is meant to stay put into the next
  slide leaves `slideV` off, or the header blinks.
- Re-rendering during an exit duplicates the leaving rows (React duplicate keys): stop clocks once
  the slide starts leaving.
- Images go through `src/assets.ts` (`?inline`), fonts are all loaded at startup, and each video
  takes `useVideoFallback` with a still: see `hosting.md` for why.
- A command line that starts a long-running dev server can be backgrounded or killed by some agent
  setups. If `bun run dev` dies that way, put it in a script file and run the file.
