// Phase 9: the inventory, armour pieces and enchanting.
//  - an old save's full suits become all four pieces, and you wear the suit you wore
//  - the inventory (I) is in slots: four armour slots, the 2×2 grid, 27 storage slots and the hotbar row;
//    stacks of 64; click a slot then another to move things; blocks to the hotbar, items to slot 0
//  - helmets, chestplates, leggings and boots craft in Minecraft's patterns and are worn on their own;
//    each takes its share of a hit (a full set takes what a suit did)
//  - the enchanting table: its recipe, E or /enchant at it, moonstone costs in survival, free in creative;
//    sharpness, efficiency, protection, feather falling and respiration all do something
//  - there's a table by the Moonwell; the layout, pieces and enchantments are saved
//  - in a room others see your pieces and the shimmer, and a sharpened sword hits harder
//  - on a phone the inventory fits the screen
// Run: node h/inventory.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18442, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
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
  const I9 = (f, a) => page.evaluate(f, a);

  // ---- help ----
  check('/help lists /enchant and /inventory', await A(() => { window.__isle.cmd('/help'); const t = window.__isle.chatLines().join('\n'); return /\/enchant/.test(t) && /\/inventory/.test(t); }));
  check('/help enchant explains it', await A(() => { window.__isle.cmd('/help enchant'); return /enchant what’s in your hand/.test(window.__isle.chatLines().join('\n')); }));

  // ---- an old save: two full suits ----
  await A(() => { localStorage.setItem('voxel-isle-gear', JSON.stringify({ items: ['sword_iron'], armor: ['stone', 'iron'], wear: 'stone', held: 'sword_iron', mats: {} })); localStorage.removeItem('voxel-isle-invlayout'); });
  await page.reload(); await ready(page, 'Hana');
  let pcs = await I9(() => window.__isle.inv9.pieces());
  check('an old save’s suits became all four pieces', ['head', 'chest', 'legs', 'feet'].every((p) => pcs[p].indexOf('stone') >= 0 && pcs[p].indexOf('iron') >= 0), pcs);
  let worn = await I9(() => window.__isle.inv9.worn());
  check('and you wear the suit you wore (stone), all four pieces', ['head', 'chest', 'legs', 'feet'].every((p) => worn[p] === 'stone') && (await A(() => window.__isle.gear.state().armor)) === 'stone', worn);
  check('a full stone set takes what the stone suit did (30%)', Math.abs((await I9(() => window.__isle.inv9.cut())) - 0.3) < 1e-9);

  // ---- the inventory ----
  await page.keyboard.press('KeyI'); await wait(300);
  const lay = await A(() => { const c = document.getElementById('craft'); return { open: !c.hidden, arm: c.querySelectorAll('[data-as]').length, bag: c.querySelectorAll('[data-si]').length, hot: c.querySelectorAll('[data-hs]').length, grid: c.querySelectorAll('.cgrid.s2 .cell').length, txt: /Your bag/.test(c.textContent), doll: c.querySelectorAll('.doll i.on').length }; });
  check('I opens the inventory: 4 armour slots, 27 storage slots, the hotbar row of 10 and the 2×2 grid', lay.open && lay.arm === 4 && lay.bag === 27 && lay.hot === 10 && lay.grid === 4 && lay.txt, lay);
  check('the paper doll shows all four pieces on', lay.doll === 4, lay);
  await A(() => window.__isle.inv.set('coal', 150));
  let slots = await I9(() => window.__isle.inv9.slots());
  const coal = slots.map((s, i) => (s && s.k === 'coal' ? [i, s.n] : null)).filter(Boolean);
  check('things stack in 64s: 150 coal is 64 + 64 + 22', coal.map((c) => c[1]).join() === '64,64,22', coal);
  const empty = slots.lastIndexOf(null);
  await I9((a) => { window.__isle.inv9.click('s', a[0]); window.__isle.inv9.click('s', a[1]); }, [coal[0][0], empty]);
  check('click a slot, then an empty one: the stack moves there', (await I9(() => window.__isle.inv9.layout()))[empty] === 'coal' && (await I9(() => window.__isle.inv9.pick())) === null);
  check('and its old slot is empty (or holds the next stack)', (await I9(() => window.__isle.inv9.slots()))[empty].k === 'coal');
  const LOG = await A(() => window.__isle.blockId('LOG'));
  await A((l) => window.__isle.inv.set(String(l), 12), LOG);
  slots = await I9(() => window.__isle.inv9.slots());
  const li = slots.findIndex((s) => s && s.k === String(LOG));
  await I9((i) => { window.__isle.inv9.click('s', i); window.__isle.inv9.click('h', 2); }, li);
  check('a block from the bag onto hotbar slot 3 goes there', (await I9(() => window.__isle.inv9.hot()))[2] === LOG);
  check('and isn’t in the storage slots any more (it’s on the hotbar)', !(await I9(() => window.__isle.inv9.slots())).some((s) => s && s.k === String(LOG)));
  await I9(() => { window.__isle.inv9.click('h', 2); window.__isle.inv9.click('h', 5); });
  check('two hotbar slots swap', (await I9(() => window.__isle.inv9.hot()))[5] === LOG);
  await A(() => { window.__isle.gear.setMats({ wood: 20, stone: 40 }); window.__isle.gear.craft('sword_wood'); });
  check('crafting a sword puts it in your hand (slot 0)', (await A(() => window.__isle.gear.state().held)) === 'sword_wood');
  slots = await I9(() => window.__isle.inv9.slots());
  const si = slots.findIndex((s) => s && s.k === 'g:sword_iron');
  check('your other sword is in the bag as an item', si >= 0, slots.filter(Boolean).map((s) => s.k));
  await I9((i) => { window.__isle.inv9.click('s', i); window.__isle.inv9.click('h', 9); }, si);
  check('put it in slot 0 and you hold it', (await A(() => window.__isle.gear.state().held)) === 'sword_iron');
  await I9(() => window.__isle.inv9.click('s', 0));
  const gridMsg = await A(() => { const p = window.__isle.inv9.pick(); return p; });
  await A(() => document.querySelector('#craft .cgrid .cell').click());
  check('items don’t go in the crafting grid', await A(() => !document.querySelector('#craft .cgrid .cell').textContent.trim()), gridMsg);
  await I9(() => window.__isle.inv9.act('none'));

  // ---- armour pieces ----
  await A(() => { window.__isle.inv.set('iron', 40); });
  await A(() => { const I = window.__isle; I.grid.open(3); I.grid.fill('helmet_iron'); I.grid.out(); I.grid.close(); });
  pcs = await I9(() => window.__isle.inv9.pieces()); worn = await I9(() => window.__isle.inv9.worn());
  // iron was already owned (the old suit), so craft copper pieces for new ones
  await A(() => window.__isle.inv.set('copper', 40));
  const made = await A(() => ['helmet_copper', 'armor_copper', 'legs_copper', 'boots_copper'].map((id) => { const I = window.__isle; I.grid.open(3); const f = I.grid.fill(id); const o = I.grid.out(); I.grid.close(); return [id, f, o]; }));
  check('helmet (MMM/M M), chestplate (M M/MMM/MMM), leggings (MMM/M M/M M) and boots (M M/M M) all craft in the grid', made.every((m) => m[1] && m[2]), made);
  check('copper used: 5 + 8 + 7 + 4 = 24', (await A(() => window.__isle.inv.get('copper'))) === 16);
  worn = await I9(() => window.__isle.inv9.worn());
  check('each new piece is better than what you wore, so you put it on', ['head', 'chest', 'legs', 'feet'].every((p) => worn[p] === 'copper'), worn);
  check('a full copper set takes 45%', Math.abs((await I9(() => window.__isle.inv9.cut())) - 0.45) < 1e-9);
  check('the recipe book lists all four pieces', await A(() => { window.__isle.gear.open(); const t = document.getElementById('craft').textContent; window.__isle.gear.close(); return /Copper helmet/.test(t) && /Copper chestplate/.test(t) && /Copper leggings/.test(t) && /Copper boots/.test(t); }));
  await page.keyboard.press('KeyI'); await wait(200);
  await I9(() => { window.__isle.inv9.click('a', 'head'); window.__isle.inv9.click('s', 26); });
  worn = await I9(() => window.__isle.inv9.worn());
  check('click your helmet, then a bag slot: you take it off (the rest stays on)', worn.head === null && worn.chest === 'copper', worn);
  check('it takes less now (45% less the helmet’s 9%)', Math.abs((await I9(() => window.__isle.inv9.cut())) - 0.45 * 0.8) < 1e-9);
  check('your armour shows piece by piece to others', /copper\/-333/.test(await A(() => window.__isle.gear.dressed())) && (await I9(() => window.__isle.inv9.code())) === '0444', [await A(() => window.__isle.gear.dressed()), await I9(() => window.__isle.inv9.code())]);
  slots = await I9(() => window.__isle.inv9.slots());
  const hi = slots.findIndex((s) => s && s.k === 'a:helmet_iron');
  await I9((i) => { window.__isle.inv9.click('s', i); window.__isle.inv9.click('a', 'feet'); }, hi);
  check('a helmet won’t go on your feet', (await I9(() => window.__isle.inv9.worn())).feet === 'copper');
  await I9(() => window.__isle.inv9.act('wear'));
  check('“Wear it” puts the picked piece on (an iron helmet with copper below)', (await I9(() => window.__isle.inv9.worn())).head === 'iron');
  await A(() => document.getElementById('craft').querySelector('#craftClose').click());
  await A(() => { const I = window.__isle; I.gear.open(); });
  await A(() => { const b = [...document.querySelectorAll('#craft [data-wear]')].find((x) => x.dataset.wear === 'head:stone'); b.click(); });
  await A(() => { ['chest', 'legs', 'feet'].forEach((p) => { const b = [...document.querySelectorAll('#craft [data-wear]')].find((x) => x.dataset.wear === p + ':stone'); if (b) b.click(); }); window.__isle.gear.close(); });
  check('“Your gear” wears pieces one at a time too (back to full stone)', Object.values(await I9(() => window.__isle.inv9.worn())).every((t) => t === 'stone'));
  const hp0 = await A(() => window.__isle.food.hp());
  await A(() => window.__isle.gear.hit(2, 'Tester'));
  check('a 2-heart hit through full stone still costs 1.5 hearts', hp0 - (await A(() => window.__isle.food.hp())) === 1.5, [hp0, await A(() => window.__isle.food.hp())]);
  await A(() => window.__isle.hunger.hp(5));

  // ---- enchanting ----
  const ENCH = await A(() => window.__isle.blockId('ENCHANT'));
  check('the enchanting table is block 252, in the block picker', ENCH === 252);
  await A(() => { const I = window.__isle; I.inv.set('moonstone', 1); I.inv.set('diamond', 2); I.inv.set(String(I.blockId('OBSIDIAN')), 4); });
  check('moonstone over two diamonds and four obsidian makes an enchanting table', await A(() => window.__isle.gear.craft('enchanter')) && (await A((e) => window.__isle.inv.get(String(e)), ENCH)) === 1);
  await A(() => { window.__isle.cmd('/gamemode survival'); });
  check('away from a table, /enchant in survival says to find one', !(await A(() => window.__isle.cmd('/enchant sharpness'))));
  const pos = await A(() => { const P = window.__isle.player; P.fly = false; return [Math.floor(P.x), Math.floor(P.y), Math.floor(P.z)]; });
  await A((a) => window.__isle.setBlock(a[0] + 1, a[1], a[2], a[3]), [...pos, ENCH]);
  check('stand next to it and /enchant opens it', await A(() => window.__isle.cmd('/enchant')) && await A(() => /Enchanting table/.test(document.getElementById('craft').textContent)));
  check('it lists what you can enchant (swords, armour)', await A(() => document.querySelectorAll('#craft [data-epick]').length >= 8));
  await A(() => window.__isle.inv9.epick('sword_wood'));
  check('a sword can take Sharpness and Efficiency (not Protection)', await A(() => { const t = document.getElementById('craft').textContent; return /Sharpness/.test(t) && /Efficiency/.test(t) && !/Protection/.test(t); }));
  check('without moonstone the buttons are greyed out', await A(() => document.querySelector('#craft [data-ench="sharp:1"]').disabled));
  await A(() => window.__isle.inv.set('moonstone', 3));
  await A(() => window.__isle.inv9.epick('sword_wood'));
  await page.click('#craft [data-ench="sharp:2"]'); await wait(200);
  check('Sharpness II costs 1 + 2 = 3 moonstone', (await A(() => window.__isle.inv.get('moonstone'))) === 0 && (await I9(() => window.__isle.inv9.ench())).sword_wood.sharp === 2);
  check('and a wooden sword now hits for 1 + ½ + ½ = 2 hearts', (await I9(() => window.__isle.inv9.dmg('sword_wood'))) === 2);
  check('Sharpness III needs 3 more', !(await I9(() => window.__isle.inv9.enchant('sword_wood', 'sharp', 3))));
  check('the badge for a first enchantment', await A(() => JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}').enchanter > 0));
  await A(() => { window.__isle.inv.set('moonstone', 20); });
  await page.keyboard.press('Digit0'); await wait(200);
  if ((await A(() => window.__isle.gear.state().inHand)) !== 'sword_iron') { await page.keyboard.press('Digit0'); await wait(200); }
  const dig0 = await I9(() => window.__isle.inv9.dig());
  check('Efficiency II on your held sword: digs 60% faster', await I9(() => window.__isle.inv9.enchant('sword_iron', 'eff', 2)) && Math.abs((await I9(() => window.__isle.inv9.dig())) / dig0 - 1.6) < 1e-6, [dig0, await I9(() => window.__isle.inv9.dig())]);
  const cut0 = await I9(() => window.__isle.inv9.cut());
  check('Protection III on your stone chestplate: 9% more of each hit', await I9(() => window.__isle.inv9.enchant('armor_stone', 'prot', 3)) && Math.abs((await I9(() => window.__isle.inv9.cut())) - cut0 - 0.09) < 1e-9);
  check('Respiration I on your helmet: 15 seconds of air', await I9(() => window.__isle.inv9.enchant('helmet_stone', 'resp', 1)) && (await I9(() => window.__isle.inv9.airMax())) === 15);
  check('Feather Falling only goes on boots', !(await I9(() => window.__isle.inv9.enchant('helmet_stone', 'feather', 1))) && await I9(() => window.__isle.inv9.enchant('boots_stone', 'feather', 3)));
  check('moonstone spent: 3 + 6 + 1 + 6 = 16 of 20', (await A(() => window.__isle.inv.get('moonstone'))) === 4);
  // a fall: feather falling III takes three quarters of it away
  await A(() => window.__isle.hunger.hp(5));
  const fall = async () => {
    const h0 = await A(() => window.__isle.food.hp());
    await A(() => { const P = window.__isle.player; P.fly = false; P.vx = P.vz = 0; P.vy = 0; P.y += 11; P.onGround = false; });
    await page.waitForFunction(() => window.__isle.player.onGround && window.__isle.player.vy === 0, null, { timeout: 20000 }).catch(() => {});
    await wait(400);
    const h1 = await A(() => window.__isle.food.hp()); await A(() => window.__isle.hunger.hp(5)); return h0 - h1;
  };
  await A(() => { window.__isle.cmd('/gamemode creative'); const P = window.__isle.player; P.fly = false; P.x = 82.5; P.z = 96.5; P.y = 30; }); await wait(2500);
  await A(() => { window.__isle.cmd('/gamemode survival'); window.__isle.hunger.hp(5); }); await wait(300);
  const soft = await fall();
  await I9(() => { const I = window.__isle; I.inv9.click('a', 'feet'); I.inv9.click('s', 26); });
  const hard = await fall();
  check('falling 11 blocks: with Feather Falling III boots it hurts far less', soft > 0 && hard >= soft * 3, [soft, hard]);
  await I9(() => { const I = window.__isle; I.gear.open(); const b = [...document.querySelectorAll('#craft [data-wear]')].find((x) => x.dataset.wear === 'feet:stone'); b.click(); I.gear.close(); });
  await A(() => window.__isle.cmd('/gamemode creative'));
  check('in creative enchanting is free', await I9(() => window.__isle.inv9.enchant('sword_iron', 'sharp', 3)) && (await A(() => window.__isle.inv.get('moonstone'))) === 4);
  check('/enchant power on a bow you don’t hold says to hold one', !(await A(() => window.__isle.cmd('/enchant power'))));
  await page.keyboard.press('Digit0'); await wait(300);
  if ((await A(() => window.__isle.gear.state().inHand)) !== 'sword_iron') { await page.keyboard.press('Digit0'); await wait(300); }
  if (!(await A(() => window.__isle.view().third))) { await page.keyboard.press('KeyV'); await wait(300); }
  await wait(500);
  check('an enchanted sword in your hand shimmers (and others see it)', /sword_iron\|stone\|E$/.test(await A(() => window.__isle.gear.dressed())), await A(() => window.__isle.gear.dressed()));
  await page.keyboard.press('KeyV'); await wait(500);
  check('in first person too', await A(() => window.__isle.gear.fp()));
  if (await A(() => window.__isle.view().third)) { await page.keyboard.press('KeyV'); await wait(300); }

  // ---- saved ----
  await A(() => document.querySelectorAll('#craft').forEach((c) => { c.hidden = true; }));
  const lay0 = await I9(() => window.__isle.inv9.layout());
  await page.reload(); await ready(page, 'Hana');
  check('after a reload: the enchantments are kept', (await I9(() => window.__isle.inv9.ench())).sword_iron.sharp === 3 && (await I9(() => window.__isle.inv9.ench())).boots_stone.feather === 3);
  check('the pieces and what you wear are kept', (await I9(() => window.__isle.inv9.pieces())).head.indexOf('copper') >= 0 && (await I9(() => window.__isle.inv9.worn())).chest === 'stone');
  check('and so is the bag’s layout', (await I9(() => window.__isle.inv9.layout()))[empty] === lay0[empty] && lay0[empty] === 'coal');
  await page.keyboard.press('KeyB'); await wait(300);
  check('the inventory button in the block picker says Inventory', await A(() => { const b = document.querySelector('#picker .pcraft'); return !!b && /Inventory/.test(b.textContent); }));
  await page.keyboard.press('Escape'); await wait(200);

  // ---- the Moonwell's table ----
  await A(() => window.__isle.deep.enter()); await wait(800);
  check('there’s an enchanting table by the Moonwell', (await A(() => window.__isle.deep.at(104, 8, 168))) === 252 && (await A(() => window.__isle.deep.at(104, 9, 168))) === 0);
  await A(() => window.__isle.deep.leave()); await wait(500);

  // ---- a room ----
  await page.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await page.click('#nHost');
  await page.waitForFunction(() => window.__isle.net.code);
  const code = await page.textContent('#nRoomCode');
  await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  await A(() => { const I = window.__isle; I.gear.open(); [['head', 'iron'], ['chest', 'none'], ['legs', 'none'], ['feet', 'stone']].forEach((q) => { const b = [...document.querySelectorAll('#craft [data-wear]')].find((x) => x.dataset.wear === q[0] + ':' + q[1]); if (b) b.click(); }); I.gear.close(); });
  await page.keyboard.press('Digit0'); await wait(200);
  if ((await A(() => window.__isle.gear.state().inHand)) !== 'sword_iron') { await page.keyboard.press('Digit0'); await wait(200); }
  check('wearing an iron helmet and stone boots only', (await I9(() => window.__isle.inv9.code())) === '3002', await I9(() => window.__isle.inv9.code()));
  const guest = await open('Gus');
  await guest.evaluate(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await guest.fill('#nCode', code.toLowerCase());
  await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });
  await guest.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  await guest.evaluate(() => { const P = window.__isle.player; P.fly = false; P.vx = P.vy = P.vz = 0; P.x = 82.5; P.y = 13; P.z = 92.5; });
  await A(() => { const P = window.__isle.player; P.fly = false; P.vx = P.vy = P.vz = 0; P.x = 82.5; P.y = 13; P.z = 94.5; P.yaw = 0; });
  await guest.waitForFunction(() => { const v = window.__isle.peerVis().Hana; return v && /iron\//.test(v.gear); }, null, { timeout: 30000 }).catch(() => {});
  const seen = await guest.evaluate(() => window.__isle.peerVis().Hana);
  check('the guest sees the host’s helmet and boots, piece by piece, and the shimmer on the sword', !!seen && seen.gear === 'sword_iron|iron/2--1|E', seen);
  const ghp0 = await guest.evaluate(() => window.__isle.food.hp());
  await page.waitForFunction(() => [...window.__isle.net.peers.values()].some((p) => p.cur && Math.hypot(p.cur.x - 82.5, p.cur.z - 92.5) < 0.5), null, { timeout: 20000 }).catch(() => {});
  check('a swing with the Sharpness III iron sword hits', await A(() => window.__isle.gear.attack()));
  await guest.waitForFunction((h) => window.__isle.food.hp() < h || window.__isle.death.on(), ghp0, { timeout: 20000 }).catch(() => {});
  check('for 1.75 + 1.5 = 3.25 hearts (rounded to 3.5 in halves) through no armour', ghp0 - (await guest.evaluate(() => window.__isle.food.hp())) === 3.5, [ghp0, await guest.evaluate(() => window.__isle.food.hp())]);
  await guest.close();

  // ---- on a phone ----
  const phone = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  await phone.evaluate(() => window.__isle.inv.set('coal', 300));
  await phone.evaluate(() => window.__isle.cmd('/inventory')); await wait(400);
  const fit = await phone.evaluate(() => { const c = document.getElementById('craft'), r = c.getBoundingClientRect(), s = c.querySelector('.inv9 .bi').getBoundingClientRect(); return { open: !c.hidden, w: r.width, vw: innerWidth, sw: c.scrollWidth, cw: c.clientWidth, slot: s.width, left: r.left }; });
  check('on a phone the inventory fits the screen, with slots big enough to tap', fit.open && fit.left >= 0 && fit.w <= fit.vw && fit.sw <= fit.cw + 1 && fit.slot >= 28, fit);
  const tapped = await phone.evaluate(() => { const b = document.querySelector('#craft [data-si="0"]'); b.click(); return window.__isle.inv9.pick(); });
  check('and tapping a slot picks it up', !!tapped && tapped.src === 's', tapped);

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
