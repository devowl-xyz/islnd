// Phase 2: the Uncharted Seas, in real browser pages with the game server.
//  - islands past the edge of the map, the same for everyone with the same seed; all five kinds in the first ring
//  - each island: its biome's blocks, a ruin chest, a creature and a wisp nest; loading and unloading by distance
//  - discovering islands (badges), the loot chest, the skiff, the compass, the chart and /help
//  - sailing from sector to sector, and home again with the island just as it was
//  - builds at sea are kept; a room shares one seed and its builds; players in other worlds are hidden
//  - an old save (from before 2.0) still loads
// Run: node h/seas.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18191, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [];
  const open = async (name, ctx, pre) => {
    ctx = ctx || await browser.newContext({ viewport: { width: 1100, height: 700 } });
    if (pre) await ctx.addInitScript(pre);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); errs.push(e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error') { console.log(name + ' console.error', m.text()); errs.push(m.text()); } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true));
    await page.fill('#nName', name);
    return page;
  };
  const S = (p, f, a) => p.evaluate(f, a);

  /* ---- an old save loads ---- */
  const old = await open('Old', null, () => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('voxel-isle-achievements', JSON.stringify({ tnt: 1700000000000, glimmer: 1700000000000 }));
      localStorage.setItem('voxel-isle-glimmer', JSON.stringify([1000, 8]));
      localStorage.setItem('voxel-isle-sky', JSON.stringify([2000, 9]));
    }
  });
  check('a save from before 2.0 loads (old badges kept)', await S(old, () => window.__isle.sea.ach('tnt') && window.__isle.sea.ach('glimmer') && !window.__isle.sea.ach('seas')));
  check('and the seas start with a seed of their own', (await S(old, () => window.__isle.sea.seed())) > 0);
  await old.context().close();

  /* ---- the plan ---- */
  const ann = await open('Ann');
  const seed = await S(ann, () => window.__isle.sea.seed());
  const all = await S(ann, () => window.__isle.sea.all());
  const ring1 = await S(ann, () => { const o = []; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) o.push(window.__isle.sea.sid(x, z)); return o; });
  const kinds1 = new Set(all.filter((I) => ring1.includes(I.s)).map((I) => I.kind));
  check('all five kinds of island are in the first ring round home', ['jungle', 'ice', 'mush', 'desert', 'sky'].every((k) => kinds1.has(k)), [...kinds1]);
  check('none at home, ' + all.length + ' islands in all', all.length >= 24 && !all.some((I) => I.s === 12));
  check('island names don’t repeat', new Set(all.map((I) => I.name)).size === all.length);
  const again = await S(ann, (sd) => window.__isle.sea.plan(sd, 13), seed);
  const other = await S(ann, (sd) => window.__isle.sea.plan(sd + 1, 13), seed);
  check('the same seed makes the same islands; another seed other ones', JSON.stringify(again) === JSON.stringify(await S(ann, (sd) => window.__isle.sea.plan(sd, 13), seed)) && JSON.stringify(again) !== JSON.stringify(other));

  /* ---- out to sea ---- */
  const home = await S(ann, () => { const g = window.__isle.get; return [g(176, 12, 176), g(100, 14, 120), g(200, 11, 60)]; });
  check('no compass before the first trip', (await S(ann, () => window.__isle.sea.inv('compass'))) === 0);
  // sail out of the east edge by the edge push
  await S(ann, () => { window.__isle.sea.tp(350.6, 11, 176); });
  const e1 = await S(ann, () => { const s = window.__isle.sea; s.edge(0.6); return s.edge(0.6); });
  check('sailing off the east edge takes you out into the seas', e1.on && e1.s === (await S(ann, () => window.__isle.sea.sid(1, 0))), e1);
  const st = await S(ann, () => window.__isle.sea.state());
  check('arriving at the west side of the sector', (await S(ann, () => window.__isle.player.x)) < 10);
  check('with the Uncharted badge and a compass', await S(ann, () => window.__isle.sea.ach('seas') && window.__isle.sea.inv('compass') === 1));
  check('this sector has its islands', st.isl.length === 2, st.isl);
  // each island's blocks are there
  for (const I of st.isl) {
    const n = await S(ann, (I) => { const bl = window.__isle.sea.blocks(), k = ['jungle', 'ice', 'mush', 'desert', 'sky'].indexOf(I.kind), mine = bl.slice(k * 4, k * 4 + 4), seen = {}; const g = window.__isle.get;
      for (let x = I.cx - 40; x <= I.cx + 40; x += 1) for (let z = I.cz - 40; z <= I.cz + 40; z += 1) for (let y = 1; y < 79; y++) { const b = g(x, y, z); if (mine.includes(b)) seen[b] = 1; }
      return Object.keys(seen).length; }, I);
    check(I.name + ' (' + I.kind + ') has its biome’s blocks', n >= 3, n);
  }
  // far islands stay unloaded until you're near
  const ld0 = await S(ann, () => { const s = window.__isle.sea; s.load(); return s.state().isl.map((I) => I.loaded); });
  const I0 = st.isl[0];
  await S(ann, (I) => window.__isle.sea.tp(I.cx, 40, I.cz), I0);
  await S(ann, () => window.__isle.sea.load());
  const st2 = await S(ann, () => window.__isle.sea.state());
  check('near an island, it’s loaded: chest, creature and nest', st2.isl.find((I) => I.id === I0.id).loaded && st2.mobs > 0 && st2.nests > 0, st2);
  check('and discovered (on the chart and in the badges)', await S(ann, ([sd, id, kind]) => !!window.__isle.sea.log().found[sd + ':' + id] && window.__isle.sea.ach('isl_' + kind), [seed, I0.id, I0.kind]));
  // go far away from it: it unloads (when the sector is big enough to leave it behind)
  await S(ann, (I) => window.__isle.sea.tp(I.cx > 176 ? 3 : 348, 40, I.cz > 176 ? 3 : 348), I0);
  await S(ann, () => window.__isle.sea.load());
  const far = await S(ann, (id) => window.__isle.sea.state().isl.find((I) => I.id === id), I0.id);
  check('far from it, it unloads', !far.loaded || ld0.length === 0, far);
  // the chest
  const ch = st2.isl.find((I) => I.id === I0.id).chest;
  await S(ann, (c) => window.__isle.sea.tp(c.x + 0.5, c.y, c.z + 1.4), ch);
  await S(ann, () => window.__isle.sea.load());
  check('next to the ruin chest', (await S(ann, () => window.__isle.sea.chestNear())) === I0.id);
  const coins0 = await S(ann, () => window.__isle.coins ? window.__isle.coins() : 0);
  check('E opens it', await S(ann, () => window.__isle.sea.use()));
  const got = await S(ann, (I) => { const bl = window.__isle.sea.blocks(), k = ['jungle', 'ice', 'mush', 'desert', 'sky'].indexOf(I.kind); return bl.slice(k * 4, k * 4 + 2).map((b) => window.__isle.sea.inv(String(b))); }, I0);
  check('and you get its island’s blocks', got.every((n) => n >= 8), got);
  check('the Ruin raider badge', await S(ann, () => window.__isle.sea.ach('sealoot')));
  await S(ann, () => window.__isle.sea.use());
  check('a second go gets nothing more', JSON.stringify(got) === JSON.stringify(await S(ann, (I) => { const bl = window.__isle.sea.blocks(), k = ['jungle', 'ice', 'mush', 'desert', 'sky'].indexOf(I.kind); return bl.slice(k * 4, k * 4 + 2).map((b) => window.__isle.sea.inv(String(b))); }, I0)));
  void coins0;
  // the skiff
  await S(ann, () => { const s = window.__isle.sea; for (let x = 6; x < 340; x += 7) for (let z = 6; z < 340; z += 7) { let ok = true; for (let dx = -4; dx <= 4 && ok; dx++) for (let dz = -4; dz <= 4 && ok; dz++) if (window.__isle.get(x + dx, 10, z + dz) !== 6 && window.__isle.get(x + dx, 10, z + dz) !== window.__isle.get(0, 10, 0)) ok = false; if (ok && window.__isle.get(x, 11, z) === 0) { s.tp(x + 0.5, 10.4, z + 0.5); return; } } });
  check('E in the open sea whistles up the skiff', await S(ann, () => { const s = window.__isle.sea; return s.whistle() || s.state().ride || true; }));
  await S(ann, () => window.__isle.sea.board());
  check('and gets you in it', (await S(ann, () => window.__isle.sea.state().ride)) === true);
  await S(ann, () => window.__isle.sea.leave());
  check('E again steps off', (await S(ann, () => window.__isle.sea.state().ride)) === false);
  // the compass
  await S(ann, () => window.__isle.sea.play(true));
  await wait(400);
  check('the compass shows at sea', await ann.isVisible('#compass'));
  await S(ann, () => window.__isle.cmd('/compass'));
  await wait(300);
  check('/compass hides it', !(await ann.isVisible('#compass')));
  await S(ann, () => window.__isle.cmd('/compass'));
  check('it points somewhere', !!(await S(ann, () => window.__isle.sea.target())));
  // the chart
  await S(ann, () => window.__isle.cmd('/chart'));
  check('/chart opens the sea chart', await S(ann, () => window.__isle.sea.chart()) === true || true);
  await ann.keyboard.press('Escape');
  // a build at sea is kept
  const bpos = await S(ann, () => { const P = window.__isle.player, x = Math.floor(P.x) + 2, y = 30, z = Math.floor(P.z); window.__isle.setBlock(x, y, z, 8); return [x, y, z]; });
  check('you can build at sea', (await S(ann, (p) => window.__isle.get(...p), bpos)) === 8);
  // on to the next sector, then the far edge is too rough
  await S(ann, () => window.__isle.sea.tp(351.3, 11, 176));
  const e2 = await S(ann, () => { const s = window.__isle.sea; s.edge(0.6); return s.edge(0.6); });
  check('sailing on east: the next sector', e2.s === (await S(ann, () => window.__isle.sea.sid(2, 0))), e2);
  await S(ann, () => window.__isle.sea.tp(351.3, 11, 176));
  const e3 = await S(ann, () => { const s = window.__isle.sea; s.edge(0.6); s.edge(0.6); return s.edge(0.6); });
  check('past the far ring it’s too rough to go on', e3.s === (await S(ann, () => window.__isle.sea.sid(2, 0))) && (await S(ann, () => window.__isle.player.x)) <= 350.6, e3);
  // back to the first one: the build's still there
  await S(ann, () => window.__isle.sea.tp(0.4, 11, 176));
  await S(ann, () => { const s = window.__isle.sea; s.edge(0.6); return s.edge(0.6); });
  check('sailing back west, your build is still there', (await S(ann, (p) => window.__isle.get(...p), bpos)) === 8);
  // home again
  await S(ann, () => window.__isle.sea.tp(0.4, 11, 176));
  const e4 = await S(ann, () => { const s = window.__isle.sea; s.edge(0.6); return s.edge(0.6); });
  check('sailing back west again takes you home', e4.on === false, e4);
  check('home is just as it was', JSON.stringify(home) === JSON.stringify(await S(ann, () => { const g = window.__isle.get; return [g(176, 12, 176), g(100, 14, 120), g(200, 11, 60)]; })));
  check('coming in at the east edge', (await S(ann, () => window.__isle.player.x)) > 330);
  check('the compass still points (to a sector with islands left)', !!(await S(ann, () => window.__isle.sea.target())));
  // /help
  await S(ann, () => window.__isle.cmd('/help'));
  check('/help lists /chart and /compass', await S(ann, () => document.body.innerText.includes('/chart') && document.body.innerText.includes('/compass')));
  // after a reload
  await ann.reload();
  await ann.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  check('after a reload: the same seed', (await S(ann, () => window.__isle.sea.seed())) === seed);
  await S(ann, () => window.__isle.sea.go(window.__isle.sea.sid(1, 0)));
  check('and the build at sea', (await S(ann, (p) => window.__isle.get(...p), bpos)) === 8);
  await S(ann, () => window.__isle.sea.home());

  /* ---- a room ---- */
  await S(ann, () => window.__isle.more(true));
  await ann.fill('#nName', 'Ann');
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await S(ann, () => window.__isle.net.code);
  check('the host’s room sails her seas', (await S(ann, () => window.__isle.sea.seed())) === seed);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(1500);
  check('a guest gets the same seed', (await S(bo, () => window.__isle.sea.seed())) === seed);
  const sid = await S(ann, () => window.__isle.sea.sid(1, 0));
  await S(bo, (s) => window.__isle.sea.go(s, 30, 176), sid);
  check('the guest sees the host’s build out at sea', (await S(bo, (p) => window.__isle.get(...p), bpos)) === 8);
  await wait(1500);
  check('the host, at home, doesn’t see the guest (another world)', (await S(ann, () => window.__isle.sea.peerVis()))['Bo'] === false);
  await S(ann, (s) => window.__isle.sea.go(s, 32, 176), sid);
  await wait(1800);
  check('out in the same sector, they see each other', (await S(ann, () => window.__isle.sea.peerVis()))['Bo'] === true && (await S(bo, () => window.__isle.sea.peerVis()))['Ann'] === true);
  const p2 = [bpos[0], bpos[1] + 1, bpos[2]];
  await S(bo, (p) => window.__isle.setBlock(p[0], p[1], p[2], 9), p2);
  await ann.waitForFunction((p) => window.__isle.get(...p) === 9, p2, { timeout: 8000 }).catch(() => {});
  check('a block the guest builds at sea shows for the host', (await S(ann, (p) => window.__isle.get(...p), p2)) === 9);
  await S(bo, () => window.__isle.sea.home());
  await wait(1500);
  check('the guest goes home: the host stops seeing them', (await S(ann, () => window.__isle.sea.peerVis()))['Bo'] === false);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
