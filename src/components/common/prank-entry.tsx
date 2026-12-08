import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { m } from "@/paraglide/messages";

/** Shared with `/verify`; turning the prank off there hides this lure too. */
const PRANK_FLAG_KEY = "flare_prank_enabled";

/**
 * Easter-egg entry on the home page: dressed as a security notice, it leads to
 * the `/verify` prank. Kept beside the page rather than inside HomePage so the
 * Post list keeps one shape whatever this does.
 */
export function PrankEntry() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(PRANK_FLAG_KEY) === "off") setEnabled(false);
    } catch {
      // localStorage unavailable; keep the default
    }
  }, []);

  if (!enabled) return null;

  return (
    <Link
      to="/verify"
      className="group flex items-center justify-between gap-3 rounded-(--theme-card-radius) bg-(--theme-surface) border border-(--fuwari-primary)/30 px-4 py-3 hover:border-(--fuwari-primary)/60 transition-colors fuwari-onload-animation"
      style={{ animationDelay: "var(--fuwari-content-delay)" }}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <ShieldAlert
          size={16}
          strokeWidth={2}
          className="shrink-0 text-(--fuwari-primary)"
        />
        <span className="fuwari-text-90 text-sm font-medium truncate">
          {m.home_prank_lure()}
        </span>
      </span>
      <span className="shrink-0 text-xs font-bold uppercase tracking-widest text-(--fuwari-primary) group-hover:underline">
        {m.home_prank_cta()}
      </span>
    </Link>
  );
}
