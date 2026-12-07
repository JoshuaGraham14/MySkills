---
name: create-presentation
description: >-
  Build a talk as an HTML slide deck that wows the room, from the runnable React template in this
  skill (a re-brandable look with big type, reveal motion and a live dot grid, speaker notes, and
  tools that screenshot, film and record the deck). Use when someone wants a presentation, talk,
  deck or slides made, a slide added or changed in one, a deck re-branded, checked before it's
  shown, recorded as a video, or hosted.
metadata:
  author: Oz Cliff
  version: "1.0.0"
---

# Create a presentation

Everything is in this skill's directory (for Claude Code, `~/.claude/skills/create-presentation`):

| path | what |
|---|---|
| `template/` | a runnable deck (React, Vite, Motion): the engine, the Studio look, two demo slides |
| `looks/studio.md` | the look: tokens, type, motifs, rules, and how to re-brand it |
| `docs/engine.md` | how the deck works, the patterns worth copying, the gotchas |
| `docs/lessons.md` | what audiences and reviewers noticed, as rules |
| `docs/testing.md` | how every change gets checked |
| `docs/hosting.md` | presenting, and hosting a copy |
| `tools/` | headless screenshots, walks, filmed transitions, an MP4 recorder, a dash check |

Read `docs/lessons.md` before the first slide: each lesson in it cost a round of review once.

Needs: [Bun](https://bun.sh) (the tools run on it; `npm` works for the deck itself), Google Chrome
for `tools/shoot.ts` and `tools/record.ts`, ffmpeg for `tools/record.ts` and
`template/design/posters.sh`, and Python 3 with Pillow for `tools/sheet.py`.

## The bar: a showstopper

Every deck should leave the room wowed: creative, engaging and professional on every slide, and
above all in the transitions. A transition carries the story, made from what is already on screen:
the camera zooms into the part you're about to explain, the logo glides into the header, the page
rises under it. A plain fade between two static pages is where a slide starts, never where it ends.
Let the pictures carry the talk: one line where words help, set where it looks best, and nothing
the header or a label already says. The patterns: `docs/lessons.md`, "Showstoppers".

## 1. Orient

Read the brief (the presenter's notes, any meeting notes they point at, a script if they've written
one), check today's date against the talk's date, and write the deck's `PLAN.md`:

- audience, length, and the minutes per section;
- the story, section by section, with the real examples each one uses and where each comes from;
- the look: the Studio look re-branded (`looks/studio.md`), and any section that needs a look of
  its own (a product's own UI, say).

Done when `PLAN.md` has every section with its minutes and its real sources, and the presenter has
agreed the shape.

## 2. Set up

```bash
cp -R "<this skill's directory>/template" "<the deck's folder>"
cd "<the deck's folder>" && bun install && git init -b main
bun run dev        # http://127.0.0.1:5174
```

Then `src/config.ts` (presenter, role, brand, the tag top right), `index.html`'s title, and the
brand's colours and fonts (`looks/studio.md`, "Make it yours"). Arrows or a clicker move, S opens
the notes, R replays a slide, F goes full screen.

Done when both demo slides play in a browser in the presenter's colours and fonts.

## 3. Show the look before building on it

Build the first real slide of each section and show the presenter before doing the rest, and get
an explicit yes. A new look follows the contract in `docs/engine.md` (Looks): its own folder, class
prefix, chrome, backdrop and handover.

## 4. Build

Slide by slide, in `src/deck/slides.ts` (ids, steps, pulse, theme) with one component each, and
the speaker notes in `script/<id>.md`, in the presenter's voice. The engine, the patterns worth
copying and the gotchas are in `docs/engine.md`. Replace the demo slides as you go and delete
what's left unused at the end (the typecheck confirms).

- Images through `src/assets.ts`, every font in `src/main.tsx`'s startup list, every video with
  `useVideoFallback` and a still: the deck has to survive a bad network (`docs/hosting.md`).
- A big deck can be split between several agents, one per section or look (`docs/lessons.md`,
  Working rules).

## 5. Check every change

`docs/testing.md`: typecheck, the slide in a real browser, both directions through every
transition it touches, small screenshots, the dash check. When a batch of changes comes in, answer
item by item with what changed and how it was checked.

Done when every item asked for has been changed, seen in the browser and reported.

## 6. Present and ship

- Present from localhost. Back it up with a recorded video and a PDF: `tools/record.ts` films any
  run of slides as a small MP4, clips' sound included, for a backup or to send someone.
- Commit and back up the deck when the presenter asks, to a private repo.
- A hosted copy for afterwards: `docs/hosting.md`.

## Keep it current

When a deck teaches something new (a pattern, a correction, a gotcha), write it down where the
next deck will find it: the lesson in `docs/lessons.md`, reusable code in `template/`, tooling in
`tools/`. Tooling lives in the skill, never in `/tmp`.
