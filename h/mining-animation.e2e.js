// Breaking a block in survival: the cracks on the block grow through ten stages as you dig, show only while you're
// digging, and your arm swings with every hit. Run: NODE_PATH=/opt/node-tools/node_modules node h/mining-animation.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18188, URL = 'http://localhost:' + PORT + '/?layout=classic';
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

  // a stone block on flat ground, 6 blocks ahead, dug in survival
  const spot = await I(() => {
    const I = window.__isle; I.player.fly = false; I.gm.set('survival');
    const x = Math.floor(I.player.x), z = Math.floor(I.player.z) - 6, g = I.world.top(x, z);
    I.shape.place(x, g + 1, z, 3);
    return { x: x, y: g + 1, z: z, need: I.gm.mineT(3) * 1000 };
  });
  check('no cracks before digging', (await I(() => window.__isle.crack.visible())) === false);

  // dig: hit the block over about a second. The page is slow under the headless browser, so the swing and the dig's
  // progress are read straight after each hit, and the frame-driven cracks are polled for afterwards.
  // dig for about a second: hit, let a frame run, and read the cracks after each frame
  const dig = await a.evaluate(async (s) => {
    const C = window.__isle.crack, out = { swing: false, u: [], visible: false, maxStage: -1 };
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const t0 = performance.now();
    // keep digging until the cracks have reached a few stages, or give up after 12 seconds
    while (performance.now() - t0 < 12000 && !(out.maxStage >= 3)) {
      C.hit(s.x, s.y, s.z);
      out.swing = out.swing || C.swinging();
      out.u.push(C.progress());
      await frame();
      out.visible = out.visible || C.visible();
      out.maxStage = Math.max(out.maxStage, C.stage());
    }
    return out;
  }, spot);
  check('cracks show while the block is being dug', dig.visible);
  check('the cracks grow through the stages', dig.maxStage >= 2, dig.maxStage);
  check('the cracks stop at the tenth stage', dig.maxStage <= 9, dig.maxStage);
  check('the arm swings on each hit', dig.swing);
  check('the dig gets well under way (past half way at some point)', Math.max(...dig.u) > 0.5, dig.u.slice(0, 6));

  // the cracks appear while you dig, and grow through the stages as the dig goes on
  let sawVisible = false, maxStage = -1;
  for (let k = 0; k < 60 && !(sawVisible && maxStage >= 2); k++) {
    await wait(200);
    sawVisible = sawVisible || (await I(() => window.__isle.crack.visible()));
    maxStage = Math.max(maxStage, await I(() => window.__isle.crack.stage()));
  }

  // stop hitting: the cracks fade away shortly after
  let faded = false;
  for (let k = 0; k < 60 && !faded; k++) {
    await wait(200);
    faded = !(await I(() => window.__isle.crack.visible()));
  }
  check('the cracks fade once you stop digging', faded);

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
