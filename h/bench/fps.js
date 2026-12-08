// FPS benchmark: loads the game, stands at three fixed spots looking the same way, waits for every chunk to be
// built, then samples the frame rate and what the graphics card draws. Run before and after a change and compare.
// renderMs is the steadiest number: the median time to draw one frame and wait for it to finish.
// Run: node h/bench/fps.js [label] [extra query, e.g. '&greedy=0']   (headless Chromium draws in software, so compare runs on the same machine only)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, '..', '..', 'public');
const PORT = 18299;
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  fs.readFile(path.join(PUB, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); });
});
const SPOTS = [['meadow', 80.5, 14, 92.5, 0.6, -0.15], ['coast', 200.5, 30, 250.5, 2.4, -0.35], ['high', 176.5, 60, 176.5, 0.9, -0.5]];
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 600 } })).newPage();
  const t0 = Date.now();
  await p.goto('http://localhost:' + PORT + '/?layout=classic' + (process.argv[3] || ''));
  await p.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 180000 });
  const loadMs = Date.now() - t0;
  await p.evaluate(() => window.__isle.more(false));
  await p.click('#play').catch(() => {});
  const out = { label: process.argv[2] || 'run', loadMs, spots: {} };
  for (const [name, x, y, z, yaw, pitch] of SPOTS) {
    await p.evaluate(([x, y, z, yaw, pitch]) => { const P = window.__isle.player; P.fly = true; P.x = x; P.y = y; P.z = z; P.yaw = yaw; P.pitch = pitch; P.vx = P.vy = P.vz = 0; }, [x, y, z, yaw, pitch]);
    await p.waitForFunction(() => window.__isle.dirtyCount() === 0, null, { timeout: 180000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1500)); await p.evaluate(() => window.__isle.debug.reset()); await new Promise((r) => setTimeout(r, 8000));
    out.spots[name] = await p.evaluate(() => { const s = window.__isle.debug.stats(), i = window.__isle.renderInfo(); return { renderMs: +window.__isle.renderTime(15).toFixed(1), fps: +s.fps.toFixed(1), avgMs: +s.avg.toFixed(1), workMs: +s.work.toFixed(1), calls: i.calls, triangles: i.triangles, lod: window.__isle.debug.lod() }; });
  }
  console.log(JSON.stringify(out));
  await b.close(); srv.close(); process.exit(0);
})();
