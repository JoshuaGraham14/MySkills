# Testing a deck

What the audience sees is the test. Every change gets: a typecheck, a look at the slide in a real
browser, both directions through any transition it touches, and a dash check.

## Commands

Run the tools from the deck's folder, with the skill's directory as `$SKILL` (for example
`SKILL=~/.claude/skills/create-presentation`) and the dev server up.

| check | how |
|---|---|
| types | `bun run typecheck` |
| dashes | `python3 $SKILL/tools/dash-check.py` |
| a slide, headless | `bun $SKILL/tools/shoot.ts <id>.<step> --win 1512x982 --dpr 2` (its own Chrome; see `tools/README.md`) |
| a walk, counting errors | `bun $SKILL/tools/shoot.ts title --press <n> --gap 1250`, and back with `--key ArrowLeft` |
| a transition, filmed | `$SKILL/tools/film.sh <id> <name> 1 <length-ms> <every-ms>`: frames into one contact sheet |
| WebKit (Safari) | `swiftc -O -o /tmp/wkshot $SKILL/tools/wkshot.swift`, then `/tmp/wkshot <url> out.png [wait] [js-file]`: a plain WKWebView; it prints every image's `complete` and natural size (macOS only) |
| images loaded | `bun $SKILL/tools/shoot.ts <id> --eval "[...document.images].map(i => i.src.slice(0,30)+' '+i.complete+' '+i.naturalWidth).join(' \| ')"` |
| a blink | `--eval` a script that samples an element's computed opacity, multiplied up its parents, every 60ms across the change |
| hosted media | on the hosted https address: curl a video (200 and its full size), then a small file straight after it (`hosting.md`) |

## Habits

- Check WebKit too, not just Chrome, if anyone will watch in Safari. An SVG with a mask or pattern
  can render in Chrome and be blank in WebKit at small sizes. `tools/wkshot.swift` renders a page
  in WebKit and lists every image.
- Take two screenshots and keep the second: the first is often a stale frame.
- To read the timing of an effect, take several frames (`film.sh`), or slow the effect down
  temporarily (mark the change `TEMP-SLOW`) and grep that the marker is gone afterwards.
- Walk the whole deck forward and back once before calling a section done, counting console
  errors. Headless Chrome's WebGL notices are noise.
- Test at the sizes it will be seen at: the projector (1920 x 1080), and the reviewer's own
  window. On a screen that isn't 16:9 the stage is letterboxed, and anything at window level (the
  dot grid) must still reach the edges.
- Keep screenshots small (1000px JPEGs, contact sheets under 1400px): every image you read is
  resent on each later call.
