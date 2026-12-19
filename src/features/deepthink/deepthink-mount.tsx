import { useEffect, useState, type ComponentType } from "react";

interface IdleDeadline {
  didTimeout: boolean;
  timeRemaining(): number;
}

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: (deadline: IdleDeadline) => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Loads the easter egg's launcher only after the page is idle (or after the
 * opening hands off), so its chunk never competes with the first paint.
 */
export function DeepThinkMount() {
  const [Launcher, setLauncher] = useState<ComponentType | null>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const load = () => {
      if (cancelled) return;
      void import("./deepthink-launcher")
        .then((module) => {
          if (!cancelled) setLauncher(() => module.DeepThinkLauncher);
        })
        .catch(() => {
          // An easter egg is never allowed to break the page.
        });
    };

    const schedule = () => {
      const idleWindow = window as IdleWindow;
      if (typeof idleWindow.requestIdleCallback === "function") {
        const handle = idleWindow.requestIdleCallback(load, {
          timeout: 2500,
        });
        cleanup = () => idleWindow.cancelIdleCallback?.(handle);
        return;
      }
      const handle = window.setTimeout(load, 1200);
      cleanup = () => window.clearTimeout(handle);
    };

    const intro = document.querySelector(".p3r-intro");
    const alreadySeen = document.documentElement.classList.contains(
      "p3r-intro-seen",
    );
    if (intro && !alreadySeen) {
      const onIntroFinished = () => schedule();
      window.addEventListener("p3r:intro-finished", onIntroFinished, {
        once: true,
      });
      cleanup = () =>
        window.removeEventListener("p3r:intro-finished", onIntroFinished);
    } else {
      schedule();
    }

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return Launcher ? <Launcher /> : null;
}
