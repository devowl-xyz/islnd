// Bedwars houses, upgraded: each team's house has a furnace and a chest, and a team's members respawn at its house.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/bedwars-upgrades.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18210, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const houses = await I(() => window.__isle.bwhouse.houses());
  check('every team has a house', ['fire', 'water', 'earth', 'air'].every((k) => houses[k]), Object.keys(houses));
  const team = await I(() => window.__isle.bwhouse.team());
  const h = houses[team];
  if (h) {
    const ox = Math.round(h.x - 2.5), oz = Math.round(h.z + 1.5), y = Math.round(h.y - 1);
    const c = (dx, dy, dz) => I((p) => window.__isle.fox.den.cell(p[0], p[1], p[2]), [ox + dx, y + dy, oz + dz]);
    check('a furnace stands in the house', (await c(1, 2, 3)) === 8 && (await c(1, 3, 3)) === 11);
    check('a chest is in the house', (await c(3, 2, 1)) === 41);
    await I(() => window.__isle.death.die('a test fall.'));
    await I(() => window.__isle.death.respawn());
    const p = await I(() => [window.__isle.gh.state().x, window.__isle.gh.state().z]);
    check('a team member respawns at the team’s house', Math.abs(p[0] - h.x) < 1.5 && Math.abs(p[1] - h.z) < 1.5, { player: p, house: [h.x, h.z] });
  } else check('this player has a team house', false, team);
  await I(() => window.__isle.cmd('/bedwars stop'));
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
