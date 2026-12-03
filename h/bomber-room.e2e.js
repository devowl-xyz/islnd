// Bombers in a room: a host's bomber appears to a guest, and disappears for the guest while the host is stealthed.
// Run: NODE_PATH=/opt/node-tools/node_modules node h/bomber-room.e2e.js
const { chromium } = require('playwright');
const { server } = require('../server.js');

const PORT = 18215, URL = 'http://localhost:' + PORT + '/?layout=classic';
let fails = 0;
function check(name, ok, extra) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  got ' + JSON.stringify(extra))); if (!ok) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (name) => {
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 640 } })).newPage();
    page.on('pageerror', (e) => { console.log(name + ' pageerror', e.message); fails++; });
    await page.goto(URL);
    await page.waitForFunction(() => window.__isle && window.__isle.isReady(), null, { timeout: 120000 });
    await page.evaluate(() => window.__isle && window.__isle.more(true)); await page.fill('#nName', name);
    return page;
  };
  const host = await open('Hana');
  await host.evaluate(() => window.__isle && window.__isle.more(true)); await host.click('#nHost');
  await host.waitForFunction(() => window.__isle.net.code);
  const code = await host.textContent('#nRoomCode');
  const guest = await open('Gus');
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.fill('#nCode', code.toLowerCase());
  await guest.evaluate(() => window.__isle && window.__isle.more(true)); await guest.click('#nJoin');
  await guest.waitForFunction(() => window.__isle.net.code);
  await guest.waitForFunction(() => window.__isle.isReady(), null, { timeout: 120000 });

  await host.evaluate(() => { window.__isle.setSkin({ pet: 'hoot' }); window.__isle.skyb.deployNow(); window.__isle.skyb.arrive(); });
  await guest.waitForFunction(() => window.__isle.skyb.remoteCount() >= 1, null, { timeout: 90000, polling: 300 }).catch(() => {});
  check('the guest sees the host’s bomber', (await guest.evaluate(() => window.__isle.skyb.remoteCount())) >= 1);
  check('the guest’s map shows it', (await guest.evaluate(() => window.__isle.skyb.mapHas())) === true);
  await host.evaluate(() => window.__isle.skyb.stealth());
  await guest.waitForFunction(() => window.__isle.skyb.remoteVisible() === false, null, { timeout: 90000, polling: 300 }).catch(() => {});
  check('stealthed, it is hidden from the guest', (await guest.evaluate(() => window.__isle.skyb.remoteVisible())) === false);
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
