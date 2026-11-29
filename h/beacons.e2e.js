// Beacons: a beacon's level comes from the iron or gold pyramid under it, and in survival it heals you nearby.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/beacons.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18186, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // a clear spot on the grass, 6 blocks in front of the player
  const spot = await I(() => {
    const I = window.__isle; I.player.fly = false; I.gm.set('creative');
    const x = Math.floor(I.player.x), z = Math.floor(I.player.z) - 6, g = I.world.top(x, z);
    return { x: x, z: z, g: g };
  });
  const { x, z, g } = spot;
  const by = g + 2;
  // a beacon with nothing under it is level 0
  await I((s) => { const I = window.__isle; I.beacon.place(s.x, s.g + 2, s.z, 199); }, spot);
  check('a beacon on bare ground is level 0', (await I((s) => window.__isle.beacon.level(s.x, s.g + 2, s.z), spot)) === 0);

  // one layer of iron (3x3) makes level 1, a second (5x5) makes level 2
  await I((s) => { const I = window.__isle; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) I.beacon.place(s.x + dx, s.g + 1, s.z + dz, 20); }, spot);
  check('a 3x3 iron base makes a level 1 beacon', (await I((s) => window.__isle.beacon.level(s.x, s.g + 2, s.z), spot)) === 1);
  await I((s) => { const I = window.__isle; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) I.beacon.place(s.x + dx, s.g, s.z + dz, 20); }, spot);
  check('a 5x5 base under the first layer makes a level 2 beacon', (await I((s) => window.__isle.beacon.level(s.x, s.g + 2, s.z), spot)) === 2);
  check('a level 2 beacon reaches 16 blocks', (await I((L) => window.__isle.beacon.range(L), 2)) === 16);

  // in survival, standing near a lit beacon heals you
  await I(() => { const I = window.__isle; I.gm.set('survival'); I.beacon.setHp(2); });
  await I((s) => { const I = window.__isle; I.player.x = s.x + 0.5; I.player.z = s.z + 3.5; I.player.y = s.g + 1; I.player.vx = I.player.vy = I.player.vz = 0; }, spot);
  await wait(6000);
  check('standing by a lit beacon in survival heals you', (await I(() => window.__isle.beacon.hp())) > 2, await I(() => window.__isle.beacon.hp()));

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
