// The PvP arena: a floating fighting ground in the sky, a main platform with four satellites joined by plank bridges.
// Run: node h/pvp-arena.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18172, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  await a.evaluate(() => window.__isle.cmd('/gamemode creative'));

  await a.evaluate(() => window.__isle.cmd('/pvp'));
  await wait(2500);
  check('/pvp takes you into the PvP arena', await a.evaluate(() => window.__isle.pvp.on()));

  // only one arena game at a time: Bedwars can't start while you're in the PvP arena
  await a.evaluate(() => window.__isle.cmd('/bedwars start'));
  await wait(300);
  check('Bedwars will not start while you are in the PvP arena', (await a.evaluate(() => window.__isle.bw.state().on)) === false && (await a.evaluate(() => window.__isle.pvp.on())) === true);
  const sats = await a.evaluate(() => window.__isle.pvp.sats());
  const pos = await a.evaluate(() => window.__isle.pvp.at());
  const nearSat = sats.some((s) => Math.hypot(pos[0] - (s.x + 0.5), pos[2] - (s.z + 0.5)) < 7);
  check('you start on one of the satellite platforms', nearSat, pos);
  check('you start at the height of the platforms', Math.abs(pos[1] - 71) < 2, pos);

  const mainTop = await a.evaluate(() => window.__isle.pvp.cell(72, 70, 72));
  check('the main platform is solid under its centre', mainTop !== 0, mainTop);
  const satTop = await a.evaluate((s) => window.__isle.pvp.cell(s.x, 70, s.z), sats[0]);
  check('each satellite is solid', satTop !== 0, satTop);
  const bridge = await a.evaluate(() => window.__isle.pvp.cell(57, 70, 57));
  check('a plank bridge joins the main platform to a satellite', bridge !== 0, bridge);
  const open = await a.evaluate(() => window.__isle.pvp.cell(72, 74, 72));
  check('the air above the arena is open', open === 0, open);

  const s0 = await a.evaluate(() => window.__isle.pvp.stats());
  check('the arena starts with no hits or knock-outs', s0.hits === 0 && s0.deaths === 0, s0);
  // every weapon's hit goes through the same count (sword, bow, knives, spear and grenade all call it)
  const h1 = await a.evaluate(() => window.__isle.pvp.hit());
  const h2 = await a.evaluate(() => window.__isle.pvp.hit());
  check('a landed hit adds to the arena total, whatever the weapon', h1 === 1 && h2 === 2, [h1, h2]);
  await a.evaluate(() => window.__isle.pvp.kill());
  await wait(200);
  const s1 = await a.evaluate(() => window.__isle.pvp.stats());
  check('a knock-out in the arena counts', s1.deaths === 1, s1);

  await a.evaluate(() => window.__isle.cmd('/pvp leave'));
  await wait(300);
  check('/pvp leave takes you out of the arena', !(await a.evaluate(() => window.__isle.pvp.on())));

  await a.evaluate(() => window.__isle.cmd('/pvp'));
  await wait(2500);
  check('you can go back into the arena', await a.evaluate(() => window.__isle.pvp.on()));
  check('going back in starts the scores again', (await a.evaluate(() => window.__isle.pvp.stats())).deaths === 0);
  await a.evaluate(() => window.__isle.pvp.leave());

  await browser.close(); server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
