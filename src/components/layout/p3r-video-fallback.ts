/**
 * Mobile QQ Browser (Tencent X5) can ignore the inline-video attributes and
 * force the native full-screen player / a separate video page. On those
 * browsers the P3R backdrop falls back to an animated WebP and the opening
 * movie is skipped, so the site itself always opens normally.
 *
 * Keep this in sync with INTRO_SEEN_SCRIPT in routes/_public/route.tsx.
 */
export function isMobileQQBrowser(userAgent?: string): boolean {
  const ua =
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return /MQQBrowser|QQBrowser/i.test(ua) &&
    /Android|iPhone|iPad|Mobile/i.test(ua);
}
