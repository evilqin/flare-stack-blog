import type { SiteConfig } from "@/features/config/site-config.schema";
import {
  getPublicImageSrc,
  PUBLIC_IMAGE_WIDTH,
} from "@/features/media/utils/media.utils";

export function getHomeBackgroundPreloadImages(
  siteConfig: SiteConfig,
): Array<string> {
  // Classic's home hero is the P3R video loop, so the banner image is not
  // painted there and must not compete with the opening for bandwidth. The
  // poster is painted immediately (and is the hero's LCP candidate), so it is
  // preloaded instead.
  if (siteConfig.theme.id === "classic") {
    return ["/p3r/hero-loop-poster.webp"];
  }
  return siteConfig.bannerImage
    ? [getPublicImageSrc(siteConfig.bannerImage, PUBLIC_IMAGE_WIDTH.banner)]
    : [];
}
