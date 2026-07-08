// Mirror same-origin static assets discovered during capture/crawl.
//
// Walks <OUT_DIR> for assets.json files and per-page HTML, downloads every
// same-origin asset (CSS / JS / fonts / images / media) into <LOCAL_DIR> while
// preserving its pathname. This is what makes the local replica render fonts,
// styles, and images instead of broken links.
//
//   TARGET_URL=https://app.example.com npm run assets
//   MAX_ASSETS=200 node skills/better-site-swiper/scripts/assets.js

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { config, requireTarget, originOf, ensureDir, exists, readText, writeJson } = require('./lib');

const MAX_ASSETS = parseInt(process.env.MAX_ASSETS || '500', 10);

function download(url, dest) {
  return new Promise((resolve) => {
    const proto = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(dest);
    proto.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlink(dest, () => {});
        return resolve(download(new URL(res.headers.location, url).href, dest));
      }
      if (res.statusCode !== 200) {
        file.close();
        fs.unlink(dest, () => {});
        console.warn(`  skip ${res.statusCode} ${url}`);
        return resolve(false);
      }
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(true); });
    }).on('error', () => { file.close(); fs.unlink(dest, () => {}); resolve(false); });
  });
}

function collectAssetUrls() {
  const urls = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (entry.name === 'assets.json') {
        try {
          for (const u of JSON.parse(readText(full))) urls.add(u);
        } catch (_) { /* malformed */ }
      }
    }
  };
  if (exists(config.outDir)) walk(config.outDir);

  // Also scrape url() / src= / href= from captured HTML as a fallback.
  const htmlFiles = [];
  const findHtml = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) findHtml(full);
      else if (entry.name === 'index.html') htmlFiles.push(full);
    }
  };
  if (exists(config.outDir)) findHtml(config.outDir);
  for (const f of htmlFiles) {
    const html = readText(f);
    const re = /(?:src|href)\s*=\s*["']([^"']+)["']/g;
    let m;
    while ((m = re.exec(html))) {
      try { urls.add(new URL(m[1], 'http://placeholder').href); } catch (_) {}
    }
    const cssRe = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
    while ((m = cssRe.exec(html))) {
      try { urls.add(new URL(m[1], 'http://placeholder').href); } catch (_) {}
    }
  }
  return [...urls];
}

(async () => {
  const target = requireTarget();
  const origin = originOf(target);
  const all = collectAssetUrls()
    .map((u) => { try { return new URL(u).href; } catch { return null; } })
    .filter((u) => u && u.startsWith(origin));
  const unique = [...new Set(all)].slice(0, MAX_ASSETS);

  ensureDir(config.localDir);
  let saved = 0;
  for (const url of unique) {
    const p = new URL(url);
    const dest = path.join(config.localDir, p.pathname);
    ensureDir(path.dirname(dest));
    if (exists(dest)) { saved++; continue; }
    if (await download(url, dest)) saved++;
  }
  writeJson(path.join(config.localDir, '_assets-manifest.json'), { origin, count: unique.length, mirrored: saved });
  console.log(`mirrored ${saved}/${unique.length} assets from ${origin}`);
})();