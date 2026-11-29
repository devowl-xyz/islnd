// Wisps (bigger now) and the totem of undying in the golden owl room. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/wisps-totem.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18184, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // wisps: each kind spawns, and they're drawn bigger than before
  const px = await I(() => { const I = window.__isle; I.player.fly = false; return { x: I.player.x, y: I.player.y, z: I.player.z }; });
  for (const k of ['ember', 'gale', 'tide']) {
    const id = await I((a) => window.__isle.wisp.spawn(a[0], a[1] + 3, a[2] + 2, a[3]), [k, px.x, px.y + 2, px.z]);
    check(k + ' wisp spawns', typeof id === 'number' && id > 0, id);
    const size = await I((id) => window.__isle.wisp.size(id), id);
    check(k + ' wisp is drawn at the bigger size', Math.abs(size - 2.2) < 1e-6, size);
  }

  // galewisp taming: feed it berries until it's tame
  await I(() => { const I = window.__isle; I.wisp.clear(); I.inv.set('berries', 9); I.player.x = I.player.x; });
  const gid = await I((a) => window.__isle.wisp.spawn('gale', a[0] + 1.2, a[1] + 1, a[2]), [px.x, px.y, px.z]);
  await wait(300);
  for (let n = 0; n < 6; n++) {
    await I(() => window.__isle.wisp.use());
    if (await I((id) => window.__isle.wisp.list().some((w) => w.id === id && w.tame), gid)) break;
  }
  check('feeding a galewisp berries tames it', await I((id) => window.__isle.wisp.list().some((w) => w.id === id && w.tame), gid));

  // totem of undying: owl owners find the pedestal in the golden owl room
  await I(() => { const I = window.__isle; I.setSkin({ pet: 'hoot' }); I.totem.reset(); I.inv.set('totem', 0); });
  const tp = await I(() => window.__isle.totem.pos());
  await I((tp) => { const I = window.__isle; I.player.fly = false; I.player.x = tp.x - 0.8; I.player.y = tp.y; I.player.z = tp.z; I.player.vx = I.player.vy = I.player.vz = 0; }, tp);
  await wait(900);
  check('the pedestal in the secret room is in reach', await I(() => window.__isle.totem.near()));
  check('the pedestal is ready for a first totem', await I(() => window.__isle.totem.ready()));
  await I(() => window.__isle.totem.take());
  check('taking the totem puts one in the bag', (await I(() => window.__isle.inv.get('totem'))) === 1);
  check('the pedestal is empty again straight after', await I(() => !window.__isle.totem.ready()));

  // the totem saves you the next time you'd die, then is used up
  const saves = await I(() => window.__isle.totem.saves());
  await I(() => window.__isle.death.die('a test fall.'));
  check('the totem saves you from death', !(await I(() => window.__isle.death.on())));
  check('the totem is used up', (await I(() => window.__isle.inv.get('totem'))) === 0);
  check('the save is counted', (await I(() => window.__isle.totem.saves())) === saves + 1);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
