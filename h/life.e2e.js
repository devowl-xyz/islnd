// Phase 5: Island life, in real browser pages with the game server.
//  - farming: a hoe tills grass, seeds go on soil, crops grow in four stages (season, rain, the watering can),
//    pigeons peck unguarded crops and keep off near a scarecrow, a ripe crop gives its harvest
//  - the stove: dishes and their buffs
//  - the night market: a stall, a night-owl buyer, another player buying, dawn packing up
//  - the dock noticeboard: three jobs a day, deliveries, a streak
//  - houses: furniture, the guestbook, the bed as your house, /visit
//  - all of it kept after a reload and shared in a room; /help entries
// Run: node h/life.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18195, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ready = async (page, name) => {
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true));
    await page.fill('#nName', name);
  };
  const open = async (name, ctx) => {
    ctx = ctx || await browser.newContext({ viewport: { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await ready(page, name);
    return page;
  };
  const E = (p, f, a) => p.evaluate(f, a);
  const ann = await open('Ann');
  const I = await E(ann, () => window.__isle.life.ids());
  // a plot on the meadow at y 40
  const Y = 40, X = 60, Z = 60;
  await E(ann, ([X, Y, Z, I]) => { const S = window.__isle; S.gm.set('creative'); S.player.fly = true;
    for (let x = X - 3; x <= X + 14; x++) for (let z = Z - 3; z <= Z + 14; z++) { S.setBlock(x, Y - 1, z, I.stone); S.setBlock(x, Y, z, I.grass); for (let h = 1; h < 5; h++) S.setBlock(x, Y + h, z, 0); }
    S.sea.tp(X + 0.5, Y + 2, Z - 2.5); }, [X, Y, Z, I]);

  /* ---- farming ---- */
  await E(ann, () => window.__isle.cmd('/farm'));
  check('/farm gives a creative starter kit', await E(ann, () => window.__isle.inv.get('seed_wheat') >= 8 && window.__isle.inv.get('seed_star') >= 8));
  const L = (f, a) => E(ann, f, a);
  check('a hoe in hand', (await L(() => window.__isle.life.give('hoe'))) === 'hoe');
  check('the hoe tills grass into soil', await L(([x, y, z, I]) => { const l = window.__isle.life; l.hand(l.target(x, y, z)); return window.__isle.get(x, y, z) === I.soil; }, [X, Y, Z, I]));
  check('and dirt too', await L(([x, y, z, I]) => { const S = window.__isle, l = S.life; S.setBlock(x, y, z, I.dirt); l.hand(l.target(x, y, z)); return S.get(x, y, z) === I.soil; }, [X + 1, Y, Z, I]));
  check('not with a block on top', await L(([x, y, z, I]) => { const S = window.__isle, l = S.life; S.setBlock(x, y + 1, z, I.stone); l.hand(l.target(x, y, z)); const r = S.get(x, y, z) === I.grass; S.setBlock(x, y + 1, z, 0); return r; }, [X + 2, Y, Z, I]));
  // till a row of 6 for every crop, two rows
  await L(([X, Y, Z]) => { const l = window.__isle.life; for (let x = X; x < X + 6; x++) for (let z = Z; z < Z + 2; z++) if (window.__isle.get(x, Y, z) !== l.ids().soil) l.hand(l.target(x, Y, z)); }, [X, Y, Z]);
  const kinds = ['wheat', 'carrot', 'pumpkin', 'melon', 'coral', 'star'];
  check('/seed picks a seed', await L(() => { window.__isle.cmd('/seed carrot'); return window.__isle.life.prefs().seed === 'carrot'; }));
  const planted = await L(([X, Y, Z, kinds]) => { const S = window.__isle, l = S.life; const out = [];
    l.give('hoe'); // any tool but the can plants on soil
    kinds.forEach(function (k, n) { l.seed(k); l.hand(l.target(X + n, Y, Z)); out.push(l.crop(X + n, Y + 1, Z)); });
    return out; }, [X, Y, Z, kinds]);
  check('all six crops plant on soil', planted.every((c, n) => c && c.k === kinds[n] && c.stage === 0), planted);
  check('the plot counts them', (await L(() => window.__isle.life.cells())) >= 6);
  check('planting on grass does nothing', await L(([x, y, z]) => { const l = window.__isle.life; l.hand(l.target(x, y, z)); return l.crop(x, y + 1, z) === null; }, [X + 8, Y, Z + 8]));
  check('survival planting takes a seed', await L(([x, y, z]) => { const S = window.__isle, l = S.life; S.gm.set('survival'); l.seed('wheat'); const a = S.inv.get('seed_wheat'); l.give('hoe'); l.hand(l.target(x, y, z)); const b = S.inv.get('seed_wheat'); S.gm.set('creative'); return b === a - 1 && l.crop(x, y + 1, z).k === 'wheat'; }, [X, Y, Z + 1]));
  // rates: wheat in its season vs out, rain, starberries by night
  const rates = await L(([X, Y, Z]) => { const l = window.__isle.life; return { wheat: l.rate(X, Y + 1, Z), star: l.rate(X + 5, Y + 1, Z), coral: l.rate(X + 4, Y + 1, Z) }; }, [X, Y, Z]);
  check('crops have a growth rate', rates.wheat > 0, rates);
  check('coral-fruit away from water grows slowly', rates.coral < rates.wheat, rates);
  const wet = await L(([X, Y, Z]) => { const S = window.__isle, l = S.life; const before = l.rate(X, Y + 1, Z); l.give('can'); l.hand(l.target(X + 1, Y + 1, Z)); const c = l.crop(X, Y + 1, Z); return { before, after: l.rate(X, Y + 1, Z), wet: c.wet, can: l.prefs().can }; }, [X, Y, Z]);
  check('the watering can wets a 3×3 patch', wet.wet === true && wet.can === 9, wet);
  check('watered crops grow faster', wet.after > wet.before * 1.4, wet);
  const stages = await L(([X, Y, Z]) => { const l = window.__isle.life, out = []; for (let n = 0; n < 4; n++) { l.grow(130); out.push(l.crop(X, Y + 1, Z).stage); } l.grow(5000); out.push(l.crop(X, Y + 1, Z).stage); return out; }, [X, Y, Z]);
  check('wheat grows through its stages to ripe', stages[stages.length - 1] === 3 && stages.some((s) => s > 0 && s < 3), stages);
  check('every crop gets ripe given time', await L(([X, Y, Z]) => { const l = window.__isle.life; l.grow(20000); let ok = true; for (let n = 0; n < 6; n++) { const c = l.crop(X + n, Y + 1, Z); if (!c || c.stage !== 3) ok = false; } return ok; }, [X, Y, Z]));
  check('growth is saved in the block’s metadata', /^wheat 1000/.test(await L(([x, y, z]) => window.__isle.life.meta(x, y, z), [X, Y + 1, Z])), await L(([x, y, z]) => window.__isle.life.meta(x, y, z), [X, Y + 1, Z]));
  // harvest in survival
  const harvest = await L(([X, Y, Z]) => { const S = window.__isle; const a = S.inv.get('wheat'), s = S.inv.get('seed_wheat'), p = S.inv.get('pumpkin');
    S.life.brk(X, Y + 1, Z); S.life.brk(X + 2, Y + 1, Z);
    const r = { wheat: S.inv.get('wheat') - a, seeds: S.inv.get('seed_wheat') - s, pumpkin: S.inv.get('pumpkin') - p, gone: S.get(X, Y + 1, Z) === 0, soil: S.get(X, Y, Z) }; return r; }, [X, Y, Z]);
  check('a ripe crop gives its harvest and seeds back', harvest.wheat >= 1 && harvest.seeds >= 1 && harvest.pumpkin >= 1 && harvest.gone, harvest);
  check('the soil stays', harvest.soil === I.soil, harvest);
  // pigeons and scarecrows: replant
  const peck = await L(([X, Y, Z]) => { const l = window.__isle.life; l.seed('wheat'); l.give('hoe'); l.hand(l.target(X, Y, Z)); l.grow(60); const a = l.crop(X, Y + 1, Z); for (let k = 0; k < 4; k++) l.peck(X, Y + 1, Z); const b = l.crop(X, Y + 1, Z); return { a: a.p, b: b.p }; }, [X, Y, Z]);
  check('pigeon pecks set a crop back', peck.b < peck.a, peck);
  const pig = await L(([X, Y, Z]) => { const l = window.__isle.life; return l.pigeonsAt(X + 0.5, Z + 0.5); }, [X, Y, Z]);
  check('pigeons go for an unguarded crop', pig.some((c) => c >= 0), pig);
  const scare = await L(([X, Y, Z, I]) => { const S = window.__isle, l = S.life; const before = l.scare(X, Y + 1, Z); S.setBlock(X + 3, Y + 1, Z + 3, I.scare); l.placed(X + 3, Y + 1, Z + 3); l.tick(); return { before, after: l.scare(X, Y + 1, Z), far: l.scare(X + 13, Y + 1, Z + 13) }; }, [X, Y, Z, I]);
  check('a scarecrow guards crops within 8 blocks', scare.before === false && scare.after === true && scare.far === false, scare);
  const pig2 = await L(([X, Y, Z]) => window.__isle.life.pigeonsAt(X + 0.5, Z + 0.5), [X, Y, Z]);
  check('and pigeons leave guarded crops alone', pig2.every((c) => !(c >= 0)), pig2);
  check('/farm and /seed in /help', await L(() => { window.__isle.cmd('/help farm'); return /till grass/i.test(document.body.innerText); }));

  /* ---- the stove ---- */
  const cook = await L(([X, Y, Z, I]) => { const S = window.__isle, l = S.life; S.setBlock(X + 8, Y + 1, Z, I.stove);
    S.inv.set('pumpkin', 2); S.inv.set('carrot', 5); S.inv.set('wheat', 4); S.inv.set('egg', 3); S.inv.set('melon', 4); S.inv.set('berries', 2); S.inv.set('starberry', 4); S.inv.set('coralfruit', 2); S.inv.set('fish', 1); S.inv.set('potato', 1);
    S.sea.tp(X + 8.5, Y + 1, Z - 1.5); const opened = l.stove(X + 8, Y + 1, Z); const panel = l.panel();
    const all = ['pumpkin_soup', 'carrot_cake', 'melon_sorbet', 'star_tart', 'coral_salad', 'fish_stew', 'harvest_pie', 'star_smoothie'].map((d) => l.cook(d));
    const none = l.cook('pumpkin_soup'); l.close();
    return { opened, panel, all, none, soup: S.inv.get('pumpkin_soup'), pumpkin: S.inv.get('pumpkin') }; }, [X, Y, Z, I]);
  check('the stove opens its panel', cook.panel === 'x2stove', cook);
  check('all eight dishes cook', cook.all.every(Boolean) && cook.soup === 1, cook);
  check('it takes the ingredients and won’t cook without them', cook.pumpkin === 0 && cook.none === false, cook);
  const buff = await L(() => { const S = window.__isle, l = S.life; S.gm.set('survival'); const r = {}; ['pumpkin_soup', 'coral_salad', 'fish_stew', 'melon_sorbet'].forEach((d) => { l.eat(d); }); r.full = l.buff('full'); r.gills = l.buff('gills'); r.luck = l.buff('luck'); r.speed = l.buff('speed'); r.left = S.inv.get('pumpkin_soup'); S.gm.set('creative'); return r; });
  check('eating dishes gives their buffs', buff.full && buff.gills && buff.luck && buff.speed && buff.left === 0, buff);
  check('/help cook', await L(() => { window.__isle.cmd('/help cook'); return /stove/i.test(document.body.innerText); }));

  /* ---- the noticeboard ---- */
  const jb = await L(() => { const l = window.__isle.life; l.day('2026-3-1'); return l.jobs(); });
  check('three jobs on the board', jb.length === 3 && new Set(jb.map((j) => j.id)).size === 3, jb);
  check('the same jobs for the same day', JSON.stringify(await L(() => { const l = window.__isle.life; l.day('2026-3-2'); l.day('2026-3-1'); return l.jobs().map((j) => j.id); })) === JSON.stringify(jb.map((j) => j.id)));
  check('another day, other jobs', JSON.stringify(await L(() => window.__isle.life.day('2026-3-9') && window.__isle.life.jobs().map((j) => j.id))) !== JSON.stringify(jb.map((j) => j.id)));
  const doDay = (k) => L((k) => { const S = window.__isle, l = S.life; l.day(k); const c0 = S.shop.coins();
    l.jobs().forEach((j) => { if (j.give) { S.inv.set(j.give, j.n); l.give2(j.id); } else { const ev = { harvest: 'harvest', plant: 'plant', water: 'water', cook: 'cook', fish: 'fish', sell: 'sell', guest: 'guest', scarecrow: 'scarecrow' }[j.id]; l.ev(ev, j.n); } });
    return { paid: l.jobs().every((j) => j.paid), coins: S.shop.coins() - c0, streak: l.streak() }; }, k);
  const d1 = await doDay('2026-3-1');
  check('finishing a job pays coins', d1.paid && d1.coins > 0, d1);
  await wait(1400);
  const d2 = await doDay('2026-3-2'); const d3 = await doDay('2026-3-3');
  check('all three on days in a row builds a streak', d3.streak.streak === 3 && d3.streak.best >= 3, d3);
  const d5 = await doDay('2026-3-5');
  check('missing a day starts it again', d5.streak.streak === 1 && d5.streak.best >= 3, d5);
  check('the board is on the main dock', !!(await L(() => window.__isle.life.board())));
  const bo1 = await L(() => { const S = window.__isle, l = S.life, b = l.board(); S.sea.tp(b.x, b.y + 0.2, b.z); l.boardOpen(); const r = { b, panel: l.panel(), txt: document.getElementById('shop').innerText.slice(0, 80) }; l.close(); return r; });
  check('it opens near the board', bo1.panel === 'x2board' && /noticeboard/i.test(bo1.txt), bo1);
  check('/help jobs', await L(() => { window.__isle.cmd('/help jobs'); return /noticeboard/i.test(document.body.innerText); }));
  await L(() => window.__isle.life.day(null));

  /* ---- houses: furniture, guestbook, bed ---- */
  await L(([X, Y, Z]) => window.__isle.sea.tp(X + 0.5, Y + 1, Z + 10.5), [X, Y, Z]);
  const furn = await L(([X, Y, Z, I]) => { const S = window.__isle, l = S.life; S.setBlock(X + 2, Y + 1, Z + 8, I.furn); l.placed(X + 2, Y + 1, Z + 8); const a = l.furn(X + 2, Y + 1, Z + 8); l.submit(X + 2, Y + 1, Z + 8, 'furn', 'sofa'); const b = l.furn(X + 2, Y + 1, Z + 8); l.submit(X + 2, Y + 1, Z + 8, 'furn', 'bookcase'); const c = l.furn(X + 2, Y + 1, Z + 8); l.submit(X + 2, Y + 1, Z + 8, 'furn', 'spaceship'); const d = l.furn(X + 2, Y + 1, Z + 8); return { a, b, c, d }; }, [X, Y, Z, I]);
  check('new furniture is a chair facing you', furn.a.k === 'chair' && furn.a.d >= 0, furn);
  check('right click turns it into a sofa or a bookshelf', furn.b.k === 'sofa' && furn.c.k === 'bookshelf' && furn.b.d === furn.a.d, furn);
  check('and ignores what it can’t be', furn.d.k === 'bookshelf', furn);
  const gb = await L(([X, Y, Z, I]) => { const S = window.__isle, l = S.life; S.setBlock(X + 4, Y + 1, Z + 8, I.gb); l.placed(X + 4, Y + 1, Z + 8); l.gbSign(X + 4, Y + 1, Z + 8, 'Lovely island!'); for (let k = 0; k < 12; k++) l.gbSign(X + 4, Y + 1, Z + 8, 'note number ' + k + ' with some words'); return { g: l.gb(X + 4, Y + 1, Z + 8), meta: l.meta(X + 4, Y + 1, Z + 8) }; }, [X, Y, Z, I]);
  check('a new guestbook is yours', gb.g.owner === 'Ann', gb);
  check('signing adds a line with your name', gb.g.lines.some((t) => /^Ann: note number 11/.test(t)), gb);
  check('it keeps to 240 characters, dropping the oldest', gb.meta.length <= 240 && !gb.g.lines.some((t) => /Lovely/.test(t)), gb.meta.length);
  const bed = await L(([X, Y, Z]) => { const l = window.__isle.life; return l.setBed(X + 6, Y + 1, Z + 8); }, [X, Y, Z]);
  check('a bed sets your house', bed && bed.x === X + 6);
  await wait(1500);
  check('and says so', await L(() => /spawn point now/.test(document.body.innerText)));
  check('/visit with no room says how', await L(() => { window.__isle.cmd('/visit'); return /visit|room/i.test(document.body.innerText); }));
  check('/help house', await L(() => { window.__isle.cmd('/help house'); return /guestbook/i.test(document.body.innerText); }));

  /* ---- the night market (solo) ---- */
  const st = await L(() => { const S = window.__isle, l = S.life; S.cmd('/time day'); const day = l.stallAdd(0, 'wheat'); S.cmd('/time night'); return { day }; });
  check('stalls are shut by day', st.day === false, st);
  await wait(600);
  const st2 = await L(() => { const S = window.__isle, l = S.life; S.inv.set('carrot', 5); S.inv.set('pumpkin_soup', 1); const a = l.stallAdd(0, 'carrot'); l.stallAdd(0, 'carrot'); l.stallAdd(0, 'pumpkin_soup'); return { a, stalls: l.stalls(), carrot: S.inv.get('carrot') }; });
  check('by night you can set out goods at a stall', st2.a && st2.stalls[0] && st2.stalls[0].goods.length === 2 && st2.carrot === 3, st2);
  check('the escrow is saved', await L(() => JSON.stringify(window.__isle.life.prefs().stall) === JSON.stringify([['carrot', 2], ['pumpkin_soup', 1]])), await L(() => window.__isle.life.prefs().stall));
  const npc = await L(() => { const S = window.__isle, l = S.life, c0 = S.shop.coins(); l.npc(); return { coins: S.shop.coins() - c0, stalls: l.stalls() }; });
  check('a night owl buys from your stall', npc.coins > 0, npc);
  // reload: the goods go back
  await ann.reload(); await ready(ann, 'Ann');
  const back = await L(() => { const S = window.__isle, l = S.life; return { carrot: S.inv.get('carrot'), soup: S.inv.get('pumpkin_soup'), stall: l.prefs().stall, list: l.stalls() }; });
  check('after a reload unsold goods are back in the bag', back.carrot + back.soup >= 4 && !back.stall && !back.list[0], back);

  /* ---- kept after a reload ---- */
  check('crops are still there after a reload', await L(([X, Y, Z]) => { const c = window.__isle.life.crop(X + 1, Y + 1, Z); return !!c && c.k === 'carrot' && c.stage === 3; }, [X, Y, Z]));
  check('furniture too', (await L(([x, y, z]) => window.__isle.life.furn(x, y, z).k, [X + 2, Y + 1, Z + 8])) === 'bookshelf');
  check('and the guestbook', (await L(([x, y, z]) => window.__isle.life.gb(x, y, z).owner, [X + 4, Y + 1, Z + 8])) === 'Ann');
  check('and the streak', (await L(() => window.__isle.life.streak().best)) >= 3);

  /* ---- a room ---- */
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(2500);
  const B = (f, a) => E(bo, f, a);
  check('a guest joining sees the crops', await B(([X, Y, Z]) => { const c = window.__isle.life.crop(X + 1, Y + 1, Z); return !!c && c.k === 'carrot' && c.stage === 3; }, [X, Y, Z]), await B(([X, Y, Z]) => window.__isle.life.crop(X + 1, Y + 1, Z), [X, Y, Z]));
  check('and the furniture and guestbook', (await B(([x, y, z]) => window.__isle.life.furn(x, y, z).k, [X + 2, Y + 1, Z + 8])) === 'bookshelf' && (await B(([x, y, z]) => window.__isle.life.gb(x, y, z).owner, [X + 4, Y + 1, Z + 8])) === 'Ann');
  // the host plants; the guest sees it and its growth
  await L(([X, Y, Z]) => { const l = window.__isle.life; l.seed('melon'); l.give('hoe'); l.hand(l.target(X + 3, Y, Z + 1)); }, [X, Y, Z]);
  await bo.waitForFunction(([X, Y, Z]) => (window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).k === 'melon', [X, Y, Z], { timeout: 5000 }).catch(() => {});
  check('a crop the host plants reaches the guest', (await B(([X, Y, Z]) => (window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).k, [X, Y, Z])) === 'melon', { host: await L(([X, Y, Z]) => [window.__isle.get(X + 3, Y, Z + 1), window.__isle.get(X + 3, Y + 1, Z + 1), window.__isle.life.meta(X + 3, Y + 1, Z + 1), window.__isle.gm.get(), window.__isle.net.host], [X, Y, Z]), guest: await B(([X, Y, Z]) => [window.__isle.get(X + 3, Y, Z + 1), window.__isle.get(X + 3, Y + 1, Z + 1), window.__isle.life.meta(X + 3, Y + 1, Z + 1)], [X, Y, Z]) });
  await L(([X, Y, Z]) => window.__isle.life.grow(20000), [X, Y, Z]);
  await bo.waitForFunction(([X, Y, Z]) => (window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).stage === 3, [X, Y, Z], { timeout: 5000 }).catch(() => {});
  check('and so does its growth', (await B(([X, Y, Z]) => (window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).stage, [X, Y, Z])) === 3);
  // the guest waters: it goes through the host
  const gw = await B(([X, Y, Z]) => { const S = window.__isle, l = S.life; S.gm.set('creative'); l.give('can'); S.sea.tp(X + 3.5, Y + 2, Z - 1.5); l.hand(l.target(X + 3, Y + 1, Z + 1)); return l.prefs().can; }, [X, Y, Z]);
  await ann.waitForFunction(([X, Y, Z]) => (window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).wet, [X, Y, Z], { timeout: 5000 }).catch(() => {});
  check('a guest’s watering reaches the host', await L(([X, Y, Z]) => !!(window.__isle.life.crop(X + 3, Y + 1, Z + 1) || {}).wet, [X, Y, Z]), gw);
  // houses
  await L(([X, Y, Z]) => window.__isle.life.setBed(X + 6, Y + 1, Z + 8), [X, Y, Z]);
  await bo.waitForFunction(() => window.__isle.life.houses().length > 0, null, { timeout: 5000 }).catch(() => {});
  const hs = await B(() => window.__isle.life.houses());
  check('the host’s house reaches the guest', hs.length === 1 && hs[0][1] === 'Ann', hs);
  check('the room list has a Visit button', await B(() => !!document.querySelector('[aria-label^="Visit"]')));
  const vis = await B(([X, Y, Z]) => { const S = window.__isle, l = S.life; S.player.fly = true; const ok = l.visit(l.houses()[0][0]); const p = S.player; return { ok, d: Math.hypot(p.x - (X + 6.5), p.z - (Z + 8.5)) }; }, [X, Y, Z]);
  check('/visit takes the guest beside the host’s bed', vis.ok && vis.d < 4, vis);
  check('/visit Ann by name', await B(() => window.__isle.cmd('/visit Ann') !== false && /Ann/.test(document.body.innerText)));
  // the guest signs the host's guestbook
  await B(([X, Y, Z]) => window.__isle.life.submit(X + 4, Y + 1, Z + 8, 'gb', 'Hi from Bo'), [X, Y, Z]);
  await ann.waitForFunction(([X, Y, Z]) => window.__isle.life.gb(X + 4, Y + 1, Z + 8).lines.some((t) => /^Bo: Hi from Bo/.test(t)), [X, Y, Z], { timeout: 5000 }).catch(() => {});
  check('a guest signs the host’s guestbook', await L(([X, Y, Z]) => window.__isle.life.gb(X + 4, Y + 1, Z + 8).lines.some((t) => /^Bo: Hi from Bo/.test(t)), [X, Y, Z]));
  // the night market with two
  await L(() => { const S = window.__isle; S.cmd('/time night'); S.inv.set('melon', 3); window.__isle.life.stallAdd(1, 'melon'); window.__isle.life.stallAdd(1, 'melon'); });
  await bo.waitForFunction(() => { const s = window.__isle.life.stalls()[1]; return s && s.name === 'Ann'; }, null, { timeout: 8000 }).catch(() => {});
  check('a guest sees the host’s stall', await B(() => { const s = window.__isle.life.stalls()[1]; return !!s && s.goods[0][0] === 'melon' && s.goods[0][1] === 2; }), await B(() => window.__isle.life.stalls()));
  const buy = await B(() => { const S = window.__isle; S.cmd('/time night'); return { c0: S.shop.coins(), m0: S.inv.get('melon'), ok: S.life.stallBuy(1, 0) }; });
  await bo.waitForFunction((m0) => window.__isle.inv.get('melon') > m0, buy.m0, { timeout: 5000 }).catch(() => {});
  const after = await B(() => ({ c: window.__isle.shop.coins(), m: window.__isle.inv.get('melon'), w: window.__isle.life.waits() }));
  check('a guest buys from the host’s stall', buy.ok && after.m === buy.m0 + 1 && after.c === buy.c0 - 3 && after.w === 0, { buy, after });
  check('the host is paid and the stall has one fewer', await L(() => { const s = window.__isle.life.stalls()[1]; return !!s && s.goods[0][1] === 1; }));
  // dawn
  const dawn = await L(async () => { const S = window.__isle, m0 = S.inv.get('melon'); S.cmd('/time day'); await new Promise((r) => setTimeout(r, 800)); return { back: S.inv.get('melon') - m0, list: S.life.stalls() }; });
  check('at dawn the stall packs up and the goods come back', dawn.back === 1 && !dawn.list[1], dawn);
  await wait(800);
  check('for the guest too', await B(() => !window.__isle.life.stalls()[1]));

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
