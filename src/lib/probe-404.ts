import { ROUTED_FIRST_SEGMENTS } from "virtual:routed-first-segments";
import { CACHE_CONTROL } from "@/lib/constants";

// First path segments the app routes come from the generated route tree
// (`scripts/vite-routed-segments.ts`), lowercased because the router is case
// insensitive. `_serverfn` is handled by TanStack Start itself, not by a file
// route.
export const FRAMEWORK_FIRST_SEGMENTS = ["_serverfn"] as const;

const KNOWN = new Set<string>([
  ...ROUTED_FIRST_SEGMENTS,
  ...FRAMEWORK_FIRST_SEGMENTS,
]);

/**
 * Whether the app can route this path. Scanners probe `/.env`, `/wp-admin/`
 * and the like, which would otherwise render the themed 404 inside the full
 * public layout. Static assets that exist are served before the Worker runs,
 * so `/assets/...` reaching here is a missing file and is unknown too.
 *
 * Leading slashes are skipped (`//x` is judged by `x`), so a doubled slash on a
 * real route still gets the router's normalizing redirect. The segment is
 * percent-decoded first, like the router does, and a malformed escape is
 * unknown. `/` and `//` are the index route.
 */
export function isRoutedPath(pathname: string): boolean {
  let start = 0;
  while (pathname.charCodeAt(start) === 47) start++;
  if (start >= pathname.length) return true;
  let end = pathname.indexOf("/", start);
  if (end === -1) end = pathname.length;
  let segment = pathname.slice(start, end);
  try {
    segment = decodeURIComponent(segment);
  } catch {
    return false;
  }
  return KNOWN.has(segment.toLowerCase());
}

// Self-contained: no stylesheet, script or font of the site, so answering a
// probe costs nothing more. It follows the visitor's colour scheme and no
// Theme; a person who mistyped an address still gets a page that looks whole.
const NOT_FOUND_STYLE = [
  ":root{--bg:#f2f5fb;--card:rgba(255,255,255,.94);--fg:#151922;--mute:#626c7d;--line:rgba(15,23,42,.12);--accent:#4c7dff}",
  "@media(prefers-color-scheme:dark){:root{--bg:#0c1017;--card:rgba(22,27,36,.96);--fg:#f0f4fb;--mute:#9aa5b8;--line:rgba(255,255,255,.13);--accent:#84a7ff}}",
  "*{box-sizing:border-box}",
  "body{display:grid;place-items:center;min-height:100vh;min-height:100dvh;margin:0;padding:24px;background:radial-gradient(65% 55% at 18% 0%,color-mix(in srgb,var(--accent) 16%,transparent),transparent 70%),radial-gradient(55% 50% at 88% 100%,color-mix(in srgb,var(--accent) 11%,transparent),transparent 72%),var(--bg);color:var(--fg);font:15px/1.65 system-ui,-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif}",
  "main{position:relative;width:min(100%,480px);overflow:hidden;padding:30px 32px 26px;border:1px solid var(--line);border-radius:24px;background:var(--card);box-shadow:0 28px 80px -44px rgba(0,0,0,.45);text-align:center}",
  "main:before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);opacity:.35;mask-image:radial-gradient(ellipse at 50% 20%,#000,transparent 70%)}",
  ".k{display:inline-flex;align-items:center;gap:7px;color:var(--mute);font:600 10px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.16em;text-transform:uppercase}",
  ".k i{width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}",
  ".code{display:block;margin:14px 0 2px;font:900 clamp(5rem,17vw,8.2rem)/.8 ui-serif,Georgia,'Times New Roman',serif;letter-spacing:-.09em;background:linear-gradient(180deg,var(--fg),var(--accent));background-clip:text;-webkit-background-clip:text;color:transparent;-webkit-text-fill-color:transparent;user-select:none}",
  "h1{margin:14px 0 4px;font-weight:700;font-size:clamp(22px,4vw,28px);line-height:1.25;letter-spacing:-.02em}",
  "p{margin:0;color:var(--mute);font-size:14px}",
  "form{display:flex;align-items:center;gap:8px;margin:18px auto 12px;padding:5px 5px 5px 14px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--fg) 3%,transparent)}",
  "form:focus-within{border-color:color-mix(in srgb,var(--accent) 60%,var(--line));box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 14%,transparent)}",
  "input{flex:1;min-width:0;height:34px;border:0;outline:0;background:transparent;color:var(--fg);font:inherit;font-size:14px}",
  "input::placeholder{color:var(--mute);opacity:.75}",
  "button{display:grid;place-items:center;width:34px;height:34px;flex:0 0 auto;border:0;border-radius:50%;background:var(--fg);color:var(--bg);font-size:16px;cursor:pointer}",
  "button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
  "nav{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 6px}",
  "a{display:inline-flex;align-items:center;min-height:32px;padding:5px 12px;border:1px solid transparent;border-radius:999px;color:var(--mute);font-size:12px;font-weight:600;text-decoration:none}",
  "a:hover{border-color:color-mix(in srgb,var(--accent) 50%,var(--line));background:color-mix(in srgb,var(--accent) 8%,transparent);color:var(--fg)}",
  "a.p{background:var(--fg);color:var(--bg)}",
  "a.p:hover{opacity:.88;color:var(--bg)}",
  ".note{margin-top:14px;padding-top:12px;border-top:1px dashed var(--line);color:var(--mute);font:10px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em}",
  "@media(max-width:420px){main{padding:24px 18px 20px}.code{font-size:5.2rem}}",
].join("");

const NOT_FOUND_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="color-scheme" content="light dark"><title>404 · Page not found</title><style>${NOT_FOUND_STYLE}</style></head><body><main><span class="k"><i></i>404 / 信号丢失</span><b class="code" aria-hidden="true">404</b><h1>页面没有找到</h1><p>这个页面可能已被移走，或链接地址有误。</p><form action="/search" method="get" role="search"><input name="q" type="search" placeholder="搜索文章标题或内容…" aria-label="搜索文章" autocomplete="off"><button type="submit" aria-label="搜索">→</button></form><nav aria-label="继续浏览"><a class="p" href="/">返回首页</a><a href="/posts">文章</a><a href="/friend-links">友链</a></nav><p class="note">404 · Page not found</p></main></body></html>`;

/** A bare 404 for paths the app has no route for; HEAD gets no body. */
export function probeNotFoundResponse(request: Request): Response {
  return new Response(request.method === "HEAD" ? null : NOT_FOUND_HTML, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...CACHE_CONTROL.private,
    },
  });
}
