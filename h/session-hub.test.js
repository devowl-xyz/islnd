/* Multiplayer sessions, checked against the room rules (public/hub.js) directly, with a clock we can move:
   every room gets a code no other room has had; a room carries on when its host leaves; an empty room waits
   15 minutes for someone to come back to the same code; coming back replaces your own dead connection (so
   there's never a frozen copy of you) and gives your role back; the Glimmer and the sky are kept apart.
   Run: node h/session-hub.test.js */
const { createHub } = require('../public/hub.js');
let fails = 0;
function ok(cond, what) { console.log((cond ? 'PASS ' : 'FAIL ') + what); if (!cond) fails++; }

let now = 1e6;
function mk(hostCode) { return createHub({ now: () => now, sweep: false, hostCode }); }
function conn(hub) {
  const box = [];
  const ws = { readyState: 1, send: (s) => box.push(JSON.parse(s)), closed: false, close() { this.closed = true; this.readyState = 3; } };
  const p = hub.newPeer(ws);
  p.box = box;
  p.last = (t) => [...box].reverse().find((m) => m.t === t);
  p.say = (m) => hub.receive(p, JSON.stringify(m));
  return p;
}
const CID = (n) => 'client-' + String(n).padStart(4, '0');

/* 1. unique codes */
{
  const hub = mk(false);
  const codes = new Set();
  const hosts = [];
  for (let k = 0; k < 60; k++) { const h = conn(hub); h.say({ t: 'host', name: 'H' + k, cid: CID(k) }); hosts.push(h); codes.add(h.last('hosted').code); }
  ok(codes.size === 60, '60 rooms get 60 different codes');
  const uids = new Set(hosts.map((h) => h.last('hosted').uid));
  ok(uids.size === 60 && [...uids].every((u) => /^[A-Z0-9]{12}$/.test(u)), 'and each room has its own session id');
  // asking for a code that's in use, or was used before, gives a new one
  const used = hosts[0].last('hosted').code;
  const x = conn(hub); x.say({ t: 'host', name: 'X', code: used, uid: 'ABCDEFGHJKLM' });
  ok(x.last('hosted').code !== used, 'a server never gives out a code that is in use (' + used + ' asked, ' + x.last('hosted').code + ' given)');
  // a code the server has never seen can be asked for back, with its session id (the server restarted)
  const hub2 = mk(false);
  const y = conn(hub2); y.say({ t: 'host', name: 'Y', code: 'QWE23', uid: 'SESSIONID123' });
  ok(y.last('hosted').code === 'QWE23' && y.last('hosted').uid === 'SESSIONID123', 'a room a restarted server lost can be reopened with its code and session id');
  hub2.rooms.get('QWE23').peers.forEach((p) => hub2.leave(p));
  now += 16 * 60 * 1000; hub2.sweep();
  const z = conn(hub2); z.say({ t: 'host', name: 'Z', code: 'QWE23', uid: 'OTHERSESSION' });
  ok(z.last('hosted').code !== 'QWE23', 'but once a code has been used it is never used for another room, even after that room is gone');
}

/* 2. the host leaving doesn't close the room */
{
  const hub = mk(false);
  const h = conn(hub), a = conn(hub), b = conn(hub);
  h.say({ t: 'host', name: 'Host', cid: CID(1), ownerKey: 'OWNERKEY-1234' });
  const code = h.last('hosted').code;
  h.say({ t: 'seed', edits: [hubIdx(10, 20, 10), 1], last: true });
  a.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  b.say({ t: 'join', code, name: 'Bob', cid: CID(3) });
  ok(a.last('joined') && a.last('joined').host === false, 'Ann joins as a guest');
  h.say({ t: 'leave' });
  ok(hub.rooms.has(code), 'the host leaves: the room is still there');
  const nh = b.last('newhost');
  ok(nh && nh.id === a.id, 'and Ann (in it longest) is the new host, everyone is told');
  ok(!b.last('closed'), 'nobody was put out of the room');
  // Bob can build now that Ann's the host? Ann can: she's the host
  a.say({ t: 'edit', x: 30, y: 20, z: 30, b: 1 });
  ok(b.box.some((m) => m.t === 'edit' && m.x === 30 && m.by === a.id), 'the new host can build anywhere');
  // the old host comes back with the same code, and gets the room back (the owner key)
  const h2 = conn(hub); h2.say({ t: 'join', code, name: 'Host', cid: CID(1), ownerKey: 'OWNERKEY-1234' });
  ok(h2.last('joined') && h2.last('joined').host === true, 'the room\'s maker comes back with the same code and is the host again');
  ok(h2.box.some((m) => m.t === 'snap' && m.edits.length >= 2), 'and gets the room\'s world (its edits)');
  ok(a.last('newhost') && a.last('newhost').id === h2.id, 'everyone is told who the host is');
}

