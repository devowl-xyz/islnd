# Changelog

## ISLND 2.0 — The Deep & Beyond (branch `islnd-2.0`)

Built phase by phase on the `islnd-2.0` branch. Old saves, rooms, commands and controls all keep working;
anything that was cut or done differently from the plan is listed under **Decisions** in each phase.

### Phase 1 — Foundation and performance

**What's new**

- **Greedy meshing for the ground.** Flat stretches of the same block in the same light (a field of grass in the
  sun, a cliff face, the sea floor) are now drawn as one big quad instead of one per block. Only faces whose
  four corners are lit exactly alike are joined, so the picture is unchanged (checked pixel by pixel against the
  old mesher at four spots: the only differences are things that move). The island's solid ground went from
  728,872 triangles to 576,776 (−21%).
  - To repeat a tile across a joined quad, the texture atlas is also kept as a *stack of tiles* (a WebGL2
    texture array, one layer per tile, with the same mipmaps and filtering). The ground's shader reads that.
  - On WebGL1 devices (very old phones) the game falls back to the old mesher automatically. `?greedy=0` in the
    address forces the old mesher for comparison.
- **Far detail is no longer drawn.** A few times a second, everything that isn't the ground (houses, props,
  mobs, boats, planes, particles, signs) is measured against the camera. A piece that is wholly lost in the fog,
  or so small at its distance that it would cover less than about a pixel, is left out of that frame's drawing.
  This only affects drawing: the game's own show and hide are untouched, so nothing else had to change. It works
  for mobs, vehicles and particles alike, which is what "distance culling/LOD" asked for.
- **Debug screen (F3)** now has a *Far detail* line: how many pieces were skipped as too small or in the fog,
  and how long the check took.
- **Benchmark:** `node h/bench/fps.js [label] [query]` loads the game, stands at three fixed spots, and reports
  the frame rate, the steady render time, draw calls and triangles.

**Before and after** (headless Chromium drawing in software at 960×600, same machine, same three spots).
`render` is the median time to draw one frame and wait for it to finish, the steadiest measure here. The
software renderer's frame rate swings a lot from run to run, so `fps` is shown but `render` is the number
to compare. A real graphics card is many times faster, but it gains in the same places: far fewer draw calls
and fewer triangles.

| Spot | Draw calls before → after | Triangles before → after | Render before → after |
|---|---|---|---|
| Meadow (looking along the ground) | 440 → 406 | 109,869 → 94,152 | 80.5 ms → 56.8 ms (−29%) |
| Coast (looking over town and sea) | 728 → 755* | 195,670 → 178,332 | 92.1 ms → 78.5 ms (−15%) |
| High above the island | 3,257 → 666 | 375,806 → 282,832 | 191.2 ms → 116.0 ms (−39%) |

\* Draw calls at the coast vary between runs with which mobs, gulls and boats happen to be in view (they are
always drawn when near); across runs it was 465–755 after, against 728–886 before.

The software frame rate in the same runs was 1.0–2.3 fps before and 2.8–5.3 fps after. Before any of the
changes, the first baseline run measured 3.7 / 3.2 / 1.6 fps; the run-to-run spread is that wide.

**Decisions**

