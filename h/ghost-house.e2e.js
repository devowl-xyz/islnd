// The haunted house: it rises at night, a 9 by 7 house with ghost walls, a pitched roof, a door, windows, a chimney and
// a beacon on an iron floor. Ghost blocks are walk-through and take the look of the blocks next to them. At dawn it goes
// and the ground comes back exactly as it was. Run:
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

  const before = await I(() => { window.__isle.ghosthouse.spot(); return window.__isle.ghosthouse.snap(); });
  await I(() => window.__isle.ghosthouse.night(true));
  await frames(80);
  check('the haunted house rises at night', (await I(() => window.__isle.ghosthouse.on())) === true);
  check('its walls are ghost blocks', (await I(() => window.__isle.ghosthouse.cell(0, 1, 0))) === 198);
  check('its roof is ghost blocks', (await I(() => window.__isle.ghosthouse.cell(3, 5, 0))) === 198);
  check('a beacon burns inside', (await I(() => window.__isle.ghosthouse.cell(4, 1, 3))) === 199);
  check('it has a door, open to the front', (await I(() => window.__isle.ghosthouse.cell(4, 1, 0))) === 0);
  check('its front walls have windows', (await I(() => window.__isle.ghosthouse.cell(2, 2, 0))) !== 0 && (await I(() => window.__isle.ghosthouse.cell(2, 2, 0))) !== 198);
  check('its chimney rises through the roof', (await I(() => window.__isle.ghosthouse.cell(7, 9, 2))) === 198);
  check('the floor inside is iron', (await I(() => window.__isle.ghosthouse.cell(3, 0, 3))) !== 198);

  // ghost blocks are walk-through, and the iron floor is solid
  const [gx, gy, gz] = await I(() => window.__isle.ghosthouse.at());
  check('a ghost wall is not solid', (await I(([x, y, z]) => window.__isle.ghosthouse.solid(x, y + 1, z), [gx, gy, gz])) === false);
  check('a ghost roof is not solid', (await I(([x, y, z]) => window.__isle.ghosthouse.solid(x + 4, y + 8, z + 3), [gx, gy, gz])) === false);
  check('the iron floor is solid', (await I(([x, y, z]) => window.__isle.ghosthouse.solid(x + 3, y, z + 3), [gx, gy, gz])) === true);
  check('a ghost wall wears the ground it stands on', (await I(([x, y, z]) => window.__isle.ghosthouse.host(x, y + 1, z) === window.__isle.ghosthouse.cell(0, -1, 0), [gx, gy, gz])) === true);

  await I(() => window.__isle.ghosthouse.night(false));
  await frames(80);
  check('it goes at dawn', (await I(() => window.__isle.ghosthouse.on())) === false);
  check('the walls are gone at dawn', (await I(() => window.__isle.ghosthouse.cell(0, 1, 0))) === 0);
  const after = await I(() => window.__isle.ghosthouse.snap());
  check('the ground comes back exactly as it was', JSON.stringify(after) === JSON.stringify(before));
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
