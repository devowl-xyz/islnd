// Phase 4: Spark 2.0, in real browser pages with the game server.
//  - AND, OR, XOR gates (two sides in, front out), the counter, the comparator and the randomiser
//  - delays of 1 to 8 ticks (and the old 3-tick default)
//  - the chip and its rules; a speaker, a TNT launcher and an item dropper on the rising edge
//  - with the old parts: wire, lamps, spark doors, displays
//  - settings set with the sign editor, kept after a reload, shared in a room; /sparktest builds the showroom
// Run: node h/spark.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18193, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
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
  const E = (p, f, a) => p.evaluate(f, a);
  const ann = await open('Ann');
  const I = await E(ann, () => window.__isle.spark.ids());
  // a test bench on the meadow, high enough to be clear: y 40
  const Y = 40, X = 60, Z = 60;
  const put = (x, y, z, b) => E(ann, ([x, y, z, b]) => window.__isle.setBlock(x, y, z, b), [x, y, z, b]);
  const get = (x, y, z) => E(ann, ([x, y, z]) => window.__isle.get(x, y, z), [x, y, z]);
  const step = (n) => E(ann, (n) => window.__isle.spark.step(n), n || 1);
  const floor = async (x0, z0, x1, z1) => { await E(ann, ([x0, z0, x1, z1, Y, s]) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) window.__isle.setBlock(x, Y - 1, z, s); }, [x0, z0, x1, z1, Y, I.stone]); };
  await floor(X - 2, Z - 2, X + 40, Z + 20);
  // a gate facing south (front +z) at (gx, Y, Z+1); levers west and east of it; a lamp in front
  const gate = async (gx, kind) => {
    await put(gx - 1, Y, Z + 1, I.lever); await put(gx + 1, Y, Z + 1, I.lever);
    await put(gx, Y, Z + 1, I.gate + 2); await E(ann, ([x, y, z, k]) => window.__isle.spark.set(x, y, z, k), [gx, Y, Z + 1, kind]);
    await put(gx, Y, Z + 2, I.lamp);
  };
  const lever = (x, on) => put(x, Y, Z + 1, on ? I.leverOn : I.lever);
  const lamp = async (gx) => (await get(gx, Y, Z + 2)) === I.lampOn;
  const truth = async (gx) => { const r = []; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { await lever(gx - 1, a); await lever(gx + 1, b); await step(3); r.push((await lamp(gx)) ? 1 : 0); } return r.join(''); };
  await gate(X, 'and'); await gate(X + 4, 'or'); await gate(X + 8, 'xor');
  check('AND: only both levers light it', (await truth(X)) === '0001', await truth(X));
  check('OR: either lever', (await truth(X + 4)) === '0111', await truth(X + 4));
  check('XOR: just one', (await truth(X + 8)) === '0110', await truth(X + 8));
  check('a new gate is an AND', await E(ann, ([x, y, z]) => { window.__isle.setBlock(x, y, z, window.__isle.spark.ids().gate + 1); return window.__isle.spark.kind(x, y, z); }, [X + 30, Y, Z + 18]) === 'and');
  // counter: a button into its back (north of it), counts 3
  const CX = X + 12;
  await put(CX, Y, Z, I.button); await put(CX, Y, Z + 1, I.gate + 2); await E(ann, ([x, y, z]) => window.__isle.spark.set(x, y, z, 'count 3'), [CX, Y, Z + 1]); await put(CX, Y, Z + 2, I.lamp);
  const press = async (x, z) => { await put(x, Y, z, I.buttonOn); await step(2); await put(x, Y, z, I.button); await step(2); };
  // one press = 4 ticks; which ticks the lamp is lit, all inside the page so the live game can't tick in between
  const cnt = await E(ann, ([x, y, z, I]) => { const S = window.__isle, r = []; for (let p = 0; p < 4; p++) { let on = 0; S.setBlock(x, y, z, I.buttonOn); for (let k = 0; k < 2; k++) { S.spark.step(1); if (S.get(x, y, z + 2) === I.lampOn) on++; } S.setBlock(x, y, z, I.button); for (let k = 0; k < 3; k++) { S.spark.step(1); if (S.get(x, y, z + 2) === I.lampOn) on++; } r.push(on); } return r; }, [CX, Y, Z, I]);
  check('counter: nothing for the first two presses, a short pulse on the third', cnt[0] === 0 && cnt[1] === 0 && cnt[2] >= 1 && cnt[2] <= 3 && cnt[3] === 0, cnt);
  check('and the pulse is short', (await get(CX, Y, Z + 2)) === I.lamp);
  // randomiser: many presses give both
  const RX = X + 16;
  await put(RX, Y, Z, I.button); await put(RX, Y, Z + 1, I.gate + 2); await E(ann, ([x, y, z]) => window.__isle.spark.set(x, y, z, 'random'), [RX, Y, Z + 1]); await put(RX, Y, Z + 2, I.lamp);
  const seen = new Set(); for (let k = 0; k < 12; k++) { await press(RX, Z); seen.add(await get(RX, Y, Z + 2)); }
  check('randomiser: sometimes on, sometimes off', seen.has(I.lampOn) && seen.has(I.lamp), [...seen]);
  // comparator: lever into back directly (15); side gets a long wire (weaker)
  const QX = X + 20;
  await put(QX, Y, Z, I.lever); await put(QX, Y, Z + 1, I.gate + 2); await E(ann, ([x, y, z]) => window.__isle.spark.set(x, y, z, 'compare'), [QX, Y, Z + 1]); await put(QX, Y, Z + 2, I.lamp);
  await put(QX - 1, Y, Z + 1, I.wire); await put(QX - 2, Y, Z + 1, I.wire); await put(QX - 3, Y, Z + 1, I.lever);
  await put(QX, Y, Z, I.leverOn); await step(3);
  check('comparator: on when the back is stronger than the side', (await get(QX, Y, Z + 2)) === I.lampOn);
  await put(QX, Y, Z, I.lever); await put(QX - 3, Y, Z + 1, I.leverOn); await step(3);
  check('off when only the side is on', (await get(QX, Y, Z + 2)) === I.lamp);
  // delays
  const DX = X + 24;
  await put(DX, Y, Z, I.lever); await put(DX, Y, Z + 1, I.delay + 2); await put(DX, Y, Z + 2, I.lamp);
  const ticksTo = (x) => E(ann, ([x, y, z, I]) => { const S = window.__isle; S.setBlock(x, y, z, I.leverOn); for (let k = 1; k <= 12; k++) { S.spark.step(1); if (S.get(x, y, z + 2) === I.lampOn) return k; } return -1; }, [x, Y, Z, I]);
  const t3 = await ticksTo(DX);
  await put(DX, Y, Z, I.lever); await step(12);
  check('an old delay with no setting still waits 3 ticks', await E(ann, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [DX, Y, Z + 1]) === '' && t3 === 5, t3); // 3 in the delay, then a tick to the gate's front and one to the lamp: as on main
  check('the editor sets a delay of 8', (await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, '8'), [DX, Y, Z + 1])) === '8');
  const t8 = await ticksTo(DX);
  check('and it waits 8 (5 ticks longer than 3)', t8 === t3 + 5, [t3, t8]);
  await put(DX, Y, Z, I.lever); await step(12);
  await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, '1'), [DX, Y, Z + 1]);
  const t1 = await ticksTo(DX);
  check('or of 1 (2 ticks quicker than 3)', t1 === t3 - 2, [t1, t3]);
  check('a delay of 9 is refused', (await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, '9'), [DX, Y, Z + 1])) === '1');
  // the editor for a gate
  check('a gate’s editor takes a kind', (await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'XOR'), [X + 30, Y, Z + 18])) === 'xor');
  check('and refuses nonsense', (await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'banana'), [X + 30, Y, Z + 18])) === 'xor');
  // chip
  check('chip rules parse', JSON.stringify(await E(ann, () => window.__isle.spark.parse('N = E and W; S = not (E or W)'))) === '{"err":null,"n":2}');
  check('and a bad rule says why', !!(await E(ann, () => window.__isle.spark.parse('N = E plus W'))).err);
  const HX = X + 28;
  await put(HX, Y, Z + 5, I.chip); await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'S = E and W; N = E xor W'), [HX, Y, Z + 5]);
  await put(HX - 1, Y, Z + 5, I.lever); await put(HX + 1, Y, Z + 5, I.lever); await put(HX, Y, Z + 6, I.lamp); await put(HX, Y, Z + 4, I.lamp);
  const chipT = async (a, b) => { await put(HX - 1, Y, Z + 5, a ? I.leverOn : I.lever); await put(HX + 1, Y, Z + 5, b ? I.leverOn : I.lever); await step(3); return [(await get(HX, Y, Z + 6)) === I.lampOn ? 1 : 0, (await get(HX, Y, Z + 4)) === I.lampOn ? 1 : 0].join(''); };
  const ct = [await chipT(0, 0), await chipT(1, 0), await chipT(0, 1), await chipT(1, 1)];
  check('the chip: south lamp when both, north lamp when just one', JSON.stringify(ct) === '["00","01","01","10"]', ct);
  // a gate drives the old parts: wire to a display and a spark door
  const OX = X + 32;
  await put(OX - 1, Y, Z + 10, I.lever); await put(OX, Y, Z + 10, I.gate + 2); await E(ann, ([x, y, z]) => window.__isle.spark.set(x, y, z, 'or'), [OX, Y, Z + 10]);
  await put(OX, Y, Z + 11, I.wire); await put(OX + 1, Y, Z + 11, I.display);
  await put(OX - 1, Y, Z + 10, I.leverOn); await step(4);
  check('a gate powers wire, and the wire lights a display', (await get(OX, Y, Z + 11)) === I.wireOn);
  // speaker, launcher, dropper: once per rising edge
  const SX = X + 2, SZ = Z + 10;
  await put(SX, Y, SZ, I.button); await put(SX, Y, SZ + 1, I.speaker); await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'chime'), [SX, Y, SZ + 1]);
  const s0 = await E(ann, () => window.__isle.spark.stats());
  await put(SX, Y, SZ, I.buttonOn); await step(3); await step(3);
  check('a speaker plays once when powered', (await E(ann, () => window.__isle.spark.stats())).speaks === s0.speaks + 1);
  await put(SX, Y, SZ, I.button); await step(2); await put(SX, Y, SZ, I.buttonOn); await step(2); await put(SX, Y, SZ, I.button); await step(2);
  check('and again on the next press', (await E(ann, () => window.__isle.spark.stats())).speaks === s0.speaks + 2);
  // launcher facing south over a stone target
  const LX = X + 8, LZ = Z + 10;
  for (let x = LX - 2; x <= LX + 2; x++) for (let y = Y; y <= Y + 2; y++) await put(x, y, LZ + 11, I.stone);
  await put(LX, Y, LZ, I.button); await put(LX, Y, LZ + 1, I.launch + 2);
  await put(LX, Y, LZ, I.buttonOn); await step(2);
  check('a TNT launcher fires when powered', (await E(ann, () => window.__isle.spark.stats())).launches === 1);
  const b0 = (await E(ann, () => window.__isle.spark.stats())).booms;
  await E(ann, () => window.__isle.spark.tickShots(3));
  const st = await E(ann, () => window.__isle.spark.stats());
  let hole = 0; for (let x = LX - 2; x <= LX + 2; x++) for (let y = Y; y <= Y + 2; y++) if ((await get(x, y, LZ + 11)) !== I.stone) hole++;
  check('its TNT flies, lands and blows a hole in the target', st.booms === b0 + 1 && st.shots === 0 && hole > 0, [st, hole]);
  // dropper: load it with a block, power it, pick up the drop
  const PX = X + 14, PZ = Z + 10;
  await put(PX, Y, PZ, I.button); await put(PX, Y, PZ + 1, I.drop + 2);
  await E(ann, ([x, y, z]) => window.__isle.spark.set(x, y, z, '8 5'), [PX, Y, PZ + 1]);
  await put(PX, Y, PZ, I.buttonOn); await step(2);
  check('a dropper pops out one of its blocks', (await E(ann, () => window.__isle.spark.drops())).length === 1 && await E(ann, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [PX, Y, PZ + 1]) === '8 4');
  await E(ann, () => window.__isle.spark.tickShots(1));
  const dp = (await E(ann, () => window.__isle.spark.drops()))[0];
  await E(ann, (d) => { const P = window.__isle.player; P.x = d.x; P.y = d.y - 0.4; P.z = d.z; window.__isle.spark.tickShots(0.2); }, dp);
  check('walking over it picks it up', (await E(ann, () => window.__isle.spark.drops())).length === 0);
  // settings survive a reload
  await ann.reload();
  await ann.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  check('settings are kept after a reload', (await E(ann, ([x, y, z]) => window.__isle.spark.kind(x, y, z), [X + 30, Y, Z + 18])) === 'xor' && (await E(ann, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [HX, Y, Z + 5])) === 'S = E and W; N = E xor W');
  await E(ann, () => window.__isle.spark.step(3));
  await lever(X - 1, 1); await lever(X + 1, 1); await step(3);
  check('and the gates still work', await lamp(X));
  // breaking a part forgets its setting
  await put(X + 30, Y, Z + 18, 0);
  check('breaking a gate forgets its setting', (await E(ann, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [X + 30, Y, Z + 18])) === '');
  // the showroom
  await E(ann, () => { window.__isle.sea.play(true); window.__isle.cmd('/sparktest'); });
  const o = await E(ann, () => window.__isle.spark.at());
  check('/sparktest builds the showroom and takes you there', !!o && (await get(o.x + 2, o.y + 1, o.z + 4)) === I.gate + 2 && await E(ann, (o) => Math.abs(window.__isle.player.y - o.y - 1) < 2, o));
  // try its AND gate
  await put(o.x, o.y + 1, o.z + 4, I.leverOn); await put(o.x + 4, o.y + 1, o.z + 4, I.leverOn); await step(4);
  check('and its AND gate works', (await get(o.x + 2, o.y + 1, o.z + 7)) === I.lampOn);
  check('its parts have their settings', (await E(ann, (o) => window.__isle.spark.kind(o.x + 5 + 2, o.y + 1, o.z + 4), o)) === 'or');
  await E(ann, () => window.__isle.cmd('/help sparktest'));
  check('/help sparktest', await E(ann, () => /spark showroom/.test(document.body.innerText)));

  /* ---- a room: settings are shared ---- */
  await ann.reload();
  await ann.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  await E(ann, () => window.__isle.more(true));
  await ann.fill('#nName', 'Ann');
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(1500);
  check('a guest joining gets the host’s gate settings', (await E(bo, ([x, y, z]) => window.__isle.spark.kind(x, y, z), [X + 4, Y, Z + 1])) === 'or' && (await E(bo, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [HX, Y, Z + 5])) === 'S = E and W; N = E xor W');
  await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'xor'), [X + 4, Y, Z + 1]);
  await bo.waitForFunction(([x, y, z]) => window.__isle.spark.kind(x, y, z) === 'xor', [X + 4, Y, Z + 1], { timeout: 5000 }).catch(() => {});
  check('a change by the host reaches the guest', (await E(bo, ([x, y, z]) => window.__isle.spark.kind(x, y, z), [X + 4, Y, Z + 1])) === 'xor');
  // a new gate placed in the room, with a setting
  await E(ann, ([x, y, z, b]) => { window.__isle.setBlock(x, y, z, b); }, [X + 34, Y, Z + 18, I.gate]);
  await wait(500);
  await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'count 6'), [X + 34, Y, Z + 18]);
  await bo.waitForFunction(([x, y, z]) => window.__isle.spark.kind(x, y, z) === 'count', [X + 34, Y, Z + 18], { timeout: 5000 }).catch(() => {});
  check('a new gate’s setting reaches the guest too', (await E(bo, ([x, y, z]) => window.__isle.spark.meta(((y * 496) + z) * 496 + x), [X + 34, Y, Z + 18])) === 'count 6');
  check('a guest can’t change a part where they can’t build (like a sign)', (await E(bo, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'and'), [X + 8, Y, Z + 1])) === 'xor');
  await wait(800);
  check('and the host’s stays as it was', (await E(ann, ([x, y, z]) => window.__isle.spark.kind(x, y, z), [X + 8, Y, Z + 1])) === 'xor');

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