- **ES module split — not done.** The game is one 23,000-line closure that shares several hundred mutable
  variables (the world, the player, the room, every system's state). Splitting it into `import`ed modules
  without changing behaviour would mean threading that shared state through every module boundary. A mistake
  there breaks something quietly, and the test suite can't catch everything. It would also break three things
  that rely on the single file: the GitHub Pages deploy (it publishes `public/` as is, with no build step), the
  standalone single-file build that the artifact preview uses, and the test harness (`h/run.js` reads the
  page's inline script). The code stays one file, and 2.0's new systems are written as self-contained sections
  with their own state object and a clear header, so a later split is easier.
- **World generation in a Web Worker — not done.** `generate()` and the many builders it calls write straight
  into the shared world array and use dozens of helpers from the same closure. Moving it into a worker means
  copying all of that into the worker, which has the same risks as the module split. The island is ready in
  about 2–2.5 s even in the software renderer, so this was the least useful part of the phase. The new
  *Uncharted Seas* islands (Phase 2) are generated in small slices across frames instead, so they never stall
  the game.
- The debug screen (F3) already existed from 1.x; it gained the *Far detail* line.

### Phase 2 — Uncharted Seas

**What's new**

- **The Uncharted Seas** past the edge of the map: a 5×5 grid of sea *sectors* round the island, each the size of
  the island's map. Push past the island's edge on foot, swimming, on a jet ski or in your skiff and you sail out;
  push past a sector's edge and you sail into the next. The outer ring's far edges are "too rough to cross".
- **39–42 islands**, made from a seed (each sector gets one or two). Five kinds, and all five are always in the
  first ring round home:
  - **Jungle:** jungle log, jungle leaves, bamboo, mossy cobble. Parrots.
  - **Ice:** packed ice, froststone, snow brick, ice lamp. Penguins.
  - **Mushroom:** mycelium, mushroom stem, mushroom cap, glowcap. Sporelings.
  - **Desert:** red sand, cactus, sandstone brick, turquoise. Camels.
  - **Sky archipelago:** sky grass, float stone, cloudwood, sunstone. Skyrays. Floating rocks over a small island,
    with a spiral stair up to them.
  - Each island has a **ruin with a loot chest** (its kind's blocks, coins and one extra), a **wisp nest** (wisps
    hang about it; E gathers ectoplasm now and then) and its **creature** (E says hello). Islands have names
    (Toadstool Isle, Frostfang Isle…), and a name used twice gets a II.
- **Loading by distance:** an island's chest, nest, label and creatures are built when you come within about 110
  blocks of it and taken down past about 150.
- **Discovering** an island (coming close) announces it, puts it on the chart and counts toward a new
  **Discovered islands** badge set on the pause page: Uncharted, one per kind, Five seas, Cartographer (ten
  islands) and Ruin raider.
- **Your skiff:** a small sailing boat that only you use. E in the water whistles it up, E gets in and out, and it
  sails with WASD or the mobile stick. Other players see you in it.
- **Compass:** a new item (🧭) given on your first trip out. A strip at the top of the screen points to the nearest
  island you haven't found, or toward the sector that still has one. `/compass` shows or hides it.
- **Sea chart:** M at sea, `/chart`, or the *Sea chart* link on the island map. It shows home, the sectors, and
  each island you've found with its kind's icon and name.
- **Builds at sea are saved** per sector (`voxel-isle-sea`), apart from the island, the Glimmer and the sky.
- **Multiplayer:** a room sails the host's seas: the host's seed and their builds out there come with them, and
  what anyone builds out at sea is shared and saved to the host's seas. Each player's position says which world
  and sector they're in, and you only see (and are hit by) players in the same one.
- 20 new blocks (ids 208–227) in the block picker, and `/help`, the guide and the README cover all of it.

**Decisions**

- **Sectors, not one endless world.** The island's world is a fixed 352×80×352 box, and the rest of the game
  (lighting, saving, rooms, the map) assumes that. Rather than make the world bigger, each sea sector is its own
  world of the same size, swapped in when you cross its edge, the way the Glimmer and the sky already work. The
  island is held in memory while you're out and comes back exactly as it was. A sector's ground is built in one go when
  you cross; the islands' props and creatures load by distance.
- **New messages for the seas.** Builds at sea travel as `seaedit` and `seasnap`, not as the Glimmer's messages,
  so a player on an older version in the same room never gets sea blocks written into their Glimmer.
- **Your own skiff instead of the island's jet skis**, so every player has a boat out there and nobody's is left
  behind in another sector.
- **The compass is given, not crafted,** on your first trip out, so everyone who reaches the seas has one.
- **The seed in a room** is the host's own seed, sent through the server (or the host's browser in peer-to-peer
  rooms). If it ever goes missing, it's made from the room's session id, so everyone in the room still agrees.
- **The map key (M)** opens the sea chart while you're at sea. On the island it still opens the island map, with
  a link across to the chart.

**Tests:** `h/seas.e2e.js` (46 checks: the plan, the biomes' blocks, loading, discovery and badges, the chest, the
skiff, the compass, the chart, sailing between sectors and home, builds kept after a reload, a two-player room, an
old save). The existing tests that touch worlds and rooms (`sessions`, `p2p`, `sky-dimension`) still pass.
`glimmer-mapless` has one check ("on the island, M opens the map") that fails the same way on `main`, so it isn't
from 2.0; it's looked at again in Phase 7.

### Phase 3 — Kraken raid

**What's new**

- **The Kraken raid:** a co-op boss fight in the deep water just east of Atlantis, off the north coast. `/kraken`
  calls it up (in a room, the host or an admin), `/kraken stop` sends it away, and `/tp kraken` takes you there.
  It can also rise by itself: each storm has a 30% chance, once someone is within 120 blocks of its waters, at most
  once every 15 minutes.
- **Three phases**, by its health:
  1. **Tentacles** (above two thirds): six tentacles circle it. One picks a player, a red ring warns for 1.5
     seconds, then it grabs them if they're still there. You're pulled off whatever you were riding, and a jet ski
     or skiff is flung away. After a few seconds it throws you (two hearts in survival), unless someone frees you
     by hitting that tentacle. A tentacle that misses slaps the water.
  2. **Ink and whirlpools** (one third to two thirds): ink clouds land on players and black out the view, and two
     whirlpools circle it, dragging swimmers, jet skis and skiffs round and in (a heart at the centre in survival).
  3. **The head surfaces** (below a third): a glowing gem on its brow is the weak point, taking double damage, while
     the tentacles take a little less. It slams the sea every few seconds; a ring warns first, then a wave knocks
     everyone near back.
- **What hurts it:** arrows (4, fire arrows 6), thrown spears (2.5× the spear), throwing knives (3), swords and
  spears up close (2× their damage), the King's trident (a jab 7, its wave 15), submarine torpedoes (12), TNT (25),
  grenades (15) and pet powers used nearby (10, once every 5 seconds). The head shrugs off hits until phase 3.
- **Health grows with the room:** 300 for one player, and 75% more for each extra player in the island world.
  When someone joins or leaves mid-fight, its health is rescaled and keeps the same fraction.
- **A health bar** at the top with the phase and the numbers. **Boss music** (drums, bass and a minor riff, made in
  the browser) plays within 150 blocks and gets faster in the last phase. **Screen shake** on grabs, slams and its
  defeat.
- **Rewards** for everyone who fought (who hit it, or was in its waters): a **Kraken trophy** block, 16 **ink
  blocks**, 100 coins, the **Kraken hat** (the first time; it's in the skin menu, and other players see it) and the
  **Krakenslayer** badge. Once you've won, the trophy and ink are in the block picker too.
- **Settings:** *The Kraken can rise in storms* and *Boss music*, both on by default.
- **Multiplayer:** the host runs the fight and sends its state four times a second. Everyone else sends their hits to
  the host, and a guest's hit shows straight away. If the host leaves mid-fight, the new host carries on from the
  last state. It travels as a room `game` message, so older servers relay it unchanged and older clients ignore it.
- **For the story:** `krStart({story, x, z})` calls it up anywhere with win and end callbacks, ready for Chapter 5.

**Decisions**

- **East of Atlantis, not right over it.** The sea surface over the lost city is walled off by its "cold current",
  which keeps out everyone who hasn't found the way in. Moving that wall would change how Atlantis works, so the
  Kraken rises in the open deep water just east of it (around x 150, z 18) instead.
- **The old storm kraken by the shipwreck stays as it was.** It's a different, harmless one (it only bucks jet skis
  and frightens off), and the trident and torpedoes still scare it away.
- **A room's host or an admin calls it up**, like `/weather` and `/time`, because it affects everyone in the room.
- **TNT is counted once.** Every player whose game sees the blast reports it, so the host counts each TNT block
  once.
- **No time limit**, but if nobody is within its waters for 90 seconds it sinks away, with no reward.
- Two new blocks (ids 228–229). The room server's block limit goes up to match; an older server would drop them
  from room builds, as it does for any block it doesn't know.

**Tests:** `h/kraken.e2e.js` (45 checks: every kind of hit, the grab and freeing, the three phases, the music and
its setting, winning and its rewards, storms with the setting on and off, settings and rewards after a reload, and a
two-player room: a guest can't call it up, health for two, a guest's hit counts, the phase is shared, both are
rewarded, the hat shows, and the fight carries on when the host leaves). `h/seas.e2e.js` and the hub tests still pass.


### Phase 4 — Spark 2.0

**What's new**

- **The spark gate** (one block, six kinds). Place it like a delay, facing away from you. It reads its **left and
  right** sides (and its back, for some kinds) and powers the block in front:
  - **AND**: both sides on. **OR**: either side or the back. **XOR**: just one side.
  - **Counter** (`count 4`, 1 to 15): counts presses (rising edges) on its back and gives a short pulse on every Nth.
    Power either side to reset it.
  - **Comparator**: on when the back is at least as strong as the stronger side (a long wire is weaker than a
    lever right next to it).
  - **Randomiser**: picks on or off at random each time its back turns on.
  - A NOT gate was already in the game. It and the delay work as before.
  - The top shows its kind by colour: blue AND, green OR, purple XOR, orange counter, white comparator, pink
    randomiser.
- **Delays of 1 to 8 ticks.** Right click a delay to set it. One with no setting (every delay in an old save) still
  waits 3, as before.
- **The spark chip** has four sides and your own rules, such as `N = E and W; S = not (E or W)`. It takes `and`,
  `or`, `xor`, `not`, brackets, and `& | ^ !`. A side named on the left is an output, and the others are inputs. A
  rule that doesn't make sense is refused with the reason.
- **The spark speaker** plays a sound when it's powered (ding, chime, horn, drum, boing, alarm, fanfare), or reads
  out any other text (with the browser's speech), and shows a bubble over itself.
- **The TNT launcher** lobs lit TNT the way it faces when powered, once every 1.5 seconds. The TNT flies in an arc
  and goes off where it lands, like any TNT.
- **The item dropper** holds up to 64 of one block. Right click it holding a block to load 8 more (in survival they
  come out of your inventory). Each time it's powered, it pops one out in front, and walking over it picks it up.
- **Settings use the sign box.** Right click any of these parts (or tap with the place button on a phone) and the
  chat box opens with its current setting and a hint. Type the new one and press Enter. Looking at a part shows
  what it's set to.
- **`/sparktest`** builds a showroom high over the south-west sea and takes you there. It has every part wired up
  with levers, buttons, lamps, a display, a spark door and a target wall, and a sign by each. `/sparktest rebuild`
  puts it back as new. In a room, the host or an admin builds it (it's built a few blocks at a time so the room
  server doesn't throttle it).
- **Works with what was there:** wire, lamps, NOT gates, delays, pistons (and sticky pistons, so flying machines
  still fly), note blocks, TNT, doors and spark doors, displays, conveyors, elevator pads, powered rails and daylight
  sensors. A gate or chip pointing at any of them drives it like a powered wire.
- **Multiplayer:** a part's setting goes through the room the same way as the words on a sign. It's shared with
  everyone, sent to people who join later, and only someone who may build there can change it. A dropper's pickup
  disappears for everyone when one person takes it.

**Decisions**

- **Settings live with the block, not in more block ids.** A gate's kind, a delay's ticks, a chip's rules, a
  speaker's sound and a dropper's stock are stored like a sign's words: saved with the island and sent through the
  room's sign messages. That needed only 14 new block ids (230–243, for the four facings of the gate, launcher and
  dropper, plus the speaker and the chip). The room server's block limit goes up to match, and it now keeps these
  settings like sign text and clears them when the block is broken. An older server would drop the new blocks from
  room builds, as it does for any block it doesn't know.
- **NOT is the existing NOT gate**, and **pistons, sticky pistons and note blocks** were already in the game, so
  they're unchanged rather than duplicated.
- **Right click on a delay now opens its setting.** Before, right click on a delay placed a block against it. To
  build next to one, aim at the block beside it.
- **Gates read their sides**, like a real logic gate, so two wires can come in from the left and right with the
  output straight ahead. OR also takes the back, so an OR gate can sit in a line of wire.
- **The counter's pulse is 2 ticks**, long enough to light a lamp or open a door for a moment.

**Tests:** `h/spark.e2e.js` (38 checks):
- the truth tables of AND, OR and XOR
- the counter, the comparator and the randomiser
- delays of 1, 3 (an old delay) and 8 ticks, and 9 refused
- the chip's rules and a bad rule
- a gate driving wire and a display
- a speaker on each press
- the launcher's TNT blowing a hole in a target
- a dropper's stock and pickup
- settings after a reload, and breaking a part clearing its setting
- `/sparktest` and `/help`
- a two-player room: settings sent to a guest who joins, a host's change reaching the guest, and a guest refused
  where they can't build

`h/commands`, `h/tools`, `h/post`, `h/sky-dimension` and the hub tests still pass.

### Phase 5 — Island life

**What's new**

- **Farming.**
  - **The hoe** (2 planks over 2 sticks) tills grass or dirt into soil. In survival, tilling grass sometimes turns
    up a wheat or carrot seed.
  - **Planting:** pick your hand (slot 0) and right click soil to plant the seed chosen with `/seed`, or click a
    seed in the inventory (I). In survival it uses a seed.
  - **Six crops:**
    - Wheat is quick and loves summer.
    - Carrots do best in spring.
    - Pumpkins are slow and love autumn.
    - Melons are slow and love summer.
    - Coral-fruit needs water within two blocks.
    - Starberries grow at night, even in winter.
  - **Growth:** every crop grows in four stages, faster in the seasons it likes, faster in rain, and faster for five
    minutes after watering. Breaking a ripe crop gives its harvest plus one or two seeds. Breaking an unripe one
    gives its seed back.
  - **The watering can** (3 iron in a V) waters a 3×3 patch. It holds 10 waterings, and you refill it by using it
    next to water.
  - **Pigeons** land on unguarded crops and peck them back.
  - **The scarecrow** (wheat and sticks) keeps pigeons off everything within 8 blocks.
  - **Time away:** crops keep growing while you're away, using the plain rate for the time you missed.
- **The stove** (8 stone around 1 coal). Press E or right click it to cook eight dishes. Each one fills you up and
  gives a boost:

  | Dish | Boost |
  |---|---|
  | Pumpkin soup | no hunger |
  | Carrot cake | night vision |
  | Melon sorbet | speed |
  | Starberry tart | high jumps |
  | Coral-fruit salad | breathing underwater |
  | Fisherman's stew | fish bite sooner |
  | Harvest pie | healing |
  | Starberry smoothie | slow falling |

  Dishes can be eaten even when you're full.
- **The night market.**
  - **Stalls:** after dark, four stalls stand on the meadow. Press E at a free one to set out up to three kinds of
    thing, 16 of each, at prices you choose.
  - **Selling:** other players in a room buy from you, and on your own, night owls come by now and then.
  - **Unsold goods:** anything left comes back to your bag at dawn, when you leave or join a room, or the next time
    the page loads.
  - **The seed cart** sells every kind of seed.
- **The dock noticeboard** at East Beach.
  - **Jobs:** three jobs a day, picked from twelve by the date, so everyone gets the same ones. They are things like
    harvesting, planting, watering, cooking, fishing, selling, delivering produce, signing a guestbook or putting up
    a scarecrow.
  - **Rewards:** each job pays coins. Doing all three on days in a row builds a streak, with a bonus of up to 50
    coins.
- **Houses.**
  - **Your bed is your house.** The bed you last slept in was already your spawn point. Now the game says so, and in
    a room it's shared as your house.
  - **Visiting:** `/visit <name>` (or 🏠 Visit by a name in the room list) takes you beside someone's bed.
  - **Furniture** (planks; makes 2) goes down as a chair facing you. Right click it to make it a table, sofa,
    bookshelf, plant, lamp, clock or wardrobe.
  - **The guestbook** (wool on planks) is yours when you place it. Anyone can right click it to read it and sign it.
- **Help:** `/farm`, `/seed`, `/cook`, `/stall`, `/jobs`, `/house` and `/visit` each explain their part. They are
  in `/help` and in the guide.
- **Creative:** `/farm` in creative gives you a hoe, a can and 8 of every seed.
- **Achievements:**
  - Green thumb: a ripe harvest.
  - Island chef: cook all eight dishes.
  - Open for business: a sale.
  - Odd-job owl: all three jobs in a day.
  - On a roll: a 3-day streak.
  - Dear diary: sign someone else's guestbook.
- **Mobile:**
  - Tilling, planting, watering, furniture and the guestbook use the place button.
  - The stove, stalls, seed cart and board use the use button, the same as E on a keyboard.

**Decisions**

- **One crop block, not one per crop and stage.** A crop's kind, growth, last update and watering are stored with
  the block, like a sign's words. That took 6 new block ids (soil 244, crop 245, scarecrow 246, stove 247,
  guestbook 248, furniture 249), and ids 250 to 255 are still free. The room server's block limit goes up to match,
  and it keeps these as it does spark settings.
- **One computer grows the crops.** On your own that's you. In a room it's the host. A crop's metadata is rewritten
  only when it changes stage or every two minutes, not every tick. When a guest waters crops, the request goes to
  the host. Pigeon pecks are worked out on the host.
- **Room messages for block settings are batched.** The room server takes up to 30 settings per message, at about 8
  messages a second, and checks build permission for each cell, as it does for a sign.
- **Settings are for the island only.** Farming, furniture, guestbooks and spark settings don't save in the Glimmer
  or at sea. They say so if you try.
- **Planting uses the hand slot.** With a block picked, right clicking soil places the block as usual, so building
  on soil still works.
- **Furniture is solid,** so you can stand on a table. Pick it with the block picker. It's one block with eight
  looks, not eight blocks.
- **"Your house" is your bed.** The game has no house plots, and the bed already set your spawn. Building round it
  is up to you.
- **Stall goods are held back from your bag while they're on sale.** That way they can't be sold twice, and they come
  back whatever happens. Your bag is now also saved straight away when a stall takes from it and when the page
  closes. Before, it saved 300 ms after a change.
- **Anyone can sign a guestbook,** even where they can't build. In a room, a visitor's note goes to the host, who
  writes it in. A guestbook keeps the newest 240 characters.
- **Anyone can water.** It only helps a crop, so guests may water where they can't build. Only watering is accepted
  from guests, and not more often than every 0.3 s.
- **Night owls buy less often in a room** (every 50 to 80 s instead of 25 to 55 s), so players buying from each
  other matters more.

**Fixed while testing**

- **Your name reset to "Player" after a reload in a room.** An island-life helper shadowed the game's own
  `myName()`, which is what saves your name. It's now `lifeName()`, and it only reads the name.
- **The noticeboard never appeared.** Its builder now runs on the frame tick until the board is built.

**Tests:** `h/life.e2e.js` (72 checks):
- tilling and planting all six crops
- growth stages and rates: water, coral-fruit away from water, every crop ripening
- harvesting
- pigeons and a scarecrow's range
- cooking all eight dishes, and their buffs
- the jobs: the same three for the same day, pay, a streak building and breaking
- furniture kinds
- guestbook signing and its 240-character limit
- the bed as your house
- a stall: by day and by night, a night owl buying, and the goods coming back after a reload
- everything kept after a reload
- a two-player room:
  - crops, furniture and guestbooks sent to a guest who joins
  - a host's new crop and its growth reaching the guest
  - a guest's watering reaching the host
  - the host's house, the Visit button and `/visit`
  - a guest signing the host's guestbook
  - buying from the host's stall
  - the stall packing up at dawn
- `/help` entries

`h/spark`, `h/commands`, `h/tools`, `h/seas`, `h/sessions` and the hub tests still pass.

### Phase 6 — The Shattered Lantern

**What's new**

- **The island's story, in six chapters.** Long ago the Great Lantern kept the island's nights safe. Baron Vex broke
  it into six shards to power his Vexworks. You win them back one chapter at a time, and the Lantern grows brighter
  with each one.
  1. **The light goes out.** The intro plays when you first reach the Lantern. The ghost at the shipwreck answers
     a riddle (at night only), Mapa the owl mapmaker points the way, and two Vexbots guard the first shard.
  2. **Over the sea.** Skipper Kelp, an otter captain on the East Beach dock, sails you to an uncharted island
     in the eastern sea. Three Vexbots guard the shard there. Kelp's boat waits off the shore to take you home.
  3. **A friend made of gears.** The ghost's second riddle. Pull six gears from three Vexbot wrecks and build
     **Tick**, a clockwork robot, at the old workbench by the Lantern. Tick follows you, and only his light shows
     the third shard in the dark woods.
  4. **Rook.** A broken Vexbot has crashed in the north of the island. Mend him with 4 iron and 4 coal and he leaves the Baron's
     side. He gives Tick springs (you jump higher while Tick is with you), and then you raid the Vexworks outpost
     in the eastern hills, beating four Vexbots to open the cage.
  5. **Out of the deep.** The ghost's third riddle, and then the Baron sends the Kraken. It's the Phase 3 raid,
     started by the Lantern, and beating it gives the fifth shard and a shield for Tick (it blocks one hit every
     20 seconds in survival).
  6. **The Vexworks.** Kelp sails you to Volcano Island. Beat six Vexbot guards, then Baron Vex in his mech. His
     shield is up for 8 seconds and down for 5, when Rook knocks it out, and he fires slow bolts you can dodge.
     He escapes in a pod and drops the last shard. The finale shows who the ghost really is.
- **The quest log:** press L, tap the 🏮 pill at the top left, or type `/story`. It shows the Lantern meter (x of 6),
  what to do next, how far away it is, every chapter with its badge, and buttons to show or hide the way, call
  Tick, and replay a chapter.
- **Finding the way:**
  - The 🏮 pill at the top left shows the meter, the next step, an arrow and the distance.
  - The island map (M) marks the Lantern and where you're going.
  - Both can be hidden with `/story track`.
- **Cutscenes** move the camera along a path between the characters, with letterbox bars and captions.
  - Space, Enter, E or a tap moves to the next line. Escape or the Skip button skips the scene.
  - `/story replay <n>` plays a finished chapter's cutscenes again.
- **Rewards:**
  - **The Keeper's Lantern**: a hand item (slot 0) that lights the way at night.
  - **The Keeper's coat**: deep blue, with gold buttons and long tails. It's in the skin menu under Coat, locked
    until you finish the story.
  - **The 🏮 Keeper title**: shown before your name in rooms. `/story title` turns it on and off.
  - **Tick with every upgrade**: light, springs and shield.
  - **250 coins.**
  - **Badges**: an achievement for each chapter, and one for the Keeper.
- **Commands:** `/story` (log, `replay <n>`, `track`, `tick`, `title`, `restart yes`) and `/answer <word>` for the
  ghost's riddles. Both are in `/help`, and the guide has a Shattered Lantern entry.
- **In a room:**
  - **Party steps:** a friend within 64 blocks who is on the same step moves on with you when you finish it, for
    example by talking to Mapa or taking a shard.
  - **Shared fights:** Vexbots a friend knocks down go down for you too, and so does Baron Vex.
  - **Friends see each other's Tick**, and the Keeper coat and title go to everyone through the room server.
- **Mobile:**
  - The use button (the same as E) talks to people, takes shards and builds Tick.
  - Tapping the 🏮 pill opens the log. Tapping a cutscene moves it on, and it has a Skip button.
  - Riddles are answered in the chat box.

**Decisions**

- **Biscuit, Mochi, B&M HQ and Slinky are not in the story,** as asked. Their code is untouched. No story place
  is within reach of the cottage, the treehouse (Slinky's home), the lighthouse (B&M HQ's hatch is in its floor),
  the Mini Isle (B&M HQ is under its runway) or the owls' lab. The test checks that no story text names them.
- **The Great Lantern is a new structure, not the lighthouse,** because of the B&M HQ hatch in the lighthouse
  floor. The shipwreck is out in open sea next to the Mini Isle, so the Lantern stands on the nearest real shore,
  facing the wreck.
- **The ghost is the existing Captain Barnacle.** He says his story lines only on story steps. Everything he said
  and did before, including the chest key, is unchanged. The finale reveals he was Orrin, the Lamplighter, not a
  captain.
- **Tick is built at a workbench by the Lantern, not in the lab.** The lab is for owl owners only and its hatch is a
  secret, so the story stays out of it.
- **L opens the log unless you've earned the lilac car.** L already called the car for players who had it, so
  they keep that, and they can still use the 🏮 pill or `/story`.
- **Every story prop is a model, not blocks,** so the story never changes anyone's world, saves or builds. Story
  places are worked out from the island's shape when the game loads. They're only ever put on natural ground (grass,
  sand, dirt) with open air above, never on runways, roads or buildings.
- **Each player has their own story,** kept in this browser (`voxel-isle-story`). In a room, progress is shared
  only by moving on together. Vexbots and Baron Vex are worked out on each player's own computer, and knock-downs
  are passed on.
- **The Kraken in chapter 5 is the real raid.** In a room everyone near can join in, and everyone who
  fought it gets the shard, guests included.
- **The coat and title are new skin options** (`coat`, `title`), so the room server passes them on and cleans them
  like any other skin setting. Old skins get "none" for both.
- **Riddles have more than one right answer** (for the first: "lantern", "lamp", "light" and so on), and after two
  wrong guesses the ghost gives a hint.
- **`/story restart yes`** starts the story again but keeps your rewards.

**Fixed while testing**

- **The headless smoke test (`h/run.js`) had been stopping at load since Phase 2,** because the stub page has no
  `document.head`. The Phase 2 to 6 style blocks now check for it, and the story HUD checks its own elements.
- **The 2.0 line in `/help` now lists `/story` and `/answer`.**

**Tests:** `h/story.e2e.js` (88 checks):
- a fresh save, the HUD pill, the quest log by L, by tapping the pill and by `/story`, and `/help`
- story places kept clear of the cottage, treehouse, lighthouse, Mini Isle and lab
- the intro cutscene: playing, moving on and skipping
- all six chapters played through:
  - the ghost only at night, his riddles with wrong and right answers, and `/answer`
  - Mapa and Kelp
  - the sea trip there and back
  - every set of Vexbot guards, and shards they guard can't be taken
  - gears and the workbench, and Tick's light finding the hidden shard
  - Rook's iron and coal
  - the Kraken
  - Volcano Island, and Baron Vex's shield and defeat
- the rewards, badges and Tick's shield
- everything kept after a reload, and `/story replay`
- an old save and an old skin loading
- in a two-player room:
  - the coat and title passing through the room server
  - friends on the same step moving on together, and a far-away friend not
  - a Vexbot knock-down passing on
  - seeing each other's Tick
- no story text naming Biscuit, Mochi, B&M HQ or Slinky

### Phase 7 — Polish and release

**What's new**

- **"What's new in 2.0".**
  - **The card:** shown once, on the start screen, after the island is ready, with the six big things in 2.0.
    "Let's go" (or Escape) closes it for good. "All the changes" opens the full list.
  - **Opening it again:** the ✨ What's new in 2.0 button under Everything else on the start screen, or `/whatsnew`.
- **The in-game changelog.** Everything else (which is the pause menu once you're playing) has a What's new in
  2.0 section, with what each phase added.
- **Settings:**
  - **Particles:** high, medium or low. Medium draws about half of the sparks (fireworks, hits, puffs), water
    splashes, rain and snow. Low draws about a quarter.
  - **Render distance:** the old "View distance" slider is now called that, because that's what it sets (96 to
    260 blocks).
  - Both are saved with your other settings.
- **Badges:**
  - **Spark 2.0** gets three: Showroom (visit `/sparktest`), Tinkerer (change a spark part) and Wired up (power a
    speaker, launcher or dropper).
  - **The Deep & Beyond** is for earning a badge in each part of 2.0: the seas, the deep, Spark 2.0, island life
    and the Lantern. Players who already have those get it when the game loads.
- **`npm test`** now runs the 2.0 tests too. Each 2.0 test has its own port, so tests can run side by side.

**Decisions**

- **The What's new card isn't shown to automated test browsers** (`navigator.webdriver`) unless the address has
  `?whatsnew=1`. Otherwise it would sit in front of the buttons that the 80 older tests click. Real players always
  see it once.
- **It's shown to new players too,** not only to people updating from 1.x. It's a quick tour of the newest
  things, and it's one click to close.
- **Achievements were already in the game** (Badges, in Everything else), and every phase added its own. Phase 7
  fills the one gap, Spark 2.0, and adds one badge that ties 2.0 together.

**Fixed while testing**

- **Story places in the default (spread) layout.** The tests use the classic layout. In the default one, the
  treehouse is in the north-east, and Rook's beach landed just outside its edge. The story now keeps 16 blocks
  from the cottage and the treehouse in either layout. Rook lies on open ground in the north of the island, the
  same spot in both layouts, and the story test checks the default layout too.
- **Two 1.x test hooks had been replaced.** The Kraken raid (Phase 3) and Spark 2.0 (Phase 4) each set up a new
  `window.__isle.kraken` / `window.__isle.spark` for their tests, and that dropped the 1.x hooks of the same name
  (the shipwreck kraken's `kraken.u()` and Spark Dust's `spark.live()`, `grad()`, `demo()`, `life()` and `mid()`).
  The old `h/extras` test used them. The 2.0 hooks are now added to the old ones, and none of the names clash.
  Players never saw this: it only affected the tests.
- **A Kraken grab could miss.** On your own, every tentacle is after you, and the game only looked at the first
  one. If another tentacle was mid-slap, the one holding you never actually lifted you. It now checks the tentacle
  that's holding you first. (The Kraken test caught this now and then.)
- **The story's one-time chat note is shorter** ("🏮 New story: The Shattered Lantern. L (or 🏮, top left) opens
  the quest log."). The old one was the only automatic chat line over 100 characters, and the 1.x chat test checks
  that the server keeps chat lines short.
- **Two tests shared a port with an older test** (`h/seas` with `h/perf`, `h/story` with `h/inner-corners`), so
  they couldn't run side by side. They have their own ports now.

**Tests:** `h/polish.e2e.js` (26 checks):
- the What's new card:
  - showing once, the features it lists, and that it's a labelled dialog
  - closing, being remembered after a reload, and opening again from the button, Escape and `/whatsnew`
  - "All the changes" opening the changelog, which covers every phase
  - test browsers not getting it unless asked
- the render distance and particle settings: levels, being kept after a reload, and old settings loading as high
- the Spark 2.0 badges and The Deep & Beyond
- the card on a phone: it fits, and tapping closes it

**The full test pass** (every test in `h/`, one at a time, on the finished branch):

- **`h/run.js`** (desktop and touch) and **`h/session-hub.test.js`** run clean.
- **59 of the 82 browser tests pass**, including all seven 2.0 tests (`perf`, `seas`, `kraken`, `spark`, `life`,
  `story`, `polish`).
- **Three 2.0 bugs turned up, and they're fixed** (above): the 1.x test hooks, the Kraken grab and the long story
  chat note.
- **Pass when run on their own:** `food`, `mining-animation`, `owl`, `planes` and `social`. They had failed only
  while other tests ran beside them (or, for `mining-animation`, when the browser ran out of memory).
- **Fail the same way on the pre-2.0 code** (`main`, d920ada), so 2.0 didn't cause them. Each one was run on both
  and the failures compared:

  | Test | What fails, on both |
  |---|---|
  | `accounts` | the server-mode check (needs the accounts server) |
  | `airport` | the tower and take-off checks, and the members' lounge door |
  | `autopilot` | the same 7 landing and take-off checks |
  | `cottage`, `horse`, `sleep`, `treehouse` | the fixed-building checks: the cottage door, the server guarding the frames, the paddock, and the beds in pet homes |
  | `den`, `spread` | the levelled plots and the road in the spread layout, and the jet tour height |
  | `fish` | casting at the north dock: blocks cover the water in front of it |
  | `fox-den` | the recruited owl opening the den hatch |
  | `mobile` | the 12 helicopter-button checks on iPhone and iPad |
  | `powers` | Goldie's swim speed: the test swims into a sand bank |
  | `water` | floating up with your head above water |

- **Flaky on both versions** (different checks fail from run to run): `extras`, `bedwars` (bots fighting), `rides`
  (the cable car and jet ski timing) and `build`. In `build`, four checks are out of date (the hook message now
  names Shelly, and a hook fired straight up takes you to the sky). The vehicle-hook checks there depend on how
  quickly you drop out of the sky world. The hook and vehicle code is the same as before.
- **Old saves:** a 1.x save made on the pre-2.0 code (coins, built blocks and a pet) loads in 2.0 with no errors.
- **Two-tab multiplayer:** the 2.0 tests open a host and a guest in two pages for the seas, the Kraken, Spark,
  island life, the story and the What's new card. `rooms`, `sessions` and `social` pass as well.
- **Running tests side by side:** each game tab uses about 3 GB of memory. On a small machine, run the browser tests
  one at a time, or Chromium crashes ("Target crashed").

### The Shattered Lantern, chapters 7 and 8

**What's new**

- **Two more chapters** after the Lantern is lit. Baron Vex got away at the end of chapter 6, and he isn't finished.
  7. **Message in a bottle 🍾.** After the finale, a bottle washes up on the beach below the Lantern. It holds a page
     of the Baron's plans for a **Vex-Titan**, to be powered by the Lantern's own light. Mapa reads the sea chart on
     the back. Skipper Kelp sails you to the Baron's workshop on an island in the **north-east sea**. Four Vexbots
     guard it, and the **Vex-Core** is caged inside. Bring the core home to Rook at the Lantern. He reads it: the
     Titan is built, and the Baron will try to drain the Lantern instead.
  8. **The Vex-Titan 🌊.** Orrin (the ghost, at night) asks a fourth riddle. Then he tells you to grind a **lens** at his
     old workbench, from 4 copper and 1 diamond. The Titan rises out of the sea by the Lantern. It's a bigger boss
     than the Baron's mech, with more health and a purple shield. Every few seconds the **Lantern's beam swings onto
     it and breaks the shield**; strike then. Its stolen light goes back into the Lantern. In the final cutscene the
     beam finds the Baron's lost pod at sea, and Kelp gives him a lift home.
- **Rewards:** 100 coins for chapter 7, and 300 coins for chapter 8. You also get Tick's spare lens (his light now
  reaches twice as far) and three badges: *Message received*, *Titan toppler* and *Lightbringer*.
