// Newer blocks in a room: a host's placed blocks must reach the guest, whatever their id. The hub used to drop any id
// above 182 (slabs, corner stairs, sky blocks, the ghost block, the beacon, inner corners), so these vanished in rooms.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/rooms-blocks.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18201, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    return page;
  };
  const cell = (p, x, y, z) => p.evaluate(([x, y, z]) => window.__isle.get(x, y, z), [x, y, z]);
  const set = (p, x, y, z, b) => p.evaluate(([x, y, z, b]) => window.__isle.setBlock(x, y, z, b), [x, y, z, b]);

  const host = await open('Hana');
  await host.evaluate(() => window.__isle && window.__isle.more(true)); await host.click('#nHost');
  await host.waitForFunction(() => window.__isle.net.code);
  const code = await host.textContent('#nRoomCode');
  const guest = await open('Gus');
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.fill('#nCode', code.toLowerCase());
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });

  // one block from each of the newer id ranges, on the field, placed by the host
  const kinds = [
    ['runway', 183], ['sponge', 184], ['top slab', 185], ['corner stair', 187], ['cloud', 195], ['starlamp', 197],
    ['ghost block', 198], ['beacon', 199], ['inner corner', 200], ['stone inner corner', 207],
  ];
  for (let i = 0; i < kinds.length; i++) {
    const x = 84 + i, y = 13, z = 96;
    await set(host, x, y, z, kinds[i][1]);
  }
  await wait(1500);
  for (let i = 0; i < kinds.length; i++) {
    const x = 84 + i, y = 13, z = 96;
    const got = await cell(guest, x, y, z);
    check('the guest sees a ' + kinds[i][0] + ' the host placed', got === kinds[i][1], got);
  }

  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
