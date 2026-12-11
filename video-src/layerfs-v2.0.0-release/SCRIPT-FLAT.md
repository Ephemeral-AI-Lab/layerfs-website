# LayerFS 2.0 release film: flat 2D version in the 1.0 style

The same story and timeline as the desk film (`SCRIPT-DESK.md`, `desk/src/film.js`), rebuilt flat like the
1.0 release video (`~/Downloads/layerfs-v1.0.0-release (1).mp4`), with a **different transition at every act change**.
No voice-over; captions carry the story. 120 s, 1920×1080. The music is fixed (D major, 120 BPM, one bar = 2 s), so
picture beats must land on the times below.

Project: `flat/`. Run tools from `~/lemo-opuscar` with Chrome:

```
export PLAYWRIGHT_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cd ~/lemo-opuscar && node core/render/still.mjs ~/Ephemeral-AI-Lab/layerfs-v2-release-video/flat 30 36.5 --q act=3 --out <scratch dir>
```
`--q act=k` renders act k alone (no transitions) at any t; leave it out to see the cut with transitions.
`--range a:b:step` renders a run of frames. Captions are drawn on top (`--q nosub` hides them).

## The 1.0 look (study `scratchpad/v1/*.jpg|png` frames, and the website figure)

- Warm off-white page `#faf9f6`, faint dot grid (kit `paper`). Flat. No textures, no 3D, no perspective.
- Cobalt `#2f5bb5` for what matters; orange for problems; green for success; red only for the conflict / lost laptop.
  Branch colours: main blue, cart `#3e9b8f`, search `#7b5cc4`, release `#d49a2a`. MinIO `#c72e49`, R2 `#f38020` (text only, no logos).
- Fonts: Instrument Sans (`IS`, headlines/titles) and IBM Plex Mono (`PM` 500/600, everything technical).
- 1.0 objects: white windows with hairline borders and a grey title bar (kit `win`), the pale-blue Store box with a
  3 px cobalt border, counter and chunk squares (kit `storeBox`), branch graphs as thin lines with square layer nodes
  and round commit rings, mono pills, dotted routes, the website critters as flat sprites (kit `sprite`, 60–110 px tall).
- Motion: things pop in with a small overshoot, lines draw on, text types, counters tick, critters hop with squash.
  Calm and precise; lots of white space; one idea per frame.
- Captions (hud.js, already done) sit top-left: label at y≈143, headline 76 px at y≈250, a second line at y≈338.
  **While a caption is up, keep content out of x < 1250, y < 370.** Content lives in y 380–1040 and the right side.
  A footnote sits bottom-right (x > 1450, y > 1030) in 24–51, 64–73, 77–93: keep that corner clear then.

## Code contract (`flat/src/`)

- `kit.js`: helpers (read it): `paper, sprite, hop, popS, card, win, storeBox, pill, route, ring, typed, camAt, applyCam,
  camSpeed, ev`, easing (`seg, eo, ei, eio, back, spring, ss, lerp, clamp, hash`), `COL, txt, rr`.