- **Old saves:** a save that finished chapter 6 before these chapters existed loads straight into chapter 7. It keeps
  everything it had: the Keeper's Lantern, coat and title, and Tick at full upgrade. It's told once in chat that there
  are two new chapters.
- The quest log lists eight chapters, `/story replay 1` to `8` works, and the help and "What's new" texts say eight
  chapters.
- **Together:** in a room, friends on the same step move on together, as before. That includes taking the Vex-Core.
  Workshop Vexbots a friend beats go down for you too, and a friend's win over the Titan counts for you if you're
  fighting it too.
- **Phones:** every new step uses E (the same on-screen button) and the same pill, arrow and map marker. The new
  places are marked on the map (M) like the old ones.

**Decisions**

- **"The story is over" now means chapter 8 is done.** A new `lanternLit()` covers what used to happen once chapter 6 was
  done: Rook waiting by the Lantern, and the Lantern's beam at night. Kelp's Volcano Island trips are now chapter 6
  only, as before; they used to stop only when the story ended.
- **The Lantern meter stays at six shards.** Chapters 7 and 8 don't add shards. The meter stays full (6/6), and the
  pill shows the chapter's next step as usual.
- **No new title or coat.** A new title would need the room server's skin list (`hub.js`) changed. A guest on an older
  server would then lose it, so the rewards are coins, badges and Tick's lens instead.
