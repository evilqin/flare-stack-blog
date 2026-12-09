import { Link, useRouteContext } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  focalObjectPosition,
  isFocalPointCentred,
} from "@/components/ui/focal-point";
import {
  getPublicImageSrc,
  PUBLIC_IMAGE_WIDTH,
} from "@/features/media/utils/media.utils";
import { FirstScreenProvider } from "@/features/theme/components/first-screen";
import type { ThemeShell, ThemeShellProps } from "@/features/theme/theme-shell";
import { useBannerFocus } from "@/features/theme/utils/theme-preview-live";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { Navbar } from "../classic/navbar";
import { Sidebar } from "../classic/sidebar";
import { P3RIntro } from "./p3r-intro";

const HERO_HEIGHT_HOME = 68;
const HERO_HEIGHT_PAGE = 34;

/**
 * 「P3R」: the classic reading layout under a Dark Hour hero. The visual
 * language is the fork's own; the shell only arranges the content, as every
 * shell does (docs/theme-shell-checklist.md).
 */
function P3RShell({
  pageKind,
  navOptions,
  sidebarCards,
  user,
  isSessionLoading,
  logout,
  children,
  footer,
  floatingActions,
}: ThemeShellProps) {
  const { siteConfig } = useRouteContext({ from: "__root__" });
  const isHomePage = pageKind === "home";
  const isFocusedPage = pageKind === "focused";
  const heroHeightVh = isHomePage ? HERO_HEIGHT_HOME : HERO_HEIGHT_PAGE;
  const bannerFocus = useBannerFocus();
  const bannerCentred = isFocalPointCentred(bannerFocus);
  const firstScreenHeight = useCallback(
    () => (window.innerHeight * heroHeightVh) / 100,
    [heroHeightVh],
  );
  const [showIntro, setShowIntro] = useState(isHomePage);

  useEffect(() => {
    if (!isHomePage) {
      setShowIntro(false);
      return;
    }
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduced || sessionStorage.getItem("p3r-intro-seen") === "1") {
        setShowIntro(false);
      }
    } catch {
      // Storage and matchMedia are optional; keep the intro.
    }
  }, [isHomePage]);

  useEffect(() => {
    if (!showIntro) return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
    };
  }, [showIntro]);

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem("p3r-intro-seen", "1");
    } catch {
      // A private window may refuse storage; the intro still closes.
    }
    setShowIntro(false);
  }, []);

  return (
    <FirstScreenProvider height={firstScreenHeight}>
      <div className="p3r-shell dark" data-theme-shell="p3r">
        {showIntro ? <P3RIntro onDone={finishIntro} /> : null}
        <div className="p3r-atmosphere" aria-hidden="true" />
        <div className="sticky top-0 z-50 pointer-events-none">
          <div className="pointer-events-auto max-w-(--fuwari-page-width) mx-auto px-0 md:px-4">
            <Navbar
              navOptions={navOptions}
              logout={logout}
              user={user}
              isLoading={isSessionLoading}
            />
          </div>
        </div>

        <header
          className={
            isHomePage ? "p3r-hero" : "p3r-hero p3r-hero-compact"
          }
          style={{ height: `${heroHeightVh}vh` }}
          aria-label={m.nav_home()}
        >
          <img
            src={getPublicImageSrc(
              siteConfig.bannerImage,
              PUBLIC_IMAGE_WIDTH.banner,
            )}
            alt="banner"
            className={cn(
              "p3r-hero-banner",
              bannerCentred && "object-center",
            )}
            style={
              bannerCentred
                ? undefined
                : { objectPosition: focalObjectPosition(bannerFocus) }
            }
          />
          {isHomePage ? (
            <video
              className="p3r-hero-video"
              src="/p3r/hero-loop.mp4"
              poster="/p3r/hero-loop-poster.webp"
              muted
              autoPlay
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          ) : (
            <img
              src="/p3r/hero.webp"
              alt=""
              className="p3r-hero-image"
            />
          )}
          <div className="p3r-hero-grid" aria-hidden="true" />
          <div className="p3r-hero-scan" aria-hidden="true" />
          <div className="p3r-hero-copy">
            <div className="p3r-eyebrow">
              <span>SEES // ARCHIVE</span>
              <span>2026 // DARK HOUR</span>
            </div>
            <p className="p3r-hero-kicker">PERSONA 3 RELOAD</p>
            <p className="p3r-hero-title">{siteConfig.title}</p>
            {isHomePage && (siteConfig.tagline || siteConfig.description) ? (
              <p className="p3r-hero-tagline">
                {siteConfig.tagline || siteConfig.description}
              </p>
            ) : null}
            <div className="p3r-hero-actions">
              <Link to="/posts" className="p3r-btn p3r-btn-primary">
                {m.nav_posts()}
              </Link>
              <Link to="/friend-links" className="p3r-btn">
                {m.nav_friend_links()}
              </Link>
            </div>
          </div>
          <div className="p3r-hero-side" aria-hidden="true">
            <span>SPECIAL EXTRACURRICULAR EXECUTION SQUAD</span>
            <span>2009 / 2026</span>
          </div>
          <img
            src="/p3r/glitch.webp"
            alt=""
            className="p3r-hero-glitch"
            loading="lazy"
          />
          <div className="p3r-hero-marquee" aria-hidden="true">
            <span>
              THE DARK HOUR BEGINS AT MIDNIGHT // SEES // PERSONA 3 RELOAD //
              THE DARK HOUR BEGINS AT MIDNIGHT // SEES // PERSONA 3 RELOAD //
            </span>
          </div>
        </header>

        <div
          className="p3r-content relative z-30"
          style={{
            marginTop: `calc(${heroHeightVh}vh + 0.5rem)`,
          }}
        >
          <div
            className={
              isFocusedPage
                ? "public-content-grid p3r-content-grid relative mx-auto px-0 md:px-4 pb-8 grid gap-4 grid-cols-1"
                : "public-content-grid p3r-content-grid relative mx-auto px-0 md:px-4 pb-8 grid gap-4 grid-cols-1 lg:grid-cols-[17.5rem_1fr]"
            }
            style={{ maxWidth: "var(--fuwari-page-width)" }}
            data-shell-region="body"
          >
            {isFocusedPage ? null : (
              <Sidebar
                className="public-sidebar p3r-sidebar order-2 lg:order-1"
                cards={sidebarCards}
              />
            )}

            <main
              className={
                isFocusedPage
                  ? "flex flex-col gap-4 min-w-0"
                  : "flex flex-col gap-4 min-w-0 order-1 lg:order-2"
              }
              data-shell-region="main"
            >
              {children}
            </main>

            <div
              className={
                isFocusedPage
                  ? "public-footer mt-auto"
                  : "public-footer mt-auto order-3 lg:col-start-2"
              }
              data-shell-region="footer"
            >
              {footer}
            </div>

            {floatingActions}
          </div>
        </div>
      </div>
    </FirstScreenProvider>
  );
}

export const p3rShell: ThemeShell = {
  id: "p3r",
  Shell: P3RShell,
  identityInFirstScreen: [],
  taglineOn: ["home"],
};
