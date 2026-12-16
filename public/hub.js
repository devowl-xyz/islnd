/*
  ISLND room rules, shared by the Node server (server.js) and by a host's
  browser when a room runs without a server (peer-to-peer).
  createHub() gives one hub: its rooms, and handle/leave for its peers.
  A peer's ws only needs readyState (1 = open) and send(string).
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VoxelHub = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
function randomBytes(n) {
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c && c.getRandomValues) return c.getRandomValues(new Uint8Array(n));
  try { return require('crypto').randomBytes(n); } catch (e) { /* fall through */ }
  const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); return a;
}
function createHub(opts) {
opts = opts || {};
/* World rules, kept in step with the client (public/index.html). */
const W = 496, D = 496, H = 80; // 352 before the ocean was doubled
const FX = 80, FZ = 92, FIELD_R = 24;
const SEA_SECTORS = 25, SEA_HOME = 12; // the Uncharted Seas: a 5x5 grid of sectors, the island in the middle
function cleanSeed(v) { return Number.isInteger(v) && v > 0 && v < 2147483648 ? v : null; }
const MAX_BLOCK = 253; // 253 the fireworks block (2.0); 252 the enchanting table (2.0); 250-251 the Underdeep's moonstone ore and fossil stone (2.0); 244-249 Island life's soil, crop, scarecrow, stove, guestbook and furniture (2.0); 230-243 Spark 2.0's gates, launchers, droppers, speaker and chip (2.0); 228-229 the Kraken trophy and ink block (2.0); 208-227 the Uncharted Seas' island blocks (2.0); 200-207 inner corner stairs (wood, stone); 198-199 ghost block, beacon; 185-197 top slabs, corner stairs, sky blocks; 183-184 runway, sponge; 177-182 the Glimmer's blocks (glimmoss, glimstone, spark ore, glimcrystal, glimwood, starleaf); 176 crafting table; 175 cherry blossom; 166-174 display, elevator, belts, paint bucket (tool), beat block, pet house; 156-165 slime, rails, spark doors, daylight sensor, glow blocks; 114-155 pistons, sticky pistons, their heads and observers, 93-113 redstone (wire, lever, button, plate, redstone block, lamp, NOT gates, delays, TNT, note block), 92 cracked stone (hides the tunnels), 91 lava, 90 magma, 89 obsidian, 88 Bazza's ostrich egg, 12 is water, 13 to 23 underground blocks, 24 marble, 25 gold, 26 snow, 27-28 bed, 29-32 door, 33-44 colours, 45 ice, 46 sign, 47 fence, 48-49 slabs, 50-57 stairs, 58-61 slides, 62-73 wool, 74-85 carpets, 86 glass pane, 87 zip line post
const SIGN = 46, SIGN_MAX = 60, EGG = 88;
// Doors: bottom and top, shut or open. Anyone may open or shut one, even in a building that can't be changed.
const DOOR = 29, DOOR_TOP = 30, DOOR_OPEN = 31, DOOR_TOP_OPEN = 32;
function isDoor(b) { return b >= DOOR && b <= DOOR_TOP_OPEN; }
function doorTop(b) { return b === DOOR_TOP || b === DOOR_TOP_OPEN; }
const VOX = W * H * D;

function onField(x, z) {
  const fd = Math.pow(Math.pow(Math.abs(x - FX), 4) + Math.pow(Math.abs(z - FZ), 4), 0.25);
  return fd <= FIELD_R;
}
function idxOf(x, y, z) { return (y * D + z) * W + x; }
// The meadow's surface layer (y = 12) is fixed for everyone; blocks under it can still be mined.
const FLOOR_Y = 12;
function isFloor(x, y, z) { return y === FLOOR_Y && onField(x, z); }
// The owls' treehouse (same numbers as public/index.html). The frame is fixed for
// everyone; each owl's owner has a bedroom, and both owners share the rest.
const TH = { x0: 32, x1: 56, z0: 74, z1: 98, y0: 14, y1: 41, sx0: 42, sx1: 46, sz0: 96, sz1: 104, sy1: 28 };
const TH_ROOMS = [
  { id: 'hoot', x0: 38, x1: 40, z0: 81, z1: 87, y0: 24, y1: 27 },
  { id: 'snowy', x0: 48, x1: 50, z0: 81, z1: 87, y0: 24, y1: 27 },
  { id: 'shared', x0: 42, x1: 46, z0: 83, z1: 87, y0: 24, y1: 27 },
  { id: 'shared', x0: 38, x1: 50, z0: 88, z1: 91, y0: 24, y1: 27 },
  { id: 'shared', x0: 38, x1: 50, z0: 83, z1: 85, y0: 29, y1: 31 },
  { id: 'shared', x0: 38, x1: 50, z0: 87, z1: 91, y0: 29, y1: 31 }, // the Owl Emporium
  { id: 'shared', x0: 38, x1: 41, z0: 81, z1: 82, y0: 29, y1: 31 },
  { id: 'shared', x0: 46, x1: 50, z0: 81, z1: 82, y0: 29, y1: 31 },
  { id: 'shared', x0: 37, x1: 41, z0: 93, z1: 94, y0: 24, y1: 25 },
  { id: 'shared', x0: 47, x1: 51, z0: 93, z1: 94, y0: 24, y1: 25 },
  { id: 'shared', x0: 35, x1: 36, z0: 77, z1: 79, y0: 24, y1: 25 },
  { id: 'shared', x0: 52, x1: 53, z0: 77, z1: 79, y0: 24, y1: 25 },
  { id: 'shared', x0: 35, x1: 36, z0: 93, z1: 95, y0: 24, y1: 25 },
  { id: 'shared', x0: 52, x1: 53, z0: 93, z1: 95, y0: 24, y1: 25 }
];
// Goldie's house on the sea bed (same numbers as public/index.html): the dome is fixed,
// and only Goldie's owner may change anything inside it.
const AT = { cx: 107, cz: 182, x0: 100, x1: 114, z0: 175, z1: 189, y0: 2, y1: 10 };
function atInside(x, y, z) { const dx = x - AT.cx, dz = z - AT.cz; return y >= 5 && y <= 8 && (dx * dx + dz * dz) / 28.09 + ((y - 5) / 3.9) * ((y - 5) / 3.9) < 1; }
// Biscuit and Mochi's cottage (same numbers as public/index.html): yard, kennel, cat tree and
// cottage frame are fixed; each pet's owner has a bedroom; the living room and gardens are shared.
const COT = { x0: 106, x1: 132, z0: 57, z1: 79, y0: 18, y1: 40 };
const COT_ROOMS = [
  { id: 'biscuit', x0: 117, x1: 128, z0: 62, z1: 66, y0: 24, y1: 27 },
  { id: 'mochi', x0: 117, x1: 128, z0: 70, z1: 74, y0: 24, y1: 27 },
  { id: 'cottage', x0: 117, x1: 128, z0: 62, z1: 67, y0: 19, y1: 22 },
  { id: 'cottage', x0: 117, x1: 128, z0: 69, z1: 74, y0: 19, y1: 22 },
  { id: 'cottage', x0: 117, x1: 119, z0: 68, z1: 68, y0: 19, y1: 22 },
  { id: 'cottage', x0: 125, x1: 128, z0: 68, z1: 68, y0: 19, y1: 22 },
  { id: 'cottage', x0: 116, x1: 129, z0: 59, z1: 60, y0: 19, y1: 21 },
  { id: 'cottage', x0: 116, x1: 129, z0: 76, z1: 77, y0: 19, y1: 21 }
];
// Cinder's den (same numbers as public/index.html): the hall and stairway are fixed, and
// only Cinder's owner may change anything inside the hall.
const DEN = { cx: 85, cz: 132, x0: 78, x1: 92, z0: 116, z1: 138, y0: 1, y1: 17, fy: 2 };
const DEN_PILLARS = [[82, 128], [88, 128], [81, 135], [89, 135]];
function denInside(x, y, z) {
  if (y < DEN.fy + 1 || y > 7) return false;
  if (DEN_PILLARS.some((p) => p[0] === x && p[1] === z)) return false;
  const dx = (x - DEN.cx) / 5.4, dy = (y - 4.5) / 2.7, dz = (z - DEN.cz) / 4.6;
  return dx * dx + dy * dy + dz * dz < 1;
}
// Clover's paddock and the campsite (same numbers as public/index.html) are fixed.
const PADDOCK = { x0: 190, x1: 210, z0: 184, z1: 200, G: 17 };
const CAMP = { x0: 182, x1: 206, z0: 201, z1: 217, G: 17 };
// The Sky Palace floating north-west of the treehouse (same numbers as public/index.html): the frame
// is fixed and owl owners may decorate the great hall. It moves with the treehouse.
const PAL = { x0: 0, x1: 28, z0: 56, z1: 84, y0: 54, y1: 76 };
const PAL_HALL = { x0: 9, x1: 19, z0: 65, z1: 75, y0: 64, y1: 68 };
// The treehouse's observation tree, its spiral staircase and deck (same numbers as public/index.html) are fixed.
const OD_TREE = { x0: 23, x1: 37, z0: 91, z1: 105, y0: 1, y1: 45 };
const PAL_PETS = ['goldie', 'biscuit', 'mochi', 'cinder', 'horse'];
// East Beach Airport (same numbers as public/index.html): fixed, except the members' lounge, which the
// owners of Hoot, Snowy, Biscuit, Mochi and Clover may decorate. It stays put in every layout.
const AIR = [
  { x0: 132, x1: 155, z0: 92, z1: 122, y0: 1, y1: 31 },
  { x0: 156, x1: 164, z0: 90, z1: 156, y0: 1, y1: 13 },
  { x0: 140, x1: 142, z0: 87, z1: 91, y0: 1, y1: 15 },
  { x0: 150, x1: 164, z0: 84, z1: 91, y0: 1, y1: 13 },
  { x0: 126, x1: 131, z0: 92, z1: 95, y0: 11, y1: 15 }
];
const LOUNGE = { x0: 135, x1: 149, z0: 107, z1: 111, y0: 12, y1: 16 };
// North Shore's helipad (same numbers as public/index.html) is fixed, and the helicopter parks on it.
AIR.push({ x0: 289, x1: 302, z0: 28, z1: 41, y0: 1, y1: 12 });
const HELI_HOME = { x: 295.5, y: 12, z: 34.5, h: -Math.PI / 2 };
// The jet ski jetty and the steps down to it from the campsite (same numbers as public/index.html) are fixed, in every layout.
AIR.push({ x0: 186, x1: 203, z0: 219, z1: 220, y0: 9, y1: 22 });
const SKI_HOME = [[187.5, 221.6], [189.5, 221.6], [191.5, 221.6], [193.5, 221.6], [195.5, 221.6]];
// The cable car's two stations (same numbers as public/index.html) are fixed; it only runs in the spread layout.
const CABLE_BOXES = { spread: [{ x0: 230, x1: 240, z0: 255, z1: 263, y0: 37, y1: 47 }, { x0: 229, x1: 237, z0: 278, z1: 286, y0: 16, y1: 26 }], classic: [] };
const ROPE_MAX = H + 40; // as long as it needs to be to reach the ground
const LOUNGE_PETS = ['hoot', 'snowy', 'slinky', 'biscuit', 'mochi', 'horse'];
/* Layouts: where the treehouse and the cottage stand (same numbers as public/index.html). */
const SHIFTS = { classic: { th: [0, 0], cot: [0, 0] }, spread: { th: [212, -24], cot: [112, 231] } };
function shiftObj(b, dx, dz) { const t = {}; for (const k in b) { const v = b[k]; t[k] = typeof v !== 'number' ? v : /^(x|sx|cx)/.test(k) ? v + dx : /^(z|sz|cz)/.test(k) ? v + dz : v; } return t; }
const LAYOUTS = {};
for (const name in SHIFTS) {
  const [tx, tz] = SHIFTS[name].th, [cx, cz] = SHIFTS[name].cot;
  LAYOUTS[name] = { OD: [shiftObj(OD_TREE, tx, tz)], PAL: shiftObj(PAL, tx, tz), PAL_HALL: shiftObj(PAL_HALL, tx, tz), TH: shiftObj(TH, tx, tz), TH_ROOMS: TH_ROOMS.map((r) => shiftObj(r, tx, tz)), COT: shiftObj(COT, cx, cz), COT_ROOMS: COT_ROOMS.map((r) => shiftObj(r, cx, cz)), CABLE: CABLE_BOXES[name] || [] };
}
// the owls' secret lab, buried under the hills by the cable car's summit, its level 2 and corridor, and the hatch shaft (same numbers as public/index.html)
const LAB = { x0: 207, x1: 265, z0: 256, z1: 290, y0: 1, y1: 13, hx: 253.5, hz: 269.5, R: 5.6,
  inside: [{ x0: 243, x1: 263, y0: 2, y1: 12, z0: 258, z1: 276 }, { x0: 221, x1: 238, y0: 2, y1: 9, z0: 259, z1: 271 }, { x0: 239, x1: 242, y0: 2, y1: 5, z0: 263, z1: 265 },
  { x0: 209, x1: 217, y0: 2, y1: 6, z0: 260, z1: 270 }, { x0: 218, x1: 220, y0: 2, y1: 3, z0: 263, z1: 264 },
  { x0: 248, x1: 258, y0: 2, y1: 8, z0: 280, z1: 289 }, { x0: 252, x1: 254, y0: 2, y1: 4, z0: 277, z1: 279 },
  { x0: 223, x1: 236, y0: 2, y1: 7, z0: 276, z1: 287 }, { x0: 228, x1: 230, y0: 2, y1: 4, z0: 272, z1: 275 }] };
// the lab has moved under the Mini Isle (the same shift as public/index.html)
const LAB_SHIFT = [-192, -49];
(function shiftLab(o) { for (const k in o) { const v = o[k]; if (v && typeof v === 'object') { shiftLab(v); continue; } if (typeof v !== 'number') continue; if (/^(x|ix|cx|hx|bx|dx)/.test(k)) o[k] = v + LAB_SHIFT[0]; else if (/^(z|iz|cz|hz|dz)/.test(k)) o[k] = v + LAB_SHIFT[1]; } })(LAB);
// Biscuit & Mochi's bunker under the Mini Isle's shuttle runway, its shaft up to a hatch in the runway, and its secret room (same numbers as public/index.html)
const BMB = { x0: 38, x1: 50, z0: 260, z1: 273, y0: 2, y1: 7, ix0: 39, ix1: 49, iz0: 262, iz1: 272, iy0: 3, iy1: 6, sx0: 46, sx1: 47, sz0: 269, sz1: 270, top: 11,
  sec: { x0: 51, x1: 57, z0: 264, z1: 270, y0: 2, y1: 7, ix0: 52, ix1: 56, iz0: 265, iz1: 269, iy0: 3, iy1: 6 } };
// the Island Nations' hall under the meadow and its stairway (same numbers as public/index.html): nobody can change it
const UNH = { x0: 50, x1: 72, z0: 100, z1: 116, y0: 2, y1: 11, sx0: 61, sx1: 62, sz0: 91, top: 14 };
// the sky course's floating platforms over the meadow (same numbers as public/index.html): nobody can change them
const COURSE = (() => { const a = []; for (let r = 0; r < 4; r++) { const z = 84 + 8 * r, y = 42 + r; for (let k = 0; k < 10; k++) a.push({ x: r % 2 ? 98 - 4 * k : 62 + 4 * k, y, z, s: 1 }); if (r < 3) a.push({ x: r % 2 ? 62 : 98, y, z: z + 4, s: 1 }); } return a; })();
// the army base's rock and hangar (same numbers as public/index.html)
const ARMY = { x: 420, z: 420, R: 38 };
const ARMY_HANGAR = { x0: 398, x1: 442, z0: 402, z1: 438, y0: 15, y1: 25 };
// own: a house's frame counts as its owners' (they may change any block of their own house) instead of 'base'
function thCell(x, y, z, L, own) {
  L = L || LAYOUTS.spread;
  // the army base (same numbers as public/index.html): its rock is fixed, its hangar is built in by owl and turtle owners
  if (Math.hypot(x + 0.5 - ARMY.x, z + 0.5 - ARMY.z) <= ARMY.R && y >= 0 && y <= 40) {
    return x >= ARMY_HANGAR.x0 && x <= ARMY_HANGAR.x1 && z >= ARMY_HANGAR.z0 && z <= ARMY_HANGAR.z1 && y >= ARMY_HANGAR.y0 && y <= ARMY_HANGAR.y1 ? 'army' : 'base';
  }
  const TH = L.TH, TH_ROOMS = L.TH_ROOMS, COT = L.COT, COT_ROOMS = L.COT_ROOMS;
  if (x >= PADDOCK.x0 && x <= PADDOCK.x1 && z >= PADDOCK.z0 && z <= PADDOCK.z1 && y >= PADDOCK.G - 1 && y <= PADDOCK.G + 5) return own ? 'horse' : 'base';
  if (x >= CAMP.x0 && x <= CAMP.x1 && z >= CAMP.z0 && z <= CAMP.z1 && y >= CAMP.G - 1 && y <= CAMP.G + 4) return 'base';
  if (x >= DEN.x0 && x <= DEN.x1 && z >= DEN.z0 && z <= DEN.z1 && y >= DEN.y0 && y <= DEN.y1) return denInside(x, y, z) || own ? 'cinder' : 'base';
  if (x >= COT.x0 && x <= COT.x1 && z >= COT.z0 && z <= COT.z1 && y >= COT.y0 && y <= COT.y1) {
    for (const r of COT_ROOMS) if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= r.z0 && z <= r.z1) return r.id;
    return own ? 'cottage' : 'base';
  }
  if (x >= AT.x0 && x <= AT.x1 && z >= AT.z0 && z <= AT.z1 && y >= AT.y0 && y <= AT.y1) return atInside(x, y, z) || own ? 'goldie' : 'base';
  const inB = (o) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && y >= o.y0 && y <= o.y1;
  if (inB(L.PAL)) return inB(L.PAL_HALL) ? 'shared' : 'base';
  if (L.OD.some(inB)) return 'base';
  if (inB(LOUNGE)) return 'lounge';
  if (AIR.some(inB)) return 'base';
  if (L.CABLE.some(inB)) return 'base';
  // the owls' secret lab: the shell is fixed, owl owners may build inside
  if (inB(LAB)) return LAB.inside.some(inB) || own ? 'shared' : 'base';
  if (y >= LAB.y1 && y <= 45 && Math.hypot(x + 0.5 - LAB.hx, z + 0.5 - LAB.hz) < LAB.R + 1) return 'base';
  if (COURSE.some((p) => y === p.y && Math.abs(x - p.x) <= p.s && Math.abs(z - p.z) <= p.s)) return 'base';
  if (inB(UNH) || (x >= UNH.sx0 - 1 && x <= UNH.sx1 + 1 && z >= UNH.sz0 && z < UNH.z0 && y >= 2 && y <= UNH.top)) return 'base';
  // Biscuit & Mochi's bunker: the shell and shaft are fixed, their owners may build inside
  if (inB(BMB)) return (x >= BMB.ix0 && x <= BMB.ix1 && y >= BMB.iy0 && y <= BMB.iy1 && z >= BMB.iz0 && z <= BMB.iz1) || own ? 'cottage' : 'base';
  if (inB(BMB.sec)) return (x >= BMB.sec.ix0 && x <= BMB.sec.ix1 && y >= BMB.sec.iy0 && y <= BMB.sec.iy1 && z >= BMB.sec.iz0 && z <= BMB.sec.iz1) || own ? 'cottage' : 'base';
  if (x >= BMB.sx0 && x <= BMB.sx1 && z >= BMB.sz0 && z <= BMB.sz1 && y > BMB.y1 && y <= BMB.top) return 'base';
  for (const r of TH_ROOMS) if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= r.z0 && z <= r.z1) return r.id;
  if (x >= TH.x0 && x <= TH.x1 && z >= TH.z0 && z <= TH.z1 && y >= TH.y0 && y <= TH.y1) return own ? 'shared' : 'base';
  if (x >= TH.sx0 && x <= TH.sx1 && z >= TH.sz0 && z <= TH.sz1 && y >= TH.y0 && y <= TH.sy1) return own ? 'shared' : 'base';
  return null;
}
function thMay(id, pet) {
  if (id === 'army') return pet === 'hoot' || pet === 'snowy' || pet === 'slinky' || pet === 'turtle';
  if (id === 'shared') return pet === 'hoot' || pet === 'snowy' || pet === 'slinky';
  if (id === 'cottage') return pet === 'biscuit' || pet === 'mochi';
  if (id === 'lounge') return LOUNGE_PETS.includes(pet);
  return pet === id;
}
function thBaseIdx(i, L) { return thCell(i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D, L, true) === 'base'; }
// The cottage's doors (its front door and the two bedroom doors), in classic numbers, shut as built.
const COT_DOORS = [[116, 19, 68, DOOR], [116, 20, 68, DOOR_TOP], [126, 24, 67, DOOR], [126, 25, 67, DOOR_TOP], [126, 24, 69, DOOR], [126, 25, 69, DOOR_TOP]];
function baseDoor(x, y, z, L) {
  const dx = L.COT.x0 - COT.x0, dz = L.COT.z0 - COT.z0;
  for (const d of COT_DOORS) if (d[0] + dx === x && d[1] === y && d[2] + dz === z) return d[3];
  return null;
}
function keepEdit(i, b, L) {
  if (!thBaseIdx(i, L)) return true;
  return isDoor(b) && baseDoor(i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D, L) !== null;
}
function isFloorIdx(i) { return Math.floor(i / (W * D)) === FLOOR_Y && onField(i % W, Math.floor(i / W) % D); }

