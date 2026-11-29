// Getting out of water: swim up with Space and you should surface and be out of the water within a few seconds, and
// the jump leaps you clear. Run: NODE_PATH=/opt/node-tools/node_modules node h/swim-exit.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18202, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // find open sea, deep enough to swim in, and put the player in it, a few blocks under the surface
  const spot = await I(() => {
    const I = window.__isle; I.player.fly = false; I.gm.set('survival');
    const SEA = I.world.info().SEA;
    for (let z = 110; z < 200; z += 2) for (let x = 60; x < 160; x += 2) {
      if (I.world.top(x, z) <= SEA - 4 && I.world.top(x + 2, z) <= SEA - 4) return { x: x + 0.5, z: z + 0.5, sea: SEA };
    }
    return null;
  });
  check('there is open sea to swim in', !!spot, spot);
  await I((s) => { const I = window.__isle; I.player.x = s.x; I.player.z = s.z; I.player.y = s.sea - 3; I.player.vx = I.player.vy = I.player.vz = 0; }, spot);
  await wait(800);
  // hold Space: swim up and out
  await a.keyboard.down('Space');
  let out = false, t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    await wait(100);
    const y = await I(() => window.__isle.player.y);
    if (y >= spot.sea - 0.2) { out = true; break; }
  }
  await a.keyboard.up('Space');
  check('holding Space gets you out of the sea (up to the water line) within 15 seconds', out);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
