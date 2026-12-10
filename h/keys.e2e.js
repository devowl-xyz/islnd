// Simpler keys: E use, C hook, Q the action menu, I inventory, M map. The old one-letter keys are off unless
// Settings has "Classic keys" on (then Tab opens the menu).
//  - by default the old keys do nothing but nudge you to the menu; Q opens it, and its letters work in it
//  - the menu: Q then T is the pet's power, Q then X the emotes; Esc or Q closes it, and the game isn't paused
//  - hints and the help say "Q › …" in place of old keys
//  - I and M still work; the Classic keys setting (or /keys classic) brings the old keys back and is saved
//  - on a phone the ☰ button opens the menu
// Run: node h/keys.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18445, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name, opts) => {
    const ctx = await browser.newContext(opts || { viewport: { width: 1000, height: 640 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log(name + ' console.error', m.text()); fails++; } });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true)); await page.fill('#nName', name); await page.evaluate(() => window.__isle.more(false));
    await play(page);
    return page;
  };
  const play = async (p) => { await p.evaluate(() => { if (!document.getElementById('overlay').classList.contains('hidden')) document.getElementById('play').click(); }); await p.waitForFunction(() => document.getElementById('overlay').classList.contains('hidden'), null, { timeout: 10000 }).catch(() => {}); };
  const page = await open('Kit');
  const A = (f, a) => page.evaluate(f, a);
  const toast = () => page.textContent('#toast');
  const emotes = () => A(() => !document.getElementById('emotes').hidden);

  check('simple keys by default', (await A(() => window.__isle.keys.classic())) === false);
  check('the help lists the five keys, not the old list', await A(() => !document.getElementById('ctlSimple').hidden && document.getElementById('ctlClassic').hidden));
  check('adopting Goldie', await A(() => window.__isle.pets.adopt('goldie')));
  await wait(300);

  // an old key on its own: nothing but a nudge
  await page.keyboard.press('KeyX'); await wait(200);
  check('X alone doesn’t open the emotes', !(await emotes()));
  check('it says where it went: the action menu, Q then X', /action menu now: Q, then X/.test(await toast()), await toast());

  // Q: the menu
  await page.keyboard.press('KeyQ'); await wait(200);
  check('Q opens the action menu', await A(() => window.__isle.keys.open() && !document.getElementById('qmenu').hidden));
  const menu = await A(() => window.__isle.keys.menu());
  check('with the pet’s powers in it (you have a pet), and the rest', ['KeyT', 'KeyG', 'KeyY', 'KeyX', 'KeyB', 'KeyO', 'KeyZ', 'KeyV', 'KeyL'].every((k) => menu.includes(k)), menu);
  check('but not the helicopter’s rope (you aren’t flying one)', !menu.includes('KeyH'));
  check('the game isn’t paused behind it', await A(() => document.getElementById('overlay').classList.contains('hidden')));
  await page.keyboard.press('KeyX'); await wait(200);
  check('Q then X: the emotes', await emotes());
  check('and the menu closes', !(await A(() => window.__isle.keys.open())));
  await page.keyboard.press('KeyX'); await wait(150); // the emote bar is open, so X closes it as it always did
  check('X closes the emote bar it opened', !(await emotes()));

  await page.keyboard.press('KeyQ'); await wait(150); await page.keyboard.press('Escape'); await wait(150);
  check('Esc closes the menu', !(await A(() => window.__isle.keys.open())));
  await page.keyboard.press('KeyQ'); await wait(150); await page.keyboard.press('KeyQ'); await wait(150);
  check('and so does Q again (away from a dock)', !(await A(() => window.__isle.keys.open())));

  // Q then T: Goldie's power, in the sea
  await A(() => { const P = window.__isle.player; P.fly = false; P.x = 162.5; P.y = 6; P.z = 78.5; P.vx = P.vy = P.vz = 0; }); await wait(600);
  await page.keyboard.press('KeyQ'); await wait(150); await page.keyboard.press('KeyT'); await wait(300);
  check('Q then T: Goldie’s Bubble Dash', /Bubble Dash/.test(await toast()), await toast());

  // clicking a tile works too
  await page.keyboard.press('KeyQ'); await wait(150);
  await page.click('#qmenu [data-qm="KeyX"]'); await wait(200);
  check('clicking a tile does it', await emotes());
  await A(() => window.__isle.keys.pick('KeyX')); await wait(100);

  // the words
  const t = await A(() => window.__isle.keys.text('Press <b>T</b> for a power. Tap O for photos. (Z)'));
  check('hints name the menu in place of old keys', t === 'Press <b>Q</b> › Pet power for a power. Tap Q › Photo mode for photos. (Q › Spyglass)', t);
  check('and the help does too', await A(() => [...document.querySelectorAll('#moreCard dd, #moreCard .hintp')].some((d) => /Q<\/b> › |Q › /.test(d.innerHTML))));

  // I and M still work on their own
  await page.keyboard.press('KeyI'); await wait(300);
  check('I opens the inventory', await A(() => !document.getElementById('craft').hidden));
  await page.keyboard.press('Escape'); await wait(200); await play(page);
  await page.keyboard.press('KeyM'); await wait(300);
  check('M opens the map', await A(() => { const m = document.getElementById('map'); return !!m && !m.hidden && getComputedStyle(m).display !== 'none'; }));
  await page.keyboard.press('KeyM'); await wait(200);

  // Classic keys
  await A(() => window.__isle.cmd('/keys classic')); await wait(200);
  check('/keys classic turns classic keys on', await A(() => window.__isle.keys.classic()));
  check('and the help shows the old list', await A(() => document.getElementById('ctlSimple').hidden && !document.getElementById('ctlClassic').hidden));
  check('hints keep the old letters', (await A(() => window.__isle.keys.text('Press <b>T</b>'))) === 'Press <b>T</b>');
  await play(page);
  await page.keyboard.press('KeyX'); await wait(200);
  check('with classic keys, X opens the emotes again', await emotes());
  await page.keyboard.press('KeyX'); await wait(150);
  await page.keyboard.press('Tab'); await wait(150);
  check('and Tab opens the action menu', await A(() => window.__isle.keys.open()));
  await page.keyboard.press('Tab'); await wait(150);
  check('Tab closes it', !(await A(() => window.__isle.keys.open())));
  check('the setting is saved', await A(() => JSON.parse(localStorage.getItem('voxel-isle-settings') || '{}').classicKeys === true), await A(() => localStorage.getItem('voxel-isle-settings')));
  check('the Settings page has the checkbox, ticked', await A(() => { window.__isle.more(true); const c = document.getElementById('setKeys'); const v = !!c && c.checked; window.__isle.more(false); return v; }));
  await A(() => window.__isle.cmd('/keys simple')); await wait(100);
  check('/keys simple turns them off again', (await A(() => window.__isle.keys.classic())) === false);

  // a phone: the ☰ button
  const phone = await open('Pocket', { viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  const bt = await phone.evaluate(() => { const b = document.getElementById('bAct'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, vis: getComputedStyle(b).display !== 'none' && r.width > 0 }; });
  check('a phone has the ☰ actions button', !!bt && bt.vis && bt.w >= 32, bt);
  await phone.tap('#bAct'); await wait(250);
  check('tapping it opens the action menu', await phone.evaluate(() => window.__isle.keys.open()));
  const fit = await phone.evaluate(() => { const r = document.getElementById('qmenu').getBoundingClientRect(); return { l: r.left, r: r.right, vw: innerWidth }; });
  check('which fits the screen', fit.l >= 0 && fit.r <= fit.vw, fit);
  await phone.tap('#qmenu [data-qm="KeyX"]'); await wait(250);
  check('and tapping a tile does it', await phone.evaluate(() => !document.getElementById('emotes').hidden && !window.__isle.keys.open()));

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