- **The lens costs 4 copper and 1 diamond.** Both come from mining (copper ore, and crystal for diamonds), like Rook's
  iron and coal. The workbench says what's missing and where to find it.
- **Where things go:** the north-east sea (sector 8) is next to the eastern sea from chapter 2. The workshop is on its
  first island, and Kelp's boat waits off that island's west shore. The bottle is on the beach between the Lantern
  and the wreck. The Titan fights a little inland of the Lantern, so you can reach it on foot. All the new places
  keep clear of the cottage, treehouse, lighthouse, Mini Isle and lab.
- **Biscuit, Mochi, B&M HQ and Slinky** are still not part of the story. The story test checks the new text too.

**Tests:** `h/story.e2e.js` now has 119 checks (it had 88). They cover:

- playing chapters 7 and 8 straight on from the finale
- the eight-chapter quest log
- Kelp's trip to the north-east sea and back
- the workshop's guards and its lock
- the lens's cost
- the Vex-Titan, with its shield and the Lantern's beam
- the end, with its badges and rewards
- `/story replay 8`
- a save that finished the six-chapter story, which loads into chapter 7, keeps its rewards and is told about the new chapters once

The new places are checked to keep clear of the cottage, treehouse, lighthouse, Mini Isle and lab. Run on their own,
one at a time, `story` (119/119) and `polish` pass, and `h/run.js` shows no console errors.

