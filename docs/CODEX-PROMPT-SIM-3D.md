# Prompt for Codex: the break in 3D and secondary moves

Paste everything below the line into Codex.

---

You are working in the repository `rwood34683/Gridlock-`. Read `AGENTS.md`,
`CLAUDE.md` and `docs/SIM-3D.md` before changing anything.

## What already exists (do not rebuild it)

The owner asked on 31 Dec 2026 for a 3D simulation of a play, with secondary
moves, that can be paused and looked at from any angle. It is built and
tested on the branch `claude/landing-page-ios-play-c19tgq`. Fetch that branch
and work from it (or from `main` once it is merged). Do not write a second
implementation, and do not add a 3D library.

**Playbook › Play it in 3D** (`openSim3d`, `closeSim3d`, layer `#sim3d` in
`web/index.html`):

- Runs the call the coach is on: the five runs, each man's Shot and Lane 2,
  and his moves after the break.
- Play / Pause, a scrub bar over the whole timeline, speed 1× / ½× / ¼×.
- Drag turns the view, pinch or wheel zooms, a tap looks at a bunker, a man
  (he is then followed as he runs) or a spot on the ground. Buttons and arrow
  keys do the same. Whole field resets the view. Lanes switches lanes off.
- It reads `displayPaths()`, `posAt()`, `S.direct` and `thenLegs()`. It
  routes, times and aims nothing of its own.
- Drawn by hand on a 2D canvas, far faces first (`simCamera`, `simMesh`,
  `simFoot`, `simDraw`). No library, no asset, no network request.
- It is a modal layer outside `#root`: everything under it is inert, Escape
  closes it, focus returns to its button. It saves nothing. It pauses on blur
  and when the app is hidden, and opens paused under reduced motion.
- `window.sim3d` (`state()`, `seek(T)`, `point([x,y,z])`, `heights`, `mesh`)
  is the test hook.

**Their break** in the 3D view (`simOppChoices`, `simSetOpp`, `simOpen`):

- A picker under the controls runs the other team from the far end in blue:
  the five logged on this point, where they plant most, the call the read
  expects, or any call as a what-if. A watched game offers only what-ifs.
- Their runs come from `runsForPlants(layout, plants)`, extracted from
  `breakPaths`. Do not write a second router.
- **Open lines** counts pairs of men with no bunker footprint between them at
  the moment on screen. Flat, as Sightlines judges a lane; never a height test.
- Their lane is drawn only where it was logged three times or more.
- It never says who is shot, who wins, or any odds, and never invents a move
  or a lane for them. Keep it that way.

**Paint down the lane** (`simLaneEnd`, `simPaintLoop`, `SIM_FPS`, `_simFps`):

- A set lane is drawn to where it lands on the measured layout (named bunker,
  else first footprint in the way or the field edge), with its length in feet.
- **Paint speed** is the coach's choice, 240 to 300 feet a second. None is
  shipped and it is never saved. With it, a ball flies each lane in real
  seconds and the lane says distance over speed as "s or more".
- There is no drag or drop model, and the view never says a shot hits. Do not
  add a ballistic estimate without a sourced muzzle speed, ball mass and drag
  figure from the owner.

**Secondary moves** (`then`, `then2` on a man's `S.direct` row):

- Set from **Then** on his row in Direct the five, only through
  `window.setThen(id, field, value)`.
- Bunker ids, per field and per call, kept in the left-end frame like a fixed
  shot. `mirrorDirect` turns them into their twins from the right end.
- `thenLegs(p, d)` routes each move with the break's own router
  (`routeObstacles`, `routeClear`) and is cached in `_thenCache`, cleared by
  `dropPathCache()`.
- The flat field draws each move dashed (`path.then-run`), and `cardLines()`
  carries `moves`, printed on the card and in the shared card text.
- `setThen` refuses a move onto the bunker he is on, a second move with no
  first, and a second move ending where the first did. The app never picks a
  move for the coach.

**Bunker heights** (`BUNKER_LISTED_M`, feet via `SIM_FT`):

- The owner chose the makers' **listed** sizes for the 3D picture. They are
  not measurements, and the screen says so.
- They are for the picture only. Never judge a lane, a sightline or what a
  man can see against them. Sightlines keeps `BUNKER_HEIGHT_M`
  (`{SB: 0.76, Ck: 1.0}`) and its two-agreeing-sources rule; the test pins
  that it is unchanged.
- Every figure and where it was read is in `docs/SIM-3D.md`. Change a height
  only with its source, in the code and that table together. A kind with no
  listed height is drawn flat with a dashed edge and named under the picture.
  Never guess a height from a footprint.

## Files

- `web/index.html`: all of the code above (search for "The break in 3D" and
  "Secondary moves"), two Help answers in `HELP_Q`, two lines in
  `HELP.playbook.how`.
- `test/sim-3d.cjs`: sixteen checks. Registered as `sim-3d` in
  `scripts/run-checks.js`.
- `docs/SIM-3D.md`: the design and the height table.
- `CLAUDE.md`: item 96.
- `site/app.html`, `ios/App/App/public/index.html` and
  `android/app/src/main/assets/public/index.html` are generated copies. Never
  edit them by hand: run `npm run app:artifact` and `npm run sync` after any
  change to `web/index.html`.

## House rules that apply here

- Single-file app, offline first: no `fetch`, no CDN, no new dependency.
- Lanes are white over black casing. Left pit red, right pit blue. Dark
  ground. Secondary type is red, not grey.
- Every control is at least 44 px and has an accessible name.
- Nothing half-done is saved: the 3D view keeps its state in page memory only.
- Never use the banned word for the Shot lanes control (see `CLAUDE.md`).
- Do not skip, weaken or delete a test. Run `node scripts/run-checks.js
  sim-3d` while working and `npm run check` before any push.
- Do not deploy, and do not touch Stripe, Supabase, accounts, hosting, DNS or
  PR #289. Normal merges only: no squash, rebase or force-push.

## Possible next steps (only if the owner asks)

1. Replace listed heights with measured ones when the owner supplies a spec
   sheet or tape measurements.
2. Their counted rotations (`theirMoves`) as moves after the break in the 3D
   view, with the count shown.
3. Timing for a secondary move (on a count, or on a call), if the owner wants
   more than "after the five are set".
4. The same 3D view for a watched game on Scout.
