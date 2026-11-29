// Corner stairs: a corner is a full half-block with one quarter standing on it. Standing on the quarter puts you a
// whole block up; standing on the other three quarters puts you half a block up. Run:
// NODE_PATH=/opt/node-tools/node_modules node h/corner-stairs.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18196, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  const spot = await I(() => {
    const I = window.__isle; I.player.fly = false; I.gm.set('creative');
    const x = Math.floor(I.player.x), z = Math.floor(I.player.z) - 8, g = I.world.top(x, z);
    return { x: x, z: z, g: g };
  });
  // a flat stone floor for the test
  await I((s) => {
    const I = window.__isle;
    for (let z = s.z - 1; z <= s.z + 6; z++) for (let x = s.x - 1; x <= s.x + 6; x++) {
      for (let y = s.g + 1; y < s.g + 40; y++) I.shape.place(x, y, z, 0);
      I.shape.place(x, s.g, z, 3);
    }
    return true;
  }, spot);
  // four inner corner stairs (wood), one per way round, each on its own cell
  const cells = [[0, 0], [3, 0], [0, 3], [3, 3]];
  for (let d = 0; d < 4; d++) {
    const cx = spot.x + cells[d][0], cz = spot.z + cells[d][1];
    const y = spot.g + 1;
    await I((a) => window.__isle.shape.place(a[0], a[1], a[2], 200 + a[3]), [cx, y, cz, d]);
    // the three solid quarters: the notch is the quarter at cornerQuad(d)
    const quarters = [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [0.5, 0.5, 1, 1], [0, 0.5, 0.5, 1]];
    const notch = quarters[d];
    for (let q = 0; q < 4; q++) {
      if (q === d) continue;
      const qq = quarters[q];
      const px = cx + (qq[0] + qq[2]) / 2, pz = cz + (qq[1] + qq[3]) / 2;
      await I((p) => window.__isle.shape.put(p[0], p[1] + 3, p[2]), [px, y, pz]);
      let feet = null, same = 0;
      for (let k = 0; k < 120 && same < 4; k++) {
        await wait(250);
        const f = await I(() => window.__isle.shape.feet());
        same = feet !== null && Math.abs(f - feet) < 1e-3 ? same + 1 : 0;
        feet = f;
      }
      check('inner corner ' + d + ': standing on solid quarter ' + q + ' puts you a whole block up',
        Math.abs(feet - (y + 1)) < 0.06, { feet: feet, want: y + 1 });
    }
  }

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
