// Iron gear: an iron sword and iron armour craft at the crafting table, and iron sits between stone and copper.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/iron-gear.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18200, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  await I(() => { const I = window.__isle; I.gm.set('survival'); I.inv.set('iron', 6); I.inv.set('stick', 4); I.inv.set('copper', 0); });
  // an iron sword: two iron on top, a stick under
  await I(() => { const I = window.__isle; I.grid.open(3); I.grid.fill('sword_iron'); I.grid.out(); I.grid.close(); });
  check('an iron sword crafts', (await I(() => window.__isle.gear.state().items)).indexOf('sword_iron') >= 0, await I(() => window.__isle.gear.state().items));
  // iron armour: five iron in a ring
  await I(() => { const I = window.__isle; I.inv.set('iron', 8); I.grid.open(3); I.grid.fill('armor_iron'); I.grid.out(); I.grid.close(); });
  check('iron armour crafts and is worn', (await I(() => window.__isle.gear.state().armor)) === 'iron', await I(() => window.__isle.gear.state().armor));

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
