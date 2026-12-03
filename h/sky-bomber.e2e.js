// The Sky Bomber: a slow bomber circling the island, with a deck that owl owners and turtle owners can hook on to and walk
// about. The deck carries you along, and Space jumps off to skydive. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/sky-bomber.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18203, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  // the bomber starts parked in the army base's hangar; take it out on its ring for these checks
  await I(() => window.__isle.skyb.deployNow());

  // it circles the island slowly, at a steady distance from its centre
  const p1 = await I(() => window.__isle.skyb.pose());
  await wait(1500);
  const p2 = await I(() => window.__isle.skyb.pose());
  const dCentre = Math.hypot(p1.x - 176, p1.z - 176);
  check('the bomber circles at its set radius', Math.abs(dCentre - 120) < 0.5, dCentre);
  const speed = Math.hypot(p1.vx, p1.vz);
  check('the bomber flies slowly (6 blocks a second)', Math.abs(speed - 6) < 0.1, speed);
  check('the bomber moves round over time', Math.hypot(p2.x - p1.x, p2.z - p1.z) > 0.001 || p2.z !== p1.z);

  // a rat owner can't board
  await I(() => { window.__isle.setSkin({ pet: 'rat' }); });
  await I(() => window.__isle.skyb.board());
  check('a rat owner cannot board the bomber', (await I(() => window.__isle.skyb.ride())) === null);

  // an owl owner hooks on and boards
  await I(() => window.__isle.setSkin({ pet: 'hoot' }));
  check('an owl owner boards by hooking on', (await I(() => window.__isle.skyb.arrive())) === true);
  await wait(400);
  const pose = await I(() => window.__isle.skyb.pose());
  const me = await I(() => window.__isle.player.y);
  /* the bomber is drawn at 1.5 times its model size, so its deck and length are 1.5 times the model's numbers */
  check('you stand on the deck, high up with the bomber', Math.abs(me - (pose.y - 1.65)) < 0.5, { me: me, deck: pose.y - 1.65 });
  const dCraft = await I((p) => Math.hypot(window.__isle.player.x - p.x, window.__isle.player.z - p.z), pose);
  check('the deck moves with the bomber (you stay within its length)', dCraft < 12, dCraft);

  // walk forwards along the deck
  const before = await I(() => window.__isle.skyb.ride().lx);
  await a.keyboard.down('KeyW'); await wait(900); await a.keyboard.up('KeyW');
  const after = await I(() => window.__isle.skyb.ride().lx);
  check('you can walk about on the deck', after > before, { before: before, after: after });

  // Space jumps off to skydive, and the parachute opens by itself after a few seconds
  await a.keyboard.down('Space'); await wait(200); await a.keyboard.up('Space');
  check('Space jumps off the bomber to skydive', (await I(() => window.__isle.skyb.ride())) === null);
  // the parachute opens by itself while you fall (checked after a few seconds of falling)
  await wait(6000);
  check('the parachute opens by itself after a few seconds', (await I(() => window.__isle.skyb.chute())) === true);

  // a turtle owner can board too
  await I(() => window.__isle.setSkin({ pet: 'turtle' }));
  check('a turtle owner boards by hooking on', (await I(() => window.__isle.skyb.arrive())) === true);
  await I(() => window.__isle.skyb.board());
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
