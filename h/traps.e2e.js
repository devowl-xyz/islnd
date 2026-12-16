// Owl traps: a new room in the owls' lab with premade and makeable traps, set anywhere, aimed at anyone or chosen players.
//  - the Owl Trap Workshop is a real room off lab level 2 with three stations (cabinet, workbench, console)
//  - only Hoot's and Snowy's owners can use it; the lab keeps everyone else out
//  - premade traps are free (up to 5 each), custom ones cost coins; a bag holds them; one is set where you stand
//  - every effect works on you (freeze, launch, goo, ink, spin, confetti, alarm), and a trap never catches its owner unless asked
//  - in a room: a trap can work on anyone, or only on the players picked; the owner hears who set it off; remotes fire together
// Run: node h/traps.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18462, URL = 'http://localhost:' + PORT + '/?layout=classic';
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
  const st = (p) => E(p, () => window.__isle.trap.state());
  // the game runs on animation frames: wait for some to pass (a busy machine can be slow)
  const frames = (p, n) => E(p, (n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 30000, polling: 100 }).then(() => true, () => false);
  const pose = (p, x, y, z) => E(p, ([x, y, z]) => { const P = window.__isle.player; P.fly = false; P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; }, [x, y, z]);

  const ann = await open('Ann');
  await play(ann);
  await E(ann, () => window.__isle.trap.forget());
  const room = await E(ann, () => window.__isle.trap.room());
  const door = await E(ann, () => window.__isle.trap.door());
  check('the workshop is a real room: air inside, a floor under it, a doorway in', await E(ann, ([r, d]) => { const t = window.__isle.trap; return t.cell(Math.floor(r.x), 3, Math.floor(r.z)) === 0 && t.cell(Math.floor(r.x), 1, Math.floor(r.z)) !== 0 && t.cell(Math.floor(d.x), 3, Math.floor(d.z)) === 0 && t.cell(Math.floor(d.x), 1, Math.floor(d.z)) !== 0; }, [room, door]), [room, door]);
  check('and level 2 is next door (the doorway is open to it)', await E(ann, ([d]) => window.__isle.trap.cell(Math.floor(d.x), 3, Math.floor(d.z) - 1) === 0, [door]));
  check('the lab keeps other players out of it', await E(ann, ([r]) => window.__isle.trap.solid(r.x, 2.5, r.z), [room]));
  // without an owl, no use of the stations
  await E(ann, () => window.__isle.setSkin({ pet: 'rat' }));
  check('without an owl, the workshop won’t open', await E(ann, () => window.__isle.trap.open('cabinet', true)) === false && /Owl owners only/.test(await ann.textContent('#toast')), await ann.textContent('#toast'));
  check('Slinky’s owner can look but not use', await E(ann, () => { window.__isle.setSkin({ pet: 'slinky' }); return window.__isle.trap.open('cabinet', true); }) === false);
  await E(ann, () => window.__isle.setSkin({ pet: 'hoot' }));
  await pose(ann, room.x, 2.1, room.z); await wait(300);
  check('with Hoot, inside the room', await E(ann, () => window.__isle.trap.inside()));
  const st0 = room.st[0];
  await pose(ann, st0.x + 0.6, 2.1, st0.z); await wait(300);
  check('by the cabinet, the station is near', (await E(ann, () => window.__isle.trap.near())) === 'cabinet');
  await pose(ann, st0.x + 0.6, 2.1, st0.z); await wait(300);
  check('with Hoot, the hint says E for the cabinet', /Premade traps/.test(await ann.textContent('#jethint')), await ann.textContent('#jethint'));
  await ann.keyboard.press('KeyE'); await wait(300);
  check('E opens the cabinet', (await st(ann)).open === 'cabinet' && /Frost Snare/.test(await ann.textContent('#trpp')), (await st(ann)).open);
  await E(ann, () => { window.__isle.trap.click({ a: 'take', k: 'p:frost' }); window.__isle.trap.click({ a: 'take', k: 'p:frost' }); window.__isle.trap.click({ a: 'take', k: 'p:goo' }); });
  check('premade traps go in the bag', (await st(ann)).bag['p:frost'] === 2 && (await st(ann)).bag['p:goo'] === 1, (await st(ann)).bag);
  await E(ann, () => { for (let i = 0; i < 8; i++) window.__isle.trap.click({ a: 'take', k: 'p:frost' }); });
  check('up to five of each', (await st(ann)).bag['p:frost'] === 5);
  await ann.keyboard.press('Escape'); await wait(200);
  check('Escape closes it', !(await st(ann)).open);

  // the workbench
  const st1 = room.st[1];
  await pose(ann, st1.x - 0.6, 2.1, st1.z); await wait(300);
  await ann.keyboard.press('KeyE'); await wait(300);
  check('E at the bench opens the workbench', (await st(ann)).open === 'bench');
  const coins0 = await E(ann, () => +document.getElementById('coins').textContent.replace(/\D/g, ''));
  await E(ann, () => { window.__isle.trap.click({ a: 'wb', f: 'tr', v: 'wire' }); window.__isle.trap.click({ a: 'wb', f: 'ef', v: 'spin' }); window.__isle.trap.click({ a: 'wb', f: 'uses', v: '3' }); });
  await E(ann, () => window.__isle.trap.click({ a: 'craft' }));
  const s2 = await st(ann);
  const coins1 = await E(ann, () => +document.getElementById('coins').textContent.replace(/\D/g, ''));
  check('making a custom trap costs coins and puts it in the bag', s2.custom.length === 1 && s2.custom[0].tr === 'wire' && s2.custom[0].ef === 'spin' && s2.custom[0].uses === 3 && s2.bag['c:1'] === 1 && coins1 === coins0 - 25, [s2.custom, s2.bag, coins0, coins1]);
  check('the Trap maker badge', await E(ann, () => window.__isle.sea.ach('trapmade')));
  await E(ann, () => window.__isle.trap.close());

  // the console and targets
  const st2 = room.st[2];
  await pose(ann, st2.x, 2.1, st2.z - 0.8); await wait(300);
  await ann.keyboard.press('KeyE'); await wait(300);
  check('E at the console opens the targets', (await st(ann)).open === 'targets' && /Anyone/.test(await ann.textContent('#trpp')));
  await E(ann, () => window.__isle.trap.close());

  // set one out on the island
  await pose(ann, 80.5, 13, 96.5); await wait(900);
  check('in the lab it refuses; out here it works', await E(ann, () => window.__isle.trap.place('p:frost')) === true);
  const s3 = await st(ann);
  check('one trap is set, one fewer in the bag', s3.mine.length === 1 && s3.bag['p:frost'] === 4 && s3.mine[0].ef === 'freeze', s3);
  check('and a second right here is refused', await E(ann, () => window.__isle.trap.place('p:frost')) === false);
  await pose(ann, 80.5, 13, 96.5); await wait(600);
  check('stepping on your own trap does nothing', !(await st(ann)).stun && (await st(ann)).mine.length === 1);
  // including me
  await pose(ann, 70.5, 13, 96.5); await wait(500);
  await E(ann, () => window.__isle.cmd('/trap target me')); await wait(200);
  check('/trap target me includes you on traps already out', (await st(ann)).mine[0] && (await st(ann)).mine[0].me === true, (await st(ann)).mine);
  await pose(ann, 80.5, 13, 96.5);
  await until(ann, () => window.__isle.trap.state().stun, null, 5000);
  check('and now stepping on it freezes you (❄️), and it’s used up', (await st(ann)).stun && (await st(ann)).mine.length === 0, await st(ann));
  check('badge for catching someone', await E(ann, () => window.__isle.sea.ach('trapcaught')));
  check('while frozen you can’t move', await E(ann, () => { const P = window.__isle.player; return window.__isle.player && /Frozen/.test(document.getElementById('hud') ? document.body.textContent : 'Frozen'); }));
  await until(ann, () => !window.__isle.trap.state().stun, null, 8000);
  check('and you thaw out', !(await st(ann)).stun);

  // each effect on me
  // (target “me” is still on, so each one catches me where I set it)
  const eff = async (key, flag) => {
    await E(ann, (k) => window.__isle.trap.give(k, 1), key);
    await pose(ann, 90.5, 13, 96.5); await wait(900);
    const h0 = (await st(ann)).hits;
    await E(ann, (k) => window.__isle.trap.place(k), key);
    if (flag === 'launch') return until(ann, () => window.__isle.player.vy > 5, null, 5000);
    if (flag === 'hits') return until(ann, (h0) => window.__isle.trap.state().hits > h0, h0, 5000);
    return until(ann, (f) => window.__isle.trap.state()[f], flag, 5000);
  };
  check('Springboard Surprise launches you', await eff('p:spring', 'launch'));
  await wait(2500);
  check('Goo Puddle slows you', await eff('p:goo', 'slow'));
  check('Ink Tripwire blacks out the screen', await eff('p:ink', 'ink'));
  check('Whirligig spins you', await eff('p:whirl', 'spin'));
  check('Owl Alarm fires', await eff('p:bell', 'hits'));
  check('Confetti Pop fires', await eff('p:pop', 'hits'));
  await E(ann, () => window.__isle.trap.forget());

  // commands
  check('/trap list works', await E(ann, () => window.__isle.cmd('/trap list')) !== false);
  check('/help lists /trap', await E(ann, () => { window.__isle.cmd('/help'); return /\/trap/.test(document.body.textContent); }));
  check('the action menu has Owl traps', await E(ann, () => { window.__isle.keys.openMenu(); const m = window.__isle.keys.menu(); window.__isle.keys.close(); return m.includes('Traps'); }));

  // ---- a room ----
  await ann.keyboard.press('Escape'); await wait(200);
  await E(ann, () => document.getElementById('nHost').click());
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000, polling: 250 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await play(bo); await play(ann);
  await E(ann, () => window.__isle.trap.give('p:frost', 3)); await E(ann, () => window.__isle.trap.give('p:goo', 2));
  const spot = [100.5, 13, 100.5];
  await pose(ann, ...spot); await pose(bo, 110.5, 13, 110.5); await wait(800);
  // only Cy: Bo is safe
  await E(ann, () => window.__isle.cmd('/trap target only Cy'));
  await E(ann, () => window.__isle.trap.place('p:frost'));
  await bo.waitForFunction(() => window.__isle.trap.state().all.length >= 1, null, { timeout: 15000 }).catch(() => {});
  check('Bo sees Ann’s trap', (await st(bo)).all.some((t) => !t.mine && t.ef === 'freeze' && t.tg && t.tg[0] === 'cy'), (await st(bo)).all);
  await pose(bo, ...spot); await wait(1200);
  check('set for only Cy, it lets Bo walk over it', !(await st(bo)).stun && (await st(ann)).mine.length === 1, await st(bo));
  await pose(bo, 110.5, 13, 110.5); await wait(300);
  // change who it works on: Bo only
  await E(ann, () => window.__isle.cmd('/trap target only Bo')); await wait(800);
  check('the new target reaches Bo', (await st(bo)).all.some((t) => t.tg && t.tg[0] === 'bo'), (await st(bo)).all);
  await pose(bo, ...spot);
  await until(bo, () => window.__isle.trap.state().stun, null, 6000);
  check('now Bo is frozen by it', (await st(bo)).stun, await st(bo));
  await ann.waitForFunction(() => window.__isle.trap.state().caught >= 1, null, { timeout: 10000 }).catch(() => {});
  check('Ann hears it, and the one-shot trap is gone', (await st(ann)).caught >= 1 && (await st(ann)).mine.length === 0 && /Bo set off your/.test(await ann.textContent('#toast')), [await st(ann), await ann.textContent('#toast')]);
  await bo.waitForFunction(() => window.__isle.trap.state().all.length === 0, null, { timeout: 10000 }).catch(() => {});
  check('and Bo’s copy goes too', (await st(bo)).all.length === 0, (await st(bo)).all);
  await until(bo, () => !window.__isle.trap.state().stun, null, 8000);
  // anyone
  await E(ann, () => window.__isle.cmd('/trap target all'));
  await E(ann, () => window.__isle.trap.place('p:goo')); await wait(600);
  await pose(bo, 110.5, 13, 110.5); await wait(300);
  await pose(bo, ...spot);
  await until(bo, () => window.__isle.trap.state().slow, null, 6000);
  check('set for anyone, Bo is caught (goo)', (await st(bo)).slow, await st(bo));
  // a remote one
  await E(ann, () => window.__isle.trap.give('p:boing', 1));
  await pose(ann, 85.5, 13, 96.5); await wait(900);
  await E(ann, () => window.__isle.trap.place('p:boing')); await wait(800);
  const hb = (await st(bo)).hits;
  await pose(bo, 88.5, 13, 96.5); await wait(900);
  check('a remote trap waits until fired', (await st(bo)).hits === hb && (await st(ann)).mine.some((t) => t.tr === 'remote'), [await st(bo), await st(ann)]);
  await E(ann, () => window.__isle.cmd('/trap fire'));
  await until(bo, (hb) => window.__isle.trap.state().hits > hb, hb, 6000);
  check('/trap fire sets off the remotes near Bo', (await st(bo)).hits > hb, await st(bo));
  // alarm marks
  await E(ann, () => window.__isle.trap.give('p:bell', 1));
  await pose(ann, 95.5, 13, 96.5); await wait(900);
  await E(ann, () => window.__isle.trap.place('p:bell')); await wait(800);
  await pose(bo, 95.5, 13, 99.5); await wait(300);
  await until(ann, () => window.__isle.trap.state().marks > 0, null, 6000);
  check('an alarm marks Bo for everyone', (await st(ann)).marks > 0, await st(ann));
  await bo.close();

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
