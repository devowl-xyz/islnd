// The haunted house: it rises at night, with ghost walls and a beacon inside, and goes at dawn. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/ghost-house.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18216, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const frames = (n) => a.evaluate((n) => new Promise((r) => { let k = 0; const step = () => (++k >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);

  await I(() => window.__isle.ghosthouse.night(true));
  await frames(80);
  check('the haunted house rises at night', (await I(() => window.__isle.ghosthouse.on())) === true);
  check('its walls are ghost blocks', (await I(() => window.__isle.ghosthouse.cell(0, 1, 0))) === 198);
  check('its roof is ghost blocks', (await I(() => window.__isle.ghosthouse.cell(3, 5, 0))) === 198);
  check('a beacon burns inside', (await I(() => window.__isle.ghosthouse.cell(3, 1, 3))) === 199);
  check('it has a door, open to the front', (await I(() => window.__isle.ghosthouse.cell(3, 1, 0))) === 0);

  await I(() => window.__isle.ghosthouse.night(false));
  await frames(80);
  check('it goes at dawn', (await I(() => window.__isle.ghosthouse.on())) === false);
  check('the walls are gone at dawn', (await I(() => window.__isle.ghosthouse.cell(0, 1, 0))) === 0);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
