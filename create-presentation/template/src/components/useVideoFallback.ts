import { useEffect, useRef, useState } from "react";

// A video's way out when it can't load: on a hosted copy behind a network that interferes with
// video, they may not play at all (see src/assets.ts and docs/hosting.md). Spread what this returns onto the <video> and pass
// `poster` its still: the still shows only once the video has failed, or has shown nothing for
// `wait` ms, so where it does play (localhost, the day itself) there's never a flash of it.
// `key` is the video's file, so a new file gets a fresh chance.
export function useVideoFallback(still: string | undefined, key: unknown, wait = 4000) {
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    loaded.current = false;
    setFailed(false);
    const t = window.setTimeout(() => {
      if (!loaded.current) setFailed(true);
    }, wait);
    return () => window.clearTimeout(t);
  }, [key, wait]);
  return {
    poster: failed ? still : undefined,
    onLoadedData: () => {
      loaded.current = true;
      setFailed(false);
    },
    onError: () => setFailed(true),
  };
}
