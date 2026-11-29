// Up and down the sky: a hook fired straight up, with nothing to catch, takes an owl owner into the sky and lands them
// on the big island; falling out of the sky drops them back on the earth, near where they came up. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/sky-void.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18198, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
  await page.goto(URL);
  await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  const a = page;
  await a.evaluate(() => { if (!document.getElementById('overlay').classList.contains('hidden')) document.getElementById('play').click(); });
  await wait(900);
  const I = (fn, arg) => a.evaluate(fn, arg);

  // an owl owner on open ground, aimed straight up
  await I(() => {
    const I = window.__isle; I.setSkin({ pet: 'hoot' }); I.player.fly = false; I.gm.set('survival');
    const x = 80, z = 92, g = I.world.top(x, z);
    I.player.x = x + 0.5; I.player.z = z + 0.5; I.player.y = g + 1; I.player.vx = I.player.vy = I.player.vz = 0;
  });
  await wait(1200);
  // find the pitch that looks straight up
  let up = await I((p) => window.__isle.gh.aim(p), 1.4);
  if (up < 0.85) up = await I((p) => window.__isle.gh.aim(p), -1.4);
  check('the aim is straight up', up > 0.85, up);
  const home = await I(() => window.__isle.gh.state());
  check('firing up enters the sky', await I(() => window.__isle.gh.fire()) && (await I(() => window.__isle.gh.state())).kind === 'sky');
  await wait(3000);
  const sky = await I(() => window.__isle.gh.state());
  check('you land on the sky island', sky.kind === 'sky' && sky.y > 42 && sky.y < 50, sky);

  // fall out of the sky: back to the earth, near where you came up
  await I(() => { const I = window.__isle; I.player.x = 200.5; I.player.z = 200.5; I.player.y = 5; I.player.vx = I.player.vy = I.player.vz = 0; });
  await wait(3000);
  const back = await I(() => window.__isle.gh.state());
  check('falling out of the sky returns you to the earth', back.on === false && back.kind === null, back);
  check('you land back on the earth near where you came up', Math.abs(back.x - home.x) < 2 && Math.abs(back.z - home.z) < 2 && back.y > 10 && back.y < 40, { back: back, home: home });

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
