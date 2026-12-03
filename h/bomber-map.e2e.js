// The bomber on the map: you see your own bomber on the map, and stealth hides it. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/bomber-map.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18214, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  check('your bomber shows on the map', (await I(() => window.__isle.skyb.mapHas())) === true);
  await I(() => window.__isle.skyb.stealth());
  check('stealth hides it from the map', (await I(() => window.__isle.skyb.mapHas())) === false);
  await I(() => window.__isle.skyb.stealth());
  check('turning stealth off shows it again', (await I(() => window.__isle.skyb.mapHas())) === true);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
