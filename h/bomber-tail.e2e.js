// The Sky Bomber's pilot: hold Shift to speed it up, and /tail Name makes it loop round that player. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/bomber-tail.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18205, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  await I(() => { window.__isle.setSkin({ pet: 'hoot' }); window.__isle.skyb.arrive(); });
  await wait(400);

  // speed up: hold Shift, the bomber speeds up; let go and it slows again. The frames are counted in the page, so
  // the result doesn't depend on how fast the headless browser runs.
  const frames = (n) => a.evaluate((n) => new Promise((r) => { let k = 0; const step = () => (++k >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
  const s0 = await I(() => window.__isle.skyb.speed());
  await I(() => window.__isle.skyb.keyset('ShiftLeft', true)); await frames(60);
  const s1 = await I(() => window.__isle.skyb.speed());
  check('holding Shift speeds the bomber up', s1 > s0 + 1, { before: s0, held: s1 });
  await I(() => window.__isle.skyb.keyset('ShiftLeft', false)); await frames(60);
  const s2 = await I(() => window.__isle.skyb.speed());
  check('letting go of Shift slows it back down', s2 < s1 - 1, { held: s1, released: s2 });

  // tailing: a point to tail, the bomber turns in towards it and loops round it
  const p0 = await I(() => window.__isle.skyb.pose());
  const tx = p0.x + 60, tz = p0.z;
  await I(([x, z]) => window.__isle.skyb.fakeTail(x, z), [tx, tz]);
  const d0 = await I((q) => Math.hypot(window.__isle.skyb.pose().x - q[0], window.__isle.skyb.pose().z - q[1]), [tx, tz]);
  await frames(240);
  const d1 = await I((q) => Math.hypot(window.__isle.skyb.pose().x - q[0], window.__isle.skyb.pose().z - q[1]), [tx, tz]);
  check('tailing a player brings the bomber in towards them', d1 < d0 - 2, { before: d0, after: d1 });

  // /tail off goes back to circling
  await I(() => window.__isle.cmd('/tail off'));
  check('/tail off goes back to circling', (await I(() => window.__isle.skyb.tailing())) === null);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
