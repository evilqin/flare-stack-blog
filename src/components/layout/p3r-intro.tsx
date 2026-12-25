import { useCallback, useEffect, useRef, useState } from "react";
import { P3R_VIDEO_ATTRS } from "./p3r-video-attrs";
import { isMobileQQBrowser } from "./p3r-video-fallback";
import "./p3r-intro.css";

const VIDEO_START_MS = 3000;
const EXIT_MS = 500;
const FALLBACK_MS = 10500;

// Start the official movie at three seconds even before hydration: the blue
// wave and the white loading card are CSS-driven, so the opening must not wait
// for the client bundle. Mobile QQ gets an animated WebP instead of <video>
// because X5 hijacks the video into its native player; the WebP is prefetched
// and swapped in at the same three-second cue.
const EARLY_START = `(function(){if(document.documentElement.classList.contains("p3r-intro-seen"))return;var q=document.documentElement.classList.contains("p3r-qq");if(q){var pre=new Image();pre.src="/p3r/intro.webp";window.setTimeout(function(){var i=document.querySelector(".p3r-intro-image");if(i)i.src="/p3r/intro.webp"},${VIDEO_START_MS});return;}var e=document.querySelector(".p3r-intro-video");if(e){var n=navigator.connection||{},s=window.matchMedia&&matchMedia("(max-width: 900px)").matches||n.saveData||/(^|-)(2g|3g)$/.test(n.effectiveType||""),u=s?e.getAttribute("data-src-720"):e.getAttribute("data-src");e.src=u;e.fetchPriority="high";try{e.load()}catch(x){}}window.setTimeout(function(){var v=document.querySelector(".p3r-intro-video");if(v){var p=v.play();if(p&&p.catch)p.catch(function(){})}},${VIDEO_START_MS});})();`;

function pickIntroSrc(video: HTMLVideoElement): string {
  const full = video.dataset.src ?? "/p3r/intro.mp4";
  const small =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 900px)").matches;
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  const slow =
    Boolean(connection?.saveData) ||
    /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? "");
  return small || slow ? (video.dataset.src720 ?? full) : full;
}

/**
 * The official p3re.jp opening, copied one-to-one:
 * a full #029eeb water screen, the water level falling over a white loading
 * card, then movie1 (white flash -> splash -> the protagonist underwater).
 * The site's own Theme is only revealed after the movie ends.
 */
export function P3RIntro({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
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
    if (document.documentElement.classList.contains("p3r-intro-seen")) {
      return;
    }
    const elapsed = performance.now();
    const fallback = window.setTimeout(
      finish,
      Math.max(0, FALLBACK_MS - elapsed),
    );
    if (isMobileQQBrowser()) {
      const image = imageRef.current;
      const start = window.setTimeout(
        () => {
          if (image) image.src = "/p3r/intro.webp";
        },
        Math.max(0, VIDEO_START_MS - elapsed),
      );
      return () => {
        window.clearTimeout(start);
        window.clearTimeout(fallback);
        image?.removeAttribute("src");
      };
    }
    const video = videoRef.current;
    if (video && !video.src) {
      video.src = pickIntroSrc(video);
      video.load();
    }
    const start = window.setTimeout(
      () => {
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
      },
      Math.max(0, VIDEO_START_MS - elapsed),
    );
    return () => {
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
        data-src="/p3r/intro.mp4"
        data-src-720="/p3r/intro-720.mp4"
        preload="auto"
        muted
        playsInline
        disablePictureInPicture
        aria-hidden="true"
        onEnded={finish}
        {...P3R_VIDEO_ATTRS}
      />
      <img
        ref={imageRef}
        className="p3r-intro-image"
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <script dangerouslySetInnerHTML={{ __html: EARLY_START }} />

      <div className="p3r-loading" aria-hidden="true">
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

        <div className="p3r-wave-box">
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