**Fixed while testing:** on some islands the nearest beach to the Lantern was right beside it, so E by the bottle
talked to the Lantern. The bottle now sits at least 5 blocks out (in the shallows, if there's no beach). E checks for
the bottle before the Lantern.
- **Boss bars on phones:** the Baron's and the Titan's health bar sat on top of the quest pill on a phone, and a toast
  covered the bar's name. That was already true in chapter 6. Now the bar sits under the pill, and toasts move below
  the bar while a story boss is up. The same goes for the Kraken's bar when the pill is showing.

### The quest pill matches the coin counter

- The Shattered Lantern's pill (top left) used to be a see-through navy pill with rounded ends, gold and blue text, and
  a 12px left edge. Now it's a box like the coin counter above it: solid black, square corners, white text in the
  same font and size, and the distance in grey like the coords. It shares the counter's 16px left edge, is the same
  28px tall, and sits 15px below the coins, the same gap as between the coords and the coins. The same goes on phones.
- Things placed under the pill moved down to match: the effect icons, and on phones the boss and Kraken bars (and the
  toasts below them).

### Updates: the game checks GitHub every 3 minutes

- **Every 3 minutes** the game asks GitHub for the newest commit on `islnd-2.0` in the game's repository (devowl-xyz/islnd)
  that changed `public/`, the game itself. The first answer is the version you're playing. If a later one is newer, a
  **toast** says "An update to ISLND is out! Reload the page to get it." It stays up for 9 seconds, not the usual 2.6,
  with a little chime. A **chat line** also gives the update's commit title.
- Each update is told about once. If it turns up before you start playing, you're told as soon as you start.
- **`/update`** checks now and says what it found. It's in `/help`, the help panel and the README.

**Decisions**

- **It watches `islnd-2.0`**, the branch 2.0 is built on, so every change made there sets it off. It first watched
  `main`, but that would have stayed quiet until 2.0 was merged. The branch is one setting, `UPD_BRANCH`. Set it back
  to `main` once 2.0 is merged.
- **Only changes to `public/` count**, so a change to the tests, the README or this file doesn't tell everyone to
  reload.
- **What counts as "your version":** the game doesn't know which commit it was built from, because the Docker image
  copies only `server.js` and `public/`, with no git history. So the commit GitHub reports when you start the game is
  taken as yours. An update pushed while you play is caught. One that was already on GitHub before you loaded the page,
  but not yet deployed, isn't.
- **GitHub's limits:** it only checks while the tab is showing, and the browser asks again with the ETag GitHub gave
  it. GitHub doesn't count an unchanged (304) answer against its hourly limit. If GitHub says slow down (403 or 429),
  it waits 15 minutes. If GitHub can't be reached (offline, or a page that blocks it), it says nothing.
- **Tests don't call GitHub.** Browser tests run with `navigator.webdriver`, so the automatic check stays off there.
  `h/update.e2e.js` (15 checks) drives it with fake commits through `window.__isle.upd`, and makes one real request
  to GitHub to confirm the browser can reach it.
- **Fixed while testing:** `h/run.js` runs the game script in plain Node, where there's no `navigator` or `fetch`, and
  the check stopped the script there. Now it switches itself off when they're missing.

### Phase 8 — The Underdeep

**What's new**

- **A deep cave layer under the island**, a world of its own like the Glimmer and the sky. Two ways down:
  - a **mine lift** (a timber headframe with a wheel and a cage) by the north-west woods. E rides it down.
  - **dig to the bedrock** anywhere on the island, stand on it and press E to break through.
- **Ores in tiers by depth.** Coal and copper near the top, iron and gold in the middle, diamonds and **moonstone**
  right at the bottom. Moonstone is the new enchanting ore (it takes lapis's place) and it glows faintly in the dark.
  **Fossil stone** turns up in the middle layers and gives one of eight fossils when mined (ammonite, trilobite,
  fern, raptor tooth, amber, great claw, fossil egg and, rarely, a sea-dragon skull). The rock itself is stone
  above, deepslate below, with granite and basalt in patches. Winding caves run through it all, and lava lies in
  the very lowest of them.
- **Six glowing caverns**, each with its own look:
  - the **Glowcap Grotto** (giant mushrooms, many of them glowing)
  - the **Crystal Hollow** (crystal walls, ice lamps and crystal spikes)
  - the **Sunless Sea** (a lake lit from below, and the line ends on a pier)
  - the **Fossil Gallery** (fossil stone in the walls and a great sea-dragon skeleton)
  - the **Ember Deep** (a lava lake, basalt, magma and gold)
  - the **Moonwell** (moonstone walls round a still, glowing pool)

  Each announces itself the first time you get there. Finding all six earns *Spelunker*.
- **A minecart network.** Deep Station, where the lift comes down, has six lines, one to each cavern. They're the
  game's own rails and carts: E on the rails, W for a push. Powered rails, fed by spark blocks under them, carry you
  down the slopes and back up again. Tunnels have plank floors, timber props and lamps. Signs name each line, and
  "⬅️ Deep Station" marks the way back.
- **Cave creatures:**
  - **rockmites** chase you and bite in survival (they leave you alone in creative)
  - **gemcrabs** are shy and scuttle away
  - **glowmoths** drift about the caverns and can't be hit

  Swords, spears, arrows and knives beat mites and crabs. A beaten mite drops coal, copper or iron, and a crab
  drops moonstone, a diamond or copper. Each creature has a card the first time you meet it.
- **Old Pip**, a burrowing owl in a miner's helmet, keeps the station. E for tips, and how many caverns you've found.
- **Five badges** in a new *The Underdeep* set: *Into the deep*, *Spelunker*, *Moonstruck* (mine moonstone),
  *Fossil hunter* (dig out a fossil) and *Mite-bane* (beat ten rockmites).
- **`/deep`** says where the way down is and lists the caverns you've found. `/deep go` goes down (creative),
  `/deep up` comes back up, and `/deep <cavern>` goes to a cavern you've found (creative). It's in `/help`, the
  help panel, the README and What's new.
- **Together:** in a room the Underdeep is shared like the Glimmer. Builds and digs are sent to everyone (and kept
  when the host reopens the room), and you see the players who are down there with you.

**Decisions**

- **Six block ids were left, so it uses two.** Blocks are stored one byte each (0 to 255), and 2.0 had already
  used up to 249. The Underdeep adds just **moonstone ore (250)** and **fossil stone (251)**. Everything else is
  built from blocks the game already has (deepslate, granite, basalt, glowcaps, mushroom blocks, crystal, ice
  lamps, marble, magma, rails). That leaves 252 to 255 for the fireworks block and the enchanting table. The room
  server's top block id went up to 251 to match.
- **A world of its own, not a layer under the island's ground.** The island's map is 80 blocks tall, and the island
  itself takes most of it, so there's no room underneath for caverns. The Underdeep swaps in the way the Glimmer
  and the sky do: the same 352×352 map, 48 blocks of rock, with bedrock as its floor and roof. It's built from a
  fixed seed in about a tenth of a second, so it's the same for everyone and only your changes are saved
  (`voxel-isle-deep`).
- **Its roof is at height 48.** Light from the sky reaches everything above 50, so a lower roof keeps the caves
  dark. They're lit by their glowing blocks, lamps and lava, and a little of Owl Eyes' lift is on while you're down
  there, so you can still see your way on a dim phone screen.
- **The mine lift is placed by the game, not built into the island.** It's a model on the nearest flat, dry spot
  to (58, 52) that keeps clear of the houses, the meadow and the lighthouse. It uses the same rule as the story's
  places, so it's found in both layouts. Nothing was added to the island's own blocks, so old saves are untouched.
- **The creatures are each player's own**, like the wisps: they turn up around you and aren't sent to the room. The
  builds and digs are shared.
- **Rooms:** the room server sends the Underdeep's builds as their own messages (`deepsnap`, `deepedit`), not as
  the Glimmer's, so a game still open from before this update can't mistake them for Glimmer builds.
- **Spark blocks mined down there give back the block**, not spark dust as they do in the Glimmer. Otherwise the
  ones under the powered rails would be a free spark-dust mine.
- **No wisps in the Underdeep**: it has its own creatures, and the Glimmer's wisp swarm would crowd the tunnels.
- **Dying, or `/home`, in the Underdeep** brings you back up to the island first (to your bed or the meadow). The
  island's spawn point would otherwise land you inside the rock.

**Tests:** `h/underdeep.e2e.js` (61 checks), added to `npm test`. It covers:

- going down by the lift and through the bedrock
- the ore tiers by depth
- Old Pip
- every line out and back up
- all six caverns, `/deep`, and the badges
- mining moonstone and fossils
- a rockmite biting and being beaten, arrows, and moths that can't be hit
- builds saved, `/deep up`, `/home`
- a room where host and guest see each other's builds and each other down there

### Phase 9 — Inventory, armour pieces and enchanting

**What's new**

- **A Minecraft-style inventory.** I (or `/inventory`; on a phone, + then 🎒 Inventory) opens it:
  - four armour slots and a paper doll that shows what you're wearing and how much of a hit it takes
  - the 2×2 crafting grid, as before
  - **27 storage slots**, which grow by a row if you ever have more than 27 stacks, so nothing is lost
  - the **hotbar row** under them (1 to 9 and slot 0)

  Things **stack in 64s**. Click (or tap) a slot to pick it up, then click where it should go. Two bag slots swap,
  a block goes onto a hotbar slot, an item (a sword, the bow, the rope…) goes in slot 0, and an armour piece goes
  on. Whatever you've picked up gets buttons under the slots: Wear, Take off, Hold, To hotbar, Eat or Drink.
  Materials still go into the crafting grid a square at a time. Swords, armour, arrows and the rest now show in
  the bag as items too, each with a coloured bar for its tier.
- **Armour in four pieces**, in Minecraft's patterns, for every tier from wood to spark:
  - **helmet**: `MMM / M M`
  - **chestplate**: `M M / MMM / MMM` (the old armour recipe)
  - **leggings**: `MMM / M M / M M`
  - **boots**: `M M / M M`

  Each piece is worn on its own and takes its share of a hit (helmet 20%, chestplate 35%, leggings 30%, boots 15%
  of the tier's protection). A full set takes exactly what a suit did, so stone is still 30% and spark 80%.
  Leggings and boots show on your figure as well as the helmet and chestplate, and spark pieces keep their glow.
- **Enchanting.** The **enchanting table** is a new block (252): moonstone over two diamonds and four obsidian. Or
  use the one on a marble step by the **Moonwell** in the Underdeep. E (or right click, or `/enchant`) at a table
  opens it. Pick something of yours, then an enchantment. Each level costs that many **moonstone**: I is 1, II is 2
  more, III is 3 more. Moonstone replaces lapis, and in creative enchanting is free.

  | Enchantment | Goes on | Does |
  |---|---|---|
  | Sharpness I–III | swords, spears, the trident | +½ heart per hit, per level |
  | Efficiency I–III | swords and spears (they dig) | digs 30% faster, per level |
  | Power I–III | the bow | +½ heart per arrow, per level |
  | Flame | the bow | your plain arrows fly alight too |
  | Protection I–III | any armour piece | that piece takes 3% more of each hit, per level |
  | Feather Falling I–III | boots | a quarter less fall damage, per level |
  | Respiration I–III | helmets | 5 more seconds of air under water, per level |

  Enchanted things shimmer purple, in the inventory and in your hand. In creative, `/enchant sharpness 3` enchants
  what's in your hand (or the piece you wear that it fits).
- **Three badges** in a new *Inventory & enchanting* set:
  - *A bit of the moon*: enchant something
  - *Moon magic*: take an enchantment to III
  - *Suited up*: wear all four pieces at once
- Old Pip has a new tip about enchanting.
- `/enchant` and `/inventory` are in `/help`. The help panel, What's new and the README describe the inventory and
  enchanting.
- **Together:** others in a room see your armour piece by piece and the shimmer on an enchanted weapon. A sharpened
  sword, a powered bow or a sharpened thrown spear hits other players harder.

**Decisions**

- **Your bag is still saved as a count of each thing.** The slots are a layout laid over it, saved on its own
  (`voxel-isle-invlayout`). Old saves load exactly as before. The first time, the bag is laid out in the old bag's
  order (gear first, then items, then blocks), and from then on each stack stays where you put it.
- **The hotbar's blocks aren't in the storage slots.** As in Minecraft, a thing is either on the hotbar or in the
  bag. The hotbar slots keep showing your whole count of that block (in survival), as they always have.
- **Slots 1 to 9 hold blocks and slot 0 holds an item**, as before. Food, potions and materials can't go on the
  hotbar, because the game has no way to use them from there. You still eat and drink from the inventory (or with
  `/eat`), and the buttons under the slots do it for whatever you've picked up.
- **The old armour recipe makes the chestplate.** It's the same pattern as Minecraft's chestplate. Old saves'
  suits became all four pieces, and you wear the suit you wore, so nobody's protection changed. A new piece goes
  on when you craft it if it's at least as good as the one you're wearing there.
- **Block 252 is the enchanting table.** That leaves 253 to 255 for the fireworks block. The room server's top
  block id went up to 252.
- **Sharpness travels with the hit.** The room server passes a sword's Sharpness level (0 to 3) along with a
  melee hit, so the player who's hit takes the extra damage. A thrown spear or a powered bow already sends its
  damage, and the cap for a bow's arrow went from 3 to 4.5 hearts to leave room for Power III.
- **Protection is capped**: armour never takes more than 85% of a hit, however it's enchanted.
- **Others see your pieces** through a new four-digit `ap` field (one digit per piece) next to the old `ar` one.
  A game from before this update still sends only `ar` and is drawn in a full suit of that tier. The room server
  had been capping `ar` at 5, so spark armour showed as diamond to others. That's fixed (it's now 6).
- **The 2×2 grid's button in the block picker is now "🎒 Inventory".** It opens the same place as before, with the
  inventory on top.

**Tests:** `h/inventory.e2e.js` (61 checks), added to `npm test`. It covers:

- an old save's suits becoming four pieces
- the slot layout, stacks of 64, moving stacks, the hotbar and slot 0
- crafting and wearing each piece, and the protection they give
- the enchanting table's recipe, costs, creative, every enchantment's effect, and a fall with Feather Falling
- the Moonwell's table
- everything saved across a reload
- a room where the guest sees the host's pieces and shimmer, and a Sharpness III sword hits harder
- the inventory on a phone

`h/extras.e2e.js` now crafts the helmet, leggings and boots too before it checks that stone armour takes half a
heart off a 2-heart hit.

### Phase 10 — The Island Museum

**What's new**

- **The Island Museum**, a marble building with columns and a pediment near the meadow (east of it on the classic
  layout). E at its doors takes you inside. Like the Underdeep it's a world of its own, high in the open air so the
  daylight comes in through its glass roofs. `/museum` says where it is and how full each hall is.
- **Quill the curator**, a barn owl in round spectacles and a bow tie, stands behind a desk in the rotunda. E opens
  Quill's panel: every exhibit, hall by hall, with what it is (once you've given it) or how to find it. Donate one at a
  time, or **Donate all**.
- **Four halls off the rotunda**, 40 exhibits:
  - **The Aquarium** (west): twelve tanks, one for each fish. A fish has to be in your fish book, and you hand over
    one raw fish for its tank. Once it's in, it swims about there. **The Fish Book** lives on a lectern at the end
    of the hall (E reads it): every fish, its rarity, the dock it bites at, how many you've caught and whether it's
    in its tank. That's the fish book's proper home.
  - **Fossil Hall** (north): the eight fossils from the Underdeep's fossil stone on pedestals, and the sea-dragon
    skull on a dais at the end.
  - **The Hall of Shards** (east): eight glowing shards in glass cases. Shards are new items, found now and then when
    you mine special blocks:

    | Shard | From | Chance |
    |---|---|---|
    | 🌙 Moon shard | moonstone ore | 10% |
    | 🌋 Ember shard | magma | 8% |
    | 🔮 Glimmer shard | glimcrystal | 12% |
    | ⚡ Spark shard | spark ore | 8% |
    | ❄️ Frost shard | ice, packed ice, frost | 6% |
    | 🌤️ Sky shard | floatstone, sunstone | 8% |
    | 🫧 Sea glass | sand (1.5%), turquoise (10%) | |
    | 🦑 Ink shard | Kraken ink | 15% |
  - **Rare Blocks** (south, the way in): gold, obsidian, glimstone, glimcrystal, sunstone, floatstone, cloudwood,
    turquoise, packed ice, glowcap, Kraken ink and the Kraken's gem, each on a marble plinth.
- Each exhibit pays coins: fish 5, 10, 20 or 40 by rarity, fossils 15 (the skull 50), shards 20, blocks 10 (the
  Kraken's gem 30). E at an empty spot says what goes there and how to find it; with it in your bag, E donates it
  there and then. E at a full one tells you a fact about it.
- **Badges** (The Museum): Museum-goer, Patron, Aquarist, Bone collector, Shard seeker, Rare finds and Curator.
- **Rooms**: when anyone donates, everyone in the room hears about it. Players inside the museum see each other;
  those outside don't see them.
- **Phones**: the E button does everything (doors, Quill, the Fish Book, exhibits), and Quill's panel fits the
  screen, with a ✕ to close it.

**Decisions**

- Each player's museum is their own and is kept in their browser (`voxel-isle-museum`), like the fish book. In a
  room, a shared museum would let one player fill everyone's halls, so the room shares the news instead.
- Donating uses the thing up (one fish, one fossil, one shard, one block), as in other games with museums; a fish
  also needs its fish-book entry so you can't skip the catching.
- The museum is built fresh from your collection each time you go in, so nothing in it is saved and nothing can be
  built or broken there ("This is a museum: look, don't build."). Old saves aren't touched.
- It's always day in the museum (it's lit), and there are no wisps or mobs in it.
- **Fix:** the room server never passed on which world a player was in (`wd`) or whether they were sailing a
  skiff (`sf`), although the game has sent both since Phase 2. So a player in the sky could be seen by one in the
  Glimmer, and players in different sea sectors saw each other at the wrong place. The server now passes both on,
  checked.

**Tests**

- New `h/museum.e2e.js` (59 checks): the help, the building and its doors, getting in and out (and the island being
  just as it was), Quill's panel and Esc, donating one and all, coins and badges, the halls filling (models, fish,
  the gold block), E at empty and full spots, the Fish Book, shards, no building, saving, the whole museum, a room
  (who sees whom, the news, no building) and the phone.

