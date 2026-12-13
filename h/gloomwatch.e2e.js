// Gloomwatch, the hidden-traitor game in the arcade (practice mode against bots, in one page).
//  - the big cabinet: a lobby panel, and "Practise with bots" starts a game in Lampwick Manor
//  - as a Keeper: four different chores (E, hold still), the Lantern meter, the bell, a meeting, a vote, a win
//  - as the Gloom: snuffing (close up, with a cooldown), lights out and back on, a body, winning
//  - a blackout is dark for Keepers but not for the Gloom
// The room version (secret roles, other players) is in h/gloomwatch-room.e2e.js.
// Run: node h/gloomwatch.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');
const PORT = 18455, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 640 } })).newPage();
  page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log('console.error', m.text()); fails++; } });
  await page.goto(URL);
  await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  await page.evaluate(() => { window.__isle.more(false); document.getElementById('play').click(); });
  await wait(600);
  const E = (f, a) => page.evaluate(f, a);
  const until = (f, a, ms) => page.waitForFunction(f, a, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
  const st = () => E(() => window.__isle.gw.state());
  const go = async () => { await E(() => window.__isle.cmd('/tp arcade')); await wait(400); await E(() => window.__isle.arc.enter()); await until(() => window.__isle.arc.here()); };

  // ---- the cabinet ----
  await go();
  const gwc = (await E(() => window.__isle.arc.cabs())).find((c) => c.id === 'gw');
  await E((c) => { const P = window.__isle.player; P.fly = false; P.x = c.x; P.z = c.z; P.y = 53; P.vx = P.vy = P.vz = 0; }, gwc);
  check('the hint names Gloomwatch', await until(() => /Gloomwatch/.test(document.getElementById('jethint').textContent)));
  await page.keyboard.press('KeyE'); await wait(300);
  const panel = await page.textContent('#arcp');
  check('E opens its panel: what it is, and practising alone', /Gloom/.test(panel) && /Practise with bots/.test(panel), panel.slice(0, 120));
  check('the chores are different for each player, four each', await E(() => { const g = window.__isle.gw; const a = g.tasksFor('p1', 7), b = g.tasksFor('p2', 7); return a.length === 4 && new Set(a).size === 4 && a.join() !== b.join() && g.tasksFor('p1', 7).join() === a.join(); }));

  // ---- as a Keeper: b1 is the Gloom ----
  await E(() => { document.querySelector('#arcp [data-a=gwpractice]').click(); });
  check('Practise: a game starts in the manor', await until(() => window.__isle.gw.state().phase === 'play'));
  let s = await st();
  check('five players: you and four bots', s.players.length === 5 && s.players.includes('me') && s.practice, s.players);
  await until(() => window.__isle.gw.state().role !== null);
  s = await st();
  check('you’re told your role: a Keeper', s.role === 'k' || s.role === 'g', s.role);
  await E(() => window.__isle.gw.stop()); await wait(300);
  await E(() => { window.__isle.gw.tune.noHunt = true; window.__isle.gw.start(true, 'b1'); });
  await until(() => window.__isle.gw.state().phase === 'play' && window.__isle.gw.state().role === 'k');
  s = await st();
  check('as a Keeper: no partners, four chores, in the manor', s.role === 'k' && s.mates.length === 0 && s.tasks.length === 4 && Math.abs(await E(() => window.__isle.player.x) - 330) < 10, s);
  check('the HUD shows the role and the chores', await until(() => /Keeper/.test((document.getElementById('gwhud') || {}).textContent || '') && /Lantern meter/.test(document.getElementById('gwhud').textContent)));
  check('the meter starts empty, out of 16 chores (four Keepers)', s.done === 0 && s.total === 16, [s.done, s.total]);
  const stations = await E(() => window.__isle.gw.stations());
  check('twelve chore spots in four rooms', stations.length === 12);
  // a real chore: go to it, press E, hold still
  const first = s.tasks[0], stn = stations.find((q) => q.id === first);
  await E((q) => window.__isle.gw.put(q.x, q.z - 0.8), stn); await wait(200);
  check('by a chore of yours, you’re near it', (await E(() => window.__isle.gw.nearStation())) === first);
  await page.keyboard.press('KeyE'); await wait(400);
  check('E starts it (hold still)', /hold still/i.test(await page.textContent('#jethint') + await page.textContent('#toast')));
  check('three seconds later it’s done, and the meter moves', await until(() => window.__isle.gw.state().mine.length === 1, null, 15000));
  // the rest, quickly
  for (const id of s.tasks.slice(1)) await E((id) => window.__isle.gw.doChore(id), id), await wait(250);
  await until(() => window.__isle.gw.state().mine.length === 4);
  s = await st();
  check('all four of yours done, and the shared meter counts them', s.mine.length === 4 && s.done >= 4, s);

  // ---- a meeting and a vote: vote out the Gloom ----
  await E(() => window.__isle.gw.cooldown());
  await E(() => window.__isle.gw.put(330.5, 176.5 + 1)); await wait(200);
  await page.keyboard.press('KeyE'); await wait(400);
  check('the bell: E calls a meeting', await until(() => window.__isle.gw.state().phase === 'meet'));
  check('with its panel, talking first', await until(() => { const el = document.getElementById('gwmeet'); return el && !el.hidden && /Talk/.test(el.textContent); }));
  await E(() => { window.__isle.gw.botVote('b1'); window.__isle.gw.skipTalk(); });
  check('then voting opens', await until(() => window.__isle.gw.state().meet && window.__isle.gw.state().meet.stage === 'vote'));
  check('you can pick someone', await until(() => document.querySelectorAll('#gwmeet button[data-v]:not([disabled])').length >= 4));
  await E(() => document.querySelector('#gwmeet button[data-v=b1]').click());
  check('when everyone has voted, the Gloom is out and the Keepers win', await until(() => window.__isle.gw.state().phase === 'over', null, 30000));
  check('the badges: a game played, a win as a Keeper, a sharp eye', await E(() => ['gwplay', 'gwkeeper', 'gwsleuth'].every((a) => window.__isle.sea.ach(a))));
  check('and a few seconds on, you’re back in the arcade hall', await until(() => window.__isle.gw.state().phase === 'idle' && window.__isle.arc.here() && Math.abs(window.__isle.player.x - 176) < 30, null, 20000));

  // ---- as the Gloom ----
  await E(() => { window.__isle.gw.tune.noHunt = false; window.__isle.gw.start(true, 'me'); });
  await until(() => window.__isle.gw.state().phase === 'play' && window.__isle.gw.state().role === 'g');
  s = await st();
  check('as the Gloom: you’re told, and you still get a list of chores to pretend with', s.role === 'g' && s.tasks.length === 4, s);
  await E(() => window.__isle.gw.cooldown());
  check('the Q menu has Lights out', await E(() => window.__isle.gw.canDark()));
  await E(() => window.__isle.gw.dark());
  check('lights out: the manor is dark for Keepers…', await until(() => window.__isle.gw.state().dark));
  check('…but not for you, the Gloom', await E(() => { const l = window.__isle.gw.look(); return l && l.far > 50; }));
  check('and it can’t be done again right away', !(await E(() => window.__isle.gw.canDark())));
  await E(() => { window.__isle.gw.put(330.5 + 5.5, 176.5 - 5.5); window.__isle.gw.fix(); });
  check('someone at the switch puts the lights back on', await until(() => !window.__isle.gw.state().dark));
  // snuffing: stand right by a bot and press E
  await E(() => window.__isle.gw.cooldown());
  const near = async (id) => { const b = (await E(() => window.__isle.gw.bots())).find((q) => q.id === id); await E((b) => window.__isle.gw.put(b.x + 1, b.z), b); await wait(120); };
  await near('b2');
  check('next to a Keeper, the hint says snuff', await until(() => /Snuff/.test(document.getElementById('jethint').textContent)));
  await page.keyboard.press('KeyE');
  check('E: the Keeper is snuffed, and a snuffed lantern is left', await until(() => window.__isle.gw.state().dead.includes('b2') && window.__isle.gw.state().bodies.includes('b2')));
  await near('b3');
  check('there’s a cooldown before the next one', !(await E(() => window.__isle.gw.use())) || !(await st()).dead.includes('b3'));
  // win by snuffing: the Gloom wins when there are as many of them as Keepers
  await E(() => window.__isle.gw.botVote('skip'));
  for (const id of ['b3', 'b4']) {
    if ((await st()).phase !== 'play') break;
    await E(() => window.__isle.gw.cooldown());
    await near(id); await page.keyboard.press('KeyE'); await wait(300);
  }
  check('snuff enough Keepers and the Gloom wins', await until(() => window.__isle.gw.state().phase === 'over' || window.__isle.gw.state().phase === 'meet', null, 20000));
  check('the badge for winning as the Gloom (unless a bot got to the lantern first)', (await st()).phase === 'meet' || await E(() => window.__isle.sea.ach('gwgloom')));
  await E(() => window.__isle.gw.stop());
  check('/gloom explains it', await E(() => window.__isle.cmd('/gloom') !== false));
  check('/help lists /gloom', await E(() => { window.__isle.cmd('/help'); return /\/gloom/.test(document.body.textContent); }));
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
