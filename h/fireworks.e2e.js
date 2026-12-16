// The fireworks block: a Spark part that sends up a rocket each time it's powered.
//  - it's block 253, in the picker, with its own look; its setting is read (shape, colours, height, how many)
//    and a word it doesn't know is turned down
//  - a lever through a wire sends one up (x2 sends two); held on, it doesn't keep firing; off and on fires again
//  - hearts and stars burst into sparks; a delay chain makes a show
//  - the setting is saved; /sparktest has a fireworks corner; /fireworkblock and /help know about it
//  - in a room, the guest sees the host's rockets
//  - on a phone, the Place button opens its setting
// Run: node h/fireworks.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18446, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const IDX = (x, y, z) => (y * 496 + z) * 496 + x;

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

  const ann = await open('Ann');
  const I = await E(ann, () => window.__isle.spark.ids());
  const FW = I.firework;
  check('the fireworks block is block 253', FW === 253, FW);
  check('it’s in the block picker', await E(ann, (b) => window.__isle.picker.picks.includes(b), FW));
  const Y = 40, X = 60, Z = 60;
  const put = (p, x, y, z, b) => E(p, ([x, y, z, b]) => window.__isle.setBlock(x, y, z, b), [x, y, z, b]);
  const stats = (p) => E(p || ann, () => window.__isle.fwk.stats());
  await E(ann, ([X, Y, Z, s]) => { for (let x = X - 2; x <= X + 12; x++) for (let z = Z - 2; z <= Z + 8; z++) window.__isle.setBlock(x, Y - 1, z, s); }, [X, Y, Z, I.stone]);

  // ---- the setting ----
  const p1 = await E(ann, () => window.__isle.fwk.parse('ring red gold high x3'));
  check('a setting is read: shape, two colours, height and how many', p1.shape === 'ring' && p1.cols.join() === 'red,gold' && p1.high === 'high' && p1.n === 3 && !p1.err, p1);
  const p2 = await E(ann, () => window.__isle.fwk.parse(''));
  check('a blank one is a gold burst, mid height, one rocket', p2.shape === 'burst' && p2.cols.join() === 'gold' && p2.high === 'mid' && p2.n === 1, p2);
  check('rainbow works too', (await E(ann, () => window.__isle.fwk.parse('star rainbow'))).rainbow === true);
  check('a word it doesn’t know is caught', (await E(ann, () => window.__isle.fwk.parse('ring sparkly'))).err === 'sparkly');

  // a lever, a wire, the block
  await put(ann, X, Y, Z, I.lever); await put(ann, X, Y, Z + 1, I.wire); await put(ann, X, Y, Z + 2, FW);
  check('it sits on the bench', (await E(ann, ([x, y, z]) => window.__isle.get(x, y, z), [X, Y, Z + 2])) === FW);
  check('set through its box: “heart pink high x2”', (await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'heart pink high x2'), [X, Y, Z + 2])) === 'heart pink high x2');
  check('and it says so', (await E(ann, ([x, y, z]) => window.__isle.fwk.describe(x, y, z), [X, Y, Z + 2])) === 'Fireworks: heart, pink, high ×2');
  await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'heart sparkly'), [X, Y, Z + 2]);
  check('a bad word is turned down, with a hint', /isn’t a fireworks word/.test(await ann.textContent('#toast')) && (await E(ann, (i) => window.__isle.spark.meta(i), IDX(X, Y, Z + 2))) === 'heart pink high x2', await ann.textContent('#toast'));

  // ---- power ----
  const s0 = await stats();
  await put(ann, X, Y, Z, I.leverOn); await E(ann, () => window.__isle.spark.step(3)); await wait(300);
  const s1 = await stats();
  check('a lever on sends it up: two rockets (x2)', s1.launched - s0.launched === 2 && s1.last && s1.last.shape === 'heart', [s0, s1]);
  await ann.waitForFunction((b) => window.__isle.fwk.stats().bursts >= b + 2, s0.bursts, { timeout: 15000 }).catch(() => {});
  const s2 = await stats();
  check('they burst', s2.bursts - s0.bursts >= 2, s2);
  check('into a heart’s worth of sparks', s2.sparks >= 150, s2);
  await E(ann, () => window.__isle.spark.step(6)); await wait(700);
  check('held on, it doesn’t keep firing', (await stats()).launched === s1.launched);
  await put(ann, X, Y, Z, I.lever); await E(ann, () => window.__isle.spark.step(3)); await wait(400);
  await put(ann, X, Y, Z, I.leverOn); await E(ann, () => window.__isle.spark.step(3)); await wait(300);
  check('off and on again: two more', (await stats()).launched === s1.launched + 2, await stats());
  await put(ann, X, Y, Z, I.lever); await E(ann, () => window.__isle.spark.step(3));

  // a show: a button, two at once, then a delay and a star
  await put(ann, X + 6, Y, Z, I.button); await put(ann, X + 6, Y, Z + 1, I.wire);
  await put(ann, X + 5, Y, Z + 1, FW); await put(ann, X + 7, Y, Z + 1, FW);
  await put(ann, X + 6, Y, Z + 2, I.wire); await put(ann, X + 6, Y, Z + 3, I.delay + 2); await put(ann, X + 6, Y, Z + 4, I.wire); await put(ann, X + 6, Y, Z + 5, FW);
  await E(ann, ([X, Y, Z]) => { const s = window.__isle.spark; s.edit(X + 5, Y, Z + 1, 'burst red'); s.edit(X + 7, Y, Z + 1, 'ring blue'); s.edit(X + 6, Y, Z + 3, '8'); s.edit(X + 6, Y, Z + 5, 'star gold'); }, [X, Y, Z]);
  await wait(1500); // the cooldown from the lever's rockets
  const t0 = await stats();
  await put(ann, X + 6, Y, Z, I.buttonOn); await E(ann, () => window.__isle.spark.step(2)); await wait(200);
  const t1 = await stats();
  check('a button: the first two go up at once', t1.launched - t0.launched === 2, [t0, t1]);
  await put(ann, X + 6, Y, Z, I.button); await E(ann, () => window.__isle.spark.step(10)); await wait(300);
  const t2 = await stats();
  check('then, after the delay, the star', t2.launched - t0.launched === 3 && t2.last.shape === 'star', t2);

  // saved
  await E(ann, () => new Promise((r) => setTimeout(r, 700)));
  const saved = await E(ann, (i) => JSON.parse(localStorage.getItem('voxel-isle-spark') || '[]').find((q) => q[0] === i), IDX(X, Y, Z + 2));
  check('its setting is saved', !!saved && saved[1] === 'heart pink high x2', saved);

  // help and the showroom
  check('/fireworkblock explains it', await E(ann, () => window.__isle.cmd('/fireworkblock')) !== false);
  check('/help lists it', await E(ann, () => { window.__isle.cmd('/help'); return /fireworkblock/.test(document.getElementById('chatLog') ? document.getElementById('chatLog').textContent : document.body.textContent); }));
  await play(ann);
  await E(ann, () => window.__isle.cmd('/sparktest'));
  await ann.waitForFunction((b) => { const P = window.__isle.player; let n = 0; for (let x = Math.floor(P.x) - 40; x <= P.x + 40; x++) for (let z = Math.floor(P.z) - 30; z <= P.z + 30; z++) for (let y = Math.floor(P.y) - 3; y <= P.y + 3; y++) if (window.__isle.get(x, y, z) === b) n++; return n >= 5; }, FW, { timeout: 20000 }).catch(() => {});
  const show = await E(ann, (b) => { const P = window.__isle.player, out = []; for (let x = Math.floor(P.x) - 40; x <= P.x + 40; x++) for (let z = Math.floor(P.z) - 30; z <= P.z + 30; z++) for (let y = Math.floor(P.y) - 3; y <= P.y + 3; y++) if (window.__isle.get(x, y, z) === b) out.push(window.__isle.spark.meta((y * 496 + z) * 496 + x)); return out; }, FW);
  check('/sparktest has a fireworks corner: five set up for a show', show.length === 5 && show.includes('heart pink high'), show);

  // ---- a room ----
  await ann.keyboard.press('Escape'); await wait(200);
  await E(ann, () => document.getElementById('nHost').click());
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000, polling: 250 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await play(bo); await play(ann);
  await E(bo, ([X, Y, Z]) => { const P = window.__isle.player; P.fly = true; P.x = X + 3; P.y = Y + 2; P.z = Z + 12; }, [X, Y, Z]);
  await E(ann, ([X, Y, Z]) => { const P = window.__isle.player; P.fly = true; P.x = X + 3; P.y = Y + 2; P.z = Z + 10; }, [X, Y, Z]);
  await wait(1000);
  await put(ann, X + 10, Y, Z, I.lever); await put(ann, X + 10, Y, Z + 1, I.wire); await put(ann, X + 10, Y, Z + 2, FW);
  await E(ann, ([x, y, z]) => window.__isle.spark.edit(x, y, z, 'ring green'), [X + 10, Y, Z + 2]);
  await bo.waitForFunction((i) => window.__isle.spark.meta(i) === 'ring green', IDX(X + 10, Y, Z + 2), { timeout: 15000 }).catch(() => {});
  check('a guest gets the block and its setting', (await E(bo, (i) => window.__isle.spark.meta(i), IDX(X + 10, Y, Z + 2))) === 'ring green');
  const b0 = await stats(bo);
  await put(ann, X + 10, Y, Z, I.leverOn);
  await bo.waitForFunction((n) => window.__isle.fwk.stats().launched > n, b0.launched, { timeout: 15000 }).catch(() => {});
  const b1 = await stats(bo);
  check('the host’s lever sends it up on the guest’s screen too', b1.launched > b0.launched && b1.last && b1.last.shape === 'ring', [b0, b1]);
  await bo.close();

  // ---- a phone ----
  const ph = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  await play(ph);
  if (await E(ph, () => window.__isle.camAt().third)) { await ph.tap('#bView'); await wait(300); }
  await put(ph, 80, 14, 88, FW);
  await E(ph, () => { const P = window.__isle.player; P.fly = false; P.x = 80.5; P.y = 13; P.z = 91.5; const ey = P.y + 1.62, dx = 0, dy = 14.5 - ey, dz = 88.5 - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.vx = P.vy = P.vz = 0; });
  await wait(600);
  await ph.tap('#bPlace'); await wait(400);
  const box = await E(ph, () => ({ open: document.activeElement && document.activeElement.id === 'chatIn' || !!(document.getElementById('chat') && !document.getElementById('chat').hidden), ph: document.getElementById('chatIn').placeholder }));
  check('on a phone, Place on the block opens its setting', /burst, ring, willow, heart, star/.test(box.ph), box);

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
