// The phone controls: every button shows the key it stands for (E, Space, LMB...). With the simple keys (the default) the
// phone shows only Space, LMB, RMB, Shift and our five keys E, C, Q, I and M, always there, not just in a vehicle;
// with classic keys on, the old buttons are back too. Run: NODE_PATH=/opt/node-tools/node_modules node h/touch-keys.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18218, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = { bJump: 'Space', bBreak: 'LMB', bPlace: 'RMB', bFly: '2× Space', bDown: 'Shift', bView: 'V', bFish: 'Q', bMap: 'M',
  bChat: 'Enter', bEmote: 'X', bTrick: 'Y', bBoard: 'E', bSpy: 'Z', bHook: 'C', bRope: 'H', bLetGo: 'J', bBridge: 'B', bInv: 'I', bAct: 'Q' };
const SIMPLE = ['bJump', 'bBreak', 'bPlace', 'bDown', 'bBoard', 'bHook', 'bAct', 'bInv', 'bMap'];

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
    const want = SIMPLE.includes(i.id);
    check(i.id + ' shows its key "' + EXPECT[i.id] + '"', !i.missing && i.text === EXPECT[i.id], i);
    check(i.id + (want ? ' is shown' : ' is tucked into the Q menu'), want ? (!i.missing && !i.hidden && i.visible) : (!i.missing && !i.visible), i);
  }
  check('exactly the five keys E, C, Q, I and M are on screen', ['bBoard', 'bHook', 'bAct', 'bInv', 'bMap'].every((id) => info.find((i) => i.id === id).visible) && info.filter((i) => i.visible).length === SIMPLE.length, info.filter((i) => i.visible).map((i) => i.id));
  check('and the Q menu has chat, for the hidden Enter button', await page.evaluate(() => { window.__isle.keys.openMenu(); const m = window.__isle.keys.menu(); window.__isle.keys.close(); return m.includes('Chat'); }));
  await page.evaluate(() => window.__isle.keys.setClassic(true));
  const cl = await page.evaluate((ids) => ids.map((id) => { const b = document.getElementById(id); const r = b.getBoundingClientRect(); return [id, r.width > 0 && getComputedStyle(b).display !== 'none', b.textContent]; }), Object.keys(EXPECT));
  check('with classic keys on, the old buttons are back (and ☰ opens the actions)', cl.filter((c) => c[0] !== 'bInv').every((c) => c[1]) && !cl.find((c) => c[0] === 'bInv')[1] && cl.find((c) => c[0] === 'bAct')[2] === '☰', cl);
  await page.evaluate(() => window.__isle.keys.setClassic(false));
  await page.screenshot({ path: '/tmp/claude-0/-home-user-islnd/93fc189f-4441-54cb-97ff-bda79c882d43/scratchpad/touch-keys.png' });
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
