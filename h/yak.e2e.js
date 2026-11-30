// Yasha the yak: builds as a pet, has a home on the high meadow, and gives its owner none of the owner perks. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/yak.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18209, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  check('Yasha builds as a pet model with legs', await I(() => window.__isle.petKinds.model('yak')));
  check('Yasha has a home in the world', await I(() => { const h = window.__isle.petKinds.home('yak'); return !!h && h.y > 0; }));
  await I(() => window.__isle.setSkin({ pet: 'yak' }));
  await wait(150);
  const pk = await I(() => window.__isle.petKinds.perks());
  check('Yasha gives its owner no lounge, business class or hook', !pk.lounge && !pk.biz && !pk.hook, pk);
  await I(() => window.__isle.petKinds.preview('yak', 2.4, -4.5));
  await wait(3000);
  await a.screenshot({ path: '/tmp/claude-0/-home-user-islnd/93fc189f-4441-54cb-97ff-bda79c882d43/scratchpad/yak.png' });
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
