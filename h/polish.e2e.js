// Phase 7: polish, in real browser pages with the game server.
//  - "What's new in 2.0": shown once after the update, closed for good, opened again from the start screen,
//    /whatsnew, and "All the changes" opening the changelog in Everything else (the pause menu)
//  - Settings: the render distance and the particle level (kept after a reload, and used)
//  - the Spark 2.0 badges and The Deep & Beyond
//  - a phone-sized screen: the card fits and its buttons can be tapped
// Run: node h/polish.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18197, BASE = 'http://localhost:' + PORT + '/?layout=classic', URL = BASE + '&whatsnew=1';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const watch = (page, name) => {
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
  };
  const isReady = (page) => page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await ctx.newPage(); watch(page, 'Ann');
  const E = (f, a) => page.evaluate(f, a);

  /* ---- What's new ---- */
  await page.goto(URL); await isReady(page);
  check('the What’s new card shows after the island is ready', await page.waitForFunction(() => window.__isle.polish.on(), null, { timeout: 8000 }).then(() => true, () => false));
  check('it lists the 2.0 features', await E(() => { const t = document.querySelector('#wn2').innerText; return ['Uncharted Seas', 'Kraken', 'Spark 2.0', 'Island life', 'Shattered Lantern'].every((k) => t.includes(k)); }));
  check('it is a labelled dialog', await E(() => { const d = document.querySelector('#wn2'); return d.getAttribute('role') === 'dialog' && !!document.getElementById(d.getAttribute('aria-labelledby')); }));
  await page.click('[data-wn="go"]');
  check('Let’s go closes it', !(await E(() => window.__isle.polish.on())));
  check('and it’s remembered', await E(() => window.__isle.polish.seen()));
  await page.reload(); await isReady(page); await wait(2500);
  check('it doesn’t show again after a reload', !(await E(() => window.__isle.polish.on())));
  await page.click('#openNew');
  check('the start screen’s button opens it again', await E(() => window.__isle.polish.on()));
  await page.keyboard.press('Escape');
  check('Escape closes it', !(await E(() => window.__isle.polish.on())));
  await E(() => window.__isle.cmd('/whatsnew'));
  check('/whatsnew opens it too', await E(() => window.__isle.polish.on()));
  await page.click('[data-wn="log"]'); await wait(400);
  check('All the changes opens the changelog in Everything else', await E(() => { const s = document.querySelector('#newSec'), d = s && s.closest('details'); return !document.querySelector('#moreCard').hidden && !!d && d.open && document.querySelectorAll('#newList .wnlog').length >= 6; }));
  check('the changelog covers every phase', await E(() => { const t = document.querySelector('#newList').innerText; return ['Foundation', 'Uncharted Seas', 'Kraken', 'Spark 2.0', 'Island life', 'Shattered Lantern', 'Polish'].every((k) => t.includes(k)); }));
  check('/help lists /whatsnew', await E(() => { window.__isle.cmd('/help'); return /\/whatsnew/.test(window.__isle.chatLines().join('\n')); }));
  // test browsers skip the card unless asked (so other tests never meet it)
  const plain = await ctx.newPage(); watch(plain, 'Plain');
  await plain.goto(BASE); await isReady(plain);
  await plain.evaluate(() => localStorage.removeItem('voxel-isle-whatsnew')); await plain.reload(); await isReady(plain); await wait(2500);
  check('headless test browsers don’t get the card unless ?whatsnew=1', !(await plain.evaluate(() => window.__isle.polish.on())));
  await plain.close();

  /* ---- Settings ---- */
  await E(() => { const s = document.getElementById('setSec'), d = s && s.closest('details'); if (d) d.open = true; });
  check('Settings has the render distance', await E(() => /Render distance/.test(document.getElementById('setList').innerText)));
  check('and Particles, high by default', await E(() => document.getElementById('setPfx').value === 'high' && window.__isle.polish.pfx().f === 1));
  await page.selectOption('#setPfx', 'low');
  check('low particles drop most sparks', await E(() => window.__isle.polish.pfx().f < 0.5));
  await page.reload(); await isReady(page);
  check('the particle level is kept after a reload', await E(() => window.__isle.polish.pfx().level === 'low'));
  await E(() => window.__isle.polish.pfx('medium'));
  check('medium is in between', await E(() => { const f = window.__isle.polish.pfx().f; return f > 0.25 && f < 1; }));
  await E(() => { const k = Object.keys(localStorage).filter((k) => /settings/.test(k))[0]; const q = JSON.parse(localStorage.getItem(k)); delete q.particles; localStorage.setItem(k, JSON.stringify(q)); });
  await page.reload(); await isReady(page);
  check('old settings without a particle level load as high', await E(() => window.__isle.polish.pfx().level === 'high'));

  /* ---- badges ---- */
  check('Spark 2.0 badges are listed', await E(() => { const s = document.getElementById('achSec'), d = s && s.closest('details'); if (d) d.open = true; window.__isle.more && window.__isle.more(true); return /Spark 2\.0/.test(document.getElementById('achList').textContent) && /The Deep & Beyond/.test(document.getElementById('achList').textContent); }));
  // one badge from every part of 2.0 gives The Deep & Beyond
  await E(() => { const a = JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}'); ['seas', 'krakenslayer', 'farmer', 'lantern1'].forEach((k) => { a[k] = Date.now(); }); localStorage.setItem('voxel-isle-achievements', JSON.stringify(a)); });
  await page.reload(); await isReady(page); await wait(500);
  check('not yet, with no Spark 2.0 badge', !(await E(() => window.__isle.polish.checkAll())));
  await E(() => { window.__isle.sea.play(true); window.__isle.cmd('/sparktest'); });
  check('visiting the spark showroom gives a badge', await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}').sparkshow, null, { timeout: 15000 }).then(() => true, () => false));
  check('and with that, The Deep & Beyond', await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('voxel-isle-achievements') || '{}').deepbeyond, null, { timeout: 5000 }).then(() => true, () => false));

  /* ---- a phone ---- */
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await phone.newPage(); watch(mp, 'Phone');
  await mp.goto(URL); await isReady(mp);
  check('on a phone the card shows', await mp.waitForFunction(() => window.__isle.polish.on(), null, { timeout: 8000 }).then(() => true, () => false));
  check('and fits the screen', await mp.evaluate(() => { const r = document.querySelector('#wn2 .wnc').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; }));
  await mp.tap('[data-wn="go"]');
  check('tapping Let’s go closes it', !(await mp.evaluate(() => window.__isle.polish.on())));
  await phone.close();

  await browser.close(); server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