const SNAP_CHUNK = 3000;        // pairs per snapshot message
const MAX_PLAYERS = 16;
const MAX_ROOMS = 200;
const EDIT_RATE = 25, EDIT_BURST = 60; // per player, tokens per second
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map(); // code -> room
/* sessions: each room has a code no other room has had (in this server's lifetime, or on the PeerJS network for a
   room in a host's browser) and a random uid. A room outlives its players: when the host leaves, the next player
   becomes the host, and when the last one leaves it waits GRACE_MS for someone to come back to the same code.
   Players carry a client id (cid), so coming back after a dropped connection replaces their old, dead connection
   (a ghost that would otherwise stand there frozen) and gets their role back. */
const clock = typeof opts.now === 'function' ? opts.now : Date.now;
const GRACE_MS = 15 * 60 * 1000;   // an empty room is kept this long
const STALE_MS = 45 * 1000;        // a player we've heard nothing from for this long has gone (clients ping every 4 s)
const usedCodes = new Set();       // every code handed out, so none is ever given to a second room
function cleanKey(v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(v) ? v : null; }
function newUid() { let u = ''; const b = randomBytes(12); for (let i = 0; i < 12; i++) u += CODE_CHARS[b[i] % CODE_CHARS.length]; return u; }
function codeFree(c) { return !rooms.has(c) && !usedCodes.has(c); }

