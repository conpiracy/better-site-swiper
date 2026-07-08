# Authenticated Site Cloning Runbook

Purpose: create a local visual replica of an authenticated site for client audit and fix mockups. This is a rendered-static clone, not original source code. It captures rendered HTML, CSS, fonts, static assets, screenshots, and internal routes for visual review.

Throughout, replace `https://app.example.com/dashboard` with the operator's target URL.

## Prerequisites

- Node.js 18+
- Playwright (`npm install` in the package, which pulls `playwright`)
- A browser executable. On NixOS, use system Chromium instead of Playwright's bundled binary.

```bash
npx playwright --version
which chromium chromium-browser google-chrome firefox || true
```

## Environment

Set `TARGET_URL` and (optionally) override paths:

```bash
export TARGET_URL="https://app.example.com/dashboard"
export PROFILE_DIR=".auth/acme-profile"     # default: .auth/site-profile
export OUT_DIR="capture"                     # default: capture
export LOCAL_DIR="local-site"               # default: local-site
export CHROMIUM_EXECUTABLE="$(which chromium)"   # optional; auto-detected otherwise
export HEADLESS=1                            # 0 for headed
export MAX_VISITS=30
```

## 1. Manual authentication

```bash
node scripts/open-auth.js
```

Launches a headed browser using the persistent `PROFILE_DIR`. Authenticate in the browser window, then tell the operator you are done. Keep using the same `PROFILE_DIR` for every subsequent headless step.

Do **not** rely on arbitrary timeouts; ask the operator to confirm login completion.

## 2. Capture one page

```bash
node scripts/capture.js
```

Produces under `<OUT_DIR>/<page>/`:

- `index.html` — rendered HTML
- `screenshot.png` — full-page screenshot
- `links.json` — same-page links
- `responses.json` — network response metadata
- `url.txt` — final URL after redirects
- `assets.json` — candidate same-origin asset URLs

## 3. Crawl routes

```bash
node scripts/crawl.js
```

Crawls same-origin internal routes reachable from `TARGET_URL`, skipping `/api/`, logout, signup, and any extra substrings in `CRAWL_DENY`. Stops after `MAX_VISITS`. Writes per-route `index.html` + `screenshot.png` + `links.json` under `<OUT_DIR>/pages/<route>/`.

## 4. Mirror static assets

```bash
node scripts/assets.js
```

Walks captured HTML and `assets.json` files, downloads same-origin CSS/JS/fonts/images/media into `<LOCAL_DIR>` preserving pathnames. Set `MAX_ASSETS` to cap downloads.

## 5. Build local replica

```bash
node scripts/build-local.js
```

For each crawled page: rewrites the target origin to relative paths, restores protected file download links to absolute (they need auth), strips app runtime scripts for stable visual review, and writes a navigable static tree under `<LOCAL_DIR>`.

## 6. Serve and verify

```bash
node scripts/serve.js
# open http://localhost:4173/
```

Optional: take a verification screenshot with Playwright and compare against the original capture.

```bash
PORT=5173 node scripts/serve.js
```

## NixOS notes

Do not rely on:

```bash
npx playwright install-deps
```

That assumes apt/sudo. Use system/Nix Chromium via `CHROMIUM_EXECUTABLE`, or let the scripts auto-detect `chromium` on `PATH`.

## Safety / scope

- Stay same-origin unless explicitly requested.
- Skip `/api/`, logout, signup, and destructive admin routes.
- Do not mirror authenticated file downloads unless you intentionally handle Playwright `download` events.
- Confirm authorization scope with the operator before crawling deep admin areas.

## Known limitations

- Rendered/static clone, not original source. Dynamic React/Next behavior may not work because runtime scripts are stripped.
- Client-side state, API mutations, video players, forms, progress tracking, analytics, and protected download flows may differ or be absent.
- Authenticated file download URLs may be detected but not mirrored.
- Route discovery depends on visible `<a href>` links; hidden routes and API-driven modals may be missed.
- Assets loaded dynamically after interaction may be absent.
- Best used for visual audit and CSS/HTML patch mockups, not functional QA.

## How to improve fidelity

- Capture HAR files and replay/network-stub them.
- Keep Next runtime scripts and rewrite chunk paths instead of stripping scripts.
- Interactively click through menus, accordions, videos, forms, and modals during crawling.
- Handle Playwright `download` events and save protected file assets.
- Compare original and local screenshots pixel-by-pixel.
- Add live reload for faster visual iteration.