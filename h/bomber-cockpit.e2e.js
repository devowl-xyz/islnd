// Flying the Sky Bomber yourself: walk forward through the cabin to the cockpit, press E to take the controls, then
// throttle, turn and climb, and get up again with E. Run: NODE_PATH=/opt/node-tools/node_modules node h/bomber-cockpit.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18208, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  // n frames, counted in the page, so the result doesn't depend on how fast the headless browser runs
  const frames = (n) => a.evaluate((n) => new Promise((r) => { let k = 0; const step = () => (++k >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
  const holdKey = (code, on) => I(([c, o]) => window.__isle.skyb.keyset(c, o), [code, on]);

  await I(() => { window.__isle.setSkin({ pet: 'hoot' }); window.__isle.skyb.arrive(); });
  await wait(300);
  check('you start out on the deck', (await I(() => window.__isle.skyb.pilot())) === false);

  // walk forward, through the cabin, to the cockpit
  await holdKey('KeyW', true); await frames(160); await holdKey('KeyW', false);
  const lx = await I(() => window.__isle.skyb.cabin());
  check('you can walk forward through the cabin to the cockpit', lx !== null && lx > 5.6, lx);

  // take the controls
  await a.keyboard.press('KeyE');
  check('E in the cockpit takes the controls', (await I(() => window.__isle.skyb.pilot())) === true);

  // throttle up
  const s0 = await I(() => window.__isle.skyb.speed());
  await holdKey('KeyW', true); await frames(120); await holdKey('KeyW', false);
  const s1 = await I(() => window.__isle.skyb.speed());
  check('W opens the throttle and the bomber speeds up', s1 > s0 + 2, { before: s0, after: s1 });

  // turn
  const h0 = await I(() => window.__isle.skyb.pose().h);
  await holdKey('KeyD', true); await frames(60); await holdKey('KeyD', false);
  const h1 = await I(() => window.__isle.skyb.pose().h);
  check('D turns the bomber', Math.abs(h1 - h0) > 0.3, { before: h0, after: h1 });

  // climb
  const y0 = await I(() => window.__isle.skyb.pose().y);
  await holdKey('Space', true); await frames(60); await holdKey('Space', false);
  const y1 = await I(() => window.__isle.skyb.pose().y);
  check('Space climbs', y1 > y0 + 1, { before: y0, after: y1 });

  const hud = await I(() => window.__isle.skyb.hud());
  check('the cockpit shows speed, altitude and heading', /blocks\/s · altitude \d+ · heading (N|NE|E|SE|S|SW|W|NW)/.test(hud), hud);
  // get up from the seat
  await a.keyboard.press('KeyE');
  check('E gets you up from the controls', (await I(() => window.__isle.skyb.pilot())) === false);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
