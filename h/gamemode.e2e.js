// /gamemode survival and /gamemode me survival switch your own mode, and /gamemode Name survival is refused outside a
// room (in a room the host or an admin can change someone else's mode). Run:
// NODE_PATH=/opt/node-tools/node_modules node h/gamemode.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18199, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const mode = () => I(() => window.__isle.gm.get());
  await I(() => window.__isle.cmd('/gamemode creative'));
  check('/gamemode survival-style commands still switch your own mode', (await mode()) === 'creative');
  await I(() => window.__isle.cmd('/gamemode survival'));
  check('/gamemode survival switches to survival', (await mode()) === 'survival');
  await I(() => window.__isle.cmd('/gamemode me creative'));
  check('/gamemode me creative switches your own mode', (await mode()) === 'creative');
  await I(() => window.__isle.cmd('/gamemode me survival'));
  check('/gamemode me survival switches your own mode', (await mode()) === 'survival');
  await I(() => window.__isle.cmd('/gamemode Someone survival'));
  check('/gamemode Name survival is refused outside a room (your mode is unchanged)', (await mode()) === 'survival');

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
