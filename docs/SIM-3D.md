# The break in 3D

Playbook › **Play it in 3D** (owner, 31 Dec 2026) runs the call on a 3D field:
the five runs, each man's lanes, and where he moves after he plants. It can be
paused at any moment and the view turned round a bunker, a man or any spot.

## What it plays

Nothing in it is new information. It reads what the flat field reads:

| What | From |
|---|---|
| The five runs and when each man leaves | `displayPaths()`, `posAt()`, Go |
| Where he faces and what he lanes | Face, Shot and Lane 2 on his row (`S.direct`) |
| Where he moves next | **Then** on his row (`then`, `then2`), routed by `thenLegs()` |
| The end he breaks from | `ourEnd()`; the picture turns as the flat field does |

A break is one unit of time and each secondary move one more. The scrub bar
covers all of it. A man tapped on the field is followed as he runs.

## Their break

**Their break** under the controls puts the other team on the field, from the
far end, in blue, on the same clock (`simOppChoices`, `simSetOpp`). The coach
picks what they run:

| Choice | Offered when | What it is |
|---|---|---|
| The five logged on this point | A team is in the right pit and the five is logged | `theirFiveNow()`, basis `logged` |
| Where they plant most | Three or more fives logged (`GHOST_MIN`) | `theirFiveNow()`, basis `likely` |
| The read | `nextRead()` has a call, three or more logged | That call, planted by the app's rule |
| What if they run … | Always, for every call with a five on this field | That call, planted by the app's rule |

A watched game offers only the what-ifs: there is no "you" on that field.
Their runs come from `runsForPlants(layout, plants)`, the routing `breakPaths`
uses, turned to their end. A named call for them is the app's five for that
call and the note says so: their real five may stand differently.

**Open lines** counts, at the moment on screen, the pairs of men with no
bunker footprint between them (`simOpen`): a bunker either man stands in or
against is his cover, not a block. It is the flat test Sightlines makes, never
a height test. Their own lane is drawn only from a bunker he has logged them
shooting from three times or more (`teamLanes`, `PREP_MIN`), and only once the
man is planted there.

The view never says who is shot, who wins, or any odds. They have no secondary
moves: the app does not invent one.

## Paint down the lane

Every lane the coach set (Shot, Lane 2) is drawn to where it lands on the
measured layout, not to a fixed length: the bunker he named, or for a
direction, the first footprint in the way or the edge of the field
(`simLaneEnd`, half-foot steps, flat). Its length in feet is printed at the
end. The dotted "facing" stub of a man with no Shot is not a lane and gets
neither a length nor paint.

**Paint speed** is the coach's number, his field's limit, chosen from
240 to 300 feet a second (`SIM_FPS`). None is shipped: with none chosen the
lanes say distance only and nothing flies. With one chosen, one ball flies
each lane at that speed in real seconds (slowed by the speed button), and the
lane says `distance / speed` as "s or more". That is the least the paint can
take: a real ball slows with drag and drops, and the app models neither, so it
never says a shot hits. The choice is page memory (`_simFps`), never saved in
the season.

The paint keeps flying while the break is paused (`simPaintLoop`) and stops
when the app loses focus, is hidden, Lanes is off, or the phone asks for
reduced motion; then the time still shows and nothing moves.

On a screen under 640 px tall the two pickers (Their break, Paint speed) open
over the field from a button beside Close.

## To scale

Positions, footprints, runs, lane ends and distances are all in the feet of
the measured layout (or of the field he built), drawn through one camera with
no stretch. Heights are the one part that is not measured; see below.

## Secondary moves

`then` and `then2` are bunker ids on the man's `S.direct` row, per field and
per call, kept in the left-end frame like a fixed shot. `mirrorDirect` turns
them with the field. `setThen` refuses a move onto the bunker he is already
on, a second move with no first, and a second move that ends where the first
did. The app never picks a move. The flat field draws each one dashed in the
run's colour over black, his card and the shared card text say "moves to",
and the route goes round the bunkers in the way with the break's own router.

