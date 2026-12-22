import type { VideoHTMLAttributes } from "react";

/**
 * Non-standard inline-playback attributes for mobile browsers that otherwise
 * hijack <video> into their native full-screen player:
 * - Tencent X5 (QQ Browser, WeChat): x5-video-player-type=h5-page keeps the
 *   video in the page layer; x5-video-player-fullscreen=false disables the
 *   native full-screen takeover.
 * - Baidu / MTT / older WebKit builds also read webkit-playsinline and
 *   mtt-playsinline.
 *
 * Standard `playsInline` alone is not enough on those browsers.
 */
export const P3R_VIDEO_ATTRS = {
  "webkit-playsinline": "true",
  "x5-playsinline": "true",
  "mtt-playsinline": "true",
  "x5-video-player-type": "h5-page",
  "x5-video-player-fullscreen": "false",
} as unknown as VideoHTMLAttributes<HTMLVideoElement>;
