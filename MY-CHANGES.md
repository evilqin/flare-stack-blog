# What I changed in this fork

This repository is my fork of [du2333/flare-stack-blog](https://github.com/du2333/flare-stack-blog)
(GPL-3.0). Upstream is the product; this fork is the deployment I actually run.

As of 2026-10-11 I have **89 commits** on the default branch, on top of every
upstream release merged so far (v2.0.1 → v3.1.0 → v3.3.0). Everything below is work
I did on top of upstream.

---

## Keeping a fork alive

The hard part of a long-lived fork is not writing code — it is merging upstream
without losing your own changes.

- **Rewrote the `sync-upstream` workflow** to open a pull request when a merge
  conflicts instead of force-resolving it. An earlier version silently dropped a
  function (`getAdjacentPosts`) during a conflict; auto-resolution is not worth
  that risk.
- Fixed the workflow's `gh` authentication — conflict pull requests were failing
  to be created while the job still reported success.
- Merged upstream **v2.0.1**, **v3.1.0** and **v3.3.0** by hand, resolving
  conflicts file by file so custom features survived each upgrade.
- Migrated the deploy pipeline off the removed wrangler flow onto `cf`.

## Security

- **Security response headers on every response**
  (`src/lib/security/security-headers.ts`): `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options: DENY`, HSTS and `Permissions-Policy`, plus a
  matching subset for static assets via `public/_headers`. CSP is deliberately left
  out — the app relies on inline scripts, so it needs a report-only rollout first,
  not a blind `DENY`.
- Hardened the shield middleware against suspicious paths (including `/.aws`) and
  taught it to pass `GET` requests through to the app, so custom 404 pages render
  instead of a bare middleware error.
- **Stopped the Workers Cache API from caching HTML pages** — stale pages were
  being served after a deploy.

## Performance

Measured, not guessed: before/after numbers from the same script on the same network.

- **First load 19.4s → 7.5s, repeat load 6.7s → 1.3s** (hydration time).
- The homepage was making **118 JS requests**, because the bundler split chunks per
  module. Grouping the client build into a few deliberate chunks (react / icons /
  UI / i18n) brought it down to **13**.
- Hashed assets now ship `Cache-Control: max-age=31536000, immutable` via
  `public/_headers`. Repeat visits make **zero JS network requests**.
- Lazy-loaded the comment editor and Shiki, and dropped devtools from the
  production bundle.
- Audio: CDN caching plus HTTP range support, so seeking does not re-download.

## CI and operations

- **A monthly Cloudflare free-tier usage report**
  (`.github/workflows/usage-report.yml` + `scripts/usage-report.ts`) comparing live
  usage against every free-tier limit — Workers requests and CPU, D1, KV, R2,
  Images, Queues, Durable Objects. It is resilient to missing scopes and schema
  changes, because a report that fails silently is worse than no report.
- Fixed the D1 export step that FTS5 virtual tables make impossible, falling back
  to a data-only export instead of failing the job.

## Features

- Music player for the Fuwari theme, with admin settings, and the audio pipeline
  behind it (upload, preview, range requests, caching).
- Media library split into image / audio with type filters.
- Multi-select image insertion in the editor, inserted in a single transaction.
- Custom 404 page with interactive mini-games.
- Reading progress bar, previous/next post navigation, code-block copy button.
- `/.well-known/assetlinks.json` for Android TWA fullscreen.

## Small things that only break on Windows

- `tsc` resolved from `node_modules/.bin`, so typecheck runs on Windows.
- Repository `.gitattributes` / `.gitignore` hygiene.

## Easter eggs and experiments

It is a personal blog, so part of it is deliberately playful. Two examples — both
committed under my name, neither pretending to be anything else:

- `/verify` — a fake "human verification" page with reCAPTCHA-style challenges that
  ends in a rickroll. Most of the work was making the widgets believable.
- `fake-ai-api/` — a fake AI-API landing page with a signup flow and a console,
  deployed as an isolated Worker. The `VENDORED.md` in that folder says plainly
  that it is a prank, and the reveal points at the write-up that explains it.

---

<sub>Every number on this page comes from the repository itself —
<code>git log --author=evilqin</code>, and the workflow runs in
<code>.github/workflows/</code>.</sub>
