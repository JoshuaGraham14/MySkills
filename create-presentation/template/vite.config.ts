import { createReadStream } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const root = path.dirname(fileURLToPath(import.meta.url));
const scriptDir = path.join(root, "script");
const clipsDir = path.join(root, "media", "clips");

// The S panel saves each slide's script to script/<slide-id>.md through this endpoint, so the
// words live in the repo (and can be read back for context), not just in the browser.
function scriptStore(): Plugin {
  return {
    name: "script-store",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__script/", async (req, res) => {
        const id = decodeURIComponent((req.url ?? "").replace(/^\//, "").split("?")[0]);
        if (!/^[a-z0-9-]+$/.test(id)) {
          res.statusCode = 400;
          res.end("bad slide id");
          return;
        }
        const file = path.join(scriptDir, `${id}.md`);
        try {
          if (req.method === "GET") {
            const text = await readFile(file, "utf8").catch(() => "");
            res.setHeader("content-type", "text/markdown; charset=utf-8");
            res.end(text);
          } else if (req.method === "PUT") {
            const chunks: Buffer[] = [];
            for await (const c of req) chunks.push(c as Buffer);
            await mkdir(scriptDir, { recursive: true });
            await writeFile(file, Buffer.concat(chunks));
            res.statusCode = 204;
            res.end();
          } else {
            res.statusCode = 405;
            res.end();
          }
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });
    },
  };
}

// Serves media/clips at /clips/<file>, with range requests so video seeking and replay work. The
// clips stay where they're trimmed; nothing is copied (the hosted build copies them in).
function clips(): Plugin {
  return {
    name: "clips",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/clips/", async (req, res) => {
        const name = decodeURIComponent((req.url ?? "").replace(/^\//, "").split("?")[0]);
        const file = path.join(clipsDir, name);
        if (!file.startsWith(clipsDir + path.sep) || !name.endsWith(".mp4")) {
          res.statusCode = 404;
          res.end();
          return;
        }
        try {
          const { size } = await stat(file);
          const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
          res.setHeader("content-type", "video/mp4");
          res.setHeader("accept-ranges", "bytes");
          res.setHeader("cache-control", "no-cache");
          if (range) {
            const start = range[1] ? Number(range[1]) : 0;
            const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
            res.statusCode = 206;
            res.setHeader("content-range", `bytes ${start}-${end}/${size}`);
            res.setHeader("content-length", String(end - start + 1));
            createReadStream(file, { start, end }).pipe(res);
          } else {
            res.setHeader("content-length", String(size));
            createReadStream(file).pipe(res);
          }
        } catch {
          res.statusCode = 404;
          res.end();
        }
      });
    },
  };
}

// `--mode <name>` gets its own dependency cache, so a second server for one lane (one look built
// separately, on its own port) can run beside the main one from the same folder.
export default defineConfig(({ mode }) => ({
  plugins: [react(), scriptStore(), clips()],
  cacheDir: mode === "development" ? "node_modules/.vite" : `node_modules/.vite-${mode}`,
  server: {
    host: "127.0.0.1",
    watch: { ignored: ["**/script/**"] },
  },
}));
