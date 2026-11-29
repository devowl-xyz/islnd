// A Bedwars house: a 5 by 5 house with log corners, glass windows, a door, a stepped roof, and a bed, table and lamp
// inside. Run: NODE_PATH=/opt/node-tools/node_modules node h/bedwars-houses.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18207, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // a flat piece of ground to build the house on
  const s = await I(() => {
    const I = window.__isle; I.gm.set('creative');
    const x = 60, z = 60, g = I.world.top(x, z);
    for (let zz = z - 1; zz <= z + 6; zz++) for (let xx = x - 1; xx <= x + 6; xx++) {
      for (let y = g + 1; y < g + 12; y++) I.shape.place(xx, y, zz, 0);
      I.shape.place(xx, g, zz, 3);
    }
    return { x: x, z: z, g: g };
  }, null);
  await I((s) => window.__isle.bwhouse.build(s.x, s.g, s.z), s);
  const c = (dx, y, dz) => I((p) => window.__isle.fox.den.cell(p[0], p[1], p[2]), [s.x + dx, y, s.z + dz]);
  check('the corners are logs', (await c(0, s.g + 2, 0)) === 5 && (await c(4, s.g + 4, 4)) === 5);
  check('the walls are planks, with glass windows in the middle row', (await c(0, s.g + 2, 2)) === 7 && (await c(0, s.g + 3, 2)) === 9);
  check('the door is two high, open to the front', (await c(2, s.g + 2, 0)) === 0 && (await c(2, s.g + 3, 0)) === 0);
  check('the floor is planks, inside', (await c(2, s.g + 1, 2)) === 7);
  check('the roof is planks, with a ridge in the middle', (await c(2, s.g + 5, 2)) === 7 && (await c(2, s.g + 7, 2)) === 7);
  check('a bed is inside', (await c(1, s.g + 2, 1)) === 10 && (await c(2, s.g + 2, 1)) === 33);
  check('a table with a lamp is inside', (await c(3, s.g + 2, 3)) === 7 && (await c(3, s.g + 3, 3)) === 11);
  check('a lamp hangs in the ceiling', (await c(2, s.g + 4, 2)) === 11);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