/* 3. a room with nobody in it waits 15 minutes */
{
  const hub = mk(false);
  const h = conn(hub), a = conn(hub);
  h.say({ t: 'host', name: 'Host', cid: CID(1) });
  const code = h.last('hosted').code, uid = h.last('hosted').uid;
  a.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  a.say({ t: 'glimedit', x: 5, y: 30, z: 5, b: 3, d: 'glim' });
  h.say({ t: 'leave' }); a.say({ t: 'leave' });
  ok(hub.rooms.has(code), 'everyone left: the room is kept');
  now += 14 * 60 * 1000; hub.sweep();
  ok(hub.rooms.has(code), 'still kept after 14 minutes');
  const c = conn(hub); c.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  ok(c.last('joined') && c.last('joined').uid === uid, 'coming back after 14 minutes: same code, same session');
  ok(c.last('joined').host === true, 'and with nobody else there, Ann hosts it');
  ok(c.box.some((m) => m.t === 'glimsnap' && m.d === 'glim'), 'and the room\'s Glimmer builds are still there');
  c.say({ t: 'leave' });
  now += 15 * 60 * 1000 + 1; hub.sweep();
  ok(!hub.rooms.has(code), '15 minutes after the last player left, the room is gone');
  const d = conn(hub); d.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  ok(d.last('error') && /No room/.test(d.last('error').msg) && d.last('error').noroom, 'and its code says there is no such room');
}

/* 4. coming back after a dropped connection: no frozen copy of you */
{
  const hub = mk(false);
  const h = conn(hub), a = conn(hub), b = conn(hub);
  h.say({ t: 'host', name: 'Host', cid: CID(1) });
  const code = h.last('hosted').code;
  a.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  b.say({ t: 'join', code, name: 'Bob', cid: CID(3) });
  h.say({ t: 'role', peer: a.id, admin: true });
  ok(hub.rooms.get(code).peers.get(a.id).admin === true, 'the host makes Ann an admin');
  // Ann's connection drops without a word (her old one is still "in" the room)
  a.ws.readyState = 3;
  const a2 = conn(hub); a2.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  const room = hub.rooms.get(code);
  const anns = [...room.peers.values()].filter((p) => p.name === 'Ann');
  ok(anns.length === 1 && anns[0] === a2, 'Ann comes back: one Ann in the room, the old connection is gone');
  ok(b.box.some((m) => m.t === 'left' && m.id === a.id), 'everyone is told the old Ann left (no frozen avatar)');
  ok(a2.last('joined').peers.some((p) => p.id === b.id), 'Ann sees Bob, who is still there');
  ok(a2.last('joined').admin === true, 'Ann gets her admin role back');
  // the others' positions come with the snapshot, so they're where they are, not frozen where they were
  b.say({ t: 'pos', x: 100, y: 20, z: 100, yaw: 0, pitch: 0 });
  ok(a2.box.some((m) => m.t === 'pos' && m.id === b.id), 'and Bob\'s moves reach her');
  // a player who's gone silent is put out after 45 s
  const c = conn(hub); c.say({ t: 'join', code, name: 'Cat', cid: CID(4) });
  now += 30 * 1000;
  h.say({ t: 'ping', t0: 5 }); a2.say({ t: 'ping', t0: 6 }); b.say({ t: 'ping', t0: 7 });
  ok(b.last('pong') && b.last('pong').t0 === 7, 'ping gets a pong (the round trip)');
  now += 20 * 1000; hub.sweep();
  ok(!room.peers.has(c.id) && room.peers.has(b.id), 'Cat went silent for 50 s and was put out; Bob, who pinged, is still in');
  ok(c.last('closed') && c.last('closed').evicted === 'stale', 'Cat is told');
  // the host browser's own player is never swept (it's the room)
  const hubP = mk(true);
  const me = hubP.newPeer({ readyState: 1, send() {}, local: true });
  hubP.receive(me, JSON.stringify({ t: 'host', name: 'P', code: 'ABCDE', cid: CID(9) }));
  now += 10 * 60 * 1000; hubP.sweep();
  ok(hubP.rooms.get('ABCDE').peers.has(me.id), 'the host\'s own browser player is never timed out');
}

/* 5. the Glimmer and the sky are kept apart */
{
  const hub = mk(false);
  const h = conn(hub), a = conn(hub);
  h.say({ t: 'host', name: 'Host', cid: CID(1) });
  const code = h.last('hosted').code;
  h.say({ t: 'seeddim', d: 'sky', edits: [hubIdx(9, 50, 9), 4] });
  h.say({ t: 'seed', edits: [], last: true });
  h.say({ t: 'seeddim', d: 'sky', edits: [hubIdx(9, 51, 9), 4] });
  a.say({ t: 'join', code, name: 'Ann', cid: CID(2) });
  h.say({ t: 'glimedit', x: 1, y: 40, z: 1, b: 7, d: 'sky' });
  h.say({ t: 'glimedit', x: 2, y: 40, z: 2, b: 8 });
  const r = hub.rooms.get(code);
  ok(r.sky.size === 2 && r.glim.size === 1, 'sky builds go to the sky, Glimmer builds to the Glimmer');
  ok(r.sky.has(hubIdx(9, 50, 9)) && !r.sky.has(hubIdx(9, 51, 9)), 'the host can bring back the sky builds only while the room is being set up');
  const e = a.box.filter((m) => m.t === 'glimedit');
  ok(e.length === 2 && e[0].d === 'sky' && e[1].d === 'glim', 'and others are told which world each build is in');
  const b = conn(hub); b.say({ t: 'join', code, name: 'Bob', cid: CID(3) });
  const snaps = b.box.filter((m) => m.t === 'glimsnap');
  ok(snaps.some((m) => m.d === 'sky' && m.edits.length === 4) && snaps.some((m) => m.d === 'glim'), 'a new player gets both, each labelled');
}

function hubIdx(x, y, z) { return (y * 496 + z) * 496 + x; }
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
process.exit(fails ? 1 : 0);