### The bigger ocean

**What's new**

- **Twice the sea.** The island's world grew from 352 to 496 blocks each way, so it holds twice as much. The new
  open sea runs down the east side and along the south. Everything that was there stays where it was; the map (M)
  shows the whole bigger world, and the Uncharted Seas still start past its edge.
- **The army base moved out into it**, from (308, 308) to **(420, 420)**: a rock on its own far out in the south-east
  sea, with the same hangar, netting, sandbags, watchtowers, helipad and Sky Bomber. `/tp army` takes owl and
  turtle owners there.
- The Uncharted Seas' sectors are the same size as the island's world, so each of them is bigger too.

**Decisions**

- **Old saves are converted once, as they load.** A save stores each block by its place in the world, which depends
  on the world's width. Before anything else loads, the game converts your builds, signs, Spark settings, the
  Glimmer, the sky, the Underdeep and the Uncharted Seas to the new size, and marks the save as converted
  (`voxel-isle-world`), so it's never done twice. The mark is written first: if it can't be, nothing is changed.
  A save brought down from an account is converted the same way when the game reloads with it.
- **Builds in the old hangar move with the base**, as do a bed or pet house set up in there: anything inside the old
  hangar is moved 112 blocks east and 112 south, into the same place in the new one.
- A room's cached world (kept for 15 minutes so a dropped host can carry on) is forgotten rather than converted.
  The room server uses the new size too, so old and new versions can't share a room; a deploy updates both.
- The old base's sea pocket is kept as a bay.
- **Fix:** Owl Island is built before the army base, in the open sea beside its old site, and the base's rock was
  being drawn right over it. With the base moved, Owl Island (with the stork, the ruined tower and its airstrip)
  is out in the open again.
- Loading takes a little longer (about a quarter), because there is more world to raise. The new sea is plain
  water, so drawing it costs little.

**Tests**

- New `h/ocean.e2e.js`: a new save is marked; the new sea is open water; an old save's builds, signs, Spark
  settings, Glimmer and Uncharted Seas builds and bed are converted, with the hangar's moved; it's never converted
  twice; the base, the parked bomber and Owl Island; building and going out there; and a room where the guest gets
  builds far out in the new sea.
- Updated for the new size: `army-base` (the base's new place), `build`, `fish` (the map's scale), `jet`, `rooms`,
  `spark`, `spread` and `session-hub`.

### Simpler keys

**What's new**

- Five keys do everything besides moving, building and chat: **E** use, **C** grappling hook, **Q** the action
  menu, **I** inventory, **M** map.
- **The action menu** (Q) holds everything else as big tiles, each under its old letter: Q then T is your pet's
  power, Q then O photo mode, Q then B all the blocks, and so on. A tile shows only when it can be used (the pet's
  powers when you have a pet, the trident's wave when you hold it, the helicopter's rope when you fly one). Click,
  tap or press its letter; Q or Esc closes it. The game doesn't pause behind it.
- **Phones** have a ☰ button for the menu.
- **Classic keys** (Settings, `/keys classic`, or `?keys=classic` in the address) bring back every old one-letter
  key, with Tab for the action menu. `/keys simple` goes back.
- Hints, toasts, the help and the pause page's controls say "Q › Pet power" in place of an old letter when classic
  keys are off, and the old ones when they're on.

**Decisions**

- **E, C, I and M keep their jobs;** Q (fishing) became the menu, and fishing is in it: on a dock, Q twice casts.
  E or Q reels in a bite.
- **Old keys are off, not removed.** Pressing one says where it went (the first three times), and the Classic keys
  setting brings them all back. The setting is saved with the others; it starts off, so an old save gets the new
  keys.
- **A vehicle's own keys still work while you're in it** (the helicopter's H, J and K, the Sky Bomber's N, V and H,
  the sub's torpedo F, autopilot's J): they're the controls of that thing, not shortcuts, and a menu mid-flight
  would be dangerous. Panels with keys of their own (photo mode, the French quiz, the map, the picker, the emote
  bar) keep them too.
- The ☰ button opens on a click rather than a press, so the tap's click doesn't land on a tile that's just appeared
  under your thumb.
