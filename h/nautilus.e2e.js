// Nautilus: the deep-sea shell mount, and the pearls.
//  - /tp reef takes you to Nautilus Reef in the deep south sea, where three drift by the clock
//  - E by one rides it (and makes friends); W swims, Space rises, Shift dives to the sea bed; no drowning inside the shell
//  - eight pearls lie on the sea bed: touch one on a nautilus to take it
//  - the action menu calls one in open sea, not on land
//  - in a room: the guest sees the host riding a nautilus (not a dolphin)
// Run: node h/nautilus.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18461, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const st = (p) => E(p, () => window.__isle.nau.state());
  // the game runs on animation frames: wait for some to pass (a busy machine can be slow)
  const frames = (p, n) => E(p, (n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 30000, polling: 100 }).then(() => true, () => false);
  const toPod = (p) => E(p, () => { const q = window.__isle.nau.pod()[0], P = window.__isle.player; P.fly = false; P.x = q.x + 1; P.z = q.z; P.y = q.y - 0.5; P.vx = P.vy = P.vz = 0; return q; });

  const ann = await open('Ann');
  await play(ann);
  const [cx, cz] = await E(ann, () => window.__isle.nau.reef());
  check('Nautilus Reef is in deep open water', await E(ann, ([x, z]) => window.__isle.nau.open(x, 9, z) && window.__isle.nau.floor(x, z) <= 3, [cx, cz]));
  check('and on the map', await E(ann, () => /Nautilus Reef/.test(JSON.stringify(window.__isle.map.places()))));
  await E(ann, () => window.__isle.cmd('/tp reef')); await wait(800);
  const me = await E(ann, () => [window.__isle.player.x, window.__isle.player.z]);
  check('/tp reef takes you there', Math.hypot(me[0] - cx, me[1] - cz) < 25, me);
  await ann.waitForFunction(() => window.__isle.nau.pod().length === 3, null, { timeout: 10000 }).catch(() => {});
  const pod = await E(ann, () => window.__isle.nau.pod());
  check('three drift round it, under the surface', pod.length === 3 && pod.every((q) => Math.hypot(q.x - cx, q.z - cz) < 20 && q.y < 11 && q.y > 5), pod);
  check('eight pearls lie on the sea bed', await E(ann, () => window.__isle.nau.pearlList().length === 8 && window.__isle.nau.pearlList().every((p) => window.__isle.nau.open(p.x, p.y + 0.6, p.z))));
  check('before making friends you can’t call one', !(await E(ann, () => window.__isle.nau.canCall())));

  await toPod(ann); await wait(200);
  check('by one, the hint says E to ride it', /Ride the nautilus/.test(await ann.textContent('#jethint')), await ann.textContent('#jethint'));
  await toPod(ann); await ann.keyboard.press('KeyE'); await wait(300);
  const s1 = await st(ann);
  check('E: you’re riding it, and it’s your friend, with a badge', !!s1.ride && s1.friend && await E(ann, () => window.__isle.sea.ach('nautilus')), s1);
  check('the move is “nautilus”', (await E(ann, () => window.__isle.move.now())) === 'nautilus');
  await E(ann, ([x, z]) => { window.__isle.nau.put(x + 0.5, null, z + 0.5, 0); window.__isle.player.yaw = -Math.PI / 2; }, [cx, cz]);
  const a0 = await st(ann);
  await ann.keyboard.down('KeyW');
  await until(ann, () => { const r = window.__isle.nau.state().ride; return r && r.v > 8 && Math.hypot(r.x - window.__isle.nau.reef()[0], r.z - window.__isle.nau.reef()[1]) > 18; });
  await ann.keyboard.up('KeyW');
  const a1 = await st(ann);
  check('W swims, quickly', a1.ride.v > 8 && Math.hypot(a1.ride.x - a0.ride.x, a1.ride.z - a0.ride.z) > 12, [a0.ride, a1.ride]);
  await ann.keyboard.down('ShiftLeft'); await until(ann, () => window.__isle.nau.state().ride.y < 4.2, null, 20000); await ann.keyboard.up('ShiftLeft');
  const a2 = await st(ann);
  check('Shift: it dives all the way to the sea bed', a2.ride.y < 4.2 && a2.depth > 5, a2);
  check('and that’s a badge', await E(ann, () => window.__isle.sea.ach('nautdeep')));
  await wait(11500);
  check('you can breathe inside the shell: no drowning', !/drowning|drowned/.test(await ann.textContent('#toast')));
  await ann.keyboard.down('Space'); await until(ann, () => window.__isle.nau.state().ride.y > 9, null, 20000); await ann.keyboard.up('Space');
  check('Space: it rises back to the surface', (await st(ann)).ride.y > 9, await st(ann));

  // pearls
  const pl = await E(ann, () => window.__isle.nau.pearlList());
  await E(ann, (p) => window.__isle.nau.put(p.x, p.y, p.z), pl[0]); await frames(ann, 6);
  check('a pearl on the sea bed is picked up by a nautilus', (await st(ann)).pearls === 1 && (await st(ann)).total >= 1, await st(ann));
  for (const p of pl.slice(1)) { await E(ann, (p) => window.__isle.nau.put(p.x, p.y, p.z), p); await frames(ann, 6); }
  check('all eight: Pearl diver', (await st(ann)).pearls === 8 && await E(ann, () => window.__isle.sea.ach('nautpearls')), await st(ann));
  await ann.keyboard.press('KeyE'); await wait(300);
  check('E lets go, in the water', !(await st(ann)).ride);

  // calling one
  check('in open sea, the action menu has “Call a nautilus”', await E(ann, () => { window.__isle.keys.openMenu(); const m = window.__isle.keys.menu(); window.__isle.keys.close(); return m.includes('Nautilus'); }));
  await E(ann, () => window.__isle.keys.pick('Nautilus')); await wait(300);
  check('and one drifts up: you’re on it', !!(await st(ann)).ride && /tap the water/.test(await ann.textContent('#toast')));
  await ann.keyboard.press('KeyE'); await frames(ann, 3);
  await E(ann, () => { const P = window.__isle.player; P.x = 80.5; P.y = 13; P.z = 92.5; P.fly = false; }); await frames(ann, 3);
  const land = await E(ann, () => ({ can: window.__isle.nau.canCall(), call: window.__isle.nau.call(), ride: !!window.__isle.nau.state().ride }));
  check('but not on land', !land.can && !land.call && !land.ride, land);
  const saved = await E(ann, () => JSON.parse(localStorage.getItem('voxel-isle-nautilus') || '{}'));
  check('being friends and the pearl count are saved', saved.friend === 1 && saved.pearls >= 8, saved);
  check('/nautilus pearls tells you', await E(ann, () => window.__isle.cmd('/nautilus pearls')) !== false);
  check('/help lists /nautilus', await E(ann, () => { window.__isle.cmd('/help'); return /nautilus/.test(document.body.textContent); }));

  // a room
  await ann.keyboard.press('Escape'); await wait(200);
  await E(ann, () => document.getElementById('nHost').click());
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000, polling: 250 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await play(bo); await play(ann);
  await E(ann, () => window.__isle.cmd('/tp reef')); await E(bo, () => window.__isle.cmd('/tp reef')); await wait(500);
  await E(ann, () => window.__isle.nau.call()); await wait(300);
  await bo.waitForFunction(() => [...window.__isle.net.peers.values()].some((p) => p.nauFx && p.nauFx.visible), null, { timeout: 15000 }).catch(() => {});
  check('a guest sees the host riding a nautilus', await E(bo, () => [...window.__isle.net.peers.values()].some((p) => p.nauFx && p.nauFx.visible)));
  check('and not a dolphin', await E(bo, () => ![...window.__isle.net.peers.values()].some((p) => p.dolFx && p.dolFx.visible)));
  await E(ann, () => window.__isle.nau.leave());
  check('when the host lets go, the guest sees no nautilus', await until(bo, () => ![...window.__isle.net.peers.values()].some((p) => p.nauFx && p.nauFx.visible), null, 15000));
  await bo.close();

  // a phone
  const ph = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  await play(ph);
  await E(ph, () => window.__isle.cmd('/tp reef'));
  await ph.waitForFunction(() => window.__isle.nau.pod().length === 3, null, { timeout: 10000 }).catch(() => {});
  await toPod(ph); await ph.tap('#bBoard'); await wait(300);
  check('on a phone, the board button gets on', !!(await st(ph)).ride);
  const y0 = (await st(ph)).ride.y;
  await ph.dispatchEvent('#bDown', 'pointerdown'); await wait(900); await ph.dispatchEvent('#bDown', 'pointerup');
  const y1 = (await st(ph)).ride.y;
  check('the Shift button dives', y1 < y0 - 0.5, [y0, y1]);
  await ph.dispatchEvent('#bJump', 'pointerdown'); await wait(1200); await ph.dispatchEvent('#bJump', 'pointerup');
  check('and the jump button rises', (await st(ph)).ride.y > y1 + 0.5, [y1, (await st(ph)).ride.y]);

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