function makeCode() {
  for (let tries = 0; tries < 50; tries++) {
    let c = '';
    const bytes = randomBytes(5);
    for (let i = 0; i < 5; i++) c += CODE_CHARS[bytes[i] % CODE_CHARS.length];
    if (codeFree(c)) return c;
  }
  return null;
}
function cleanName(s) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return s || 'Player';
}
/* Skins are a few colours and style names; anything else is dropped. */
const SKIN_COLORS = ['skin', 'hair', 'shirt', 'pants', 'shoes', 'hat', 'rod', 'petHat', 'petCollar', 'petSaddle'];
const SKIN_STYLES = {
  kind: ['person', 'rod'],
  hairStyle: ['short', 'long', 'none'], face: ['eyes', 'smile', 'visor'], hatStyle: ['none', 'cap', 'beanie', 'crown', 'top', 'party', 'pirate', 'cowboy', 'flame', 'dragon', 'kraken'],
  headWrap: ['front', 'all'],
  rodStyle: ['pillars', 'swirl', 'tendrils', 'legs'],
  effect: ['none', 'embers', 'wind', 'bubbles', 'sparkles', 'smoke'],
  pet: ['none', 'hoot', 'snowy', 'goldie', 'biscuit', 'mochi', 'cinder', 'horse', 'slinky', 'goat', 'axel', 'fox', 'chimp', 'turtle', 'rat', 'bunny', 'penguin', 'hedgehog', 'otter', 'bee', 'frog', 'yak'],
  petHatStyle: ['none', 'top', 'party', 'crown', 'bow', 'beanie', 'witch', 'santa', 'sparkler'], petCollarStyle: ['none', 'plain', 'bell', 'bandana', 'robe'], petSaddleStyle: ['none', 'plain', 'fancy'],
  coat: ['none', 'keeper'], title: ['none', 'keeper']
};
const HEX6 = /^#[0-9a-f]{6}$/i, PX256 = /^[0-9a-f]{256}$/;
function cleanSkin(raw) {
  const o = {};
  if (!raw || typeof raw !== 'object') return o;
  SKIN_COLORS.forEach((k) => { if (typeof raw[k] === 'string' && HEX6.test(raw[k])) o[k] = raw[k].toLowerCase(); });
  Object.keys(SKIN_STYLES).forEach((k) => { if (SKIN_STYLES[k].includes(raw[k])) o[k] = raw[k]; });
  // Painted heads: 16 palette colours and one hex digit per pixel.
  if (Array.isArray(raw.headPal) && raw.headPal.length === 16 && raw.headPal.every((c) => typeof c === 'string' && HEX6.test(c))) o.headPal = raw.headPal.map((c) => c.toLowerCase());
  if (typeof raw.headPx === 'string' && PX256.test(raw.headPx)) o.headPx = raw.headPx;
  return o;
}
/* each pet can follow only one player in a room */
function claimPet(room, peer) {
  const k = peer.skin;
  if (!room || !k.pet || k.pet === 'none') return;
  let taken = false;
  room.peers.forEach((p) => { if (p.id !== peer.id && p.skin && p.skin.pet === k.pet) taken = true; });
  if (taken) { send(peer.ws, { t: 'petNo', pet: k.pet }); k.pet = 'none'; return; }
  if (room.palace && room.palace.pets.delete(k.pet)) palaceNews(room, { act: 'adopted', pet: k.pet });
}
/* the Sky Palace guest list: players invited up by an owl owner, and pets visiting */
function isOwlPeer(p) { return !!p && !!p.skin && (p.skin.pet === 'hoot' || p.skin.pet === 'snowy' || p.skin.pet === 'slinky'); }
function palaceState(room) { return { guests: [...room.palace.guests], pets: [...room.palace.pets] }; }
function palaceNews(room, extra) { broadcast(room, Object.assign({ t: 'palace' }, palaceState(room), extra)); }
/* the helicopter: where it is, who flies it, the rope, who has been snatched up, and its bridge */
function num(v, lo, hi, d) { return typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
function cleanPose(m, d) { return { x: num(m && m.x, -50, W + 50, d.x), y: num(m && m.y, 0, H + 40, d.y), z: num(m && m.z, -50, D + 50, d.z), h: num(m && m.h, -1e4, 1e4, d.h) }; }
function heliState(room) { const h = room.heli; return { x: h.x, y: h.y, z: h.z, h: h.h, pilot: h.pilot, rope: h.rope, down: h.down, captives: h.captives.slice(), pets: h.pets.slice(), dummies: h.dummies.slice(), skis: h.skis.slice(), bridge: h.bridge }; }
/* test dummies: spawned by the host and admins with /spawn, everyone sees the same ones */
const DUMMY_MAX = 12;
function dummyList(room) { return room.dummies.map((d) => ({ id: d.id, name: d.name, x: d.x, y: d.y, z: d.z, yaw: d.yaw })); }
const HELI_PETS = ['hoot', 'snowy', 'goldie', 'biscuit', 'mochi', 'cinder', 'horse', 'slinky', 'goat', 'axel', 'fox', 'chimp', 'turtle', 'rat', 'bunny', 'penguin', 'hedgehog', 'otter', 'bee', 'frog', 'yak'];
function heliNews(room, extra) { broadcast(room, Object.assign({ t: 'heli' }, heliState(room), extra)); }
function send(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}
function broadcast(room, msg, exceptId) {
  const s = JSON.stringify(msg);
  room.peers.forEach((p) => { if (p.id !== exceptId && p.ws.readyState === 1) p.ws.send(s); });
}
function peerList(room) {
  const a = [];
  room.peers.forEach((p) => a.push({ id: p.id, name: p.name, host: p.id === room.hostId, admin: p.admin, skin: p.skin, food: !!p.food, frozen: !!p.frozen }));
  return a;
}
/* host and admin tools: the time and weather everyone shares, locked builds, and the jet skis */
const WEATHERS = ['clear', 'rain', 'snow', 'storm'];
function cleanEnv(m, d) {
  d = d || { time: 12, weather: 'clear', cycle: false };
  return { time: num(m && m.time, 0, 24, d.time) % 24, weather: m && WEATHERS.includes(m.weather) ? m.weather : d.weather, cycle: m && m.cycle !== undefined ? !!m.cycle : d.cycle, at: Date.now() };
}
function isBoss(room, peer) { return peer.id === room.hostId || !!peer.admin; }
function lockAt(room, x, y, z) { return room.locks.find((o) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && y >= o.y0 && y <= o.y1) || null; }
// a locked build can only be changed by whoever locked it, and by the host
function lockedFor(room, peer, x, y, z) { if (peer.id === room.hostId) return null; const o = lockAt(room, x, y, z); return o && o.owner !== peer.id ? o : null; }
function locksNews(room, extra) { broadcast(room, Object.assign({ t: 'locks', locks: room.locks }, extra)); }
const SKI_MAX_V = 25;
function skiState(room) { return room.skis.map((q) => ({ x: q.x, z: q.z, h: q.h, y: q.y, rider: q.rider })); }
/* the bicycles by the meadow: only players with a pet may ride one */
const BIKE_HOME = [0, 1, 2, 3, 4, 5].map((k) => [87.5 + k * 1.2, 100.5]);
function bikeState(room) { return room.bikes.map((b) => ({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, rider: b.rider })); }
function bikesNews(room, extra) { broadcast(room, Object.assign({ t: 'bikes', bikes: bikeState(room) }, extra)); }
function hasPet(p) { return !!p && !!p.skin && !!p.skin.pet && p.skin.pet !== 'none'; }
function skisNews(room, extra) { broadcast(room, Object.assign({ t: 'skis', skis: skiState(room) }, extra)); }
/* signs: the words on each sign block, which anyone who may change that block may write */
function cleanSignText(t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, SIGN_MAX); }
// a spark part's setting (2.0: gates, delays, droppers, speakers and chips) travels like a sign's words
function sparkMeta(b) { return (b >= 108 && b <= 111) || (b >= 230 && b <= 233) || (b >= 238 && b <= 243) || b === 245 || b === 248 || b === 249 || b === 253; }
// a guestbook (2.0) holds more words than a sign
function cleanMetaText(t, b) { return b === 248 ? String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 240) : cleanSignText(t); }
function signList(room) { const a = []; room.signs.forEach((v, i) => { const b = room.edits.get(i); if (b === SIGN || sparkMeta(b)) a.push([i, v.t, v.r]); }); return a; }
function signGone(room, i) { if (room.signs.delete(i)) broadcast(room, { t: 'sign', i, text: null }); }
function canEditAt(room, peer, x, z) {
  return peer.id === room.hostId || peer.admin || onField(x, z);
}
function sendSnapshot(room, peer) {
  const flat = [];
  room.edits.forEach((b, i) => { flat.push(i, b); });
  const parts = Math.max(1, Math.ceil(flat.length / (SNAP_CHUNK * 2)));
  for (let k = 0; k < parts; k++) {
    send(peer.ws, { t: 'snap', part: k, parts, edits: flat.slice(k * SNAP_CHUNK * 2, (k + 1) * SNAP_CHUNK * 2) });
  }
  // the room's Glimmer (the other dimension) is a world of its own, with its own edits
  // and so is the sky: each is sent with d saying which
  [['glim', room.glim], ['sky', room.sky]].forEach(([d, map]) => {
    if (!map || !map.size) return;
    const g = [];
    map.forEach((b, i) => { g.push(i, b); });
    for (let k = 0; k < g.length; k += SNAP_CHUNK * 2) send(peer.ws, { t: 'glimsnap', d, edits: g.slice(k, k + SNAP_CHUNK * 2) });
  });
  // the Underdeep (2.0) goes as its own message, so a game from before it can't take it for the Glimmer
  if (room.deep && room.deep.size) {
    const g = [];
    room.deep.forEach((b, i) => { g.push(i, b); });
    for (let k = 0; k < g.length; k += SNAP_CHUNK * 2) send(peer.ws, { t: 'deepsnap', edits: g.slice(k, k + SNAP_CHUNK * 2) });
  }
  // the Uncharted Seas (2.0): the seed everyone sails by, and the builds out there (keyed by sector * VOX + cell)
  if (room.sea && room.sea.size) {
    const g = [];
    room.sea.forEach((b, i) => { g.push(i, b); });
    for (let k = 0; k < g.length; k += SNAP_CHUNK * 2) send(peer.ws, { t: 'seasnap', seed: room.seaSeed || null, edits: g.slice(k, k + SNAP_CHUNK * 2) });
  }
  // portals to the Glimmer that someone in the room has lit
  if (room.portals && room.portals.length) send(peer.ws, { t: 'portals', list: room.portals });
  room.peers.forEach((p) => {
    if (p.id !== peer.id && p.pos) send(peer.ws, Object.assign({ t: 'pos', id: p.id }, p.pos));
  });
}
function closeRoom(room, reason) {
  rooms.delete(room.code);
  room.peers.forEach((p) => {
    p.room = null;
    send(p.ws, { t: 'closed', reason });
  });
  room.peers.clear();
}
/* the island jet: one pilot (host or admin) and up to four passengers; anyone can call it to a dock */
const JET_DOCKS = 4;
function jetSeats(room) { broadcast(room, { t: 'jetSeats', pilot: room.jet.pilot, pass: room.jet.pass }); }
function unboard(room, peer) {
  const j = room.jet;
  if (j.pilot === peer.id) {
    j.pilot = null;
    const l = j.last || { x: 0, y: 30, z: 0, h: 0 };
    j.release = { x: l.x, y: l.y, z: l.z, h: l.h, at: Date.now() };
    j.call = null;
    broadcast(room, Object.assign({ t: 'jetRelease' }, j.release));
  } else if (j.pass.includes(peer.id)) {
    j.pass = j.pass.filter((id) => id !== peer.id);
  } else return;
  jetSeats(room);
}
// capture the flag: red's flag at the lighthouse, blue's at the volcano; three captures wins
function ctfState(room) { const c = room.ctf; return c ? { on: c.on, teams: c.teams, carrier: c.carrier, score: c.score } : null; }
function ctfNews(room, extra) { broadcast(room, Object.assign({ t: 'ctf', state: ctfState(room) }, extra || {})); }
function ctfTeams(room) { const t = {}; let k = 0; room.peers.forEach((p) => { t[p.id] = k++ % 2 ? 'blue' : 'red'; }); return t; }
function leave(peer) {
  const room = peer.room;
  if (!room) return;
  unboard(room, peer);
  peer.room = null;
  room.peers.delete(peer.id);
  if (peer.cid && room.roles) room.roles.set(peer.cid, { admin: !!peer.admin });
  /* the host left: the room carries on, with the player who's been in it longest as the host */
  if (peer.id === room.hostId) {
    const next = room.peers.values().next().value;
    if (next) { room.hostId = next.id; next.admin = false; broadcast(room, { t: 'newhost', id: next.id, name: next.name }); }
  }
  /* nobody left: keep the room for GRACE_MS, for anyone coming back to it */
  if (room.peers.size === 0) room.emptyAt = clock();
  broadcast(room, { t: 'left', id: peer.id, name: peer.name });
  if (room.palace && room.palace.guests.delete(peer.id)) palaceNews(room, { act: 'left', peer: peer.id });
  if (room.skis && room.skis.some((q) => q.rider === peer.id)) { room.skis.forEach((q) => { if (q.rider === peer.id) q.rider = null; }); skisNews(room); }
  if (room.bikes && room.bikes.some((b) => b.rider === peer.id)) { room.bikes.forEach((b) => { if (b.rider === peer.id) b.rider = null; }); bikesNews(room); }
  if (room.ctf && (room.ctf.carrier.red === peer.id || room.ctf.carrier.blue === peer.id)) { ['red', 'blue'].forEach((f) => { if (room.ctf.carrier[f] === peer.id) room.ctf.carrier[f] = null; }); ctfNews(room, { act: 'left', by: peer.id }); }
  if (room.ropes && room.ropes.some((r) => r.a === peer.id || r.b === peer.id)) { room.ropes = room.ropes.filter((r) => r.a !== peer.id && r.b !== peer.id); broadcast(room, { t: 'ropes', list: room.ropes }); }
  if (room.locks && room.locks.some((o) => o.owner === peer.id)) { room.locks = room.locks.filter((o) => o.owner !== peer.id); locksNews(room, { act: 'left' }); }
  if (room.heli) {
    const h = room.heli, k = h.captives.indexOf(peer.id);
    let changed = false;
    if (k >= 0) { h.captives.splice(k, 1); changed = true; }
    if (h.pilot === peer.id) { h.pilot = null; changed = true; }
    if (changed) heliNews(room, { act: 'left', peer: peer.id });
  }
  // whoever was it in tag left: pass it to someone else, or stop if too few are left
  if (room.tag && room.tag.it === peer.id) {
    if (room.peers.size < 2) endTag(room);
    else { const ids = [...room.peers.keys()]; room.tag.it = ids[Math.floor(Math.random() * ids.length)]; room.tag.since = Date.now(); room.tag.last = null; tagNews(room); }
  }
}
/* put a player out of the room: a dead connection, or their own old one when they come back */
function evict(room, p, reason, kind) {
  send(p.ws, { t: 'closed', reason, evicted: kind || 'stale' });
  leave(p);
  try { if (p.ws && typeof p.ws.terminate === 'function') p.ws.terminate(); else if (p.ws && typeof p.ws.close === 'function') p.ws.close(); } catch (e) { /* already gone */ }
}
/* every few seconds: players gone silent are put out, and rooms empty for GRACE_MS are closed for good */
function sweep() {
  const t = clock();
  rooms.forEach((r) => {
    r.peers.forEach((p) => { if (!p.local && p.seen && t - p.seen > STALE_MS) evict(r, p, 'Your connection to the room timed out.'); });
    if (r.peers.size === 0 && r.emptyAt !== null && r.emptyAt !== undefined && t - r.emptyAt > GRACE_MS) rooms.delete(r.code);
  });
}
let sweepIv = null;
if (opts.sweep !== false) { sweepIv = setInterval(sweep, 5000); if (sweepIv && sweepIv.unref) sweepIv.unref(); }
function stop() { if (sweepIv) clearInterval(sweepIv); sweepIv = null; }
/* tag: one player is it; touching someone passes it on; least time as it wins */
const TAG_MS = 120000;
function tagNews(room, by) { const t = room.tag; broadcast(room, { t: 'tag', it: t.it, ends: t.ends, scores: t.scores, by: by || null }); }
function endTag(room) {
  const t = room.tag; if (!t) return;
  if (room.tagTimer) clearTimeout(room.tagTimer); room.tagTimer = null;
  t.scores[t.it] = (t.scores[t.it] || 0) + (Date.now() - t.since) / 1000;
  room.tag = null;
  broadcast(room, { t: 'tagEnd', scores: t.scores });
}

