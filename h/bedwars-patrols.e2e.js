// Night patrols: in a Bedwars round at night, up to three hostile Emberwisps circle the arena, and they go when the round
// ends. Run: NODE_PATH=/opt/node-tools/node_modules node h/bedwars-patrols.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18211, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  await I(() => window.__isle.cmd('/bedwars start'));
  await a.waitForFunction(() => window.__isle.bw.state().on === true, null, { timeout: 120000, polling: 300 }).catch(() => {});
  for (let k = 0; k < 5; k++) await I(() => window.__isle.bwhouse.patrol());
  const n = await I(() => window.__isle.wisp.bwCount());
  check('a round has at most three patrol wisps', n === 3, n);
  await I(() => window.__isle.cmd('/bedwars stop'));
  check('the patrols go when the round ends', (await I(() => window.__isle.wisp.bwCount())) === 0);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
