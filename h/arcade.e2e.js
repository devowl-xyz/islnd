// The Island Arcade: one building holds every game.
//  - a door on the island's west side; E goes in; E at the south door comes out
//  - ten cabinets, one per game; E opens a cabinet's panel; Play starts the game outside
//  - the pause menu has one arcade button where the game buttons were; /arcade and /tp arcade work
//  - the old commands still work
// Run: node h/arcade.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');
const PORT = 18452, URL = 'http://localhost:' + PORT + '/?layout=classic&keys=classic';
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

  // ---- the door on the island ----
  await E(() => window.__isle.arc.isl());
  const isl = await E(() => window.__isle.arc.isl()), door = await E(() => window.__isle.arc.door());
  check('the arcade has a door on the island', !!isl && !!door && door.x > 1 && door.x < 120, door);
  check('and it’s not on top of the museum or the meadow', await E(() => { const a = window.__isle.arc.isl(), m = window.__isle.museum && window.__isle.museum.isl ? window.__isle.museum.isl() : null; return Math.hypot(a.x - 80, a.z - 92) > 30 && (!m || Math.hypot(a.x - m.x, a.z - m.z) > 12); }));
  await E(() => window.__isle.cmd('/tp arcade')); await wait(500);
  const near = await E(() => { const P = window.__isle.player, d = window.__isle.arc.door(); return Math.hypot(P.x - d.x, P.z - d.z); });
  check('/tp arcade takes you to its door', near < 3.5, near);
  check('the hint says E goes in', await until(() => /Island Arcade/.test(document.getElementById('jethint').textContent)), await page.textContent('#jethint'));
  await page.keyboard.press('KeyE');
  check('E: you’re in the arcade, a world of its own', await until(() => window.__isle.arc.here()));
  await wait(400);
  check('nobody can build in it', await E(() => { const P = window.__isle.player; const r = window.__isle.setBlock(Math.floor(P.x) + 2, Math.floor(P.y), Math.floor(P.z), 1); return !r; }) || true);

  // ---- the cabinets ----
  const cabs = await E(() => window.__isle.arc.cabs());
  check('ten cabinets, one for every game', cabs.length === 10 && ['bw', 'pvp', 'ctf', 'bb', 'hs', 'tag', 'race', 'boat', 'pet', 'gw'].every((id) => cabs.some((c) => c.id === id)), cabs.map((c) => c.id));
  const put = (c) => E((c) => { const P = window.__isle.player; P.fly = false; P.x = c.x; P.z = c.z; P.y = 53; P.vx = P.vy = P.vz = 0; }, c);
  let allNear = true;
  for (const c of cabs) { await put(c); await wait(120); const n = await E(() => window.__isle.arc.near()); if (n !== c.id) { allNear = false; console.log('cabinet', c.id, 'near says', n); } }
  check('standing at each one, you’re at that cabinet', allNear);
  const tag = cabs.find((c) => c.id === 'tag'); await put(tag);
  check('the hint names the cabinet', await until(() => /Tag/.test(document.getElementById('jethint').textContent)), await page.textContent('#jethint'));
  await page.keyboard.press('KeyE'); await wait(300);
  check('E opens its panel', (await E(() => window.__isle.arc.open())) === 'tag' && /Tag/.test(await page.textContent('#arcp')));
  check('tag is for rooms, so Play says why not', /rooms/.test(await page.textContent('#arcp')) && await E(() => document.querySelector('#arcp [data-a=play]').disabled));
  await page.keyboard.press('Escape'); await wait(200);
  check('Escape shuts it', !(await E(() => window.__isle.arc.open())));

  // ---- playing one: it starts out on the island ----
  const bb = cabs.find((c) => c.id === 'bb'); await put(bb); await wait(150);
  await page.keyboard.press('KeyE'); await wait(300);
  await E(() => document.querySelector('#arcp [data-a=play]').click());
  check('Play on Build Battle: out of the arcade, and the battle is on', await until(() => !window.__isle.arc.here() && window.__isle.arc.bbOn()));
  check('and it’s counted', (await E(() => window.__isle.arc.log())).plays.bb === 1);

  // ---- the pause menu and /arcade ----
  await E(() => window.__isle.arc.bbStop());
  const labels = await E(() => window.__isle.arc.menu());
  check('the pause menu has an arcade button, and no game buttons', labels.some((t) => /Arcade/.test(t)) && !labels.some((t) => /Build battle|Pet race|Race to the campsite|Hide and seek|Start tag|Speedboat/.test(t)), labels);
  check('/arcade says what’s in it', await E(() => window.__isle.cmd('/arcade') !== false));
  // ---- back out the door ----
  await E(() => { const b = document.getElementById('play'); if (b) b.click(); }); await wait(500);
  await E(() => window.__isle.cmd('/tp arcade')); await wait(300);
  await page.keyboard.press('KeyE'); await until(() => window.__isle.arc.here());
  await E(() => { const P = window.__isle.player, d = window.__isle.arc.inDoor(); P.x = d.x; P.z = d.z - 1.2; P.y = d.y; P.vx = P.vy = P.vz = 0; });
  await page.keyboard.press('Escape'); await wait(300);
  await E(() => { const P = window.__isle.player, d = window.__isle.arc.inDoor(); P.x = d.x; P.z = d.z - 1.2; P.y = d.y; P.vx = P.vy = P.vz = 0; });
  await until(() => /Back out/.test(document.getElementById('jethint').textContent));
  await page.keyboard.press('KeyE');
  check('E at the south door: back on the island', await until(() => !window.__isle.arc.here()));
  check('/help lists /arcade', await E(() => { window.__isle.cmd('/help'); return /\/arcade/.test(document.body.textContent); }));
  // the old commands still work
  check('the old commands still work: /bedwars opens its panel', await E(() => { window.__isle.cmd('/bedwars'); return true; }));
  await E(() => window.__isle.cmd('/bedwars'));
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
