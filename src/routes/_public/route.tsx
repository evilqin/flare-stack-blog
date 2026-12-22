import { useQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
  useRouteContext,
} from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { NavOption } from "@/components/layout/layout-props";
import { P3RIntro } from "@/components/layout/p3r-intro";
import { customNavOptions } from "@/components/layout/nav-options";
import { LazyToaster } from "@/components/layout/lazy-toaster";
import { DeepThinkMount } from "@/features/deepthink/deepthink-mount";
import { NameGate } from "@/features/auth/components/name-gate";
import { categoriesQueryOptions } from "@/features/categories/queries";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { CACHE_CONTROL } from "@/lib/constants";
import { clientEnv } from "@/lib/env/client.env";
import { useIsAdmin } from "@/features/moments/hooks/use-is-admin";
import { momentsExistQuery } from "@/features/moments/queries";
import { tagsQueryOptions } from "@/features/tags/queries";
import { PublicShell } from "@/features/theme/components/public-shell";
import { ThemePreviewBar } from "@/features/theme/components/theme-preview-bar";
import { activeTheme } from "@/features/theme/theme-preview";
import { useThemePreviewMessages } from "@/features/theme/utils/theme-preview-live";
import {
  carryThemePreview,
  isThemePreviewEmbedded,
  searchHasThemePreview,
  withoutThemePreview,
} from "@/features/theme/utils/theme-preview-params";
import { m } from "@/paraglide/messages";

const INTRO_SEEN_SCRIPT = `try{var q=/MQQBrowser|QQBrowser/i.test(navigator.userAgent)&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);if(sessionStorage.getItem("p3r-intro-seen")==="1"||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches))document.documentElement.classList.add("p3r-intro-seen");else if(q)document.documentElement.classList.add("p3r-qq")}catch(e){}`;

export const Route = createFileRoute("/_public")({
  component: PublicLayout,
  // While previewing, in-site navigation keeps the preview; a reload sends
  // the parameters to the server, which renders it again.
  search: {
    middlewares: [
      ({ search, next }) =>
        carryThemePreview(search, next(search) as Record<string, unknown>),
    ],
  },
  // The navigation shows the Moments entry only once a Moment exists, so the
  // answer is in the server-rendered page. A failed lookup only leaves the
  // entry out.
  //
  // So are the categories and the tags, which the sidebar cards show on
  // every page that has cards: a card is there from the first paint, and a
  // site without any never shows one. Left to load while the page streams,
  // a placeholder stood in for each and gave way, and on a site without
  // categories or tags what followed it jumped. A failed lookup leaves the
  // card to ask again by itself.
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.prefetchQuery(momentsExistQuery),
      context.queryClient.prefetchQuery(categoriesQueryOptions),
      context.queryClient.prefetchQuery(tagsQueryOptions),
    ]);
  },
  headers: () => {
    return CACHE_CONTROL.html;
  },
  head: ({ match }) => {
    const env = clientEnv();
    // Only the selected Theme's stylesheet, so a visitor never downloads the
    // others; in the server-rendered head, so the first paint has it.
    const { theme } = activeTheme(
      match.context.siteConfig,
      match.context.themePreview,
    );
    return {
      links: [{ rel: "stylesheet", href: theme.stylesheet }],
      scripts: [
        ...(env.VITE_UMAMI_WEBSITE_ID
          ? [
              {
                src: "/stats.js",
                defer: true,
                "data-website-id": env.VITE_UMAMI_WEBSITE_ID,
              },
            ]
          : []),
        // Marks a returning or reduced-motion visitor before the intro
        // paints, so the CSS-driven opening neither flashes nor locks scroll
        // while the client bundle is still hydrating.
        { children: INTRO_SEEN_SCRIPT },
      ],
    };
  },
});

function PublicLayout() {
  const navigate = useNavigate();
  const { siteConfig, themePreview } = useRouteContext({ from: "__root__" });
  const { theme, options } = activeTheme(siteConfig, themePreview);
  // An embedding Admin page moves the banner focus and the hue in place.
  useThemePreviewMessages(Boolean(themePreview));
  const hasPreviewParams = useLocation({
    select: (location) => searchHasThemePreview(location.search),
  });
  // Inside an Admin page's preview panel the bar is redundant, and its link
  // would take the frame out of the preview.
  const embedded = useLocation({
    select: (location) => isThemePreviewEmbedded(location.search),
  });
  const exitPreview = useCallback(
    () =>
      void navigate({
        to: ".",
        search: (previous: Record<string, unknown>) =>
          withoutThemePreview(previous),
        replace: true,
      }),
    [navigate],
  );
  const { data: session, isPending: isSessionPending } = useSession();
  const { logout } = useLogout();
  const isAdmin = useIsAdmin();
  const { data: moments } = useQuery(momentsExistQuery);
  // The Admin always has the entry, to post the first Moment.
  const showMoments = moments?.exists === true || isAdmin;
  const isHome = useLocation({
    select: (location) => location.pathname === "/",
  });
  const [showIntro, setShowIntro] = useState(isHome);
  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem("p3r-intro-seen", "1");
    } catch {
      // A private window may refuse storage; the intro still closes.
    }
    setShowIntro(false);
  }, []);

  useEffect(() => {
    const startBackground = () =>
      window.dispatchEvent(new Event("p3r:intro-finished"));
    if (!isHome) {
      setShowIntro(false);
      startBackground();
      return;
    }
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (
        reduced ||
        sessionStorage.getItem("p3r-intro-seen") === "1" ||
        document.documentElement.classList.contains("p3r-intro-seen")
      ) {
        setShowIntro(false);
        startBackground();
      }
    } catch {
      // Storage and matchMedia are optional; keep the intro.
    }
  }, [isHome]);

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

  const navOptions: Array<NavOption> = [
    { id: "home", label: m.nav_home(), href: "/", external: false },
    { id: "posts", label: m.nav_posts(), href: "/posts", external: false },
    ...(showMoments
      ? [
          {
            id: "moments",
            label: m.moments_title(),
            href: "/moments",
            external: false,
          },
        ]
      : []),
    {
      id: "friend-links",
      label: m.nav_friend_links(),
      href: "/friend-links",
      external: false,
    },
    ...customNavOptions(siteConfig.navLinks),
  ];

  // Someone who may not preview keeps the plain address, so the parameters
  // do not follow them around the site.
  useEffect(() => {
    if (hasPreviewParams && !themePreview) exitPreview();
  }, [hasPreviewParams, themePreview, exitPreview]);

  // Global shortcut: Cmd/Ctrl + K to navigate to search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isToggle = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (isToggle) {
        e.preventDefault();
        void navigate({ to: "/search" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  return (
    <>
      <PublicShell
        theme={theme}
        options={options}
        navOptions={navOptions}
        user={session?.user}
        isSessionLoading={isSessionPending}
        logout={logout}
      >
        <Outlet />
      </PublicShell>
      {isHome && showIntro ? <P3RIntro onDone={finishIntro} /> : null}
      <DeepThinkMount />
      {themePreview && !embedded ? (
        <ThemePreviewBar themeName={theme.name()} onExit={exitPreview} />
      ) : null}
      <NameGate user={session?.user} logout={logout} />
      <LazyToaster />
    </>
  );
}
