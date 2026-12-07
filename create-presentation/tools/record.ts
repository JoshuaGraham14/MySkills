#!/usr/bin/env bun
// record.ts: film a stretch of a deck as a small MP4, the way it plays from the clicker: every
// press in turn, each step held long enough to read, every clip played to its end, and the clips'
// sound put back in where they played. Runs its own headless Chrome (like shoot.ts), so it never
// touches your own browser.
//
//   bun tools/record.ts <from> <to> <out.mp4> [options]
//
// <from> and <to> are what the deck's hash takes, an id or a number (12 is slide 12); the film
// starts as <from> arrives and ends on <to>'s last step. See tools/README.md for the options.
//
// How: Chrome's screencast sends a frame whenever the page changes, each with its time; ffmpeg
// lays them out at those times and encodes at a steady frame rate. Headless Chrome has no sound
// to capture, so the page logs when each video starts and stops playing, and the sound comes
// from the video files themselves, at those times.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const USAGE = `usage: bun tools/record.ts <from> <to> <out.mp4> [options]

  --port <n>          the deck's dev server port (default 5174)
  --base <url>        a whole base URL instead, for example a hosted copy
  --size <WxH>        the film's size; the deck draws itself at it (default 1280x720)
  --hold <ms>         how long each step stays up, from its press (default 5000)
  --hold-at <s.t>=<ms>  a different hold for one step, for example 4.2=8000; repeat for more
  --after-clip <ms>   how long to stay once a playing clip ends (default 1200)
  --fps <n>           frames per second (default 30)
  --crf <n>           x264 quality, higher is smaller (default 28)
  --keep              keep the frames and the timing log (printed at the end)`;

let chrome: ReturnType<typeof Bun.spawn> | undefined;
let profile: string | undefined;
let ws: WebSocket | undefined;
let work: string | undefined;
let keep = false;

function stopChrome() {
  try {
    ws?.close();
  } catch {}
  chrome?.kill();
  if (profile) rmSync(profile, { recursive: true, force: true });
}
function die(msg: string, code = 1): never {
  console.error(msg);
  stopChrome();
  if (work && !keep) rmSync(work, { recursive: true, force: true });
  process.exit(code);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

// ---------- options ----------

const FLAGS = new Set(["keep", "help"]);
const opts = new Map<string, string[]>();
const pos: string[] = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith("--")) {
    pos.push(a);
    continue;
  }
  const eq = a.indexOf("=");
  const key = a.slice(2, eq < 0 ? undefined : eq);
  const val = eq >= 0 ? a.slice(eq + 1) : FLAGS.has(key) ? "" : argv[++i];
  if (val === undefined) die(`--${key} needs a value\n\n${USAGE}`, 2);
  opts.set(key, [...(opts.get(key) ?? []), val]);
}
const opt = (k: string) => opts.get(k)?.at(-1);
const num = (k: string, d: number) => {
  const v = opt(k);
  if (v === undefined) return d;
  const n = Number(v);
  if (!Number.isFinite(n)) die(`--${k} wants a number, got "${v}"`, 2);
  return n;
};
if (opts.has("help") || pos.length !== 3) {
  console.log(USAGE);
  process.exit(opts.has("help") ? 0 : 2);
}
const [fromArg, toArg, outArg] = pos.map((p) => p.replace(/^#?\/?/, ""));
const out = resolve(pos[2]);
if (!/\.mp4$/i.test(outArg)) die(`the film is an .mp4, got "${outArg}"`, 2);
const base = (opt("base") ?? `http://127.0.0.1:${num("port", 5174)}`).replace(/\/+$/, "");
const [W, H] = (opt("size") ?? "1280x720").split(/x/i).map(Number);
if (!(W > 0 && H > 0) || W % 2 || H % 2) die(`--size wants an even WxH, got "${opt("size")}"`, 2);
const hold = num("hold", 5000);
const afterClip = num("after-clip", 1200);
const fps = num("fps", 30);
const crf = num("crf", 28);
keep = opts.has("keep");
const holdAt = new Map<string, number>();
for (const h of opts.get("hold-at") ?? []) {
  const [at, ms] = h.split("=");
  if (!at || !Number.isFinite(Number(ms))) die(`--hold-at wants <slide>.<step>=<ms>, got "${h}"`, 2);
  holdAt.set(at.includes(".") ? at : `${at}.0`, Number(ms));
}

