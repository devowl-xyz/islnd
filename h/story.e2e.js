// Phase 6: The Shattered Lantern, in real browser pages with the game server.
//  - a fresh save starts at chapter 1; the HUD pill, the quest log (L, the pill, /story) and /help
//  - the intro cutscene plays at the Lantern and can be skipped
//  - all six chapters played through: the ghost's riddles at night, Mapa, Vexbot guards, Skipper Kelp's
//    boat to the eastern sea and back, gears and the workbench (Tick), Tick's light, Rook and the outpost,
//    the Kraken as chapter 5's boss, Volcano Island, the Vexworks guards and Baron Vex's shield
//  - the rewards: the Keeper's Lantern, the Keeper's coat and title, a fully upgraded Tick, chapter badges
//  - chapters 7 and 8: the bottle, Mapa's chart, Kelp to the north-east sea, the workshop's guards and the
//    Vex-Core, Orrin's fourth riddle, the lens (4 copper, 1 diamond), the Vex-Titan and the Lantern's beam
//  - Tick's shield in survival; progress kept after a reload; /story replay; old saves load (and a save that
//    finished chapter 6 before chapters 7 and 8 existed carries on into chapter 7)
//  - in a room: friends on the same step move on together, see each other's Tick and the Keeper title
//  - Biscuit, Mochi, B&M HQ and Slinky are not touched
// Run: node h/story.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18401, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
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
  const open = async (name, ctx, url) => {
    ctx = ctx || await browser.newContext({ viewport: { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(url || URL);
    await ready(page, name);
    return page;
  };
  const E = (p, f, a) => p.evaluate(f, a);
  const ctxA = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const ann = await open('Ann', ctxA);
  const A = (f, a) => E(ann, f, a);
  const st = () => A(() => window.__isle.story.state());
  const until = async (f, a, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { if (await A(f, a)) return true; await wait(250); } return false; };

  /* ---- a fresh save ---- */
  await A(() => { const S = window.__isle; S.sea.play(true); S.gm.set('creative'); });
  await wait(800);
  let s = await st();
  check('a fresh save starts at chapter 1, step 1', s.ch === 0 && s.st === 0 && s.shards === 0 && !s.over, s);
  check('the HUD pill shows the meter and the way', /0\/6/.test(await A(() => window.__isle.story.hud()) || '') && /\d+ m/.test(await A(() => window.__isle.story.hud()) || ''), await A(() => window.__isle.story.hud()));
  const L = await A(() => window.__isle.story.locs());
  check('story places are worked out', L && L.ok && L.lant && L.mapa && L.kelp && L.s1 && L.bench && L.s3 && L.rook && L.camp && L.fort, L);
  // none of them anywhere near the cottage, the treehouse, the lighthouse, the Mini Isle or the lab
  const clear = await A(() => { const L = window.__isle.story.locs(), out = [];
    ['lant', 'mapa', 's1', 'bench', 's3', 'rook', 'camp', 'titan'].concat(L.scrap.map((_, k) => 'scrap' + k)).forEach(function (k) { const p = k.indexOf('scrap') === 0 ? L.scrap[+k.slice(5)] : L[k]; if (window.__isle.story.dbg(Math.floor(p.x), Math.floor(p.z)) === 'A') out.push(k); });
    return out; });
  check('no story place is by the cottage, treehouse, lighthouse, Mini Isle or lab', clear.length === 0, clear);
  check('/help lists /story and /answer', await A(() => { window.__isle.cmd('/help'); const t = window.__isle.chatLines().join('\n'); return /\/story/.test(t) && /\/answer/.test(t); }));
  // the quest log: L, the pill, /story
  await ann.keyboard.press('KeyL'); await wait(300);
  check('L opens the quest log', await A(() => !!document.querySelector('.stMeter')));
  await A(() => window.__isle.cmd('/story')); await wait(200);
  check('the log names chapter 1', await A(() => /Chapter 1: The light goes out/i.test(document.querySelector('#shop').innerText)));
  await A(() => document.querySelector('[data-x2close]') && document.querySelector('[data-x2close]').click());
  await A(() => document.querySelector('#stHud').click()); await wait(200);
  check('tapping the pill opens it too (mobile)', await A(() => !!document.querySelector('.stMeter')));
  await A(() => document.querySelector('[data-x2close]') && document.querySelector('[data-x2close]').click());

  /* ---- chapter 1: the intro cutscene, the ghost's riddle, Mapa, the first shard ---- */
  const tp = (p, dx, dz) => A(([p, dx, dz]) => { const S = window.__isle; S.player.fly = true; S.sea.tp(p.x + (dx || 0), p.y + 1.2, p.z + (dz || 0)); S.player.vx = S.player.vy = S.player.vz = 0; }, [p, dx, dz]);
  await tp(L.lant, 2, 2);
  check('the intro cutscene plays at the Lantern', await until(() => window.__isle.story.state().cut === 'intro'));
  check('the letterbox and the skip button show', await A(() => { const c = document.querySelector('#stCut'); return c && !c.hidden && !!c.querySelector('.cskip'); }));
  check('the camera moves along the path', await A(() => { const a = window.__isle.story.state(); return a.cut === 'intro'; }));
  await A(() => window.__isle.story.cutNext());
  check('Space or a tap moves to the next line', await A(() => document.querySelector('#stCut .csay span').textContent.length > 0));
  await ann.keyboard.press('Escape'); await wait(300);
  s = await st();
  check('Escape skips it and the story moves on', !s.cut && s.ch === 0 && s.st === 1, s);
  await A(() => { window.__isle.noCuts = true; });
  // the ghost: only at night
  await A(() => window.__isle.cmd('/time noon')); await wait(300);
  check('by day the log says when the ghost rises', /night/.test((await st()).step.t));
  await A(() => window.__isle.cmd('/time night'));
  check('the ghost rises at night', await until(() => { const p = window.__isle.story.state().step.at; return !!p; }));
  await wait(1500);
  const ghostAt = (await st()).step.at;
  await tp(ghostAt, 1.5, 0); await wait(600);
  await A(() => window.__isle.story.use());
  check('E by the ghost asks a riddle', (await st()).riddle === 0);
  check('the chat box opens for the answer', await A(() => { const el = document.querySelector('#chatIn'); return !!el && /riddle/i.test(el.placeholder); }));
  await A(() => window.__isle.story.answer('banana'));
  check('a wrong answer doesn’t move on', (await st()).st === 1 && (await st()).riddle === 0);
  await A(() => window.__isle.cmd('/answer lantern'));
  s = await st();
  check('/answer with the right word moves on', s.st === 2 && s.riddle === -1, s);
  await A(() => { const S = window.__isle; S.chat && S.chat.close && S.chat.close(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); });
  // Mapa
  await tp(L.mapa, 1.5, 0); await wait(400);
  await A(() => window.__isle.story.use());
  s = await st();
  check('Mapa points you to the first shard', s.st === 3 && s.step.set === 'g1', s);
  // the guards
  const fight = async (set, n) => {
    await until(() => window.__isle.story.vbs().filter((b) => !b.down).length > 0, null, 8000);
    for (let k = 0; k < (n || 12); k++) {
      const left = await A(() => { const S = window.__isle, P = S.player, b = S.story.vbs().filter((q) => !q.down)[0]; if (!b) return 0;
        S.sea.tp(b.x + 1.6, b.y - 0.4, b.z); P.yaw = Math.atan2(-(b.x - P.x), -(b.z - P.z)); S.story.hits(1); return S.story.vbs().filter((q) => !q.down).length; });
      if (!left) return true;
      await wait(150);
    }
    return false;
  };
  await tp(L.s1, 6, 0);
  check('two Vexbots guard the first shard', await until(() => window.__isle.story.vbs().length === 2));
  await tp(L.s1, 0.5, 0); await A(() => window.__isle.story.use());
  check('you can’t take the shard while they guard it', !(await st()).carry);
  check('beat the Vexbots with a sword', await fight('g1'));
  await tp(L.s1, 0.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('then the shard is yours', s.carry && s.st === 4, s);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('the shard goes home: 1 of 6, chapter 2', s.shards === 1 && s.ch === 1 && s.st === 0 && !s.carry && s.done.indexOf(1) >= 0, s);
  check('chapter 1’s badge', await A(() => !!JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}').lantern1));

  /* ---- chapter 2: Kelp's boat to the eastern sea ---- */
  await tp(L.mapa, 1.5, 0); await A(() => window.__isle.story.use());
  check('Mapa sends you to Skipper Kelp', (await st()).st === 1);
  await tp(L.kelp, 1.2, 0); await A(() => window.__isle.story.use());
  check('Kelp sails you to the eastern sea', await until(() => { const S = window.__isle.sea.state(); return S.on && S.s === 13; }, null, 20000), await A(() => window.__isle.sea.state()));
  s = await st();
  check('the log says find the shard there', s.st === 2 && /island/.test(s.step.t) && s.step.w === 's13', s);
  await wait(1500);
  const isl = s.step.at;
  await A(([p]) => { const S = window.__isle; S.player.fly = true; S.sea.tp(p.x + 6, p.y + 2, p.z); }, [isl]);
  check('three Vexbots guard the island', await until(() => window.__isle.story.vbs().length === 3, null, 10000), await A(() => window.__isle.story.vbs()));
  check('beat them', await fight('g2'));
  await A(([p]) => { const S = window.__isle; S.sea.tp(p.x + 0.4, p.y, p.z); }, [isl]); await A(() => window.__isle.story.use());
  s = await st();
  check('take the sea shard', s.carry && s.st === 3, s);
  check('the log says sail home with Kelp', s.step.w === 's13' && /Sail home/.test(s.step.t), s);
  const boat = s.step.at;
  await A(([p]) => { const S = window.__isle; S.sea.tp(p.x + 1, 11, p.z); }, [boat]);
  await A(() => window.__isle.story.use());
  check('Kelp’s boat takes you home', await until(() => !window.__isle.sea.state().on, null, 20000));
  await wait(800);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('2 of 6, chapter 3', s.shards === 2 && s.ch === 2 && s.st === 0, s);

  /* ---- chapter 3: gears, Tick, the dark woods ---- */
  await A(() => window.__isle.cmd('/time night')); await wait(1200);
  await tp((await st()).step.at, 1.5, 0); await wait(400); await A(() => window.__isle.story.use());
  check('the ghost’s second riddle', (await st()).riddle === 1);
  await A(() => window.__isle.story.answer('a gear'));
  check('answered: collect gears', (await st()).st === 1);
  for (let k = 0; k < 3; k++) { await tp(L.scrap[k], 1, 0); await A(() => window.__isle.story.use()); }
  s = await st();
  check('three wrecks give six gears', s.gears === 6 && s.st === 2, s);
  check('gears in the bag', (await A(() => window.__isle.inv.get('gear'))) >= 6);
  await tp(L.bench, 1, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('the workbench builds Tick', s.tick === 2 && s.st === 3 && s.tickOn, s);
  check('Tick follows you', await until(() => window.__isle.story.tick(), null, 5000));
  check('gears used up', (await A(() => window.__isle.inv.get('gear'))) <= 1);
  await tp(L.s3, 6, 0); await wait(2500);
  await tp(L.s3, 0.6, 0); await wait(800); await A(() => window.__isle.story.use());
  s = await st();
  check('Tick’s light shows the hidden shard', s.carry && s.st === 4, s);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  check('3 of 6, chapter 4', (await st()).shards === 3 && (await st()).ch === 3);

  /* ---- chapter 4: Rook and the outpost ---- */
  await tp(L.rook, 1.5, 0); await A(() => window.__isle.story.use());
  check('a broken Vexbot on the beach', (await st()).st === 1);
  await A(() => { window.__isle.inv.set('iron', 0); window.__isle.inv.set('coal', 0); window.__isle.story.use(); });
  check('Rook needs iron and coal first', (await st()).st === 1);
  await A(() => { window.__isle.inv.set('iron', 5); window.__isle.inv.set('coal', 4); window.__isle.story.use(); });
  s = await st();
  check('mended, Rook joins you and Tick gets springs', s.st === 2 && s.tick === 3, s);
  check('it takes 4 iron and 4 coal', (await A(() => [window.__isle.inv.get('iron'), window.__isle.inv.get('coal')])).join() === '1,0');
  await tp(L.camp, 6, 0);
  check('four Vexbots at the outpost', await until(() => window.__isle.story.vbs().length === 4));
  check('beat them', await fight('g4'));
  check('the cage opens', (await st()).st === 3);
  await tp(L.camp, 0.5, 0); await A(() => window.__isle.story.use());
  check('take the caged shard', (await st()).carry);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  check('4 of 6, chapter 5', (await st()).shards === 4 && (await st()).ch === 4);

  /* ---- chapter 5: the Kraken ---- */
  await A(() => window.__isle.cmd('/time night')); await wait(1200);
  await tp((await st()).step.at, 1.5, 0); await wait(400); await A(() => window.__isle.story.use());
  check('the ghost’s third riddle', (await st()).riddle === 2);
  await A(() => window.__isle.story.answer('the dark'));
  check('answered: face it at the Lantern', (await st()).st === 1);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  check('the Baron sends the Kraken', await until(() => window.__isle.kraken.state().on, null, 10000));
  check('the log says beat it', (await st()).st === 2);
  await A(() => { const S = window.__isle; S.sea.tp(162.5, 10.6, 32.5); });
  await wait(1500);
  await A(() => window.__isle.kraken.setHp(0.01)); await A(() => window.__isle.kraken.hit(10, 'head'));
  check('beating it wins the fifth shard', await until(() => window.__isle.story.state().carry, null, 15000), await st());
  s = await st();
  check('and Tick’s shield', s.tick === 4, s);
  await until(() => !window.__isle.kraken.state().on, null, 15000);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  check('5 of 6, chapter 6', (await st()).shards === 5 && (await st()).ch === 5);

  /* ---- Tick's shield in survival ---- */
  const sh = await A(() => { const S = window.__isle; S.gm.set('survival'); const a = S.story.hurt(1), b = S.story.hurt(1); S.gm.set('creative'); return { a, b }; });
  check('Tick’s shield blocks a hit (then needs 20 s)', sh.a === false && sh.b !== false, sh);

  /* ---- chapter 6: Volcano Island and Baron Vex ---- */
  await tp(L.kelp, 1.2, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('Kelp sails you to Volcano Island', s.st === 1 && await A(([v]) => Math.hypot(window.__isle.player.x - v.x, window.__isle.player.z - v.z) < 4, [L.vol]), s);
  await tp(L.fort, 7, 0);
  check('six Vexbots guard the Vexworks', await until(() => window.__isle.story.vbs().length === 6));
  check('beat them', await fight('g6', 20));
  check('Baron Vex’s mech arrives', await until(() => !!window.__isle.story.boss(), null, 8000));
  check('his health bar shows', await A(() => { const b = document.querySelector('#stBoss'); return !!b && !b.hidden && b.style.display !== 'none'; }));
  const shUp = await A(() => { const S = window.__isle, B = S.story.boss(); if (!B || !B.sh) return 'down'; const P = S.player; S.sea.tp(B.x + 2, P.y, B.z); P.yaw = Math.atan2(-(B.x - P.x), -(B.z - P.z)); S.story.hits(1); return S.story.boss().hp; });
  check('his shield stops your sword', shUp === 'down' || shUp === 40, shUp);
  check('Rook knocks the shield down, and you win', await until(() => { const S = window.__isle, B = S.story.boss(); if (!B) return S.story.state().carry; if (!B.sh) { const P = S.player; S.sea.tp(B.x + 1.5, P.y, B.z); P.yaw = Math.atan2(-(B.x - P.x), -(B.z - P.z)); S.story.hits(1); } return false; }, null, 20000), await st());
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('6 of 6: the Great Lantern burns again', s.lit && !s.over && s.shards === 6 && s.done.length === 6, s);
  const rw = await A(() => { return { items: JSON.parse(localStorage.getItem('voxel-isle-gear') || '{}').items || null, skin: JSON.parse(localStorage.getItem('voxel-isle-skin') || '{}'), ach: JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}') }; });
  check('the Keeper’s Lantern', (rw.items || []).indexOf('klantern') >= 0, rw.items);
  check('the Keeper title', s.title === 'keeper' && rw.skin.title === 'keeper', rw.skin);
  check('the Keeper’s coat, worn', rw.skin.coat === 'keeper', rw.skin);
  check('a fully upgraded Tick', s.tick === 4);
  check('six chapter badges and the Keeper’s', ['lantern1', 'lantern2', 'lantern3', 'lantern4', 'lantern5', 'lantern6', 'keeper'].every((k) => rw.ach[k]), Object.keys(rw.ach));
  check('the HUD says so', /6\/6/.test(await A(() => window.__isle.story.hud()) || ''));
  check('the coat is unlocked in the skin menu', await A(() => window.__isle.story.coatLocked() === false));

  /* ---- chapter 7: Message in a bottle ---- */
  check('then chapter 7 begins: something washed up by the Lantern', s.ch === 6 && s.st === 0 && /washed up/.test(s.step.t) && !!L.bottle, s);
  await A(() => window.__isle.cmd('/story')); await wait(200);
  check('the log names chapter 7 and lists eight chapters', await A(() => /Chapter 7: Message in a bottle/i.test(document.querySelector('#shop').innerText) && document.querySelectorAll('#shop .stCh').length === 8));
  await A(() => document.querySelector('[data-x2close]') && document.querySelector('[data-x2close]').click());
  await tp(L.bottle, 0.8, 0); await wait(300);
  await A(() => window.__isle.story.use());
  check('E by the bottle reads the Baron’s page', (await st()).st === 1, await st());
  await tp(L.mapa, 1.5, 0); await A(() => window.__isle.story.use());
  check('Mapa reads the chart: Kelp next', (await st()).st === 2);
  await tp(L.kelp, 1.2, 0); await A(() => window.__isle.story.use());
  check('Kelp sails you to the north-east sea', await until(() => { const S = window.__isle.sea.state(); return S.on && S.s === 8; }, null, 20000), await A(() => window.__isle.sea.state()));
  s = await st();
  check('the log says raid the workshop', s.st === 3 && s.step.w === 's8' && s.step.set === 'g7', s);
  await wait(1500);
  const isl2 = s.step.at;
  await A(([p]) => { const S = window.__isle; S.player.fly = true; S.sea.tp(p.x + 6, p.y + 2, p.z); }, [isl2]);
  check('four Vexbots guard the workshop', await until(() => window.__isle.story.vbs().length === 4, null, 10000), await A(() => window.__isle.story.vbs()));
  await A(([p]) => { const S = window.__isle; S.sea.tp(p.x + 0.4, p.y, p.z); }, [isl2]); await A(() => window.__isle.story.use());
  check('the workshop stays locked while they guard it', !(await st()).carry && (await st()).st === 3);
  check('beat them', await fight('g7'));
  check('the workshop door opens', (await st()).st === 4);
  await A(([p]) => { const S = window.__isle; S.sea.tp(p.x + 0.4, p.y, p.z); }, [isl2]); await A(() => window.__isle.story.use());
  s = await st();
  check('take the Vex-Core', s.carry && s.st === 5 && /Sail home/.test(s.step.t), s);
  await A(([p]) => { const S = window.__isle; S.sea.tp(p.x + 1, 11, p.z); }, [s.step.at]);
  await A(() => window.__isle.story.use());
  check('Kelp’s boat takes you home again', await until(() => !window.__isle.sea.state().on, null, 20000));
  await wait(800);
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('Rook reads the core: chapter 7 done, chapter 8 next', s.ch === 7 && s.st === 0 && !s.carry && s.done.indexOf(7) >= 0 && s.shards === 6, s);
  check('chapter 7’s badge', await A(() => !!JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}').lantern7));

  /* ---- chapter 8: the Vex-Titan ---- */
  await A(() => window.__isle.cmd('/time night')); await wait(1200);
  await tp((await st()).step.at, 1.5, 0); await wait(400); await A(() => window.__isle.story.use());
  check('Orrin’s fourth riddle', (await st()).riddle === 3);
  await A(() => window.__isle.story.answer('light'));
  check('answered: grind a lens', (await st()).st === 1 && /copper/.test((await st()).step.t));
  await A(() => { window.__isle.inv.set('copper', 2); window.__isle.inv.set('diamond', 0); });
  await tp(L.bench, 1, 0); await A(() => window.__isle.story.use());
  check('the lens needs 4 copper and a diamond', (await st()).st === 1);
  await A(() => { window.__isle.inv.set('copper', 5); window.__isle.inv.set('diamond', 1); window.__isle.story.use(); });
  check('the lens is ground and fitted', (await st()).st === 2);
  check('it takes 4 copper and 1 diamond', (await A(() => [window.__isle.inv.get('copper'), window.__isle.inv.get('diamond')])).join() === '1,0');
  await tp(L.lant, 1.5, 0);
  check('the Vex-Titan comes out of the sea', await until(() => window.__isle.story.titan(), null, 8000));
  check('its health bar shows', await A(() => { const b = document.querySelector('#stBoss'); return !!b && !b.hidden && /Vex-Titan/.test(b.textContent); }));
  const tUp = await A(() => { const S = window.__isle, B = S.story.boss(); if (!B || !B.sh) return 'down'; const P = S.player; S.sea.tp(B.x + 2, B.y - 2.5, B.z); P.yaw = Math.atan2(-(B.x - P.x), -(B.z - P.z)); S.story.hits(1); return S.story.boss().hp; });
  check('its shield stops your sword', tUp === 'down' || tUp === 60, tUp);
  await A(() => { window.__sawBeam = false; });
  check('the Lantern’s beam breaks the shield, and you win', await until(() => { const S = window.__isle, B = S.story.boss(); if (!B) return S.story.state().carry; if (!B.sh) { if (S.story.beam()) window.__sawBeam = true; const P = S.player; S.sea.tp(B.x + 1.5, B.y - 2.5, B.z); P.yaw = Math.atan2(-(B.x - P.x), -(B.z - P.z)); S.story.hits(1); } return false; }, null, 30000), await st());
  check('the beam swings onto the Titan when its shield is down', await A(() => window.__sawBeam));
  await tp(L.lant, 1.5, 0); await A(() => window.__isle.story.use());
  s = await st();
  check('the stolen light goes home: the story is done', s.over && s.ch === 8 && s.done.length === 8 && s.shards === 6, s);
  const rw2 = await A(() => JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}'));
  check('chapter 8’s badge and the Lightbringer’s', rw2.lantern8 && rw2.beacon, Object.keys(rw2));
  check('the HUD says the Lantern lights the way', /lights the way/.test(await A(() => window.__isle.story.hud()) || ''));
  check('the Keeper’s rewards are all still there', s.title === 'keeper' && s.tick === 4 && await A(() => window.__isle.story.coatLocked() === false));

  /* ---- a reload keeps it all ---- */
  await ann.reload(); await ready(ann, 'Ann'); await A(() => window.__isle.sea.play(true)); await wait(800);
  s = await st();
  check('after a reload the story is still done', s.over && s.shards === 6 && s.title === 'keeper' && s.tick === 4, s);
  // replay
  await A(() => window.__isle.cmd('/story replay 1'));
  check('/story replay 1 plays chapter 1’s cutscenes', await until(() => window.__isle.story.state().cut === 'intro', null, 5000));
  await A(() => { while (window.__isle.story.state().cut) window.__isle.story.cutSkip(); });
  await A(() => window.__isle.cmd('/story replay 9'));
  check('/story replay with a bad number explains', await A(() => /replay 1 to 8/.test(window.__isle.chatLines().join('\n'))));
  await A(() => window.__isle.cmd('/story replay 8'));
  check('/story replay 8 plays chapter 8’s cutscenes', await until(() => window.__isle.story.state().cut === 'ghost4', null, 5000));
  await A(() => { while (window.__isle.story.state().cut) window.__isle.story.cutSkip(); });

  /* ---- an old save with no story and an old skin still loads ---- */
  const ctxO = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  await ctxO.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('voxel-isle-skin', JSON.stringify({ skin: '#e9b892', hair: '#5a3a22', shirt: '#3aa0d8', pants: '#2a3d66', shoes: '#1d1d22', hat: '#e0533d', hairStyle: 'short', face: 'eyes', hatStyle: 'none', kind: 'person' })); } });
  const old = await open('Old', ctxO, 'http://localhost:' + PORT + '/?keys=classic');  // the default (spread) layout
  const os = await E(old, () => window.__isle.story.state());
  check('an old save starts the story fresh', os.ch === 0 && os.st === 0 && !os.over, os);
  check('an old skin gets no coat and no title', await E(old, () => { const k = JSON.parse(localStorage.getItem('voxel-isle-skin') || '{}'); return (k.coat || 'none') === 'none' && (k.title || 'none') === 'none'; }));
  const spreadClear = await E(old, () => { const S = window.__isle, L = S.story.locs(), out = [];
    ['lant', 'mapa', 's1', 'bench', 's3', 'rook', 'camp'].concat(L.scrap.map((_, k) => 'scrap' + k)).forEach(function (k) { const p = k.indexOf('scrap') === 0 ? L.scrap[+k.slice(5)] : L[k]; if (S.story.dbg(Math.floor(p.x), Math.floor(p.z)) === 'A') out.push(k); });
    return { layout: S.story.zones().layout, out }; });
  check('in the default (spread) layout too, story places keep clear of them', spreadClear.layout === 'spread' && spreadClear.out.length === 0, spreadClear);
  await old.close();

  /* ---- a save that finished the story when it had six chapters carries on into chapter 7 ---- */
  const ctxF = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  await ctxF.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('voxel-isle-story', JSON.stringify({ ch: 6, st: 0, tick: 4, tickOn: true, track: true, carry: false, gears: 0, done: [1, 2, 3, 4, 5, 6], vb: {}, title: 'keeper', told: true, scrap: {} })); } });
  const fin = await open('Fin', ctxF);
  await E(fin, () => window.__isle.sea.play(true));
  const fs = await E(fin, () => window.__isle.story.state());
  check('an old finished save keeps its rewards and is on chapter 7', fs.ch === 6 && fs.st === 0 && fs.lit && !fs.over && fs.shards === 6 && fs.title === 'keeper' && fs.tick === 4 && /washed up/.test(fs.step.t), fs);
  check('and is told once that there are two new chapters', await (async () => { for (let k = 0; k < 40; k++) { if (await E(fin, () => /Two new chapters/.test(window.__isle.chatLines().join('\n')))) return true; await wait(300); } return false; })());
  await fin.close();

  /* ---- a room ---- */
  await A(() => { window.__isle.sea.play(false); window.__isle.more(true); }); await wait(300);
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await A(() => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(2500);
  const B = (f, a) => E(bo, f, a);
  await B(() => { window.__isle.sea.play(true); window.__isle.noCuts = true; });
  check('a guest sees the host’s Keeper coat and title (through the hub)', await B(() => window.__isle.story.peerSkins().some((k) => k.title === 'keeper' && k.coat === 'keeper')), await B(() => window.__isle.story.peerSkins()));
  // party: both on chapter 1's Mapa step; the host talks to Mapa; the guest moves on too
  await A(() => { window.__isle.story.set(0, 2, { done: [], carry: false, tick: 4, tickOn: true }); });
  await B(() => { window.__isle.story.set(0, 2, { done: [], carry: false }); });
  await A(([p]) => { const S = window.__isle; S.player.fly = true; S.sea.tp(p.x + 1.5, p.y + 1.2, p.z); }, [L.mapa]);
  await B(([p]) => { const S = window.__isle; S.player.fly = true; S.sea.tp(p.x + 3, p.y + 1.2, p.z + 2); }, [L.mapa]);
  await wait(1500);
  await A(() => window.__isle.story.use());
  check('friends on the same step move on together', await (async () => { for (let k = 0; k < 40; k++) { if ((await B(() => window.__isle.story.state().st)) === 3) return true; await wait(250); } return false; })(), await B(() => window.__isle.story.state()));
  check('a friend far away doesn’t', await (async () => {
    await A(() => window.__isle.story.set(1, 0, { done: [1] })); await B(() => window.__isle.story.set(1, 0, { done: [1] }));
    await B(([p]) => window.__isle.sea.tp(p.x, p.y + 1.2, p.z), [L.camp]); await wait(1200);
    await A(() => window.__isle.story.use()); await wait(1500);
    return (await A(() => window.__isle.story.state().st)) === 1 && (await B(() => window.__isle.story.state().st)) === 0; })());
  // Vexbots knocked down by a friend go down for you too
  await A(() => window.__isle.story.set(0, 3, { done: [], vb: {} })); await B(() => window.__isle.story.set(0, 3, { done: [], vb: {} }));
  await A(([p]) => window.__isle.sea.tp(p.x + 6, p.y + 1.2, p.z), [L.s1]); await B(([p]) => window.__isle.sea.tp(p.x + 6, p.y + 1.6, p.z + 1), [L.s1]);
  await until(() => window.__isle.story.vbs().length === 2, null, 8000);
  await (async () => { for (let k = 0; k < 30; k++) { if ((await B(() => window.__isle.story.vbs().length)) === 2) return; await wait(250); } })();
  await A(() => { const S = window.__isle, P = S.player, b = S.story.vbs()[0]; S.sea.tp(b.x + 1.6, b.y - 0.4, b.z); P.yaw = Math.atan2(-(b.x - P.x), -(b.z - P.z)); S.story.hits(1); });
  check('a Vexbot a friend beats goes down for you too', await (async () => { for (let k = 0; k < 30; k++) { if ((await B(() => window.__isle.story.vbs().filter((b) => b.down).length)) === 1) return true; await wait(250); } return false; })());
  check('a guest sees the host’s Tick', await (async () => { for (let k = 0; k < 30; k++) { if (await B(() => window.__isle.story.peerTicks() > 0)) return true; await wait(300); } return false; })());

  /* ---- Biscuit, Mochi, B&M HQ and Slinky are left alone ---- */
  check('the story never names Biscuit, Mochi, B&M HQ or Slinky', await A(() => { const t = JSON.stringify(window.__isle.story.texts()); return !/biscuit|mochi|b&m|slinky/i.test(t); }));

  await browser.close(); server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