- `art.js`: the card faces from the desk film, flat already (`preview_art.js`'s sheets in `desk/` show each state):
  `drawStore` (660×440 branch-graph card), `drawTerm` (400×260 agent terminal), `drawStoreDb`, `drawBucket`, `drawRecap`,
  `drawQuote` (0.31×), `drawMeter`, `drawBench`, `drawStamp`, `drawEnd`, `drawTrayTab`, `drawWsTile`, `drawLogo`,
  `STORE_NODES`, `SIZES`, `END_ITEMS`, `IDEAS`. Blit them with `card(c, drawX, state, SIZES.x, cx, cy, scale)`.
  You may add new drawing code in your own act files; do not edit `art.js`, `kit.js`, `main.js`, `hud.js`, `layout.js`
  (ask the lead in your report if you need a change there).
- Each act file `src/acts/aK_*.js` exports:
  - `draw(c, t)`: draws the act on a 1920×1080 context that already holds the paper. Pure function of t (any order).
    It is called for every t in the act's window below (window includes the transition overlaps). Use `c.save/restore`.
  - `events(ev)`: pushes sound events with kit `ev(list, t, type, screenX, extra)`.
  - optional `ANCHOR` (see transitions), `dark(t)` (0..1, act 5 only), `speed(t)` (camera speed for whooshes; use
    `camSpeed(keys, t)` if the act moves a 2D camera; whooshes fire above ~0.9).
- Sound event types (foley synthesizes them; unknown types are dropped):
  `pop` (k index climbs in pitch; `big:true` for the big one), `hop`, `land`, `type` (`n` chars, `d` seconds,
  `enter:false` to drop the Return), `print`, `cube`, `arrive`, `conflict`, `tick`, `merge`, `publish`, `flip` (k),
  `rise` (k), `sticker`, `shipped`, `spill` (d), `slide` (d), `data` (d), `stack` (k), `wobble` (d), `press`, `debris`,
  `stamp`, `drop`, `pulse` (d), `route` (d, n), `blink`. Optional `v` gain (default 1).
- Music hits: **4, 12, 20, 41, 48, 56, 68, 86, 96, 104, 116**. Conflict thinning 36–41; spill silence 65.5–67.4;
  tension build 76–86, release at 86. Stamp `conflict` at 36.0, `tick` 41.0, `publish` 48.0, `press` 86.0,
  `stamp` 96.0, `drop` 104.0 exactly.

## Acts, windows and transitions (main.js owns the transitions)

| act | file | window it must draw | into the next act |
|---|---|---|---|
| 0 open | a0_open | 0 – 6.6 | **push-up** 5.8–6.6: act 0 slides up off the top, act 1 rises from below |
| 1 recap | a1_recap | 5.8 – 16.6 | **zoom-through** 15.7–16.6: dive into the "Decentralized Agents" tile; act 2 fades in from 90 % scale. Act 1 exports `ANCHOR.zoom(t) → [x, y, w, h]` of that tile on screen |
| 2 stores | a2_stores | 15.7 – 24.0 | **match cut** at 24.0: act 2's last frame must equal act 3's first (`layout.js` `L24`) |
| 3 coordination | a3_coord | 24.0 – 52.4 | **whip-pan** 51.5–52.4: act 3 slides out left with blur, act 4 slides in from the right. Send the publish pulse running right, off screen, into it |
| 4 sandboxes | a4_sandbox | 51.5 – 64.4 | **card flip** 63.7–64.4: the page flips on its vertical axis; act 5 is on the back |
| 5 durable | a5_durable | 63.7 – 74.5 | **iris** 73.6–74.5: a circle opens from the Store box. Act 5 exports `ANCHOR.iris(t) → [x, y]` (Store centre) |
| 6 storage | a6_storage | 73.6 – 94.6 | **tile wave** 93.5–94.6: the page turns over in 12×7 tiles, top-left to bottom-right |
| 7 benchmarks | a7_bench | 93.5 – 104.1 | **pull-back** 103.4–104.1: act 7 shrinks into the end card's link chip while act 8 settles from 112 % scale. Act 8 exports `ANCHOR.chip(t) → [x, y, w, h]` |
| 8 end | a8_end | 103.4 – 120 | fade to paper 119–119.9 (hud) |

During an incoming transition the act should already be laid out (it is seen sliding/flipping in), so start its
build just as the transition ends, not before it.

### Act 0 — open (0–6.6)
Caption 1.5 "We're back." The 1.0 logo moment, quicker: the mark builds (blue line with dots draws, light-blue caret
drops in; `drawLogo`, or redraw from `assets/logo.svg`), "LayerFS" types beside it, centred large. **4.0 hit**: a green
"v2.0" pill pops beside the wordmark (`pop big`). 4.4–5.6: the 1.0 critter parade: a thin baseline draws across
y≈900 and critters pop onto it one by one (`pop` k climbing).

### Act 1 — recap (5.8–16.6)
Captions 6.6 "Last time: six ideas." (+9.0 "Some were promises."), 12.0 "2.0 makes them real."
The six ideas card (`drawRecap`, states `shown`, `promise`, `real`) large, lower right of the caption zone. Ideas
appear one by one 6.6–8.4 (`pop` k). 9.0: "not yet" stickers slap onto the promises (Decentralized Agents, Ultra
Storage) (`sticker`), the rest dim. **12.0 hit**: stickers flip to "shipped ✓" (`shipped`), all tiles light up.
The frog sits on the card's top edge and reacts. `ANCHOR.zoom(t)` returns the Decentralized Agents tile rect.

### Act 2 — stores (15.7–24.0)
Captions 16.6 "SQLite: one computer.", 20.0 "PostgreSQL: every computer."
16.6–19.6: one laptop: terminal A (`drawTerm`) with its `store.db` card (`drawStoreDb`, SQLite, count 48 → 49 at
17.2 with a commit) inside a dashed "laptop" outline; the other three computers ghosted at their L24 spots with red
dashed links that stop short (✕). 19.0–20.0: chunks stream from store.db to the centre; **20.0 hit**: the Store card
(`drawStore`, `pg 1`) pops up at L24 (`pop big`, `rise`), store.db fades; 20.3–21.5 dotted links draw to all four
terminals (`route`); the critters pop next to their terminals (A frog, B ghost, C crab, D bot). Must end exactly on
`L24` at 24.0.

### Act 3 — multi-agent coordination (24.0–52.4)
Starts from `L24`. Use the real commands, order and times in `desk/src/film.js` (`run(...)` calls: fork 24–27,
mounts A 27.5 / C 27.9 / B 28.1 / D 28.4, commits A 32.5 / C 32.9 / D 33.3, B's commit 34.0 → conflict lands 36.0,
exec 36.9 → markers 38.5, recommit 38.9 → lands 40.9, merge 44.9, publish 47.0, L4 slams 48.0, pulse 48.15) and its
Store states (`fork`, `conflict`, `merge`, `publish`, …). A 2D camera (`camAt/applyCam`) may push in: on B's
terminal for the conflict (35.3–39.4), on the Store graph for merge/publish (44.5–49.5), wide otherwise; export
`speed(t)`. Commits fly as small squares from a terminal to their node on the graph (`cube`, `arrive`); B's bounces
back red (`conflict`), the terminal and graph go red, then resolve (green tick at 41.0). Workspace tiles
(`drawWsTile`) under each terminal show "dev:cart", "work:cart", … after mount. 48.0 L4 slams, then the publish pulse
runs along main and off the right edge (into the whip). Captions 24, 28, 32, 36, 38.2, 40, 45, 48.

### Act 4 — sandboxes (51.5–64.4)
Captions 52.4 "Docker was the only Sandbox.", 56.0 "Not anymore.", 59.0 "Same mount → run → commit → unmount. /
Everywhere." Six sandbox trays in a 3×2 grid on the right, tabs (`drawTrayTab`) all "Docker", each holding its
Workspace tiles. **56.0 hit**: tabs flip one by one every .25 s to dev→macOS, tests→Apple container, work→Linux,
bench→Lima, api→Docker, ui→Docker (`flip` k). 59–63: in each tray the four step pills mount → run → commit →
unmount light up in turn on the beat (`blink`), staggered. Penguin pops at 62.2 heading for the backups (it reappears
in act 5).

### Act 5 — durable shared history (63.7–74.5)
Captions 64.4 "Lost the laptop?", 68.0 "The Store wasn't." Laptop terminal A with `store.db` (count 50), the Store
box (PostgreSQL) and two backup buckets (`drawBucket` MinIO, Cloudflare R2), backup chunks streaming 64.4–65.6
(`data`). 65.4 coffee mug tips, 65.5 spill (`spill`): a brown puddle spreads over the laptop; 66.6–67.5 the laptop
drops off the bottom (`slide`); **lights out** 66.0–67.8 (`dark(t)` → 1, call `paper(c, d)` yourself; only the Store
glows). **68.0 hit**: lights back, a new laptop drops in (`drop`), restore streams 68.2–69.5 from the Store and
buckets (`data`), store.db "lost" → C50 at 69.5, C51 at 70.4 with a new commit (`tick`). `ANCHOR.iris(t)` = Store centre.

### Act 6 — storage (73.6–94.6)
Captions 74.5 "10 copies take 0.31 of one.", 77.0 "Worried about storage blowing up?" (+81 "We were too."),
86.0 "Now it compacts.", 90.0 "History keeps growing. / Storage stays small."
74.5–76.7: ten copy tiles collapse into one Store with the 0.31× card (`drawQuote`). 77–85.5: orange feature tags
fly in (history, branches, sandboxes, backups, workspaces) and a storage stack grows slab by slab (`stack` k), the
meter (`drawMeter`) climbs to red, the stack wobbles 84–85.5 (`wobble`). **86.0 hit**: a press slams (`press`,
`debris`), the stack compacts to a thin green slab, meter drops low. 90–93.4: a small chart: commits line climbing
(blue) vs storage line flat (green).

### Act 7 — benchmarks (93.5–104.1)
Captions 94.6 "Don't trust us.", 96.0 "Check." The benchmarks card (`drawBench`, real numbers) large on the right,
panels printing 94.6–95.8 (`print`). **96.0 hit**: the stamp "layerfs.ai/benchmarks" slams on (`stamp`). Jelly pops
94.2. 101: eight cameo critters pop around the edges and bounce on the beat (every .5 s) until the pull-back.

### Act 8 — end (103.4–120)
The end card (`drawEnd`, `n` items printed) centred, large; it lands at **104.0** (`drop`), items print from 106 at
.32 s each (`print`). The 1.0 critter parade along the bottom baseline, critters bobbing on the beat. **116** final
chord: everyone hops once. `ANCHOR.chip(t)` = the "layerfs.ai" chip rect on screen (work it out from `drawEnd`'s layout).
