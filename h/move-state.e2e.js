// How you get about is one explicit state: you're walking, or in exactly one mode (bike, jet ski, parachute, ...).
// Getting into a mode gets you out of the one you were in; a teleport or a knock-out gets you out of all of them.
// Run: node h/move-state.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18173, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const M = (f, arg) => a.evaluate(f, arg);
  await a.evaluate(() => { if (!document.getElementById('overlay').classList.contains('hidden')) document.getElementById('play').click(); });
  await wait(900);
  await M(() => window.__isle.cmd('/gamemode creative'));
  await M(() => window.__isle.move.walk());

  check('you start out walking', (await M(() => window.__isle.move.now())) === 'walk' && (await M(() => window.__isle.move.active())).length === 0);

  check('getting on a bike puts you in the bike mode', (await M(() => window.__isle.move.bike(0))) === 'bike');
  await wait(200);
  const skiFromBike = await M(() => window.__isle.move.ski(0));
  const act1 = await M(() => window.__isle.move.active());
  check('getting on a jet ski from the bike puts you on the jet ski', skiFromBike === 'ski', skiFromBike);
  check('and parks the bike: only one mode is on', act1.length === 1 && act1[0] === 'ski', act1);

  await M(() => window.__isle.cmd('/tp 176 40 176'));
  await wait(300);
  const act2 = await M(() => window.__isle.move.active());
  check('a teleport gets you off the jet ski', act2.length === 0, act2);

  await M(() => window.__isle.move.bike(0));
  await wait(200);
  const chuted = await M(() => window.__isle.move.chute());
  const act3 = await M(() => window.__isle.move.active());
  check('opening a parachute gets you off the bike', chuted === true && act3.length === 1 && act3[0] === 'chute', [chuted, act3]);
  // (checked at once: high up in the air, the bike's own rule soon parks it again)
  const act4 = await M(() => { window.__isle.move.bike(0); return window.__isle.move.active(); });
  check('getting on the bike packs the parachute away', act4.length === 1 && act4[0] === 'bike', act4);

  await M(() => window.__isle.pvp.kill());
  await wait(300);
  const act5 = await M(() => window.__isle.move.active());
  check('a knock-out gets you out of every mode', act5.length === 0, act5);

  await browser.close(); server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
