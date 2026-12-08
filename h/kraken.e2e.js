// Phase 3: the Kraken raid, in real browser pages with the game server.
//  - /kraken calls it up by Atlantis; a health bar; three phases (tentacles that grab; ink and whirlpools; the head)
//  - hits from bows, spears, knives, swords, the trident (wave and jab), torpedoes, TNT, grenades and pet powers
//  - a tentacle grabs you, and hitting it frees you; the head only takes damage in the last phase, double
//  - beating it: trophy, ink, the Kraken hat, the badge; the blocks join the picker
//  - it can rise in a storm, unless that's turned off; boss music, and its setting
//  - in a room: the host runs it, the health grows with players, a guest's hits count, everyone who fought is rewarded
// Run: node h/kraken.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18192, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true));
    await page.fill('#nName', name);
    return page;
  };
  const K = (p, f, a) => p.evaluate(f, a);
  const st = (p) => K(p, () => window.__isle.kraken.state());

  const ann = await open('Ann');
  check('the hat is locked to start with', await K(ann, () => window.__isle.kraken.hatLocked()));
  check('and the trophy and ink aren’t in the picker yet', JSON.stringify(await K(ann, () => window.__isle.kraken.picks())) === '[false,false]');
  await K(ann, () => { window.__isle.sea.play(true); window.__isle.cmd('/tp kraken'); });
  check('/tp kraken takes you to the sea over Atlantis', await K(ann, () => { const P = window.__isle.player; return Math.hypot(P.x - 150.5, P.z - 18.5) < 40; }));
  await K(ann, () => window.__isle.cmd('/kraken'));
  let s = await st(ann);
  check('/kraken calls it up: one player, 300 health, phase 1', s.on && s.max === 300 && s.hp === 300 && s.ph === 1, s);
  await K(ann, () => window.__isle.kraken.tick(2.5));
  await wait(300);
  check('the health bar shows', (await st(ann)).bar && await ann.isVisible('#krBar'));
  check('its tentacles are up out of the water', (await K(ann, () => window.__isle.kraken.parts())).filter((p) => p.part !== 'head').length >= 6);
  // hits
  const hp0 = (await st(ann)).hp;
  const T = await K(ann, () => window.__isle.kraken.tent());
  check('an arrow in a tentacle hurts it (4)', await K(ann, (q) => window.__isle.kraken.arrowAt(q), T) && (await st(ann)).hp === hp0 - 4);
  check('a fire arrow more (6)', await K(ann, (q) => window.__isle.kraken.arrowAt(q, { fire: true }), T) && (await st(ann)).hp === hp0 - 10);
  check('a thrown spear (2.5× its damage)', await K(ann, (q) => window.__isle.kraken.arrowAt(q, { spear: 'spear_iron', dmg: 2 }), T) && (await st(ann)).hp === hp0 - 15);
  check('a torpedo (12)', await K(ann, (q) => window.__isle.kraken.torpAt(q), T) && (await st(ann)).hp === hp0 - 27);
  check('TNT (25)', await K(ann, (q) => window.__isle.kraken.boomAt(q, 'tA'), T) && (await st(ann)).hp === hp0 - 52);
  await K(ann, (q) => window.__isle.kraken.boomAt(q, 'tA'), T);
  check('the same TNT counted once', (await st(ann)).hp === hp0 - 52);
  const sw = await K(ann, () => { const k = window.__isle.kraken; k.face(k.tent()); return k.melee('sword_iron', 2, false); });
  check('a sword swing at a tentacle in reach (2× the sword)', sw && (await st(ann)).hp === hp0 - 56, [sw, (await st(ann)).hp, hp0]);
  check('the trident’s wave (15)', await K(ann, () => window.__isle.kraken.wave()) && (await st(ann)).hp === hp0 - 71);
  check('a pet power nearby (10)', await K(ann, () => window.__isle.kraken.pet()) && (await st(ann)).hp === hp0 - 81);
  const hh = (await st(ann)).hp;
  await K(ann, () => window.__isle.kraken.hit(20, 'head'));
  check('the head shrugs off hits before the last phase', (await st(ann)).hp === hh);
  // grabbed
  await K(ann, () => { const P = window.__isle.player; window.__isle.sea.tp(162.5, 10.6, 32.5); window.__isle.kraken.grabMe(); });
  await K(ann, () => window.__isle.kraken.tick(1.2));
  s = await st(ann);
  check('a tentacle grabs you', s.held && s.tg.some((g) => g.s === 'hold'), s);
  const y0 = await K(ann, () => window.__isle.player.y);
  check('and lifts you up out of the water', y0 > 11.5, y0);
  await K(ann, () => window.__isle.kraken.hit(10, 0));
  await K(ann, () => window.__isle.kraken.tick(0.3));
  s = await st(ann);
  check('hitting that tentacle frees you', !s.held, s);
  // phase 2
  await K(ann, () => { window.__isle.sea.tp(162.5, 10.6, 32.5); window.__isle.kraken.setHp(0.5); });
  await K(ann, () => window.__isle.kraken.tick(7));
  s = await st(ann);
  check('at half health: phase 2, with ink', s.ph === 2 && s.inks >= 1, s);
  // phase 3
  await K(ann, () => window.__isle.kraken.setHp(0.25));
  await K(ann, () => window.__isle.kraken.tick(5));
  s = await st(ann);
  check('at a quarter: phase 3, the head comes up', s.ph === 3 && s.head > 0.8, s);
  const h3 = s.hp;
  await K(ann, () => window.__isle.kraken.hit(10, 'head'));
  check('now the head takes double', (await st(ann)).hp === h3 - 20);
  // music
  await wait(400);
  check('boss music plays near the fight', (await st(ann)).music);
  await K(ann, () => window.__isle.kraken.set('bossMusic', false));
  await wait(2800);
  check('and stops when it’s turned off', !(await st(ann)).music);
  await K(ann, () => window.__isle.kraken.set('bossMusic', true));
  // win
  await K(ann, () => window.__isle.kraken.setHp(0.01));
  await K(ann, () => window.__isle.kraken.hit(10, 'head'));
  s = await st(ann);
  check('beaten', !s.on, s);
  check('Krakenslayer badge', await K(ann, () => window.__isle.kraken.ach()));
  check('a trophy and 16 ink blocks', JSON.stringify(await K(ann, () => window.__isle.kraken.inv())) === '[1,16]');
  check('the Kraken hat is unlocked', !(await K(ann, () => window.__isle.kraken.hatLocked())));
  check('and the trophy and ink are in the block picker', JSON.stringify(await K(ann, () => window.__isle.kraken.picks())) === '[true,true]');
  await K(ann, () => window.__isle.kraken.tick(1));
  check('the bar goes', !(await ann.isVisible('#krBar')));
  // storms
  check('a storm can bring it up', await K(ann, () => window.__isle.kraken.storm(0.1)));
  await K(ann, () => { window.__isle.kraken.end(); window.__isle.kraken.clearStorm(); window.__isle.kraken.set('krakenAuto', false); });
  check('but not with the setting off', !(await K(ann, () => window.__isle.kraken.storm(0.1))));
  await K(ann, () => { window.__isle.kraken.clearStorm(); window.__isle.kraken.set('krakenAuto', true); });
  check('and not on an unlucky storm', !(await K(ann, () => window.__isle.kraken.storm(0.9))));
  await K(ann, () => window.__isle.kraken.clearStorm());
  // the settings survive a reload
  await K(ann, () => window.__isle.kraken.set('bossMusic', false));
  await ann.reload();
  await ann.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  check('settings are kept', await K(ann, () => JSON.parse(localStorage.getItem('voxel-isle-settings') || '{}').bossMusic === false));
  await K(ann, () => window.__isle.kraken.set('bossMusic', true));
  check('the hat and picker survive a reload', !(await K(ann, () => window.__isle.kraken.hatLocked())) && JSON.stringify(await K(ann, () => window.__isle.kraken.picks())) === '[true,true]');
  // help
  await K(ann, () => window.__isle.cmd('/help kraken'));
  check('/help kraken explains it', await K(ann, () => /call up the Kraken/.test(document.body.innerText)));

  /* ---- a room ---- */
  await K(ann, () => window.__isle.more(true));
  await ann.fill('#nName', 'Ann');
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await K(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(1200);
  await K(bo, () => window.__isle.cmd('/kraken'));
  await wait(800);
  check('a guest can’t call it up', !(await st(ann)).on && !(await st(bo)).on);
  await K(ann, () => { window.__isle.sea.play(true); window.__isle.cmd('/tp kraken'); window.__isle.cmd('/kraken'); });
  await bo.waitForFunction(() => window.__isle.kraken.state().on, null, { timeout: 8000 }).catch(() => {});
  s = await st(bo);
  check('the guest sees it rise, with more health for two (525)', s.on && s.max === 525, s);
  await K(bo, () => { window.__isle.sea.play(true); window.__isle.cmd('/tp kraken'); });
  await bo.waitForFunction(() => !!window.__isle.kraken.tent(), null, { timeout: 15000 }).catch(() => {});
  const before = (await st(ann)).hp;
  const TB = await K(bo, () => window.__isle.kraken.tent());
  await K(bo, (q) => window.__isle.kraken.arrowAt(q), TB);
  await ann.waitForFunction((h) => window.__isle.kraken.state().hp < h, before, { timeout: 5000 }).catch(() => {});
  check('a guest’s hit counts at the host', (await st(ann)).hp === before - 4, [(await st(ann)).hp, before]);
  await bo.waitForFunction((h) => window.__isle.kraken.state().hp === h - 4, before, { timeout: 5000 }).catch(() => {});
  check('and everyone sees the new health', (await st(bo)).hp === before - 4);
  await K(ann, () => window.__isle.kraken.setHp(0.5));
  await bo.waitForFunction(() => window.__isle.kraken.state().ph === 2, null, { timeout: 5000 }).catch(() => {});
  check('the phase is shared', (await st(bo)).ph === 2);
  await K(ann, () => { window.__isle.kraken.setHp(0.01); window.__isle.kraken.hit(10, 0); });
  await bo.waitForFunction(() => !window.__isle.kraken.state().on, null, { timeout: 5000 }).catch(() => {});
  check('beaten together: it’s gone for the guest too', !(await st(bo)).on);
  check('and the guest gets the rewards', await K(bo, () => window.__isle.kraken.ach()) && JSON.stringify(await K(bo, () => window.__isle.kraken.inv())) === '[1,16]' && !(await K(bo, () => window.__isle.kraken.hatLocked())));
  // the hat shows for the others
  await K(bo, () => { const b = [...document.querySelectorAll('button')].find((x) => x.dataset && x.dataset.v === 'kraken'); if (b) b.click(); });
  await wait(1500);
  check('the guest can wear the Kraken hat, and the host sees it', await K(ann, () => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.name === 'Bo' && p.skin && p.skin.hatStyle === 'kraken') ok = true; }); return ok; }));
  // the host leaving mid-fight: the guest carries on as host
  await K(ann, () => window.__isle.cmd('/kraken'));
  await bo.waitForFunction(() => window.__isle.kraken.state().on, null, { timeout: 8000 }).catch(() => {});
  await ann.close();
  await bo.waitForFunction(() => window.__isle.net.host, null, { timeout: 30000 }).catch(() => {});
  const hb = (await st(bo)).hp;
  await K(bo, () => window.__isle.kraken.hit(10, 0));
  check('when the host leaves, the new host keeps the fight going', (await st(bo)).on && (await st(bo)).hp === hb - 10, await st(bo));

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
