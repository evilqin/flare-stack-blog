import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  FileText,
  Home,
  LayoutDashboard,
  Link2,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { StatusPage } from "@/components/common/status-page";
import { buttonClass } from "@/components/ui/button";
import { m } from "@/paraglide/messages";
import "./not-found.css";

export function NotFound() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const admin = /^\/admin(?:\/|$)/.test(pathname);
  return admin ? <AdminNotFound /> : <NotFoundGame pathname={pathname} />;
}

function AdminNotFound() {
  return (
    <StatusPage
      code="404"
      title={m.not_found_title()}
      description={m.admin_not_found_desc()}
      action={
        <>
          <Link
            to="/admin"
            className={buttonClass({ variant: "primary", size: "lg" })}
          >
            <LayoutDashboard size={18} aria-hidden="true" />
            {m.error_back_dashboard()}
          </Link>
          <Link to="/admin/posts" className={buttonClass({ size: "lg" })}>
            <FileText size={18} aria-hidden="true" />
            {m.admin_sidebar_posts()}
          </Link>
        </>
      }
    />
  );
}

/* ─── Tiny star hunt around the 404 ─── */
const STAR_COUNT = 5;
const STAR_COLORS = ["#f472b6", "#38bdf8", "#fbbf24", "#34d399", "#a78bfa"];
const STAR_POSITIONS = [
  { top: "8%", left: "6%" },
  { top: "12%", right: "8%" },
  { top: "44%", left: "2%" },
  { top: "50%", right: "3%" },
  { bottom: "7%", right: "20%" },
];
const STAR_DELAYS = [0, 180, 360, 540, 720];

const DIGIT_EMOJIS = [
  ["👻", "💀", "🛸", "👽"],
  ["🌀", "⭐", "✨", "🌈"],
  ["🔥", "💪", "⚡", "🎯"],
];

function FloatingStar({
  index,
  onCollect,
}: {
  index: number;
  onCollect: () => void;
}) {
  return (
    <button
      type="button"
      className="nf-star"
      onClick={onCollect}
      aria-label={m.not_found_star_label({ index: String(index + 1) })}
      style={
        {
          ...STAR_POSITIONS[index],
          "--nf-star-color": STAR_COLORS[index],
          animationDelay: `${STAR_DELAYS[index]}ms`,
        } as unknown as CSSProperties
      }
    >
      <Star size={14} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
    </button>
  );
}

function NotFoundGame({ pathname }: { pathname: string }) {
  const navigate = useNavigate();
  const [collectedStars, setCollectedStars] = useState<Set<number>>(new Set());
  const [digitEmojis, setDigitEmojis] = useState<Record<number, string | null>>({
    0: null,
    1: null,
    2: null,
  });
  const [query, setQuery] = useState("");
  const digitTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    const timers = digitTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const handleCollect = useCallback((index: number) => {
    setCollectedStars((prev) => {
      if (prev.has(index)) return prev;
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }, []);

  const handleDigitClick = useCallback((index: number) => {
    const pool = DIGIT_EMOJIS[index] ?? ["✦"];
    const nextEmoji = pool[Math.floor(Math.random() * pool.length)] ?? "✦";
    setDigitEmojis((prev) => ({ ...prev, [index]: nextEmoji }));

    const timers = digitTimers.current;
    const existing = timers.get(index);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => {
      setDigitEmojis((prev) => ({ ...prev, [index]: null }));
      timers.delete(index);
    }, 800);
    timers.set(index, timer);
  }, []);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = query.trim();
    void navigate({
      to: "/search",
      search: { q: q || undefined },
    });
  };

  const allCollected = collectedStars.size >= STAR_COUNT;

  return (
    <section
      className="nf-page"
      aria-labelledby="nf-title"
      data-complete={allCollected ? "true" : "false"}
    >
      <div className="nf-frame">
        <div className="nf-aura" aria-hidden="true" />
        <div className="nf-grid" aria-hidden="true" />

        <div className="nf-topbar">
          <span className="nf-kicker">
            <span className="nf-pulse" aria-hidden="true" />
            404 <span className="nf-sep">/</span> {m.not_found_kicker()}
          </span>
          <span className="nf-path" title={pathname}>
            <span className="sr-only">{m.not_found_path_label()}: </span>
            <code>{pathname}</code>
          </span>
        </div>

        <div className="nf-stage">
          <div className="nf-orbit nf-orbit-a" aria-hidden="true" />
          <div className="nf-orbit nf-orbit-b" aria-hidden="true" />

          {Array.from({ length: STAR_COUNT }, (_, index) =>
            collectedStars.has(index) ? null : (
              <FloatingStar
                key={index}
                index={index}
                onCollect={() => handleCollect(index)}
              />
            ),
          )}

          <div
            className="nf-code"
            role="group"
            aria-label="404"
            data-collected={collectedStars.size}
          >
            {["4", "0", "4"].map((digit, index) => (
              <button
                key={`${digit}-${index}`}
                type="button"
                className="nf-digit"
                onClick={() => handleDigitClick(index)}
                aria-label={m.not_found_digit_label({ digit })}
              >
                {digitEmojis[index] ? (
                  <span
                    key={digitEmojis[index]}
                    className="nf-digit-face"
                    aria-hidden="true"
                  >
                    {digitEmojis[index]}
                  </span>
                ) : (
                  <span>{digit}</span>
                )}
              </button>
            ))}
          </div>

          <h1 id="nf-title" className="nf-title">
            {m.not_found_title()}
          </h1>
          <p className="nf-desc">{m.not_found_desc()}</p>
        </div>

        <div className="nf-status" aria-live="polite">
          <div className="nf-progress" aria-hidden="true">
            {Array.from({ length: STAR_COUNT }, (_, index) => (
              <span
                key={index}
                className="nf-progress-dot"
                data-filled={collectedStars.has(index) ? "true" : "false"}
              />
            ))}
          </div>
          <p className="nf-hint">
            {allCollected ? (
              <>
                <Sparkles size={14} aria-hidden="true" />
                <span>{m.not_found_stars_complete()}</span>
              </>
            ) : collectedStars.size > 0 ? (
              m.not_found_stars_progress({
                collected: String(collectedStars.size),
                total: String(STAR_COUNT),
              })
            ) : (
              m.not_found_stars_hint()
            )}
          </p>
        </div>

        <form
          className="nf-search"
          role="search"
          action="/search"
          method="get"
          onSubmit={handleSearch}
        >
          <label className="sr-only" htmlFor="nf-search-input">
            {m.not_found_search_label()}
          </label>
          <Search className="nf-search-icon" size={18} aria-hidden="true" />
          <input
            id="nf-search-input"
            name="q"
            type="search"
            className="nf-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={m.not_found_search_placeholder()}
            autoComplete="off"
            enterKeyHint="search"
          />
          <button
            type="submit"
            className="nf-search-submit"
            aria-label={m.not_found_search_submit()}
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>

        <div
          className="nf-actions"
          role="group"
          aria-label={m.not_found_quick_links()}
        >
          <Link to="/" className="nf-btn nf-btn-primary">
            <Home size={16} aria-hidden="true" />
            <span>{m.not_found_return()}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/posts" className="nf-quick-link">
            <FileText size={15} aria-hidden="true" />
            <span>{m.nav_posts()}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          <Link to="/friend-links" className="nf-quick-link">
            <Link2 size={15} aria-hidden="true" />
            <span>{m.nav_friend_links()}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
