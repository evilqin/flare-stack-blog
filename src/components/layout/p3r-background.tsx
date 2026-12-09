import { useEffect, useRef } from "react";
import "./p3r-background.css";

/**
 * The official movie2 loop, used as the Classic page backdrop once the
 * opening has handed off from movie1. A pale scrim keeps Classic's dark text
 * readable over the underwater footage.
 */
export function P3RBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let started = false;

    const start = () => {
      if (started) return;
      started = true;
      try {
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

    // The opening movie owns the screen first; movie2 starts on the handoff,
    // like the official site. If there is no intro, movie2 simply loops.
    if (!document.querySelector(".p3r-intro")) {
      start();
      return;
    }
    video.pause();
    const observer = new MutationObserver(() => {
      if (!document.querySelector(".p3r-intro")) start();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("p3r:intro-finished", start);
    return () => {
      observer.disconnect();
      window.removeEventListener("p3r:intro-finished", start);
    };
  }, []);

  return (
    <div className="p3r-page-bg" aria-hidden="true">
      <video
        ref={videoRef}
        className="p3r-page-bg-video"
        src="/p3r/hero-loop.mp4"
        poster="/p3r/hero-loop-poster.webp"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />
      <div className="p3r-page-bg-scrim" />
    </div>
  );
}
