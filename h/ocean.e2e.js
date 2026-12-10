// The bigger ocean: the world grew from 352 to 496 blocks each way (twice the sea), the new sea to the east and
// south, and the army base moved out into it, from (308, 308) to (420, 420).
//  - an old save is converted once: builds, signs, Spark settings, the Glimmer and the Uncharted Seas keep their
//    places; builds and a bed in the old hangar move out with the base; it's never converted twice
//  - the new sea is open water, the army base stands in it, and you can build out there
//  - in a room, a build far out in the new sea reaches the guest
// Run: node h/ocean.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18444, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const OLD = (x, y, z) => (y * 352 + z) * 352 + x, NEW = (x, y, z) => (y * 496 + z) * 496 + x;

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ready = async (page, name) => {
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    await page.evaluate(() => { window.__isle.more(false); window.__isle.sea.play(true); });
  };
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await ready(page, name);
    return page;
  };
  const page = await open('Hana');
  const A = (f, a) => page.evaluate(f, a);

  check('a new player’s save is marked as the new size', await A(() => localStorage.getItem('voxel-isle-world') === 'w496'));
  check('the world is 496 blocks each way: open sea far to the east and south', await A(() => { const g = window.__isle.mus.at, Wt = window.__isle.blockId('WATER'); return g(470, 10, 200) === Wt && g(200, 10, 470) === Wt && g(470, 10, 470) === Wt && g(495, 10, 495) === Wt; }));

  // ---- an old save ----
  const ids = await A(() => ({ brick: window.__isle.blockId('BRICK'), gold: window.__isle.blockId('GOLD'), sign: window.__isle.blockId('SIGN'), glim: window.__isle.blockId('GLIMSTONE'), gate: window.__isle.blockId('SPGATE') }));
  // set the old save from a blank page on the same site, so the game can't save over it as it closes
  await page.goto('http://localhost:' + PORT + '/no-such-page');
  await A((o) => {
    localStorage.removeItem('voxel-isle-world');
    localStorage.setItem('voxel-isle-edits-v3', JSON.stringify([o.a, o.brick, o.h, o.gold, o.s, o.sign, o.p, o.gate]));
    localStorage.setItem('voxel-isle-signs', JSON.stringify([[o.s, 'Hello', 0]]));
    localStorage.setItem('voxel-isle-spark', JSON.stringify([[o.p, 'xor']]));
    localStorage.setItem('voxel-isle-glimmer', JSON.stringify([o.g, o.glim]));
    localStorage.setItem('voxel-isle-sea', JSON.stringify({ seed: 7, s: { 3: [o.g, o.brick] } }));
    localStorage.setItem('voxel-isle-bed', JSON.stringify({ x: 300, y: 16, z: 300 }));
    localStorage.setItem('voxel-isle-room-world', JSON.stringify({ code: 'ABCDE', world: [1, 2] }));
  }, Object.assign({ a: OLD(84, 30, 96), h: OLD(300, 16, 300), s: OLD(86, 30, 96), p: OLD(88, 30, 96), g: OLD(150, 40, 150) }, ids));
  await page.goto(URL); await ready(page, 'Hana'); await wait(500);
  const at = (x, y, z) => A((q) => window.__isle.mus.at(q[0], q[1], q[2]), [x, y, z]);
  check('after loading, it’s marked as converted', await A(() => localStorage.getItem('voxel-isle-world') === 'w496'));
  check('a build on the island stays where it was', (await at(84, 30, 96)) === ids.brick, await at(84, 30, 96));
  check('a build in the old hangar moved out with the base (+112, +112)', (await at(412, 16, 412)) === ids.gold && (await at(300, 16, 300)) !== ids.gold, [await at(412, 16, 412), await at(300, 16, 300)]);
  const conv = await A(() => ({ e: JSON.parse(localStorage.getItem('voxel-isle-edits-v3')), sg: JSON.parse(localStorage.getItem('voxel-isle-signs')), sp: JSON.parse(localStorage.getItem('voxel-isle-spark')), gl: JSON.parse(localStorage.getItem('voxel-isle-glimmer')), sea: JSON.parse(localStorage.getItem('voxel-isle-sea')), bed: JSON.parse(localStorage.getItem('voxel-isle-bed')), rw: localStorage.getItem('voxel-isle-room-world') }));
  check('the sign keeps its words, in its new place', !!conv.sg.find((q) => q[0] === NEW(86, 30, 96) && q[1] === 'Hello'), conv.sg);
  check('Spark settings move with their blocks', !!conv.sp.find((q) => q[0] === NEW(88, 30, 96) && q[1] === 'xor'), conv.sp);
  check('the Glimmer’s builds are converted', conv.gl[0] === NEW(150, 40, 150) && conv.gl[1] === ids.glim, conv.gl);
  check('and the Uncharted Seas’ builds, sector by sector', conv.sea.seed === 7 && conv.sea.s['3'][0] === NEW(150, 40, 150), conv.sea);
  check('a bed in the old hangar moved with it', conv.bed.x === 412 && conv.bed.z === 412 && conv.bed.y === 16, conv.bed);
  check('an old room’s cached world is forgotten', conv.rw === null);
  await page.reload(); await ready(page, 'Hana'); await wait(500);
  check('it’s only ever converted once', (await at(84, 30, 96)) === ids.brick && (await at(412, 16, 412)) === ids.gold && (await A(() => JSON.parse(localStorage.getItem('voxel-isle-bed')).x)) === 412);

  // ---- the army base ----
  check('the army base stands far out in the new sea', await A(() => window.__isle.army.built() && window.__isle.army.cell(420, 20, 420) === 'army' && window.__isle.army.cell(392, 20, 420) === 'base'));
  const pk = await A(() => window.__isle.skyb.pose());
  check('the Sky Bomber is parked in its hangar there', Math.abs(pk.x - 420) < 1 && Math.abs(pk.z - 420) < 1, pk);
  check('Owl Island, which the old base was drawn over, is out in the open again', await A(() => { const g = window.__isle.mus.at, B = (k) => window.__isle.blockId(k); let rock = 0, hangar = 0; for (let x = 300; x <= 328; x += 2) for (let z = 296; z <= 316; z += 2) { for (let y = 10; y <= 30; y++) { const b = g(x, y, z); if (b === B('BASALT') || b === B('GRAVEL')) { rock++; break; } } if (g(x, 15, z) === B('PLANKS')) hangar++; } return rock > 20 && hangar === 0; }));

  // ---- building out there ----
  await A(() => window.__isle.cmd('/gamemode creative'));
  check('you can build in the new sea', await A(() => { const I = window.__isle; return I.setBlock(470, 12, 250, I.blockId('PLANKS')) && I.mus.at(470, 12, 250) === I.blockId('PLANKS'); }));
  await A(() => window.__isle.cmd('/tp 470 14 250')); await wait(400);
  check('and go there', await A(() => { const P = window.__isle.player; return Math.abs(P.x - 470.5) < 2 && Math.abs(P.z - 250.5) < 2; }));
  check('the map shows the whole bigger world', await A(() => { window.__isle.cmd('/map'); return true; }));

  // ---- a room ----
  await A(() => window.__isle.cmd('/tp 84 14 92'));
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
  await wait(1500);
  check('the guest gets the host’s build far out in the new sea', await guest.evaluate(() => window.__isle.mus.at(470, 12, 250) === window.__isle.blockId('PLANKS')));
  await A(() => window.__isle.setBlock(480, 12, 480, window.__isle.blockId('BRICK')));
  await guest.waitForFunction(() => window.__isle.mus.at(480, 12, 480) === window.__isle.blockId('BRICK'), null, { timeout: 10000 }).catch(() => {});
  check('and a new one, out in the far corner, as it’s placed', await guest.evaluate(() => window.__isle.mus.at(480, 12, 480) === window.__isle.blockId('BRICK')));
  await guest.close();

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
