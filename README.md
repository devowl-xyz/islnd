# ISLND

<img src="public/logo.png" alt="The ISLND logo: a halftone figure in a flat cap" width="140">

A third-person voxel sandbox with a smooth, toy-like look (soft rounded block textures, round characters), in one HTML file, plus a small Node server for multiplayer rooms.

## Contents

- [Run it](#run-it)
- [Getting started](#getting-started)
- [The world](#the-world)
- [Homes and places](#homes-and-places)
- [Planes and transport](#planes-and-transport)
- [Pets](#pets)
- [Characters and town](#characters-and-town)
- [Playing together](#playing-together)
- [Commands and admin tools](#commands-and-admin-tools)
- [Building and blocks](#building-and-blocks)
- [Redstone and machines](#redstone-and-machines)
- [Survival, crafting and combat](#survival-crafting-and-combat)
- [Water and the deep](#water-and-the-deep)
- [Wildlife and hazards](#wildlife-and-hazards)
- [The owls' lab and secret bases](#the-owls-lab-and-secret-bases)
- [The Glimmer and the sky](#the-glimmer-and-the-sky)
- [Bedwars](#bedwars)
- [The Sky Bomber](#the-sky-bomber)
- [Accounts and saves](#accounts-and-saves)
- [Rooms](#rooms)
- [Deploy](#deploy)
- [Tests](#tests)

## Run it

```sh
npm install
npm start            # http://localhost:8080
```

The start card has a **Play together** section wherever the game runs. Served by `server.js`, rooms run on the server. Anywhere else (GitHub Pages, any static host, even opened from disk) rooms run peer to peer: the host's browser runs the room and everyone else connects straight to it. See [Rooms with no server](#rooms-with-no-server).

## Getting started

**The ISLND look.** The start screen is a black-and-white poster of the controls only: ISLND right across the top, *WASD — Control your character.*, a black ribbon button to play, and then every other control in the same big rows (a key on the left, what it does on the right). At the bottom, **Everything else →** opens a second page with the rest: customising your character, pets, the Sky Palace, the fish book, the map, games, saving, playing together, and **Around the island**, a guide to every place and feature. It's in the same big poster rows, cut down to short lines ("HELICOPTER — E at North Shore. H rope, J let go, K bridge."). That page has its own Play ribbon and a **← Controls** button back. Once you're playing, **Esc** opens that page as **Paused**, with **Resume** at the top and your pets, the Sky Palace, the fish book and games right there; **← Controls** still shows the controls. Everything in the game is black and white with sharp edges: the HUD, toasts, chat, the hotbar and block picker, the shop and Pemberton's menu, the map, name tags and speech bubbles. Big headers use **HORIZON** and everything else, speech included, uses **Cy Grotesk V3 Key**. Neither is a free web font, so the game uses them when they're installed on the computer, or when the font files are put in `public/fonts/` (`horizon.woff2` or `.otf`, and `cy-grotesk-key.woff2` or `.otf`). Otherwise it uses the nearest free fonts: Unbounded for HORIZON and Lexend Giga for Cy Grotesk Key. Saves still use the old `voxel-isle-` names, so nobody loses their island.

**The Everything else page, folded up.** Every section of the Everything else page (pets, settings, the guide and the rest) is a dropdown: click a heading to open or close it. The guide starts folded, and the page remembers which sections you left open. Play together stays open so you can type a room code straight away.

The camera sits over your right shoulder and pulls in when a block is in the way. Press **V** (or the **View** touch button) to switch to first person. Aiming casts from the camera through the crosshair, limited to 6 blocks from the player.

**Customise your character** on the start card: colours for skin, hair, shirt, trousers, shoes and hat, plus hair, face and hat styles, with a 3D preview you can drag to turn. Your look saves in your browser. In a room everyone sees it, and changes show up live (the server keeps only known colours and style names).

**Rod creatures.** Set Type to **Rod creature** in the customiser for a floating cube head you paint yourself (16×16 pixels with a 16-colour palette: pen, fill, pick, mirror, undo, clear; change a palette colour and every pixel using it updates). Show the painting on the front only or on all sides. Pick a rod style (spinning **pillars**, a whirling **swirl**, swaying **tendrils**, or capped **legs** that step as you walk), a rod colour, and an effect (embers, wind, bubbles, sparkles or smoke). Ember, Gale, Tide and Slate are starting points. Painted heads sync in rooms; the server only accepts a 16-colour palette and 256 hex digits.

**Right click without a right button.** Ctrl and click does everything a right click does (placing blocks, opening doors, sleeping, writing on signs), for Mac trackpads and one-button mice.

**The island map.** Press **M** (or **Map**, or the button on the pause card) for a map of the whole island drawn from the blocks: the homes, the meadow, the campsite, all four docks, your bed, the jet, other players with their names, and you as an arrow pointing the way you face.

**Blocky mode.** Everything round in the game's models is made from blocks, like the world: balls become cubes, cylinders, cones and wheels get four flat sides, rings and discs go square, and lumpy shapes lose their curves, so people, pets, planes and props all look built from blocks. Clouds are flat blocky slabs, and the block textures are sharp pixels up close instead of blurred. It's on by default; **Settings → Blocky shapes** switches it off (the game saves and reloads).

**Sounds and settings.** Footsteps that sound like what you're walking on, splashes, the jumbo's engines (loud aboard, fainter nearby) and the rain. The Paused page has **Settings**: volume (it also covers the spark parts' notes and the disco), view distance, mouse speed and colour-blind map markers (letters on the map's markers as well as colours), all kept in this browser.

**Photo mode.** **O** (or **/photo**) hides everything on screen and frees the camera: drag (or the arrow keys) to swing it round you, scroll or **+**/**-** to move in and out, the Tilt slider to look up or down, the Time slider (or **[** and **]**) to pick any time of day just for you, **H** or Hide me to take yourself out of the picture, and **Enter** or **Save photo** to save a PNG (tap the little picture if your browser doesn't download it). **O**, **Esc** or Done goes back to playing.

**The spyglass.** Hold **Z** (or tap **Zoom** on a touch screen) to look through it: the view zooms right in inside a round eyepiece, looking out from your own eyes, and the mouse turns gently to match. Everyone has one except Goldie's and Clover's owners. Others see you holding it to your eye.

**Phone controls show their keys.** Each touch button is labelled with the key it stands for (Space, LMB, RMB, 2× Space, Shift, V, Q, M, Enter, X, Y, E, Z, C, H, J, B). The action name is in its tooltip and for screen readers. All of them are always shown, including the vehicle buttons. Test: `node h/touch-keys.e2e.js`.

## The world

**Underground.** Digging down goes through varied topsoil (with clay pockets) into rock layers that wave and tilt across the island: stone with bands of granite and clay, gravel pockets near the top, sandstone under beaches, blue deepstone with basalt near the bottom, and ragged bedrock you can't break. Coal, copper and iron ore are scattered through the rock, with rare glowing crystal in the deepstone. Closed caves sit under the meadow and the mountain. Light fades as you go under: sky light spills a few blocks into holes and caves, lamps and crystals glow, and characters darken too. Gravel falls like sand. Middle-click any block you find to put it on your hotbar. The meadow's surface layer can't be broken by anyone (the server enforces it too), but everything under it can: dig down beside the meadow and tunnel underneath.

**Skiing.** A ski rack stands on each cable car station: press **E** there to put on skis (or take them off), or type **/ski** anywhere. On skis you slide downhill with the slope and pick up speed: steer with the mouse or **A** and **D** (the edges grip, so you go where the skis point), **W** pushes with your poles, **S** snowploughs to a stop, and a step up at speed throws you into a little jump. Snow and ice are slippery; grass and the rest slow you down. **E** takes them off. Ride the cable car up, ski down to the cottage. Everyone sees your skis and poles.

**The trampoline.** A big round trampoline with a padded blue rim, springs and a little ladder stands on the meadow just west of where you start. Walk on to it or drop on to it and you bounce, a bit higher each time; hold **Space** as you land for an extra boost (up to about 14 blocks high), or **Shift** to stop bouncing and stand on the mat. The mat dips as you land. Double-tapping Space doesn't start you flying while you're on it.

**Seasons and weather.** The island follows the real calendar: snowflakes drift down in winter, blossom in spring, and red and gold leaves fall in autumn. On bonfire night (5 November) there are fireworks over the meadow every 40 seconds after dark. **/season winter** (spring, summer, autumn, bonfire, or auto) tries one out. In a storm, lightning strikes near you with a crack of thunder: it lights any TNT it hits and gives nearby wire a jolt of spark power.

**The night market and treasure.** After dark, three stalls open on the north side of the meadow, each selling a glow block (cyan, pink or gold) for 10 coins. Once you've bought one, it's in your block picker for good. Every day the Island Gazette prints a treasure map with an X (and the X shows on the island map once you've read it). Dig at the X to find the chest: 40 coins, once a day.

**Rainbows, aurora and tides.** When the rain stops in the daytime, a rainbow arches over Biscuit and Mochi's cottage for three minutes, and you can walk right up it (**/rainbow** brings one out). Touch it (walk on it, or fly into it) and you get the grappling hook for five minutes, whoever your pet is: **C** (or **Hook**) fires it. On winter nights green and violet curtains of light ripple across the northern sky. The sea rises and falls twice a day: at low tide the water drops and crabs scuttle about on the beaches (**/tide low**, **high**, or back to the clock with **/tide**).

**The island festival.** Every weekend the festival comes to the meadow: a Ferris wheel (**E** at its foot to ride round, **E** to hop off) and three stalls: candy floss, hook-a-duck and the coconut shy. **/festival on**, **off** or **auto**.

**Mystery caves.** Each week a new cave is dug out under the island. Look for the swirling purple portal on the surface, press **E** to go down, follow the glowing lights along the tunnel, and **E** at the end for 30 coins (once a week). The portal by the start takes you back up.

**The Mini Isle and the Owl Hopper.** Out in the western sea, past the lighthouse, there's a copy of the whole island about 70 blocks across: the same coastline and mountains shrunk down, with sandy beaches, snowy tops and little trees. On its highest ground stands a craggy rock with the **Great Falls** pouring off its seaward face: a curtain of water five blocks wide and well over ten high, falling into a plunge pool with ledges either side, and a river from the pool down to the sea that tumbles over every step. There's spray at the bottom and you can hear the roar. Behind the curtain is a hidden grotto: the owls' way down into their lab (see the secret lab). The Mini Isle has its own airstrip on stilts, with a hut and a boardwalk to the beach.

**The Mini Isle's scenery.** The bare grey rock round the falls is grassed over, with vines hanging down the cliffs. There's a sandy beach all the way round with palm trees (leaning out to sea, with coconuts), round leafy oaks, and pink and white blossom trees with petals on the grass underneath. Flowers in five colours and tufts of tall grass dot every meadow (dig up the grass and its flower goes too). A sandstone path lit by lanterns runs from the airstrip's boardwalk up to the ledge by the plunge pool, cut into the slopes and banked over the dips so it never climbs more than a block at a time, with a plank bridge over the stream. Lily pads, some with pink flowers, float on the plunge pool, a rainbow hangs in the falls' spray by day, and coral in pink, orange, yellow, cyan, purple and red grows in the shallows.

**Owl Island.** Out in the south-east sea there's a bleak little island of black rock and gravel with dead trees, a ruined tower and an airstrip. A stork keeps a lookout there and does the owls' dirty work. **E** by the stork (owl owners only; anyone else gets looked down on) and it flies off on the next sabotage job, every 45 seconds or so:
- **Egg bombing:** it pays Bazza to egg someone's place (or, on your own, drops Bazza's eggs in the cottage garden)
- **Sewage surprise:** a loosened pipe floods the cottage's front garden from the porta-potty
- **Lighthouse blackout:** the lighthouse's fuse blows and the lamp stays dark for a minute and a half, storm or no storm

The first job earns the Owl mischief badge. **/tp owl island** goes there.

**The lighthouse.** On its own rocky islet in the open sea west of the island (x 60, z 170): a roomy 9 by 9 tower in red and white bands with windows, an open door on the south side, and a wide spiral staircase (two blocks across, with landings in the corners) round a stone pillar lit with lamps, up to a lamp room with glass walls and a balcony all round. At night its beam sweeps round over the sea. By day a whole colony of seagulls lives there: three flocks wheel round the tower at different heights, and dozens more sit along the balcony railing, on the roof and on the rocks or bob on the sea round the islet, looking about and now and then hopping up with a flap. **/tp lighthouse** takes you to its door.

**A much bigger island.** The world is 352×352 blocks (about five times the old 160×160): big, but quick to cross. The original island keeps its place and its south and east coasts, so the dock and Cinder's den stay by the sea. From its north-east coast a land bridge leads to a wide eastern region, which joins a southern landmass by a neck of land. The new land has rolling hills, forests that thin and thicken, inland lakes, a sandy desert, and sharp mountains with snow on their peaks (a new **Snow** block). You can start playing as soon as the land around you is built; farther areas fill in while you play, and only land within view is drawn. Builds saved on an older, different-sized island are moved to the new numbering automatically.

## Homes and places

**Sleeping.** Right click (or **E**) on a bed to lie down. Night falls over the screen with stars and a moon, then morning comes, and that bed becomes where you wake up: falling off the world or pressing **R** puts you back beside it (if it's gone, you wake on the meadow). Move, jump or press **E** to get up. In a room others see you asleep in the bed. There's a bed for the owner in every pet's home: in each owl's bedroom in the treehouse, in Goldie's dome, in Cinder's den, in Clover's stable, and in Biscuit's and Mochi's bedrooms upstairs in the cottage, which has a front door and a door into each bedroom.

**The campsite.** Just south of Clover's paddock, by the road, a campsite has three tents (orange, blue and green) with a sleeping bag in each, round a campfire with a stone ring, a glowing pit and flickering flames, plus log benches, lanterns on posts at the corners, a woodpile and a sign. Anyone can sleep there. The campsite itself can't be changed.

**The observation tree.** The treehouse's own south-west branch grows out into a second great trunk at the corner of its plot, right by the main stairs, with a two-lane spiral staircase up to a round deck in the leaves with a telescope.

**The owls' treehouse.** A big tree on the eastern land, at the end of the road over the bridge, holds a 19×19 deck with a front porch and a two-storey house under a stepped roof, reached by a staircase on the south side. Inside, an open common room and hall run across the ground floor, with a small bedroom for each owl either side, and a staircase climbs to the loft. The front part of the loft is the **Owl Emporium**, behind a log wall with an archway and a sign: each owl has a perch and a nest there, and while its owner is inside the treehouse an owl flies to its perch and sits (on whatever is on top of that spot, so owners can move or rebuild the perches). Only owl owners can go in: anyone else is stopped at the top of the stairs (and put back at the bottom if they end up inside). The trunk, stairs, deck, walls, floors, roof and canopy can't be changed by anyone. Hoot's owner decorates Hoot's bedroom and Snowy's owner Snowy's; the common room, hall, loft, Owl Emporium, two porch gardens and four corner planters are shared, so either owner can build there or tidy up after the other. The server enforces the same rules, even for builders and the host.

**Goldie's house.** In the bay just south of the meadow, between the main island and the lighthouse, at x 107, z 182 on the sea bed (its stilts stand at y 2), stands a small Atlantis-style house: a glass dome ringed with white marble columns under a gold band and cap, on marble stilts, with kelp swaying round it. It's dry inside. You get in through a moon pool in the floor: swim under the house and up through the gold-rimmed pool (the water can't flood in, since water never flows upward). Only Goldie's owner can enter, and anyone else is stopped in the pool (or put back in the sea if they end up inside). The dome, floor and stilts are fixed for everyone; inside, Goldie's owner can change anything, starting from a gold statue on a marble pedestal, marble benches and glowing crystals. While you're home, Goldie swims in the moon pool. Two blocks come with it: **Marble** and **Gold** (middle-click to put them on your hotbar).

**Biscuit and Mochi's cottage.** At the far south of the southern land, at the end of the road, a hedged yard holds a two-storey white cottage in a log frame with a tall gabled brick roof and chimney, a dog kennel and a cat tree, with a sign over the gate. Only Biscuit's and Mochi's owners can go through the gate (anyone else is stopped there, or put back outside). Downstairs is one big living room with a fireplace and a sofa; stairs climb straight up from the front door to a landing, with a door on one side into Biscuit's bedroom and on the other into Mochi's, each with a bed. Each owner decorates their own pet's bedroom; the living room and the two gardens either side of the cottage are shared. The cottage frame, stairs, landing, hedge, kennel, cat tree and path are fixed for everyone, and the server enforces the same rules. While you're home, Biscuit settles by the kennel and Mochi sits on top of the cat tree.

**Cinder's den.** At the meadow's south edge, a basalt arch capped with gold and lamps opens onto a stairway down to a crystal-lit hall under the beach, with basalt pillars, a gold hoard, a fire pit and Cinder's nest. While Cinder has no owner, anyone can go down to wake and adopt it; after that only Cinder's owner can go in (anyone else is stopped on the stairs). The stairway, hall walls and pillars are fixed; inside, Cinder's owner can change anything. While you're home, Cinder curls up asleep on its nest.

**Homes spread across the island.** The pets live all over the island: Cinder and Goldie by the original island, the owls' treehouse on the eastern land, and Biscuit and Mochi's cottage at the far south. A sandstone road runs from the meadow over the bridge to the treehouse, then south over the neck and through a pass in the mountains to the cottage gate. It is dry all the way, trees keep off it, and it never climbs more than one block at a time. The jet's tour flies a wide loop around the whole island. Add `?layout=classic` to the address to play with the treehouse and cottage next to the meadow as before. In a room, everyone uses the host's layout, and the server checks the moved buildings in their new places. Decorations you made in the old treehouse or cottage stay at the old spot as ordinary blocks.

**Homes fit in.** Each levelled house plot eases back into the surrounding hills over a few blocks instead of ending in a dirt wall, and sandstone footpaths run from the meadow to the treehouse stairs, the cottage gate, the jet dock, Cinder's arch and down the south beach.

**Owners can break their own house.** A pet's owners can break (and rebuild) any block of their pet's home, the fixed frame included: Hoot's, Snowy's and Slinky's owners the treehouse, its stairs and the secret lab; Biscuit's and Mochi's owners the cottage and the bunker; Cinder's owner the den; Goldie's owner Goldie's house; Clover's owner the paddock. Everyone else still can't change them, and shared places (the campsite, the airport, the Island Nations hall and so on) stay fixed for everyone. The server checks the same rules in a room.

**The haunted house.** On a flat patch of the island, a house of ghost blocks rises when night falls: translucent walls and roof, a door at the front, and a beacon burning inside on an iron floor. It fades away at dawn. Test: `node h/ghost-house.e2e.js`.

## Planes and transport

**The island jet.** Bird Air's jumbo: a fat double-decker whose white skin runs smoothly from a long, pointed, slightly drooping nose (with a curved row of cockpit windows) to a long upswept tail. Two rows of windows and doors run down each side, **BIRD AIR** is painted in big blue letters along the top deck, the belly is pale grey, and a deep blue sweep with a sky-blue edge curves up round the back of the body to the fin. It has long, low, swept wings with a kinked trailing edge, fences at the tips, flap fairings and a smooth wing-to-body fairing. Four big engines hang on pylons under the wings, each with a chrome lip, a dark intake with a spinner, and an exhaust cone that glows. The tall swept fin is deep blue, with sky-blue sweeps, a white bird and **JUMBO** on it. There are tailplanes low on the tail cone, blinking beacons, red and green wingtip lights, landing lights, and big bogies of wheels with gear doors that fold away once it's flying clear of the ground. It flies a tour between four plank docks: **East Beach** on the old island (its home), **North Shore** on the eastern land near the treehouse, **South Shore** below the cottage, and **West Bay** on the southern land. Each dock has a sign. On autopilot it waits at home, then flies high over the sea and hills to each dock in turn, lands, waits 14 seconds and moves on, then flies home: about four and a half minutes a tour, timed from a shared clock so everyone in a room sees it in the same place. Walk up to it at any dock and press **E** (or **Board** on touch); the hint says where it goes next and when it leaves. **Calling the jet:** stand on any dock and press **E** (or **Call** on touch), or ring the gold bell on the post there. The jet leaves its tour and flies straight to you, high over the land, lands and waits 25 seconds; then it flies back to East Beach and picks up its tour. The hint and the cabin screen say it's coming. Anyone in a room can call it (the server keeps everyone's flight the same), but not while someone is flying it.

**The jumbo lands on runways.** At each stop the jumbo lands on the runway nearest that stop's dock: the airport runway for East Beach and West Bay, the North Shore airstrip for North Shore, and the Mini Isle's shuttle runway for South Shore. It flies a long approach lined up with the runway (always in from the sea end, and high enough to clear any hills or buildings under it), touches down, rolls to a stop near the far end and turns round to face back down the runway. When it leaves it rolls back down the runway, lifts off and climbs away over the sea. The same goes when you call it from a dock (it lands on that dock's runway) and when it flies home. Each dock's sign says which runway its jet lands on; board it there.

**On board the jumbo** you walk about (always in first person): **W**/**A**/**S**/**D** to walk, **Shift** to hurry, and the view turns with the jet. You come aboard standing by the front door on the left.
- **Economy** fills the main deck: ten rows of blue seats, two each side of a carpeted aisle, windows down both sides and ceiling lights. Walk up to a seat and press **E** to sit down, and **E** again to stand up.
- **Business class** is the whole top deck, up the stairs at the back of the cabin. It's for **Hoot's and Snowy's owners** (and Slinky's owner, who goes everywhere owl owners do, and **Shelly the turtle's** owner); everyone else gets told economy is lovely too. Up there are six lie-flat business pods in cream shells, each with its own screen and lamp (**E** to sit in one), and a wooden bar with a gold top at the front: **E** at the bar for bubbly (sparkling apple juice), strawberries and cream, a pot of tea or a juice box.
- **Getting off:** walk to the front door and press **E**. In the air you jump out and your parachute opens.
- **Up front** is the cockpit: the pilot's seat, a dashboard of live gauges (speed, altitude, a compass and the throttle, plus where it's heading), a yoke that turns as the jet banks, a throttle lever, and the whole nose to see out of. A screen on the front wall of the cabin shows the next stop.
- In a room other players see you in one of the four seats by the door, wherever you've walked to. The host and admins (and you, in single player) take the pilot's seat: **W**/**S** throttle, the mouse steers, **Space**/**Shift** go up and down, **E** leaves. Everyone else rides as a passenger (up to four). When the pilot leaves, the jet flies back to East Beach, lands and waits for its next departure. The server only lets the host or an admin fly, only takes flight updates from the current pilot, and takes the controls away if admin is removed.

**East Beach Airport.** Just south of the East Beach jet dock, on stilts over the shallow sea, is the island's airport. A plank walkway runs from the dock (and one from the beach) to the **terminal**: white walls, a glass front looking out at the runway, a flat roof with a blue rim and the airport's name over the door. Inside are check-in desks, rows of seats, plants and the **departures and arrivals board**, which shows the jet's tour as four flights (IS1 East Beach to North Shore, IS2 to South Shore, IS3 to West Bay, IS4 home), soonest first, with live countdowns and statuses: Boarding while the jet waits at a dock, Departed and In flight on the way, Landed when it arrives, Delayed when someone calls it away, and Private flight when someone is flying it. Behind the terminal stands a **control tower** with a glass cab and a light on top, and past the apron (with a yellow taxiway line) is a long asphalt **runway** with white edge lines, edge lights, a dashed centre line and stripes at each end.
- **Air traffic control.** The room's host and admins (or you, on your own) can route the jet from anywhere: **Air traffic control** on the pause card opens the island map with the tower's controls. Click the map to add up to 8 waypoints (**Undo** and **Clear route** fix mistakes), then press **Land at** a dock. The jet leaves whatever it was doing, flies through each waypoint high over the land (under the Sky Palace), lands at that dock and waits, then flies home to East Beach and picks up its tour. Everyone sees the route on their map, the tower tells everyone where the jet's been cleared to, and the airport board says the jet is on a special route. In a room the server only accepts a route from the host or an admin, and nobody can route the jet while someone is flying it.
- **The members' lounge** at the back of the terminal, behind a glass wall, is for the owners of **Hoot, Snowy, Biscuit, Mochi, Clover and Shelly**. It has a purple carpet, sofas, a snack bar, a coffee table, plants, a hanging lamp and a big window over the sea, and members can redecorate it. Anyone else is stopped at the door (and put back in the hall if they end up inside). In a room the server checks who may decorate it.
- **The jet takes off from the runway.** When the tour leaves East Beach, the jet turns on its dock, taxis along the taxiway (follow the yellow line) onto the runway's north end, taxis down to the far end, turns round, rolls north faster and faster, lifts off near the end and climbs away out over the sea. The board shows flight IS1 as Taxiing, then Taking off, then Departed. (It still lands at the dock when it comes home, and when it's called it flies straight to and from the docks.)
- The rest of the airport can't be changed.

**The cable car.** From the summit of the southern peaks (a station on a stone plinth, up three steps from the snow) down to a station just north of Biscuit and Mochi's cottage hedge. Two cabins, one red and one blue, run on two ropes: while one waits 10 s at the summit the other waits at the bottom, then they pass each other half way. Stand by a waiting cabin and press **E** to get in; you can't get out half way, and at the other end you step out on to the platform. Both stations are fixed. It runs in the spread layout (where the cottage is by the peaks); everyone sees the same cabins, since they run on the room's clock.

**Jet skis.** The pond below the campsite is dug through to the West Bay lake and on to the sea. Steps lead down from the camp to a jetty with lamp posts, where five jet skis (yellow No. 1, green No. 2, purple No. 3, pink No. 4 and red No. 5) are moored. Walk up to one and press **E**: **W** and **S** for the throttle (and reverse), **A** and **D** (or the stick) to steer, **E** to get off. Each is a sleek white hull with a pointed bow under a coloured deck and nose cowl, with a tinted windscreen, a long black seat, handlebars with mirrors, foot wells, a swim platform and its racing number on both sides. They throw up spray, can't drive up on to land, and stay where you leave them (even after a reload). In a room everyone sees everyone's, one rider each. **/despawn skis** (host and admins) sends the free ones back to the jetty.

**Crashing the jet.** Fly the jet into the island fast (nose, tail or a wing first), slam it down hard on its belly, or dive it into the sea, and it blows up: a fireball, sparks, black smoke, bits of jet flying everywhere, a flash and a shake. Everyone aboard wakes up on the beach at the East Beach dock, and a few seconds later the jet is back at home. Slow, gentle landings are fine. In a room everyone sees the explosion. The helicopter never crashes: it just bumps.

**Bird Air says sorry.** After a crash Bird Air posts everyone aboard a letter: it arrives in your Bird Air mailbox at home (by the bed you last slept in, or else at your pet's house: the bottom of the treehouse stairs, the cottage gate, Cinder's den, Clover's paddock or floating above Goldie's house, or else on the meadow by where you start), whose red flag goes up; walk up to it and press **E** to read it. It's from Bird Air's Customer Relations, apologising for the fireball, counting which crash it was, and offering a free bag of peanuts and some pigeon seed. The airport's departures board counts the crashes and how long ago the last one was. In a room the count is shared.

**Bird Air Express.** Bird Air's second jet: a Concorde, with a long slender white body, a drooping nose, a delta wing with four engines in two boxes underneath, a tall red fin, a gold lightning bolt and an "EXPRESS" sign. It's nearly twice as fast and flies its own timetable round East Beach, North Shore and South Shore; it never stops at West Bay. It parks beside each dock for forty-five seconds. Press **E** next to it to hop aboard, and you get off at the next stop (or press **E** in the air to jump out). Owl owners can grapple on to it too: the hook catches it if you aim anywhere within a few blocks of it, then reels you in and aboard (even mid-flight). Its timetable runs off the clock, so everyone in a room sees it in the same place, and it has its own red rows on the airport's departures board (flights BX1 to BX3, with Boarding, Departed, In flight, Landed, and Crashed when it goes wrong). Type **/tp express** (or /tp red jet) to go straight to it: beside it if it's parked, or into a passenger seat if it's in the air. Press **E** next to it and you take the pilot's seat and fly it yourself. It flies exactly like the old jet: **W**/**S** throttle, the mouse steers, **Space**/**Shift** go up and down, and it bumps and crashes the same way (into a cliff at speed, slammed down on its belly, or nose first into the sea). But its throttle goes all the way to **1000%**. Above 100% it's on **Spark Dust**: it gets ten times as fast and leaves a long trail of glittering dust behind its tail and both engines. The whole trail is one gradient that keeps flowing along it: mint and cyan by the jet, through sky blue and violet, to deep indigo at the far end. The throttle readout at the bottom shows how far you've pushed it. **E** on the ground climbs out; **E** in the air bails out. You sit in the seat with a view out of the cockpit, and anyone aboard sits too. While you're piloting it, only you see where it goes; everyone else in a room still sees the timetable. Its look: a slightly longer body, red engine pods with chrome rims, gold lightning bolts, white speed lines and a chrome nose. Its timetable runs off the clock, so everyone in a room sees it in the same place. It never crashes on its own. The only ways it goes down are a player crashing it, or running into Bird Air's other jet in mid-air, which brings down both. Then, trailing smoke and fire, it noses over and dives into the sea. It goes down much harder than the old jet: three blasts, a fireball, wreckage everywhere and a shake you can feel from miles away. Passengers wake up on East Beach, the airport board's crash count goes up, and a different letter arrives in the mailbox from Bird Air Express's Customer Relations (Express Desk): "Bird Air Express does not stop at West Bay. On this occasion it also did not stop at the dock." The Express is back at its next stop on time.

**Autopilot: take-off and landing.** When you're flying the jumbo, Bird Air Express or the Owl Hopper, press **J** (or type **/autopilot**) and it flies the hard bits for you, the way real planes do. On the ground it lines up with the runway you're on (turning round first if the clearer way out is behind you, and if you're at a dock rather than a runway it goes the way you're facing), opens the throttle, rolls down the runway, rotates and lifts off, climbs out over anything in the way (it checks a corridor as wide as the wings), and hands the controls back once you're well clear. In the air it picks the nearest runway and the end whose approach is clearer, flies a traffic pattern (out on a downwind leg to one side, a base leg, then turning on to a long final well out on the centre line), comes down a shallow glide slope that steps over anything tall under the approach, slows to approach speed, lines up on the centre line, **flares** a few blocks up (throttle to idle, nose up a touch, sinking gently), touches down, and brakes along the centre line to a stop. If it ends up badly off line it goes round and tries again. The hint at the bottom says which part it's on (take-off roll, climbing out, joining the approach, on final, flare, braking). **J** again, or **W** or **S**, takes back control at any time. A landing the autopilot makes counts for the pilot licence too.

**Runway blocks.** Craft four runway blocks from four concrete (a 2×2 square) and lay a straight, level row of twelve or more, one block wide, on the ground. It counts as a runway: pilot the jumbo, Bird Air Express or the Owl Hopper there and press **J** to take off from it or land on it, just like the airport runway. (They work out in the island, not in the Glimmer.)

**On the jumbo, more.** Bodger the badger, in a little red Bird Air cap, pushes a snack trolley up and down the economy aisle: **E** by it buys a snack for 4 coins (and fills your hearts). Ride a jet ski up to the jumbo while it waits at a dock and press **E**: the jet ski goes in the cargo hold and you go aboard, and when you get off at the door at another dock it's unloaded into the water beside you. Your pet rides in the hold. Every evening from 8:30 to 9:30 (game time) Bird Air Express puts on an air show, looping over the meadow trailing Spark Dust, with fireworks to start. Fly the jumbo for a bit, then land it gently on the airport runway, and you earn your **Bird Air pilot licence**: in a room, a licence lets you take the jumbo's controls without being the host.

**The hot-air balloon.** It waits in the meadow's south-east corner. **E** in the basket to get in, **Space** fires the burner, **Shift** opens the vent, **WASD** nudges it, and the wind carries it round the island. **E** to get out: high up, you jump and your parachute opens.

**The speedboat race.** On a jet ski, **/boatrace** (or **Speedboat race** under Games): eight buoys ring the island and you go through them in order, following the green beam. Finishing pays 10 coins and your best lap is kept.

**The railway.** A railway on the ground links the four jet docks in a loop, with a little station and plank platform at each. It finds its own way round the island: it keeps clear of the meadow and everything that's built, follows the lie of the land a block at a time on a gravel bed, tunnels through the hills (with lamps in the roof) and crosses water on low plank bridges. **E** by the track for a minecart; powered rails along the way, and on every climb, keep it rolling.

**Cabin crew.** On the jumbo, **/crew** makes you cabin crew: **E** at the trolley hands out snacks (and earns tips), **/pa** makes a cabin announcement everyone sees, and **/demo** runs the safety demonstration.

**More planes.** Two more join the timetable. The **Island Seaplane** is a gold-and-white biplane on floats that flies from the sea off West Bay to the Mini Isle, landing on the water. The **Sky Dart** is a small red jet that flies between the Sky Palace and Owl Island. Both carry anyone, the same way as the shuttle.

**The grappling hook catches planes.** Every plane on the timetable counts as something the grappling hook can latch on to, the Island Shuttle, the Owl Hopper, the Island Sightseer, the seaplane and the Sky Dart, as well as the jet, the Bird Air Express and the helicopter. Hook a plane that's parked or down and you're reeled in and climb aboard. Hook one in the air and you let go and float down, with one exception: owl owners can hook on to the **Owl Hopper** mid-flight and ride along as a passenger (press **E** to get off, which bails you out by parachute). `h/planes.e2e.js` checks the timetable and the hook.

**Air traffic keeps planes apart.** Air traffic control watches the planes in the sky. When two come within about 30 blocks of each other across and 8 blocks up or down, the one that isn't being flown (a timetable plane) climbs or descends by about ten blocks to get clear, easing into the new height. Planes that someone is flying, and the jet, are never moved by the tower. `h/atc.e2e.js` checks it.

**Flying the Sky Dart.** Ride in it, press **F** to take the controls, and fly it: **W** and **S** set the throttle, which goes up to 105%, and the mouse steers. **E** gets you out (on the ground), or bails you out by parachute in the air. Then it goes back to its timetable. `h/sky-dart.e2e.js` checks the throttle. The model has been rebuilt as a proper little jet: a solid body with a red stripe, a low wing with an engine pod under each side, a tail with a red fin, and landing legs.

**The Island Sightseer.** A second biplane, in gold, flies the same North Shore to Mini Isle route as the Island Shuttle, half a timetable behind it, so you'll often see one going each way. Anyone can board it, the same way as the shuttle.

Two planes use the airstrips, on their own timetables, waiting 40 seconds at each stop:

- **The Island Shuttle**, for everyone: a modern biplane (a white body with an orange stripe, charcoal wings with orange tips, the top one set well forward of the bottom one and joined by big slanted struts, a blue bubble canopy, an orange spinner, a two-bladed propeller and spatted wheels). It runs between the **North Shore airstrip** (out in the sea off the north coast, with a boardwalk from the North Shore jet dock) and the Mini Isle.
- **The Owl Hopper**, for Hoot's, Snowy's and Slinky's owners only (and anyone with the base infiltrator on): a big white and teal four-engined turboprop (built from blocks so it looks right in blocky mode: a square fuselage with a stepped nose and tail cone; with thin wings and tail, narrow engine nacelles and small wheel spats) with a long high wing carrying two engines on each side, six-bladed propellers, a T-tail and rows of seats. It flies the Mini Isle (from its own strip on the far side of the island), the Sky Palace's sky dock and Owl Island, and round again.

**E** by a plane while it waits to board (the hint says when it leaves), and you take your seat. When it lands it says welcome; **E** gets you off on to the runway (in the air, **E** jumps out and your parachute opens).

**Inside the planes.** The Island Shuttle, the Owl Hopper and the Express all have proper interiors, and you can look out of their windows from your seat:
- **The Island Shuttle:** a tandem cockpit under the bubble canopy, lined to just below a padded leather rim, with the pilot's seat, stick and rudder pedals, an instrument panel of round dials and a little screen in front, and the passenger's seat behind.
- **The Owl Hopper:** a lined cabin with a window by every row, navy carpet with a teal aisle, seven rows of seats with headrests and armrests, overhead bins, a strip of ceiling light, a bulkhead with an OWL HOPPER sign and a doorway to the cockpit, and a galley with a coffee machine and a loo at the back. In the cockpit: two seats, a glowing panel of screens under a glareshield, yokes, an overhead panel and the windscreen frame. When you fly it, you sit in the captain's seat.
- **The Express (Concorde):** a narrow cabin with little windows, grey carpet with a red aisle, twelve rows of red leather seats two and two, overhead bins, a MACH 2.02 Machmeter on the front bulkhead, and a cockpit with three seats (pilot, co-pilot and flight engineer), yokes and walls of dials. When you fly it, you sit in the captain's seat.

**Flying the Owl Hopper.** On board the Owl Hopper, an owl owner can press **F** to take the controls and fly it anywhere: **W** and **S** for the throttle, it turns towards where you look, and looking up makes it climb (once it's going fast enough). It lands on anything flat. Hit something at speed and it crashes: you're thrown clear and your parachute opens. **E** gets you out (on the ground when it's stopped, or by bailing out in the air), and the plane goes back to its timetable. Others in a room still see it on its timetable.

**/tp mini** goes to the Mini Isle, **/tp shuttle** to the biplane and **/tp hopper** to the Owl Hopper. Fly to the Mini Isle for the Island hopper badge.

**The Sky Palace.** A big palace floats high over the east of the island: a marble plaza with a gold rim and glass rail on a floating rock with crystals underneath, a marble keep with a purple roof and doors on all four sides, and four tall glass-and-marble towers with gold tops. Its sky dock, a runway jutting off the east side, is where the Owl Hopper lands. The only other way down is to jump (your parachute opens). **/tp sky palace** goes there.

**The grappling hook.** Hoot's, Snowy's and Shelly's owners only: **C** (or **Hook**) shoots it where you look. It has no end to its rope: it reaches any block you can see, right across the island, and it catches on the jet, the helicopter and the jet skis too (even moving ones: it follows them), and when it catches it reels you straight in (round anything in the way), giving you a little hop at the end to get up on to a ledge. **C** again or **Space** lets go, keeping your speed; aimed at nothing, it comes back. Reeled in to the jet you climb aboard as a passenger; to the helicopter you take the controls if nobody's flying it; to a jet ski you get on if it's free. Others see the rope.

**Bicycles.** Six bikes (red, blue, green, yellow, purple and orange) stand in a row by the meadow where you start, for anyone who has a pet. Walk up to one and press **E**: **W** pedals (**Shift** for faster), **A** and **D** or the mouse steer, **S** brakes (and backs up slowly), and you can still hop. The wheels and pedals turn as you go. **E** gets off and parks it right there, and it stays even after a reload; flying, swimming or losing your pet gets you off too. In a room everyone sees everyone's bikes, one rider each, and the server only lets pet owners on. **/despawn bikes** (host and admins) puts the free ones back in the row.

**The parachute.** It opens by itself when you jump out of the jet or the helicopter high up, or when you're let go from the helicopter's rope; press **Jump** while falling from high up (off the Sky Palace, say) to open it yourself. You drift down slowly and steer with the usual keys, and it packs away when you land. Everyone sees your red and white canopy.

**The helicopter.** North Shore's jet dock is built out east into a helipad (a concrete pad on stilts with a big white H, a yellow ring and lights at the corners), where a red helicopter is parked. It's a red-over-white cabin with a tinted windscreen and door windows, an engine housing with exhausts on the roof, a tapering tail boom with a swept fin, a stabiliser and a tail rotor, curved skids with turned-up toes, and navigation lights, a landing light and a blinking red beacon. Inside are two front seats and a bench at the back, an instrument panel with live gauges (speed, height, an artificial horizon and heading, and the winch: rope out and how many are aboard), a centre console, the stick (it leans the way you fly), the lever beside the pilot's seat, pedals and an overhead switch panel. Press **V** while flying for first person: you look out through the windscreen from the pilot's seat. Only **owl owners** (Hoot's, Snowy's and Slinky's) can fly it: walk up and press **E**.
- **Flying:** **W**/**S** forward and back, **A**/**D** sideways, the mouse steers, **Space** and **Shift** up and down. **E** gets you out. It stays exactly where you leave it, even hanging in mid-air, and it's still there after a reload.
- **The rope (H):** lets a rope down from the winch, all the way to just above the ground however high you are. Anyone standing under the hook is snatched up; they don't get a choice. They hang from the hook (everyone sees them dangling), and **H** again winches them up into the cabin. Then you can fly off with them.
- **Pets too:** the rope snatches up pets as well: ones waiting at their homes (like Clover in its paddock; Biscuit and Mochi wait under their arbour, out of reach), and ones following other people (never your own). They hang from the hook, get winched into the back of the cabin and go wherever the helicopter goes (still aboard after a reload). Up to four at a time. When they're let go they head home, or back to their owner, who's told when someone snatches their pet. This works on your own too.
- **Kidnapped:** you can't walk, fly, respawn, get out, call your pet's powers or ride the cloud. You go wherever the helicopter goes, even if the pilot gets out and leaves it in mid-air, until you're let go. **J** (the pilot) or the room's host lets everyone go, people and pets, and they drop out of the sky.
- **Jet skis too:** the rope lifts any jet ski nobody is riding (up to three at a time). It hangs from the hook, or tucks up under the belly once the rope is wound in, and goes wherever the helicopter goes. **J** drops it straight down: on to water it floats and can be ridden again; on to dry land it's beached and won't go until you lift it back to the water. **/despawn skis** sends the free ones home to the jetty.
- **The bridge (K):** hold still and press **K**, and a bridge two planks wide slides out of the door to the nearest building (up to 26 blocks), so it works as a pathway in the sky. You can walk across it, nobody can break it, and it isn't saved as a build. It folds away as soon as the helicopter flies off, and stays out if you leave the helicopter with it out.
- In a room the server keeps the helicopter: where it is, who's flying it (owl owners only, one at a time), the rope, who's been snatched up (only by the pilot's rope, close under the hook, up to four at a time), the bridge, and who may let people go. A captive who leaves the room is free.

**The chase camera in planes.** In third person (**V**), the Island Shuttle, the Owl Hopper and the Concorde Express get a chase camera behind and above the plane, like the jet and the helicopter, instead of a camera stuck inside the cabin walls.

## Pets

**Pets.** Twenty-one pets live around the island, and you can have one at a time. The first seven, with their homes: owls **Hoot** and **Snowy** perch on the roof of the big treehouse on the eastern land, **Goldie** the fish swims round a little glass house on the sea bed out west of West Bay (x 50, z 226), **Biscuit** the puppy and **Mochi** the kitten wait on cushions under the arbour at the gate of their cottage at the far south of the southern land, **Cinder** the dragon sleeps in its den under the south beach (a stairway leads down from the meadow's south edge), and **Clover** the horse grazes in a paddock on the neck of land between the eastern and southern lands, by the road. Walk up and press **E** to adopt one; adopting another sends the first home. Pets follow you everywhere: walkers trot along and paddle across water, fliers keep to your shoulder, the fish floats along in a bubble, and they all catch up if you get far ahead or come along in the jet. The pause card lists each pet with a hint, and **Send home**. Your pet is saved with your look; in a room everyone sees it, and the server keeps each pet to one player.

**Goldie's and Cinder's powers.**
- **Goldie, T: Bubble Dash.** For 30 seconds you swim inside a bubble with Goldie leading the way: three times as fast, in any direction (**Space** and **Shift** to rise and dive), and **Space** near the surface leaps you right out of the water.
- **Goldie, G: Lucky Fin.** Your next five casts get a bite almost at once, and rare and legendary fish are much more likely. (Goldie needs a rest before the next one.)
- **Cinder, T: Dragon Flight.** You climb on Cinder's back and fly for 30 seconds, faster than anything else on the island; **T** again to land. Everyone sees you riding the dragon.
- **Cinder, G: Fire Breath.** Cinder breathes a burst of flame the way you face. It melts ice in front of you, and if Biscuit or Mochi is chasing you, they run off from the flames. Others in a room see the fire.

**Hoot and Snowy's powers.** If Hoot or Snowy is your pet, press **T** (or **Lift me up** on the pause card) and your owl grabs you by the shoulders and flies you about for 30 seconds: look where you want to go, **W** to fly, **Space** and **Shift** to climb and dive, faster than flying on your own. The hint counts down. Press **T** again, or run out of time, and the owl glides you gently down. Each owl also has a power of its own on **G** (or its button on the pause card), lasting 20 seconds, with a short rest before the next go (Hoot's is **Owl Eyes**, Snowy's is **Frost Wings**; both are described just below):

**Slinky the snake.** A big black winged snake lives coiled among the roots under the owls' treehouse, by a hollow log. Its owner counts as an owl owner everywhere: they can go into the treehouse and the Sky Palace, the members' lounge, Pemberton serves them, Bazza never eggs them, the helicopter is theirs to fly, and the secret lab's door opens for them. Slinky has all the owls' powers:
- **T** lifts you up and flies you about, with Slinky coiled round your shoulders.
- **G** is Snake Senses: Owl Eyes and Frost Wings at once (see in the dark and through rock, and freeze the sea under your feet).

The one thing Slinky's owner can't do is use the gadgets in the secret lab: they can go in and look, but the gadgets are for Hoot's and Snowy's owners. /tp slinky (or /tp snake) goes to the treehouse.
- **Hoot's Owl Eyes:** you see in the dark (caves and tunnels light up), and ores and crystals within 16 blocks glow through the rock in their colours, along with other players and pets. An amber glow round the screen shows it's on.
- **Snowy's Frost Wings:** the water freezes into ice under your feet as you go, so you can walk or run straight across the sea and lakes (if you're swimming, you come up onto the ice). The ice melts back after 15 seconds and is never saved. In a room everyone sees the ice form under you. Ice is also a block in the picker.

Both work for builders in a room, and everyone sees you hanging from your owl with your arms up.

**Pemberton's pet hotel.** The one thing Pemberton does for everyone: type **/hotel** beside him in the hall (or pick "Pet hotel" from his menu) and your pet checks in for a spa day. It sleeps on a purple cushion in the hall. Type **/hotel** again (after a moment in the bath) and it comes back wearing a tiny fluffy white bathrobe with a pink belt. The bathrobe is a pet accessory, so you can take it off in the skin menu.

**Gruff the goat.** A tidy white mountain goat (a deep chest, a neat shaggy fringe along the belly, slim legs with dark cloven hooves, a long face with a beard and slit-pupil eyes, and smooth horns that sweep back and curl) lives on the very top of the highest of the southern peaks. Adopt Gruff and **T** is a mighty goat leap, great for climbing.

**Pet levels and the pet race.** Pets earn XP from tricks, from using their power and from every minute with you, up to level 5 (the level shows in the pets list). Higher levels make the owls' lift and Goldie's dash last longer (twice as long at level 5) and Gruff leap higher. **/petrace** (or **Pet race** under Games) starts a race: five pets run two laps round the meadow, and for the first 6 seconds you can press **1** to **5** to bet 5 coins. Back the winner and you get 15.

**Gruff's lookout.** Beside Gruff's peak a rock spire rises, with narrow ledges spiralling up to a little plank lookout. Only Gruff's owner can climb it. **E** at the telescope for the view, and 15 coins once a day.

**Pet houses and friends.** Build a pet house, stand by it with your pet and press **E**: your pet moves in and naps there instead of at its usual home (adopt it back from the house; break the house and it goes home). When your pet meets another pet they do a greeting dance and your pet earns XP (more for a new friend). Pets also have three hats: a witch hat, a Santa hat and a sparkler. Pets don't have babies.

**Rusty the fox.** A slim red fox with a white chest and muzzle, black socks, big black-tipped ears, amber eyes and a huge bushy tail with a white tip. He lives on the Mini Isle, a few steps up the beach from the Island Shuttle's airstrip; walk up and press **E** to adopt him. He trots along beside you with his tail swishing. **T** is Rusty's pounce: a long, low leap forward that carries you with him (further as he levels up). **Recruiting Rusty:** if you own an owl (Hoot, Snowy or Slinky), walk up to him and press **E**. He asks whether to recruit him. Say yes and he follows you about alongside your owl, and he no longer waits at the Mini Isle. Test: `node h/fox-recruit.e2e.js`.

**The fox den.** Once Rusty is recruited, owl owners find a den under his home. It is a room of brick, planks and orange cushions with a few lamps, joined to the owls' lab annex by a tunnel. There are three doors and all of them are hidden until then: the **hatch** (a grass cover by Rusty's home, with a pit and a staircase down into the den), a **brick panel** in the den's west wall (it opens onto a ramp up the island's west slope), and a **basalt plug** in the annex's south wall at the tunnel's end. A recruited owl opens a door by walking up to it, and it shuts again a few seconds after they leave. Everyone else is kept out of the den by the same rule that guards the lab.

**Fox den gadgets.** The den has five overpowered gadgets on its floor, for recruited owl owners only: **Fox sprint** (you run more than twice as fast for 3 minutes), **Fox springs** (jump twice as high for 3 minutes), **Shadow cloak** (invisible and off the map for 3 minutes), **Fox guard** (full hearts and a force field for 10 minutes), and **Buried treasure** (75 coins, every 10 minutes). Test: `node h/fox-den.e2e.js`.

**Coco the chimpanzee.** A chimp with dark brown fur, a pale face, big ears, a heavy brow, a pushed-out muzzle and brown eyes. She lives in her own little tree den in the Mini Isle's woods, near the lantern path to the falls: a plank platform on log stilts with a fence, a leafy roof and a bunch of bananas, with plank steps up the side. Walk up and press **E** to adopt her. She knuckle-walks along beside you on her long arms, and when you stop she looks about and tilts her head. **T** is Coco's climb: for 20 seconds (a little longer as she levels up) walk into any wall and you climb straight up it like a ladder, and over the top. Press **T** again to stop climbing. The room server knows her too.

**Pet accessories.** Once you have a pet, the skin menu has a hat (top hat, party hat, crown, bow or beanie), a collar (plain, with a bell, or a bandana) and a saddle (plain or fancy, on Clover's own saddle) for it, each in a colour you choose. They're part of your skin, so everyone in a room sees them; pets in their food form go without.

**Shelly the turtle and Remy the rat.** Two pets. **Shelly** is a green turtle with a domed, scaly shell and a pale belly, who lives on the sand where the waves come in, by the sea nearest the cottage. Her owner gets the members' lounge, business class on the jumbo and the grappling hook. **Remy** is a small grey-brown rat with pink ears and a long, segmented tail, who lives in the yard behind the cottage. He comes along as a pet and has no extra perks. Test: `node h/turtle-rat.e2e.js`.

**Pip, Waddles and Spike.** **Pip** is a fluffy white bunny with long ears who hops about the meadow near the cottage. **Waddles** is a tuxedo penguin who waddles along the south shore, where the sand meets the water. **Spike** is a brown hedgehog with a back of spikes who scuttles in the woods, under a log. None of them gives its owner any extra perks. Test: `node h/more-pets.e2e.js`.

**The pets.** Round toy animals with glinting eyes: **Hoot**, a barn-brown owl with ear tufts and a speckled chest, and **Snowy**, snow white with black flecks, both with heart-shaped faces, layered wings, tail fans and yellow toes; **Goldie**, a fancy goldfish with a sail of a back fin and a long flowing double tail; **Biscuit**, a puppy with floppy ears, a shiny nose, a pink tongue, a red collar with a gold tag and a curly tail; **Mochi**, a grey tabby kitten with pink-lined ears, green slit eyes, whiskers, white paws and a tail that curls up; **Clover**, a chestnut horse with a flowing mane and forelock, a white blaze, jointed legs with white socks behind, and a red saddle on a blue blanket once it's yours; and **Cinder**, a little green dragon with golden belly plates, swept-back horns, amber slit eyes, spikes down its back and tail, bony wings and claws.

**Biscuit and Mochi's power.** If Biscuit or Mochi is your pet, press **T** (or use the button by their name on the pause card) and they turn into their food: Biscuit becomes a dog biscuit and Mochi a pink mochi with a leaf, still hopping along after you. Press **T** again to turn them back. Anyone who walks up to the food can press **E** to eat it, but it turns back at once and chases them, biting about once a second. Each bite takes one of five hearts (they show above the hotbar, with a red flash), and after five bites they're chased all the way home and wake up beside their bed (or on the meadow if they haven't slept in one). Outrun it for 25 seconds and you get away; hearts come back slowly afterwards. In a room everyone sees the food, the chase and the bites, the owner is told who tried, and the server only allows a bite of a pet that really is food.

**Riding Clover.** Clover's paddock has a post-and-rail fence, a gate arch on the road with a sign, a stable with a brick roof, hay and a lamp, and a water trough; nobody can change it. Once Clover is your pet it follows you, wearing a red saddle. Walk up and press **E** (or **Ride** on touch) to get on, and **E** again to get off. On horseback you sit up high, move about twice as fast as walking (**Shift** to gallop, faster than sprinting), jump higher, and hop up two-block steps that stop you on foot; Clover swims you across water too. Flying, boarding the jet or swapping pets gets you off. In a room everyone sees you in the saddle with Clover under you.

**Slinky is big, black and flies.** Slinky is a big black snake (more than twice the size), with grey scales, a purple diamond back, red eyes and a pair of bat wings. Slinky flies along beside your shoulder instead of slithering, flapping its wings, and bobs about when you stop.

**Otto, Ziggy and Ferdinand.** **Otto** is a sleek brown otter who lives on the riverbank, where the water meets the grass. **Ziggy** is a fuzzy bumblebee who buzzes about the flower meadow near the hives, and flies like the owls do. **Ferdinand** is a green frog on a lily pad at the pond's edge, who puffs his throat. None of them gives its owner any perks. Test: `node h/more-pets-2.e2e.js`.

**Yasha the yak.** A big, shaggy yak with a hump on his shoulders, a long skirt of hair, a fringe over his eyes, curved horns and a bushy tail. He grazes on the high meadow, and when he's standing still his head dips down to the grass. He has no extra perks for his owner. Test: `node h/yak.e2e.js`.

**Riding Yasha.** Once Yasha is your pet, walk up to him and press **E** to ride him, the same as Clover. He's a sturdier, slower ride: about 6.5 blocks a second at a walk, and 10 at a trot with Shift. Test: `node h/yak-ride.e2e.js`.

## Characters and town

**The Island Shop.** A wooden kiosk with a striped red and white awning, balloons and goods on the shelves stands just south of where you start, kept by Polly the parrot, who watches you and squawks. Your coins show at the top left: you start with 25, earn more by catching fish (2 to 30 each, by rarity), cracking Bazza's eggs (3), finishing a race (15) and calling in at the shop once a day (20). Press **E** by Polly to shop: an ice cream (all your hearts back, and a cone to hold), a pet treat (a happy trick), a party balloon (hold it for a minute and you float down gently from anywhere; others see it), a confetti popper, and four hats for you to keep: a top hat, a party hat, a pirate hat and a cowboy hat. Bought hats unlock in the skin menu (the others show a lock), and every hat fits rod creatures' box heads as well as people; rod creatures hold their ice cream and tea beside their heads. **Esc** or **E** closes the shop. Coins and hats are kept in your browser.

**Bazza, Biscuit and Mochi's ostrich.** A big ostrich with a long pink neck, huge eyelashes and a cork hat hangs about on the path outside the cottage gate, doing odd jobs for Biscuit's and Mochi's owners in a broad Aussie accent ("G'day boss!", "No wukkas, mate", "Strewth!"). When the porta-potty floods the front garden he grabs a mop and cleans it up, so it drains away in 20 seconds instead of two minutes; he gets on with it by himself after a few seconds, or straight away if one of his bosses presses **E** by him. Every few minutes he legs it off to lay a clutch of giant ostrich eggs at someone's place (by their bed if they have one, or wherever they are) and runs back: the eggs are big and in the way until you crack them (anyone can, anywhere). He never lays them for Hoot's and Snowy's owners (they'd have his guts) or his own bosses, and his bosses can send him off with **E**. Anyone else who bothers him is told to rack off. In a room the host's game sends him off, so everyone sees the same run and the eggs land for everyone.

**The Island Nations.** A white stairway with a rail and a blue flag in the west of the meadow (/tp un) goes down to a marble assembly hall. The island's nations sit in a horseshoe facing the podium under the Island Nations emblem:
- the Owl Republic
- the Kingdom of Biscuit & Mochi
- Atlantis
- the Dragon's Den
- the Paddock
- the Serpent State
- Bazza, in the observer's seat

Walk up to the podium and press **E** to put the next resolution to the vote: an island holiday with fireworks, banning seagulls for 5 minutes, world peace (everyone's hearts back), sanctioning Bazza (no egg runs for 10 minutes), abolishing night (or bringing it back), and a 10 coin bonus for every citizen. They always pass (Bazza always votes no). The hall can't be changed.

**Bazza FM.** A speaker on a pole in the cottage's front garden plays Bazza's radio show, with a jingle every few seconds when you're near: the weather, traffic (Bird Air), ads for Bazza's Taxis, news from the Island Nations, and terrible songs ("🎵 Waltzing Ma-ostrich 🎵"). Press **E** by the speaker to turn it off, or back on.

**The seagull mafia.** Every few minutes, if you're out in the open wearing a hat, three big seagulls land in front of you: the Don, in a tiny fedora, and two heavies. "Nice hat ya got there. Shame if somethin' happened to it. Ten coins." Press **E** within 15 seconds to pay. Don't, and they fly off with your hat (you can put it back on from the skin menu). A Pemberton polish, the force field, or shooing the gulls keeps them away.

**Flapper the mallard.** A mallard in a headset, with binoculars round his neck, has secretly been running the airport's control tower all by himself. He's a mad keen plane spotter: whenever the Bird Air jet, Bird Air Express or the helicopter comes into view he raises his binoculars, shouts out its tail number and writes it in his spotter's log. There's a little open window on the west side of the tower's glass cab. When an owl owner flies up and finds him, he quacks, packs his headset and goes off to help Pemberton. After that he waddles about the treehouse hall beside Pemberton, chatting, and Pemberton's menu has **Flapper: radio the tower**, which brings Bird Air's jet to the dock nearest you, and **Flapper's spotter log**, which shows how many times he's seen each aircraft.

**The Island Gazette.** The island keeps a diary of the day: eruptions, lab break-ins, raid alarms, Island Nations resolutions, Bazza's eggs, jet crashes, kraken sightings and taxi rides. The first time you play on a new day, yesterday's paper is waiting in your mailbox, with headlines like "EGG-STRAORDINARY!" and "BIRD AIR DOES IT AGAIN".

**Ember's Forge.** Beside Ember on the volcano's rim there's an anvil and glowing coals. Press **E** there to shop for two hats you can only get at the forge: the 🔥 flame hat (40 coins), and the 🐉 dragon helm (75 coins), with horns and a ridge, which makes you fireproof against lava and magma while you wear it.

**Bazza's Taxis.** Press **E** by Bazza (if he's not your pet, or every third time if he is) and for 5 coins he gives you a ride on his back. He's very fast and very rude ("Hop on, ya drongo"), and seven times out of ten he "takes a short cut" and flings you into the sea near where you wanted to go.

**Badges and the map.** The Paused page has a list of badges (29 in all), such as Crashed the Express, Found Axel, Business class, Pilot licence, Kaboom and Treasure hunter, each ticked when you've earned it. The island map (M) is in the ISLND style: black labels, square markers, where every pet lives, the red Express and the submarine, the shop, Gruff's lookout, the night market after dark, and the treasure X.

**Polly's quests.** Polly at the Island Shop has three little jobs for you each day (catch fish, ride the balloon, place blocks, walk 400 blocks and so on): 10 coins each and 15 more for all three. They're listed in the shop and with **/quests**.

**The photo album.** Every photo you take in photo mode (O, then P) is kept small in the album on the Paused page, up to 12. Click one to see it bigger, ✕ to delete it.

**More badges.** Home sweet home, Pet pals, Full throttle, Up up and away, Fun of the fair, Spelunker, Polly's helper and Night fever.

**The porta-potty.** A blue porta-potty stands outside the hedge at the back of Biscuit and Mochi's cottage (**/tp potty**). Anyone can use it: open the door, step in and press **E**. Every third flush is one too many: a pipe bursts in the cottage's front garden, which fills with brown sewage for two minutes (it slows you down while you wade through it). In a room the count and the flood are shared.

**Pemberton, the owls' butler.** A sleek emperor penguin (a tall streamlined body, a white front warming to pale yellow at the throat, golden ear patches, small dark eyes, a long slim bill with an orange stripe, flat flippers and dark webbed feet) dressed in a fitted tailcoat with satin lapels and long tails, a stiff wing collar and a deep red bow tie, a pocket square, crisp shirt cuffs, a gold watch chain and a gold monocle, carrying a silver tray under a domed cover, keeps the owls' treehouse. He waddles up and down the hall on the room's clock, greets Hoot's and Snowy's owners when they come home, and stops to face you when you walk up. He is, frankly, overpowered. Press **B** (or **E**) by him for his service (anywhere else **B** still opens the block picker): tea (all your hearts back and a minute of running fast), a snack for your owl, a polish (seagull poop off, and gull-proof for three minutes), clearing all of Bazza's eggs near you, mending the lighthouse lamp (no blown fuses for ten minutes, storm or not), fine weather, a fireworks show just for you, bringing the helicopter round, shooing every seagull away for two minutes (no poop, no pet-snatching), day or night at once, and teleporting you in a puff of smoke to the Sky Palace, the lighthouse lamp room, the Island Shop, East Beach, the helipad or the meadow. He also pops up out of nowhere to look after his owners: catching them when they fall from high up, bringing tea when their hearts are low and wiping off seagull poop. Anyone else who wanders up to the treehouse is politely launched off the property. He has lots to say, and it changes with who you are, your owl, the time of day, the weather and what's been going on (Bird Air's crashes, the cottage's sewage, your coins), and he doesn't repeat himself.

## Playing together

**Fishing.** Stand on any jet dock and press **Q** (or **Fish** on touch) to cast; a red and white bobber lands on the water in front of you. When it dips, press **Q** quickly to reel in, or it gets away. There are twelve fish in four rarities (common, uncommon, rare and legendary), and each dock has a rare fish of its own: the glow eel at East Beach, the icefin at North Shore, the angelfish at South Shore and the clownfish at West Bay. A caught fish leaps out of the water to you. Everything you catch goes in the **fish book** on the pause card (kept in your browser), with ??? and a hint for the ones you haven't found. In a room others see your line and bobber.

**Playing together.**
- **Chat:** press **Enter** to type and Enter to send. Your words pop up in a bubble over your head and in the chat log; the server keeps them short and plain.
- **Emotes:** press **X**, then **1** wave, **2** dance, **3** sit, **4** cheer or **5** clap (or click one), or type /wave, /dance and so on in chat. Moving stops them; everyone sees them. Rod creatures emote their own way: they wave a tendril (or tilt and nod their head), spin round to dance, squash down to sit, bounce with a spinning head to cheer (their effect bursting out), and pulse their head to clap.
- **Pet tricks:** press **Y** and your pet sits, spins round, jumps for joy or dances, a different one each time, and others see it too.
- **Tag:** the host starts a two-minute game from **Games** on the pause card. Whoever is it has a red IT! sign over their head; touch someone to pass it on (no tagging straight back). When time's up, the least time spent as it wins. The server checks every tag.
- **The horse race:** **Race to the campsite** puts you on the start line at the meadow, counts down 3, 2, 1, GO, and times you through six glowing rings over the bridge and down the road to the campsite (ride Clover for the best time). Your best time is kept. In a room the host starts a race for everyone, and finishing places are announced; the server won't accept impossible times.
- **Holding the jet:** when the jet is waiting at a dock, the host or an admin (or you, alone) can **Hold the jet** there from **Games**, so everyone has time to board, then **Send the jet on**. Nobody else can call it away while it's held.

**Fireworks.** **/fireworks** sets off a show of a dozen rockets in front of you: they climb on a spark trail and burst into balls, rings and crackles of colour. **/fireworks palace** launches them over the Sky Palace. Anyone can, every few seconds, and in a room everyone sees the same show. Best at night.

**The sky course.** 43 wide, easy platforms (3 by 3, with 1-block gaps) snaking back and forth in four long rows high over the meadow, each row one block higher than the last. Press **E** on the glowing pad on the meadow's east side to go up to the green start. The timer starts when you step off it. Land on the three gold checkpoints (one at the start of each new row); fall off and you're put back on the last one. Flying cancels your run. The black and white finish stops the clock, keeps your best time, and pays 20 coins the first time each day.

**Capture the flag.** **/ctf start** (the host, in a room) splits everyone into Red and Blue.
- Red's flag stands on the lighthouse islet; Blue's is on Volcano Island's north shore.
- Run into the other team's flag to grab it, then bring it home to your own flag (while yours is still there) to score.
- Touch an enemy carrying your flag and it flies home.
- First to 3 captures wins, with fireworks. A banner shows the score.
- /ctf red or /ctf blue switches team, /ctf drop drops the flag, /ctf stop ends it.
- On your own you're Red, for practice. In a room the server keeps score.

**Hide and seek and build battles.** In a room, the host can start **Hide and seek** (under Games, or /hide). One player is picked to seek and counts to 15, frozen, while everyone else gets the disguise kit and hides. The seeker tags hiders by getting close; find everyone within four minutes to win. **Build battle** (/battle) gives everyone a theme and three minutes to build it, then 30 seconds to vote with **1** to **9** for the best build that isn't yours. Most votes wins. On your own it's just the theme and the clock. Circuits are shared too: everyone in a room sees everyone's pistons, doors and flying machines move, because every screen runs the same circuit from the same lever and button presses.

**DJ Bazza's disco.** Every night at the campsite there's a dance floor that flashes to the beat, a mirror ball with coloured beams, and DJ Bazza on the decks. **E** at the decks requests the next song. **/disco on**, **off** or **auto**.

**Letters, gifts and teams (in a room).** **/letter Name message** sends a pigeon flying to them with your letter. **/gift Name 10** gives them coins, **/gift Name hat pirate** gives away one of your shop hats, and **/gift Name glow** shares a glow block colour. **/team red** (or blue, green, yellow) joins a team; **/team base** plants your team's flag where you stand for everyone to see; **/team deposit 10** and **/team withdraw 10** use the team's shared bank, which the room keeps.

**The racing league.** The Paused page shows your best times for the speedboat race, the sky course and the jet ring race, and in a room the best in the room and who set it.

**Messages in bottles.** Stand by the sea and type **/bottle** and a message: you cork it in a green glass bottle and throw it out, and it splashes down and bobs away over the waves. In a room it washes up on a beach somewhere for someone else to find (the room keeps them until someone does). On your own, an islander finds it and their reply washes up a few minutes later. Every day a bottle from one of the islanders (Pemberton, Bazza, the Captain, Flapper, Polly, Ember, the stork…) washes up on a beach too. Bottles lie glinting on the sand: walk up and press **E** to uncork one and read the note. Whoever finds a bottle first gets it. Reading one earns the Message in a bottle badge.

**Chat bubbles and reactions.** Chat pops up over your head in a speech bubble with your name on it, wrapped onto up to three lines, that bobs gently and fades away. In a room others see three dots over your head while you type. Press **X** for the emotes bar and **6** to **0** for emoji reactions (👍 ❤️ 😂 😮 🎉), tap one on the bar, or type **/react** with like, love, laugh, wow, party or sad: a big emoji pops out over your head and floats up for everyone to see.

## Commands and admin tools

**Chat commands.** Press **Enter** and type a command instead of a message (**/help** lists them all in the chat log; commands aren't said out loud):
- **/spawn** *[name]* puts a **test dummy** in front of you: an orange-vested mannequin in a yellow cap with a name label, which drops to the ground and stands there. It's for trying things out, and the helicopter's rope can snatch it up too. **/despawn** removes the one nearest you and **/clear** removes them all (up to 12 at a time; they aren't saved).
- **/spawn jet** and **/spawn heli** (or *helicopter*) bring the island's jet or helicopter to you, parked on the ground just in front of you: the jet pointing the way you look, the helicopter with its nose towards you. The jet waits there until someone flies it, calls it to a dock, or **/despawn jet** sends it flying home to East Beach (the departures board shows it as a private flight meanwhile). The helicopter stays where it's put, like always, until someone flies it or **/despawn heli** puts it back on its pad at North Shore. Neither can be moved while someone is flying it. In a room only the host and admins can do this, and everyone sees it.
- **On phones and tablets** tap **Chat**: the box opens at the top of the screen (so the keyboard doesn't cover it) with taps for common commands underneath — /help, /spawn, /spawn jet, /spawn heli, /despawn, /fly, /home, /where. Tap Chat again, or close the keyboard, to put it away. Flying the helicopter adds **Rope**, **Let go** and **Bridge** buttons.
- **/tp** *x y z* teleports you to a spot, and **/tp** *name* to a player or a dummy. **/tp jet** and **/tp heli** take you to the jet and the helicopter (standing beside them; aboard the jet if it's flying, or by the helicopter's door with your parachute open if it's hanging in the air), and **/tp** and a pet's name (or its home's: *hoot*, *snowy* or *treehouse*, *goldie*, *biscuit*, *mochi* or *cottage*, *cinder* or *den*, *clover* or *paddock*) to that pet's home. Cinder's den takes you to its arch when Cinder belongs to someone else. **/home** takes you back to your bed or the meadow, and **/fly** starts or stops flying.
- **/pet** *name* adopts a pet (**/pet none** sends yours home); in a room the host and admins can change someone else's with **/pet** *player* *pet* (e.g. /pet Gus mochi). **/kill** *player* (host and admins) kills a player; **/kill me** works anywhere. **/jet** *dock* calls the jet (east, north, south or west), **/block** *name* puts a block in your hand, and **/where** says where you are.
- The emotes work too: **/wave**, **/dance**, **/sit**, **/cheer**, **/clap**.
- In a room only the host and admins can spawn and clear dummies (the server checks), and everyone sees the same ones. The rest work for anyone. Nothing gets you out of the helicopter if you've been kidnapped.

**Host and admin tools.** On your own island you can use all of these; in a room only the host and admins can (the server checks), and everyone shares the result:
- **/time** *day, night, dawn, dusk, noon, midnight*, or a time like *20:30* or *7pm*. The sky light dims and warms with the hour: golden at dawn and dusk, dark blue at night with stars and a moon, while lamps and crystals keep glowing and caves look the same. **/time cycle** lets the day run on (a whole day every 20 minutes); **/time stop** holds it. Sleeping in a bed at night on your own island brings the morning.
- **/weather** *clear, rain, snow* or *storm*. Rain and snow fall round you (not under a roof or under water); a storm darkens the sky and flashes with lightning.
- **/announce** *message* shows a big message across everyone's screen, with who sent it.
- **/freeze** *name* (or *all*) freezes a player in a block of ice: they can't move, build, ride or use commands until **/unfreeze** *name*. The host can't be frozen, and only the host can freeze admins.
- **/give** *name block* (or *all*) puts a block in someone's hand.
- **/paste** and **/undo** (below) in a room.

**Building tools** (for everyone):
- **/lock** *[size]* locks the build round you, from just under your feet up to the sky, 21 blocks across by default (up to 33, or 65 for the host and admins). Only you and the host can change anything in it; gold posts mark it out. **/unlock** while standing in it lifts it (the host and admins can lift anyone's; **/unlock all**), and **/locks** lists them. Up to 3 each; they can't overlap someone else's; they go when you leave the room.
- **/pos1** and **/pos2** mark two opposite corners (the block you're looking at, or *x y z*), shown by a blue box. **/copy** copies everything between them (up to 64 each way), **/rotate** turns the copy a quarter turn, and **/paste** puts it down where you're looking (or at *x y z*); add *air* to paste the empty spaces too. It skips anything fixed or locked. **/undo** takes the last paste back.
- **/save** *name* keeps the copy in this browser, **/load** *name* brings it back (any day, on any island), **/builds** lists them and **/forget** *name* deletes one.

**Blueprints.** Select a build with /pos1 and /pos2, /copy it, then **/blueprint** turns it into a code starting ISLND1: (copied to your clipboard). Anyone can type /blueprint and the code to load it, then /paste it.

## Building and blocks

**Beds, doors and the block picker.** Press **B** (or the **+** at the end of the hotbar) to open the block picker: a panel of rounded 3D blocks with every block in the game, including the **Bed**, **Door** and twelve plain colours (red, orange, yellow, green, cyan, blue, purple, pink, brown, black, grey and white). Pick one and it goes in your selected hotbar slot; the hotbar shows 3D blocks too. A bed is two blocks long (the head goes the way you're facing) and half a block high, with a wooden frame, a red quilt, a pillow and a headboard; you can stand on it. A door is two blocks tall and sits between the walls either side of it. Right click (or **E**) on a door to open or shut it; open, it swings back against the wall and you can walk through. Breaking either half of a bed or door takes the whole thing. Anyone can open and shut a door, even in a house that can't be changed, and the server allows exactly that and nothing more.

**Slabs, stairs and slides.** All in the block picker (**B**). **Slabs** (wood or stone) are half a block high. **Stairs** (wood or stone) go down facing the way you look, so you walk straight up them away from you. You step up half a block without jumping, so stairs and slabs are just walked up. A **slide** is a smooth red ramp, high at your end and sloping down the way you face: step on and you whizz down it, faster and faster, steering a little as you go.

**Slabs and corner stairs.** A slab placed on the side of a block sits in the bottom half of its cell, as before. Place one on the *underside* of a block and it sits in the top half (a top slab). Put a slab on the top of a matching slab and the two make a whole block (a double slab), or craft one from two slabs. Corner stairs are L-shaped pieces with a raised quarter in the corner, four ways round, in wood (three planks in an L) or stone (three stone in an L). `h/slabs-corners.e2e.js` checks them.

**Mining and placing have animations.** Each hit on a block throws a few flecks of its colour out of it (and a bigger burst when it breaks), and placing one puffs a few flecks out of the new block. Digging also shows on the block: cracks grow through ten stages as the dig goes on and fade a moment after you stop, and your arm swings down and back with each hit (and with each placement). `h/animations.e2e.js` and `h/mining-animation.e2e.js` check it.

**Bedrock can be dug, and placed.** Bedrock is the toughest block you can dig: bare-handed it takes about 38 seconds per block (quicker with a better tool, and instant in creative), and you can pick it up from the picker and place it as a very strong building block. Only the very bottom layer of the world stays unbreakable.

**Cherry blossom.** The cherry trees on the Mini Isle are made of real pink blossom leaves, a new block. It isn't in the block picker at first: break some off a cherry tree and **Cherry blossom** joins the picker (**B**) for good.

**Wool, carpets and glass panes.** In the block picker (**B**): soft knitted **wool** in all twelve paint colours, thin **carpets** in the same colours (you walk straight on to them), and **glass panes**, thin sheets of glass that join up with the panes, glass and walls beside them.

**Zip lines.** Put down two **zip line posts** (in the block picker) at different heights and a cable strings itself between them: each post links to the nearest other post up to 96 blocks away. Stand under the line near its high end and press **E** to grab the hook and whizz down to the low post; **Space** lets go, and you let go by yourself when your feet touch the ground. Lines come from the blocks alone, so everyone in a room sees the same ones.

**Signs and fences.** Both are in the block picker (**B**). Place a **sign** (a post with a board, facing you) and the chat box opens for you to write on it (up to 60 characters, wrapped to fit); right click a sign to change the words. You can walk through a sign's post, and breaking it takes its words too. In a room the server keeps the words (only someone allowed to change that block can write on it), so everyone reads the same thing, even people who join later. A **fence** is a post with two rails that join up to fences and walls beside it; it's a block and a half tall, so you can't walk or hop over it (but you can stand on top).

**Ghost blocks.** Killing a wisp in survival leaves **ectoplasm** (a ghostly item). Two ectoplasm, shapeless in the crafting grid, make four **ghost blocks**: pale teal, see-through like glass, with bright edges and a faint shimmer, and they give off a little light. They're solid, so you can build with them, and they're in the creative picker. Test: `node h/ghost-blocks.e2e.js`.

**Corner stairs.** A corner stair is a full half-block with one quarter standing on it. Stand on the quarter and you're a whole block up; stand on the rest of the half-block and you're half a block up. A body is 0.6 wide, so it can only stand on the quarter's centre, the far corner of the cell, or beside the quarter. Test: `node h/corner-stairs.e2e.js`.

**Inner corner stairs.** The concave counterpart of a corner stair: a half-block with three quarters standing on it, leaving one quarter open as a notch. Stand on any of the three solid quarters and you're a whole block up. Crafted from three planks (or three stone) in a 2x2 grid, four at a time, and turned to face you when you place them like the outer corners. Test: `node h/inner-corners.e2e.js`.

## Redstone and machines

**Redstone.** The block picker has a set of redstone parts for building circuits:

- **Spark wire** lies flat on the ground and joins up with the wire and parts beside it. It also runs up or down one block, so it can climb a staircase. It's a dull blue-green, and glows bright blue-green when it carries power, and the power gets one weaker each block, so a signal reaches 15 blocks.
- **Lever:** right-click to flip it on or off.
- **Button:** right-click to press it. It stays on for a second, then pops back up.
- **Pressure plate:** on while anyone stands on it.
- **Redstone block:** always on.
- **Redstone lamp:** lights up when powered.
- **NOT gate:** on unless its back is powered. It points the way you face when you place it, and powers the block in front.
- **Delay:** passes the signal from its back to its front a moment later.
- **TNT:** a second and a half after it's powered, it blows a hole about five blocks across and throws you if you're close. It sets off any TNT it reaches. It can blow up bases (a campsite, a cottage, a den, the Hidden Hollow, team bases, the bunker), but never the owl labs (the lab, its annex, its secret room, the vault and the shaft), and it never touches bedrock, water, lava, the meadow floor, a locked spot, or another player's room.
- **Note block:** plays a note when powered. The block under it picks the pitch.

A door next to power swings open, and shuts again when the power goes. Circuits tick ten times a second. NOT gates and delays make clocks, and wire is an OR. In a room only lever flips and button presses are sent; everyone's screen works out the rest from them, so everyone sees the same circuit. Anyone can flip a lever or press a button anywhere, just like opening a door. Lava and redstone are kept when you reload, like every other block.

**Slime blocks and flying machines.** Slime blocks are in the picker. Anything touching a slime block moves with it when a piston pushes or pulls the slime; fixed things like the meadow floor just don't stick. If a slime block in the moving group also touches the piston on a side (not its face), the piston gets carried along too, and the whole contraption shuffles one block on. Observers that move with it notice and fire again, so a flying machine keeps going until it hits something it can't push. Stand on top for a ride. **/machine** builds a working one in front of you: put a block in front of the observer's face to set it off.

**Rails and minecarts.** Rails and powered rails are in the picker. Rails join up with the rails beside them, curving round corners and running up or down a block. **E** on or next to a rail puts you in a minecart that rolls along the track, round the bends and up and down the slopes; **W** gives it a push. A powered rail boosts it when it has spark power and brakes it to a stop when it doesn't. **E** gets you out.

**Spark doors and the daylight sensor.** A spark door is a metal block with a blue-green edge. Power one and every spark door block joined to it opens, so you can build a door any size. The daylight sensor gives spark power at night, so lamps can switch on by themselves.

**More spark parts.** Six more things in the picker:

- **Display block:** shows the spark power reaching it as a digit, 0 to F (15 right next to a source, one less for each block of wire).
- **Elevator pad:** give it power and step on, and it carries you straight up until a ceiling stops you. Walk off the side to get off.
- **Conveyor belt:** faces the way you look when you place it; powered, it carries you along.
- **Paint bucket:** a tool, not a block. Click a coloured patch (colour blocks, wool, carpet or glow blocks) and the whole joined patch turns the next colour.
- **Beat block:** a power source that pulses on and off in time.
- **Pet house:** see below.

**Pistons and observers.** Three more redstone parts are in the picker:

- **Piston:** when powered, it pushes the blocks in front of it one block along, up to 12 at a time, and pulls back when the power goes.
- **Sticky piston:** the same, but its green face drags the block in front back with it.
- **Observer:** watches the block in front of its face. The moment that block changes, it gives a short pulse out of the red light on its back.

Pistons push the way you face when you place them. Place one while looking straight down and it pushes up; place one looking straight up and it pushes down. Observers watch the way you face in the same way.

What a piston can and can't move:

- Wire, levers, buttons, plates, gates and carpets in the way get crushed.
- Bedrock, obsidian, beds, doors, signs, zip line posts, ostrich eggs and extended pistons won't move, and nor will anything in a fixed building or the meadow floor.
- A piston pushing into you shoves you along, and one pointing up launches you.
- Breaking a piston's head breaks the piston too.

In single player whatever pistons move is saved. In a room every screen works it out the same way from the levers and buttons, so nothing extra is sent.

## Survival, crafting and combat

**Creative and survival.** There are two ways to play, switched with **/gamemode creative** or **/gamemode survival** (or **/gm c** and **/gm s**), or under **Settings → Game mode**. A badge in the corner says which you're in.

- **Creative** (the default) is the island as it's always been: every block in the picker, as many as you like, flying, and blocks break at a touch.
- **Survival** is the Minecraft way. You only have the blocks you've mined: the hotbar shows how many of each you've got (slots you've none of go faint), the picker (**B**) shows only what you own, and placing a block uses one up. Breaking takes time: hold the button and cracks spread across the block (leaves and glass are quick, dirt and sand half a second, wood a second, stone one and a half, ores two, obsidian five; stop for a second and it starts again). A sword or spear in hand digs faster, the better it is. Falls of more than three and a half blocks hurt (half a heart for each block over three), unless you land in water or on slime, and there's no flying (vehicles, the potato and zip lines still work).

In both modes whatever you break goes into your inventory: the block itself (grass gives dirt), coal, copper and diamonds from ores, and sometimes a stick or an apple from leaves (or berries from grass).

**Hunger (survival).** Five drumsticks sit above your hearts, in halves. They go down slowly as time passes, and faster as you walk, jump and dig. Well fed (four drumsticks or more) your hearts come back, each one costing a little food; below that they don't; and with nothing left you starve, losing half a heart every four seconds down to one heart (the drumsticks shake when you're low). Eat from your inventory (**I**, or **B** then **Crafting**): click a food under **Food**, or type **/eat**, which picks the biggest food that won't go to waste (and never your golden apple unless you ask: **/eat golden apple**). Every fish you catch goes in your bag.

| Food | Drumsticks | Where from |
|---|---|---|
| Berries, raw fish, a potato, a cookie | ½ | berries, wheat, carrots and potatoes turn up when you dig grass (and carrots and potatoes in soil); fish from fishing |
| Apple, carrot | 1 | apples fall from leaves now and then |
| Bread | 1½ | 3 wheat in a row |
| 4 cookies | ½ each | wheat and berries |
| Fried egg | 1½ | an egg (break one of Bazza's) and coal |
| Cooked fish, baked potato | 2 | a fish or potato and coal |
| Mushroom stew | 2½ | 2 mushrooms (from deep stone and gravel) over a plank, in a bowl shape |
| Apple pie | 3 | an apple, wheat, berries and an egg |
| Cake | all 5 | berries along the top, egg, apple, egg in the middle, wheat along the bottom |
| Golden apple | all 5, and full hearts | 8 gold round an apple |

**Potions.** Brew them in the crafting grid. First make glass bottles (three glass in a V make three; glass is sand and coal), then put a bottle in the grid with an ingredient or two. Drink one from your inventory (**I**, under **Potions**) or with **/drink** and its name (**/drink speed**, **/drink heal**…), and you get the bottle back. The effects you're under show in the top corner with how long they've got left. They work in creative and survival.

| Potion | Brew a bottle with | What it does |
|---|---|---|
| ❤️ Healing | an apple and berries | 2 hearts back at once |
| 💗 Regeneration | berries and a mushroom | half a heart every 2 seconds for 30 seconds |
| ⚡ Swiftness | copper | run half as fast again for 90 seconds |
| 🐇 Leaping | a carrot | jump much higher for 90 seconds |
| 🌙 Night Vision | a carrot and gold | see in the dark for 3 minutes |
| 🔥 Fire Resistance | magma | lava, magma and fire can't hurt you for 3 minutes |
| 🪶 Slow Falling | wheat | drift down gently, with no fall damage, for 90 seconds |
| 👻 Invisibility | spark dust and a mushroom | nobody in the room can see you (or your pet) for a minute

Polly's ice cream, the snack fridge and Pemberton's tea fill you right up, the Hollow's marshmallows by two drumsticks, and you come back full after dying. Creative has no hunger.

**Crafting, like Minecraft.** **B** opens the block picker, and its **🛠️ Crafting** button opens your inventory with a 2×2 crafting grid; right click a **crafting table** (or **E** by it) for the full 3×3 grid. Pick something from your bag, click squares in the grid to put one in each (click a square again, with nothing picked, to take it back), and when the pattern matches a recipe the result appears on the right: click it to craft. Mirror images work, and **Clear** (or closing) hands everything back. The **recipe book** underneath shows every recipe with its pattern: **Craft** makes it straight from your inventory (turning logs into planks and planks into sticks for you if need be), and **Show in grid** lays it out. In creative, **Creative supply** gives you 64 of every material, except spark dust (that you still have to find, in the owls' lab or the Glimmer). Recipes (P is planks, S a stick, C stone, granite, basalt or deepslate, M the material):

| Makes | Pattern |
|---|---|
| 4 planks | 1 log, anywhere |
| 4 sticks | P over P |
| Crafting table | 2×2 of P |
| Sword | M over M over S (spark: spark, spark, diamond) |
| Spear | M in a corner, S in the middle, S in the far corner (spark: a diamond there) |
| Armour | M M M M M M M M in a chest shape (the top middle empty) |
| Shield | P C P / P P P / · P · |
| Bow | · S P / S · P / · S P |
| 8 arrows | C over S |
| 4 fire arrows | coal over C over S |
| 4 throwing knives | C and S on a diagonal |
| 2 grenades | C over coal |
| Rope | S S S in a row |
| 6 slabs, 4 stairs | 3 in a row; a staircase of 6 (wood or stone) |
| 3 fences, 3 doors, 3 signs | P S P twice; 2×3 of P; 2 rows of P over a stick |
| Bed | 3 wool over 3 P |
| 2 glass | sand and coal |
| Bricks, sandstone | 2×2 of clay, 2×2 of sand |
| Lamp | glass round a piece of coal (a plus) |
| TNT | sand and coal in a checkerboard |
| Cooked fish | a raw fish and coal |

**Swords, armour and the crafting table.** Hotbar slot **0** is the item slot: press **0** to hold your item, and **0** again to swap to the next one you own (your swords, and the King's trident if you've got it). What you hold shows in your hand, for you (in first person it's at the side of the view) and for everyone else in a room, and so does your armour (a helmet, a chest plate and shoulder pads in its colour). Swords and armour come in five kinds, each stronger than the last:

| | Sword hits for | Armour takes | Made from |
|---|---|---|---|
| Wood | 1 heart | 15% | wood |
| Stone | 1½ hearts | 30% | stone (and a bit of wood) |
| Copper | 2 hearts | 45% | copper (and a bit of wood) |
| Diamond | 3 hearts | 60% | diamonds (and a bit of wood) |
| Spark | 5 hearts | 80% | spark dust (and a diamond) |

Everything spark is teal: spark swords glow teal, and spark armour is its own design, dark teal plate with glowing seams, a visored helm with a glowing crest and fins, a glowing core gem on the chest, layered pauldrons, bracers, greaves and specks of spark dust drifting round you. The spark dust chests, the spark block (the old redstone block) and Bird Air Express's Spark Dust trail are teal too. Rod creatures get armour made for their shape: a boxy helm round their painted cube head that leaves the face showing (a brow band and a chin band at the front), a collar under the head and a hoop round their rods; spark armour adds glowing edges, a crest, a core gem and drifting spark dust.

**Getting hurt.** Whenever you take damage (a sword, a pet bite, lava or magma) your character flashes red and recoils, red sparks fly off and your view shakes; everyone in the room sees you flash. Test dummies flash too when you hit them.

You collect materials by mining (see Crafting above): logs to turn into planks and sticks, stone, copper from copper ore, diamonds from crystal ore and coal from coal ore. **Spark dust** only comes from the four purple chests in the owls' lab (two in the hangar, two on level 2): **E** by one for 25 spark dust; it fills up again after 10 minutes. The **crafting table** is in the picker (and craftable from 4 planks): place it and right click it (or **E**) for the 3×3 grid. Armour is worn as soon as you make it (the best you have).

With a sword in hand, left click swings it at the nearest player or test dummy in front of you (anywhere else it breaks blocks as usual). You have five hearts, shown in halves, with your armour's shield next to them; a hit takes the sword's damage less what your armour takes, and run out and you die (with the YOU DIED screen). Hearts only start coming back eight seconds after the last hit, and a force field or god mode blocks hits. Test dummies (**/spawn**) have five hearts too, show the damage, and get knocked out and pop back. In a room the server only lets a hit through from someone standing close by.

**The shield.** Craft a shield at the crafting table (planks round a stone): a heater shield of dark planks with a steel rim and boss and a teal spark star. Once you have it, it's carried on your other arm, so you can hold a sword and a shield at once. With a sword (or the shield itself) in slot 0, **hold right click** to raise it in front of you: you move more slowly, and any hit from in front bounces off with a clang and a spray of sparks (a hit from behind still gets you). Everyone in a room sees your shield, and sees it go up.

**Bows and arrows.** Craft a bow at the crafting table (sticks and planks), and arrows 8 at a time (stone over a stick). With the bow in slot 0, **hold right click** to draw it (the hint shows how far) and let go to shoot: the longer you draw, the faster and further the arrow flies and the harder it hits (1 to 3 hearts). Arrows arc down, stick in whatever block they hit, and a shield blocks one from the front. The slot shows how many arrows you have left. In a room everyone sees your bow drawn and your arrows fly, and the server lets a hit through from up to 70 blocks away.

**Fire arrows.** Mine coal ore for coal, then craft fire arrows at the crafting table, 4 at a time (coal over stone over a stick). They glow and trail flames, and while you have any they're shot first (a button on the crafting table switches to plain arrows first; the 🔥 on slot 0 shows which is next). A fire arrow sets wooden blocks alight where it lands (and the wood touching them), and they burn away; it lights TNT; and anyone it hits catches fire, losing half a heart a second for three seconds on top of the arrow's hit, unless they jump in water. Fireproof players (with Cinder, the dragon helm or Ember's blessing) and force fields don't burn, a shield stops it from the front, and an arrow through water goes out. It won't burn houses, fixed buildings or, in a room, anywhere you couldn't build. In a room everyone sees fire arrows fly and sees who's burning.

**Spears.** Craft a spear at the crafting table in wood, stone, copper, diamond or spark (the material at the tip, sticks for the shaft). A spear hits as hard as the sword of the same kind but reaches 5 blocks instead of about 3, and swings a little slower. **Hold right click** to pull it back over your shoulder and let go to throw it: it flies in a heavy arc and hits for up to one and a half times as much. Then it's gone from your hand (slot 0 goes faint) until you walk over it to pick it up, or it finds its way back after a minute. A spark spear flies back into your hand by itself once it lands. In a room everyone sees your spear thrown, and a thrown spark spear can hit for up to 7.5 hearts.

**Throwing knives.** Craft them at the crafting table, 4 at a time (stone and a stick on a diagonal). They stack like arrows, and slot 0 shows how many you have. With them in slot 0, **left click** throws one straight away: fast, nearly flat and spinning, for 1.5 hearts (hold the button for a volley of about three a second). Knives stick where they land, and you get each one back by walking over it (any you leave go back in your stack after two minutes). A raised shield stops them from the front, and in a room everyone sees your knives fly.

**Grenades.** Craft them at the crafting table, 2 at a time (stone over coal). They stack like knives. With them in slot 0, **left click** lobs one: it bounces and rolls, its red light blinks faster and faster, and 2.5 seconds after you threw it it goes off. The blast does up to 3 hearts to anyone within 4 blocks (less further out, and you too, so get clear), shoves everyone near it away, blows a small hole in anything you'd be allowed to break, and lights any TNT it reaches. A shield facing the blast blocks it. In a room everyone sees the grenade fly and go off; the thrower's game works out who it hurt.

**The rope.** Craft a rope at the crafting table (2 wood) and hold it in slot 0. Right click someone in front of you (or a test dummy) to tie them to you: whenever they're more than 4 blocks away they're pulled along behind you, up steps and all, and everyone sees the rope sagging between you. Right click them again (or with nobody in front of you) to untie. **/tie** *Name* ties you to someone else instead, so they pull you. Whoever is being pulled can always get free: **E** or **/untie**. In a room the server keeps the list of ropes, only lets you tie someone close by, and drops a rope when either end leaves.

**Dying.** When you die your character tips over flat in a burst of red sparks (in first person the view drops to the ground and tilts), a line goes in the chat log for everyone in the room ("💀 Gus fell in the lava.", "💀 Gus was knocked out by Hana with a spark sword"), and then the death screen comes up. Run out of hearts in lava or on magma, fall out of the bottom of the world, or get **/kill**ed by an admin and you die: everything stops and a white screen says **YOU DIED.** in huge letters, with how it happened, a black ribbon **Respawn** button (or **Enter**/**Space**) and a picture of your character on a grey banner. Respawn puts you back in your bed (or on the meadow) with full hearts. Being bitten by a pet you tried to eat still just chases you home to bed.

**Beacons.** A beacon (glass around a gold centre, in a 3x3 crafting grid) glows and throws a beam up into the sky when it stands on a pyramid of iron or gold: one layer of 3x3 makes level 1, a 5x5 layer under that makes level 2, a 7x7 makes level 3. Its range is 8 blocks plus 4 for each level. In survival, anyone within range heals a heart every 4 seconds. Test: `node h/beacons.e2e.js`.

**Iron gear.** Iron sits between stone and copper: an iron sword, spear and set of armour, made like the other tiers from iron. Mining iron ore gives iron. Test: `node h/iron-gear.e2e.js`.

**/gamemode for others.** `/gamemode Name survival` (or `creative`) changes another player's mode in your room, for the host and admins, the same way `/pet` and `/kill` work. `/gamemode me survival` changes your own. Test: `node h/gamemode.e2e.js`.

## Water and the deep

**The Kraken.** In a storm, a kraken rises out of the sea round the shipwreck: a dark head with glowing yellow eyes and six huge swaying tentacles. Jet skis and the submarine near it get spun and thrown about.

**The submarine.** A big yellow submarine waits by the West Bay dock. Outside it has:
- a riveted hull and a glass nose dome
- a conning tower with a hatch wheel and a periscope
- brass portholes, dive planes, a rudder, and a propeller in its ring
- two headlights

Inside (what you see from the pilot's seat) there's a padded cabin, a dashboard of glowing dials, a brass steering wheel, the periscope tube and a red seat. You look out through the glass nose. Press **E** beside it to climb in. Steer with W/A/S/D, Space to rise and Shift to dive; it never leaves the water. Press **E** to get out: on the dock if you're beside it, or out of the hatch at the surface.

**The Sunken Realm.** Sail the submarine right to the very edge of the map and the sea swirls you down into a secret world in the deep:
- sand and gravel, coral in five colours, swaying kelp and glowing crystals, with jellyfish drifting about
- a sunken temple of broken marble pillars under a holey gold roof, with a giant clam whose pearl is worth 75 coins (once a day)
- a glass air dome you get into through an airlock (**E**). It's dry inside, with lamps and a cushion, and it's home to **Axel the axolotl**, a secret pet you can't get anywhere else. Axel floats beside you in a bubble; T fills your hearts (axolotls can regrow anything).
- a whirlpool at the far end that takes you back to where you left the island's sea

Nobody can swim in: a strange current pushes them back. The only way in is to sail off the edge. Nobody shows on the map while they're down there.

**Atlantis.** In the sunken temple's floor there's a patch of cracked stone. Break it and drop through, and you sink deeper still, into the lost city of Atlantis:
- dark streets of marble houses with cyan trim, glowing windows and gold domes
- columns along the main street
- a great palace with a gold and cyan roof, where the King's throne stands on a gold dais

Take the King's trident from the throne (**E**) and from then on **U** makes a great wave. The wave rolls out in a ring, surges you forward, flings nearby jet skis about, pops jellyfish, scares off seagulls and sends the kraken diving. A bubble column by the city gate floats you back up to the Sunken Realm. Nobody shows on the map down there.

There are two other ways in:
- **By submarine:** in the Sunken Realm, dive the sub down on to the sunken temple (a sign over it says where) and the sub sinks right through into Atlantis with you still inside. Sail it round the lost city, and the bubble column floats you, sub and all, back up to the realm.
- **With the base infiltrator:** the walls round the Sunken Realm and Atlantis (off the island's north coast) ignore you while it's on, so you can swim or sail straight in from the sea.

Anyone else trying to swim in is kept out.

**Bubble torpedoes.** In the submarine, **F** fires a bubble torpedo out of the nose. It pops any jellyfish it hits (they float back after a while), and one fired anywhere near the kraken sends it diving for the deep for a couple of minutes.

**The pirate shipwreck.** A broken pirate ship lies on the sea bed west of West Bay (/tp wreck), its mast and a tattered black sail sticking out of the water.
- Three treasure chests are hidden in the captain's cabin, in the hold and in the sand by the bow. Swim down and press **E**: 15 to 40 coins each, once a day.
- At night the glowing ghost of **Captain Barnacle** rises over the wreck. Talk to him and he unlocks his own chest on the deck, the Captain's hoard: 100 coins, once a day.

**The sponge soaks up liquid.** Put a sponge (craft two from two sand) in your hotbar, point it at water or lava and hold the mouse button down, then sweep it across the pool: every drop of water or lava within two blocks of where you point disappears. It never touches solid blocks.

**Drowning (survival).** Water isn't a swimming pool you can stay in for ever. Your head is a bubble meter of ten seconds of air: while your head is under water it drains, and when it's empty you lose a heart every two seconds until you get your head out. The air comes back quickly once you're up. Submarines, vehicles, flying and the balloon are safe, and creative mode never drowns. `h/drown.e2e.js` checks it.

**Water and physics.** Water is a real block. The sea and any water you pour are full sources; flowing water spreads up to 7 blocks on flat ground, dropping a level each step, and pours straight down off edges. A gap between two sources on firm ground fills as a new source, so a trench dug from the shore floods. Remove the source and its flow drains away. Sand falls into air or water. In water you float head-up, Space swims up (and climbs out at ledges), Shift dives, currents push you downstream, and big drops make a splash. Pick water from the block picker (**B**): right click pours, left click scoops a full block. (Hotbar slot 0 is for items.)

Only player edits are sent and saved. Flow and falling sand are worked out again from those edits by the same rules on every client, so rooms stay in step without extra traffic.

**Getting out of water.** Holding Space in the sea lifts you up to the surface, and at the surface a jump carries you clear, so you no longer sink back in. A jump in shallow water also lifts you out, and climbing a ledge out of the water gets a stronger push. Test: `node h/swim-exit.e2e.js`.

## Wildlife and hazards

**Things that go wrong.** Three people on one zip line at once and it snaps, dropping everyone off (a short end of cable dangles from each post until it's mended 30 seconds later). In a storm the lighthouse lamp blows its fuse: sparks, and the beam goes dark until the storm passes. Stand under a circling flock of seagulls for too long and one poops on you: a white splat on your head (and over your eyes in first person) that everyone in a room can see, until you jump in the water to wash it off. And if Biscuit or Mochi stays in food form near the seagulls, one swoops down and carries it off over the sea, decides it isn't food after all, and drops it; your pet runs home as itself again.

**Pigeon seed.** Press **N** (or type **/seeds**) to scatter seed on the ground in front of you: every pigeon about flies in, and while they eat they crowd round you and stay put even when you're right next to them (unless you run at them).

**Lava.** Lava is in the block picker next to water. It's a liquid like water, but thick:
- It moves at a quarter of water's speed and only creeps three blocks out from where you put it.
- Anything wooden or woolly next to it catches fire and burns away: logs, leaves, planks, wooden slabs and stairs, fences, signs, beds, doors, wool and carpets. The island's fixed buildings don't burn.
- Where water touches it, a lava source sets into obsidian and flowing lava into stone.
- It glows, and standing in it burns you fast (two hearts a second) unless you own Cinder or have Ember's blessing.

**Wisps.** Three kinds of little voxel spirit drift about the sky, all built on the same floating body, with flapping wings, a glowing core and a trailing tail. The **Emberwisp** (orange) is hostile in survival: it circles you a little above and spits fireballs. Hit a fireball with your sword or fist just as it reaches you (or catch it on a shield) and it flies back at the Emberwisp. The **Galewisp** (pale blue) is friendly: feed it berries (press **E** while near it) and once it's tamed it follows you about; press **E** again to ride it, look where you want to go, **W** to fly, **Space** up, **Shift** down and **E** to get off. The **Tidewisp** (teal, glowing) only comes out at night, low over the sea, and tugs nearby players and stuck arrows towards the water. They turn up now and then on the island (never more than three about) but far more often in the Glimmer. Admins can **/spawn emberwisp**, **/spawn galewisp** or **/spawn tidewisp**. They are drawn at 2.2 times their old size (`WISP_SIZE`), and arrows and knives reach them from the same wider distance. Test: `node h/wisps-totem.e2e.js`.

**Volcano Island.** Out in the deep sea south-west of the island (/tp volcano) a small black volcano rises out of the water:
- Its crater is a lake of glowing magma, with three lava flows running down its sides between ridges of obsidian, and obsidian boulders where the lava met the sea.
- Smoke rises all the time, and every minute or two it erupts and throws lava bombs into the sky (the ground shakes if you're close).
- Magma burns, one heart a second, unless you own Cinder or have Ember's blessing.
- **Ember**, Cinder's long-lost cousin, is a big red dragon who lives on the north rim. Press **E** to talk. Ember gives everyone a blessing that makes lava harmless for 3 minutes. The first time Cinder's owner visits, Ember is overjoyed and gives them 30 coins.
- Obsidian and magma are also new blocks in the picker; magma glows.

**Wildlife.** By day pigeons strut and peck about on open ground near you (bobbing their heads) and clatter off to land somewhere else when you walk up to them, seagulls glide in wide circles over the sea near the shore, and flocks of crows and sparrows fly over the land; each kind has its own shape and colours (the pigeons' green necks, the gulls' grey wings with black tips and red-spotted yellow beaks), wings that bend at the wrist and fold away when they land, and its own way of flying. Also, fish swim in the sea and lakes, butterflies flutter over the grass in the sunshine and fireflies blink in the dark. They're just for looks, so each player sees their own.

## The owls' lab and secret bases

**The secret lab.** The owls' lab is buried deep under the Mini Isle, right beneath the Great Falls. Behind the falls' curtain of water is a domed grotto, ringed with lamps, and in its floor is a camera-shutter iris that looks like the grotto's own stone. Walk along the ledge beside the plunge pool and through the edge of the falling water into the grotto: the iris spirals open only when Hoot's, Snowy's or Slinky's owner walks right up to it (or anyone with the base infiltrator), and you drop down the shaft into the hangar. A blue spring pad by the helipad (press **Space** on it) fires you back up the shaft into the grotto. Anyone else finds the iris shut and can't fall in. While you're inside, you don't show up on anyone's map.

The lab is packed with gadgets (walk up to one and press **E**):
- a teleporter to the treehouse hall
- rocket boots (jump nearly twice as high for 3 minutes)
- an invisibility cloak (3 minutes): in a room nobody else can see you at all, not your body, your name tag, your chat bubbles or your pet, and you're off the map. You see yourself faintly so you know where you are. The see-through potion and the reactor's overdrive do the same.
- a low-gravity field (2 minutes)
- the Egg Annihilator 3000 (vaporises Bazza's eggs nearby)
- a weather machine
- a coin printer (50 coins every 10 minutes)
- a helicopter recall that parks the helicopter on the lab's pad
- a base infiltrator: for 3 minutes no base keeps you out (the treehouse, cottage, den, Goldie's house, the lounge, Biscuit & Mochi's bunker, the Sunken Realm and Atlantis), and Pemberton won't launch you

There's also a giant live map on the back wall and a cloning vat with a floating Hoot. Pemberton can teleport you there too.

**Level 2.** A corridor from the hangar's west wall leads to level 2, round a humming reactor, with even worse gadgets:
- ⚡ hyper serum: run more than twice as fast for 3 minutes
- 🗺️ map teleporter: click anywhere on the map to go there
- 🛰️ orbital laser: click anywhere on the map and a beam from the sky blasts it (it doesn't break anything, but it vaporises Bazza's eggs and scares every gull off)
- 💰 gold vault: 250 coins every 30 minutes
- 🛡️ force field: full hearts and gull-proof for 10 minutes
- 👥 decoy cloner: three dummies of you
- 🌑 eclipse button: day to night and back

**The Owl Command Vault.** Press **E** at the big map on the hangar's back wall (owl owners only, not Slinky's). The map slides up the wall and a doorway behind it opens for a few seconds. Once you're through, the door slides shut behind you (and the map back down over it); press **E** by the door on the inside to let yourself out. Behind it is a gold and marble vault with a throne and a spinning hologram globe, off the map like the rest of the lab, with the island's most unfair gadgets:
- 👑 God mode: for 3 minutes nothing can hurt you (lava and magma included), and you get rocket boots and hyper speed
- ☢️ Doomsday button: vaporises every one of Bazza's eggs on the whole island, scares every seagull off for 10 minutes, stops Bazza laying for 10 minutes, and sets off fireworks
- 📍 Player tracker: teleports you right behind the nearest other player
- 💎 Diamond mint: 500 coins every hour
- 🥽 X-ray goggles: Owl Eyes, so ores, players and pets show through the rock

**The reactor.** Press **E** at level 2's reactor (owl owners only, not Slinky's) for **Reactor Overdrive**:
- For 2 minutes you get every power at once: rocket boots, hyper speed, low gravity, the invisibility cloak and the force field.
- Your hearts fill up and you get a 100 coin power surge (at most once every 30 minutes).
- The reactor glows pink and spins up, you crackle with energy, and a beam of light shoots up out of the hatch into the sky.
- Afterwards it needs 5 minutes to cool down.

**The secret room.** One square of level 2's west wall, up above the consoles, is a loose panel. When an owl owner presses **E** on it (not Slinky's owner), a hidden door slides away for a few seconds. From level 2 the door is painted like the wall round it. Behind it is the lab's secret room: a black and purple checkered floor, a gold stripe, a golden owl on a pedestal and a desk of top-secret files. It also has a map scrambler. While you're in there you don't show on anyone's map where you really are. Instead, everyone sees your dot at whatever spot on the island is farthest from all the other players (on your own, the spot farthest from you), and your own map shows where they think you are.

**The golden owl's wish.** The golden owl on its pedestal in the secret room grants wishes. Walk up to it and press **E** (Hoot's and Snowy's owners; not Slinky's). You get 50 gold coins at once, and for a minute you have the **Midas touch**: every block you hit turns to solid gold and pays you 5 coins (hit the gold to break it as usual), and you run and fly three times as fast. The owl then needs five minutes to recharge.

**Totems of undying.** Across the secret room from the golden owl, a little gold totem with green eyes turns above a dark pedestal. Walk up to it and press **E** to take it; it's the only place in the game you can find one. Keep it in your bag: the next time something would kill you (a fall, a fireball, lava, a sword), it shatters instead, you're left on half a heart, and you get a burst of regeneration and fire resistance and a flash of gold. A new totem appears on the pedestal 20 minutes after you take one. An admin's **/kill** still gets past it.

Slinky's owner can go into the lab and level 2 but can't use any of the gadgets.

**The disguise kit.** A 🎭 gadget in the lab (owl owners). Press **E** once and you look like Pemberton: everyone in the room sees a posh penguin where you are. Press it again and you copy the nearest other player's look: their clothes and hat, not their pet; on your own it's a test dummy's. A third press takes it off. It wears off after 3 minutes anyway.

**The treehouse's secret library.** A bookshelf stands against the hall's front wall. Look at a book and press **E** to pull it out. Most are just books ("Knitting for Penguins", "Bazza: My Story", "The Tiny Bathrobe"…), but the red one, "Owl Secrets", is a lever. The whole shelf swings away from the wall and there's a hole in the floor behind it, down into a hidden library in the hollow of the tree. Down there are walls of books, a rug, and a lectern with the Big Book of Island Secrets (press **E** for a secret about the island, and a 25 coin bookmark once a day). It also has the treehouse's most powerful gadgets (owl owners, Slinky's included; press **E**):
- 💰 **the Book of Riches:** 300 coins a day
- 🌍 **the Secret Atlas:** each time you touch it, it teleports you to the next secret place: the lab's hangar, the Owl Command Vault, the Hidden Hollow, the Sunken Realm, Atlantis, then Volcano Island's rim
- 🧪 **the potion shelf:** a random potion once a minute: super speed and rocket jumps, invisibility, a minute of god mode, low gravity, or full hearts and 25 coins
- 🔮 **the crystal ball:** shows where every other player is (and whether they're in a secret base), what Bazza's up to, and whether the kraken is awake

A spring pad (**Space**) takes you back up. From the hall it's just a crowded bookshelf, with sixteen books and no sign; even "Red Herrings" is red.

**Raid alarms.** When someone who doesn't belong walks into a secret base, its owners get a flashing red "🚨 Intruder at the lab: NAME!" banner and a beep:
- the lab, for Hoot's, Snowy's and Slinky's owners
- B&M HQ, for Biscuit's and Mochi's owners
- the Hidden Hollow, for anyone who's found it before

**The Hollow's back room.** A heavy door with a gold padlock in the Hidden Hollow's east wall leads to a back room. Whoever finds it first sets its password by typing **/hollow** and a word. After that, only people who know the word can open it (/hollow word); the door stays open for a few seconds. In a room, the first password set counts for everyone, and only a scrambled hash of it is shared. Inside are gold floors, crystals and a finders-keepers chest with 150 coins a day.

**The tunnels.** The Hidden Hollow, B&M HQ and Cinder's den each have a patch of cracked stone in a wall. Break it and there's a hidden tunnel behind with a mine cart. Press **E** in the cart and it rattles off to the next base's tunnel: Hollow → den → B&M HQ → Hollow. The cracked stone only crumbles for you and is back next time, so the tunnels stay hidden. The usual rules still apply once you get into a base.

**The spy camera.** A 📷 gadget in the lab. Take the camera, then press **E** anywhere outside the lab to set it down, looking the way you're looking. A monitor on the hangar's east wall shows what it sees, live, whenever you're in the lab.

**Pemberton vs the drones.** Every few minutes while you're in the lab, Pemberton pops in with his duster to tidy up. The security drones don't recognise a penguin in a tuxedo and chase him round the hangar ("Unhand me, you infernal contraptions!") until he gives up.

**The Hidden Hollow.** A secret base for anyone who finds it. Jump into the campsite's campfire (land in it; walking past does nothing) and you fall straight through into a hideout dug out underneath. It has log pillars with lanterns, crystals in the stone walls, rugs and beanbags. There's a treasure chest with 50 coins (once a day) and a jar of toasted marshmallows (press **E** for full hearts). A green spring pad (**Space**) pops you back out beside the fire. Nobody shows on the map while they're down there.

**Lab security drones.** Four drones patrol the lab's hangar, the corridor and level 2. They leave owl owners (and Slinky's) alone, but anyone else who sneaks in with the base infiltrator sets off the alarm. The drones flash red and blue, a siren wails, and they chase the intruder; if one catches you it drags you out of the hatch and switches your infiltrator off.

**B&M HQ.** Biscuit's and Mochi's owners have a secret bunker under the sea, beneath the Mini Isle's shuttle runway. A stone-look hatch in the runway, near its east end, swings open when they walk up and drops them down a watertight shaft on to a red spring pad. Down there it's cosy:
- brick walls and a rug
- an aquarium wall
- two dog beds
- a TV showing the island map
- their own gadgets: a snack fridge (full hearts), a seagull repeller (no gulls for 3 minutes, so none can carry off Biscuit or Mochi), Bazza's egg-run button, a treat jar (20 coins every 10 minutes) and a tunnel home to the cottage

While they're down there they don't show on the map. Press **Space** on the spring pad to pop back up on to the runway. Anyone else finds the hatch shut.

**B&M HQ's secret room and the floating potatoes.** A little gold paw print is painted on B&M HQ's east wall. When Biscuit's or Mochi's owner presses **E** on it, a brick panel slides away for a few seconds, and behind it is a purple and gold secret room where two little floating potatoes bob over their pedestals (they have freckles, a face and a glowing ring underneath). Press **E** by one and it's yours for good. The potatoes are for Biscuit and Mochi: from then on, whenever you fly (**F**) with one of them as your pet, they hop on their potato and fly along beside you, bobbing, and put it away when you land. In a room everyone sees them on it.

## The Glimmer and the sky

**The Glimmer: another dimension.** Build a frame of **spark blocks** (the teal ones; in survival, four spark dust in a 2×2 make one) like a Minecraft nether portal: four wide and five tall with a 2×3 gap in the middle (the corners can be left out). Stand by it and press **E** to light it (in survival that takes a pinch of spark dust), and a swirling violet portal fills the gap. Step in, wait a moment, and you're in the **Glimmer**: a world of floating islands over a bottomless violet void, built from the Glimmer's own blocks: sparkly violet **glimmoss** on top, dark plum **glimstone** (and obsidian) beneath, veins of teal **spark ore** and crystal, glowing lavender **glimcrystal** spires and drips, and trees of pale **glimwood** with night-blue, star-speckled **starleaf**. Once you've been, all six are in your block picker. Spark ore gives 2 spark dust, glimmoss gives glimstone, glimwood makes planks like any log, and glimcrystal lights up the dark. There's a ready-made ruined spark block frame just east of the meadow to get you started.

The Glimmer is a whole world of its own. While you're there the island is put away and only the Glimmer is drawn (under its own violet sky), and anything you build or dig there is saved separately, so it's there next time and never touches the island. Stepping stones lead from the main island to its nearest neighbours. Spark ore and spark blocks there give **2 spark dust** each (the only place outside the owls' lab to get it), and crystal gives diamonds. A marble and gold temple on the furthest island holds treasure, once: 4 diamonds, 30 spark dust, 2 golden apples, 3 potions and 100 coins (**E** at its altar). Fall off into the void and it throws you back up by the portal (a heart lost in survival). The portal next to where you arrive takes you home, back to the frame you came through. Breaking a lit frame puts its portal out.

**The French island (in the Glimmer).** A three-wide bridge with rails and glimcrystal lamps runs from the Glimmer's main island (look for the signpost) to a pink island with a Parisian café-school: white walls with blue corners, windows with flower boxes, a striped blue, white and red awning, a mansard roof with a chimney, and a blackboard and desks inside. Out front there's a pink and white checked terrace with lamp posts and benches, the pink cat's lilac car parked to one side, and a little Eiffel tower with a glowing tip. **Madame Minou**, a pink cat in a red beret, round glasses and a tricolour scarf, stands by the lectern and turns to watch you.

**E** at the lectern starts the quiz on seventeen words, both ways round (what does *bientôt* mean? how do you say *tomorrow*?), with four answers: *ailleurs* (elsewhere), *aussitôt* (straight away), *bientôt* (soon), *autour* (around), *depuis* (since), *malgré* (despite), *sauf* (except), *lorsque* and *quand* (when), *moins* (less), *ensuite* (then, next), *pourquoi* (why), *parce que* and *car* (because), *hier* (yesterday), *demain* (tomorrow) and *aujourd'hui* (today). It's quick to play: **1** to **4** answer, **Space** goes on (or it moves on by itself), **R** says the word again and **Esc** closes. Each French word is read out in a French voice (🔊 to hear it again, the speaker button mutes it). After every answer you see the word in a sentence with its English (*Pourquoi le ciel est violet ?* Why is the sky purple?), and Madame Minou cheers you on (*Très bien !*, *Presque !*). The words you know least come up most, it never offers two right answers (so *lorsque* and *quand*, or *parce que* and *car*, are never both choices), every five right in a row earns 2 coins, and the top shows your streak 🔥 and this session's score. A bar shows your progress, and **Your words** opens to show a star for each word.

The quiz reads each word out loud in French with the best French voice your browser has (natural and premium voices are preferred over the robotic ones, which sound like bleeps); the mute button turns it off.

Get **80 right answers, with every word right at least three times**, and Biscuit's or Mochi's owner earns the **lilac car**, driven by a **pink cat** in a chauffeur's cap (anyone can practise; only their owners win the car). Then press **L** anywhere on the island: the car drives up, you hop in the back, and the cat asks *Où allons-nous ?* Pick the meadow, Biscuit and Mochi's cottage, the owls' treehouse, the lighthouse, Polly's shop, the volcano, the Glimmer portal or the Mini Isle, and it drives you there, floating over anything in its way and across the sea, chatting in French with the words you've learned (*Nous arrivons bientôt !*). **L** (or **Escape**) gets out early. In a room everyone sees you riding in it.

**The Glimmer in a room.** Each room has its own Glimmer, shared by everyone in it. Light a frame on the room's island and it's lit for everyone in the room (and for anyone who joins later), and a room you host starts with your island's lit portals. Step through: you see everyone else who's in the Glimmer, and they see you, while the people still on the island don't (and you don't see them); a hit or an arrow never crosses between the two. What anyone builds or digs in the room's Glimmer, everyone there sees, and anyone who goes in later finds it there (the server keeps it with the room). There are no house or meadow rules in the Glimmer, so anyone can build anywhere. Anything built on the island while you're away is waiting for you when you come back. Joining or leaving a room from the Glimmer brings you home first. The temple's treasure is still once each.

**The Glimmer has no map.** The Map button and the M key don't open the map inside the Glimmer, so you have to find your own way round. The island's map still works as before. `h/glimmer-mapless.e2e.js` checks it.

**The sky is its own dimension.** It has its own messages (no Glimmer talk there), a temple of skystone with a starlamp, a beacon tower, a skystone bridge to the next island out, and a cloud house on each small island. Two blocks belong to the sky: **skystone**, a pale blue stone for building, and **starlamp**, a lamp that glows.

**The sky: a dimension with its own portal.** Build a frame of **cloud blocks** (craft four from four snow) in the shape of the spark-block frame, and light it with **E**. It needs no spark dust. Step through to reach the sky: a world of floating cloud islands, with the portal home beside you. (The sky has no separate saves, so what you build there isn't kept.) `h/sky-dimension.e2e.js` checks lighting the portal, going up, and coming home.

**Up and down the sky.** Fall out of the sky's cloud islands and you come back down to the earth, landing on the spot you came up from. And a grapple fired almost straight up, with nothing to catch, carries an owl owner up into the sky, landing them on the big island. Test: `node h/sky-void.e2e.js`.

## Bedwars

**Bedwars is in the sky.** Starting a round with **/bedwars** takes you up into the sky dimension, to the arena above the big cloud island, and brings you home when the round ends. Standing in the sky dimension yourself and starting a round works too; you can't start one from inside the Glimmer.

**The Bedwars start screen.** Type **/bedwars** (no words) to open the start screen: pick your team with the Join buttons, see every team's bots, and start or stop a round. The arena is bigger, its islands are further apart, and every island is bigger; the trees, rocks, houses and crystals sit further out towards their edges. There's one crystal on each island; breaking it starts a ten second wait before it grows back.

**Bedwars is bigger, and played in survival.** The arena is larger, with the islands much further apart. Everyone plays in survival during a round (hearts and hunger are filled when it starts), and your mode is put back afterwards. Each team's island has a **generator**: a gold block with a glowing lamp beside its crystal, which brings the crystal back in five seconds instead of ten.

**Bots feel hits and falls.** A hit makes a bot flash red and get pushed back, away from whoever hit it. A knocked-out bot topples over, sinks into the void spinning, and throws a burst of its team's colour where it fell. The bots are also a bit smaller.

**Bots fight each other.** When a bot sees a bot from another team within about seven blocks, it goes for it and hits it once a second. Three hits knock it out, and it falls into the void. Each team's knockouts are counted, so a team's bots can win kills as well as crystals.

**Bots, bigger and killable.** The bots are twice the size, and each team's bot has its own shape: **Fire** has a flame crown, **Water** a fin and tail, **Earth** is a stone golem, and **Air** has white wings. Left-click a bot to hit it: three hits knock it out, and it falls into the void, then comes back on its island after a while. A bot walking over empty air lays a bridge of skystone under itself, so the islands get joined up.

**Bots are on the islands.** Each bot is a little figure in its team's colour with a name label. It flies from one free crystal to the next, mines it for a moment, and takes it for its team. The team's score goes up for each crystal a bot takes. Bots are hidden when a round ends. `h/bedwars.e2e.js` checks that they take crystals.

**Bots fill the teams.** Every team that isn't yours starts with one bot. A bot mines a crystal from an island now and then, and it counts for its team. Admins can change the bots: **/bedwars bots fire 2** sets Fire to two bots (up to three), and the start screen has + and − buttons for admins. Outside a room, you're always the admin. **Admins place players in a room.** In a room, the host and admins choose every player's team on the start screen (the buttons under *Players in the room*). Everyone else sees the teams but can't change them. The team a player is put on is sent to everyone in the room. Bots top up each team to match the biggest team, and admins can still change the bots by hand. The rounds themselves are still played separately on each player's own screen; sharing a round between players is the next step.

**The Bedwars islands float.** The sky arena's islands look like floating islands: a rounded top, a tapering rocky underside, trees, rocks and a little wooden house on the bigger ones. The middle island is grassy like the rest. Each team's island is themed for its element: **Fire** is basalt and magma with obsidian spikes and glowing lamps; **Water** is sand and ice with ice spires; **Earth** is grass with trees and a house; **Air** is snow and skystone with starlamp spires. The crystals are on the middle island.

**The sky arena and the elemental powers.** Bedwars takes place in the sky, on a bedrock platform high above the island. Each team has its own island in its colour (red for Fire, blue for Water, green for Earth, white for Air), with its bed on top, and you start on yours. Each element has a power while you're in a round: **Fire** crystals count double; **Water** you can't drown; **Earth** you dig half as much again as fast; **Air** you never take fall damage. `h/sky-arena.e2e.js` checks the Fire and Earth powers.

**Elemental teams.** Pick one of four teams with **/bedwars team fire**, **water**, **earth** or **air**. Each round is recorded for your team, and every team keeps its own best. The other three teams are **bots**, so every round is a four-way race: each bot takes a crystal off the floor every few seconds, and you compete with them for the crystals. When the time's up, the four teams are ranked by crystals and the winner's win is recorded. `h/bedwars.e2e.js` checks it.

**Proper Bedwars houses.** Each big island has a house: a 5 by 5 plank house with log corners, a glass window in each side, a door two high in the front, a stepped plank roof with a ridge, and a bed, a table with a lamp, and a ceiling lamp inside. The houses sit toward each island's edge, clear of the middle where the bots fight. Test: `node h/bedwars-houses.e2e.js`.

**Bedwars house upgrades.** Each team's house has a furnace (brick, with a lamp for the fire) and a chest (brown), and in a round a team's members respawn at their house, just outside the door. Test: `node h/bedwars-upgrades.e2e.js`.

**Night patrols in Bedwars.** While a round runs at night, up to three hostile Emberwisps circle the arena, and they're removed when the round ends. Test: `node h/bedwars-patrols.e2e.js`.

## The Sky Bomber

**The Sky Bomber.** A slow bomber circles the island high up, at about 6 blocks a second, with an open deck on its rear. Owl owners and turtle owners hook on to it with the grappling hook and climb aboard. On the deck you walk about (W/A/S/D) and the deck carries you round; click throws grenades and fires the bow as usual. Space jumps off to skydive, and a parachute opens by itself after a few seconds (or sooner if you press Space again). Test: `node h/sky-bomber.e2e.js`.

**The Sky Bomber, rebuilt and under control.** The bomber is a proper aircraft: a tapered hull with windows, a high wing with roundels, four engines with turning propellers, bombs slung under the belly, a tall fin and tailplanes. Its open gunner's deck sits at the rear, with a wooden floor and rails, clear of the wing and tail. From the pilot's seat on the deck, holding **Shift** speeds the bomber up, and letting go slows it back down. **/tail Name** makes it loop round that player in the room (the pilot aboard sends it), and **/tail off** sends it back to circling the island. Test: `node h/bomber-tail.e2e.js`.

**The bomber's guns, bombs and stealth.** Aboard the Sky Bomber, the mouse fires: **left click** a cannon shell (12 of them, about one every 1.2 seconds) and **right click** the machine gun (90 rounds, hold to keep firing). **N** drops a bomb from the bomb bay (6 of them, one every 1.5 seconds). Bombs fall under gravity and go off on impact, digging a crater and hurting wisps and dummies nearby. **V** turns stealth on: the bomber fades out of view, its label goes, and the grappling hook can't catch it. Test: `node h/bomber-guns.e2e.js`.

**Flying the Sky Bomber yourself.** Walk forward from the deck, through the cabin, to the cockpit. Press **E** to take the controls: **W** and **S** set the throttle, **A** and **D** turn, **Space** climbs and **Shift** descends. Press **E** again to get up from the seat, and the bomber goes back to circling the island. Test: `node h/bomber-cockpit.e2e.js`.

**Cockpit readout.** At the controls, the status line shows the bomber's speed in blocks a second, its altitude, and the compass point it's flying towards. Test: `node h/bomber-cockpit.e2e.js`.

**The bomber fleet.** A wingman bomber flies in formation with yours, 20 blocks behind and 7 to the right, with its propellers turning. It's a copy of your bomber, so it fades with it in stealth. Test: `node h/bomber-fleet.e2e.js`.

**Bombers on the map, and in rooms.** Your bomber shows on the map, and in a room its place is sent to everyone else twice a second, so others see it fly over and show it on their maps. Stealth hides it from both: it's gone from the map, and from other players' games, until you switch stealth off. Tests: `node h/bomber-map.e2e.js` and `node h/bomber-room.e2e.js`.

**Fishing off the bomber.** From the deck, press **H** over the sea to cast a line down. Press **H** again once you feel a bite, and reel in a fish. Cast over land and there's nothing to catch. Test: `node h/bomber-fishing.e2e.js`.

## Accounts and saves

**Accounts.** Open the pause card and find **Account**: pick a username and a password and press **Create account**. Your whole save (your island, coins, pets, skin, quests and everything else the game keeps) is saved to your account every minute and whenever you switch away from the page, and **Save now** saves straight away. On another computer or browser, **Log in** with the same username and password and your save loads there. **Log out** stops saving to it. Usernames are 3 to 16 letters, numbers or _ (not case sensitive) and passwords 6 to 72 characters.
- With the game server (`npm start`), accounts are kept on the server in `data/accounts.json` (or the file named by `ACCOUNTS_FILE`). Passwords are stored only as scrypt hashes, logins give a random token, and wrong passwords are slowed down to 20 tries a minute.
- On the published page (with no server), accounts are kept in the page's shared database. The password is hashed in your browser (PBKDF2) before it's stored. Your save is squashed (gzip) and split into parts small enough for the database, so even a big island fits. Everyone who can open the page shares that one database and the check happens in the browser, so it's fine for keeping your game but don't reuse a real password.
- Who can use them there: the page's database only takes writes from its owner and people it's shared with as editors (or contributors, on team plans). Anyone who can only view the page is told so when they try, instead of getting a vague error. To let friends make accounts, share the page with them as editors (by email invite).
- Photos in your photo album stay on the device you took them on: they're too big for an account, and logging in never deletes them.
- **With Supabase** (when it's set up, it's used everywhere the game runs: the game server, the published page and an offline copy). Supabase Auth keeps the passwords (each username becomes a made-up address like `hana@players.islnd.game` that never gets mail), and each player's save is one row of an `islnd_saves` table, squashed, that row-level security lets only that player read or write. An expired login renews itself. To set it up:
  1. Make a project at supabase.com.
  2. In its SQL editor, run `supabase/setup.sql` (it makes the table and its rules).
  3. In Authentication, Sign In / Providers, Email, turn **off** "Confirm email".
  4. The project URL and its publishable key are already set in `const SUPABASE={url:'https://clwdxthwdwmlshbgynuh.supabase.co',key:'sb_publishable_…'}` near the top of the accounts code in `public/index.html` (a publishable key is meant to be public; the table's rules keep saves private). To use a different project, change both, or set `window.ISLND_SUPABASE={url,key}` before the game loads.
- With neither (an offline copy of the file), the Account section says accounts need the game server or the published page.

## Rooms

- **Host a room** gives a 5-character code and an invite link (`/?room=CODE`).
- **Join** with the code. The room starts as a copy of the host's island; joiners get the full edit list on arrival.
- **Host** builds anywhere. **Builders** (everyone else) build only on the meadow (`fd <= 24`, any height). The host can **Make admin** / **Remove admin** per player from the pause card; admins build anywhere.
- Edits show up live for everyone. Other players appear as rounded toy figures with name labels and walking animation (position sent 10 times a second, only when it changes).
- Builds made in a room save to the host's island. Joiners' own islands are untouched and come back when they leave.
- When the host leaves, the room closes.

### How it works

The server is the authority. Clients send `{t:"edit",x,y,z,b}`; the server checks the sender's role and the meadow rule, stores the edit, and broadcasts `{t:"edit",...,by}` to everyone including the sender. A rejected edit gets `{t:"revert"}` back so the sender undoes its optimistic change. Role changes are only accepted from the host. Edits are rate limited to 25/s per player (burst 60), rooms hold up to 16 players.

Client side, every player edit still goes through `setBlock()`. In a room it sends instead of saving; confirmed edits come in through `applyRemote()`, which never sends, so there is no loop.

Messages: `host` and `join` (both carry `name` and `skin`), `skin`, `seed` (host uploads its island edits), `leave`, `edit`, `role`, `pos` from clients; `hosted`, `joined`, `snap` (edit snapshot in parts of 3000), `edit`, `revert`, `peer`, `left`, `role`, `skin`, `pos`, `closed`, `error` from the server.

Rooms live in memory. Restarting the server closes them (hosts keep their builds locally).

The room rules live in `public/hub.js`, which both `server.js` and the browser load, so a room follows the same rules wherever it runs.

### Rooms with no server

At start-up the page asks for `/healthz`. If the game server answers, rooms use it. If not, rooms go peer to peer with [PeerJS](https://peerjs.com/) (loaded only when you host or join):

- **Hosting** registers the room code with the free public PeerJS server (`voxelisle-CODE`) and runs `hub.js` in the host's browser. The host talks to it directly; guests connect over a WebRTC data channel.
- **Joining** connects to `voxelisle-CODE`. A wrong code says there's no such room.
- The PeerJS server only introduces players. Game messages go straight between browsers (through PeerJS's relay when a network blocks direct links).
- The room lasts while the host has the game open. When the host leaves or closes the tab, the room closes.

`?p2p=1` forces peer to peer even when a server is there; `?server=wss://…/ws` forces a server. `?peerhost=…&peerport=…&peerpath=…` points at your own PeerJS server.

## Deploy

### GitHub Pages (free, no server)

The workflow in `.github/workflows/pages.yml` publishes `public/` on every push to `main`. Turn it on once: in the repo go to **Settings → Pages**, and under **Build and deployment → Source** pick **GitHub Actions**. Then run the workflow (or push), and the game is at `https://OWNER.github.io/REPO/`. Rooms there run peer to peer.

Your own domain: in **Settings → Pages → Custom domain** enter it (say `play.example.com`), and at your domain registrar add a `CNAME` record from `play` to `OWNER.github.io`. For a bare domain (`example.com`) add `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. Tick **Enforce HTTPS** once it's offered.

### A game server

Any host with WebSocket support works. The client connects to `/ws` on the same origin, using `wss://` on HTTPS. A `Dockerfile` is included and the server reads `PORT`.

- **Fly.io:** `fly launch` (detects the Dockerfile), then `fly deploy`. Keep it to one machine, since rooms are in memory.
- **Render / Railway:** new web service from the repo, start command `npm start`.

Health check: `GET /healthz`.

To point a copy of the page somewhere else at a server, add `?server=wss://your-host/ws`.

## Tests

```sh
npm test
```

`npm test` runs the files below one after another and stops at the first failure. Run any one on its own with `node h/<file>`. The browser tests drive the game in headless Chromium through Playwright, and most of them start with `?layout=classic` (the spread test checks the default layout).

| Test | Checks |
|---|---|
| `h/run.js` | Boots the game headless with stubs and simulates walking, jumping, building and flying. `node h/run.js touch` covers touch controls. |
| `h/water.e2e.js` | Spreading, draining, new sources, waterfalls, falling sand, the sea refilling a dug hole, floating, currents, and shared flow in rooms. |
| `h/jet.e2e.js` | The jumbo: the runways and docks, calling it, the shared tour, piloting, cockpit and passenger views, and who may fly it in a room. |
| `h/planes.e2e.js` | The plane timetable and the grappling hook catching planes. |
| `h/sky-dart.e2e.js` | Flying the Sky Dart and its throttle. |
| `h/autopilot.e2e.js` | Autopilot take-off and landing for the jumbo, the Owl Hopper and Bird Air Express. |
| `h/atc.e2e.js` | Air traffic control: routes, waypoints, landing at docks, and the room rules. |
| `h/airport.e2e.js` | East Beach Airport, the departures board, the members' lounge, and the jet's take-off. |
| `h/pets.e2e.js` | Every pet's home, adopting, one pet at a time, following, reloads, and pets in rooms. |
| `h/more-pets.e2e.js` | Pip, Waddles and Spike. |
| `h/more-pets-2.e2e.js` | Otto, Ziggy and Ferdinand. |
| `h/turtle-rat.e2e.js` | Shelly and Remy. |
| `h/fox-recruit.e2e.js` | Recruiting Rusty. |
| `h/fox-den.e2e.js` | The fox den's doors and gadgets. |
| `h/yak.e2e.js` | Yasha the yak. |
| `h/yak-ride.e2e.js` | Riding Yasha. |
| `h/horse.e2e.js` | Clover's paddock, riding, jumping walls, and room guests in the saddle. |
| `h/food.e2e.js` | Biscuit and Mochi turning into food, bites, and being chased home. |
| `h/owl.e2e.js` | The owl lift, Owl Eyes, Frost Wings, and room guests. |
| `h/powers.e2e.js` | Goldie's Bubble Dash and Lucky Fin, Cinder's Dragon Flight and Fire Breath. |
| `h/treehouse.e2e.js` | The treehouse frame and stairs, who may decorate which room, and the server's checks. |
| `h/atlantis.e2e.js` | Goldie's house, its moon pool, and who may enter and decorate. |
| `h/cottage.e2e.js` | The cottage, its stairs, the gate, and who may decorate which room. |
| `h/den.e2e.js` | Cinder's den, its entry rules and footpaths. |
| `h/spread.e2e.js` | The default spread layout, the moved homes and the jet tour. |
| `h/sleep.e2e.js` | The campsite, beds, doors, sleeping and waking, and respawning. |
| `h/fish.e2e.js` | Fish and rarities, the fish book, bites, and the line in rooms. |
| `h/social.e2e.js` | Chat, emotes and commands, pet tricks, tag, races, and holding the jet. |
| `h/games.e2e.js` | Hide and seek and build battles with two players in a room. |
| `h/commands.e2e.js` | Chat commands, test dummies, and spawning and despawning the jet and helicopter. |
| `h/tools.e2e.js` | Host and admin tools (time, weather, fireworks, freeze, lock) and copy and paste. |
| `h/build.e2e.js` | Slabs, stairs and slides, signs and fences, the spyglass, and the grappling hook. |
| `h/slabs-corners.e2e.js` | Slabs and corner stairs. |
| `h/corner-stairs.e2e.js` | Corner stair heights and standing on them. |
| `h/inner-corners.e2e.js` | Inner corner stairs. |
| `h/animations.e2e.js` | The particle flecks when blocks are hit and placed. |
| `h/mining-animation.e2e.js` | The cracks and arm swing when digging. |
| `h/sponge-bedrock.e2e.js` | The sponge soaking up water and lava, and digging bedrock. |
| `h/tnt.e2e.js` | TNT blasts and what they can and can't break. |
| `h/glimmer-mapless.e2e.js` | The map being unavailable inside the Glimmer. |
| `h/ghost-blocks.e2e.js` | Ectoplasm and ghost blocks. |
| `h/beacons.e2e.js` | Beacon pyramids and healing. |
| `h/wisps-totem.e2e.js` | The three wisps, and the totem of undying. |
| `h/iron-gear.e2e.js` | Iron tools and armour. |
| `h/gamemode.e2e.js` | `/gamemode` for other players. |
| `h/swim-exit.e2e.js` | Getting out of water. |
| `h/drown.e2e.js` | Drowning and the air meter. |
| `h/sky-void.e2e.js` | Falling out of the sky, and grappling up into it. |
| `h/sky-dimension.e2e.js` | The sky portal, going up and coming home. |
| `h/sky-arena.e2e.js` | The Bedwars sky arena and the Fire and Earth powers. |
| `h/bedwars.e2e.js` | Bedwars crystals and bots. |
| `h/bedwars-houses.e2e.js` | The team houses. |
| `h/bedwars-upgrades.e2e.js` | The house furnace and chest, and respawning at the house. |
| `h/bedwars-patrols.e2e.js` | Night Emberwisp patrols in Bedwars. |
| `h/sky-bomber.e2e.js` | The Sky Bomber circling, its deck, and skydiving off it. |
| `h/bomber-tail.e2e.js` | The rebuilt bomber and `/tail`. |
| `h/bomber-guns.e2e.js` | The cannon, the machine gun, the bombs and stealth. |
| `h/bomber-cockpit.e2e.js` | Flying the bomber from the cockpit and its readout. |
| `h/bomber-fleet.e2e.js` | The wingman bomber in formation. |
| `h/bomber-map.e2e.js` | The bomber on the map, and stealth hiding it. |
| `h/bomber-room.e2e.js` | The bomber's position shared in rooms. |
| `h/bomber-fishing.e2e.js` | Fishing from the bomber's deck. |
| `h/ghost-house.e2e.js` | The haunted house at night. |
| `h/touch-keys.e2e.js` | Phone buttons labelled with their keys. |
| `h/mobile.e2e.js` | Phone and tablet layouts, touch buttons, the chat box, and the helicopter buttons. |
| `h/rides.e2e.js` | Bicycles, skiing, the helicopter cockpit, jet skis, the cable car and the parachute. |
| `h/heli.e2e.js` | The helipad, flying, the rope and bridge, and the kidnapping rules. |
| `h/extras.e2e.js` | A broad sweep: wool and carpets, zip lines, the lighthouse, wildlife, the Island Shop, Pemberton, the secret lab, Atlantis, the Express, weapons, the Glimmer, redstone and more. |
| `h/post.e2e.js` | Two-player checks: lit portals, the Glimmer, weapons, ropes, letters, teams and the invisibility cloak. |
| `h/accounts.e2e.js` | Accounts with a Supabase stand-in and with the game server. |
| `h/p2p.e2e.js` | Rooms with no server, peer to peer through PeerJS. |
| `h/rooms.e2e.js` | The room server: hosting, joining, snapshots, the meadow rule, a cheating client, admins and room close. Needs Playwright. |
| `h/rooms-blocks.e2e.js` | Blocks in rooms: the server accepts every block id in the picker. |
