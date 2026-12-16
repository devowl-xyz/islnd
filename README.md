# ISLND

<img src="public/logo.png" alt="The ISLND logo: a halftone figure in a flat cap" width="140">

A third-person voxel sandbox in one HTML file, with a small Node server for multiplayer rooms.

## Run it

```sh
npm install
npm start        # then open http://localhost:8080
```

Without the server (for example on GitHub Pages) the game still runs, and rooms work peer to peer.

## Controls

Five keys do everything besides moving and building:

| Key | Does |
|---|---|
| W A S D | Move (the mouse turns the camera) |
| Space / Shift | Jump, or swim up / hurry, or dive |
| Left click | Break a block, or attack |
| Right click (or Ctrl + click) | Place a block, or use what you're looking at |
| 1–9, 0 | Hotbar (slot 0 holds your items: swords, bows, and so on) |
| **E** | Use things: get on or off, open doors, talk, sit, board, reel in a bite |
| **C** | Grappling hook (for owners of Hoot, Snowy and Shelly) |
| **Q** | The action menu: everything else (see below) |
| **I** | Inventory (and eating food) |
| **M** | Island map |
| Enter | Chat (type `/` for commands) |
| Esc | Pause menu: settings, pets, fish book, badges, account, and what's new in 2.0 |

On a phone, the buttons are just Space, LMB, RMB and Shift for moving and building, plus our five keys: **E, C, Q, I and M** (Q opens the action menu, which now also has Chat). Classic keys bring the old buttons back. The action menu (Q, or the Q button on a phone) holds the rest, each under its old letter, so Q then T is your pet's power and Q then O is photo mode: fish (on a dock; Q twice), pet powers (T, G) and tricks (Y), emotes (X), all the blocks (B), first or third person (V), the spyglass (Z), photo mode (O), pigeon seed (N), the Sky Palace (P), fly (F), the trident (U), the quest log (L), call the car (K), back to the start (R) and the debug screen (F3). A vehicle's own keys (the helicopter's H, J and K, the bomber's N, V and H, torpedoes and autopilot) still work while you're in it.

**Classic keys.** Settings has "Classic keys", which brings back every old one-letter key (B blocks, V view, T and G pet powers, Q fish, L quest log, and the rest); Tab then opens the action menu. `/keys classic` and `/keys simple` switch too, and `?keys=classic` in the address turns them on for one visit.

## Commands

Type `/help` in chat for the full list. The useful ones:

