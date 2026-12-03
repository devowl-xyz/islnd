// The bomber fleet: a wingman flies in formation with the lead bomber, 20 blocks behind it and 7 to the right. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/bomber-fleet.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18212, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
  await page.goto(URL);
  await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  const a = page;
  await a.evaluate(() => { if (!document.getElementById('overlay').classList.contains('hidden')) document.getElementById('play').click(); });
  await wait(900);
  const I = (fn, arg) => a.evaluate(fn, arg);
  // the bomber starts parked in the army base's hangar; take it out on its ring for these checks
  await I(() => window.__isle.skyb.deployNow());
  const frames = (n) => a.evaluate((n) => new Promise((r) => { let k = 0; const step = () => (++k >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);

  await I(() => window.__isle.setSkin({ pet: 'hoot' }));
  await frames(20);
  const gap = await I(() => { const L = window.__isle.skyb.pose(), W = window.__isle.skyb.wing(); return W ? Math.hypot(W.x - L.x, W.z - L.z) : null; });
  check('a wingman flies with the bomber', gap !== null, gap);
  check('it holds formation about 21 blocks behind and to the side', gap !== null && Math.abs(gap - Math.hypot(20, 7)) < 1, gap);
  await frames(120);
  const gap2 = await I(() => { const L = window.__isle.skyb.pose(), W = window.__isle.skyb.wing(); return Math.hypot(W.x - L.x, W.z - L.z); });
  check('it stays in formation as the bomber flies on', Math.abs(gap2 - Math.hypot(20, 7)) < 1, gap2);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
