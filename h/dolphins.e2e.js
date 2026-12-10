// Dolphins: fast sea travel, and the Dolphin Dash.
//  - /tp cove takes you to Dolphin Cove in the new sea, where a pod of five plays (by the clock)
//  - E by one rides it (and makes friends); W is fast, Space leaps, Shift dives, E lets go
//  - after that, the action menu calls one in open sea, but not on land
//  - the Dolphin Dash: ten rings in order, the gold ones need a leap; a best time is kept and badges given
//  - saved: being friends, and the best time
//  - in a room: the guest sees the host riding, and hears the host's race time
//  - on a phone: the board button gets on, the jump button leaps
// Run: node h/dolphins.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18447, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name, opts) => {
    const ctx = await browser.newContext(opts || { viewport: { width: 1000, height: 640 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true)); await page.fill('#nName', name);
    return page;
  };
  const play = async (p) => { await p.evaluate(() => { window.__isle.more(false); if (!document.getElementById('overlay').classList.contains('hidden')) document.getElementById('play').click(); }); await p.waitForFunction(() => document.getElementById('overlay').classList.contains('hidden'), null, { timeout: 10000 }).catch(() => {}); };
  const E = (p, f, a) => p.evaluate(f, a);
  const st = (p) => E(p, () => window.__isle.dol.state());
  // the game runs on animation frames: wait for some to pass (a busy machine can be slow)
  const frames = (p, n) => E(p, (n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 30000, polling: 100 }).then(() => true, () => false);
  const toPod = (p) => E(p, () => { const q = window.__isle.dol.pod()[0], P = window.__isle.player; P.fly = false; P.x = q.x + 1; P.z = q.z; P.y = q.y + 0.2; P.vx = P.vy = P.vz = 0; return q; });

  const ann = await open('Ann');
  await play(ann);
  const [cx, cz] = await E(ann, () => window.__isle.dol.cove());
  check('Dolphin Cove is out in the new sea, in open water', cx > 352 && (await E(ann, ([x, z]) => window.__isle.dol.water(x, z), [cx, cz])), [cx, cz]);
  check('and on the map', await E(ann, () => /Dolphin Cove/.test(JSON.stringify(window.__isle.map.places()))));
  await E(ann, () => window.__isle.cmd('/tp cove'));
  await wait(800);
  const me = await E(ann, () => [window.__isle.player.x, window.__isle.player.z]);
  check('/tp cove takes you there', Math.hypot(me[0] - cx, me[1] - cz) < 25, me);
  await ann.waitForFunction(() => window.__isle.dol.pod().length === 5, null, { timeout: 10000 }).catch(() => {});
  const pod = await E(ann, () => window.__isle.dol.pod());
  check('a pod of five plays there, at the surface', pod.length === 5 && pod.every((q) => Math.hypot(q.x - 420, q.z - 240) < 20), pod);
  check('the rings all sit in open water', await E(ann, () => window.__isle.dol.rings().every((r) => window.__isle.dol.water(r.x, r.z))) && (await E(ann, () => window.__isle.dol.rings().filter((r) => r.high).length)) === 3);
  check('before making friends you can’t call one', !(await E(ann, () => window.__isle.dol.canCall())));

  // ---- riding ----
  await toPod(ann); await wait(150);
  check('by one, the hint says E to ride it', /Ride the dolphin/.test(await ann.textContent('#jethint')), await ann.textContent('#jethint'));
  await toPod(ann); await ann.keyboard.press('KeyE'); await wait(300);
  const s1 = await st(ann);
  check('E: you’re riding it', !!s1.ride, s1);
  check('and it’s your friend now, with a badge', s1.friend && await E(ann, () => window.__isle.sea.ach('dolphinfriend')));
  check('the move is “dolphin”', (await E(ann, () => window.__isle.move.now())) === 'dolphin');
  await E(ann, () => { window.__isle.dol.put(420.5, null, 240.5, 0); window.__isle.player.yaw = -Math.PI / 2; });
  const a0 = await st(ann);
  await ann.keyboard.down('KeyW');
  await until(ann, () => { const r = window.__isle.dol.state().ride; return r && r.v > 17 && Math.hypot(r.x - 420.5, r.z - 240.5) > 25; });
  const a1 = await st(ann);
  await ann.keyboard.up('KeyW');
  check('W: it’s fast (faster than a jet ski)', a1.ride.v > 17 && Math.hypot(a1.ride.x - a0.ride.x, a1.ride.z - a0.ride.z) > 25, [a0.ride, a1.ride]);
  await E(ann, () => window.__isle.dol.put(420.5, null, 240.5, Math.PI / 2));
  await ann.keyboard.down('KeyW'); await until(ann, () => window.__isle.dol.state().ride.v > 6);
  await ann.keyboard.down('Space'); await until(ann, () => window.__isle.dol.state().leaps > 0, null, 10000); await ann.keyboard.up('Space');
  const a2 = await st(ann);
  check('Space: it leaps out of the water', a2.ride.air && a2.ride.y > 11 && a2.leaps === 1, a2.ride);
  check('and splashes back down', await until(ann, () => !window.__isle.dol.state().ride.air));
  await ann.keyboard.down('ShiftLeft'); await until(ann, () => window.__isle.dol.state().ride.y < 9.5, null, 15000);
  const a3 = await st(ann);
  await ann.keyboard.up('ShiftLeft'); await ann.keyboard.up('KeyW');
  check('Shift: it dives', a3.ride.under && a3.ride.y < 9.5, a3.ride);
  check('and comes back up', await until(ann, () => !window.__isle.dol.state().ride.under));
  await ann.keyboard.press('KeyE'); await wait(300);
  check('E lets go, in the water', !(await st(ann)).ride && (await E(ann, () => window.__isle.player.y)) < 12);

  // ---- calling one ----
  check('in open sea, the action menu has “Call a dolphin”', await E(ann, () => { window.__isle.keys.openMenu(); const m = window.__isle.keys.menu(); window.__isle.keys.close(); return m.includes('Dolphin'); }));
  await E(ann, () => window.__isle.keys.pick('Dolphin')); await wait(300);
  check('and one comes leaping up: you’re on it', !!(await st(ann)).ride && /whistle/.test(await ann.textContent('#toast')));
  await ann.keyboard.press('KeyE'); await frames(ann, 3);
  await E(ann, () => { const P = window.__isle.player; P.x = 80.5; P.y = 13; P.z = 92.5; P.fly = false; }); await frames(ann, 3);
  const land = await E(ann, () => ({ can: window.__isle.dol.canCall(), call: window.__isle.dol.call(), ride: !!window.__isle.dol.state().ride, at: [window.__isle.player.x, window.__isle.player.y, window.__isle.player.z], water: window.__isle.dol.water(80.5, 92.5) }));
  check('but not on land', !land.can && !land.call && !land.ride, land);

  // ---- the Dolphin Dash ----
  await E(ann, () => window.__isle.cmd('/tp cove')); await frames(ann, 3);
  await E(ann, () => window.__isle.dol.call()); await frames(ann, 2);
  check('/dolphin race starts the Dolphin Dash', await E(ann, () => window.__isle.cmd('/dolphin race')) !== false && (await st(ann)).race && (await st(ann)).race.next === 1);
  await E(ann, () => window.__isle.dol.go());
  const rings = await E(ann, () => window.__isle.dol.rings());
  // a gold ring needs a leap: swimming through at the surface doesn't count
  // put the dolphin in each ring and wait until it counts
  const through = async (p, k) => { const r = rings[k % 10]; await E(p, (r) => window.__isle.dol.put(r.x, r.high ? 12.6 : null, r.z), r); return until(p, (k) => { const s = window.__isle.dol.state(); return k === 10 ? !s.race : s.race && s.race.next === (k + 1) % 10; }, k, 15000); };
  let ok = true;
  for (let k = 1; k <= 10; k++) {
    if (k === 2) {
      await E(ann, (r) => window.__isle.dol.put(r.x, 10.5, r.z), rings[2]); await frames(ann, 6);
      check('a gold ring needs a leap: at the surface it doesn’t count', (await st(ann)).race.next === 2, await st(ann));
    }
    if (!(await through(ann, k))) { ok = false; console.log('ring ' + k + ' did not count', JSON.stringify(await st(ann))); break; }
  }
  const fin = await st(ann);
  check('through all ten rings: finished, with a time', fin.finishes === 1 && !fin.race && fin.best > 0, fin);
  check('the Dolphin Dash badge', await E(ann, () => window.__isle.sea.ach('dolphindash')));
  const saved = await E(ann, () => JSON.parse(localStorage.getItem('voxel-isle-dolphin') || '{}'));
  check('being friends and the best time are saved', saved.friend === 1 && saved.best > 0, saved);
  check('/dolphin times tells you', await E(ann, () => window.__isle.cmd('/dolphin times')) !== false);
  check('/help lists /dolphin', await E(ann, () => { window.__isle.cmd('/help'); return /dolphin/.test(document.body.textContent); }));
  await ann.keyboard.press('KeyE'); await wait(200);

  // ---- a room ----
  await ann.keyboard.press('Escape'); await wait(200);
  await E(ann, () => document.getElementById('nHost').click());
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000, polling: 250 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await play(bo); await play(ann);
  await E(ann, () => window.__isle.cmd('/tp cove')); await E(bo, () => window.__isle.cmd('/tp cove')); await wait(500);
  await E(ann, () => window.__isle.dol.call()); await wait(300);
  await bo.waitForFunction(() => [...window.__isle.net.peers.values()].some((p) => p.dolFx && p.dolFx.visible), null, { timeout: 15000 }).catch(() => {});
  check('a guest sees the host riding a dolphin', await E(bo, () => [...window.__isle.net.peers.values()].some((p) => p.dolFx && p.dolFx.visible)));
  await E(ann, () => { window.__isle.dol.race(); window.__isle.dol.go(); });
  for (let k = 1; k <= 10; k++) if (!(await through(ann, k))) break;
  await bo.waitForFunction(() => Object.keys(window.__isle.dol.state().board).length > 0, null, { timeout: 10000 }).catch(() => {});
  check('and hears the host’s Dolphin Dash time', !!(await st(bo)).board.Ann, (await st(bo)).board);
  await E(ann, () => window.__isle.dol.leave());
  check('when the host lets go, the guest sees no dolphin', await until(bo, () => ![...window.__isle.net.peers.values()].some((p) => p.dolFx && p.dolFx.visible), null, 15000));
  await bo.close();

  // ---- a phone ----
  const ph = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  await play(ph);
  await E(ph, () => window.__isle.cmd('/tp cove'));
  await ph.waitForFunction(() => window.__isle.dol.pod().length === 5, null, { timeout: 10000 }).catch(() => {});
  await toPod(ph); await ph.tap('#bBoard'); await wait(300);
  check('on a phone, the board button gets on', !!(await st(ph)).ride);
  await E(ph, () => window.__isle.dol.put(420.5, null, 240.5, -Math.PI / 2));
  // swim forward (a key stands in for the stick), then press the jump button
  await ph.keyboard.down('KeyW'); await until(ph, () => window.__isle.dol.state().ride.v > 6);
  await ph.dispatchEvent('#bJump', 'pointerdown'); await until(ph, () => window.__isle.dol.state().leaps > 0, null, 10000); await ph.dispatchEvent('#bJump', 'pointerup');
  check('and the jump button leaps', (await st(ph)).leaps >= 1, await st(ph));
  await ph.keyboard.up('KeyW');

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