## Bunker heights: the makers' listed sizes

The owner chose the makers' listed sizes for the 3D picture, in place of plain
blocks, until he has a spec sheet or a tape on each bunker. They are
`BUNKER_LISTED_M` in `web/index.html`. Each bunker is its measured footprint
raised to the listed height of its kind; a dorito comes to a point.

**These are listings, not measurements, and the screen says so.** They are
used for the 3D picture only. Sightlines keeps its own rule, two agreeing
sources, in `BUNKER_HEIGHT_M` (`docs/SIGHTLINES-HEIGHTS.md`), and no lane is
judged against a listed height.

| Kind | Height used | Listing it was read from | Notes |
|---|---|---|---|
| Snake beam (SB) | 0.76 m | NXL Sup'Air set, 10 ft × 2.5 ft × 2.5 ft; Estratego 0.75 m | Two listings agree |
| Cake (Ck) | 1.0 m | Estratego 1.00 m; NXL Sup'Air set 3.3 ft | Two listings agree |
| Dorito (MD) | 2.0 m | NXL Sup'Air set, large dorito 6.6 ft | Estratego prints 2.10 m |
| Small dorito (SD) | 1.52 m | NXL Sup'Air set, 5 ft | Estratego prints 1.70 m |
| Temple (T) | 1.5 m | Estratego small temple 1.50 m; Yolloy 1.5 m | |
| Maya temple (MT) | 2.0 m | NXL Sup'Air set, tall temple 6.6 ft | Estratego prints 2.13 m |
| Can (Br) | 1.5 m | A retailer's Sup'Airball can, height 1.5 m | One listing |
| Giant brick (GB) | 1.52 m | NXL Sup'Air set, 5 ft × 5 ft × 10 ft | Laid on its side, so 5 ft |
| Cylinder (C) | 1.6 m | One listing, 160 cm | One listing |
| Tree (Tr) | 1.5 m | One seller, 1.5 m × 1.0 m | Another set prints 1.75 m |
| Mini-W (MW) | 1.52 m | NXL Sup'Air set and one seller, 5 ft high | Another site prints 1.22 m |
| Wing (Wg) | 1.4 m | One seller, 1.9 m × 1.4 m × 0.4 m | The listing does not say which figure is the height |
| Giant wing (GW) | 1.0 m | Airbunker, about 1.0 m | A different maker's line |
| Giant plus (GP) | 2.44 m | Estratego, 2.44 m × 2.44 m | The listing does not say which figure is the height |

All of these were read from search results on 31 Dec 2026. The sellers' own
pages could not be opened from the session that wrote this, so no figure was
checked against the page itself. A kind with no entry in `BUNKER_LISTED_M` is
drawn flat with a dashed edge and named in the note under the picture.

**To replace a figure:** change it in `BUNKER_LISTED_M` and in this table
together, and say where it came from. A tape on an inflated bunker at the
owner's field, or the kit maker's spec sheet, beats every row above.

The drawn man is 1.75 m, a drawing aid. His lane leaves at standing eye
height, 1.64 m, the sourced figure Sightlines uses.

## How it is drawn

By hand on a canvas, far faces first: no library, no download, no request, so
it works with no signal. It stands on its own layer outside `#root` (`#sim3d`),
like the Quick log, so a redraw underneath never touches it. Everything under
it is inert, Escape closes it and focus returns to its button. It keeps
nothing in the season. It pauses when the app is hidden or loses focus, and
its loop stops on Close. With reduced motion it opens paused.

Controls: Play / Pause, a scrub bar, speed (1×, ½×, ¼×), turn left and right,
higher and lower, closer and further, Whole field, and Lanes. One finger
turns the view, two pinch to zoom, and a finger that lifts where it landed
looks at what is under it. Arrow keys turn, + and − zoom, Space plays.

`test/sim-3d.cjs` covers the moves, the timeline, the camera, the controls
and phone and tablet fit.
