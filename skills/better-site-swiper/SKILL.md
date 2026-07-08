---
name: better-site-swiper
description: Clone authenticated websites into local visual replicas for audit and fix mockups using Playwright. Use when the user asks to mirror, scrape, clone, visually audit, or locally recreate a client site, especially behind a login wall or on NixOS with manual authentication.
license: MIT
compatibility: Requires Node.js 18+, Playwright, and a browser executable. On NixOS prefer system Chromium via executablePath instead of Playwright install-deps. Set CHROMIUM_EXECUTABLE or rely on auto-detection.
---

# Better Site Swiper

Authenticated visual site cloning workflow for client audits.

## Core rule

This creates a rendered visual replica, not original source code. Make that clear when fidelity matters. Use it for visual audit and CSS/HTML patch mockups, not functional QA.

## Configuration

Every script reads the same environment variables (no source edits required):

| Variable | Default | Purpose |
|---|---|---|
| `TARGET_URL` | — (required) | Page to capture |
| `PROFILE_DIR` | `.auth/site-profile` | Persistent Playwright profile dir |
| `OUT_DIR` | `capture` | Capture output directory |
| `LOCAL_DIR` | `local-site` | Local replica output directory |
| `CHROMIUM_EXECUTABLE` | auto-detected | Browser binary path |
| `HEADLESS` | `1` | `0` forces a headed browser |
| `VIEWPORT_W` / `VIEWPORT_H` | `1440` / `1000` | Capture viewport |
| `MAX_VISITS` | `30` | Crawl visit cap |
| `CRAWL_DENY` | — | Extra path substrings to skip (comma-separated) |
| `MAX_ASSETS` | `500` | Asset mirror cap |
| `PORT` | `4173` | Local static server port |

You can also pass `TARGET_URL` as the last CLI argument.

## Setup

Run once before first use, from the skill's `scripts/` directory or the package root:

```bash
cd /path/to/skills/better-site-swiper && npm install
# or from package root:
npm install
```

Playwright is a dependency. On NixOS do **not** run `npx playwright install-deps` (it assumes apt). Instead let the scripts auto-detect `chromium`, or set `CHROMIUM_EXECUTABLE=/run/current-system/sw/bin/chromium`.

## Standard workflow

1. Confirm target URL and authorization scope with the user.
2. Detect browser environment:
   ```bash
   npx playwright --version
   which chromium chromium-browser google-chrome firefox || true
   ```
3. On NixOS, do **not** use `npx playwright install-deps`. Use a Nix/system Chromium path (set `CHROMIUM_EXECUTABLE` or rely on auto-detection).
4. Authenticate manually (persisted to `PROFILE_DIR`):
   ```bash
   TARGET_URL=https://app.example.com/dashboard node scripts/open-auth.js
   ```
   Wait for the operator to confirm login before proceeding. Do not rely on timeouts.
5. Capture one page:
   ```bash
   TARGET_URL=https://app.example.com/dashboard node scripts/capture.js
   ```
   Produces HTML, full-page screenshot, links, network metadata, and candidate asset URLs.
6. Crawl authenticated same-origin routes (skips `/api/`, logout, etc.):
   ```bash
   TARGET_URL=https://app.example.com/dashboard node scripts/crawl.js
   ```
7. Mirror static assets (CSS/JS/fonts/images) so the replica renders:
   ```bash
   TARGET_URL=https://app.example.com node scripts/assets.js
   ```
8. Build the static replica:
   ```bash
   TARGET_URL=https://app.example.com/dashboard node scripts/build-local.js
   ```
9. Serve and verify with a screenshot:
   ```bash
   node scripts/serve.js
   # open http://localhost:4173/
   ```
10. Document discrepancies and limitations for the user.

## Convenience npm scripts

From the package root:

```bash
TARGET_URL=https://app.example.com/dashboard npm run auth
TARGET_URL=https://app.example.com/dashboard npm run capture
TARGET_URL=https://app.example.com/dashboard npm run crawl
TARGET_URL=https://app.example.com       npm run assets
TARGET_URL=https://app.example.com/dashboard npm run build
npm run serve
```

## Helper scripts

- `open-auth.js` — headed manual-auth launcher
- `capture.js` — capture one page + discover links/assets
- `crawl.js` — crawl same-origin authenticated pages
- `assets.js` — mirror same-origin static assets
- `build-local.js` — rewrite origins, strip runtime scripts, build static tree
- `serve.js` — static file server for the replica
- `lib.js` — shared config + helpers

## NixOS Playwright launch pattern

```js
const { chromium } = require('playwright');
await chromium.launchPersistentContext('.auth/site-profile', {
  headless: false,
  executablePath: process.env.CHROMIUM_EXECUTABLE, // or auto-detected
  viewport: { width: 1440, height: 1000 },
  args: ['--no-sandbox']
});
```

## Safety filters

Default crawler skips:

- `/api/`
- logout/signout routes
- signup/register routes
- external origins except explicitly requested assets
- download URLs unless handling Playwright download events intentionally

Extend with `CRAWL_DENY=/admin,/billing`.

## Reference

Read the full runbook before implementing a clone:

- [Authenticated Site Cloning Runbook](references/authenticated-site-cloning.md)