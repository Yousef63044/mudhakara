// Regenerates docs/screenshots with headless Chrome.
//   npm run build && npm start      (terminal 1)
//   node scripts/screenshots.mjs    (terminal 2)
// Requires a local Chrome/Chromium (set CHROME_PATH to override).
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const OUT = path.join(process.cwd(), 'docs', 'screenshots');
const PUBLIC = path.join(process.cwd(), 'public', 'screenshots');

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(PUBLIC, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
  env: { ...process.env, TZ: 'Africa/Cairo' },
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 940, deviceScaleFactor: 2 });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function shot(name, { url, full = false, viewport, before } = {}) {
  if (viewport) await page.setViewport({ deviceScaleFactor: 2, ...viewport });
  await page.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  if (before) await before();
  await wait(700);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: full });
  console.log('shot', name, fs.statSync(file).size);
  return file;
}

// Sign in through the real UI: the demo button on the login page.
await page.goto(BASE + '/login', { waitUntil: 'networkidle0' });
await shot('login', { url: '/login' });

await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll('button'));
  const demo = buttons.find((button) => button.textContent?.includes('حساب تجريبي'));
  demo?.click();
});
await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 60000 });
await wait(1200);

await shot('dashboard', { url: '/dashboard' });
fs.copyFileSync(path.join(OUT, 'dashboard.png'), path.join(PUBLIC, 'dashboard.png'));

// Close-up used on the landing page: the countdown card at native scale.
await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle0' });
await wait(900);
await page.screenshot({
  path: path.join(OUT, 'hero-detail.png'),
  clip: { x: 455, y: 58, width: 700, height: 430 },
});
fs.copyFileSync(path.join(OUT, 'hero-detail.png'), path.join(PUBLIC, 'hero-detail.png'));
console.log('shot hero-detail');

await shot('dashboard-full', { url: '/dashboard', full: true });
await shot('courses', { url: '/courses' });
await shot('exams', { url: '/exams' });
await shot('assignments', { url: '/assignments' });
await shot('sessions', { url: '/sessions' });

// Dark mode.
await shot('dashboard-dark', {
  url: '/dashboard',
  before: async () => {
    await page.evaluate(() => {
      localStorage.setItem('mudhakara-theme', 'dark');
      document.documentElement.dataset.theme = 'dark';
    });
    await wait(300);
  },
});
await page.evaluate(() => localStorage.setItem('mudhakara-theme', 'light'));

await shot('landing', { url: '/' });
await shot('landing-full', { url: '/', full: true });

// Mobile.
await shot('mobile-dashboard', { url: '/dashboard', viewport: { width: 390, height: 844, isMobile: true } });
await shot('mobile-assignments', { url: '/assignments', viewport: { width: 390, height: 844, isMobile: true } });

await browser.close();
console.log('done ->', OUT);
