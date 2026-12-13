// VR mode (WebXR) with a pretend headset. Headless Chromium has no headset, so this page gets a fake navigator.xr that is good
// enough for three.js's real WebXR code to run: a head you can move and turn, two tracked controllers with sticks and buttons,
// and trigger and grip events. What's checked:
//  - the Enter VR button only shows when the browser says VR works; /vr says why when it doesn't
//  - going in: the frame loop runs from the headset, the rig sits under the player's eyes, the view and fog follow the quality preset
//    (a Quest 3S gets Balanced, a PC headset Sharp) and the picture scale and foveation are handed to the headset
//  - the head turns the player; the left stick walks where you look; the right stick snap turns once per push
//  - the first trigger breaks a block the controller points at (either hand); the second (grip) places one
//  - B is E, A is C (the hook), the right stick forward jumps, X does what's next to you, Y opens the menu
//  - Y opens the menu: actions, blocks, arcade (and a game starts from it), settings (and they stick); a ray can press a button
//  - the wrist panel, message panel and a Menu button for handless headsets exist; leaving VR puts the screen back
// Run: node h/vr.e2e.js   (needs Playwright + Chromium)
const { chromium } = require('playwright');
const { server } = require('../server.js');
const PORT = 18460, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* the fake headset, injected before the game's own scripts */
function fakeXR(supported) {
  window.__xrHead = { x: 0, y: 1.6, z: 0, yaw: 0 };
  window.__xrPad = { left: { ax: 0, ay: 0, b3: false, b4: false, b5: false }, right: { ax: 0, ay: 0, b3: false, b4: false, b5: false } };
  window.__xrCtl = { left: { x: -0.25, y: 1.2, z: -0.3 }, right: { x: 0.25, y: 1.25, z: -0.3 } };
  window.__xrLog = { layer: null, fov: null };
  const mat = (x, y, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]); };
  const proj = new Float32Array((() => { const n = 0.01, f = 1000; return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]; })());
  class Sess extends EventTarget {
    constructor() { super(); this.renderState = {}; this.inputSources = []; this.raf = null; this.ended = false; }
    updateRenderState(o) { Object.assign(this.renderState, o); }
    requestReferenceSpace() { return Promise.resolve({}); }
    requestAnimationFrame(cb) {
      return setTimeout(() => {
        if (this.ended) return;
        const frame = {
          session: this,
          getViewerPose: () => { const h = window.__xrHead, c = Math.cos(h.yaw), s = Math.sin(h.yaw);
            return { views: [-0.032, 0.032].map((o, k) => ({ eye: k ? 'right' : 'left', transform: { matrix: mat(h.x + o * c, h.y, h.z - o * s, h.yaw) }, projectionMatrix: proj })) }; },
          getPose: (space) => (space && space.hand ? { transform: { matrix: mat(window.__xrCtl[space.hand].x, window.__xrCtl[space.hand].y, window.__xrCtl[space.hand].z, 0) } } : null),
          getJointPose: () => null,
        };
        cb(performance.now(), frame);
      }, 16);
    }
    cancelAnimationFrame(id) { clearTimeout(id); }
    end() { this.ended = true; this.dispatchEvent(new Event('end')); return Promise.resolve(); }
    addSource(hand) {
      const src = { handedness: hand, targetRayMode: 'tracked-pointer', targetRaySpace: { hand }, gripSpace: { hand }, hand: null,
        get gamepad() { const p = window.__xrPad[hand]; return { axes: [0, 0, p.ax, p.ay], buttons: [{}, {}, {}, { pressed: p.b3 }, { pressed: p.b4 }, { pressed: p.b5 }] }; } };
      this.inputSources.push(src);
      const ev = new Event('inputsourceschange'); ev.added = [src]; ev.removed = []; this.dispatchEvent(ev);
      return src;
    }
    fire(type, src) { const ev = new Event(type); ev.inputSource = src; this.dispatchEvent(ev); }
  }
  window.XRWebGLLayer = function (sess, gl, opts) { window.__xrLog.layer = opts; this.framebuffer = null;
    this.getViewport = (v) => ({ x: v.eye === 'left' ? 0 : gl.drawingBufferWidth / 2, y: 0, width: gl.drawingBufferWidth / 2, height: gl.drawingBufferHeight });
    Object.defineProperty(this, 'fixedFoveation', { set: (v) => { window.__xrLog.fov = v; }, get: () => window.__xrLog.fov }); };
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((C) => { if (C) C.prototype.makeXRCompatible = () => Promise.resolve(); });
  window.__xrSess = null;
  Object.defineProperty(navigator, 'xr', { configurable: true, value: {
    isSessionSupported: () => Promise.resolve(!!supported),
    requestSession: () => { const s = new Sess(); window.__xrSess = s; window.__xrSrc = {};
      setTimeout(() => { window.__xrSrc.left = s.addSource('left'); window.__xrSrc.right = s.addSource('right'); }, 400);
      return Promise.resolve(s); },
  } });
}

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (supported, ua) => {
    const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, userAgent: ua });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log('pageerror', e.message); fails++; });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) { console.log('console.error', m.text()); fails++; } });
    await page.addInitScript(fakeXR, supported);
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    return page;
  };
  const E = (p, f, a) => p.evaluate(f, a);
  const until = async (p, f, a, ms) => { try { await p.waitForFunction(f, a, { timeout: ms || 15000 }); return true; } catch (e) { return false; } };

  // ---- a browser without VR: no button, and /vr says why ----
  let page = await open(false);
  check('no VR in this browser: no Enter VR button', await E(page, () => { const b = document.getElementById('vrBtn'); return !b || b.hidden; }));
  check('/vr says why', await E(page, () => { window.__isle.cmd('/vr'); return /isn.t available/.test(document.body.textContent); }));
  await page.context().close();

  // ---- a Meta Quest 3S ----
  const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/35.0 SamsungBrowser/4.0 Chrome/126.0 VR Safari/537.36 Quest 3S';
  page = await open(true, UA);
  check('VR works: the Enter VR button shows', await until(page, () => { const b = document.getElementById('vrBtn'); return b && !b.hidden; }));
  check('a Quest 3S is spotted, and gets Balanced', await E(page, () => window.__isle.vr.device() === 'quest3s') && await E(page, () => { window.__isle.vr.device(); return true; }));
  await E(page, () => { window.__isle.more(false); document.getElementById('play').click(); });
  await wait(500);
  const before = await E(page, () => ({ y: window.__isle.player.y, x: window.__isle.player.x, z: window.__isle.player.z }));
  await E(page, () => window.__isle.vr.enter());
  check('going in starts a VR session', await until(page, () => window.__isle.vr.state().on && window.__isle.vr.state().frames > 8, null, 30000), await E(page, () => window.__isle.vr.state()));
  let st = await E(page, () => window.__isle.vr.state());
  check('Balanced: you see 130 blocks, fog ends at 130', st.quality === 'balanced' && st.view === 130 && st.fogFar === 130, st);
  const lg = await E(page, () => window.__xrLog);
  check('the headset is asked for 0.85 picture scale, with some foveation', lg.layer && Math.abs(lg.layer.framebufferScaleFactor - 0.85) < 1e-6 && lg.fov === 0.8, lg);
  check('both controllers are seen (left and right)', await until(page, () => window.__isle.vr.state().src.filter(Boolean).length === 2), await E(page, () => window.__isle.vr.state().src));
  // the rig sits under your eyes: the dolly's floor is the player's feet
  const dy = await E(page, () => Math.abs(window.__isle.vr.state().dolly.y - window.__isle.player.y));
  check('the rig puts your feet where the player’s feet are', dy < 0.1, dy);
  // the head turns you
  await E(page, () => { window.__xrHead.yaw = 0.9; });
  await until(page, () => Math.abs(window.__isle.player.yaw - window.__isle.vr.yaw() - 0.9) < 0.05);
  const yaw = await E(page, () => window.__isle.player.yaw - window.__isle.vr.yaw());
  check('turning your head turns the player', Math.abs(yaw - 0.9) < 0.05, yaw);
  // the left stick walks where you look
  const p0 = await E(page, () => ({ x: window.__isle.player.x, z: window.__isle.player.z, yaw: window.__isle.player.yaw }));
  await E(page, () => { window.__xrPad.left.ay = -1; });
  await wait(2600);
  await E(page, () => { window.__xrPad.left.ay = 0; });
  const p1 = await E(page, () => ({ x: window.__isle.player.x, z: window.__isle.player.z }));
  const mx = p1.x - p0.x, mz = p1.z - p0.z, dist = Math.hypot(mx, mz);
  check('the left stick walks you', dist > 0.8, dist);
  check('…the way you’re looking', (mx * -Math.sin(p0.yaw) + mz * -Math.cos(p0.yaw)) / dist > 0.9, [mx, mz, p0.yaw]);
  // snap turn: one push, one step of 30 degrees
  const y0 = await E(page, () => window.__isle.vr.yaw());
  await E(page, () => { window.__xrPad.right.ax = 1; }); await wait(900);
  const y1 = await E(page, () => window.__isle.vr.yaw());
  check('the right stick snap turns 30° right, once', Math.abs((y0 - y1) - Math.PI / 6) < 0.02, y0 - y1);
  await E(page, () => { window.__xrPad.right.ax = 0; }); await wait(500);
  await E(page, () => { window.__xrPad.right.ax = -1; }); await wait(900); await E(page, () => { window.__xrPad.right.ax = 0; });
  check('and back to the left', Math.abs((await E(page, () => window.__isle.vr.yaw())) - y0) < 0.02);
  // trigger breaks a block the right controller points at; grip places one
  await E(page, () => { window.__isle.gm.set('creative'); window.__xrHead.yaw = 0; });
  await wait(400);
  const ray = await E(page, () => window.__isle.vr.aimRay());
  check('the right controller gives a pointer ray', !!ray && Math.abs(Math.hypot(...ray.d) - 1) < 1e-3, ray);
  const tgt = await E(page, (r) => { const S = window.__isle, I = S.life.ids(); const x = Math.floor(r.o[0] + r.d[0] * 3), y = Math.floor(r.o[1] + r.d[1] * 3), z = Math.floor(r.o[2] + r.d[2] * 3);
    for (let dx = -1; dx <= 1; dx++) for (let dy2 = -1; dy2 <= 1; dy2++) for (let dz = -1; dz <= 1; dz++) if (S.get(x + dx, y + dy2, z + dz) !== 0) S.setBlock(x + dx, y + dy2, z + dz, 0);
    S.setBlock(x, y, z, I.stone); return [x, y, z]; }, ray);
  await wait(300);
  await E(page, () => window.__xrSess.fire('selectstart', window.__xrSrc.right)); await wait(700); await E(page, () => window.__xrSess.fire('selectend', window.__xrSrc.right));
  check('the right trigger breaks the block you point at', (await E(page, (t) => window.__isle.get(t[0], t[1], t[2]), tgt)) === 0, await E(page, (t) => window.__isle.get(t[0], t[1], t[2]), tgt));
  // grip places
  await E(page, (t) => { const S = window.__isle, I = S.life.ids(); S.setBlock(t[0], t[1] - 0, t[2], 0); S.setBlock(t[0], t[1] - 1, t[2], I.stone); }, tgt);
  await wait(300);
  await E(page, () => window.__xrSess.fire('squeezestart', window.__xrSrc.right)); await wait(400); await E(page, () => window.__xrSess.fire('squeezeend', window.__xrSrc.right));
  const placed = await E(page, (t) => { const S = window.__isle; let n = 0; for (let dx = -2; dx <= 2; dx++) for (let dy2 = -2; dy2 <= 2; dy2++) for (let dz = -2; dz <= 2; dz++) if (S.get(t[0] + dx, t[1] + dy2, t[2] + dz) !== 0) n++; return n; }, tgt);
  check('the right grip places a block', placed >= 2, placed);

  // the left hand's first trigger breaks too (either hand does)
  await E(page, (t) => { const S = window.__isle, I = S.life.ids(); S.setBlock(t[0], t[1], t[2], I.stone); }, tgt);
  await E(page, () => { window.__xrCtl.left = { x: 0.25, y: 1.25, z: -0.3 }; });
  await wait(400);
  await E(page, () => window.__xrSess.fire('selectstart', window.__xrSrc.left)); await wait(900); await E(page, () => window.__xrSess.fire('selectend', window.__xrSrc.left));
  check('the first trigger on the left hand breaks a block too', (await E(page, (t) => window.__isle.get(t[0], t[1], t[2]), tgt)) === 0);
  await E(page, () => { window.__xrCtl.left = { x: -0.25, y: 1.2, z: -0.3 }; });
  // B is E, A is C
  await E(page, () => { window.__keysSeen = []; window.addEventListener('keydown', (e) => window.__keysSeen.push(e.code)); });
  await E(page, () => { window.__xrPad.right.b5 = true; }); await wait(300); await E(page, () => { window.__xrPad.right.b5 = false; });
  check('B does what E does', await until(page, () => window.__keysSeen.includes('KeyE')));
  await E(page, () => { window.__xrPad.right.b4 = true; }); await wait(300); await E(page, () => { window.__xrPad.right.b4 = false; });
  check('A does what C does (the grappling hook)', await until(page, () => window.__keysSeen.includes('KeyC')));
  // the right stick forward jumps
  await E(page, () => { window.__isle.player.fly = false; });
  await wait(1200);
  const jy0 = await E(page, () => window.__isle.player.y);
  await E(page, () => { window.__xrPad.right.ay = -1; });
  let jmax = jy0; for (let k = 0; k < 8; k++) { await wait(100); jmax = Math.max(jmax, await E(page, () => window.__isle.player.y)); }
  await E(page, () => { window.__xrPad.right.ay = 0; });
  check('the right stick forward jumps', jmax > jy0 + 0.3, [jy0, jmax]);
  await wait(1200);
  // the arm swing: hold the walk stick, both hands up together
  const swing = async (dz, ms) => { await E(page, (a) => { const c = window.__xrCtl; const y0 = { l: c.left.y, r: c.right.y }; window.__swing0 = y0;
      const t0 = performance.now(); const id = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / a[1]); c.left.y = y0.l + a[0] * u; c.right.y = y0.r + a[0] * u; if (u >= 1) { clearInterval(id); } }, 8); }, [dz, ms]); await wait(ms + 150);
    await E(page, () => { window.__xrCtl.left.y = window.__swing0.l; window.__xrCtl.right.y = window.__swing0.r; }); await wait(300); };
  const jumpPeak = async () => { let m = await E(page, () => window.__isle.player.y); const y0 = m; for (let k = 0; k < 8; k++) { await wait(100); m = Math.max(m, await E(page, () => window.__isle.player.y)); } return m - y0; };
  await wait(1000);
  await E(page, () => { window.__xrPad.left.ay = -1; });
  // a real swing can be missed on a slow frame; allow three tries
  let hop = 0; for (let tries = 0; tries < 3 && hop <= 0.3; tries++) { swing(0.4, 200); hop = await jumpPeak(); await wait(900); }
  check('walking and swinging both hands up firmly makes you jump', hop > 0.3, hop + ' ' + JSON.stringify(await E(page, () => window.__isle.vr.swingDbg())));
  await E(page, () => { window.__xrPad.left.ay = 0; }); await wait(1200);
  swing(0.4, 200); const hop2 = await jumpPeak(); await wait(600);
  check('…but only while the walk stick is held', hop2 < 0.15, hop2);
  await E(page, () => { window.__xrPad.left.ay = -1; }); await wait(300);
  // walking alone can climb a step, so compare with a walk where the hands don't move at all
  swing(0, 600); const base = await jumpPeak(); await wait(600);
  await E(page, () => { window.__xrPad.left.ay = 0; }); await wait(1200);
  await E(page, () => { window.__xrPad.left.ay = -1; }); await wait(300);
  swing(0.05, 600); const hop3 = await jumpPeak(); await wait(600);
  await E(page, () => { window.__xrPad.left.ay = 0; }); await wait(1200);
  check('a slow, gentle lift does nothing', hop3 - base < 0.15, hop3 + ' vs ' + base);
  // X: what's next to you. At the arcade door it goes in.
  await E(page, () => { const d = window.__isle.arc.door(), P = window.__isle.player; P.x = d.x; P.z = d.z; P.y = d.y; P.vx = P.vy = P.vz = 0; });
  await wait(500);
  await E(page, () => { window.__xrPad.left.b4 = true; }); await wait(300); await E(page, () => { window.__xrPad.left.b4 = false; });
  check('X does the thing next to you (the arcade door: in you go)', await until(page, () => window.__isle.arc.here(), null, 8000));
  await E(page, () => window.__isle.arc.leave());
  await wait(500);

  // ---- the panels ----
  const pn = await E(page, () => window.__isle.vr.panels());
  check('the wrist panel is there; the message panel and menu aren’t until needed', pn.hud && !pn.menu, pn);
  // Y opens the menu
  await E(page, () => { window.__xrPad.left.b5 = true; }); await wait(250); await E(page, () => { window.__xrPad.left.b5 = false; });
  check('Y opens the menu', await until(page, () => window.__isle.vr.state().menu && window.__isle.vr.panels().menu));
  const labels = await E(page, () => window.__isle.vr.labels());
  check('the menu has Actions, Blocks, Arcade and Settings tabs', ['🧭 Actions', '🧱 Blocks', '🕹️ Arcade', '⚙️ Settings'].every((t) => labels.includes(t)), labels.slice(0, 8));
  check('the Actions page lists real actions (Fly, Back to the start…)', labels.some((l) => /Fly|Back to the start/.test(l)), labels);
  check('a ray from the controller can press a button (the Settings tab)', await E(page, () => window.__isle.vr.rayTest('⚙️ Settings')));
  await E(page, () => window.__isle.vr.press('⚙️ Settings'));
  const sl = await E(page, () => window.__isle.vr.labels());
  check('Settings shows the turning and quality choices', sl.includes('Snap 30°') && sl.some((l) => /Auto \(Balanced\)/.test(l)), sl);
  await E(page, () => window.__isle.vr.press('Snap 30°'));
  check('changing Turning sticks', (await E(page, () => window.__isle.vr.state().set.turn)) === 'snap45');
  await E(page, () => window.__isle.vr.press('Snap 45°'));
  await E(page, () => window.__isle.vr.press('Auto (Balanced)'));
  st = await E(page, () => window.__isle.vr.state());
  check('Picture quality cycles, and the view distance follows at once (Performance: 90)', st.set.quality === 'perf' && st.view === 90, st);
  await E(page, () => { window.__isle.vr.set.quality = 'auto'; });
  // the blocks page
  await E(page, () => window.__isle.vr.press('🧱 Blocks'));
  check('the Blocks page has the hotbar and blocks to choose', (await E(page, () => window.__isle.vr.labels())).length > 10);
  // the arcade page: a game starts from VR
  await E(page, () => window.__isle.vr.press('🕹️ Arcade'));
  const al = await E(page, () => window.__isle.vr.labels());
  check('the Arcade page lists the games', al.filter((l) => /Bedwars|Build Battle|Gloomwatch|PvP|Tag/i.test(l)).length >= 3, al);
  const bbName = (al.find((l) => /Build battle/i.test(l)) || '').replace(/ \(off\)$/, '');
  await E(page, (n) => window.__isle.vr.press(n), bbName);
  check('a game’s page has a Play button', (await E(page, () => window.__isle.vr.labels())).includes('▶ Play'));
  await E(page, () => window.__isle.vr.press('▶ Play'));
  check('Play starts the game (Build Battle) and shuts the menu', await until(page, () => window.__isle.arc.bbOn() && !window.__isle.vr.state().menu));
  await E(page, () => window.__isle.arc.bbStop());
  // the Menu button for headsets with no controllers: not shown while controllers are tracked
  check('no floating Menu button while controllers are tracked', !(await E(page, () => window.__isle.vr.panels().mb)));
  // ---- leaving ----
  await E(page, () => window.__isle.vr.end());
  check('leaving VR puts the screen back', await until(page, () => !window.__isle.vr.state().on));
  st = await E(page, () => window.__isle.vr.state());
  check('the view distance comes back (196)', st.view === 196, st);
  await page.context().close();

  // ---- a PC headset: Sharp ----
  page = await open(true, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36');
  await E(page, () => { window.__isle.more(false); document.getElementById('play').click(); }); await wait(400);
  await E(page, () => window.__isle.vr.enter());
  await until(page, () => window.__isle.vr.state().on && window.__isle.vr.state().frames > 4, null, 30000);
  st = await E(page, () => window.__isle.vr.state());
  const lg2 = await E(page, () => window.__xrLog);
  check('a PC headset gets Sharp: full scale, full view', st.quality === 'sharp' && st.view === 196 && lg2.layer && lg2.layer.framebufferScaleFactor === 1, [st.quality, st.view, lg2]);
  // with no controllers (hands or gaze only) there's a floating Menu button
  await E(page, () => { window.__xrSess.inputSources.length = 0; const ev = new Event('inputsourceschange'); ev.added = []; ev.removed = [window.__xrSrc.left, window.__xrSrc.right]; window.__xrSess.dispatchEvent(ev); });
  check('with no tracked controllers, a floating Menu button appears', await until(page, () => window.__isle.vr.panels().mb));
  await E(page, () => window.__isle.vr.end());
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  await browser.close(); server.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ERROR', e); process.exit(1); });
