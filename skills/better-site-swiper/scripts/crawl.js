// Crawl same-origin authenticated pages reachable from TARGET_URL.
//
// Skips API / logout / destructive routes (configurable via CRAWL_DENY) and
// stops after MAX_VISITS. Writes per-route HTML + screenshots under
// <OUT_DIR>/pages/<route>/.
//
//   TARGET_URL=https://app.example.com/dashboard npm run crawl

const { chromium } = require('playwright');
const path = require('path');
const { config, requireTarget, slugFromUrl, originOf, ensureDir, writeJson, writeText } = require('./lib');

(async () => {
  const start = requireTarget();
  const origin = originOf(start);
  const out = path.join(config.outDir, 'pages');
  ensureDir(out);

  const isAllowed = (u) => {
    if (!u.startsWith(origin)) return false;
    const rest = u.slice(origin.length);
    return !config.denyList.some((d) => rest.includes(d));
  };

  const launchOpts = {
    headless: config.headless,
    viewport: config.viewport,
    args: ['--no-sandbox'],
  };
  if (config.executablePath) launchOpts.executablePath = config.executablePath;
  const ctx = await chromium.launchPersistentContext(config.profileDir, launchOpts);
  const page = ctx.pages()[0] || (await ctx.newPage());

  const seen = new Set();
  const queue = [start];

  while (queue.length && seen.size < config.maxVisits) {
    const url = queue.shift();
    if (seen.has(url) || !isAllowed(url)) continue;
    seen.add(url);

    console.log(`visit (${seen.size}/${config.maxVisits}) ${url}`);
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    } catch (e) {
      console.error(`  goto failed: ${e.message}`);
      continue;
    }

    const name = slugFromUrl(page.url());
    const dir = path.join(out, name);
    ensureDir(dir);
    writeText(path.join(dir, 'index.html'), await page.content());
    await page.screenshot({ path: path.join(dir, 'screenshot.png'), fullPage: true });

    const links = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href]')).map((a) => a.href)
    );
    writeJson(path.join(dir, 'links.json'), links);

    for (const l of links) {
      try {
        const abs = new URL(l).href;
        if (isAllowed(abs) && !seen.has(abs) && !queue.includes(abs)) queue.push(abs);
      } catch (_) { /* ignore malformed hrefs */ }
    }
  }

  writeJson(path.join(out, '_seen.json'), [...seen]);
  console.log(`done: ${seen.size} pages`);
  await ctx.close();
})();