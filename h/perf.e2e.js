// Phase 1 (performance): greedy meshing and far-detail culling, in a real browser.
//  - the ground is greedy-meshed (fewer triangles than one quad per face) and ?greedy=0 still gives the old mesher
//  - building and breaking on a joined stretch updates it correctly
//  - far detail is skipped only while drawing: after each frame everything the game showed is shown again
//  - the debug screen reports both
// Run: node h/perf.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, '..', 'public'), PORT = 18191;
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; fs.readFile(path.join(PUB, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.png') ? 'image/png' : 'text/html' }); r.end(d); }); });

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (q) => {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
    page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
    await page.goto('http://localhost:' + PORT + '/?layout=classic' + (q || ''));
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 180000 });
    await page.waitForFunction(() => window.__isle.dirtyCount() === 0, null, { timeout: 180000 });
    return page;
  };
  const old = await open('&greedy=0');
  const t0 = await old.evaluate(() => window.__isle.chunkTris());
  check('?greedy=0 draws one quad per face', (await old.evaluate(() => window.__isle.debug.lod().greedy)) === false);
  await old.context().close();

  const p = await open('');
  check('the ground is greedy-meshed (WebGL2)', (await p.evaluate(() => window.__isle.debug.lod().greedy)) === true);
  const t1 = await p.evaluate(() => window.__isle.chunkTris());
  check('with fewer triangles for the same island (' + t0.o + ' → ' + t1.o + ')', t1.o < t0.o * 0.9, [t0.o, t1.o]);
  check('glass, water and the rest are drawn as before', t1.t === t0.t && t1.w === t0.w);

  // build on and break a flat stretch: the chunk is rebuilt and the world is right
  await p.evaluate(() => window.__isle.more(false)); await p.click('#play').catch(() => {});
  const spot = await p.evaluate(() => { const I = window.__isle; for (let z = 60; z < 300; z++) for (let x = 60; x < 300; x++) { let y = 79; while (y > 0 && I.get(x, y, z) === 0) y--; if (I.get(x, y, z) === 1 && I.get(x + 1, y, z) === 1 && I.get(x, y, z + 1) === 1 && I.get(x + 1, y + 1, z) === 0) return [x, y, z]; } return null; });
  check('found a flat patch of grass', !!spot, spot);
  const tA = (await p.evaluate(() => window.__isle.chunkTris())).o;
  await p.evaluate(([x, y, z]) => { window.__isle.setBlock(x, y + 1, z, 3); }, spot);
  await p.waitForFunction(() => window.__isle.dirtyCount() === 0, null, { timeout: 30000 });
  check('a block built on it is there', (await p.evaluate(([x, y, z]) => window.__isle.get(x, y + 1, z), spot)) === 3);
  const tB = (await p.evaluate(() => window.__isle.chunkTris())).o;
  check('and the ground around it is re-meshed (more faces)', tB > tA, [tA, tB]);
  await p.evaluate(([x, y, z]) => { window.__isle.setBlock(x, y + 1, z, 0); }, spot);
  await p.waitForFunction(() => window.__isle.dirtyCount() === 0, null, { timeout: 30000 });
  const tC = (await p.evaluate(() => window.__isle.chunkTris())).o;
  check('breaking it joins the stretch up again', tC === tA, [tA, tC]);

  // far detail: high up, plenty is skipped, and all of it is shown again after the frame
  await p.evaluate(() => { const P = window.__isle.player; P.fly = true; P.x = 176.5; P.y = 60; P.z = 176.5; P.yaw = 0.9; P.pitch = -0.5; });
  await wait(2500);
  const l = await p.evaluate(() => window.__isle.debug.lod());
  check('far detail: small and fogged pieces are skipped (' + l.cut + ' + ' + l.fog + ' of ' + l.n + ')', l.on && l.cut > 100, l);
  check('and nothing is left hidden between frames', l.held === 0, l);
  const calls = async () => p.evaluate(() => { window.__isle.renderTime(1); return window.__isle.renderInfo().calls; });
  const cOn = await calls();
  await p.evaluate(() => window.__isle.debug.lod(false));
  const cOff = await calls();
  await p.evaluate(() => window.__isle.debug.lod(true));
  await wait(600);
  check('it saves draw calls (' + cOff + ' → ' + cOn + ')', cOn < cOff, [cOff, cOn]);
  await p.keyboard.press('F3'); await wait(600);
  const txt = await p.evaluate(() => window.__isle.debug.text());
  check('the debug screen shows the mesher and far detail', /Ground: greedy/.test(txt) && /Far detail: \d+ too small/.test(txt), txt.slice(0, 300));

  await browser.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
