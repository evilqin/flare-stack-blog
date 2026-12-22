import { useEffect, useRef, useState } from "react";
import { P3R_VIDEO_ATTRS } from "./p3r-video-attrs";
import { isMobileQQBrowser } from "./p3r-video-fallback";
import "./p3r-background.css";

/**
 * The official movie2 loop, used as the Classic page backdrop once the
 * opening has handed off from movie1. The footage is left unmasked so the
 * underwater scene stays visible.
 */
export function P3RBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [useImageFallback, setUseImageFallback] = useState(false);

  useEffect(() => {
    if (isMobileQQBrowser()) {
      setUseImageFallback(true);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Leave the poster instead of decoding a full-screen video.
        return;
      }
      const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
      if (connection?.saveData) return;
    } catch {
      // matchMedia is optional.
    }

    let started = false;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const start = () => {
      if (started) return;
      started = true;
      try {
        video.src = "/p3r/hero-loop.mp4";
        video.load();
        video.currentTime = 0;
        const playing = video.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(() => {
            // Autoplay can be refused; the poster remains.
          });
        }
      } catch {
        // A test environment may not implement play(); the poster remains.
      }
    };

    // The poster is decorative and already visible. Wait until the page is
    // loaded and idle before fetching and decoding the 482 KB loop, so the
    // backdrop never competes with the first paint or the opening movie.
    const schedule = () => {
      if (
        started ||
        idleHandle !== undefined ||
        timeoutHandle !== undefined
      ) {
        return;
      }
      if (typeof idleWindow.requestIdleCallback === "function") {
        idleHandle = idleWindow.requestIdleCallback(start, { timeout: 2000 });
      } else {
        timeoutHandle = window.setTimeout(start, 1200);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        video.pause();
        return;
      }
      if (!started) return;
      try {
        const playing = video.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(() => {});
        }
      } catch {
        // Ignore environments without play().
      }
    };

    const cleanup = () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (idleHandle !== undefined) {
        idleWindow.cancelIdleCallback?.(idleHandle);
      }
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };

    document.addEventListener("visibilitychange", onVisibility);

    // The opening movie owns the screen first; movie2 starts on the handoff,
    // like the official site. A returning visitor waits for an idle slot;
    // the callback's timeout keeps the loop from being missed if the page is
    // busy or the load event has already passed.
    if (
      document.documentElement.classList.contains("p3r-intro-seen") ||
      !document.querySelector(".p3r-intro")
    ) {
      schedule();
      return cleanup;
    }
    video.pause();
    const observer = new MutationObserver(() => {
      if (!document.querySelector(".p3r-intro")) schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("p3r:intro-finished", schedule);
    return () => {
      cleanup();
      observer.disconnect();
      window.removeEventListener("p3r:intro-finished", schedule);
    };
  }, []);

  return (
    <div className="p3r-page-bg" aria-hidden="true">
      {useImageFallback ? (
        <img
          className="p3r-page-bg-video"
          src="/p3r/hero-loop.webp"
          alt=""
          draggable={false}
        />
      ) : (
        <video
          ref={videoRef}
          className="p3r-page-bg-video"
          poster="/p3r/hero-loop-poster.webp"
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          {...P3R_VIDEO_ATTRS}
        />
      )}
    </div>
  );
}
