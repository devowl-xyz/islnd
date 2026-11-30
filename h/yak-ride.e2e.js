// Riding Yasha the yak: the owner walks up to him, presses E and rides him, at a slower pace than Clover. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/yak-ride.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18213, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  await I(() => window.__isle.setSkin({ pet: 'yak' }));
  await frames(60);
  await I(() => window.__isle.rideYak.goto());
  await frames(10);
  check('you can get on Yasha', (await I(() => window.__isle.rideYak.mount())) === true);
  check('you are riding him', (await I(() => window.__isle.rideYak.state())).ride === true);
  check('his walking pace is slower than Clover’s', (await I(() => window.__isle.rideYak.speed())).walk < 8.5);
  await I(() => window.__isle.rideYak.mount());
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
