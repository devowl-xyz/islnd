// The Sky Bomber's guns and bombs: the cannon, the machine gun and the bomb bay, and stealth. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/bomber-guns.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18206, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  // n frames, counted in the page
  const frames = (n) => a.evaluate((n) => new Promise((r) => { let k = 0; const step = () => (++k >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);

  await I(() => { window.__isle.setSkin({ pet: 'hoot' }); window.__isle.skyb.arrive(); });
  await wait(300);
  const am0 = await I(() => window.__isle.skyb.ammo());
  check('the bomber starts with 12 shells, 6 bombs and 90 rounds', am0.shell === 12 && am0.bomb === 6 && am0.mg === 90, am0);

  await I(() => window.__isle.skyb.fire(0));
  check('the left click fires the cannon', (await I(() => window.__isle.skyb.ammo())).shell === 11);
  await I(() => window.__isle.skyb.fire(2));
  check('the right click fires the machine gun', (await I(() => window.__isle.skyb.ammo())).mg === 89);
  await I(() => window.__isle.skyb.bomb());
  const am1 = await I(() => window.__isle.skyb.ammo());
  check('N drops a bomb from the bomb bay', am1.bomb === 5, am1);
  check('the shots are in the air', (await I(() => window.__isle.skyb.shots())) >= 2);

  // the bomb falls and goes off: the shots in the air run out
  for (let k = 0; k < 40 && (await I(() => window.__isle.skyb.shots())) > 0; k++) await frames(10);
  check('the bomb falls and goes off, and the shots run out', (await I(() => window.__isle.skyb.shots())) === 0);

  // stealth: on and off
  await I(() => window.__isle.skyb.stealth());
  check('V turns stealth on', (await I(() => window.__isle.skyb.stealthOn())) === true);
  await I(() => window.__isle.skyb.stealth());
  check('V turns stealth off again', (await I(() => window.__isle.skyb.stealthOn())) === false);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
