import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PrankEntry } from "@/components/common/prank-entry";
import { P3RIntro } from "@/components/layout/p3r-intro";
import { getHomeBackgroundPreloadImages } from "@/components/layout/preload-images";
import { siteDomainQuery } from "@/features/config/queries";
import { latestMomentsQuery } from "@/features/moments/queries";
import {
  HomePage,
  POPULAR_POSTS_LIMIT,
} from "@/features/posts/components/home-page";
import { HomePageSkeleton } from "@/features/posts/components/home-page-skeleton";
import { popularPostsQuery, homePostsQuery } from "@/features/posts/queries";
import { pageSearchSchema } from "@/lib/public-search";
import { buildCanonicalUrl, canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/_public/")({
  validateSearch: pageSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ context, deps }) => {
    const [posts, domain] = await Promise.all([
      context.queryClient.ensureQueryData(homePostsQuery(deps.page)),
      context.queryClient.ensureQueryData(siteDomainQuery),
      context.queryClient.ensureQueryData(
        popularPostsQuery(POPULAR_POSTS_LIMIT),
      ),
      context.queryClient.ensureQueryData(latestMomentsQuery),
    ]);

    if (posts.page !== deps.page) {
      throw redirect({
        to: "/",
        search: { page: posts.page === 1 ? undefined : posts.page },
        replace: true,
      });
    }
    return {
      canonicalHref: buildCanonicalUrl(domain, "/", {
        page: posts.page === 1 ? undefined : String(posts.page),
      }),
      preloadImages: getHomeBackgroundPreloadImages(context.siteConfig),
    };
  },
  head: ({ loaderData }) => ({
    links: [
      canonicalLink(loaderData?.canonicalHref ?? "/"),
      ...(loaderData?.preloadImages ?? []).map((href) => ({
        rel: "preload" as const,
        as: "image",
        href,
      })),
    ],
  }),
  pendingComponent: HomePageSkeleton,
  component: HomeRoute,
});

function HomeRoute() {
  const { page = 1 } = Route.useSearch();
  const { data } = useSuspenseQuery(homePostsQuery(page));
  const { data: popularPosts } = useSuspenseQuery(
    popularPostsQuery(POPULAR_POSTS_LIMIT),
  );
  const [showIntro, setShowIntro] = useState(true);
  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem("p3r-intro-seen", "1");
    } catch {
      // A private window may refuse storage; the intro still closes.
    }
    setShowIntro(false);
  }, []);

  useEffect(() => {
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
  }, []);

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

  return (
    <>
      {showIntro ? <P3RIntro onDone={finishIntro} /> : null}
      <div className="flex flex-col gap-4">
        <PrankEntry />
        <HomePage
          posts={data.items}
          popularPosts={popularPosts}
          page={data.page}
          totalPages={data.totalPages}
        />
      </div>
    </>
  );
}
