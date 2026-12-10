// The update check: every 3 minutes the game asks GitHub for the newest commit that changed the game, and a toast
// says when an update is out.
//  - browser tests don't call GitHub by themselves (navigator.webdriver)
//  - the first answer is the version you're playing: no toast
//  - a newer commit: a toast and a chat line, once per update (not again on the next check)
//  - found while you're not playing yet: told as soon as you start
//  - /update checks now and says what it found; /help lists it
//  - one real request to GitHub from the browser comes back with a commit (CORS works)
// Run: node h/update.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18421, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log('console.error', m.text()); fails++; } });
  await page.goto(URL);
  await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  const A = (f, a) => page.evaluate(f, a);
  const chatCount = (re) => A((src) => window.__isle.chatLines().filter((l) => new RegExp(src).test(l)).length, re);
  const toastText = () => A(() => { const t = document.getElementById('toast'); return t && t.classList.contains('on') ? t.textContent : ''; });

  await wait(6000);
  let s = await A(() => window.__isle.upd.state());
  check('tests don’t call GitHub by themselves', s.off === true && s.n === 0, s);
  check('it asks for the newest commit that changed the game on islnd-2.0', /api\.github\.com\/repos\/devowl-xyz\/islnd\/commits\?sha=islnd-2\.0&path=public/.test(s.url) && s.every === 180000, s);
  check('/help lists /update', await A(() => { window.__isle.cmd('/help'); return /\/update/.test(window.__isle.chatLines().join('\n')); }));

  // the first answer: the version you're playing
  await A(() => { window.__isle.sea.play(true); window.__isle.upd.fake('aaa111', 'The first version'); });
  s = await A(() => window.__isle.upd.check());
  check('the first answer is noted as the version you’re playing', s.base === 'aaa111' && !s.told, s);
  check('and no toast for it', !/update/i.test(await toastText()));
  await A(() => window.__isle.cmd('/update')); await wait(300);
  check('/update: you have the newest version', (await chatCount('newest version')) >= 1);

  // a newer commit
  await A(() => window.__isle.upd.fake('bbb222', 'Add a new boat'));
  s = await A(() => window.__isle.upd.check());
  check('a newer commit is spotted', s.told === 'bbb222', s);
  check('a toast says an update is out', /update to ISLND is out/i.test(await toastText()), await toastText());
  check('and a chat line names it', (await chatCount('An update is out \\(Add a new boat\\)')) === 1);
  await wait(4000);
  check('the toast stays up longer than a normal one', /update/i.test(await toastText()));
  await A(() => window.__isle.upd.check());
  check('the same update isn’t told twice', (await chatCount('An update is out \\(')) === 1);
  await A(() => window.__isle.cmd('/update')); await wait(300);
  check('/update says an update is out', (await chatCount('An update is out. Reload')) >= 1);

  // found while you're not playing: told when you start
  await A(() => { window.__isle.sea.play(false); window.__isle.upd.fake('ccc333', 'Fix the dock'); });
  s = await A(() => window.__isle.upd.check());
  check('found before you play: kept until you start', s.pend === true && s.told === 'ccc333', s);
  await A(() => window.__isle.sea.play(true));
  check('then told once you’re playing', await (async () => { for (let k = 0; k < 40; k++) { if ((await chatCount('Fix the dock')) === 1) return true; await wait(500); } return false; })());

  // GitHub out of reach: quiet
  await A(() => { window.__isle.upd.fake(null); });
  // one real request to GitHub from the browser
  const real = await A(() => window.__isle.upd.real());
  check('a real request to GitHub from the browser returns the newest commit', real && /^[0-9a-f]{40}$/.test(real.sha || ''), real);

  await browser.close(); server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
