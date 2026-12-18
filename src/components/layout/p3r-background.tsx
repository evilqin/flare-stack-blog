import { useEffect, useRef } from "react";
import "./p3r-background.css";

/**
 * The official movie2 loop, used as the Classic page backdrop once the
 * opening has handed off from movie1. The footage is left unmasked so the
 * underwater scene stays visible.
 */
export function P3RBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Leave the poster instead of decoding a full-screen video.
        return;
      }
    } catch {
      // matchMedia is optional.
    }

    let started = false;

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
    };
    document.addEventListener("visibilitychange", onVisibility);

    // The opening movie owns the screen first; movie2 starts on the handoff,
    // like the official site. A returning visitor whose intro is already
    // hidden does not wait for React's cleanup before the backdrop starts.
    if (
      document.documentElement.classList.contains("p3r-intro-seen") ||
      !document.querySelector(".p3r-intro")
    ) {
      start();
      return cleanup;
    }
    video.pause();
    const observer = new MutationObserver(() => {
      if (!document.querySelector(".p3r-intro")) start();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("p3r:intro-finished", start);
    return () => {
      cleanup();
      observer.disconnect();
      window.removeEventListener("p3r:intro-finished", start);
    };
  }, []);

  return (
    <div className="p3r-page-bg" aria-hidden="true">
      <video
        ref={videoRef}
        className="p3r-page-bg-video"
        poster="/p3r/hero-loop-poster.webp"
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
      />
    </div>
  );
}
