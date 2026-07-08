# better-site-swiper

A [pi](https://pi.dev) package + skill that clones **authenticated** websites into local visual replicas using Playwright, optimized for NixOS / system-browser workflows.

Use it to mirror a client site behind a login wall for visual audit, CSS/HTML patch mockups, and fix review. It captures rendered HTML, full-page screenshots, internal routes, and static assets, then serves a navigable static replica locally.

> This produces a **rendered visual replica**, not original source code. Use it for audit and mockups, not functional QA.

## What it does

1. Opens a headed browser with a persistent profile so you can log in manually.
2. Reuses that authenticated profile headlessly to capture pages and screenshots.
3. Crawls same-origin internal routes (skips API / logout / destructive paths).
4. Mirrors CSS / JS / fonts / images so the replica actually renders.
5. Rewrites the origin to relative paths and strips app runtime scripts.
6. Serves the static replica locally for review.

## Install

### As a pi package

```bash
pi install github.com/conpiracy/better-site-swiper
# or project-local:
pi install -l github.com/conpiracy/better-site-swiper
```

Pi auto-discovers the skill from the `skills/` directory via the `pi` manifest in `package.json`.

### Standalone (without pi)

```bash
git clone https://github.com/conpiracy/better-site-swiper.git
cd better-site-swiper
npm install
```

## Use in pi

```text
/skill:better-site-swiper clone https://app.example.com/dashboard
```

Or run the scripts directly (see below).

## Configuration

Every script reads the same environment variables — no source edits needed.

| Variable | Default | Purpose |
|---|---|---|
| `TARGET_URL` | — (required) | Page to capture / starting point for crawl |
| `PROFILE_DIR` | `.auth/site-profile` | Persistent Playwright profile dir (holds login) |
| `OUT_DIR` | `capture` | Capture output directory |
| `LOCAL_DIR` | `local-site` | Local replica output directory |
| `CHROMIUM_EXECUTABLE` | auto-detected | Browser binary path |
| `HEADLESS` | `1` | `0` forces a headed browser |
| `VIEWPORT_W` / `VIEWPORT_H` | `1440` / `1000` | Capture viewport |
| `MAX_VISITS` | `30` | Crawl visit cap |
| `CRAWL_DENY` | — | Extra path substrings to skip (comma-separated) |
| `MAX_ASSETS` | `500` | Asset mirror cap |
| `PORT` | `4173` | Local static server port |

`TARGET_URL` can also be passed as the last CLI argument.

## Workflow

```bash
export TARGET_URL="https://app.example.com/dashboard"

# 1. Log in manually (headed browser). Confirm login to the operator.
npm run auth

# 2. Capture the landing page.
npm run capture

# 3. Crawl same-origin authenticated routes.
npm run crawl

# 4. Mirror static assets so fonts/styles/images render.
TARGET_URL="https://app.example.com" npm run assets

# 5. Build the static replica.
npm run build

# 6. Serve it locally and verify.
npm run serve
# open http://localhost:4173/
```

## Script reference

| Script | Purpose |
|---|---|
| `open-auth.js` | Headed manual-auth launcher; persists login to `PROFILE_DIR` |
| `capture.js` | Capture one page: HTML, screenshot, links, network metadata, asset URLs |
| `crawl.js` | Crawl same-origin authenticated pages (skips API / logout / etc.) |
| `assets.js` | Mirror same-origin static assets preserving pathnames |
| `build-local.js` | Rewrite origin → relative, strip runtime scripts, build static tree |
| `serve.js` | Static file server for the replica (SPA-ish fallback) |
| `lib.js` | Shared config + helpers |

## NixOS

Do **not** run `npx playwright install-deps` — it assumes apt. Use system Chromium instead:

```bash
export CHROMIUM_EXECUTABLE="$(which chromium)"
# or let the scripts auto-detect it
```

## Safety / scope

- Stays same-origin unless you explicitly request otherwise.
- Skips `/api/`, logout, signup, and destructive admin routes by default; extend with `CRAWL_DENY=/admin,/billing`.
- Does **not** mirror authenticated file downloads unless you intentionally handle Playwright `download` events.
- Confirm authorization scope with the operator before crawling deep admin areas.

## Limitations

Rendered/static clone, not original source. Client-side state, API mutations, video players, forms, analytics, and protected download flows may differ or be absent. Best used for visual audit and CSS/HTML patch mockups, not functional QA. See the [runbook](skills/better-site-swiper/references/authenticated-site-cloning.md) for the full list and fidelity tips.

## License

MIT — see [LICENSE](LICENSE).