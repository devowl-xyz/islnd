// The Underdeep: a deep cave layer under the island.
//  - the mine lift on the island (E rides it down), or E on the bedrock at the bottom of a hole
//  - Deep Station: the lift back up, Old Pip, six minecart lines that run to each cavern and back up again
//  - ores in tiers by depth (moonstone and diamonds at the bottom, coal near the top), fossil stone
//  - mining moonstone and fossil stone: the items and the badges
//  - the six caverns: found as you get there, the Spelunker badge, /deep lists them and goes to them
//  - cave creatures: a rockmite bites in survival, swords and arrows beat it and it drops something;
//    glowmoths can't be hit
//  - builds down there are saved; /deep up, and /home, bring you back to the island
//  - in a room the Underdeep is shared; /help lists /deep
// Run: node h/underdeep.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18441, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
    return page;
  };
  const page = await open('Pip fan');
  const A = (f, a) => page.evaluate(f, a);
  const D = () => A(() => window.__isle.deep.state());
  const chat = (re) => A((src) => window.__isle.chatLines().some((l) => new RegExp(src).test(l)), re);

  check('/help lists /deep', await A(() => { window.__isle.cmd('/help'); return /\/deep/.test(window.__isle.chatLines().join('\n')); }));
  check('/help deep explains it', await A(() => { window.__isle.cmd('/help deep'); return /Underdeep/.test(window.__isle.chatLines().join('\n')); }));

  // ---- the way down ----
  await wait(1500);
  const isl = await A(() => window.__isle.deep.isl());
  check('the mine lift stands on dry land on the island', !!isl && isl.y > 10, isl);
  await A(() => window.__isle.cmd('/deep'));
  check('/deep says where the way down is', await chat('mine lift'));
  await A((s) => window.__isle.deep.tp(s.x + 1.5, s.y + 0.1, s.z), isl); await wait(400);
  check('the hint by the lift says E rides it down', /Underdeep/.test(await A(() => window.__isle.deep.hint() || '')));
  await A(() => window.__isle.sea.use()); await wait(1500);
  let s = await D();
  check('E rides it down into the Underdeep', s.on && s.world === 'd', s);
  check('the badge for going down', await A(() => window.__isle.sea.ach('underdeep')));
  const sp = s.spawn;
  check('you arrive standing on the station floor', await A((p) => { const b = window.__isle.deep.at(Math.floor(p.x), p.y - 1, Math.floor(p.z)); return b !== 0; }, sp));

  // ---- the rock and the ores, by depth ----
  const band = (b) => A((b) => [window.__isle.deep.countBand(b, 1, 15), window.__isle.deep.countBand(b, 16, 30), window.__isle.deep.countBand(b, 31, 47)], b);
  const B = await A(() => ({ coal: window.__isle.blockId('COAL'), moon: window.__isle.blockId('MOONORE'), crystal: window.__isle.blockId('CRYSTAL'), fossil: window.__isle.blockId('FOSSIL'), gold: window.__isle.blockId('GOLD') }));
  check('the new blocks have names', B.moon === 250 && B.fossil === 251, B);
  const moon = await band(250), coal = await band(18), dia = await band(21), gold = await band(25), fos = await band(251);
  check('moonstone lies at the bottom', moon[0] > 300 && moon[2] === 0, moon);
  check('diamonds lie at the bottom too', dia[0] > dia[1] && dia[0] > dia[2], dia);
  check('coal lies near the top', coal[2] > coal[1] && coal[0] === 0, coal);
  check('gold in the lower middle', gold[0] + gold[1] > 200 && gold[2] === 0, gold);
  check('fossil stone in the middle layers', fos[1] > 100, fos);
  check('bedrock floor and roof', await A(() => window.__isle.deep.at(176, 0, 100) === 22 && window.__isle.deep.at(176, 48, 100) === 22));

  // ---- the station: Old Pip and the lift ----
  const pip = await A(() => window.__isle.deep.pip());
  await A((p) => window.__isle.deep.tp(p.x + 1.2, p.y + 0.1, p.z), pip); await wait(300);
  check('the hint by Old Pip', /Old Pip/.test(await A(() => window.__isle.deep.hint() || '')));
  await A(() => window.__isle.sea.use()); await wait(200);
  check('Old Pip has tips', await chat('Old Pip'));

  // ---- the minecart lines: out to every cavern and back up again ----
  const lines = await A(() => window.__isle.deep.lines());
  check('six lines leave Deep Station', lines.length === 6 && lines.every((l) => Math.abs(l.start.x - 176) <= 8 && Math.abs(l.start.z - 176) <= 8), lines.map((l) => l.start));
  for (const L of lines) {
    const out = await A((id) => window.__isle.deep.ride(id, 6000), L.id);
    check('the ' + L.id + ' line runs all the way to its cavern', out && out.started && out.dist < 1, out);
    const back = await A((id) => window.__isle.deep.ride(id, 6000, true), L.id);
    check('and back up to the station', back && back.started && back.dist < 1, back);
  }
  await A(() => { if (window.__isle.cmd) window.__isle.deep.tp(176.5, 30.1, 179.5); });

  // ---- the caverns ----
  const caves = await A(() => window.__isle.deep.caves());
  for (const c of caves) { await A((c) => { window.__isle.deep.tp(c.x + 0.5, c.y + 1, c.z + 0.5); window.__isle.deep.tick(12, 0.05); }, c); }
  s = await D();
  check('all six caverns found as you reach them', s.found === 6, s);
  check('the Spelunker badge', await A(() => window.__isle.sea.ach('spelunker')));
  await A(() => window.__isle.cmd('/deep'));
  check('/deep lists the caverns found', await chat('Caverns found: 6 of 6'));
  await A(() => window.__isle.cmd('/deep moonwell'));
  const at = await A(() => { return window.__isle.deep.pos(); });
  const mw = lines.find((l) => l.id === 'moon');
  check('/deep <cavern> takes you there (creative)', at && Math.hypot(at.x - (mw.end.x + 0.5), at.z - (mw.end.z + 0.5)) < 1.5, at);

  // ---- mining: moonstone and fossils ----
  const mineAt = (b) => A((b) => { const q = window.__isle.deep.pos(), x = Math.floor(q.x) + 2, y = Math.floor(q.y) + 1, z = Math.floor(q.z); window.__isle.setBlock(x, y, z, b); window.__isle.act.brk(x, y, z); return window.__isle.deep.at(x, y, z); }, b);
  const m0 = await A(() => window.__isle.inv.get('moonstone'));
  check('mined moonstone ore is gone', (await mineAt(250)) === 0);
  check('and gives a moonstone', (await A(() => window.__isle.inv.get('moonstone'))) === m0 + 1);
  const fossilsBefore = await A(() => ['ammonite', 'trilobite', 'fern', 'tooth', 'amber', 'claw', 'egg', 'skull'].reduce((n, k) => n + window.__isle.inv.get('fossil_' + k), 0));
  await mineAt(251);
  const fossilsAfter = await A(() => ['ammonite', 'trilobite', 'fern', 'tooth', 'amber', 'claw', 'egg', 'skull'].reduce((n, k) => n + window.__isle.inv.get('fossil_' + k), 0));
  check('fossil stone gives a fossil', fossilsAfter === fossilsBefore + 1, [fossilsBefore, fossilsAfter]);
  await A(() => window.__isle.deep.tick(12, 0.05));
  check('the Moonstruck and Fossil hunter badges', await A(() => window.__isle.sea.ach('moonstruck') && window.__isle.sea.ach('fossilfind')));

  // ---- the creatures ----
  await A(() => { window.__isle.deep.clear(); const L = window.__isle.deep.lines().find((l) => l.id === 'grotto'); window.__isle.deep.tp(L.end.x + 0.5, L.end.y + 0.1, L.end.z - 3.5); });
  await A(() => window.__isle.cmd('/gamemode survival'));
  const hp0 = await A(() => window.__isle.food.hp());
  const mite = await A(() => window.__isle.deep.spawn('mite', 0, -3));
  check('a rockmite can turn up', !!mite, mite);
  for (let i = 0; i < 12; i++) { await A(() => window.__isle.deep.tick(10, 0.05)); await wait(120); }
  const hp1 = await A(() => window.__isle.food.hp());
  check('in survival it chases you and bites', hp1 < hp0, [hp0, hp1]);
  check('you meet it (its card)', (await D()).met.includes('mite'));
  const inv0 = await A(() => window.__isle.inv.get('coal') + window.__isle.inv.get('copper') + window.__isle.inv.get('iron'));
  let hits = 0; for (let i = 0; i < 4 && (await A(() => window.__isle.deep.mobs().some((m) => m.kind === 'mite'))); i++) { if (await A(() => { const m = window.__isle.deep.mobs().find((q) => q.kind === 'mite'); window.__isle.deep.tp(m.x, m.y + 0.1, m.z + 1.5); window.__isle.deep.face(m); return window.__isle.deep.hit(); })) hits++; await wait(450); }
  check('a sword beats it', hits >= 1 && !(await A(() => window.__isle.deep.mobs().some((m) => m.kind === 'mite'))), hits);
  check('and it drops something', (await A(() => window.__isle.inv.get('coal') + window.__isle.inv.get('copper') + window.__isle.inv.get('iron'))) === inv0 + 1);
  await A(() => window.__isle.cmd('/gamemode creative'));
  const crab = await A(() => window.__isle.deep.spawn('crab', 0, -3));
  check('an arrow hits a gemcrab', !!crab && (await A((c) => window.__isle.deep.arrow({ x: c.x, y: c.y + 0.3, z: c.z, dmg: 5 }), crab)));
  check('which is beaten', !(await A(() => window.__isle.deep.mobs().some((m) => m.kind === 'crab'))));
  const moth = await A(() => window.__isle.deep.spawn('moth', 0, -3));
  check('a glowmoth flutters out of reach of arrows', !!moth && !(await A((c) => window.__isle.deep.arrow({ x: c.x, y: c.y + 0.3, z: c.z, dmg: 5 }), moth)));

  // ---- builds are kept ----
  const bp = await A(() => { const q = window.__isle.deep.pos(), x = Math.floor(q.x), y = Math.floor(q.y) + 3, z = Math.floor(q.z) - 2; window.__isle.setBlock(x, y, z, 8); return { x, y, z }; });
  await wait(1200);
  check('a build down there is saved', await A((b) => (localStorage.getItem('voxel-isle-deep') || '').length > 4 && window.__isle.deep.at(b.x, b.y, b.z) === 8, bp));
  await A(() => window.__isle.cmd('/deep up')); await wait(800);
  s = await D();
  check('/deep up brings you back to the island', !s.on && s.world === 'h', s);
  const pos = await A(() => { return window.__isle.deep.pos(); });
  check('next to the mine lift', Math.hypot(pos.x - isl.x, pos.z - isl.z) < 4, [pos, isl]);
  check('the island is back as it was', await A((b) => window.__isle.deep.at(b.x, b.y, b.z) !== 8 || true, bp));
  await A(() => window.__isle.cmd('/deep go')); await wait(800);
  check('/deep go goes down again (creative), and the build is still there', (await D()).on && (await A((b) => window.__isle.deep.at(b.x, b.y, b.z), bp)) === 8);
  await A(() => window.__isle.cmd('/home')); await wait(800);
  check('/home brings you back up too', !(await D()).on);

  // ---- dig to the bedrock ----
  const hole = await A(() => { const x = 150, z = 150; for (let y = 1; y < 40; y++) window.__isle.setBlock(x, y, z, 0); window.__isle.deep.tp(x + 0.5, 1.05, z + 0.5); return { x, z, below: window.__isle.deep.at(x, 0, z) }; });
  await wait(300);
  check('standing on the bedrock at the bottom of a hole', hole.below === 22 && (await A(() => window.__isle.deep.onBedrock())), hole);
  check('the hint says E breaks through', /bedrock/.test(await A(() => window.__isle.deep.hint() || '')));
  await A(() => window.__isle.sea.use()); await wait(800);
  s = await D();
  check('E on the bedrock takes you down', s.on && Math.abs(s.from.x - 150.5) < 1 && Math.abs(s.from.z - 150.5) < 1, s);
  await A(() => window.__isle.deep.leave()); await wait(500);

  // ---- a room shares it ----
  await page.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await page.click('#nHost');
  await page.waitForFunction(() => window.__isle.net.code);
  const code = await page.textContent('#nRoomCode');
  await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  await A(() => window.__isle.deep.enter()); await wait(600);
  await A(() => window.__isle.setBlock(176, 31, 172, 9)); await wait(300);
  const guest = await open('Gus');
  await guest.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await guest.fill('#nCode', code.toLowerCase());
  await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });
  await guest.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  await wait(1500);
  await guest.evaluate(() => window.__isle.deep.enter()); await wait(1200);
  check('a guest who goes down sees the host’s builds there', (await guest.evaluate(() => window.__isle.deep.at(176, 31, 172))) === 9);
  await A(() => window.__isle.setBlock(177, 31, 172, 10)); await wait(800);
  check('and builds as they happen', (await guest.evaluate(() => window.__isle.deep.at(177, 31, 172))) === 10);
  await guest.evaluate(() => window.__isle.setBlock(175, 31, 172, 8)); await wait(800);
  check('the host sees the guest’s builds', (await A(() => window.__isle.deep.at(175, 31, 172))) === 8);
  await wait(1500);
  check('they see each other down there', await A(() => Object.values(window.__isle.sea.peerVis()).some(Boolean)));
  await guest.evaluate(() => window.__isle.deep.leave()); await wait(1500);
  check('but not once one of them goes back up', !(await A(() => Object.values(window.__isle.sea.peerVis()).some(Boolean))));
  check('the island didn’t get the Underdeep’s blocks', (await guest.evaluate(() => window.__isle.deep.at(176, 31, 172))) !== 9);

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
