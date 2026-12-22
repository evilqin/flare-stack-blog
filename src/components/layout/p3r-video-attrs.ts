import type { VideoHTMLAttributes } from "react";

/**
 * Non-standard inline-playback attributes for mobile browsers that otherwise
 * hijack <video> into their native full-screen player:
 * - Tencent X5 (QQ Browser, WeChat): x5-video-player-type="h5-page" enables
 *   same-layer in-page playback. Do NOT add x5-playsinline alongside it —
 *   the two attributes conflict and can make X5 fall back to its native player.
 *   x5-video-player-fullscreen="false" disables the full-screen takeover.
 * - Baidu T7 (Baidu Browser/App): t7-video-player-type="inline" keeps the
 *   video in the page instead of opening Baidu's native player.
 * - Older WebKit builds read webkit-playsinline.
 *
 * Standard `playsInline` alone is not enough on those browsers.
 */
export const P3R_VIDEO_ATTRS = {
  "webkit-playsinline": "true",
  "x5-video-player-type": "h5-page",
  "x5-video-player-fullscreen": "false",
  "t7-video-player-type": "inline",
} as unknown as VideoHTMLAttributes<HTMLVideoElement>;
