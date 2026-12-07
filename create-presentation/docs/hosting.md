# Hosting a deck, and the network

Present from localhost (`bun run dev`, port 5174). A hosted copy is for sharing after the talk.

## A hosted copy

A deck builds to a static site: `bun run build` writes `dist/`, which any static host serves
(GitHub Pages, Netlify, Vercel, Cloudflare Pages, an S3 bucket, nginx).

1. **Build.** `bun run build`. It typechecks first, so a broken slide stops it.
2. **Clips.** The dev server serves `media/clips/` at `/clips/` (`vite.config.ts`); a build does
   not. Copy the clips into `dist/clips/` before uploading.
3. **Notes.** The S panel reads `/__script/<slide-id>` from the dev server. On a static host that
   path falls through to `index.html`, which then shows in the panel. Either write an empty file at
   `dist/__script/<id>` for every slide, or leave the notes out of the hosted copy.
4. **Check.** The live page's `assets/index-*.js` name equals the local build's. Then look at it,
   with a video slide among the ones you look at.

Put it behind a password if the talk is not public: most static hosts have a simple option for it.

## Why the deck guards against the network

Some office networks, proxies and venue Wi-Fi inspect plain HTTP on the way. A large `.mp4` over
plain HTTP can be intercepted (the body replaced by a redirect, or the connection held), and the
host can stop answering for a while afterwards. Over HTTPS nothing on the way can touch the
response, so host the deck on HTTPS.

Check a hosted video with
`curl -s -o /dev/null -w "%{http_code} %{size_download}\n" https://<host>/clips/<a video>`:
200 and the file's full size, and a small file straight after it still answers.

The deck guards against it anyway, for bad venue networks: every image is built into the bundle
(`src/assets.ts`, `?inline` imports), every font loads at startup (`src/main.tsx`, waiting 3s at
most), and each video shows a still if it fails (`useVideoFallback(posterFor(file), file)`; stills
from `design/posters.sh`, shown only when the video fails or shows nothing for 4s, so a working
video never flashes one).

## Offline

Everything is self-hosted (the fonts from @fontsource, no CDN), so the deck runs on a laptop with
no network at all, which is the plan for any venue Wi-Fi. Check the deck offline before the day.
