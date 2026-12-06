// Rooms with no game server: the host's browser runs the room and guests connect
// to it peer to peer (PeerJS over WebRTC). Uses a plain static server (no /healthz,
// like GitHub Pages) and a local PeerJS signalling server.
// Run: node h/p2p.e2e.js   (needs Playwright + Chromium, and the peer + peerjs dev packages)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { ExpressPeerServer } = require('peer');
const express = require('express');

const PORT = 18260, SIG = 18261;
const PAGE = 'http://localhost:' + PORT + '/?layout=classic&peerhost=127.0.0.1&peerport=' + SIG + '&peerpath=/';
const PEERJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js';
const PEERJS = fs.readFileSync(require.resolve('peerjs/dist/peerjs.min.js'));
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// A static host only: no /healthz and no /ws.
const PUBLIC = path.join(__dirname, '..', 'public');
const stat = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/html' }); return res.end('<h1>404</h1>'); }
    res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
    res.end(data);
  });
});

(async () => {
  await new Promise((r) => stat.listen(PORT, r));
  const app = express(), sigSrv = http.createServer(app);
  app.use('/', ExpressPeerServer(sigSrv, { path: '/' }));
  await new Promise((r) => sigSrv.listen(SIG, '127.0.0.1', r));
  await wait(500);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const open = async (name, url) => {
    const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    await page.route(PEERJS_URL, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: PEERJS }));
    await page.goto(url || PAGE);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    return page;
  };
  const cell = (p, x, y, z) => p.evaluate(([x, y, z]) => window.__isle.get(x, y, z), [x, y, z]);
  const set = (p, x, y, z, b) => p.evaluate(([x, y, z, b]) => window.__isle.setBlock(x, y, z, b), [x, y, z, b]);

  const host = await open('Hana');
  check('the room panel shows with no server', await host.isVisible('#nHost'));
  await host.evaluate(() => window.__isle && window.__isle.more(true)); await host.click('#nHost');
  await host.waitForFunction(() => window.__isle.net.code, null, { timeout: 30000 }).catch(() => {});
  const code = await host.textContent('#nRoomCode');
  check('the host’s browser opens a room: ' + code, /^[A-Z0-9]{5}$/.test(code || ''));
  check('it found there is no server and went peer to peer', await host.evaluate(() => window.__isle.net.ws && !!window.__isle.net.ws.peer));
  // something on the host's island before anyone joins
  await set(host, 80, 13, 90, 8);

  const guest = await open('Gus');
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.fill('#nCode', code.toLowerCase());
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code, null, { timeout: 30000 }).catch(() => {});
  check('the guest joins straight to the host’s browser', (await guest.evaluate(() => window.__isle.net.code)) === code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });
  await guest.waitForFunction(() => window.__isle.get(80, 13, 90) === 8, null, { timeout: 20000 }).catch(() => {});
  check('the guest gets the host’s island', (await cell(guest, 80, 13, 90)) === 8);
  await host.waitForFunction(() => document.getElementById('nPeers').textContent.includes('Gus'), null, { timeout: 10000 }).catch(() => {});
  check('the host sees the guest in the list', (await host.textContent('#nPeers')).includes('Gus'));

  await set(guest, 81, 13, 92, 7);
  await host.waitForFunction(() => window.__isle.get(81, 13, 92) === 7, null, { timeout: 10000 }).catch(() => {});
  check('the guest’s meadow edit reaches the host', (await cell(host, 81, 13, 92)) === 7);
  await set(host, 82, 13, 92, 9);
  await guest.waitForFunction(() => window.__isle.get(82, 13, 92) === 9, null, { timeout: 10000 }).catch(() => {});
  check('the host’s edit reaches the guest', (await cell(guest, 82, 13, 92)) === 9);
  check('the guest can’t build off the meadow', (await set(guest, 40, 31, 40, 7)) === false);
  await guest.evaluate(() => window.__isle.net.ws.send(JSON.stringify({ t: 'edit', x: 40, y: 31, z: 40, b: 7 })));
  await wait(800);
  check('the host’s browser turns down a sneaky off-meadow edit', (await cell(host, 40, 31, 40)) === 0);

  await host.evaluate(() => { const P = window.__isle.player; P.x = 80.5; P.y = 13; P.z = 96.5; });
  await guest.waitForFunction(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.tgt && Math.abs(p.tgt.x - 80.5) < 1 && Math.abs(p.tgt.z - 96.5) < 1) ok = true; }); return ok; }, null, { timeout: 10000 }).catch(() => {});
  check('the guest sees where the host is', await guest.evaluate(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.tgt && Math.abs(p.tgt.x - 80.5) < 1 && Math.abs(p.tgt.z - 96.5) < 1) ok = true; }); return ok; }));

  // a wrong code says so
  const lost = await open('Lou');
  await lost.evaluate(() => window.__isle && window.__isle.more(true)); await lost.fill('#nCode', 'ZZZZZ');
  await lost.evaluate(() => window.__isle && window.__isle.more(true)); await lost.click('#nJoin');
  await lost.waitForFunction(() => /No room with code ZZZZZ|Could not reach room/.test(document.getElementById('nMsg').textContent), null, { timeout: 30000 }).catch(() => {});
  check('a wrong code says there is no such room', /No room with code ZZZZZ|Could not reach room/.test(await lost.textContent('#nMsg')), await lost.textContent('#nMsg'));
  check('and does not join', !(await lost.evaluate(() => window.__isle.net.code)));

  // a third player joins
  const cat = await open('Cat');
  await cat.fill('#nCode', code); await cat.click('#nJoin');
  await cat.waitForFunction(() => window.__isle.net.code, null, { timeout: 30000 }).catch(() => {});
  await cat.waitForFunction(() => window.__isle.isReady() && window.__isle.get(80, 13, 90) === 8, null, { timeout: 120000 }).catch(() => {});
  check('a third player joins', (await cat.evaluate(() => window.__isle.net.code)) === code);
  check('every room has its own session id', /^[A-Z0-9]{12}$/.test(await cat.evaluate(() => window.__isle.net.uid) || '') && (await cat.evaluate(() => window.__isle.net.uid)) === (await host.evaluate(() => window.__isle.net.uid)));

  // Gus's link goes dead without closing (the room still thinks he's there): he comes back, and there's one Gus
  await guest.evaluate(() => { const w = window.__isle.net.ws; w.close = function () {}; window.__isle.netLostNow(w); });
  check('a dead link keeps Gus in the room’s world, reconnecting', await guest.evaluate(() => !!window.__isle.net.rc && window.__isle.get(80, 13, 90) === 8));
  await guest.waitForFunction(() => !window.__isle.net.rc && window.__isle.net.ws && window.__isle.net.ws.readyState === 1, null, { timeout: 30000 }).catch(() => {});
  check('Gus is back in the same room', (await guest.evaluate(() => window.__isle.net.code)) === code && !(await guest.evaluate(() => window.__isle.net.rc)));
  await wait(800);
  const gusCount = (p) => p.evaluate(() => { let n = 0; window.__isle.net.peers.forEach((q) => { if (q.name === 'Gus') n++; }); return n; });
  check('the host has one Gus, not a frozen copy as well', (await gusCount(host)) === 1, await gusCount(host));
  check('and so does Cat', (await gusCount(cat)) === 1, await gusCount(cat));
  await cat.evaluate(() => { const P = window.__isle.player; P.x = 83.5; P.z = 99.5; });
  await guest.waitForFunction(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.name === 'Cat' && p.tgt && p.tgt.x === 83.5) ok = true; }); return ok; }, null, { timeout: 10000 }).catch(() => {});
  check('Gus sees Cat moving (not idle) after coming back', await guest.evaluate(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.name === 'Cat' && p.tgt && p.tgt.x === 83.5) ok = true; }); return ok; }));
  await guest.evaluate(() => { const P = window.__isle.player; P.x = 79.5; P.z = 98.5; });
  await cat.waitForFunction(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.name === 'Gus' && p.tgt && p.tgt.x === 79.5) ok = true; }); return ok; }, null, { timeout: 10000 }).catch(() => {});
  check('and Cat sees Gus moving', await cat.evaluate(() => { let ok = false; window.__isle.net.peers.forEach((p) => { if (p.name === 'Gus' && p.tgt && p.tgt.x === 79.5) ok = true; }); return ok; }));

  // the host leaves (their browser was running the room): Gus opens it again with the same code, Cat follows
  await host.evaluate(() => document.getElementById('nLeave').click());
  // whoever has been in the room longest (Cat: Gus rejoined after her) reopens it; the other joins them
  const settled = (p) => p.waitForFunction(() => !window.__isle.net.rc && window.__isle.net.ws && window.__isle.net.ws.readyState === 1 && window.__isle.net.peers.size >= 1, null, { timeout: 45000 }).catch(() => {});
  // first they notice the room's gone (its browser shuts the links a moment after leaving)
  await guest.waitForFunction(() => !!window.__isle.net.rc, null, { timeout: 20000 }).catch(() => {});
  await cat.waitForFunction(() => !!window.__isle.net.rc, null, { timeout: 20000 }).catch(() => {});
  check('both guests notice and stay in the room’s world, reconnecting', await guest.evaluate(() => !!window.__isle.net.rc && window.__isle.get(80, 13, 90) === 8) && await cat.evaluate(() => !!window.__isle.net.rc));
  await settled(guest); await settled(cat);
  await wait(1000);
  const st = async (p) => p.evaluate(() => ({ code: window.__isle.net.code, host: window.__isle.net.host, rc: !!window.__isle.net.rc, peers: [...window.__isle.net.peers.values()].map((q) => q.name + (q.host ? '*' : '')) }));
  const sg = await st(guest), sc = await st(cat);
  check('the host left: the room is reopened with the same code', sg.code === code && sc.code === code, [sg, sc]);
  check('by Cat, who had been in it longest, and everyone agrees', sc.host && !sg.host && sg.peers.includes('Cat*'), [sg, sc]);
  check('the same session (same session id)', (await cat.evaluate(() => window.__isle.net.uid)) === (await guest.evaluate(() => window.__isle.net.uid)));
  check('the island is still the room’s island, builds and all', (await cell(cat, 80, 13, 90)) === 8 && (await cell(cat, 81, 13, 92)) === 7 && (await cell(guest, 82, 13, 92)) === 9);

  // the sky is one sky: Gus builds up there, Cat sees it
  const sky = await guest.evaluate(() => { window.__isle.skyEnter(); const P = window.__isle.player; const x = Math.floor(P.x) + 2, y = Math.floor(P.y) + 3, z = Math.floor(P.z); window.__isle.setBlock(x, y, z, 8); return [x, y, z]; });
  await cat.waitForFunction(() => window.__isle.dims().sky > 0, null, { timeout: 10000 }).catch(() => {});
  await cat.evaluate(() => window.__isle.skyEnter());
  check('a block built in the sky is in the room’s sky for everyone', (await cell(cat, sky[0], sky[1], sky[2])) === 8);
  check('and not in the Glimmer', (await cat.evaluate(() => window.__isle.dims().glim)) === 0);

  // the host comes back to the same code and finds everyone
  await host.fill('#nCode', code); await host.click('#nJoin');
  await host.waitForFunction(() => window.__isle.net.code && window.__isle.net.peers.size >= 2, null, { timeout: 30000 }).catch(() => {});
  check('the old host rejoins the same code and finds Gus and Cat', (await host.evaluate(() => window.__isle.net.code)) === code && (await host.evaluate(() => window.__isle.net.peers.size)) === 2);

  // a new room never gets a code that's in use
  await lost.evaluate(() => window.__isle && window.__isle.more(true)); await lost.click('#nHost');
  await lost.waitForFunction(() => window.__isle.net.code, null, { timeout: 30000 }).catch(() => {});
  check('a new room gets its own code', /^[A-Z0-9]{5}$/.test((await lost.evaluate(() => window.__isle.net.code)) || '') && (await lost.evaluate(() => window.__isle.net.code)) !== code);

  await browser.close();
  stat.close();
  sigSrv.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
