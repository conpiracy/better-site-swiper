// Manual authentication launcher.
//
// Opens a headed browser pointed at TARGET_URL using a persistent Playwright
// profile so credentials / cookies survive into the headless capture scripts.
//
//   TARGET_URL=https://app.example.com/dashboard npm run auth
//   TARGET_URL=https://app.example.com/dashboard PROFILE_DIR=.auth/acme node skills/better-site-swiper/scripts/open-auth.js

const { chromium } = require('playwright');
const { config, requireTarget } = require('./lib');

(async () => {
  const target = requireTarget();
  const launchOpts = {
    headless: false,
    viewport: config.viewport,
    args: ['--no-sandbox'],
  };
  if (config.executablePath) {
    launchOpts.executablePath = config.executablePath;
    console.log(`Using browser: ${config.executablePath}`);
  }
  const context = await chromium.launchPersistentContext(config.profileDir, launchOpts);
  const page = context.pages()[0] || (await context.newPage());
  await page.goto(target, { waitUntil: 'domcontentloaded' });
  console.log(`\nBrowser open at ${target}`);
  console.log(`Persistent profile: ${config.profileDir}`);
  console.log('Authenticate manually in the browser window. When you are done,');
  console.log('close the browser (Ctrl+C here is fine) and run the capture/crawl scripts.');
  // Keep alive until the user closes the browser or aborts.
  context.on('close', () => process.exit(0));
  await new Promise(() => {});
})();