/* Validate and apply a list of [idx, b] pairs that the host seeds a new room with. */
function seedEdits(room, arr) {
  if (!Array.isArray(arr)) return;
  for (let k = 0; k + 1 < arr.length; k += 2) {
    const i = arr[k], b = arr[k + 1];
    if (Number.isInteger(i) && i >= 0 && i < VOX && Number.isInteger(b) && b >= 0 && b <= MAX_BLOCK && !isFloorIdx(i) && keepEdit(i, b, room.lay)) room.edits.set(i, b);
  }
}

/* team bases: each team's flag spot and shared coin bank, kept by the room */
const TEAMS = ['red', 'blue', 'green', 'yellow'];
function teamState(room) {
  const out = {}, t = room.teams || (room.teams = {});
  TEAMS.forEach((k) => {
    const members = [];
    room.peers.forEach((p) => { if (p.team === k) members.push(p.id); });
    const q = t[k] || {};
    if (members.length || q.base || q.bank) out[k] = { base: q.base || null, bank: q.bank || 0, members };
  });
  return out;
}

let nextId = 1;
function handle(peer, msg) {
  if (!msg || typeof msg.t !== 'string') return;
  const room = peer.room;
  switch (msg.t) {
    case 'host': {
      if (room) return;
      if (rooms.size >= MAX_ROOMS) return send(peer.ws, { t: 'error', msg: 'The server is full right now. Try again soon.' });
      // In a room run by the host's own browser, the host picks the code (it is also the host's address).
      /* a room run by the host's own browser takes the code the host picked (PeerJS keeps it unique); on a server, a
         code can be asked for only to reopen a room the server no longer has (it restarted), never one in use or used */
      const want = String(msg.code || '').toUpperCase();
      const wantOk = /^[A-Z0-9]{5}$/.test(want) && (opts.hostCode ? !rooms.has(want) : (codeFree(want) && !!cleanKey(msg.uid)));
      const code = wantOk ? want : makeCode();
      if (!code) return send(peer.ws, { t: 'error', msg: 'Could not make a room code.' });
      peer.name = cleanName(msg.name);
      peer.skin = cleanSkin(msg.skin);
      peer.admin = false;
      peer.cid = cleanKey(msg.cid);
      usedCodes.add(code);
      const r = { code, uid: (wantOk && cleanKey(msg.uid)) || newUid(), ownerKey: cleanKey(msg.ownerKey), roles: new Map(), emptyAt: null, created: clock(), hostId: peer.id, peers: new Map(), edits: new Map(), glim: new Map(), sky: new Map(), deep: new Map(), sea: new Map(), seaSeed: cleanSeed(msg.sea), portals: [], seeding: true, jet: { pilot: null, pass: [], last: null, release: null, call: null, park: null } };
      const hp = cleanPose(msg.heli, HELI_HOME);
      r.dummies = []; r.dummySeq = 1;
      r.heli = Object.assign(hp, { pilot: null, rope: 0, down: false, captives: [], dummies: [], bridge: msg.heli && msg.heli.bridge ? cleanPose(msg.heli.bridge, hp) : null,
        pets: (msg.heli && Array.isArray(msg.heli.pets) ? msg.heli.pets : []).filter((id, k, a) => HELI_PETS.includes(id) && a.indexOf(id) === k).slice(0, 4),
        skis: (msg.heli && Array.isArray(msg.heli.skis) ? msg.heli.skis : []).filter((k, i, a) => Number.isInteger(k) && k >= 0 && k < 5 && a.indexOf(k) === i).slice(0, 3) });
      r.palace = { guests: new Set(), pets: new Set((Array.isArray(msg.palace) ? msg.palace : []).filter((id) => PAL_PETS.includes(id) && id !== peer.skin.pet)) };
      r.layout = LAYOUTS[msg.layout] ? msg.layout : 'spread'; r.lay = LAYOUTS[r.layout];
      r.env = cleanEnv(msg.env); r.locks = []; r.lockSeq = 1;
      r.bikes = BIKE_HOME.map((h, k) => { const q = Array.isArray(msg.bikes) ? msg.bikes[k] : null; return { x: num(q && q.x, 1, W - 1, h[0]), y: num(q && q.y, 0, H, 13), z: num(q && q.z, 1, D - 1, h[1]), yaw: num(q && q.yaw, -1e4, 1e4, 0), rider: null }; });
      r.potty = { uses: 0, until: 0 };
      r.signs = new Map();
      (Array.isArray(msg.signs) ? msg.signs : []).slice(0, 4000).forEach((q) => { if (Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < VOX) r.signs.set(q[0], { t: cleanSignText(q[1]), r: q[2] ? 1 : 0 }); });
      r.skis = SKI_HOME.map((h, k) => { const q = Array.isArray(msg.skis) ? msg.skis[k] : null; return { x: num(q && q.x, 1, W - 1, h[0]), z: num(q && q.z, 1, D - 1, h[1]), h: num(q && q.h, -1e4, 1e4, Math.PI / 2), y: num(q && q.y, 0, H, 10.875), rider: null }; });
      r.peers.set(peer.id, peer);
      rooms.set(code, r);
      peer.room = r;
      send(peer.ws, { t: 'hosted', code, uid: r.uid, sea: r.seaSeed, you: peer.id, peers: peerList(r), now: Date.now(), jet: r.jet, layout: r.layout, palace: palaceState(r), heli: heliState(r), dummies: dummyList(r), env: r.env, locks: r.locks, skis: skiState(r), signs: signList(r), bikes: bikeState(r), potty: r.potty, ctf: ctfState(r), hollowPw: r.hollowPw || null, teams: teamState(r), bottles: r.bottles || [] });
      return;
    }
    case 'seed': {
      // Host uploads its island's existing edits, in parts, right after hosting.
      if (!room || peer.id !== room.hostId || !room.seeding) return;
      seedEdits(room, msg.edits);
      if (msg.last) room.seeding = false;
      return;
    }
    case 'join': {
      if (room) return;
      const code = String(msg.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const r = rooms.get(code);
      if (!r) return send(peer.ws, { t: 'error', msg: 'No room with code ' + (code || '(blank)') + '.', noroom: true, code });
      peer.cid = cleanKey(msg.cid);
      /* coming back: your old connection (if the room still thinks you're here) goes, so there's only one of you */
      if (peer.cid) [...r.peers.values()].forEach((p) => { if (p !== peer && p.cid === peer.cid) evict(r, p, 'You joined this room again from another connection.', 'dup'); });
      if (r.peers.size >= MAX_PLAYERS) return send(peer.ws, { t: 'error', msg: 'That room is full.' });
      peer.name = cleanName(msg.name);
      peer.skin = cleanSkin(msg.skin);
      const role = peer.cid && r.roles ? r.roles.get(peer.cid) : null;
      peer.admin = !!(role && role.admin);
      peer.pos = null;
      claimPet(r, peer);
      r.peers.set(peer.id, peer);
      peer.room = r;
      r.emptyAt = null;
      /* the room's maker coming back gets the room back (on a server; in a host's browser the browser is the host),
         and anyone joining a room with nobody hosting it becomes the host */
      const owner = !opts.hostCode && !!r.ownerKey && cleanKey(msg.ownerKey) === r.ownerKey;
      const hostless = !r.peers.has(r.hostId) || r.hostId === peer.id;
      if (owner || hostless) { r.hostId = peer.id; peer.admin = false; }
      send(peer.ws, { t: 'joined', code, uid: r.uid, sea: r.seaSeed || null, host: r.hostId === peer.id, owner, admin: peer.admin, you: peer.id, peers: peerList(r), now: Date.now(), jet: r.jet, layout: r.layout, tag: r.tag ? { it: r.tag.it, ends: r.tag.ends, scores: r.tag.scores } : null, palace: palaceState(r), heli: heliState(r), dummies: dummyList(r), env: r.env, locks: r.locks, skis: skiState(r), signs: signList(r), bikes: bikeState(r), potty: r.potty, ctf: ctfState(r), hollowPw: r.hollowPw || null });
      if (r.tag) r.tag.scores[peer.id] = r.tag.scores[peer.id] || 0;
      sendSnapshot(r, peer);
      broadcast(r, { t: 'peer', id: peer.id, name: peer.name, host: r.hostId === peer.id, admin: peer.admin, skin: peer.skin }, peer.id);
      if (r.hostId === peer.id) broadcast(r, { t: 'newhost', id: peer.id, name: peer.name }, peer.id);
      return;
    }
    case 'ping': {
      // keeps you counted as here, and times the round trip
      send(peer.ws, { t: 'pong', t0: typeof msg.t0 === 'number' ? msg.t0 : 0 });
      return;
    }
    case 'seeddim': {
      // a reopened room's host brings back its Glimmer and sky builds, before the island's own edits
      if (!room || peer.id !== room.hostId || !room.seeding || !Array.isArray(msg.edits)) return;
      if (msg.d === 'sea') {
        if (!room.sea) room.sea = new Map();
        for (let k = 0; k + 1 < msg.edits.length && room.sea.size < VOX; k += 2) {
          const i = msg.edits[k], b = msg.edits[k + 1];
          if (Number.isInteger(i) && i >= 0 && i < SEA_SECTORS * VOX && Math.floor(i / VOX) !== SEA_HOME && Number.isInteger(b) && b >= 0 && b <= MAX_BLOCK) room.sea.set(i, b);
        }
        return;
      }
      if (msg.d === 'deep' && !room.deep) room.deep = new Map();
      const map = msg.d === 'sky' ? room.sky : msg.d === 'deep' ? room.deep : room.glim;
      for (let k = 0; k + 1 < msg.edits.length && map.size < VOX; k += 2) {
        const i = msg.edits[k], b = msg.edits[k + 1];
        if (Number.isInteger(i) && i >= 0 && i < VOX && Number.isInteger(b) && b >= 0 && b <= MAX_BLOCK) map.set(i, b);
      }
      return;
    }
    case 'leave': {
      leave(peer);
      send(peer.ws, { t: 'closed', reason: null });
      return;
    }
    case 'edit': {
      if (!room) return;
      const { x, y, z, b } = msg;
      if (![x, y, z, b].every(Number.isInteger)) return;
      if (x < 0 || z < 0 || x >= W || z >= D || y < 0 || y >= H || b < 0 || b > MAX_BLOCK) return;
      const i = idxOf(x, y, z);
      const now = Date.now();
      peer.tokens = Math.min(EDIT_BURST, peer.tokens + (now - peer.tokT) / 1000 * EDIT_RATE);
      peer.tokT = now;
      const floor = isFloor(x, y, z);
      const th = thCell(x, y, z, room.lay, true), thOk = !!th && th !== 'base' && thMay(th, peer.skin && peer.skin.pet);
      // opening or shutting a door is not building: anyone may, anywhere, as long as it stays the same half of a door
      const was = room.edits.has(i) ? room.edits.get(i) : baseDoor(x, y, z, room.lay);
      // and flipping a lever (95/96) or pressing a button (97/98) is like opening a door
      const door = (isDoor(b) && isDoor(was) && doorTop(b) === doorTop(was)) || ((b === 95 || b === 96) && (was === 95 || was === 96)) || ((b === 97 || b === 98) && (was === 97 || was === 98));
      // anyone may crack one of Bazza's eggs, wherever he laid it
      const egg = b === 0 && was === EGG;
      const locked = !door && !egg && !!lockedFor(room, peer, x, y, z);
      const ok = peer.tokens >= 1 && !locked && (door || egg || (!floor && th !== 'base' && (th ? thOk : canEditAt(room, peer, x, z)) && !(b === 0 && y < 1)));
      if (!ok) {
        // Tell the sender what the cell really holds so it can undo its guess.
        const cur = room.edits.has(i) ? room.edits.get(i) : null;
        send(peer.ws, { t: 'revert', i, b: cur, why: peer.tokens < 1 ? 'rate' : locked ? 'lock' : (floor ? 'floor' : (th === 'base' ? 'tree' : (th ? 'owl' : 'perm'))) });
        return;
      }
      peer.tokens -= 1;
      room.edits.set(i, b);
      broadcast(room, { t: 'edit', x, y, z, b, by: peer.id });
      if (b !== SIGN && !(sparkMeta(b) && b === was)) signGone(room, i);
      return;
    }
    // building in the Glimmer: no houses or meadow rules there, just the usual rate limit
    case 'glimedit': {
      if (!room) return;
      const { x, y, z, b } = msg;
      if (![x, y, z, b].every(Number.isInteger)) return;
      if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H || b < 0 || b > MAX_BLOCK) return;
      const now = Date.now();
      peer.tokens = Math.min(EDIT_BURST, peer.tokens + (now - peer.tokT) / 1000 * EDIT_RATE);
      peer.tokT = now;
      if (peer.tokens < 1) return;
      peer.tokens -= 1;
      const d = msg.d === 'sky' ? 'sky' : msg.d === 'deep' ? 'deep' : 'glim';
      if (!room[d]) room[d] = new Map();
      room[d].set(idxOf(x, y, z), b);
      if (d === 'deep') broadcast(room, { t: 'deepedit', x, y, z, b, by: peer.id }, peer.id);
      else broadcast(room, { t: 'glimedit', x, y, z, b, d, by: peer.id }, peer.id);
      return;
    }
    // building out in the Uncharted Seas (2.0): s is the sector (0-24, 12 is the island itself)
    case 'seaedit': {
      if (!room) return;
      const { x, y, z, b, s } = msg;
      if (![x, y, z, b, s].every(Number.isInteger)) return;
      if (s < 0 || s >= SEA_SECTORS || s === SEA_HOME) return;
      if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H || b < 0 || b > MAX_BLOCK) return;
      const now = Date.now();
      peer.tokens = Math.min(EDIT_BURST, peer.tokens + (now - peer.tokT) / 1000 * EDIT_RATE);
      peer.tokT = now;
      if (peer.tokens < 1) return;
      peer.tokens -= 1;
      if (!room.sea) room.sea = new Map();
      if (room.sea.size >= VOX) return;
      room.sea.set(s * VOX + idxOf(x, y, z), b);
      broadcast(room, { t: 'seaedit', x, y, z, b, s, by: peer.id }, peer.id);
      return;
    }
    // a portal to the Glimmer lit by one person is lit for everyone in the room
    case 'portal': {
      if (!room) return;
      const { x, y, z, ax } = msg;
      if (![x, y, z].every(Number.isInteger) || (ax !== 'x' && ax !== 'z')) return;
      if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H) return;
      if (!room.portals) room.portals = [];
      if (room.portals.some((q) => q.x === x && q.y === y && q.z === z && q.ax === ax)) return;
      if (room.portals.length >= 40) room.portals.shift();
      room.portals.push({ x, y, z, ax });
      broadcast(room, { t: 'portal', x, y, z, ax, by: peer.id }, peer.id);
      return;
    }
    case 'bwteam': {
      /* the host or an admin puts a player on a Bedwars team */
      if (!room) return;
      if (peer.id !== room.hostId && !peer.admin) return;
      const target = room.peers.get(msg.peer);
      if (!target) return;
      if (!['fire', 'water', 'earth', 'air'].includes(msg.team)) return;
      if (!room.bwTeams) room.bwTeams = {};
      room.bwTeams[target.id] = msg.team;
      broadcast(room, { t: 'bwteam', peer: target.id, team: msg.team, by: peer.id });
      return;
    }
    case 'role': {
      if (!room || peer.id !== room.hostId) return;
      const target = room.peers.get(msg.peer);
      if (!target || target.id === room.hostId) return;
      target.admin = !!msg.admin;
      broadcast(room, { t: 'role', peer: target.id, admin: target.admin });
      if (!target.admin && room.jet.pilot === target.id) unboard(room, target);
      return;
    }
    case 'skin': {
      if (!room) return;
      const now = Date.now();
      if (now - (peer.skinT || 0) < 200) return; // ignore floods; clients send at most every 250 ms
      peer.skinT = now;
      peer.skin = cleanSkin(msg.skin);
      claimPet(room, peer);
      if (peer.food && peer.skin.pet !== 'biscuit' && peer.skin.pet !== 'mochi') { peer.food = false; broadcast(room, { t: 'form', id: peer.id, food: false }, peer.id); }
      broadcast(room, { t: 'skin', id: peer.id, skin: peer.skin }, peer.id);
      return;
    }
    case 'licence': { peer.licence = true; return; }
    // room games (hide and seek, build battles): relayed to everyone; only the host or an admin can start or stop one
    case 'game': {
      if (!room) return;
      const kind = String(msg.kind || '').slice(0, 12), data = msg.data && typeof msg.data === 'object' && !Array.isArray(msg.data) ? msg.data : {};
      if ((data.act === 'start' || data.act === 'stop') && !isBoss(room, peer)) return;
      if (JSON.stringify(data).length > 1500) return;
      // a game message with a `to` goes to that one player (secret roles, votes sent to the host)
      if (data.to !== undefined) {
        const target = room.peers.get(data.to);
        if (target) send(target.ws, { t: 'game', by: peer.id, kind, data });
        return;
      }
      broadcast(room, { t: 'game', by: peer.id, kind, data });
      return;
    }
    // the postman pigeon and gifts go to one player only
    case 'letter': case 'gift': {
      if (!room) return;
      const now = Date.now();
      if (now - (peer.postT || 0) < 1500) return;
      peer.postT = now;
      const target = room.peers.get(msg.to);
      if (!target || target === peer) return;
      if (msg.t === 'letter') {
        const text = String(msg.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 200);
        if (text) send(target.ws, { t: 'letter', from: peer.id, name: peer.name, text });
        return;
      }
      const kind = msg.kind === 'coins' || msg.kind === 'hat' || msg.kind === 'glow' ? msg.kind : null;
      if (!kind) return;
      const n = kind === 'coins' ? Math.floor(Number(msg.n)) : 0;
      if (kind === 'coins' && !(n > 0 && n <= 100000)) return;
      send(target.ws, { t: 'gift', from: peer.id, name: peer.name, kind, n, v: kind === 'hat' ? String(msg.v || '').slice(0, 12) : (kind === 'glow' ? Math.floor(Number(msg.v)) || 0 : undefined) });
      return;
    }
    // ropes: tie two players together (one pulls the other). Either end can untie; tying needs them close by
    case 'tie': {
      if (!room) return;
      const A = room.peers.get(msg.a), B = room.peers.get(msg.b);
      if (!A || !B || A === B || (peer !== A && peer !== B)) return;
      room.ropes = (room.ropes || []).filter((r) => !((r.a === A.id && r.b === B.id) || (r.a === B.id && r.b === A.id)));
      if (msg.on) {
        if (!A.pos || !B.pos || Math.hypot(A.pos.x - B.pos.x, A.pos.z - B.pos.z) > 9) return;
        if (room.ropes.length >= 32) return;
        room.ropes.push({ a: A.id, b: B.id });
      }
      broadcast(room, { t: 'ropes', list: room.ropes });
      return;
    }
    // someone died: everyone gets a line in the chat log
    case 'died': {
      if (!room) return;
      const now = Date.now();
      if (now - (peer.diedT || 0) < 1500) return;
      peer.diedT = now;
      const what = String(msg.what || 'died').replace(/[\u0000-\u001f]/g, '').slice(0, 90);
      broadcast(room, { t: 'died', id: peer.id, name: peer.name, what }, peer.id);
      return;
    }
    // an arrow: everyone else sees it fly (hits are sent separately, as 'hit')
    case 'arrow': {
      if (!room) return;
      const now = Date.now();
      if (now - (peer.arrowT || 0) < 250) return;
      peer.arrowT = now;
      const n = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : 0);
      broadcast(room, { t: 'arrow', by: peer.id, x: n(msg.x), y: n(msg.y), z: n(msg.z), vx: Math.max(-60, Math.min(60, n(msg.vx))), vy: Math.max(-60, Math.min(60, n(msg.vy))), vz: Math.max(-60, Math.min(60, n(msg.vz))), fire: msg.fire ? 1 : 0, sp: Number.isInteger(msg.sp) && msg.sp > 0 && msg.sp <= 20 ? msg.sp : 0 }, peer.id);
      return;
    }
    // a sword hit: only on someone close by, and not too often
    case 'hit': {
      if (!room || !Number.isInteger(msg.w) || msg.w < 0 || msg.w > 20) return;
      const target = room.peers.get(msg.to), now = Date.now();
      if (!target || target === peer || !peer.pos || !target.pos) return;
      // the island and the Glimmer share coordinates, so nobody can hit across them
      if ((peer.pos.dm | 0) !== (target.pos.dm | 0)) return;
      if (now - (peer.hitT || 0) < 350) return;
      // arrows reach further than a sword
      if (Math.hypot(peer.pos.x - target.pos.x, peer.pos.y - target.pos.y, peer.pos.z - target.pos.z) > (msg.ranged ? 70 : 6)) return;
      peer.hitT = now;
      // a thrown spark spear can hit for up to 7.5 hearts
      const dmg = msg.ranged ? Math.max(0.5, Math.min(7.5, Number(msg.dmg) || 1)) : undefined;
      send(target.ws, { t: 'hit', by: peer.id, name: peer.name, w: msg.w, dmg, sh: msg.ranged ? 0 : Math.max(0, Math.min(3, msg.sh | 0)), fire: msg.ranged && msg.fire ? 1 : 0 });
      return;
    }
    // admin powers over another player: /kill Name and /pet Name pet (host and admins only)
    case 'admin': {
      if (!room || !isBoss(room, peer)) return;
      const target = room.peers.get(msg.to);
      if (!target || target === peer) return;
      if (msg.act === 'kill') send(target.ws, { t: 'admin', act: 'kill', by: peer.name });
      else if (msg.act === 'pet' && SKIN_STYLES.pet.indexOf(msg.pet) >= 0) send(target.ws, { t: 'admin', act: 'pet', pet: msg.pet, by: peer.name });
      else if (msg.act === 'gamemode' && (msg.mode === 'survival' || msg.mode === 'creative')) send(target.ws, { t: 'admin', act: 'gamemode', mode: msg.mode, by: peer.name });
      return;
    }
    // messages in bottles: kept by the room until someone finds them
    case 'bottle': {
      if (!room) return;
      const now = Date.now();
      if (now - (peer.bottleT || 0) < 6000) return;
      peer.bottleT = now;
      const text = String(msg.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 240);
      if (!text) return;
      room.bottles = room.bottles || [];
      room.bottleSeq = (room.bottleSeq || 0) + 1;
      room.bottles.push({ id: 'b' + room.bottleSeq, from: peer.name, by: peer.id, text });
      while (room.bottles.length > 30) room.bottles.shift();
      broadcast(room, { t: 'bottles', list: room.bottles.map((b) => ({ id: b.id, from: b.from, text: b.text })) });
      return;
    }
    case 'bottleTake': {
      if (!room || !room.bottles) return;
      const n = room.bottles.length;
      room.bottles = room.bottles.filter((b) => b.id !== msg.id);
      if (room.bottles.length !== n) broadcast(room, { t: 'bottles', list: room.bottles.map((b) => ({ id: b.id, from: b.from, text: b.text })) });
      return;
    }
    case 'team': {
      if (!room) return;
      const t = room.teams || (room.teams = {});
      if (msg.act === 'join') { if (!TEAMS.includes(msg.team)) return; peer.team = msg.team; }
      else {
        const k = peer.team; if (!k) return;
        const q = t[k] || (t[k] = { base: null, bank: 0 });
        if (msg.act === 'base') {
          const x = Number(msg.x), y = Number(msg.y), z = Number(msg.z);
          if (![x, y, z].every(Number.isFinite)) return;
          q.base = { x: Math.max(0, Math.min(W, x)), y: Math.max(0, Math.min(H, y)), z: Math.max(0, Math.min(D, z)) };
        } else if (msg.act === 'dep') {
          const n = Math.floor(Number(msg.n)); if (!(n > 0 && n <= 100000)) return; q.bank = Math.min(1e7, (q.bank || 0) + n);
        } else if (msg.act === 'wd') {
          const n = Math.floor(Number(msg.n)); if (!(n > 0) || n > (q.bank || 0)) return send(peer.ws, { t: 'teams', teams: teamState(room) });
          q.bank -= n; send(peer.ws, { t: 'teamPay', n });
        } else return;
      }
      broadcast(room, { t: 'teams', teams: teamState(room) });
      return;
    }
    case 'board': {
      if (!room) return;
      const j = room.jet;
      if (j.pilot === peer.id || j.pass.includes(peer.id)) return;
      // a Bird Air pilot licence (landed the jumbo on the runway) lets anyone fly it
      const may = peer.id === room.hostId || peer.admin || peer.licence;
      if (msg.seat === 'pilot' && may && j.pilot === null) { j.pilot = peer.id; j.release = null; j.call = null; j.last = null; j.park = null; }
      else if (msg.seat === 'pilot' && !may) return send(peer.ws, { t: 'boardNo', why: 'admin' });
      else if (j.pass.length < 4) j.pass.push(peer.id);
      else return send(peer.ws, { t: 'boardNo', why: 'full' });
      jetSeats(room);
      return;
    }
    case 'heliBoard': {
      // only Hoot's and Snowy's owners fly it, one at a time, and not while they've been snatched up
      if (!room) return;
      const h = room.heli;
      if (!isOwlPeer(peer)) return send(peer.ws, { t: 'heliNo', why: 'owl' });
      if (h.captives.includes(peer.id)) return send(peer.ws, { t: 'heliNo', why: 'captive' });
      if (h.pilot !== null && h.pilot !== peer.id) return send(peer.ws, { t: 'heliNo', why: 'busy' });
      h.pilot = peer.id;
      heliNews(room, { act: 'board', by: peer.id });
      return;
    }
    case 'heliPos': {
      if (!room || room.heli.pilot !== peer.id) return;
      const h = room.heli, p = cleanPose(msg, h);
      h.x = p.x; h.y = p.y; h.z = p.z; h.h = p.h; h.rope = num(msg.r, 0, ROPE_MAX, 0); h.down = !!msg.d;
      if (!h.down && h.rope < 0.5) h.rope = 0;
      broadcast(room, { t: 'heliPos', x: h.x, y: h.y, z: h.z, h: h.h, r: h.rope, d: h.down ? 1 : 0 }, peer.id);
      return;
    }
    case 'heliLeave': {
      if (!room || room.heli.pilot !== peer.id) return;
      const h = room.heli, p = cleanPose(msg, h);
      h.x = p.x; h.y = p.y; h.z = p.z; h.h = p.h; h.pilot = null;
      // it stays right where it was left, rope and all
      heliNews(room, { act: 'leave', by: peer.id });
      return;
    }
    case 'heliGrab': {
      // the pilot's rope snatches up someone close under its hook; nobody gets a choice
      if (!room) return;
      const h = room.heli, target = room.peers.get(msg.peer);
      if (h.pilot !== peer.id || !h.down || h.rope < 2 || !target || target.id === peer.id || h.captives.includes(target.id) || !target.pos) return;
      const ex = h.x, ey = h.y + 0.4 - h.rope, ez = h.z;
      if (Math.hypot(target.pos.x - ex, target.pos.z - ez) > 3.5 || target.pos.y < ey - 3.5 || target.pos.y > ey + 2) return;
      if (h.captives.length >= 4) return;
      h.captives.push(target.id);
      heliNews(room, { act: 'grab', by: peer.id, peer: target.id });
      return;
    }
    case 'heliGrabPet': {
      // the pilot's rope snatches up a pet (any pet but the pilot's own), up to four at a time
      if (!room) return;
      const h = room.heli;
      if (h.pilot !== peer.id || !h.down || h.rope < 2 || !HELI_PETS.includes(msg.pet) || h.pets.includes(msg.pet) || h.pets.length >= 4) return;
      if (peer.skin && peer.skin.pet === msg.pet) return;
      h.pets.push(msg.pet);
      heliNews(room, { act: 'grabPet', by: peer.id, pet: msg.pet });
      return;
    }
    case 'heliGrabDummy': {
      if (!room) return;
      const h = room.heli, d = room.dummies.find((q) => q.id === msg.id);
      if (h.pilot !== peer.id || !h.down || h.rope < 2 || !d || h.dummies.includes(d.id) || h.dummies.length >= 4) return;
      h.dummies.push(d.id);
      heliNews(room, { act: 'grabDummy', by: peer.id, dummy: d.id });
      return;
    }
    case 'dummy': {
      // /spawn, /despawn and /clear: the host and admins only
      if (!room || (peer.id !== room.hostId && !peer.admin)) return;
      if (msg.act === 'spawn') {
        if (room.dummies.length >= DUMMY_MAX) return;
        const p = cleanPose(msg, { x: 0, y: 20, z: 0, h: 0 });
        const name = cleanName(msg.name).slice(0, 16), d = { id: room.dummySeq++, name: name === 'Player' && msg.name !== 'Player' ? 'Test Dummy' : name, x: p.x, y: p.y, z: p.z, yaw: num(msg.yaw, -1e4, 1e4, 0) };
        room.dummies.push(d);
        broadcast(room, { t: 'dummies', act: 'spawn', by: peer.id, byName: peer.name, name: d.name, dummies: dummyList(room) });
      } else if (msg.act === 'remove' || msg.act === 'clear') {
        const gone = msg.act === 'clear' ? room.dummies.splice(0) : room.dummies.filter((d) => d.id === msg.id);
        if (!gone.length) return;
        room.dummies = room.dummies.filter((d) => !gone.includes(d));
        const ids = gone.map((d) => d.id), had = room.heli.dummies.length;
        room.heli.dummies = room.heli.dummies.filter((id) => !ids.includes(id));
        broadcast(room, { t: 'dummies', act: msg.act, by: peer.id, name: gone[0].name, dummies: dummyList(room) });
        if (room.heli.dummies.length !== had) heliNews(room, { act: 'dummyGone' });
      }
      return;
    }
    case 'heliGrabSki': {
      // the pilot's rope lifts a jet ski nobody is riding (up to three at once)
      if (!room || room.heli.pilot !== peer.id || !Number.isInteger(msg.k) || !room.skis[msg.k]) return;
      const h = room.heli, q = room.skis[msg.k];
      if (q.rider !== null || h.skis.includes(msg.k) || h.skis.length >= 3 || !h.down) return;
      h.skis.push(msg.k);
      heliNews(room, { act: 'grabSki', by: peer.id, ski: msg.k });
      return;
    }
    case 'heliRelease': {
      // only the pilot or the host (or an admin) lets people go
      if (!room) return;
      const h = room.heli;
      if (h.pilot !== peer.id && peer.id !== room.hostId && !peer.admin) return send(peer.ws, { t: 'heliNo', why: 'release' });
      if (!h.captives.length && !h.pets.length && !h.dummies.length && !h.skis.length) return;
      const freed = h.captives.splice(0), pets = h.pets.splice(0), dm = h.dummies.splice(0), sk = h.skis.splice(0);
      // jet skis drop straight down from the hook; each player's game sees whether they land on water
      sk.forEach((k) => { const q = room.skis[k]; if (q) { q.x = h.x; q.z = h.z; q.y = h.y - (h.rope > 2 ? h.rope : 0); } });
      // the dummies drop from the helicopter: remember where, for anyone who joins later
      dm.forEach((id) => { const d = room.dummies.find((q) => q.id === id); if (d) { d.x = h.x; d.z = h.z; d.y = h.y - (h.rope > 2 ? h.rope : 0); } });
      if (dm.length) broadcast(room, { t: 'dummies', act: 'drop', dummies: dummyList(room) });
      heliNews(room, { act: 'release', by: peer.id, freed, freedPets: pets });
      if (sk.length) skisNews(room, { act: 'drop' });
      return;
    }
    case 'heliBridge': {
      if (!room || room.heli.pilot !== peer.id) return;
      const h = room.heli;
      h.bridge = msg.on ? cleanPose(msg, h) : null;
      heliNews(room, { act: 'bridge', by: peer.id });
      return;
    }
    case 'palace': {
      // only Hoot's and Snowy's owners invite guests up or send them down; owl owners can't be sent down
      if (!room || !isOwlPeer(peer)) return;
      const now = Date.now();
      if (now - (peer.palT || 0) < 150) return;
      peer.palT = now;
      const P = room.palace, act = msg.act;
      if (act === 'invite' || act === 'kick') {
        const target = room.peers.get(msg.peer);
        if (!target || target.id === peer.id || isOwlPeer(target)) return;
        if (act === 'invite') P.guests.add(target.id); else if (!P.guests.delete(target.id)) return;
        palaceNews(room, { act, by: peer.id, peer: target.id });
      } else if (act === 'invitePet' || act === 'kickPet') {
        if (!PAL_PETS.includes(msg.pet)) return;
        if (act === 'invitePet') {
          let owned = false;
          room.peers.forEach((p) => { if (p.skin && p.skin.pet === msg.pet) owned = true; });
          if (owned || P.pets.has(msg.pet)) return;
          P.pets.add(msg.pet);
        } else if (!P.pets.delete(msg.pet)) return;
        palaceNews(room, { act, by: peer.id, pet: msg.pet });
      } else if (act === 'kickAll') {
        if (!P.guests.size && !P.pets.size) return;
        P.guests.clear(); P.pets.clear();
        palaceNews(room, { act, by: peer.id });
      }
      return;
    }
    case 'chat': {
      // a line of chat, shown over the speaker's head; short, plain text, not too often
      if (!room || typeof msg.text !== 'string') return;
      const text = msg.text.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
      const now = Date.now();
      if (!text || now - (peer.chatT || 0) < 700) return;
      peer.chatT = now;
      broadcast(room, { t: 'chat', id: peer.id, name: peer.name, text });
      return;
    }
    case 'tagStart': {
      if (!room || peer.id !== room.hostId || room.tag || room.peers.size < 2) return;
      const ids = [...room.peers.keys()], now = Date.now(), scores = {};
      ids.forEach((id) => { scores[id] = 0; });
      room.tag = { it: ids[Math.floor(Math.random() * ids.length)], since: now, ends: now + TAG_MS, scores, last: null };
      room.tagTimer = setTimeout(() => endTag(room), TAG_MS);
      tagNews(room);
      return;
    }
    case 'tagStop': {
      if (room && peer.id === room.hostId) endTag(room);
      return;
    }
    case 'tagged': {
      // only whoever is it can tag, only someone close by, and no tagging straight back
      if (!room || !room.tag || room.tag.it !== peer.id) return;
      const t = room.tag, target = room.peers.get(msg.target), now = Date.now();
      if (!target || target === peer || now - t.since < 1500) return;
      if (t.last === target.id && now - t.since < 3000) return;
      if (peer.pos && target.pos && Math.hypot(peer.pos.x - target.pos.x, peer.pos.z - target.pos.z) > 3.5) return;
      t.scores[peer.id] = (t.scores[peer.id] || 0) + (now - t.since) / 1000;
      t.last = peer.id; t.it = target.id; t.since = now;
      tagNews(room, peer.id);
      return;
    }
    case 'race': {
      // the host starts a race to the campsite for everyone, five seconds from now
      if (!room || peer.id !== room.hostId) return;
      const now = Date.now();
      if (room.race && now < room.race.start + 360000) return;
      room.race = { start: now + 5000, done: [] };
      broadcast(room, { t: 'race', start: room.race.start });
      return;
    }
    case 'raceDone': {
      if (!room || !room.race) return;
      const r = room.race, now = Date.now(), time = Number(msg.time);
      if (!isFinite(time) || time < 15 || time > 600 || r.done.some((d) => d.id === peer.id)) return;
      if ((now - r.start) / 1000 < time - 2) return;
      r.done.push({ id: peer.id, name: peer.name, time });
      broadcast(room, { t: 'raceResult', id: peer.id, name: peer.name, time, place: r.done.length });
      return;
    }
    case 'hold': {
      // the host or an admin keeps the jet waiting at the dock it's at
      if (!room || !(peer.id === room.hostId || peer.admin)) return;
      const j = room.jet, n = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(-1000, Math.min(1000, Math.round(v * 100) / 100)) : 0);
      if (j.pilot !== null || !Number.isInteger(msg.dock) || msg.dock < 0 || msg.dock >= JET_DOCKS) return;
      j.call = { dock: msg.dock, x: n(msg.x), y: n(msg.y), z: n(msg.z), h: n(msg.h), at: Date.now(), by: peer.id, hold: true };
      j.release = null; j.park = null;
      broadcast(room, Object.assign({ t: 'jetCall' }, j.call));
      return;
    }
    case 'form': {
      // Biscuit or Mochi turning into food (or back), on their owner's say
      if (!room) return;
      const k = peer.skin && peer.skin.pet;
      peer.food = !!msg.food && (k === 'biscuit' || k === 'mochi');
      broadcast(room, { t: 'form', id: peer.id, food: peer.food }, peer.id);
      return;
    }
    case 'eat': {
      // someone tries to eat a pet that is food: it turns back and chases them
      if (!room) return;
      const owner = room.peers.get(msg.owner);
      if (!owner || !owner.food) return;
      const k = owner.skin && owner.skin.pet;
      if (k !== 'biscuit' && k !== 'mochi') return;
      if (owner !== peer && peer.pos && owner.pos && Math.hypot(peer.pos.x - owner.pos.x, peer.pos.z - owner.pos.z) > 16) return;
      owner.food = false;
      broadcast(room, { t: 'eat', by: peer.id, owner: owner.id, pet: k });
      return;
    }
    case 'chased': {
      if (room) broadcast(room, { t: 'chaseEnd', by: peer.id }, peer.id);
      return;
    }
    case 'call': {
      // anyone may call the jet to one of the four docks, unless someone is flying it
      if (!room) return;
      const j = room.jet, n = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(-1000, Math.min(1000, Math.round(v * 100) / 100)) : 0);
      if (!Number.isInteger(msg.dock) || msg.dock < 0 || msg.dock >= JET_DOCKS) return;
      if (j.pilot !== null) return send(peer.ws, { t: 'callNo', why: 'pilot' });
      const now = Date.now(), boss = peer.id === room.hostId || peer.admin;
      // a route of waypoints is air traffic control: only the host and admins may send one, and it can redirect a call
      const atc = Array.isArray(msg.via);
      if (atc && !boss) return send(peer.ws, { t: 'callNo', why: 'atc' });
      if (j.call && j.call.hold && !boss) return send(peer.ws, { t: 'callNo', why: 'held' });
      if (j.call && !j.call.hold && now - j.call.at < 4000 && !atc) return send(peer.ws, { t: 'callNo', why: 'busy' });
      const wait = typeof msg.wait === 'number' && isFinite(msg.wait) ? Math.max(0, Math.min(25, msg.wait)) : undefined;
      j.call = { dock: msg.dock, x: n(msg.x), y: n(msg.y), z: n(msg.z), h: n(msg.h), at: now, by: peer.id };
      if (wait !== undefined) j.call.wait = wait;
      if (atc) {
        j.call.atc = true;
        j.call.via = msg.via.slice(0, 8).filter((w) => Array.isArray(w) && w.length === 2 && w.every((v) => typeof v === 'number' && isFinite(v)))
          .map((w) => [Math.max(0, Math.min(W - 1, Math.round(w[0]))), Math.max(0, Math.min(D - 1, Math.round(w[1])))]);
      }
      j.release = null; j.park = null;
      broadcast(room, Object.assign({ t: 'jetCall' }, j.call));
      return;
    }
    case 'jetSpawn': {
      // /spawn jet: the host or an admin parks the jet where they say, until someone flies it, calls it or sends it home
      if (!room || (peer.id !== room.hostId && !peer.admin)) return;
      const j = room.jet;
      if (j.pilot !== null) return send(peer.ws, { t: 'callNo', why: 'pilot' });
      j.park = cleanPose(msg, { x: 80, y: 30, z: 80, h: 0 });
      j.call = null; j.release = null;
      broadcast(room, Object.assign({ t: 'jetSpawn', by: peer.id }, j.park));
      return;
    }
    case 'jetDespawn': {
      // /despawn jet: a parked jet flies home from where it is
      if (!room || (peer.id !== room.hostId && !peer.admin) || !room.jet.park) return;
      const j = room.jet;
      j.release = Object.assign({}, j.park, { at: Date.now() });
      j.park = null;
      broadcast(room, Object.assign({ t: 'jetRelease' }, j.release));
      return;
    }
    case 'heliSpawn': {
      // /spawn heli (and /despawn heli, back to its pad): the host or an admin moves the helicopter, when nobody is flying it
      if (!room || (peer.id !== room.hostId && !peer.admin)) return;
      const h = room.heli;
      if (h.pilot !== null) return send(peer.ws, { t: 'heliNo', why: 'busy' });
      Object.assign(h, cleanPose(msg, h));
      h.bridge = null; h.rope = 0; h.down = false;
      heliNews(room, { act: msg.home ? 'home' : 'spawn', by: peer.id });
      return;
    }
    // 2.0: settings for many blocks at once (a field of crops, a spark build): like 'sign', in batches
    case 'metas': {
      if (!room || !Array.isArray(msg.list) || !msg.list.length) return;
      const now = Date.now();
      peer.metaTok = Math.min(16, (peer.metaTok === undefined ? 16 : peer.metaTok) + (now - (peer.metaT || now)) * 0.008);
      peer.metaT = now;
      if (peer.metaTok < 1) return;
      peer.metaTok -= 1;
      const out = [];
      for (const q of msg.list.slice(0, 30)) {
        if (!Array.isArray(q)) continue;
        const i = q[0], b = room.edits.get(i);
        if (!Number.isInteger(i) || i < 0 || i >= VOX || !sparkMeta(b)) continue;
        const x = i % W, y = Math.floor(i / (W * D)), z = Math.floor(i / W) % D;
        const th = thCell(x, y, z, room.lay, true);
        const may = !isFloor(x, y, z) && th !== 'base' && (th ? thMay(th, peer.skin && peer.skin.pet) : canEditAt(room, peer, x, z)) && !lockedFor(room, peer, x, y, z);
        if (!may) continue;
        const v = { t: cleanMetaText(q[1], b), r: 0 };
        room.signs.set(i, v);
        out.push([i, v.t]);
      }
      if (out.length) broadcast(room, { t: 'metas', list: out, by: peer.id });
      return;
    }
    case 'sign': {
      // the words on a sign: the cell must hold a sign, and the writer must be allowed to change it
      if (!room || !Number.isInteger(msg.i) || msg.i < 0 || msg.i >= VOX || (room.edits.get(msg.i) !== SIGN && !sparkMeta(room.edits.get(msg.i)))) return;
      const now = Date.now();
      if (now - (peer.signT || 0) < 300) return;
      peer.signT = now;
      const i = msg.i, x = i % W, y = Math.floor(i / (W * D)), z = Math.floor(i / W) % D;
      const th = thCell(x, y, z, room.lay, true);
      const may = !isFloor(x, y, z) && th !== 'base' && (th ? thMay(th, peer.skin && peer.skin.pet) : canEditAt(room, peer, x, z)) && !lockedFor(room, peer, x, y, z);
      if (!may) return;
      const v = { t: cleanMetaText(msg.text, room.edits.get(i)), r: msg.r ? 1 : 0 };
      room.signs.set(i, v);
      broadcast(room, { t: 'sign', i, text: v.t, r: v.r, by: peer.id });
      return;
    }
    case 'env': {
      // /time and /weather: the host and admins set them for everyone
      if (!room || !isBoss(room, peer)) return;
      const cur = room.env, nowH = cur.cycle ? (cur.time + (Date.now() - cur.at) / 1000 * 24 / 1200) % 24 : cur.time;
      room.env = cleanEnv(msg, { time: nowH, weather: cur.weather, cycle: cur.cycle });
      broadcast(room, Object.assign({ t: 'env', by: peer.id, what: msg.what === 'weather' ? 'weather' : 'time' }, room.env));
      return;
    }
    case 'freeze': {
      // the host can freeze anyone but themselves; admins can freeze guests
      if (!room || !isBoss(room, peer)) return;
      const on = !!msg.on, ids = [];
      room.peers.forEach((p) => {
        if (p.id === room.hostId || p.id === peer.id) return;
        if (p.admin && peer.id !== room.hostId) return;
        if (msg.all || p.id === msg.peer) { p.frozen = on; ids.push(p.id); }
      });
      broadcast(room, { t: 'frozen', ids, on, by: peer.id });
      return;
    }
    case 'give': {
      if (!room || !isBoss(room, peer) || !Number.isInteger(msg.b) || msg.b < 1 || msg.b > MAX_BLOCK) return;
      if (msg.all) { broadcast(room, { t: 'given', all: true, b: msg.b, by: peer.id }); return; }
      const target = room.peers.get(msg.peer);
      if (!target) return;
      send(target.ws, { t: 'given', to: target.id, b: msg.b, by: peer.id });
      if (target !== peer) send(peer.ws, { t: 'given', to: target.id, b: msg.b, by: peer.id });
      return;
    }
    case 'announce': {
      if (!room || !isBoss(room, peer) || typeof msg.text !== 'string') return;
      const text = msg.text.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 100);
      if (!text) return;
      broadcast(room, { t: 'announce', text, name: peer.name, by: peer.id });
      return;
    }
    case 'lock': {
      // lock the build round you: up to 3 each (any number for the host and admins), not over anyone else's
      if (!room) return;
      const n = (v) => (Number.isInteger(v) ? v : NaN);
      const o = { x0: n(msg.x0), x1: n(msg.x1), z0: n(msg.z0), z1: n(msg.z1), y0: n(msg.y0), y1: n(msg.y1) };
      if (![o.x0, o.x1, o.z0, o.z1, o.y0, o.y1].every(isFinite) || o.x1 < o.x0 || o.z1 < o.z0 || o.y1 < o.y0) return;
      const big = isBoss(room, peer) ? 65 : 33;
      if (o.x1 - o.x0 + 1 > big || o.z1 - o.z0 + 1 > big) return send(peer.ws, { t: 'locks', locks: room.locks, no: 'size' });
      o.x0 = Math.max(0, o.x0); o.z0 = Math.max(0, o.z0); o.x1 = Math.min(W - 1, o.x1); o.z1 = Math.min(D - 1, o.z1); o.y0 = Math.max(0, o.y0); o.y1 = Math.min(H - 1, o.y1);
      if (!isBoss(room, peer) && room.locks.filter((q) => q.owner === peer.id).length >= 3) return send(peer.ws, { t: 'locks', locks: room.locks, no: 'many' });
      if (room.locks.some((q) => q.owner !== peer.id && q.x0 <= o.x1 && o.x0 <= q.x1 && q.z0 <= o.z1 && o.z0 <= q.z1 && q.y0 <= o.y1 && o.y0 <= q.y1)) return send(peer.ws, { t: 'locks', locks: room.locks, no: 'overlap' });
      if (room.locks.length >= 200) return;
      room.locks.push(Object.assign(o, { id: room.lockSeq++, owner: peer.id, name: peer.name }));
      locksNews(room, { act: 'lock', by: peer.id });
      return;
    }
    case 'unlock': {
      if (!room) return;
      const boss = isBoss(room, peer), had = room.locks.length;
      if (msg.all) room.locks = room.locks.filter((o) => !boss && o.owner !== peer.id);
      else {
        const o = room.locks.find((q) => q.id === msg.id);
        if (!o) return;
        if (o.owner !== peer.id && !boss) return send(peer.ws, { t: 'locks', locks: room.locks, no: 'owner' });
        room.locks = room.locks.filter((q) => q !== o);
      }
      if (room.locks.length !== had) locksNews(room, { act: 'unlock', by: peer.id });
      return;
    }
    case 'paste': {
      // /paste and /undo from the host or an admin: many blocks at once, each checked like an edit
      if (!room || !isBoss(room, peer) || !Array.isArray(msg.cells) || msg.cells.length > 32000) return;
      const out = [];
      let no = 0;
      for (let k = 0; k + 1 < msg.cells.length; k += 2) {
        const i = msg.cells[k], b = msg.cells[k + 1];
        if (!Number.isInteger(i) || i < 0 || i >= VOX || !Number.isInteger(b) || b < 0 || b > MAX_BLOCK) continue;
        const x = i % W, y = Math.floor(i / (W * D)), z = Math.floor(i / W) % D;
        const th = thCell(x, y, z, room.lay, true);
        if (isFloor(x, y, z) || th === 'base' || (th && !thMay(th, peer.skin && peer.skin.pet)) || y < 1 || lockedFor(room, peer, x, y, z)) { no++; continue; }
        room.edits.set(i, b);
        out.push(i, b);
        if (b !== SIGN && room.signs.has(i)) room.signs.delete(i);
      }
      if (out.length) broadcast(room, { t: 'pasted', edits: out, by: peer.id, no });
      else send(peer.ws, { t: 'pasted', edits: [], by: peer.id, no });
      return;
    }
    case 'fireworks': {
      // anyone may set off a show, every few seconds
      if (!room) return;
      const now = Date.now();
      if (now - (peer.fwT || 0) < 5000) return;
      peer.fwT = now;
      const x = num(msg.x, -50, W + 50, 0), y = num(msg.y, 0, H + 20, 20), z = num(msg.z, -50, D + 50, 0);
      broadcast(room, { t: 'fireworks', x, y, z, seed: Number.isInteger(msg.seed) ? msg.seed >>> 0 : 1, by: peer.id });
      return;
    }
    case 'bikeBoard': {
      if (!room || !Number.isInteger(msg.k) || !room.bikes[msg.k]) return;
      const b = room.bikes[msg.k];
      if (!hasPet(peer)) return send(peer.ws, { t: 'bikes', bikes: bikeState(room), no: 'pet' });
      if (room.bikes.some((q) => q.rider === peer.id)) return;
      if (b.rider !== null) return send(peer.ws, { t: 'bikes', bikes: bikeState(room), no: 'busy' });
      b.rider = peer.id;
      bikesNews(room, { act: 'board', by: peer.id });
      return;
    }
    case 'bikePos': {
      if (!room || !Number.isInteger(msg.k) || !room.bikes[msg.k] || room.bikes[msg.k].rider !== peer.id) return;
      const b = room.bikes[msg.k];
      b.x = num(msg.x, 0, W, b.x); b.y = num(msg.y, 0, H + 40, b.y); b.z = num(msg.z, 0, D, b.z); b.yaw = num(msg.yaw, -1e4, 1e4, b.yaw);
      broadcast(room, { t: 'bikePos', k: msg.k, x: b.x, y: b.y, z: b.z, yaw: b.yaw }, peer.id);
      return;
    }
    case 'bikeLeave': {
      if (!room || !Number.isInteger(msg.k) || !room.bikes[msg.k] || room.bikes[msg.k].rider !== peer.id) return;
      const b = room.bikes[msg.k];
      b.x = num(msg.x, 0, W, b.x); b.y = num(msg.y, 0, H + 40, b.y); b.z = num(msg.z, 0, D, b.z); b.yaw = num(msg.yaw, -1e4, 1e4, b.yaw); b.rider = null;
      bikesNews(room, { act: 'leave', by: peer.id });
      return;
    }
    case 'bikeHome': {
      if (!room || !isBoss(room, peer)) return;
      room.bikes.forEach((b, k) => { if (b.rider === null) { b.x = BIKE_HOME[k][0]; b.z = BIKE_HOME[k][1]; b.y = 13; b.yaw = 0; } });
      bikesNews(room, { act: 'home', by: peer.id });
      return;
    }
    case 'skiBoard': {
      if (!room || !Number.isInteger(msg.k) || !room.skis[msg.k]) return;
      const q = room.skis[msg.k];
      if (room.skis.some((s) => s.rider === peer.id)) return;
      if (q.rider !== null || room.heli.skis.includes(msg.k)) return send(peer.ws, { t: 'skis', skis: skiState(room), no: 'busy' });
      q.rider = peer.id;
      skisNews(room, { act: 'board', by: peer.id });
      return;
    }
    case 'skiPos': {
      if (!room || !Number.isInteger(msg.k) || !room.skis[msg.k] || room.skis[msg.k].rider !== peer.id) return;
      const q = room.skis[msg.k];
      q.x = num(msg.x, 1, W - 1, q.x); q.z = num(msg.z, 1, D - 1, q.z); q.h = num(msg.h, -1e4, 1e4, q.h);
      broadcast(room, { t: 'skiPos', k: msg.k, x: q.x, z: q.z, h: q.h, v: num(msg.v, -SKI_MAX_V, SKI_MAX_V, 0) }, peer.id);
      return;
    }
    case 'skiLeave': {
      if (!room || !Number.isInteger(msg.k) || !room.skis[msg.k] || room.skis[msg.k].rider !== peer.id) return;
      const q = room.skis[msg.k];
      q.x = num(msg.x, 1, W - 1, q.x); q.z = num(msg.z, 1, D - 1, q.z); q.h = num(msg.h, -1e4, 1e4, q.h); q.rider = null;
      skisNews(room, { act: 'leave', by: peer.id });
      return;
    }
    case 'skiHome': {
      // /despawn skis: the host or an admin sends the free ones back to the jetty
      if (!room || !isBoss(room, peer)) return;
      room.skis.forEach((q, k) => { if (q.rider === null && !room.heli.skis.includes(k)) { q.x = SKI_HOME[k][0]; q.z = SKI_HOME[k][1]; q.h = Math.PI / 2; q.y = 10.875; } });
      skisNews(room, { act: 'home', by: peer.id });
      return;
    }
    case 'unboard': {
      if (room) unboard(room, peer);
      return;
    }
    case 'jetCrash': {
      // the pilot flew the jet into the island: everyone aboard is thrown out (to East Beach) and it goes home
      if (!room || room.jet.pilot !== peer.id) return;
      const j = room.jet, n = (v, d) => (typeof v === 'number' && isFinite(v) ? Math.max(-1000, Math.min(1000, Math.round(v * 100) / 100)) : d);
      j.pilot = null; j.pass = []; j.call = null; j.park = null; j.last = null;
      j.release = { x: n(msg.hx, 97.5), y: n(msg.hy, 14), z: n(msg.hz, 80.5), h: n(msg.hh, 0), at: Date.now() };
      j.crashes = (j.crashes || 0) + 1; j.lastCrash = Date.now();
      broadcast(room, { t: 'jetCrash', by: peer.id, x: n(msg.x, 0), y: n(msg.y, 30), z: n(msg.z, 0), n: j.crashes, at: j.lastCrash });
      jetSeats(room);
      return;
    }
    case 'ctf': {
      if (!room) return;
      const c = room.ctf || (room.ctf = { on: false, teams: {}, carrier: { red: null, blue: null }, score: { red: 0, blue: 0 } });
      const act = msg.act, mine = c.teams[peer.id];
      if (act === 'start') { if (!isBoss(room, peer)) return; c.on = true; c.teams = ctfTeams(room); c.carrier = { red: null, blue: null }; c.score = { red: 0, blue: 0 }; return ctfNews(room, { act, by: peer.id }); }
      if (act === 'stop') { if (!isBoss(room, peer)) return; c.on = false; c.carrier = { red: null, blue: null }; return ctfNews(room, { act, by: peer.id }); }
      if (act === 'join') { if (msg.team !== 'red' && msg.team !== 'blue') return; ['red', 'blue'].forEach((f) => { if (c.carrier[f] === peer.id) c.carrier[f] = null; }); c.teams[peer.id] = msg.team; return ctfNews(room, { act, by: peer.id }); }
      if (!c.on || !mine) return;
      const other = mine === 'red' ? 'blue' : 'red';
      if (act === 'grab') { if (c.carrier[other]) return; c.carrier[other] = peer.id; return ctfNews(room, { act, by: peer.id, flag: other }); }
      if (act === 'cap') {
        if (c.carrier[other] !== peer.id || c.carrier[mine]) return;
        c.carrier[other] = null; c.score[mine]++;
        const won = c.score[mine] >= 3 ? mine : null; if (won) c.on = false;
        return ctfNews(room, { act, by: peer.id, team: mine, won });
      }
      if (act === 'drop') { ['red', 'blue'].forEach((f) => { if (c.carrier[f] === peer.id) c.carrier[f] = null; }); return ctfNews(room, { act, by: peer.id }); }
      if (act === 'tag') {
        const victim = msg.id; if (typeof victim !== 'string' && typeof victim !== 'number') return;
        if (c.teams[victim] === mine) return;
        let hit = false; ['red', 'blue'].forEach((f) => { if (c.carrier[f] === victim) { c.carrier[f] = null; hit = true; } });
        if (hit) ctfNews(room, { act, by: peer.id, id: victim });
        return;
      }
      return;
    }
    case 'hollowPw': {
      // the first person to set the Hidden Hollow's password in a room sets it for everyone (only its hash is kept)
      if (!room || room.hollowPw || typeof msg.h !== 'string' || !/^[0-9a-z]{1,16}$/.test(msg.h)) return;
      room.hollowPw = msg.h;
      broadcast(room, { t: 'hollowPw', h: msg.h, by: peer.id, name: peer.name });
      return;
    }
    case 'potty': {
      // anyone can use the porta-potty behind the cottage; every third flush bursts a pipe for two minutes
      if (!room) return;
      const now = Date.now();
      if (now - (peer.pottyT || 0) < 2000) return;
      peer.pottyT = now;
      const pt = room.potty || (room.potty = { uses: 0, until: 0 });
      pt.uses++;
      const burst = pt.uses % 3 === 0;
      if (burst) { pt.until = now + 120000; pt.clean = 0; }
      broadcast(room, { t: 'potty', uses: pt.uses, until: pt.until, clean: pt.clean || 0, burst, by: peer.id });
      return;
    }
    case 'pottyClean': {
      // Bazza mops up the sewage: it drains away in 20 seconds
      if (!room || !room.potty) return;
      const pt = room.potty, now = Date.now();
      if (pt.until <= now || pt.clean) return;
      pt.clean = now; pt.until = Math.min(pt.until, now + 20000);
      broadcast(room, { t: 'potty', uses: pt.uses, until: pt.until, clean: pt.clean, burst: false, by: peer.id });
      return;
    }
    case 'ostrich': {
      // the host's game sends Bazza off to lay eggs somewhere; everyone else just watches
      if (!room || peer.id !== room.hostId || msg.act !== 'run') return;
      const n = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(-1000, Math.min(2000, v)) : 0);
      broadcast(room, { t: 'ostrich', act: 'run', x: n(msg.x), y: n(msg.y), z: n(msg.z), at: typeof msg.at === 'number' ? msg.at : Date.now(), who: Number.isInteger(msg.who) ? msg.who : null, name: String(msg.name || '').slice(0, 24) }, peer.id);
      return;
    }
    case 'ostrichAsk': {
      // one of his bosses asks: the host's game picks someone to egg
      if (!room || !peer.skin || (peer.skin.pet !== 'biscuit' && peer.skin.pet !== 'mochi')) return;
      const host = room.peers.get(room.hostId);
      if (host) send(host.ws, { t: 'ostrichAsk', by: peer.id });
      return;
    }
    case 'jet': {
      if (!room || room.jet.pilot !== peer.id) return;
      const n = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : 0);
      room.jet.last = { x: n(msg.x), y: n(msg.y), z: n(msg.z), h: n(msg.h), p: n(msg.p), r: n(msg.r), s: n(msg.s) };
      broadcast(room, Object.assign({ t: 'jet', id: peer.id }, room.jet.last), peer.id);
      return;
    }
    // the bomber's place, for the others in the room (position, heading, and whether it's stealthed)
    case 'bomb': {
      if (!room) return;
      const n = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : 0);
      broadcast(room, { t: 'bomb', id: peer.id, x: n(msg.x), y: n(msg.y), z: n(msg.z), h: n(msg.h), st: msg.st ? 1 : 0 }, peer.id);
      return;
    }
    case 'pos': {
      if (!room) return;
      const n = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : 0);
      const k = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : 0);
      peer.pos = { wd: typeof msg.wd === 'string' && /^(h|k|g|d|m|a|s\d{1,3})$/.test(msg.wd) ? msg.wd : undefined, sf: msg.sf ? 1 : 0, dl: msg.dl === 2 ? 2 : msg.dl ? 1 : 0, x: n(msg.x), y: n(msg.y), z: n(msg.z), yaw: n(msg.yaw), pitch: n(msg.pitch), rd: msg.rd ? 1 : 0, sl: msg.sl ? 1 : 0, lf: msg.lf ? 1 : 0, fr: msg.fr ? 1 : 0, gd: msg.gd ? 1 : 0, fb: msg.fb ? 1 : 0,
        cl: msg.cl ? 1 : 0, pc: msg.pc ? 1 : 0, js: msg.js ? 1 : 0, sk: msg.sk ? 1 : 0, bk: k(msg.bk, 0, 6), zp: k(msg.zp, 0, 9999), pp: msg.pp ? 1 : 0, bl: msg.bl ? 1 : 0, iv: msg.iv ? 1 : 0, po: msg.po ? 1 : 0, dd: msg.dd ? 1 : 0, hu: k(msg.hu, 0, 1e9), sd: k(msg.sd, 0, 2), dw: msg.dw ? 1 : 0, fi: msg.fi ? 1 : 0, dm: msg.dm ? 1 : 0, cr: msg.cr ? 1 : 0, cy: n(msg.cy), hi: k(msg.hi, 0, 20), ar: k(msg.ar, 0, 6), ap: typeof msg.ap === 'string' && /^[0-6]{4}$/.test(msg.ap) ? msg.ap : undefined, en: msg.en ? 1 : 0, sw: k(msg.sw, 0, 1e9), dg: msg.dg ? 1 : 0, sx: k(msg.sx, 0, W), sz: k(msg.sz, 0, D), ty: msg.ty ? 1 : 0, rc: k(msg.rc, 0, 6), rs: k(msg.rs, 0, 1e9), sg: msg.sg ? 1 : 0, gp: msg.gp ? 1 : 0, gx: n(msg.gx), gy: n(msg.gy), gz: n(msg.gz), kd: k(msg.kd, 0, 2), em: k(msg.em, 0, 5), es: k(msg.es, 0, 1e9), pk: k(msg.pk, 0, 1e9), pi: k(msg.pi, 0, 3), fx: n(msg.fx), fy: n(msg.fy), fz: n(msg.fz) };
      broadcast(room, Object.assign({ t: 'pos', id: peer.id }, peer.pos), peer.id);
      return;
    }
  }
}


function newPeer(ws) {
  return { id: nextId++, ws, name: 'Player', skin: {}, admin: false, room: null, pos: null, tokens: EDIT_BURST, tokT: Date.now(), seen: clock(), local: !!(ws && ws.local), cid: null };
}
function receive(peer, data) {
  let msg;
  try { msg = typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return; }
  peer.seen = clock();
  try { handle(peer, msg); } catch (e) { console.error(e); }
}
return { handle, receive, leave, newPeer, rooms, onField, sweep, stop, GRACE_MS, STALE_MS };
}
return { createHub };
});
