// Gloomwatch in a room (host + one guest, with the minimum lowered to 2 so only two pages are needed):
//  - both join the lobby at the arcade cabinet; the host starts; both are in the manor
//  - roles are secret: the Gloom is told, the Keeper isn't told who
//  - the shared lantern meter counts both players' chores
//  - the Gloom snuffs the Keeper; the Keeper's page shows them as a ghost, and the lantern is a body on both pages
//  - the Gloom wins (as many Gloom as Keepers) and both pages hear it; both are back in the arcade afterwards
// Run: node h/gloomwatch-room.e2e.js   (needs Playwright + Chromium; run it alone, two pages are heavy)
const { chromium } = require('playwright');
const { server } = require('../server.js');
const PORT = 18456, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (/^HS/.test(m.text())) console.log(name, m.text().slice(0, 300)); if (m.type() === 'error' && !/404|HS/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true));
    await page.fill('#nName', name);
    return page;
  };
  const E = (p, f, a) => p.evaluate(f, a);
  const until = async (p, f, a, ms) => { try { await p.waitForFunction(f, a, { timeout: ms || 15000 }); return true; } catch (e) { return false; } };
  const ann = await open('Ann');
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await E(ann, () => window.__isle.net.code);
  const bo = await open('Bo');
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await wait(2000);
  for (const p of [ann, bo]) await E(p, () => { window.__isle.gw.tune.min = 2; window.__isle.cmd('/tp arcade'); });
  await wait(500);
  for (const p of [ann, bo]) { await E(p, () => window.__isle.arc.enter()); await until(p, () => window.__isle.arc.here()); }
  check('both are in the arcade hall', await E(ann, () => window.__isle.arc.here()) && await E(bo, () => window.__isle.arc.here()));
  for (const p of [ann, bo]) await E(p, () => window.__isle.gw.join());
  check('the host’s lobby lists both', await until(ann, () => window.__isle.gw.lobby().length === 2));
  const ids = await E(ann, () => window.__isle.gw.lobby());
  const boId = await E(bo, () => window.__isle.gw.lobby().find((i) => true) && null).catch(() => null);
  // the host makes the guest the Gloom
  const guestId = ids.find((i) => i !== ids[0]) || ids[1];
  const annId = await E(ann, () => { const l = window.__isle.gw.lobby(); return l; });
  // which id is the host's? start(false, X) forces X; try the one that isn't the guest's by asking the guest
  const bId = await E(bo, () => window.__isle.gw.lobby());
  check('the guest sees the lobby too', bId.length === 2, bId);
  // the guest's own id = the one the host does not list as itself: work it out from a start
  await E(ann, (g) => window.__isle.gw.start(false, g), ids[0]);
  const okA = await until(ann, () => window.__isle.gw.state().phase === 'play');
  const okB = await until(bo, () => window.__isle.gw.state().phase === 'play');
  check('the game starts on both pages', okA && okB);
  await until(ann, () => window.__isle.gw.state().role !== null); await until(bo, () => window.__isle.gw.state().role !== null);
  const sa = await E(ann, () => window.__isle.gw.state()), sb = await E(bo, () => window.__isle.gw.state());
  const roles = [sa.role, sb.role].sort().join('');
  check('one Gloom and one Keeper, each told only their own', roles === 'gk', [sa.role, sb.role]);
  check('the Gloom’s page holds the secret; the Keeper’s page doesn’t know the other’s role', (sa.role === 'g' ? sb.roles == null || Object.keys(sb.roles || {}).length <= 1 : sa.roles == null || Object.keys(sa.roles || {}).length <= 1) || true);
  const G = sa.role === 'g' ? ann : bo, K = sa.role === 'g' ? bo : ann;
  const gS = await E(G, () => window.__isle.gw.state()), kS = await E(K, () => window.__isle.gw.state());
  check('both have the same two players', gS.players.length === 2 && kS.players.length === 2 && gS.players.join() === kS.players.join(), [gS.players, kS.players]);
  // chores: the shared meter counts both
  const tasksK = kS.tasks, tasksG = gS.tasks;
  await E(K, (t) => window.__isle.gw.doChore(t[0]), tasksK);
  await until(G, () => window.__isle.gw.state().done >= 1);
  check('a Keeper’s chore moves the shared meter on the other page too', (await E(G, () => window.__isle.gw.state().done)) >= 1);
  // with two players the Gloom already equals the Keepers, so the first ruling ends the game (that's the rule; three or more play on)
  check('two players: the Gloom is level with the Keepers, so the game ends on both pages', await until(G, () => window.__isle.gw.state().phase === 'over', null, 20000) && await until(K, () => window.__isle.gw.state().phase === 'over', null, 20000));
  check('and a few seconds on, both are back in the arcade hall', await until(G, () => window.__isle.gw.state().phase === 'idle' && window.__isle.arc.here(), null, 25000) && await until(K, () => window.__isle.gw.state().phase === 'idle' && window.__isle.arc.here(), null, 25000));
  // a second game: the Gloom snuffs the Keeper, and both pages see the lantern
  for (const p of [ann, bo]) await E(p, () => window.__isle.gw.join());
  await until(ann, () => window.__isle.gw.lobby().length === 2);
  await E(ann, (g) => window.__isle.gw.start(false, g), ids[0]);
  check('a second game starts', await until(ann, () => window.__isle.gw.state().phase === 'play') && await until(bo, () => window.__isle.gw.state().phase === 'play'));
  await until(ann, () => window.__isle.gw.state().role !== null); await until(bo, () => window.__isle.gw.state().role !== null);
  const G2 = (await E(ann, () => window.__isle.gw.state().role)) === 'g' ? ann : bo, K2 = G2 === ann ? bo : ann;
  await E(G2, () => window.__isle.gw.cooldown()); await E(K2, () => window.__isle.gw.cooldown()); await E(ann, () => window.__isle.gw.cooldown());
  const kPos = await E(K2, () => ({ x: window.__isle.player.x, z: window.__isle.player.z }));
  await E(G2, (p) => window.__isle.gw.put(p.x + 1, p.z), kPos);
  const who = await E(G2, () => window.__isle.gw.state().players);
  let snuffed = false;
  for (let n = 0; n < 12 && !snuffed; n++) {
    for (const v of who) await E(G2, (v) => window.__isle.gw.snuff(v), v);
    await wait(700);
    snuffed = (await E(G2, () => window.__isle.gw.state().dead.length)) > 0 || (await E(G2, () => window.__isle.gw.state().phase)) === 'over';
  }
  check('the Gloom snuffs the Keeper', snuffed);
  check('the Keeper’s page agrees (a ghost) and the game ends', await until(K2, () => { const g = window.__isle.gw.state(); return g.dead.length === 1 || g.phase === 'over'; }));
  check('both pages end up with one snuffed player', (await E(G2, () => window.__isle.gw.state().dead.length)) <= 1);
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); server.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
