// Sessions, the sky and the debug screen, in real browser pages with the game server.
//  - the sky keeps what you build there (saved on your own, like the Glimmer, but apart from it)
//  - hosting a room brings your sky builds into it, so the sky is the same in your room as on your own
//  - reloading the page in a room goes straight back to the same room (no new code), as one player, not two
//  - the debug screen (F3, /debug): speed, position, world, network, checks and errors
// Run: node h/sessions.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18190, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = {};
  const open = async (name, ctx, url) => {
    ctx = ctx || await browser.newContext({ viewport: { width: 1100, height: 700 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    await page.goto(url || URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle.more(true));
    await page.fill('#nName', name);
    return page;
  };
  const cell = (p, x, y, z) => p.evaluate(([x, y, z]) => window.__isle.get(x, y, z), [x, y, z]);

  /* ---- the sky keeps your builds ---- */
  const ctxA = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  let ann = await open('Ann', ctxA);
  const spot = await ann.evaluate(() => { window.__isle.skyEnter(); const P = window.__isle.player; const x = Math.floor(P.x) + 2, y = Math.floor(P.y) + 3, z = Math.floor(P.z) - 1; window.__isle.setBlock(x, y, z, 8); return [x, y, z]; });
  check('a block built in the sky is there', (await cell(ann, ...spot)) === 8);
  await ann.evaluate(() => window.__isle.dimLeave());
  check('it is saved, apart from the Glimmer', await ann.evaluate(() => (JSON.parse(localStorage.getItem('voxel-isle-sky') || '[]').length === 2) && JSON.parse(localStorage.getItem('voxel-isle-glimmer') || '[]').length === 0));
  await ann.evaluate(() => window.__isle.skyEnter());
  check('going back up: still there', (await cell(ann, ...spot)) === 8);
  await ann.evaluate(() => window.__isle.dimLeave());
  await ann.reload();
  await ann.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  await ann.evaluate(() => window.__isle.skyEnter());
  check('and after reloading the page', (await cell(ann, ...spot)) === 8);
  await ann.evaluate(() => window.__isle.glimEnter && (window.__isle.dimLeave(), window.__isle.glimEnter()));
  check('the Glimmer doesn’t have it (each world keeps its own)', (await cell(ann, ...spot)) !== 8);
  await ann.evaluate(() => window.__isle.dimLeave());

  /* ---- hosting: the sky comes too, and is shared ---- */
  await ann.evaluate(() => window.__isle.more(true));
  await ann.fill('#nName', 'Ann');
  await ann.click('#nHost');
  await ann.waitForFunction(() => window.__isle.net.code, null, { timeout: 20000 });
  const code = await ann.evaluate(() => window.__isle.net.code);
  check('the host’s room has her sky builds', (await ann.evaluate(() => window.__isle.dims().sky)) === 1);
  const ctxB = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  let bo = await open('Bo', ctxB);
  await bo.fill('#nCode', code); await bo.click('#nJoin');
  await bo.waitForFunction(() => window.__isle.net.code && window.__isle.isReady(), null, { timeout: 120000 });
  await bo.waitForFunction(() => window.__isle.dims().sky === 1, null, { timeout: 10000 }).catch(() => {});
  await bo.evaluate(() => window.__isle.skyEnter());
  check('a guest goes up and sees the host’s sky build', (await cell(bo, ...spot)) === 8);
  const spot2 = [spot[0] + 1, spot[1], spot[2]];
  await bo.evaluate(([x, y, z]) => window.__isle.setBlock(x, y, z, 9), spot2);
  await ann.waitForFunction(() => window.__isle.dims().sky === 2, null, { timeout: 10000 }).catch(() => {});
  check('the guest builds in the sky: the room’s sky has it', (await ann.evaluate(() => window.__isle.dims().sky)) === 2);
  await wait(2000);
  check('and it’s the host’s own sky, so it saves to hers', await ann.evaluate(() => JSON.parse(localStorage.getItem('voxel-isle-sky') || '[]').length === 4));
  check('but not to the guest’s own sky', await bo.evaluate(() => JSON.parse(localStorage.getItem('voxel-isle-sky') || '[]').length === 0));
  await bo.evaluate(() => window.__isle.dimLeave());

  /* ---- reloading in a room goes straight back to it ---- */
  check('the room is remembered for a reload', (await bo.evaluate(() => window.__isle.roomCache() && window.__isle.roomCache().code)) === code);
  const uid = await bo.evaluate(() => window.__isle.net.uid);
  await bo.reload();
  await bo.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  await bo.waitForFunction(() => window.__isle.net.code && !window.__isle.net.rc, null, { timeout: 30000 }).catch(() => {});
  check('after a reload the guest is back in the same room, same session', (await bo.evaluate(() => window.__isle.net.code)) === code && (await bo.evaluate(() => window.__isle.net.uid)) === uid);
  await wait(800);
  const bos = await ann.evaluate(() => { let n = 0; window.__isle.net.peers.forEach((p) => { if (p.name === 'Bo') n++; }); return n; });
  check('and the host sees one Bo', bos === 1, [bos, await ann.evaluate(() => Array.from(window.__isle.net.peers.values()).map((p) => p.name))]);
  await bo.waitForFunction(() => window.__isle.dims().sky === 2, null, { timeout: 10000 }).catch(() => {});
  check('with the room’s sky', (await bo.evaluate(() => window.__isle.dims().sky)) === 2);
  // leaving on purpose forgets the room, so a reload stays home
  await bo.evaluate(() => window.__isle.more(true));
  await bo.click('#nLeave');
  check('leaving on purpose forgets it', !(await bo.evaluate(() => window.__isle.roomCache())));

  /* ---- the debug screen ---- */
  check('the debug screen starts hidden', !(await ann.evaluate(() => window.__isle.debug.on())));
  await ann.keyboard.press('F3');
  await wait(600);
  check('F3 shows it', await ann.evaluate(() => window.__isle.debug.on()) && await ann.isVisible('#dbg'));
  const txt = await ann.evaluate(() => window.__isle.debug.text());
  check('it shows the frame rate', /\d+ fps/.test(txt) && /1% low/.test(txt), txt.slice(0, 200));
  check('where you are and what you face', /XYZ: [\d.-]+ \/ [\d.-]+ \/ [\d.-]+/.test(txt) && /Facing: (north|south|east|west)/.test(txt));
  check('the chunks and the world', /Chunks: \d+/.test(txt) && /World: the island/.test(txt));
  check('the graphics card and what it draws', /WebGL/.test(txt) && /Drawn: \d+ calls/.test(txt));
  check('the room: code, session and ping', txt.includes('Room ' + code) && /session [A-Z0-9]{12}/.test(txt) && /Ping/.test(txt));
  // (a software-drawn test browser is slow, so that one's allowed here)
  const ck = (await ann.evaluate(() => window.__isle.debug.checks())).filter((t) => !/Running slowly/.test(t));
  check('the checks find nothing wrong', ck.length === 0 && /Checks: /.test(txt), ck);
  const st = await ann.evaluate(() => window.__isle.debug.stats());
  check('frames are being timed', st.fps > 0 && st.avg > 0);
  // an error anywhere shows up in it
  await ann.evaluate(() => { setTimeout(() => { throw new Error('debug test boom'); }, 0); }).catch(() => {});
  await ann.evaluate(() => console.warn('debug test warning'));
  await wait(700);
  const log = await ann.evaluate(() => window.__isle.debug.log());
  check('a runtime error is logged, with where it came from', log.some((e) => e.kind === 'error' && /debug test boom/.test(e.msg) && /:\d+:\d+/.test(e.src)), log);
  check('so is a console warning', log.some((e) => e.kind === 'warn' && /debug test warning/.test(e.msg)));
  const txt2 = await ann.evaluate(() => window.__isle.debug.text());
  check('and it shows on the screen', /debug test boom/.test(txt2));
  // a check that something's wrong: two rides at once
  const chk = await ann.evaluate(() => { const P = window.__isle.player; P.x = NaN; const c = window.__isle.debug.checks(); P.x = 80.5; P.y = 20; P.z = 92.5; return c; });
  check('the checks catch a broken position', chk.some((t) => /not a number/.test(t)), chk);
  const rep = await ann.evaluate(() => window.__isle.debug.report());
  check('copy report has all of it', /ISLND debug report/.test(rep) && /fps/.test(rep) && /Errors and warnings \(\d+\)/.test(rep) && /debug test boom/.test(rep));
  await ann.evaluate(() => window.__isle.cmd('/debug'));
  check('/debug hides it again', !(await ann.evaluate(() => window.__isle.debug.on())) && !(await ann.isVisible('#dbg')));
  // a crash note: the page that didn't close properly is reported next time
  await ann.evaluate(() => localStorage.setItem('voxel-isle-debug', JSON.stringify({ at: Date.now() - 60000, clean: false, fps: 12, heap: 300, errs: 3, err: 'out of memory' })));
  const ann2 = await ctxA.newPage();
  ann2.on('pageerror', (e) => { console.log('ann2 pageerror', e.message); fails++; });
  await ann2.goto(URL);
  await ann2.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
  const log2 = await ann2.evaluate(() => window.__isle.debug.log());
  check('a session that ended without closing (a crash) is reported next time', log2.some((e) => /ended without closing/.test(e.msg) && /out of memory/.test(e.msg)), log2);

  // uncaught errors were expected above; don't count that one as a failure of the game
  fails -= 1;
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
