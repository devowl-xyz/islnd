// Ghost blocks: killing a wisp in survival leaves ectoplasm, and two ectoplasm craft four ghost blocks.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/ghost-blocks.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18185, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  check('the ghost block is named', (await I(() => window.__isle.ghost.name())) === 'Ghost block');

  // a wisp killed in survival leaves ectoplasm
  await I(() => { const I = window.__isle; I.wisp.clear(); I.gm.set('survival'); I.inv.set('ectoplasm', 0); I.player.fly = false; });
  const gid = await I(() => { const I = window.__isle; return I.wisp.spawn('gale', I.player.x + 2, I.player.y + 2, I.player.z); });
  await I((id) => window.__isle.wisp.hit(id), gid);
  check('a wisp killed in survival leaves ectoplasm', (await I(() => window.__isle.inv.get('ectoplasm'))) === 1);

  // the same kill in creative leaves nothing
  await I(() => { const I = window.__isle; I.gm.set('creative'); I.inv.set('ectoplasm', 0); });
  const cid = await I(() => { const I = window.__isle; return I.wisp.spawn('ember', I.player.x + 2, I.player.y + 2, I.player.z); });
  await I((id) => window.__isle.wisp.hit(id), cid);
  check('a wisp killed in creative leaves no ectoplasm', (await I(() => window.__isle.inv.get('ectoplasm'))) === 0);

  // two ectoplasm craft four ghost blocks
  await I(() => { const I = window.__isle; I.gm.set('survival'); I.inv.set('ectoplasm', 2); I.inv.set(String(I.ghost.id()), 0); });
  await I(() => { const I = window.__isle; I.grid.open(2); I.grid.fill('ghost'); I.grid.out(); I.grid.close(); });
  check('two ectoplasm craft four ghost blocks', (await I(() => window.__isle.inv.get(String(window.__isle.ghost.id())))) === 4);
  check('the ectoplasm is used up', (await I(() => window.__isle.inv.get('ectoplasm'))) === 0);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
