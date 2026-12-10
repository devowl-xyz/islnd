// Fishing off the Sky Bomber's deck: H casts a line over the sea, and H again reels it in with a fish if there was a
// bite. Run: NODE_PATH=/opt/node-tools/node_modules node h/bomber-fishing.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18217, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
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
  await wait(300);
  const before = await I(() => window.__isle.fishing.fish());
  // over land there's nothing to catch
  const land = await I(() => window.__isle.fishing.land());
  await I((p) => window.__isle.fishing.moveTo(p.a), land);
  await a.keyboard.press('KeyH');
  check('casting over land is refused', (await I(() => window.__isle.fishing.cast())) === false);
  // over the sea: cast, and reel in once there's a bite
  const sea = await I(() => window.__isle.fishing.sea());
  await I((p) => window.__isle.fishing.moveTo(p.a), sea);
  await a.keyboard.press('KeyH');
  check('casting over the sea puts a line in', (await I(() => window.__isle.fishing.cast())) === true);
  await I(() => window.__isle.fishing.bite());
  await a.keyboard.press('KeyH');
  check('reeling in on a bite catches a fish', (await I(() => window.__isle.fishing.fish())) === (before || 0) + 1);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
