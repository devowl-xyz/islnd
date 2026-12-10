// The army base: a hidden hangar on a rock far out to sea (420, 420), with camouflage netting, sandbags and watchtowers, for
// owl owners, Slinky's owner and Shelly's owner. The Sky Bomber is
// stored there until it's deployed from the console: its north door slides up, it rolls out and circles the island. Coming
// home, it parks in the hangar again. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/army-base.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18231, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // it starts parked in the hangar, and the base is there
  check('the army base is built', await I(() => window.__isle.army.built()));
  check('the bomber starts parked in the hangar', (await I(() => window.__isle.skyb.mode())) === 'parked');
  const p0 = await I(() => window.__isle.skyb.pose());
  check('the parked bomber starts in the hangar, not at the old base', Math.abs(p0.x - 420) < 1 && Math.abs(p0.z - 420) < 1, [p0.x, p0.z]);
  check('the hangar inside is the owners’ to build in', (await I(() => window.__isle.army.cell(420, 20, 420))) === 'army');
  check('the hangar roof is camouflage netting', (await I(() => { const L = window.__isle.army; let n = 0; for (let x = 406; x <= 434; x += 2) for (let z = 406; z <= 434; z += 2) if (L.block(x, 26, z) === L.leaves()) n++; return n >= 20; })) === true);
  check('a watchtower stands at the corner', (await I(() => window.__isle.army.block(397, 27, 401))) === (await I(() => window.__isle.army.stone())));
  check('the rock around the hangar is fixed', (await I(() => window.__isle.army.cell(392, 20, 420))) === 'base');
  check('the north door’s wall is fixed', (await I(() => window.__isle.army.cell(420, 20, 400))) === 'base');

  // who may use it: owl owners, Slinky's owner and Shelly's owner
  const may = (pet) => I((p) => window.__isle.army.mayEdit('army', p), pet);
  check('a hoot owner may build in the hangar', await may('hoot'));
  check('a snowy owner may build in the hangar', await may('snowy'));
  check('Slinky’s owner may build in the hangar', await may('slinky'));
  check('Shelly’s owner may build in the hangar', await may('turtle'));
  check('a rat owner may not build in the hangar', !(await may('rat')));
  check('a biscuit owner may not build in the hangar', !(await may('biscuit')));

  // a rat owner can't deploy the bomber, and is set down outside the base
  await I(() => window.__isle.setSkin({ pet: 'rat' }));
  await I(() => window.__isle.skyb.deploy());
  check('a rat owner cannot deploy the bomber', (await I(() => window.__isle.skyb.mode())) === 'parked');
  await I(() => window.__isle.cmd('/tp 420 20 420'));
  await a.waitForFunction(() => { const p = window.__isle.army.playerPos(); return Math.hypot(p[0] - 420, p[2] - 420) > 38; }, null, { timeout: 30000, polling: 200 }).catch(() => {});
  const ratPos = await I(() => window.__isle.army.playerPos());
  check('a rat owner standing on the army base is set down outside it', Math.hypot(ratPos[0] - 420, ratPos[2] - 420) > 38, ratPos);

  // an owl owner goes to the base, then to the console: E opens the control panel
  await I(() => window.__isle.setSkin({ pet: 'hoot' }));
  await I(() => window.__isle.cmd('/tp army base'));
  await wait(900);
  const hangPos = await I(() => window.__isle.army.playerPos());
  check('an owl owner can go to the army base', Math.hypot(hangPos[0] - 420.5, hangPos[2] - 397.5) < 4, hangPos);
  await I(() => window.__isle.cmd('/tp 401 16 426'));
  await wait(700);
  check('the console is in reach', await I(() => window.__isle.army.nearConsole()));
  await a.keyboard.press('KeyE');
  await wait(300);
  const panelOpen = await I(() => { const t = window.__isle.skyb.panelText(); return t.indexOf('control panel') >= 0; });
  check('E at the console opens the control panel', panelOpen);

  // Tab shuts the panel again, and opens it once more
  await a.keyboard.press('Tab');
  await wait(300);
  check('Tab shuts the control panel', (await I(() => { const t = window.__isle.skyb.panelText(); return t; })) === '' || (await a.evaluate(() => { const p = document.getElementById('skybPanel'); return !!p && p.style.display === 'none'; })));
  await a.keyboard.press('Tab');
  await wait(300);
  check('Tab opens it again at the console', await a.evaluate(() => { const p = document.getElementById('skybPanel'); return !!p && p.style.display === 'block'; }));
  const panel = await a.evaluate(() => { const p = document.getElementById('skybPanel'); return p ? p.textContent : ''; });
  check('the panel shows its status and the three sections', /Status:/.test(panel) && /Flight/.test(panel) && /Mission/.test(panel) && /Systems/.test(panel), panel.slice(0, 200));
  check('the panel says what the bomber is doing', /Parked in the hangar|Walk back/.test(panel), panel.slice(0, 200));
  check('the wingman flies with the lead by default', (await I(() => window.__isle.skyb.wingOn())) === true);

  // deploy: the doors slide up, and the bomber rolls out and circles the island at its radius
  await I(() => window.__isle.skyb.panelClick('deploy'));
  await a.waitForFunction(() => window.__isle.army.doorY() > 26, null, { timeout: 30000, polling: 200 }).catch(() => {});
  check('the doors slide open', (await I(() => window.__isle.army.doorY())) > 26);
  await a.waitForFunction(() => window.__isle.skyb.mode() === 'flying', null, { timeout: 150000, polling: 200 }).catch(() => {});
  await a.waitForFunction(() => { const p = window.__isle.skyb.pose(); return Math.abs(Math.hypot(p.x - 176, p.z - 176) - 120) < 1.5; }, null, { timeout: 150000, polling: 200 }).catch(() => {});
  check('the bomber deploys and flies', (await I(() => window.__isle.skyb.mode())) === 'flying');
  await wait(4000);
  const p1 = await I(() => window.__isle.skyb.pose());
  check('the deployed bomber circles at its set radius', Math.abs(Math.hypot(p1.x - 176, p1.z - 176) - 120) < 1.5, Math.hypot(p1.x - 176, p1.z - 176));
  check('the doors shut behind it', (await I(() => window.__isle.army.doorY())) < 22);

  // return: it comes back to its ring by the north door, drops into the hangar and parks
  await I(() => window.__isle.skyb.deployNow());
  await I(() => window.__isle.skyb.ret());
  check('the bomber heads back to base', (await I(() => window.__isle.skyb.mode())) === 'return');
  await a.waitForFunction(() => window.__isle.skyb.mode() === 'parked', null, { timeout: 240000, polling: 300 }).catch(() => {});
  check('the bomber parks in the hangar again', (await I(() => window.__isle.skyb.mode())) === 'parked');
  const pk = await I(() => window.__isle.skyb.pose());
  check('the parked bomber is in the hangar', Math.abs(pk.x - 420) < 1 && Math.abs(pk.z - 420) < 1, [pk.x, pk.z]);

  // the bomber can't be boarded while it's parked
  await I(() => window.__isle.skyb.panelClick('close'));
  await I(() => window.__isle.skyb.board && window.__isle.skyb.board());
  check('a parked bomber cannot be boarded', (await I(() => window.__isle.skyb.ride())) === null);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
