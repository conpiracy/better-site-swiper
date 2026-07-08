// Shared configuration + helpers for the better-site-swiper scripts.
//
// Every script reads the same environment variables so the package is
// reusable across targets without editing source. CLI flags override env
// overrides where supported; see the README for the full reference.
//
//   TARGET_URL          Page to capture (required, no default).
//   PROFILE_DIR         Persistent Playwright profile dir.  Default: .auth/site-profile
//   OUT_DIR             Capture output directory.           Default: capture
//   LOCAL_DIR           Local replica output directory.      Default: local-site
//   CHROMIUM_EXECUTABLE Browser binary path. Auto-detected when unset.
//   HEADLESS            "0" forces a headed browser.        Default: 1
//   VIEWPORT_W / VIEWPORT_H                               Defaults: 1440 / 1000
//   MAX_VISITS          Crawl visit cap.                    Default: 30
//   PORT                Local static server port.           Default: 4173
//   CRAWL_DENY          Extra path substrings to skip (comma-separated).

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function env(key, fallback) {
  const v = process.env[key];
  return v === undefined || v === '' ? fallback : v;
}

function envInt(key, fallback) {
  const v = parseInt(process.env[key], 10);
  return Number.isFinite(v) ? v : fallback;
}

function detectBrowser() {
  if (process.env.CHROMIUM_EXECUTABLE) return process.env.CHROMIUM_EXECUTABLE;
  const candidates = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'firefox'];
  for (const name of candidates) {
    try {
      const which = execSync(`which ${name} 2>/dev/null`, { encoding: 'utf8' }).trim();
      if (which && fs.existsSync(which)) return which;
    } catch (_) { /* not installed */ }
  }
  return undefined; // fall back to Playwright's bundled browser
}

function originOf(url) {
  return new URL(url).origin;
}

function targetFromArgv() {
  const arg = process.argv[process.argv.length - 1];
  if (arg && !arg.startsWith('-') && /^https?:\/\//.test(arg)) return arg;
  return process.env.TARGET_URL;
}

function slugFromUrl(url) {
  const u = new URL(url);
  const slug = (u.pathname.replace(/^\//, '').replace(/\/$/, '')) || 'index';
  return slug.replace(/[^a-z0-9._/-]+/gi, '_');
}

function defaultDenyList() {
  const base = ['/api/', '/logout', '/signout', '/sign-out', '/auth/logout', '/register', '/signup', '/sign-up'];
  const extra = (process.env.CRAWL_DENY || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return [...new Set([...base, ...extra])];
}

module.exports = {
  config: {
    targetUrl: targetFromArgv(),
    profileDir: env('PROFILE_DIR', '.auth/site-profile'),
    outDir: env('OUT_DIR', 'capture'),
    localDir: env('LOCAL_DIR', 'local-site'),
    executablePath: detectBrowser(),
    headless: env('HEADLESS', '1') !== '0',
    viewport: { width: envInt('VIEWPORT_W', 1440), height: envInt('VIEWPORT_H', 1000) },
    maxVisits: envInt('MAX_VISITS', 30),
    port: envInt('PORT', 4173),
    denyList: defaultDenyList(),
  },
  originOf,
  slugFromUrl,
  ensureDir: (dir) => fs.mkdirSync(path.resolve(dir), { recursive: true }),
  writeJson: (file, data) => fs.writeFileSync(path.resolve(file), JSON.stringify(data, null, 2)),
  writeText: (file, data) => fs.writeFileSync(path.resolve(file), data),
  readText: (file) => fs.readFileSync(path.resolve(file), 'utf8'),
  exists: (file) => fs.existsSync(path.resolve(file)),
  requireTarget: () => {
    const t = targetFromArgv();
    if (!t) {
      console.error('No target URL. Set TARGET_URL or pass it as the last argument.');
      console.error('  TARGET_URL=https://example.com/dashboard node scripts/capture.js');
      process.exit(1);
    }
    return t;
  },
};