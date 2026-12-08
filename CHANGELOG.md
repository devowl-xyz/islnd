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

