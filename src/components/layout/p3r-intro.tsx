import { useCallback, useEffect, useRef, useState } from "react";
import "./p3r-intro.css";

const WAVE_MS = 1000;
const VIDEO_START_MS = 3000;
const EXIT_MS = 500;
const FALLBACK_MS = 10500;

/**
 * The official p3re.jp opening, copied one-to-one:
 * a full #029eeb water screen, the water level falling over a white loading
 * card, then movie1 (white flash -> splash -> the protagonist underwater).
 * The site's own Theme is only revealed after the movie ends.
 */
export function P3RIntro({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [waveRunning, setWaveRunning] = useState(false);
  const [loadingFading, setLoadingFading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setLeaving(true);
    window.dispatchEvent(new Event("p3r:intro-finished"));
    window.setTimeout(onDone, EXIT_MS);
  }, [onDone]);

  useEffect(() => {
    const video = videoRef.current;
    const wave = window.setTimeout(() => setWaveRunning(true), WAVE_MS);
    const start = window.setTimeout(() => {
      setLoadingFading(true);
      try {
        const playing = video?.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(() => {
            // Autoplay can be refused; the official loading card still clears.
          });
        }
      } catch {
        // A test environment may not implement play().
      }
    }, VIDEO_START_MS);
    const fallback = window.setTimeout(finish, FALLBACK_MS);
    return () => {
      window.clearTimeout(wave);
      window.clearTimeout(start);
      window.clearTimeout(fallback);
      video?.pause();
    };
  }, [finish]);

  return (
    <div
      className="p3r-intro"
      data-leaving={leaving ? "true" : "false"}
      role="dialog"
      aria-modal="true"
      aria-label="PERSONA 3 RELOAD opening animation"
    >
      <video
        ref={videoRef}
        className="p3r-intro-video"
        preload="auto"
        muted
        playsInline
        aria-hidden="true"
        onEnded={finish}
      >
        <source src="/p3r/intro.mp4" type="video/mp4" />
      </video>

      <div
        className="p3r-loading"
        data-fade={loadingFading ? "true" : "false"}
        aria-hidden="true"
      >
        <div className="p3r-loading-copy">
          <img src="/p3r/loading-logo.svg" alt="MEMENTO MORI" />
          <p className="p3r-loading-text">
            Remember, You Will Die.
            <br />
            Time never waits.
            <br />
            It delivers all equally to the same end.
          </p>
        </div>

        <div className="p3r-wave-box" data-run={waveRunning ? "true" : "false"}>
          <svg
            className="p3r-wave-svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 24 150 28"
            preserveAspectRatio="none"
            shapeRendering="auto"
          >
            <defs>
              <path
                id="p3r-gentle-wave"
                d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18v44h-352z"
              />
            </defs>
            <g className="parallax">
              <use
                href="#p3r-gentle-wave"
                x="48"
                y="0"
                fill="rgba(2, 158, 235, 0.7)"
              />
              <use
                href="#p3r-gentle-wave"
                x="48"
                y="3"
                fill="rgba(2, 158, 235, 0.5)"
              />
              <use
                href="#p3r-gentle-wave"
                x="48"
                y="5"
                fill="rgba(2, 158, 235, 0.2)"
              />
              <use href="#p3r-gentle-wave" x="48" y="7" fill="#029eeb" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