- `/pet <name>` adopts a pet. `/pet none` sends yours home.
- `/tp <name>`, `/tp <x> <y> <z>`, `/home` (back to your bed or the meadow), `/fly`.
- `/spawn jet`, `/spawn heli`, `/jet <dock>` bring the planes to you.
- `/gamemode creative` or `/gamemode survival` (or `/gm c` and `/gm s`).
- `/debug` (or F3) opens the debug screen. See [Debug screen](#debug-screen).
- `/chart` opens the sea chart, and `/compass` shows or hides your compass. See [The Uncharted Seas](#the-uncharted-seas).
- `/kraken` calls up the Kraken. See [The Kraken raid](#the-kraken-raid).
- `/sparktest` builds and visits the spark showroom. See [Spark 2.0](#spark-20).
- `/farm`, `/seed`, `/cook`, `/stall`, `/jobs`, `/house` and `/visit` explain island life. See [Island life](#island-life).
- `/keys classic` brings back the old one-letter keys; `/keys simple` goes back to E, C, Q, I and M. `/actions` opens the action menu.
- `/whatsnew` shows what's new in ISLND 2.0.
- `/story` opens the quest log for The Shattered Lantern (or Q then L), and `/answer <word>` answers the ghost's riddles. See [The Shattered Lantern](#the-shattered-lantern).
- `/museum` says where the Island Museum is and how full its halls are. See [The Island Museum](#the-island-museum).
- `/inventory` (or I) opens your inventory, and `/enchant` opens the enchanting table you're at. In creative, `/enchant sharpness 3` enchants what's in your hand. See [Inventory and enchanting](#inventory-and-enchanting).
- `/deep` says where the way down to the Underdeep is and lists the caverns you've found (`/deep go`, `/deep up`, `/deep <cavern>`). See [The Underdeep](#the-underdeep).
- `/update` checks GitHub for a newer version of the game now. The game also checks by itself every 3 minutes, and a toast tells you when an update is out (reload the page to get it).
- In a room, the host and admins can also use `/time`, `/weather`, `/announce`, `/freeze`, `/give` and `/kill`.

## What's in the game

- **The island:** meadow, mountains, lakes, caves, the sea, and islands to explore.
- **Planes and transport:** Bird Air's jumbo on a timed tour, the Express, the helicopter, jet skis, a cable car, and autopilot for take-off and landing. You ride one thing at a time: getting on something gets you off whatever you were on, and a teleport, a knock-out or a trip to another world gets you off everything.
- **Pets:** 21 of them, each with a home. Some have powers: the owls lift you into the sky, Goldie swims in a bubble, Cinder flies you.
- **Survival:** switch to it with `/gamemode survival` for mining, Minecraft-style crafting, hunger, drowning, weapons and potions.
- **Redstone:** wire, levers, buttons, pistons, observers, TNT, rails and minecarts.
- **The haunted house:** a house of walk-through ghost blocks rises on the island at night, with a beacon inside, and fades at dawn.
- **Secret bases:** the owls' lab, B&M HQ, the Hidden Hollow, and the Sunken Realm with Atlantis beneath it.
- **Dimensions:** the Glimmer and the sky, through portals made of spark or cloud blocks. Each one keeps what you build there, saved apart from the island and from each other. The sky is the same sky everywhere: when you host a room, your sky and Glimmer builds come with you, and what anyone builds up there in your room saves to your own sky.
- **Bedwars:** a team game in the sky arena. Start it with `/bedwars`.
- **PvP arena:** a floating fighting ground in the sky, a main platform with four satellites joined by plank bridges. `/pvp` takes you there, and sword hits land on other players; `/pvp leave` takes you out.
- **The Sky Bomber:** a bomber with cannons, a machine gun and bombs. Owl and turtle owners can climb aboard.
- **The army base:** a hidden hangar far out to sea under camouflage netting, behind sandbags and watchtowers, for owl owners, Slinky’s owner and Shelly’s owner. The bomber is parked there until you deploy it from the console (E); Tab opens its control panel (flight, mission and systems sections, with a status line saying what it is doing). The base stands on a rock of its own far out in the open south-east sea, at (420, 420).
- **Games:** tag, hide and seek, build battle, races, and capture the flag.

## The Uncharted Seas

Swim, ski or sail past the edge of the map and you come out into the Uncharted Seas: a 5 by 5 grid of open
sea, with the island in the middle. Each square (a *sector*) is the size of the island's map, and you sail into
the next one when you reach its edge. Past the outer ring the sea is too rough to go on.

- **Islands:** 39 to 42 of them, made from a seed. There are five kinds: jungle, ice, mushroom, desert and sky
  archipelago (floating rocks over a little island, with a spiral stair up). Every kind is in the first ring round
  home. Each kind has four blocks of its own (20 new blocks in all), a creature you can say hello to (E), a ruin
  with a loot chest, and a wisp nest.
- **Islands load as you come near and unload as you sail away,** so far islands cost nothing.
- **Discovering an island** (sailing close to it) puts it on your sea chart and counts toward the *Discovered
  islands* badges on the pause page.
- **Your skiff:** press E in the water to whistle it up, E to get in, WASD (or the stick on mobile) to sail and E
  to step off.
- **Compass:** you get one on your first trip. It sits at the top of the screen and points to the nearest island you
  haven't found yet. `/compass` hides or shows it.
- **Sea chart:** M at sea, `/chart`, or the *Sea chart* link on the island map.
- **Builds at sea are kept**, per sector, apart from the island and the other worlds.
- **In a room** everyone sails the host's seas (the same seed) and sees the same builds out there. You only see the
  players in the same world and sector as you.

## The Kraken raid

`/kraken` calls up a co-op boss in the deep water just east of Atlantis, off the north coast (in a room, the host
or an admin calls it; `/tp kraken` takes you there). It can also rise by itself in a storm, unless that's turned
off in Settings. It has three phases: tentacles that grab boats and players (hit the tentacle to free them), then
ink clouds and whirlpools, then its head surfaces with a glowing gem that takes double damage. Bows, spears, knives,
swords, the trident, torpedoes, TNT, grenades and pet powers all hurt it, and its health grows with the number of
players. Beat it for a Kraken trophy, ink blocks, the Kraken hat and the Krakenslayer badge.

## Spark 2.0

New spark parts sit alongside wire, levers, lamps, NOT gates, delays and pistons:

- **Spark gate**: AND, OR, XOR, counter, comparator or randomiser. It reads its left and right sides (and its back) and powers the block in front.
- **Delays** can wait 1 to 8 ticks.
- **Spark chip**: four sides and your own rules, such as `N = E and W; S = not (E or W)`.
- **Spark speaker**: plays a sound or says a line.
- **TNT launcher**: lobs lit TNT.
- **Item dropper**: pops out blocks you've loaded into it.
- **Fireworks block**: sends up a rocket each time it's powered. Its setting is a shape (`burst`, `ring`, `willow`, `heart` or `star`), one or two colours (`red`, `orange`, `gold`, `green`, `blue`, `purple`, `pink`, `white`, `cyan` or `rainbow`), `low`, `mid` or `high`, and `x1` to `x5` rockets, for example `ring red gold high x3`. Wire several through delays, counters, clocks or a chip to program your own show. `/fireworkblock` explains it.

To change a part's setting, right click it (on a phone, tap the place button while looking at it), type the new setting in the box that opens and press Enter. `/sparktest` builds a showroom with every part wired up.

## Island life

- **Farming**: craft a hoe (2 planks over 2 sticks) and till grass or dirt. Pick your hand (slot 0) and right click the soil to plant. There are six crops: wheat, carrots, pumpkins, melons, coral-fruit (it needs water within two blocks) and starberries (they grow at night). Each crop has seasons it likes, and rain or a watering can (3 iron in a V) makes it grow faster. Crops grow in four stages. Break a ripe one to harvest it and get seeds back. Pigeons peck at crops unless a scarecrow stands within 8 blocks. `/seed <kind>` picks which seed you plant.
- **The stove** (8 stone around 1 coal) cooks eight dishes. Each dish fills you up and gives a boost: no hunger, night vision, speed, high jumps, breathing underwater, better fishing, healing or slow falling.
- **The night market**: after dark, press E at one of the four stalls on the meadow to set out up to three kinds of thing at your own prices. Other players buy from you, and on your own, night owls come by now and then. Anything unsold comes back to your bag at dawn. The seed cart sells seeds.
- **The dock noticeboard** at East Beach has three jobs a day, the same for everyone. Finish all three on days in a row to build a streak and a coin bonus.
- **Houses**: the bed you last slept in is your spawn point and your house. Furniture (a chair you can turn into a table, sofa, bookshelf, plant, lamp, clock or wardrobe) and a guestbook make it a home. In a room, others can `/visit` it, or press 🏠 Visit by your name in the room list, and sign your guestbook.

## The Shattered Lantern

The island's story, in eight chapters. Baron Vex has broken the Great Lantern into six shards. The ghost at the shipwreck (at night), Mapa the owl mapmaker and Skipper Kelp the otter captain help you win them back from his Vexbots. Along the way you build Tick, a clockwork robot, mend Rook, a Vexbot who changes sides, face the Kraken and storm the Baron's Vexworks on Volcano Island. Then, in chapters 7 and 8, a bottle brings the Baron's plans for a Vex-Titan ashore. You raid his workshop in the north-east sea, grind a lens for the Lantern (4 copper and 1 diamond), and its beam breaks the Titan's shield.

- **The quest log**: press L (or tap the 🏮 pill at the top left, or type `/story`). It shows the Lantern meter, what to do next and the chapters you've finished. If you've earned the lilac car, L still calls the car, so use the pill or `/story`.
- **The way**: the pill shows an arrow and the distance, and the map (M) marks the spot. `/story track` hides or shows them.
- **Cutscenes**: Space, Enter or a tap for the next line, Escape or Skip to skip. `/story replay <1-8>` plays a finished chapter again.
- **Rewards**: the Keeper's Lantern (a hand item that lights the night), the Keeper's coat (skin menu), the 🏮 Keeper title (`/story title`), Tick with every upgrade (and, after chapter 8, a lens that doubles his light), coins, and a badge for each chapter.
- **Together**: in a room, friends on the same step move on together, Vexbots a friend beats go down for everyone, and you see each other's Tick. Each player's story is their own and kept in their browser.

## The Underdeep

A deep cave layer under the island. Ride the mine lift by the north-west woods down (E), or dig to the bedrock anywhere and press E on it.

- **Ores in tiers**: coal and copper near the top, iron and gold in the middle, diamonds and glowing **moonstone** (the enchanting ore) at the bottom. **Fossil stone** gives fossils.
- **Six glowing caverns**: the Glowcap Grotto, the Crystal Hollow, the Sunless Sea, the Fossil Gallery, the Ember Deep and the Moonwell.
- **Minecarts**: six lines run from Deep Station to the caverns and back. E on the rails, W for a push.
- **Creatures**: rockmites (they bite in survival), shy gemcrabs and glowmoths. Old Pip the miner owl has tips.
- In a room the Underdeep is shared.

## Inventory and enchanting

- **The inventory** (I, or the I button on a phone) is laid out the Minecraft way: four armour slots, the 2×2 crafting grid, 27 storage slots in stacks of 64, and the hotbar row. Click a slot to pick it up, then click where it goes.
- **Armour is four pieces**: helmet, chestplate, leggings and boots, for every tier from wood to spark. A full set protects you as much as the old suits did, and old suits became all four pieces.
- **Enchanting tables** (moonstone over two diamonds and four obsidian, or the one by the Moonwell) spend moonstone: Sharpness, Efficiency, Power, Flame, Protection, Feather Falling and Respiration. Enchanted things shimmer.

## The Island Museum

- A marble museum near the meadow. E at its doors goes in. **Quill the curator** in the rotunda takes fish, fossils, shards and rare blocks, and each one fills its spot in one of four halls: **the Aquarium** (with the Fish Book on its lectern), **Fossil Hall**, **the Hall of Shards** and **Rare Blocks**. 40 exhibits, coins for each and badges for each full hall.
- A fish needs to be in your fish book, plus one raw fish for its tank. **Shards** turn up now and then when you mine moonstone ore, magma, glimcrystal, spark ore, ice, floatstone, sunstone, sand, turquoise or Kraken ink.

## The Island Arcade and Gloomwatch

- The **Island Arcade** is the purple building on the island's west side. `/arcade` or `/tp arcade` goes there (the action menu on Q and the pause menu have it too). Press E at the door to go in, and E at a cabinet to read about a game and press Play. Every game is there: Bedwars, the PvP arena, Capture the Flag, Build Battle, Hide and Seek, Tag, the Campsite Race, the Speedboat Race and the Pet Race. The old commands still work.
- **Gloomwatch** is the big cabinet at the back. It's a hidden-traitor mystery for 3 to 10 players at Lampwick Manor. Keepers do chores to fill the Lantern meter; the secret Gloom snuffs Keepers. Press E on a snuffed lantern or the bell to call a meeting, then talk in chat and vote. `/gloom start` and `/gloom stop` are for the host, and `/gloom stats` shows your record. In the action menu, the Gloom gets "Lights out". Alone, you can practise with bots.

## VR mode

- **Enter VR** (under the Play button) or `/vr` starts it in a headset. It's made for the **Meta Quest 3 and 3S** (Quest Browser) and uses WebXR, so other headsets can use it too: Quest 2 and Pro, Pico, SteamVR headsets in Chrome or Edge, and Apple Vision Pro in Safari. The page has to be open by itself over https (or on localhost).
- Look with your head. **First trigger** (index) breaks and **second trigger** (grip) places, on either hand. **Left stick** walks (click it to sprint), **right stick** turns; push it forward to jump (twice to fly), click it for the next block. **B** is E (use), **A** is C (the grappling hook), **X** does whatever is next to you (a door, a cabinet, a chore), and **Y** opens the menu (actions, blocks, the arcade and its games, settings). `/vr help` lists everything, including hands and Vision Pro.
- `/vr quality auto|perf|balanced|sharp` sets the picture. Auto uses Balanced on a Quest 3 or 3S.

**Arm-swing jump:** hold the walk stick and swing both controllers up together, firmly, to jump.

## Dolphins

- **Dolphin Cove** is out in the eastern sea (`/tp cove`). Swim up to one of the pod and press E (the board button on a phone) to ride it. W swims fast, A and D steer, Space leaps, Shift dives and E lets go.
- After your first ride, the action menu's **Call a dolphin** (or `/dolphin`) brings one to you anywhere in open sea, at home or in the Uncharted Seas.
- **The Dolphin Dash:** on a dolphin, `/dolphin race` (or the action menu) races you round ten rings off the cove. Leap through the gold ones. Your best time is kept, and in a room everyone hears your time. `/dolphin times` shows the board.

## Settings

In the pause menu (Esc, then Everything else):

- **Volume** and **mouse speed**.
- **Render distance**: how far you can see, from 96 to 260 blocks. Lower is faster.
- **Particles**: high, medium or low. Low draws about a quarter of the sparks, splashes, rain and snow, which helps
  slower phones.
- **Colour-blind map markers**, **blocky shapes**, whether the Kraken can rise in storms, boss music, the game mode
  and the debug screen.

## Multiplayer

- **Host a room** from the start card. You get a 5-character code and an invite link (`?room=CODE`). Others join with the code.
- **Every room is its own session.** A code is never given to a second room, and each room also has a session id, shown on the debug screen.
- The host and admins can build anywhere. Other players can build only on the meadow. The host makes admins from the pause menu.
- **Rooms outlast their players.** When the host leaves, the player who has been in the room longest becomes the host and the room carries on. When everyone has left, the room waits 15 minutes for someone to come back to the same code, with its builds intact.
- **Dropped connections:** you stay in the room's world and keep playing while the game reconnects to the same code, for up to 15 minutes. A bar at the top says so and has a **Leave room** button. If the page reloads, it goes straight back to the room. Coming back replaces your old, dead connection, so nobody sees a frozen copy of you, and you see everyone else where they really are. You get your admin role back, and the room's maker gets the host role back.
- Each player pings the room every 4 seconds. A player not heard from for 45 seconds is taken out of the room, and their avatar goes with them.
- **With the server** (`npm start`), rooms run on `server.js` for up to 16 players. Rooms live in memory. If the server restarts, the first player back opens the room again with the same code and the world they have.
- **Without a server**, rooms run peer to peer through PeerJS, in the host's browser. If the host's browser goes, the player first in line (the one who has been in the room longest) opens it again with the same code and the island as it was, and everyone else rejoins them.

## Debug screen

Press **F3**, type `/debug`, or tick **Debug screen** in Settings (handy on a tablet). It shows:

- **Speed:** frames per second, average and slowest frame, the 1% low, how long the game's own work takes each frame, a count of slow frames (over 50 ms), and a graph of recent frame times.
- **You:** position, block and chunk, which way you're facing, speed, what you're standing on, the block you're looking at (and which face), and whether the sky is open above you.
- **The world:** which world you're in, layout, game mode, how you're moving, the arena, time and weather, chunks (meshed and waiting), the water, lava, fire and TNT queues, edits, and how many things are in the scene.
- **The machine:** WebGL version and graphics card, draw calls and triangles, geometries, textures and shaders in memory, screen size, JavaScript memory (where the browser reports it), cores and device memory.
- **The network:** room code and session id, your role, the link's state, ping, messages in and out per second, every player and when each last moved, and the reconnecting state.
- **Checks:** things that should never happen, such as two rides at once, a position that isn't a number, your head inside a block, a link that's down without reconnecting, a player gone silent, edits the room never confirmed, a graphics card reset, or the game running slowly.
- **Errors:** every error, failed load, rejected promise and console error or warning since the page started, with where it came from.
- **Crashes:** every 5 seconds the game notes how it's doing. If a session ends without the page closing properly (a crash), the next one shows a warning with those last notes.

**Copy report** puts all of it on the clipboard, with stack traces, ready to paste into a bug report.

## Accounts

Open the pause menu, go to **Account**, and pick a username and password. Your save is kept on the account every minute, so you can log in from another browser and carry on. Usernames are 3 to 16 letters, numbers or `_`. Passwords are 6 to 72 characters.

- **With the server**, accounts are stored in `data/accounts.json`, or wherever `ACCOUNTS_FILE` points.
- **With Supabase** (used by the server and the published page): create a project at supabase.com, run `supabase/setup.sql` in its SQL editor, and turn off **Confirm email** under Authentication → Providers → Email. Then set your project URL and publishable key in the `SUPABASE` settings near the top of the accounts code in `public/index.html`, or set `window.ISLND_SUPABASE` before the game loads.

## Deploy

- **GitHub Pages (free, no server):** `.github/workflows/pages.yml` publishes `public/` on every push to `main`. In the repo, set **Settings → Pages → Source** to **GitHub Actions**. Rooms there run peer to peer.
- **A game server:** any host that supports WebSockets. The repo includes a `Dockerfile`, and the server reads `PORT`. Keep it to one instance, since rooms are in memory. For Fly.io, run `fly launch` and then `fly deploy`. The health check is `GET /healthz`.

## Tests

```sh
npm test
```

`npm test` runs the tests in `h/` in turn and stops at the first failure. The 2.0 tests are `h/perf`, `h/seas`, `h/kraken`, `h/spark`, `h/life`, `h/story`, `h/polish`, `h/update`, `h/underdeep`, `h/inventory`, `h/museum`, `h/ocean`, `h/keys`, `h/fireworks`, `h/dolphins`, `h/arcade`, `h/gloomwatch`, `h/gloomwatch-room`, `h/vr`, `h/nautilus` and `h/traps`. To run one, use `node h/<name>.e2e.js`, for example `node h/jet.e2e.js`. The browser tests use headless Chromium through Playwright. Each game tab uses about 3 GB of memory, so on a small machine run them one at a time. Some older tests already failed before 2.0; CHANGELOG.md lists them under Phase 7.
