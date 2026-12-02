// The phone controls: every button shows the key it stands for (E, Space, LMB...) and every one is always there, not
// just in a vehicle. Run: NODE_PATH=/opt/node-tools/node_modules node h/touch-keys.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18218, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = { bJump: 'Space', bBreak: 'LMB', bPlace: 'RMB', bFly: '2× Space', bDown: 'Shift', bView: 'V', bFish: 'Q', bMap: 'M',
  bChat: 'Enter', bEmote: 'X', bTrick: 'Y', bBoard: 'E', bSpy: 'Z', bHook: 'C', bRope: 'H', bLetGo: 'J', bBridge: 'B' };

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
  await page.goto(URL);
  await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  await page.evaluate(() => { const p = document.getElementById('play'); if (p) p.click(); });
  await wait(1200);
  const info = await page.evaluate((expect) => {
    return Object.keys(expect).map(function (id) {
      const b = document.getElementById(id);
      if (!b) return { id: id, missing: true };
      const r = b.getBoundingClientRect();
      return { id: id, text: b.textContent, hidden: b.hidden || b.closest('[hidden]') !== null, visible: r.width > 0 && r.height > 0 && getComputedStyle(b).display !== 'none', title: b.title };
    });
  }, EXPECT);
  for (const i of info) {
    check(i.id + ' shows its key "' + EXPECT[i.id] + '"', !i.missing && i.text === EXPECT[i.id], i);
    check(i.id + ' is always shown', !i.missing && !i.hidden && i.visible, i);
  }
  await page.screenshot({ path: '/tmp/claude-0/-home-user-islnd/93fc189f-4441-54cb-97ff-bda79c882d43/scratchpad/touch-keys.png' });
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
