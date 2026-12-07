#!/usr/bin/env bun
// shoot.ts: drive a deck in its own headless Chrome and screenshot it, over the DevTools protocol.
// Every run starts a fresh Chrome with a throwaway profile and closes it afterwards, so it never
// touches your own Chrome or any other browser, and several can run at once.
//
//   bun tools/shoot.ts <slide>[.<step>] [options]
//
// <slide> is what the deck's hash takes: a slide id (statement.2) or a number (12.3).
// See tools/README.md for the options and examples. Exits 1 when the page logged a real error
// (headless Chrome's WebGL notices don't count), 2 when it couldn't load the page.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const USAGE = `usage: bun tools/shoot.ts <slide>[.<step>] [options]

  --name <n>        output file name (default: the slide)
  --out <dir>       where files go (default /tmp/deck-shots)
  --port <n>        the deck's dev server port (default 5174)
  --base <url>      a whole base URL instead, for example a hosted copy
  --win <WxH>       window size in CSS px (default 1920x1080, the projector)
  --dpr <n>         device pixel ratio (default 1; a Retina laptop is 2)
  --wait <ms>       after the page loads (default 3000)
  --t <s>           add ?t=<s> to the URL, for a slide that reads it (to freeze a clock)
  --click[=x,y]     click the page first (a user gesture; default the middle)
  --eval <js>       run after load, awaited, result printed; repeat for more
  --press <n>       press a key n times
  --key <name>      the key to press (default ArrowRight; ArrowLeft goes back)
  --gap <ms>        wait after each press and print the hash and the error count
  --caps <ms,...>   screenshots at these times after the first press
  --film <len,every>  a frame every <every> ms for <len> ms, after the presses
  --timeout <s>     give up after this long (default 600)
  --allow-errors    exit 0 even if the page logged errors`;

// the Chrome this run starts, and its connection: declared first, so a bad option can still exit
let chrome: ReturnType<typeof Bun.spawn> | undefined;
let profile: string | undefined;
let ws: WebSocket | undefined;

function stopChrome() {
  try {
    ws?.close();
  } catch {}
  chrome?.kill();
  if (profile)
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
}
function die(msg: string, code = 1): never {
  console.error(msg);
  stopChrome();
  process.exit(code);
}
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, Math.max(0, ms)));
}

// ---------- options ----------

const FLAGS = new Set(["click", "allow-errors", "help"]);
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
const opt = (k: string) => opts.get(k)?.at(-1); // the last one wins
const num = (k: string, d: number) => {
  const v = opt(k);
  if (v === undefined) return d;
  const n = Number(v);
  if (!Number.isFinite(n)) die(`--${k} wants a number, got "${v}"`, 2);
  return n;
};
const pair = (k: string, d: [number, number], sep: RegExp): [number, number] => {
  const v = opt(k);
  if (!v) return d;
  const [a, b] = v.split(sep).map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b)) die(`--${k} wants two numbers, got "${v}"`, 2);
  return [a, b];
};

if (opts.has("help") || pos.length !== 1) {
  console.log(USAGE);
  process.exit(opts.has("help") ? 0 : 2);
}
const target = pos[0].replace(/^#?\/?/, "");
const name = opt("name") ?? target;
const out = opt("out") ?? "/tmp/deck-shots";
const base = (opt("base") ?? `http://127.0.0.1:${num("port", 5174)}`).replace(/\/+$/, "");
const [W, H] = pair("win", [1920, 1080], /x/i);
const dpr = num("dpr", 1);
const t = opt("t");
const url = `${base}/${t !== undefined ? `?t=${t}` : ""}#/${target}`;
const caps = (opt("caps") ?? "").split(",").filter(Boolean).map(Number);
const film = opts.has("film") ? pair("film", [0, 0], /,/) : null;
const presses = num("press", 0);
const key = opt("key") ?? "ArrowRight";
const gap = num("gap", 0);
mkdirSync(out, { recursive: true });

