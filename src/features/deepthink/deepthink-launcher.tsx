import { Sparkles } from "lucide-react";
import {
  lazy,
  Suspense,
  useCallback,
  useRef,
  useState,
} from "react";
import { m } from "@/paraglide/messages";
import "./deepthink-launcher.css";

const DeepThinkPanel = lazy(() =>
  import("./deepthink-panel").then((module) => ({
    default: module.DeepThinkPanel,
  })),
);

/**
 * The entry point: a small floating pill. The panel chunk (and its styles)
 * only downloads the first time someone opens it or points at the pill.
 */
export function DeepThinkLauncher() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const warmed = useRef(false);

  const warm = useCallback(() => {
    if (warmed.current) return;
    warmed.current = true;
    void import("./deepthink-panel").catch(() => {
      // Opening the panel will try again.
    });
  }, []);

  const openPanel = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        className="deepthink-launcher"
        onClick={openPanel}
        onPointerEnter={warm}
        onFocus={warm}
        aria-label={m.deepthink_launcher_label()}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={m.deepthink_launcher_label()}
      >
        <Sparkles
          className="deepthink-launcher-icon"
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span className="deepthink-launcher-label">
          {m.deepthink_launcher_short()}
        </span>
      </button>
      {mounted ? (
        <Suspense fallback={null}>
          <DeepThinkPanel open={open} onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
