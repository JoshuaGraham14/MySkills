# The Studio look

The template's own look, made to be re-branded: a near-black stage, big bold Bricolage Grotesque
headlines, Inter for everything else, one accent colour, and a faint dot grid behind it all.
Changing six tokens and two fonts turns it into any brand's look.

## Make it yours

1. **Colours**: the tokens in `template/src/styles.css`, `:root`. `--accent` does most of the work.
2. **Fonts**: swap the `@fontsource` imports in `src/main.tsx` (and in `package.json`), the faces
   in its `FACES` startup list, and `--display` and `--text` in `styles.css`. Keep the fonts
   self-hosted, so the deck runs offline.
3. **The mark**: `talk.brand` in `src/config.ts` sits beside the accent dot, top left. For a real
   logo, replace the mark in `src/components/StudioChrome.tsx` with an inline SVG whose parts each
   take a variant, so it assembles rather than just fading in. Use the owner's official file and
   note where it came from in a `SOURCES.md` beside it.
4. **The name**: rename the look (`Theme` in `src/deck/slides.ts`, `theme-studio`, `StudioChrome`)
   only if a deck has more than one look, so each section says which it uses.

## Tokens (`template/src/styles.css`, `:root`)

| token | value | use |
|---|---|---|
| `--ink` | `#0D0F14` | the window and stage background |
| `--panel` | `#181B23` | tiles, panels, the notes box |
| `--accent` | `#FF5A36` | the reveal block, the comma and full stop, highlights, the duotone layer of icons |
| `--pale` | `#FFE1D6` | ledes, the second reveal block, struck words |
| `--white` | `#FFFFFF` | text |
| `--green` `--red` `--yellow` `--purple` | `#3DD68C` `#FF4D6A` `#FFC940` `#8B7CFF` | meaning colours, sparingly (red strikes, green ticks) |
| `--display` | Bricolage Grotesque 700 | headlines |
| `--text` | Inter 400 and 500 | everything else |

## Type

- Headlines (`.headline`): Bricolage Grotesque Bold, sentence case, line-height 0.9,
  letter-spacing -0.035em, set big, bottom left or top left at `left: 112px` (the stage's margin).
- Body: Inter 400, ledes in `--pale`, 32 to 44px on the 1920 stage.
- The tag top right (`.chip`): Inter 500 17px in a 1px outlined pill, 50px tall. One tag for the
  whole deck, from `src/config.ts`.

## Motifs and motion

- **RevealLine** (`src/components/RevealLine.tsx`): an accent block sweeps across each headline
  line and drains away, leaving the words. `block="var(--pale)"` for a second line.
- **DotField** (`src/components/DotField.tsx`): a dot grid over the whole window, a slow swell,
  brightening under the pointer, and a ripple (`pulse`) from where each slide says it lands
  (`SlideDef.pulse`). Any component can ripple it: `window.dispatchEvent(new
  CustomEvent("deck:pulse", { detail: { x, y } }))` in stage px.
- **StudioChrome** (`src/components/StudioChrome.tsx`): the accent dot pops in, the brand name
  slides out beside it, and the tag drops in top right.
- **Punctuation as accent**: the title's comma and the statement's full stop spring in, in
  `--accent`, after the line has landed.
- **Duotone icons**: Phosphor's duotone set (MIT), drawn inline so the duotone layer is
  `--accent` (`src/components/ToolIcon.tsx`). Another Phosphor icon drops in as its two paths.
- **Tiles**: `--panel` fill, 1px `--accent` border, a small accent number top left (`01`), the
  name in the display face bottom left.
- **Easing**: `easeOut = [0.16, 1, 0.3, 1]`, `easeInOut`, `easeIn` in `src/motion.ts`. One motion
  language for the whole look.

## Fonts and licences

| what | where |
|---|---|
| Bricolage Grotesque 700 | `@fontsource/bricolage-grotesque`, self-hosted from npm (OFL) |
| Inter 400 and 500 | `@fontsource/inter`, self-hosted from npm (OFL) |
| icons | inline in `src/components/ToolIcon.tsx`: Phosphor's duotone hammer and screwdriver (MIT), and a 3D printer drawn to match |

## Rules

- Flat colours: no gradients, glows or glassmorphism.
- Few words per slide; the talk carries the detail. The slide is the punchline.
- Typography and motion do the work: big headlines, tight tracking, asymmetric layouts.
- Real photos and real screenshots of real work, never stock or invented UI.