// ---------- Chrome ----------

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
profile = mkdtempSync(join(tmpdir(), "shoot-chrome-"));
chrome = Bun.spawn(
  [
    CHROME,
    "--headless=new",
    "--remote-debugging-port=0", // Chrome picks a free port and writes it to DevToolsActivePort
    `--user-data-dir=${profile}`,
    `--window-size=${W},${H}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--mute-audio",
    "--autoplay-policy=no-user-gesture-required",
    "about:blank",
  ],
  { stdout: "ignore", stderr: "ignore" },
);

const watchdog = setTimeout(() => die(`gave up after ${num("timeout", 600)}s`, 3), num("timeout", 600) * 1000);
process.on("SIGINT", () => die("interrupted", 130));

async function devtoolsPort(): Promise<number> {
  for (let i = 0; i < 150; i++) {
    try {
      return Number(readFileSync(join(profile!, "DevToolsActivePort"), "utf8").split("\n")[0]);
    } catch {
      await sleep(100);
    }
  }
  die(`Chrome didn't start (${CHROME}); set CHROME= to another Chrome or Chromium`, 2);
}

// ---------- the DevTools connection ----------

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
function once(method: string, ms: number): Promise<boolean> {
  return new Promise((res) => {
    const timer = setTimeout(() => res(false), ms);
    handlers.push((m) => {
      if (m.method === method) {
        clearTimeout(timer);
        res(true);
      }
    });
  });
}

// what the page logs: warnings, errors and exceptions. Headless Chrome's own WebGL and GPU
// notices, and the favicon.ico it asks for on its own, are kept in the log but don't count.
const NOISE = /WebGL|GPU stall|GroupMarkerNotSet|SwiftShader|software WebGL|Automatic fallback|\/favicon\.ico\b/i;
const lines: { text: string; noise: boolean }[] = [];
const note = (kind: string, text: string) => lines.push({ text: `[${kind}] ${text}`, noise: NOISE.test(text) });
const errors = () => lines.filter((l) => !l.noise).length;
handlers.push((m) => {
  const p = m.params;
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(p.type))
    note(p.type, p.args.map((a: any) => a.value ?? a.description ?? a.unserializableValue ?? "").join(" "));
  else if (m.method === "Runtime.exceptionThrown")
    note("exception", p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
  else if (m.method === "Log.entryAdded" && ["error", "warning"].includes(p.entry.level))
    note(`${p.entry.source} ${p.entry.level}`, `${p.entry.text}${p.entry.url ? ` ${p.entry.url}` : ""}`);
});

async function shot(file: string, format: "png" | "jpeg", quality = 75) {
  const r = await send("Page.captureScreenshot", format === "png" ? { format } : { format, quality });
  writeFileSync(join(out, file), Buffer.from(r.data, "base64"));
}

// ---------- the run ----------

try {
  const port = await devtoolsPort();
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
  await send("Log.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: dpr, mobile: false });

  console.log(`loading ${url} at ${W}x${H}, dpr ${dpr}`);
  const loaded = once("Page.loadEventFired", 20000);
  const nav = await send("Page.navigate", { url });
  if (nav.errorText) die(`couldn't load ${url} (${nav.errorText}): is the deck's dev server up?`, 2);
  if (!(await loaded)) console.log("the page took over 20s to load; carrying on");
  await sleep(num("wait", 3000));

  if (opts.has("click")) {
    const [x, y] = opt("click") ? pair("click", [0, 0], /,/) : [W / 2, H / 2];
    for (const type of ["mousePressed", "mouseReleased"])
      await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    await sleep(600);
  }

  for (const expression of opts.get("eval") ?? []) {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) console.log(`eval threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    else console.log(`eval: ${JSON.stringify(r.result?.value)}`);
    await sleep(900);
  }

  const t0 = Date.now();
  for (let i = 0; i < presses; i++) {
    // a keydown on the window, which is what the deck listens to (Deck.tsx), the clicker too
    await send("Runtime.evaluate", { expression: `dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)} }))` });
    // presses need the deck to re-render between them, or two land on the same position and count once
    if (!gap) await sleep(80);
    else {
      await sleep(gap);
      const h = await send("Runtime.evaluate", { expression: "location.hash", returnByValue: true });
      console.log(`press ${i + 1}: ${h.result?.value || "#/"} (${errors()} errors so far)`);
    }
  }
  for (const ms of caps) {
    await sleep(t0 + ms - Date.now());
    await shot(`${name}-${ms}.jpg`, "jpeg");
  }
  if (film) {
    const [len, every] = film;
    const f0 = Date.now();
    let n = 0;
    while (Date.now() - f0 < len) {
      await sleep(f0 + n * every - Date.now());
      await shot(`${name}-f${String(n).padStart(3, "0")}.jpg`, "jpeg", 70);
      n++;
    }
    console.log(`${n} frames: ${join(out, `${name}-f000.jpg`)} on`);
  }

  // the end state: a full-size PNG, and a small JPEG that's cheap to look at
  await shot(`${name}.png`, "png");
  const png = join(out, `${name}.png`);
  const jpg = join(out, `${name}.jpg`);
  const small = Bun.spawnSync(["sips", "-Z", "1000", "-s", "format", "jpeg", "-s", "formatOptions", "70", png, "--out", jpg], {
    stdout: "ignore",
    stderr: "ignore",
  });
  writeFileSync(join(out, `${name}.log`), lines.map((l) => (l.noise ? `(noise) ${l.text}` : l.text)).join("\n") + "\n");

  const noise = lines.length - errors();
  console.log(`${small.exitCode === 0 ? jpg : png}  ${errors()} errors${noise ? `, ${noise} noise` : ""}${lines.length ? `, see ${name}.log` : ""}`);
  for (const l of lines.filter((l) => !l.noise).slice(0, 5)) console.log(`  ${l.text.slice(0, 200)}`);
  clearTimeout(watchdog);
  ws?.close();
  chrome!.kill();
  await Promise.race([chrome!.exited, sleep(3000)]);
  stopChrome();
  process.exit(errors() && !opts.has("allow-errors") ? 1 : 0);
} catch (e) {
  die(`shoot.ts: ${(e as Error).message}`, 2);
}
