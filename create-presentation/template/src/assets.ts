// Images built into the bundle as data URLs (the `?inline` imports), so a slide never fetches one
// when it comes up. On some office and venue networks a video request to a hosted deck over plain
// http gets intercepted and blocks the host for a while, and any image asked for in that window
// never appears. Built in, there's nothing to fetch. Keep the originals in public/ with a
// SOURCES.md saying where each came from.
// Add every image a slide shows here, and use `img.<name>` as its src. For example:
//   import teamPhoto from "../public/photos/team.jpg?inline";
//   export const img = { teamPhoto };

export const img = {};

// a video's still, by the video's file name: "my clip.mp4" -> public/media/posters/my-clip.jpg
// (design/posters.sh makes them). Pass it to useVideoFallback.
const POSTERS = import.meta.glob<string>("../public/media/posters/*.jpg", { query: "?inline", import: "default", eager: true });
export const posterFor = (video: string) => {
  const name = video.split("/").pop()!.replace(/\.[a-z0-9]+$/i, "").replace(/\s+/g, "-");
  return POSTERS[`../public/media/posters/${name}.jpg`];
};