- **Fix:** opening the museum's panel paused the game (the pause check didn't know about it); it and the action
  menu no longer do.
- **Fix:** the spyglass (Z) didn't zoom. The lab's spy camera had a function with the same name as the spyglass's,
  and replaced it. The camera's now has its own name, and both work.

**Tests**

- New `h/keys.e2e.js`: simple keys by default; an old key alone does nothing but say where it went; Q opens the
  menu, which shows the pet's powers when you have a pet and not the helicopter's rope; Q then X, Q then T (Goldie's
  Bubble Dash), clicking a tile; Esc or Q closes it and the game isn't paused; hints and help say "Q › …"; I and M
  still work; `/keys classic` brings the old keys back (X, Tab for the menu), is saved and ticks the setting;
  `/keys simple`; and on a phone, the ☰ button opens the menu, which fits the screen, and a tap on a tile works.
- The tests that press old keys (`autopilot`, `bomber-fishing`, `build`, `commands`, `cottage`, `extras`, `fish`,
  `food`, `heli`, `inventory`, `jet`, `owl`, `powers`, `rides`, `sleep`, `social`, `story`) load with
  `?keys=classic`.
- `build`: the grappling hook's "only owners" message names Shelly too (since Shelly was added), and "aimed at the
  empty sky" aims at 52°: straight up, the hook carries you into the sky.

### Phase 11: the fireworks block

**What's new**

- **The fireworks block** (block 253, in the picker with the other Spark parts) sends up a rocket each time it's
  powered: a lever going on, a button press, a pulse from a clock, a counter or a chip.
- **Its setting** (right click it, or Place on a phone) is a shape, colours, a height and how many:
  `burst`, `ring`, `willow`, `heart` or `star`; one or two of `red`, `orange`, `gold`, `yellow`, `green`, `blue`,
  `purple`, `pink`, `white` or `cyan`, or `rainbow`; `low`, `mid` or `high`; and `x1` to `x5`. A blank one is a
  gold burst. A word it doesn't know is turned down with a hint.
- **Program a show**: wire fireworks through delays, counters, clocks or a chip. Hearts and stars face whoever is
  watching.
- A whoosh going up and a bang at the top, quieter the further off you are (and later, like real thunder).
- `/sparktest` has a fireworks corner: a button sends up two, then three more after a delay.
- `/fireworkblock` explains it, and `/help` lists it.

**Decisions**

- **It's built on the island's fireworks shows** (`/fireworks`): the same sparks and rockets, with two new shapes
  (heart and star) and rainbow colours.
- **In a room everyone sees it go off.** Spark circuits already run on every computer, and a lever or button
  press reaches everyone as a block change, so each computer launches the same rockets from the same blocks
  without sending any more messages. The room server allows block 253 and keeps the fireworks block's setting like
  the other Spark parts' settings.
- **Limits:** a block fires at most three times a second, at most 80 rockets fly at once, and blocks more than 240
  blocks away don't fire for you (as with the speaker, which is 40). A setting held on doesn't keep firing: like the
  speaker, it fires when the power comes on.
- An old version of the game in the same room as this one would show the block as missing; a deploy updates both.

**Tests**

- New `h/fireworks.e2e.js`: block 253 in the picker; settings read and a bad word turned down; a lever sends up
  two (x2) hearts that burst into sparks, held on it doesn't refire, off and on fires again; a button, two at once
  then a star after a delay; the setting is saved; `/fireworkblock`, `/help` and the showroom's corner; in a room
  the guest gets the setting and sees the host's rockets; on a phone, Place opens the setting.
