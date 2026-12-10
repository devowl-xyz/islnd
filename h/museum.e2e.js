// Phase 10: the Island Museum.
//  - a marble museum near the meadow; E at its doors goes in (a world of its own, high in the open air)
//  - Quill the curator in the rotunda takes fish, fossils, shards and rare blocks; each fills its spot in one of
//    four halls (the Aquarium, Fossil Hall, the Hall of Shards, Rare Blocks), pays coins and counts for badges
//  - a fish needs to be in your fish book, plus one raw fish; the Fish Book lives on a lectern in the Aquarium
//  - shards turn up now and then mining special blocks
//  - nothing can be built or broken in the museum; the door goes back out to where you came in
//  - what you've given is saved; in a room everyone hears what you donate, and only those inside see you there
//  - on a phone Quill's panel fits the screen
// Run: node h/museum.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18443, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ready = async (page, name) => {
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  };
  const open = async (name, opts) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1000, height: 640 } }, opts || {}));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await ready(page, name);
    return page;
  };
  const page = await open('Hana');
  const A = (f, a) => page.evaluate(f, a);

  // ---- help ----
  check('/help lists /museum', await A(() => { window.__isle.cmd('/help'); return /\/museum/.test(window.__isle.chatLines().join('\n')); }));
  check('/help museum explains it', await A(() => { window.__isle.cmd('/help museum'); return /Island Museum/.test(window.__isle.chatLines().join('\n')); }));
  check('the help panel has the Island Museum', await A(() => /The Island Museum/.test(document.body.innerHTML)));

  // ---- a fish in the book (an old fish book save) ----
  await A(() => { localStorage.setItem('voxel-isle-fish', JSON.stringify({ sprat: 2, koi: 1 })); localStorage.removeItem('voxel-isle-museum'); localStorage.setItem('voxel-isle-mode', 'survival'); });
  await page.reload(); await ready(page, 'Hana');
  await wait(800);

  // ---- the museum on the island ----
  const isl = await A(() => window.__isle.mus.isl());
  check('the museum stands on the island, near the meadow', !!isl && Math.hypot(isl.x - 80, isl.z - 92) < 70, isl);
  check('its front is drawn', await A(() => window.__isle.mus.facade()));
  const ex = await A(() => window.__isle.mus.ex());
  check('forty exhibits in four halls: 12 fish, 8 fossils, 8 shards, 12 rare blocks', ex.length === 40 && ['fish', 'fossil', 'shard', 'block'].map((h) => ex.filter((e) => e.hall === h).length).join() === '12,8,8,12', ex.length);
  check('every exhibit has its own spot', new Set(ex.map((e) => e.x + ',' + e.z)).size === 40);
  check('/museum says where it is and how full it is (0 of 40)', await A(() => { window.__isle.cmd('/museum'); const t = window.__isle.chatLines().join('\n'); window.__isle.mus.close(); return /0 of 40/.test(t) && /blocks away/.test(t); }));
  check('in survival /museum go says to walk there', await A(() => { window.__isle.cmd('/museum go'); return !window.__isle.mus.state().on && /Walk to the museum/.test(window.__isle.chatLines().join('\n')); }));
  await A((d) => { const P = window.__isle.player; P.fly = false; P.vx = P.vy = P.vz = 0; P.x = d.x; P.y = d.y + 0.2; P.z = d.z; }, isl.door);
  await wait(400);
  check('at its doors: E to go in', await A(() => window.__isle.mus.near() && /Island Museum/.test(window.__isle.mus.hint() || '')), await A(() => window.__isle.mus.hint()));
  const before = await A(() => { const v = window.__isle.mus; return [v.at(80, 12, 92), v.at(60, 11, 60), v.at(100, 12, 100)]; });
  await page.keyboard.press('KeyE'); await wait(900);
  let st = await A(() => window.__isle.mus.state());
  check('E goes in', st.on && st.visits === 1, st);
  check('the Museum-goer badge', await A(() => window.__isle.sea.ach('museumgoer')));
  const sp = await A(() => window.__isle.mus.spots());
  check('you stand on the marble just inside the door', await A((s) => { const v = window.__isle.mus, P = window.__isle.player; return v.at(Math.floor(P.x), s.FY, Math.floor(P.z)) !== 0 && v.at(Math.floor(P.x), s.FY + 1, Math.floor(P.z)) === 0 && v.at(Math.floor(P.x), s.FY + 2, Math.floor(P.z)) === 0; }, sp));
  check('the halls have walls, a roof and a door through the south wall', await A((s) => { const g = window.__isle.mus.at, M = window.__isle.blockId('MARBLE'); return g(s.cx - 31, s.FY + 3, s.cz) === M && g(s.cx, s.FY + 9, s.cz + 20) !== 0 && g(s.cx, s.FY + 2, s.cz + 31) === 0; }, sp));
  check('the Aquarium’s tanks hold water behind glass', await A((s) => { const g = window.__isle.mus.at, I = window.__isle; return g(s.cx - 14, s.FY + 3, s.cz - 4) === I.blockId('WATER') && g(s.cx - 14, s.FY + 3, s.cz - 3) === I.blockId('GLASS'); }, sp));
  check('nothing is in the halls yet: every spot has a "? ? ?"', (await A(() => window.__isle.mus.models())).length === 0);
  check('you can’t build in the museum', await A((s) => { const I = window.__isle; const ok = I.setBlock(s.cx + 3, s.FY + 1, s.cz + 20, I.blockId('STONE')); return ok === false && I.mus.at(s.cx + 3, s.FY + 1, s.cz + 20) === 0; }, sp));

  // ---- Quill ----
  await A((s) => window.__isle.mus.tp(s.quill.x, s.quill.z + 1.6, Math.PI), sp); await wait(300);
  check('Quill the curator is in the rotunda', /Quill/.test(await A(() => window.__isle.mus.hint() || '')), await A(() => window.__isle.mus.hint()));
  await page.keyboard.press('KeyE'); await wait(400);
  let pan = await A(() => { const el = document.getElementById('musp'); return { open: !!el && !el.hidden, tiles: el ? el.querySelectorAll('.sitem').length : 0, give: el ? el.querySelectorAll('[data-don]').length : 0, txt: el ? el.textContent : '' }; });
  check('E opens Quill’s panel: 40 exhibits, 0 of 40, nothing to give yet', pan.open && pan.tiles === 40 && pan.give === 0 && /0 of 40/.test(pan.txt), pan);
  await page.keyboard.press('Escape'); await wait(200);
  check('Esc shuts it', await A(() => !window.__isle.mus.state().open));

  // ---- donating ----
  await A(() => { const I = window.__isle; I.inv.set('fossil_ammonite', 1); I.inv.set('fossil_trilobite', 2); I.inv.set('shard_moon', 1); I.inv.set('25', 3); I.inv.set('fish', 1); });
  const c0 = await A(() => window.__isle.shop.coins());
  await page.keyboard.press('KeyE'); await wait(300);
  pan = await A(() => { const el = document.getElementById('musp'); return { give: el.querySelectorAll('[data-don]').length, all: !!el.querySelector('[data-all]'), txt: el.textContent }; });
  check('with a fossil, a shard, gold and a raw fish (with a sprat and a koi in the book), Quill offers 6 things', pan.give === 6 && pan.all, pan);
  await A(() => document.querySelector('#musp [data-don="fossil_ammonite"]').click()); await wait(200);
  check('Donate gives the ammonite: it goes into Fossil Hall', await A(() => window.__isle.mus.state().d.fossil_ammonite > 0 && window.__isle.inv.get('fossil_ammonite') === 0));
  check('for 15 coins', (await A(() => window.__isle.shop.coins())) - c0 === 15, (await A(() => window.__isle.shop.coins())) - c0);
  check('and the Patron badge', await A(() => window.__isle.sea.ach('patron')));
  await A(() => document.querySelector('#musp [data-all]').click()); await wait(300);
  st = await A(() => window.__isle.mus.state());
  check('Donate all gives the trilobite, moon shard, gold and the sprat (and not the koi: only one raw fish)', st.n === 5 && st.d.fossil_trilobite && st.d.shard_moon && st.d.block_gold && (st.d.fish_sprat || st.d.fish_koi) && !(st.d.fish_sprat && st.d.fish_koi), st);
  check('using up one of each (a trilobite and two gold left over)', await A(() => { const I = window.__isle; return I.inv.get('fossil_trilobite') === 1 && I.inv.get('25') === 2 && I.inv.get('shard_moon') === 0 && I.inv.get('fish') === 0; }));
  check('coins: 15 + 15 + 20 + 10 + a fish (5 or 40)', [65, 100].includes((await A(() => window.__isle.shop.coins())) - c0), (await A(() => window.__isle.shop.coins())) - c0);
  check('a second trilobite isn’t wanted', await A(() => window.__isle.mus.donate('fossil_trilobite') === false));
  await page.keyboard.press('Escape'); await wait(300);
  const mods = await A(() => window.__isle.mus.models());
  check('the halls fill: the fossils and the shard are on show', ['fossil_ammonite', 'fossil_trilobite', 'shard_moon'].every((k) => mods.includes(k)), mods);
  check('a fish swims in its tank', (await A(() => window.__isle.mus.fishSwim())) === 1);
  const gold = ex.find((e) => e.id === 'block_gold');
  check('and the gold block stands on its plinth', (await A((g) => window.__isle.mus.at(g.x, 54, g.z), gold)) === 25);

  // ---- E at an empty spot ----
  const egg = ex.find((e) => e.id === 'fossil_egg');
  await A((e) => window.__isle.mus.tp(e.x + 0.5, e.z + 1.6, Math.PI), egg); await wait(200);
  check('at an empty spot: what goes there and how to find it', /empty spot/i.test(await A(() => window.__isle.mus.hint() || '')), await A(() => window.__isle.mus.hint()));
  await A(() => window.__isle.inv.set('fossil_egg', 1)); await wait(100);
  check('with the egg in your bag, E there donates it', /Donate your/.test(await A(() => window.__isle.mus.hint() || '')) && await A(() => window.__isle.mus.use() && window.__isle.mus.state().d.fossil_egg > 0));
  check('E at a full spot tells you about it', await A(() => { window.__isle.mus.use(); return /never hatched/.test(window.__isle.chatLines().join('\n') + document.body.textContent); }));

  // ---- the Fish Book ----
  await A((s) => window.__isle.mus.tp(s.book.x + 1.2, s.book.z, -Math.PI / 2), sp); await wait(200);
  check('the Fish Book is on its lectern at the end of the Aquarium', /Fish Book/.test(await A(() => window.__isle.mus.hint() || '')));
  await A(() => window.__isle.mus.use()); await wait(200);
  const bk = await A(() => { const el = document.getElementById('musp'); return { open: !el.hidden, txt: el.textContent, n: el.querySelectorAll('.sitem').length }; });
  check('E opens it: 12 fish, 2 caught, one in its tank', bk.open && bk.n === 12 && /2 of 12 caught/.test(bk.txt) && /1 in the tanks/.test(bk.txt), bk);
  await A(() => window.__isle.mus.close());

  // ---- shards ----
  check('ink blocks give ink shards now and then', await A(() => { const I = window.__isle; let n = 0; for (let k = 0; k < 120; k++)if (I.mus.shard(I.blockId('INK')))n++; return n > 5 && n < 45 && I.inv.get('shard_ink') === n; }));
  check('plain stone never does', await A(() => { const I = window.__isle; for (let k = 0; k < 200; k++)if (I.mus.shard(I.blockId('STONE')))return false; return true; }));

  // ---- out again ----
  await A((s) => window.__isle.mus.tp(s.door.x, s.door.z - 1.5, 0), sp); await wait(200);
  check('the door: E to go back out', /Back out/.test(await A(() => window.__isle.mus.hint() || '')));
  await page.keyboard.press('KeyE'); await wait(900);
  st = await A(() => window.__isle.mus.state());
  const out = await A(() => { const P = window.__isle.player; return { x: P.x, z: P.z }; });
  check('E takes you back out, in front of the museum', !st.on && Math.hypot(out.x - isl.door.x, out.z - isl.door.z) < 2.5, [st.on, out, isl.door]);
  check('and the island is just as it was', JSON.stringify(await A(() => { const v = window.__isle.mus; return [v.at(80, 12, 92), v.at(60, 11, 60), v.at(100, 12, 100)]; })) === JSON.stringify(before));
  check('you can build on the island again', await A(() => { const I = window.__isle, P = I.player, x = Math.floor(P.x) + 3, z = Math.floor(P.z) + 3, y = 40; const ok = I.setBlock(x, y, z, I.blockId('STONE')); if (ok) I.setBlock(x, y, z, 0); return ok; }));

  // ---- saved ----
  await page.reload(); await ready(page, 'Hana'); await wait(500);
  st = await A(() => window.__isle.mus.state());
  check('what you gave is saved (6 of 40)', st.n === 6 && st.visits === 1, st);
  await A(() => window.__isle.cmd('/gamemode creative')); await A(() => window.__isle.cmd('/museum go')); await wait(900);
  check('in creative /museum go takes you in', await A(() => window.__isle.mus.state().on));
  check('and the exhibits are all still there', (await A(() => window.__isle.mus.models())).length === 5 && (await A((g) => window.__isle.mus.at(g.x, 54, g.z), gold)) === 25, await A(() => window.__isle.mus.models()));
  check('/museum leave comes back out', await A(() => { window.__isle.cmd('/museum leave'); return !window.__isle.mus.state().on; }));

  // ---- the whole museum ----
  await A(() => {
    const I = window.__isle; localStorage.setItem('voxel-isle-fish', JSON.stringify({ sprat: 1, perch: 1, cod: 1, mackerel: 1, puffer: 1, crab: 1, eel: 1, ice: 1, angel: 1, clown: 1, koi: 1, whale: 1 }));
  });
  await page.reload(); await ready(page, 'Hana'); await wait(500);
  await A(() => { const I = window.__isle; I.mus.ex().forEach((e) => { if (e.hall !== 'fish') I.inv.set(e.need, (I.inv.get(e.need) || 0) + 1); }); I.inv.set('fish', 12); });
  await A(() => window.__isle.cmd('/museum go')); await wait(900);
  await A(() => window.__isle.mus.all()); await wait(300);
  st = await A(() => window.__isle.mus.state());
  check('give everything: 40 of 40', st.n === 40, st.n);
  check('the badges for each hall and the Curator badge', await A(() => ['aquarist', 'fossilhall', 'shardhall', 'rarehall', 'curator'].every((k) => window.__isle.sea.ach(k))));
  check('twelve fish swim in the Aquarium', (await A(() => window.__isle.mus.fishSwim())) === 12);
  await A(() => window.__isle.mus.leave()); await wait(500);

  // ---- a room ----
  await page.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await page.click('#nHost');
  await page.waitForFunction(() => window.__isle.net.code);
  const code = await page.textContent('#nRoomCode');
  await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  const guest = await open('Gus');
  await guest.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await guest.fill('#nCode', code.toLowerCase());
  await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });
  await guest.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  await guest.evaluate(() => { const P = window.__isle.player; P.fly = false; P.vx = P.vy = P.vz = 0; P.x = 82.5; P.y = 13; P.z = 92.5; });
  await A(() => { const P = window.__isle.player; P.fly = false; P.vx = P.vy = P.vz = 0; P.x = 82.5; P.y = 13; P.z = 95.5; });
  await guest.waitForFunction(() => { const v = window.__isle.peerVis().Hana; return v && v.av; }, null, { timeout: 30000 }).catch(() => {});
  check('in a room the guest sees the host on the island', !!(await guest.evaluate(() => (window.__isle.peerVis().Hana || {}).av)));
  await A(() => window.__isle.mus.enter()); await wait(1500);
  await guest.waitForFunction(() => { const v = window.__isle.peerVis().Hana; return v && !v.av; }, null, { timeout: 15000 }).catch(() => {});
  check('when the host goes into the museum, the guest on the island no longer sees them', !(await guest.evaluate(() => (window.__isle.peerVis().Hana || {}).av)));
  await guest.evaluate(() => window.__isle.mus.enter()); await wait(1200);
  await guest.evaluate((s) => window.__isle.mus.tp(s.quill.x + 2, s.quill.z + 2), sp);
  await A((s) => window.__isle.mus.tp(s.quill.x - 2, s.quill.z + 2), sp);
  await guest.waitForFunction(() => { const v = window.__isle.peerVis().Hana; return v && v.av; }, null, { timeout: 15000 }).catch(() => {});
  check('when the guest goes in too, they see each other', !!(await guest.evaluate(() => (window.__isle.peerVis().Hana || {}).av)));
  check('each player has their own museum: the guest’s is empty', (await guest.evaluate(() => window.__isle.mus.state().n)) === 0);
  await guest.evaluate(() => { window.__isle.inv.set('fossil_amber', 1); window.__isle.mus.donate('fossil_amber'); });
  await page.waitForFunction(() => /Gus gave the museum the amber/i.test(document.body.textContent + window.__isle.chatLines().join('\n')), null, { timeout: 10000 }).catch(() => {});
  check('when the guest donates, the host hears about it', await A(() => /Gus gave the museum the amber/i.test(document.body.textContent + window.__isle.chatLines().join('\n'))));
  check('and the guest can’t build in the museum either', await guest.evaluate((s) => window.__isle.setBlock(s.cx + 3, s.FY + 1, s.cz + 20, 3) === false, sp));
  await guest.close();
  await A(() => window.__isle.mus.leave());

  // ---- on a phone ----
  const phone = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  await phone.evaluate(() => window.__isle.cmd('/gamemode creative'));
  await phone.evaluate(() => window.__isle.cmd('/museum go')); await wait(900);
  const psp = await phone.evaluate(() => window.__isle.mus.spots());
  await phone.evaluate((s) => window.__isle.mus.tp(s.quill.x, s.quill.z + 1.6, Math.PI), psp); await wait(300);
  check('on a phone the hint shows to talk to Quill', /Quill/.test(await phone.evaluate(() => window.__isle.mus.hint() || '')));
  await phone.evaluate(() => window.__isle.mus.use()); await wait(300);
  const fit = await phone.evaluate(() => { const c = document.getElementById('musp'), r = c.getBoundingClientRect(); return { open: !c.hidden, w: r.width, vw: innerWidth, sw: c.scrollWidth, cw: c.clientWidth, left: r.left, close: !!c.querySelector('#muspClose') }; });
  check('and the panel opens with the use button and fits the screen', fit.open && fit.left >= 0 && fit.w <= fit.vw && fit.sw <= fit.cw + 1 && fit.close, fit);
  await phone.evaluate(() => document.getElementById('muspClose').click());
  check('✕ shuts it', await phone.evaluate(() => document.getElementById('musp').hidden));

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
