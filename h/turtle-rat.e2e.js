// Shelly the turtle and Remy the rat: both build and animate as pets. Shelly's owners get the members' lounge,
// business class on the jumbo and the grappling hook; Remy's get none of those. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/turtle-rat.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18183, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  for (const id of ['turtle', 'rat']) {
    check(id + ' builds a pet model with legs', await a.evaluate((id) => window.__isle.petKinds.model(id), id));
    check(id + ' has a home in the world', await a.evaluate((id) => !!window.__isle.petKinds.home(id), id));
  }
  const homeOk = await a.evaluate(() => { const h = window.__isle.petKinds.home('turtle'); return !!h && h.y > 10; });
  check('the turtle lives on the beach, above the sea', homeOk, await a.evaluate(() => window.__isle.petKinds.home('turtle')));

  await a.evaluate(() => window.__isle.setSkin({ pet: 'turtle' }));
  await wait(200);
  const t = await a.evaluate(() => window.__isle.petKinds.perks());
  check('a turtle owner may use the members’ lounge', t.lounge === true, t);
  check('a turtle owner rides business class on the jumbo', t.biz === true, t);
  check('a turtle owner has the grappling hook', t.hook === true, t);

  await a.evaluate(() => window.__isle.setSkin({ pet: 'rat' }));
  await wait(200);
  const r = await a.evaluate(() => window.__isle.petKinds.perks());
  check('a rat owner does not get the members’ lounge', r.lounge === false, r);
  check('a rat owner does not get business class', r.biz === false, r);
  check('a rat owner does not get the grappling hook', r.hook === false, r);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
