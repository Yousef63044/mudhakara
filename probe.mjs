import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await p.goto('http://localhost:3000/login', { waitUntil: 'networkidle0' });
await p.evaluate(() => Array.from(document.querySelectorAll('button')).find(x => x.textContent?.includes('حساب تجريبي'))?.click());
await p.waitForFunction(() => location.pathname === '/dashboard', { timeout: 30000 });
await new Promise(r => setTimeout(r, 1500));
const info = await p.evaluate(() => {
  const el = document.querySelector('.mobile-logo');
  if (!el) return 'missing';
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const svg = el.querySelector('svg');
  return { display: cs.display, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, svg: svg ? svg.getBoundingClientRect().width : null, html: el.innerHTML.slice(0, 120) };
});
console.log(JSON.stringify(info, null, 2));
await b.close();
