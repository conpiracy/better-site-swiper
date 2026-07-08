// Build a local static visual replica from captured pages.
//
// Reads <OUT_DIR>/pages/**/index.html, rewrites the target origin to relative
// paths, strips app runtime scripts for stable visual review, and writes a
// navigable static tree under <LOCAL_DIR>. Mirrored assets (from assets.js)
// stay in place because they share the LOCAL_DIR root.
//
//   TARGET_URL=https://app.example.com/dashboard npm run build

const fs = require('fs');
const path = require('path');
const { config, requireTarget, originOf, ensureDir, exists, readText, writeText } = require('./lib');

function routeFromDir(name) { return name === 'index' ? '' : name.replaceAll('_', '/'); }

(function build() {
  const origin = originOf(requireTarget());
  const src = path.join(config.outDir, 'pages');
  const dest = config.localDir;
  ensureDir(dest);
  if (!exists(src)) {
    console.error(`No captured pages found at ${src}. Run crawl first.`);
    process.exit(1);
  }

  let count = 0;
  for (const name of fs.readdirSync(src)) {
    const dir = path.join(src, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const htmlPath = path.join(dir, 'index.html');
    if (!exists(htmlPath)) continue;

    let html = readText(htmlPath);
    // Absolute origin -> relative root.
    html = html.split(origin).join('');
    // Escape html-relative origin-only base if present.
    // Restore protected file download links to absolute (they need auth).
    html = html.replace(/href="\/files\/([^"]+)"/g, `href="${origin}/files/$1"`);
    // Strip app runtime scripts so the SPA doesn't try to hydrate a dead tree.
    html = html.replace(/<script[^>]+src="\/_next\/[^"]+"[^>]*><\/script>/g, '');
    html = html.replace(/<link rel="preload"[^>]+as="script"[^>]*>/g, '');

    const route = routeFromDir(name);
    const outdir = path.join(dest, route);
    ensureDir(outdir);
    writeText(path.join(outdir, 'index.html'), html);
    count++;
  }

  console.log(`built ${count} pages into ${dest}`);
  console.log(`serve with:  npm run serve   (PORT=${config.port})`);
})();