- `seas` and `heli` were still using the old world size in a few places (sailing off the east edge at x 350, a
  saved block's index): updated to 496.

### Phase 12: dolphins

**What's new**

- **Dolphin Cove**, out in the new eastern sea (`/tp cove`, and on the map). A pod of five dolphins circles the
  cove, leaping now and then, round a little raft with a flag and a sign.
- **Riding:** swim up to a dolphin and press E (the board button on a phone). W swims, faster than a jet ski;
  A and D steer; Space (the jump button) leaps out of the water; Shift (the down button) dives; E lets go.
- **Making friends:** after your first ride, a dolphin is your friend. Then, anywhere in open sea, at home or in
  the Uncharted Seas, the action menu's 🐬 **Call a dolphin** (or `/dolphin`) brings one leaping up to you. Not on
  land, and not until you've made friends.
- **The Dolphin Dash:** on a dolphin, the action menu's 🏁 tile (or `/dolphin race`) starts a race round ten rings
  off the cove, in order. Every third ring is gold and high up, so you have to leap through it. The hint shows
  the next ring and your time. Finishing gives 10 coins and keeps your best time.
- **Badges:** Dolphin friend, Dolphin Dash, and Flipper fast (under 30 seconds).
- **In a room** everyone sees you riding a dolphin, the room hears when you start and finish a race, and
  `/dolphin times` shows your best and the room's times.
- `/dolphin` (call, race, times, leave) explains it, and `/help` lists it.

**Decisions**

- **Each player rides their own dolphin.** There's nothing for a room to share out, so the room server keeps no
  dolphin state. The pod swims by the clock, so everyone sees it in the same place without sending messages.
- **Riding shows up for others through one new field in the position message** (`dl`). The room server passes
  it on. An older game in the same room just doesn't show the dolphin under you.
- **Race times go round the room as a game event**, like the other room events. Each player's board only lasts
  for the session; your own best is saved in the browser (`voxel-isle-dolphin`, with being friends). Nothing
  in the island save changes, so old saves load as before.
- **While you're riding, E always lets go.** It's checked before anything else that E does, so a chest, nest or
  sea creature nearby doesn't take the key.
- **Fix: the jet ski's buoys** were placed round the middle of the world, which has moved since the world grew to
  496. They're placed round the island's middle again (176, 176).
- **Fix: the action menu could pause the game.** Opening it lets go of the mouse. If the menu shut again before
  the browser said so, which happens on a slow machine, the game took that as you pressing Escape and paused.
  Now it pauses only when you let go of the mouse yourself.

**Tests**

- New `h/dolphins.e2e.js` (31 checks):
  - the cove: in open sea, on the map, reached by `/tp cove`; the pod of five; the rings
  - riding: the hint, E gets on, becoming friends and the badge, speed, leaping, diving, letting go
  - calling a dolphin from the action menu, but not on land and not before making friends
  - the Dolphin Dash: a gold ring doesn't count at the surface; all ten rings; the badge; the save
  - in a room: the guest sees the host riding and gets the host's time
  - on a phone: the board and jump buttons
- The test waits for the game's state instead of fixed times, so it passes on a busy machine.

### Fixes from the test sweep after Phase 12

- **The Ferris wheel works again.** A night-market stall (Phase 5) stood at the wheel's boarding spot, and E there
  opened the stall ("The night market opens after dark") instead of the wheel. That stall now stands on open meadow
  at (62.5, 85.5). Stalls are kept by number, so stock already set out is unchanged.
- **Seagulls leave swimmers alone.** One could splat you while you swam, and the sea washed it straight off: two
  toasts for nothing, and the second hid whatever toast came next (the `powers` test's Cinder fire check).
- Run alone, `owl`, `social` and `powers` pass in full. `fish`, `spread`, `cottage`, `sleep` and `autopilot`
  fail the same checks as before 2.0 (the `autopilot` test script has had a broken step since before 2.0).
- `extras` is still flaky here: the set of failures changes from run to run, and on this machine (about 3 GB a tab)
  its browser tab can run out of memory before the end. In the last full run the Ferris wheel and the lab drones
  passed. What failed (lava, the Gazette, the radio's E, the seat) had all failed before 2.0 too, apart from two
  timing checks (the trampoline bounce, and Ember's line being replaced by the next one).

### The Island Arcade and Gloomwatch

**What's new**
- **The Island Arcade** is a purple neon building on the west side of the island, near the cliff (`/arcade` or `/tp arcade` takes you there; the Q action menu and the pause menu have an Arcade button). Press E at the door to go in. Inside there are ten cabinets, and E at one opens a panel that says what the game is, whether it can start right now (and if not, why), and a Play button.
  - West wall: Bedwars, the PvP arena, Capture the Flag, Build Battle, Hide and Seek. East wall: Tag, the Campsite Race, the Speedboat Race and the Pet Race. In the middle at the back is the big new cabinet, Gloomwatch.
  - Play runs the game's own command or function (`/bedwars`, `/pvp`, `/ctf start`, and so on), so each game plays exactly as before. Games start outside, so Play walks you out of the arcade first. Your plays are counted, and there are two badges.
- **Gloomwatch** is a hidden-traitor mystery for 3 to 10 players, set at Lampwick Manor (a lantern-lit house with a hall and four rooms). Everything in it is original: Keepers, a Gloom, lantern chores, a meeting bell and a vote.
  - Keepers do 4 chores each (3 per room, hold still for 3 seconds). A shared Lantern meter fills as the chores get done. If it fills, the Keepers win.
  - The Gloom (2 of them with 7 or more players) is a secret. It snuffs Keepers by standing close and pressing E (there is a cooldown). It can also put the lights out for a while from the Q menu; the switch in the hall puts them back.
  - E on a snuffed lantern reports it, and E on the bell calls a meeting (once each). Everyone talks in chat, then votes. The most votes puts someone out. A ghost can still do chores and listen, but can't be seen or vote.
  - Keepers win when the meter is full or no Gloom is left. The Gloom wins when there are as many Gloom as Keepers. Afterwards everyone is back in the hall.
  - Alone? Practise with four bots from the cabinet. Bots are for solo practice only.
  - Badges: Lampwick regular, Lamp tender, Shadow in the manor, Sharp eyes. `/gloom stats` shows your record.

**Decisions I made (nothing was removed)**
- The old commands (`/bedwars`, `/pvp`, `/ctf`, `/tag`, `/race`, `/boatrace`, `/petrace`, ...) all still work. What moved is where you find them: the pause menu's six game buttons became one "Go to the Island Arcade" button.
- The arcade and the manor are one unsaved world ('a', like the museum). You can't build or break there, and nothing in them is written to a save or a room's world, so old saves load unchanged. Other players in the room who are not in the arcade can't see you while you're inside.
- Gloomwatch roles are secret. This needed one change to `public/hub.js`: a game message with a `to` goes only to that player (the old behaviour for messages without `to` is the same). Requests (snuff, bell, vote, lights) are broadcast, and only the host rules on them.
- The hub's position message now accepts world code `a`.
- The BedWars / PvP arena rules are unchanged: games start outside the arcade, and Gloomwatch is the only one played inside.
- Biscuit, Mochi, B&M HQ and Slinky are not in the story or in Gloomwatch, and the Mini Isle was not touched.

**Fixes found while testing**
- In a room, the lobby's ids were strings while the room's ids are numbers, so the host's start list didn't match. They're now numbers.

**Tests:** `h/arcade.e2e.js` (door, ten cabinets, panels, Play, the pause menu, commands), `h/gloomwatch.e2e.js` (practice mode: chores, the bell, votes, snuffing, bodies, lights out, both ways to win, badges) and `h/gloomwatch-room.e2e.js` (host and guest: secret roles, the shared meter, a snuff). With 2 test players the Gloom is level with the Keepers, so the first ruling ends the game; a real game needs 3 or more. `h/bedwars.e2e.js`'s "bots from different teams fight each other" is random and failed once in four runs; it passes on a rerun.

### VR mode

**What's new**
- **Play in a headset.** Made for the **Meta Quest 3 and 3S** (in the Quest Browser), and it uses plain WebXR, so it also works with the Quest 2 and Pro, Pico, SteamVR headsets in Chrome or Edge, and Apple Vision Pro in Safari. Press **Enter VR** under the Play button, or type `/vr`. `/vr off` leaves, `/vr help` lists the controls, `/vr info` says what your browser can do.
- **You look with your head.** The game's own yaw and pitch follow the headset, so walking, flying, swimming and vehicles all work as before. Turning your body is a snap turn (30° or 45°) or a smooth turn on the right stick.
- **Controllers.** Left stick walks (click to sprint). Right stick turns, and goes up and down while flying. A jumps (twice to fly); B and X change block; right trigger breaks; right grip places; left trigger picks the block you point at; left grip is E (use); Y opens the menu. A line from the right hand shows where you're pointing, and it aims the game's own block target.
- **Hands and Vision Pro.** With hand tracking, pinch with the right hand to break, squeeze to place; pinch with the left for the menu, squeeze to walk. With gaze-and-pinch (Vision Pro) a pinch breaks or places (a setting), the menu has a floating Menu button, and "Walk forward by itself" is a setting.
- **The screen's HTML, drawn again in VR.** A wrist panel on the left controller (hotbar, hearts, coins, position), a message panel that follows your head gently (toasts, hints, announcements, chat, the Gloomwatch status), and one menu: **Actions** (every action-menu tile that makes sense in VR), **Blocks** (the hotbar and every block), **Arcade** (every game with its blurb and a Play button; Gloomwatch has its practice, join and start buttons), and **Settings**. Gloomwatch's meeting and vote appear in the menu by themselves, because the vote is HTML on the screen.
- **Picture quality for the headset.** Presets: *Performance* (0.7 scale, 90 blocks), *Balanced* (0.85, 130) and *Sharp* (1.0, 196), with more or less edge-blurring (foveation). Auto picks *Balanced* for a Quest 3, 3S or Pro, *Performance* for a Quest 2 or Pico, and *Sharp* for anything else. The world's own settings come back when you leave VR.

**Decisions I made**
- Nothing on the screen version changed. VR is its own mode: no old key, control or save was touched. Old saves load as before, and nothing about VR is saved except its own settings (`voxel-isle-vr` in local storage).
- Head-directed movement and aiming from the right hand. Bows, spears, fishing casts and a few other aimed things still go where your head points (they use the game's camera direction).
- Some windows are still HTML only and can't be seen in VR yet: the shop, crafting and inventory, the map, photo mode, the emote bar, the quest log and the chat box (you can read chat, not type). They are left out of the VR menu. If one opens by accident, the Menu's Close or Y gets you out.
- Rooms work (the game's own networking is unchanged), and other players see you as usual.
- No comfort vignette yet. Snap turning, a seated height of whatever your headset reports, and a "walk forward" option are the comfort features for now.

**What I couldn't check**
- I have no headset here. The test uses a pretend headset (a fake `navigator.xr`) that three.js's real WebXR code runs against: a head you can move and turn, two controllers with sticks, buttons, trigger and grip events, and a ray that presses menu buttons. That shows the logic, the rig, the controls, the menu and the quality choices work. It does not show frame rate or comfort on a real Quest 3 or 3S, whether the Quest Browser names a 3S as "Quest 3S" in its user agent (if not, it's treated as a generic Quest and gets *Performance*; change it in Settings), or how the wrist panel sits on a real controller. Please try it on a headset and tell me what feels off.
- The page must be opened by itself over https (or localhost). Inside the Claude artifact viewer, VR is not offered, because WebXR isn't allowed inside a frame.

**Tests:** `h/vr.e2e.js`.

**Streamlined afterwards:** one way to fly (A twice, like Space twice); the pointer and message code does less work per frame (no new objects for the rays, the on-screen text is read five times a second, not every frame); the settings page lost its second Exit button; dead code removed.

**VR controls, reworked:** the first (index) trigger breaks and the second (grip) trigger places, on either hand, and the pointer follows the hand you used last. B is E (use), A is C (the grappling hook), X does whatever is next to you (it runs the same checks E uses for doors, cabinets, chores and the Gloomwatch bell, without aiming at a block), and Y opens the menu. Because A is now the hook, jumping moved to the right stick pushed forward (twice to fly, back to dive), a right-stick click picks the next block, and the left-stick click still sprints. Left-handed now just swaps the two sticks; the buttons stay where they are. The old left-trigger "pick block" is gone (the menu's Blocks page does it). `h/vr.e2e.js` checks each of these.

### VR arm-swing jump
- Hold the walk stick and swing **both hands up together**, firmly, and you jump. It needs both controllers rising faster than about 1.2 m/s (`VR_SWING`) within the same 150 ms, so a slow lift, one hand, or just walking about does nothing. Hand height is read inside the rig, so walking or snap-turning can't fake it. There is a 600 ms cooldown. It needs the walk stick held (so waving your hands while standing still is safe). Bare hands (hand tracking) don't swing-jump. The turn stick forward still jumps (twice to fly).
- Decision: the 1.2 m/s threshold is a first guess without a real headset to hand; it's a single constant to tune.

### Nautilus
- **Nautilus Reef**, in the deep south sea (`/tp reef`, and on the map): three giant nautiluses (cream shell, orange stripes, big eyes, a wave of tentacles) drift round a buoy by the clock.
- **Riding:** swim up and press E (the board button on a phone). W swims (slower than a dolphin), A and D steer, **Space rises and Shift dives**, right down to the sea bed. There's a pocket of air inside the shell, so you can't drown. E lets go.
- **Friends:** after one ride, the action menu's 🐚 **Call a nautilus** (or `/nautilus`) brings one up in any open sea, here or in the Uncharted Seas.
- **Pearls:** eight glowing pearls lie on the sea bed round the reef. Touch one on a nautilus for 2 coins; `/nautilus pearls` counts them. They grow back each time you reload.
- **Badges:** Shell rider, Deep diver, Pearl diver. `/nautilus`, `/tp reef`, `/help` and the What's new card cover it.
- **Rooms:** everyone sees you on a nautilus. Decision: position messages carry `dl: 2` for a nautilus (1 is still a dolphin), and `hub.js` passes the 2 through, so old clients just see a dolphin. Saves are untouched (a new `voxel-isle-nautilus` key).
- Decision: I read "natilous" as a nautilus, the shelled sea creature, and made it a rideable deep-sea mount to go with the dolphins.

### Owl traps (the Owl Trap Workshop)
- **A new room in the owls' lab**, off the south wall of level 2 (a doorway lit with cyan): the Owl Trap Workshop, with yellow-and-black hazard floor, a premade **cabinet** (west), a **workbench** (east) and a **console** (back). It follows the lab's rules: Hoot's and Snowy's owners only (Slinky's can look), kept out of everyone else's way by the lab zone, safe from TNT, and owners can build inside it (`hub.js` has the same numbers). Decision: it is a plain open room, not another hidden door, since it is a workshop rather than a secret.
- **Traps** are a trigger and an effect. Triggers: pressure plate, tripwire (jump over it), motion sensor (5 blocks, even in the air), remote button (`/trap fire`, anyone within 7 blocks). Effects: ❄️ freeze, 🚀 launch, 🟢 goo, 🦑 ink, 🌀 spin, 🎉 confetti, 🔔 alarm (a red beam marks them for 8 seconds). Decision: nothing does damage, so traps can't kill anyone; launch stays under the fall-damage height.
- **Premade:** eight, free, up to five of each in your bag (Frost Snare, Springboard Surprise, Goo Puddle, Ink Tripwire, Whirligig, Owl Alarm, Confetti Pop, Button Boing). **Makeable:** choose any trigger × effect and how often it fires (once 15 coins, 3 times 25, every time 40).
- **Setting them:** the action menu's 🪤 **Owl traps** or `/trap` (`/trap set N`, `list`, `fire`, `clear`), anywhere on the island except the lab, up to 10 out at once. Owl owners see them glowing; everyone else sees a faint smudge. (In VR, the menu item sets the first trap in your bag, since the panel is on the flat screen.)
- **Who they work on:** *anyone but you* (the default), *only the players you pick* (the console, or `/trap target only bo,cy`), and *include me* to test. You can change it for traps already out.
- **Rooms:** the owner's client shares each trap (and repeats them every 12 seconds for people who join); each player's own client decides whether they're caught, so effects are always local. The owner hears who set one off. Traps vanish when their owner leaves, and aren't kept across reloads (the bag, your designs and the targeting are).
- Badges: Trapper, Trap maker, Gotcha. `/help`, the What's new card and `h/traps.e2e.js` cover it.

### Phone controls: just our five keys
- With the simple keys (the default), the phone shows only **Space, LMB, RMB and Shift** (moving and building) and our five keys: **E** (use or board), **C** (hook), **Q** (the action menu; the button used to be ☰), **I** (inventory, a new button, since it only had a key before) and **M** (map). The rest (Fly, View, Fish, Chat, Emote, Trick, Zoom, Rope, Let go, Bridge) are in the Q menu, which gets a new 💬 **Chat** tile (hidden in VR). Fly is the Q menu's Fly tile, or tap Space twice.
- Classic keys (Settings or `/keys classic`) bring every old button back and ☰ for the menu. Decision: Space, LMB, RMB and Shift stay on the phone because they're moving and building, not keys.
- `h/touch-keys.e2e.js` checks both layouts; `h/mobile` and `h/fireworks` now run with classic keys, since they tap the old buttons (`h/mobile`'s helicopter-button checks already failed before this).

### One Space button on the phone
- The separate **2× Space** (Fly) button is gone. The phone's **Space** button does both: tap to jump, tap twice quickly to start or stop flying, exactly like the key (it lights up while you fly, and a trampoline still just bounces). Fly is also in the Q menu. Classic keys no longer have a Fly button either.