// ---------- Chrome and the DevTools connection ----------

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
profile = mkdtempSync(join(tmpdir(), "record-chrome-"));
work = mkdtempSync(join(tmpdir(), "record-frames-"));
chrome = Bun.spawn(
  [
    CHROME,
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    `--window-size=${W},${H}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--mute-audio", // the sound comes from the files (see the top)
    "--autoplay-policy=no-user-gesture-required",
    "about:blank",
  ],
  { stdout: "ignore", stderr: "ignore" },
);
process.on("SIGINT", () => die("interrupted", 130));

type Msg = { id?: number; method?: string; params?: any; result?: any; error?: { message: string } };
let seq = 0;
const waiting = new Map<number, (m: Msg) => void>();
const handlers: ((m: Msg) => void)[] = [];
function send(method: string, params: object = {}): Promise<any> {
  const id = ++seq;
  ws!.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) =>
    waiting.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))),
  );
}
async function evaluate<T>(expression: string): Promise<T> {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result?.value as T;
}
const press = (key: string) => evaluate(`dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)} }))`);

// Before the deck loads: note every time a video or audio starts or stops playing (media events
// don't bubble, so on the capture phase), and every time the slide on screen changes (Deck.tsx's
// <html data-slide>). Times are wall-clock ms, the same clock as the screencast's frames.
const WATCH = `(() => {
  const rec = (window.__rec = { media: [], slides: [] });
  let n = 0;
  const log = (type) => (e) => {
    const v = e.target;
    if (!(v instanceof HTMLMediaElement)) return;
    v.__rec ??= ++n;
    rec.media.push({ type, el: v.__rec, t: Date.now(), src: v.currentSrc, at: v.currentTime, rate: v.playbackRate, silent: v.muted || v.volume === 0 });
  };
  for (const type of ["playing", "pause", "ended", "waiting", "emptied"]) document.addEventListener(type, log(type), true);
  // this runs before the page has an <html>, so the watch starts once it has one
  const slides = () =>
    new MutationObserver(() => rec.slides.push({ t: Date.now(), id: document.documentElement.dataset.slide }))
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-slide"] });
  if (document.documentElement) slides();
  else document.addEventListener("readystatechange", slides, { once: true });
})();`;

const exceptions: string[] = [];
handlers.push((m) => {
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
});

// ---------- the run ----------

type Frame = { file: string; t: number };
type Media = { type: string; el: number; t: number; src: string; at: number; rate: number; silent: boolean };
const frames: Frame[] = [];

try {
  let port = 0;
  for (let i = 0; i < 150 && !port; i++) {
    try {
      port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]);
    } catch {
      await sleep(100);
    }
  }
  if (!port) die(`Chrome didn't start (${CHROME}); set CHROME= to another Chrome or Chromium`, 2);
  const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const page = list.find((p) => p.type === "page");
  if (!page) die("Chrome opened no page", 2);
  ws = new WebSocket(page.webSocketDebuggerUrl);
  ws.onmessage = (e) => {
    const m: Msg = JSON.parse(String(e.data));
    if (m.id !== undefined) {
      waiting.get(m.id)?.(m);
      waiting.delete(m.id);
    } else for (const h of handlers) h(m);
  };
  await new Promise((res, rej) => {
    ws!.onopen = res;
    ws!.onerror = () => rej(new Error("couldn't connect to Chrome's DevTools"));
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: WATCH });

  // load the deck once to read its running order, and find the two ends
  const loaded = () =>
    new Promise<void>((res) => {
      const timer = setTimeout(res, 20000);
      handlers.push((m) => m.method === "Page.loadEventFired" && (clearTimeout(timer), res()));
    });
  let l = loaded();
  const first = await send("Page.navigate", { url: `${base}/#/1` });
  if (first.errorText) die(`couldn't load ${base} (${first.errorText}): is the deck's dev server up?`, 2);
  await l;
  await sleep(1500);
  const deck = await evaluate<{ id: string; steps: number }[] | undefined>("window.__deck?.slides");
  if (!deck?.length) die("no window.__deck on the page: is this a deck-kit deck?", 2);
  const find = (s: string) => {
    const i = deck.findIndex((d) => d.id === s);
    const n = i >= 0 ? i : Number(s) - 1;
    if (!Number.isInteger(n) || n < 0 || n >= deck.length) die(`no slide "${s}" (the deck has ${deck.length})`, 2);
    return n;
  };
  const from = find(fromArg);
  const to = find(toArg);
  if (to < from) die(`<to> (${toArg}) comes before <from> (${fromArg})`, 2);

  // every step from <from>'s first to <to>'s last, with how long each one holds
  const states: { label: string; hold: number }[] = [];
  for (let i = from; i <= to; i++)
    for (let s = 0; s < deck[i].steps; s++) {
      const ms = holdAt.get(`${i + 1}.${s}`) ?? holdAt.get(`${deck[i].id}.${s}`) ?? hold;
      states.push({ label: `${i + 1}.${s} ${deck[i].id}`, hold: ms });
    }
  console.log(`filming ${deck[from].id} to ${deck[to].id}: ${states.length} steps at ${W}x${H}`);

  // Stand on the step before <from> and start filming, then press into <from>. The film begins
  // the moment <from> mounts, so the slide before it leaving is cut. The first slide has nothing
  // before it, so the deck reloads on it instead, with the camera already running.
  if (from > 0) {
    l = loaded();
    await send("Page.navigate", { url: `${base}/#/${from}.${deck[from - 1].steps - 1}` });
    await send("Page.reload", { ignoreCache: false });
    await l;
    await sleep(3000); // fonts, and the slide's own entrance, finished
  }

  handlers.push((m) => {
    if (m.method !== "Page.screencastFrame") return;
    const file = join(work!, `${String(frames.length).padStart(6, "0")}.jpg`);
    writeFileSync(file, Buffer.from(m.params.data, "base64"));
    frames.push({ file, t: m.params.metadata.timestamp * 1000 });
    void send("Page.screencastFrameAck", { sessionId: m.params.sessionId });
  });
  await send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  await sleep(400);

  let entered = Date.now();
  if (from > 0) await press("ArrowRight");
  else {
    l = loaded();
    await send("Page.reload", { ignoreCache: false });
    await l; // the old page's own arrival is gone with it before the watch below looks
  }
  const arrived = await (async () => {
    for (let i = 0; i < 100; i++) {
      const slides = await evaluate<{ t: number; id: string }[]>("window.__rec.slides");
      const hit = slides.find((s) => s.id === deck[from].id);
      if (hit) return hit.t;
      await sleep(50);
    }
    die(`${deck[from].id} never came on screen`, 1);
  })();

  // a clip with sound still playing keeps the step up until it ends (then afterClip more)
  const PLAYING = `[...document.querySelectorAll("video, audio")].some((v) => !v.paused && !v.ended && !v.loop && !v.muted && v.volume > 0)`;
  for (let k = 0; k < states.length; k++) {
    const st = states[k];
    await sleep(entered + st.hold - Date.now());
    if (await evaluate<boolean>(PLAYING)) {
      while (await evaluate<boolean>(PLAYING)) await sleep(100);
      await sleep(afterClip);
    }
    console.log(`${st.label}: ${((Date.now() - entered) / 1000).toFixed(1)}s, ${frames.length} frames so far`);
    if (k < states.length - 1) {
      entered = Date.now();
      await press("ArrowRight");
    }
  }
  const ended = Date.now();
  await send("Page.stopScreencast");
  await sleep(300);
  const media = await evaluate<Media[]>("window.__rec.media");
  stopChrome();

  // ---------- the picture: each frame shown until the next one came ----------

  const shown = frames.filter((f) => f.t < ended);
  const startAt = shown.findLastIndex((f) => f.t <= arrived);
  const film = shown.slice(Math.max(0, startAt));
  if (film.length < 2) die(`only ${film.length} frames came; nothing to film`, 1);
  const length = (ended - arrived) / 1000;
  let concat = "ffconcat version 1.0\n";
  film.forEach((f, i) => {
    const t0 = Math.max(f.t, arrived);
    const t1 = i + 1 < film.length ? film[i + 1].t : ended;
    concat += `file '${f.file}'\nduration ${((t1 - t0) / 1000).toFixed(4)}\n`;
  });
  concat += `file '${film.at(-1)!.file}'\n`; // the concat demuxer drops the last file's duration otherwise
  writeFileSync(join(work, "frames.ffconcat"), concat);

  // ---------- the sound: each clip's audio from where it started, for as long as it played ----------

  const clips: { src: string; at: number; rate: number; start: number; end: number }[] = [];
  const open = new Map<number, Media>();
  for (const m of media) {
    const was = open.get(m.el);
    if (m.type === "playing") {
      if (!was && !m.silent && m.src) open.set(m.el, m);
    } else if (was) {
      open.delete(m.el);
      clips.push({ src: was.src, at: was.at, rate: was.rate, start: was.t, end: m.t });
    }
  }
  for (const was of open.values()) clips.push({ src: was.src, at: was.at, rate: was.rate, start: was.t, end: ended });
  const heard = clips
    .map((c) => ({ ...c, start: Math.max(c.start, arrived), end: Math.min(c.end, ended) }))
    .filter((c) => c.end - c.start > 100);

  const args = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(work, "frames.ffconcat")];
  const mix: string[] = [];
  heard.forEach((c, i) => {
    const playedFor = ((c.end - c.start) / 1000) * c.rate;
    args.push("-ss", c.at.toFixed(3), "-t", playedFor.toFixed(3), "-i", c.src);
    const delay = Math.round(c.start - arrived);
    mix.push(`[${i + 1}:a]${c.rate !== 1 ? `atempo=${c.rate},` : ""}adelay=${delay}:all=1[a${i}]`);
  });
  if (heard.length) {
    const ins = heard.map((_, i) => `[a${i}]`).join("");
    mix.push(`${ins}amix=inputs=${heard.length}:duration=longest:normalize=0,apad[aout]`);
    args.push("-filter_complex", mix.join(";"), "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-b:a", "96k", "-ac", "2");
  }
  args.push(
    "-vf", `scale=${W}:${H}:flags=lanczos,fps=${fps}`,
    "-fps_mode", "cfr",
    "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p",
    "-t", length.toFixed(3),
    "-movflags", "+faststart",
    out,
  );
  mkdirSync(resolve(out, ".."), { recursive: true });
  const enc = Bun.spawnSync(args, { stdout: "inherit", stderr: "inherit" });
  if (enc.exitCode !== 0) die(`ffmpeg failed (${enc.exitCode})`, 1);

  writeFileSync(
    join(work, "timing.json"),
    JSON.stringify({ arrived, ended, frames: film.length, clips: heard.map((c) => ({ ...c, start: c.start - arrived, end: c.end - arrived })) }, null, 2),
  );
  const size = Bun.file(out).size;
  console.log(
    `${out}: ${length.toFixed(1)}s, ${(size / 1e6).toFixed(1)} MB, ${film.length} frames (${(film.length / length).toFixed(1)} a second), ${heard.length} clips with sound`,
  );
  for (const c of heard) console.log(`  sound ${((c.start - arrived) / 1000).toFixed(1)}s to ${((c.end - arrived) / 1000).toFixed(1)}s: ${decodeURIComponent(c.src.split("/").at(-1)!)}`);
  if (exceptions.length) console.log(`the page threw ${exceptions.length} times:\n  ${exceptions.slice(0, 5).join("\n  ")}`);
  if (keep) console.log(`frames and timing kept in ${work}`);
  else rmSync(work, { recursive: true, force: true });
  process.exit(0);
} catch (e) {
  die(`record.ts: ${(e as Error).message}`, 2);
}
