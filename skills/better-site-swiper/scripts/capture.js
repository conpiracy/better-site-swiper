// Capture a single authenticated page.
//
// Produces:
//   <OUT_DIR>/<page>/index.html      raw rendered HTML
//   <OUT_DIR>/<page>/screenshot.png full-page screenshot
//   <OUT_DIR>/<page>/links.json      same-page links
//   <OUT_DIR>/<page>/responses.json  network response metadata
//   <OUT_DIR>/<page>/url.txt         final URL after redirects
//
//   TARGET_URL=https://app.example.com/dashboard npm run capture

const { chromium } = require('playwright');
const path = require('path');
const { config, requireTarget, slugFromUrl, ensureDir, writeJson, writeText, originOf } = require('./lib');

(async () => {
  const target = requireTarget();
  const origin = originOf(target);
  const pageDir = path.join(config.outDir, slugFromUrl(target));
  ensureDir(pageDir);

  const launchOpts = {
    headless: config.headless,
    viewport: config.viewport,
    args: ['--no-sandbox'],
  };
  if (config.executablePath) launchOpts.executablePath = config.executablePath;
  const context = await chromium.launchPersistentContext(config.profileDir, launchOpts);
  const page = context.pages()[0] || (await context.newPage());

  const responses = [];
  page.on('response', async (res) => {
    const req = res.request();
    responses.push({
      url: res.url(),
      status: res.status(),
      method: req.method(),
      resourceType: req.resourceType(),
      contentType: res.headers()['content-type'] || '',
    });
  });

  await page.goto(target, { waitUntil: 'networkidle', timeout: 60000 });
  writeText(path.join(pageDir, 'url.txt'), page.url());

  await page.screenshot({ path: path.join(pageDir, 'screenshot.png'), fullPage: true });
  writeText(path.join(pageDir, 'index.html'), await page.content());
  writeJson(path.join(pageDir, 'responses.json'), responses);

  const links = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]')).map((a) => ({
      text: a.innerText.trim(),
      href: a.href,
    })).filter((x) => x.href)
  );
  writeJson(path.join(pageDir, 'links.json'), links);

  // Candidate static asset URLs discovered on the page (for assets.js).
  const assetUrls = await page.evaluate((originStr) => {
    const found = new Set();
    const seen = (el) => {
      const raw = el.src || el.href || el.getAttribute('src') || el.getAttribute('href');
      if (!raw) return;
      try {
        const abs = new URL(raw, document.baseURI).href;
        found.add(abs);
      } catch (_) { /* ignore relative junk */ }
    };
    document.querySelectorAll('img[src], source[src], link[href], script[src], video[src], audio[src]').forEach(seen);
    document.querySelectorAll('picture source[srcset]').forEach((s) => {
      s.srcset.split(',').forEach((part) => {
        const u = part.trim().split(' ')[0];
        if (u) try { found.add(new URL(u, document.baseURI).href); } catch (_) {}
      });
    });
    return [...found].filter((u) => u.startsWith(originStr));
  }, origin);
  writeJson(path.join(pageDir, 'assets.json'), assetUrls);

  console.log(`Captured ${page.url()} (${links.length} links, ${assetUrls.length} asset urls)`);
  await context.close();
})();