// Pip the bunny, Waddles the penguin and Spike the hedgehog: each builds and has a home in the world, and none of them
// gives its owner the members' lounge, business class or the grappling hook. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/more-pets.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18189, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  for (const id of ['bunny', 'penguin', 'hedgehog']) {
    check(id + ' builds a pet model with legs', await I((id) => window.__isle.petKinds.model(id), id));
    check(id + ' has a home in the world', await I((id) => { const h = window.__isle.petKinds.home(id); return !!h && h.y > 0; }, id));
    await I((id) => window.__isle.setSkin({ pet: id }), id);
    await wait(150);
    const pk = await I(() => window.__isle.petKinds.perks());
    check(id + ' gives its owner no lounge, business class or hook', !pk.lounge && !pk.biz && !pk.hook, pk);
  }
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
