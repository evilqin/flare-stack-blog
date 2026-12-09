import { useRouteContext } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { m } from "@/paraglide/messages";
import "./p3r-intro.css";

const INTRO_SECONDS = 9.5;
const DIVE_DELAY_MS = 2600;
const EXIT_MS = 700;

/**
 * The first visit's Dark Hour, in the order of the official site:
 * a full blue screen, the water level falling, then the dive. Decorative and
 * skippable; a reduced-motion visitor never sees it.
 */
export function P3RIntro({ onDone }: { onDone: () => void }) {
  const { siteConfig } = useRouteContext({ from: "__root__" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setLeaving(true);
    window.setTimeout(onDone, EXIT_MS);
  }, [onDone]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const fallback = window.setTimeout(finish, INTRO_SECONDS * 1000);
    const dive = window.setTimeout(() => {
      try {
        const playing = video.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(() => {
            // Autoplay can be refused; the poster and the prompt still work.
          });
        }
      } catch {
        // A test environment may not implement play(); the poster still shows.
      }
    }, DIVE_DELAY_MS);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(fallback);
      window.clearTimeout(dive);
      window.removeEventListener("keydown", onKey);
      video.pause();
    };
  }, [finish]);

  return (
    <div
      className="p3r-intro"
      data-leaving={leaving ? "true" : "false"}
      role="dialog"
      aria-modal="true"
      aria-label={m.p3r_intro_label()}
      onClick={finish}
    >
      <video
        ref={videoRef}
        className="p3r-intro-video"
        src="/p3r/intro.mp4"
        poster="/p3r/intro-poster.webp"
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onEnded={finish}
      />
      <div className="p3r-intro-blue" aria-hidden="true">
        <div className="p3r-intro-blue-copy">
          <span className="p3r-intro-blue-mark">P3R</span>
          <span className="p3r-intro-blue-sub">DARK HOUR // 00:00</span>
        </div>
      </div>
      <div className="p3r-intro-water" aria-hidden="true" />
      <div className="p3r-intro-caustics" aria-hidden="true" />
      <div className="p3r-intro-vignette" aria-hidden="true" />
      <div className="p3r-intro-bubbles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <span key={index} style={{ "--i": index } as CSSProperties} />
        ))}
      </div>

      <div className="p3r-intro-brand">
        <span className="p3r-intro-sees">SEES // PERSONAL ARCHIVE</span>
        <p className="p3r-intro-logo">PERSONA 3 RELOAD</p>
        <p className="p3r-intro-site">{siteConfig.title}</p>
        <p className="p3r-intro-line">THE DARK HOUR BEGINS AT MIDNIGHT</p>
      </div>

      <button
        type="button"
        className="p3r-intro-skip"
        onClick={(event) => {
          event.stopPropagation();
          finish();
        }}
      >
        {m.p3r_intro_skip()}
      </button>

      <div className="p3r-intro-prompt" aria-hidden="true">
        <span>{m.p3r_intro_enter()}</span>
        <span className="p3r-intro-prompt-line" />
      </div>
    </div>
  );
}
