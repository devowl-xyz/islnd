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

| Key | Does |
|---|---|
| W A S D | Move (the mouse turns the camera) |
| Space / Shift | Jump, or swim up / hurry, or dive |
| Left click | Break a block, or attack |
| Right click (or Ctrl + click) | Place a block, or use what you're looking at |
| B | Block picker and crafting |
| 1–9, 0 | Hotbar (slot 0 holds your items: swords, bows, and so on) |
| E | Use things: get on or off, open doors, talk, sit, board |
| V | First person / third person |
| M | Island map |
| I | Inventory, and eating food |
| Q | Fish |
| C | Grappling hook (for owners of Hoot, Snowy and Shelly) |
| T / G | Pet powers |
| J | Autopilot, in a plane you're flying |
| Enter | Chat (type `/` for commands) |
| Esc | Pause menu: settings, pets, fish book, account |

## Commands

Type `/help` in chat for the full list. The useful ones:

- `/pet <name>` adopts a pet. `/pet none` sends yours home.
- `/tp <name>`, `/tp <x> <y> <z>`, `/home` (back to your bed or the meadow), `/fly`.
- `/spawn jet`, `/spawn heli`, `/jet <dock>` bring the planes to you.
- `/gamemode creative` or `/gamemode survival` (or `/gm c` and `/gm s`).
- In a room, the host and admins can also use `/time`, `/weather`, `/announce`, `/freeze`, `/give` and `/kill`.

## What's in the game

- **The island:** meadow, mountains, lakes, caves, the sea, and islands to explore.
- **Planes and transport:** Bird Air's jumbo on a timed tour, the Express, the helicopter, jet skis, a cable car, and autopilot for take-off and landing. You ride one thing at a time: getting on something gets you off whatever you were on, and a teleport, a knock-out or a trip to another world gets you off everything.
- **Pets:** 21 of them, each with a home. Some have powers: the owls lift you into the sky, Goldie swims in a bubble, Cinder flies you.
- **Survival:** switch to it with `/gamemode survival` for mining, Minecraft-style crafting, hunger, drowning, weapons and potions.
- **Redstone:** wire, levers, buttons, pistons, observers, TNT, rails and minecarts.
- **The haunted house:** a house of walk-through ghost blocks rises on the island at night, with a beacon inside, and fades at dawn.
- **Secret bases:** the owls' lab, B&M HQ, the Hidden Hollow, and the Sunken Realm with Atlantis beneath it.
- **Dimensions:** the Glimmer and the sky, through portals made of spark or cloud blocks.
- **Bedwars:** a team game in the sky arena. Start it with `/bedwars`.
- **PvP arena:** a floating fighting ground in the sky, a main platform with four satellites joined by plank bridges. `/pvp` takes you there, and sword hits land on other players; `/pvp leave` takes you out.
- **The Sky Bomber:** a bomber with cannons, a machine gun and bombs. Owl and turtle owners can climb aboard.
- **The army base:** a hidden hangar far out to sea under camouflage netting, behind sandbags and watchtowers, for owl owners, Slinky’s owner and Shelly’s owner. The bomber is parked there until you deploy it from the console (E); Tab opens its control panel (flight, mission and systems sections, with a status line saying what it is doing). The base sits in its own sea pocket, cut out of the land in the far south-east.
- **Games:** tag, hide and seek, build battle, races, and capture the flag.

## Multiplayer

- **Host a room** from the start card. You get a 5-character code and an invite link (`?room=CODE`). Others join with the code.
- The host and admins can build anywhere. Other players can build only on the meadow. The host makes admins from the pause menu.
- **With the server** (`npm start`), rooms run on `server.js` for up to 16 players. Rooms live in memory, so restarting the server closes them.
- **Without a server**, rooms run peer to peer through PeerJS. The room lasts while the host has the game open.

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

`npm test` runs every test in `h/` in turn and stops at the first failure. To run one, use `node h/<name>.e2e.js`, for example `node h/jet.e2e.js`. The browser tests use headless Chromium through Playwright.
