# tools

Run them from the deck's folder, with the skill's directory as `$SKILL` (for example
`SKILL=~/.claude/skills/create-presentation`). Throwaway output goes to `/tmp/deck-shots`; the
tools themselves stay here, never in `/tmp`.

| tool | what it does | usage |
|---|---|---|
| `shoot.ts` | drives a deck in its own headless Chrome: shots, walks, frames, errors | `bun $SKILL/tools/shoot.ts <slide>[.<step>] [options]` |
| `film.sh` | films a transition into one contact sheet (shoot.ts, then sheet.py) | `$SKILL/tools/film.sh <slide>[.<step>] <name> [presses] [length-ms] [every-ms] [-- shoot.ts options]` |
| `sheet.py` | a contact sheet from frames (needs Pillow: `pip install pillow`) | `python3 $SKILL/tools/sheet.py <out.jpg> <frames...> [--cols N]` |
| `wkshot.swift` | renders a page in a plain WKWebView (Safari's engine) and lists every image's state (macOS) | `swiftc -O -o /tmp/wkshot $SKILL/tools/wkshot.swift && /tmp/wkshot <url> <out.png> [wait] [js-file]` |
| `dash-check.py` | lists every en or em dash in authored files | `python3 $SKILL/tools/dash-check.py [paths...]` |
| `record.ts` | records a stretch of the deck as a small MP4 to send someone, clips' sound included | `bun $SKILL/tools/record.ts <from> <to> <out.mp4> [options]` |

## shoot.ts

Every run starts its own Chrome with a throwaway profile and closes it afterwards, so it never
touches your own browser, and several can run at once. It needs Google Chrome in `/Applications`
(`CHROME=<path>` for another, for example on Linux or Windows) and the deck's dev server up.

`<slide>` is what the deck's hash takes: an id (`statement.2`) or a number (`2.2`). Prefer ids,
because numbers move whenever a slide is added.

| option | default | what |
|---|---|---|
| `--name <n>` | the slide | output file name |
| `--out <dir>` | `/tmp/deck-shots` | where files go |
| `--port <n>` | `5174` | the dev server's port |
| `--base <url>` | | a whole base URL instead, for example the hosted copy |
| `--win <WxH>` | `1920x1080` | window size in CSS px (the projector) |
| `--dpr <n>` | `1` | device pixel ratio; a Retina laptop is `2` |
| `--wait <ms>` | `3000` | after the page loads |
| `--t <s>` | | adds `?t=<s>` to the URL, for a slide that reads it (to freeze a clock) |
| `--click[=x,y]` | the middle | clicks first: a user gesture, which audio needs |
| `--eval <js>` | | runs after load, awaited, and prints the result; repeat for more |
| `--press <n>` | `0` | presses a key n times |
| `--key <name>` | `ArrowRight` | `ArrowLeft` walks back |
| `--gap <ms>` | | waits after each press and prints the hash and the error count so far |
| `--caps <ms,...>` | | screenshots at these times after the first press |
| `--film <len,every>` | | a frame every `every` ms for `len` ms, after the presses |
| `--timeout <s>` | `600` | gives up after this long |
| `--allow-errors` | | exits 0 even when the page logged errors |

It writes `<name>.png` (full size), `<name>.jpg` (1000 px wide, cheap to look at), `<name>.log`
(every warning, error and exception the page logged), and `<name>-<ms>.jpg` or `<name>-f000.jpg`
for captures and frames. It prints the JPEG's path and the error count. Headless Chrome's WebGL
notices and its own favicon request are logged as noise and don't count.

Exit codes: 0 clean, 1 the page logged a real error, 2 a bad option or no page to load, 3 timed out.

```bash
# one slide at a laptop's size
bun $SKILL/tools/shoot.ts statement.2 --win 1512x982 --dpr 2

# walk the whole deck forward, then back from the end, counting errors on every press
bun $SKILL/tools/shoot.ts title --press 40 --gap 1250 --name walk
bun $SKILL/tools/shoot.ts statement.2 --press 40 --gap 950 --key ArrowLeft --name back

# measure something on the page
bun $SKILL/tools/shoot.ts statement.2 --eval 'JSON.stringify(document.querySelector(".st__claim").getBoundingClientRect())'

# a transition, frame by frame, as a contact sheet
$SKILL/tools/film.sh statement st 1 2500 200
COLS=4 $SKILL/tools/film.sh title arrive 0 2400 200 -- --win 1512x982
```

Keep walks printing (`--gap`): some agent setups stop a command that's silent for a minute or so.
Presses without `--gap` still go 80 ms apart, so the deck re-renders between them.

## record.ts

Plays slides `<from>` to `<to>` in its own headless Chrome, pressing on as the clicker would, and
writes an H.264 MP4: the film starts as `<from>` arrives and ends on `<to>`'s last step. Each step
holds for `--hold`, and a clip with sound that's still playing keeps its step up until it ends.
Headless Chrome records no sound, so the page logs when each video plays and the sound is taken
from the video files at those times. The deck draws itself at the film's size, so the text is
sharp rather than scaled down. It needs the dev server up, ffmpeg, and Google Chrome.

| option | default | what |
|---|---|---|
| `--port <n>` / `--base <url>` | `5174` | the dev server, or a whole base URL |
| `--size <WxH>` | `1280x720` | the film's size |
| `--hold <ms>` | `5000` | how long each step stays up, from its press |
| `--hold-at <s.t>=<ms>` | | one step's hold (`5.1=7500`, or by id `statement.1=7500`); repeat for more |
| `--after-clip <ms>` | `1200` | how long to stay once a clip ends |
| `--fps <n>` / `--crf <n>` | `30` / `28` | frame rate, and x264 quality (higher is smaller) |
| `--keep` | | keeps the frames and `timing.json` (where each clip's sound went) |

```bash
# slides 3 to 12 at 720p: a 2 minute film is about 5 MB
bun $SKILL/tools/record.ts 3 12 ~/Desktop/part1.mp4 --hold-at 5.1=7500 --hold-at 11.0=7000
```

A slide with a constantly moving backdrop (the dot field) gives about 58 frames a second, so a
run takes as long as the film plus the encode.
