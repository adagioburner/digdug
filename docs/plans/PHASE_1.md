# Phase 1, in detail: the board

Written on 2026-12-25 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually landed is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 1, and where the two differ, that file is the true one. That includes what Andrei changed on 2026-12-26 after seeing the first boards: the choices of width, hex shape and depth in this plan, and nuggets that touch, are gone.

This plan decides no rule and no number of the game. Where Andrei's aims for the board had to be turned into something a test can count, the reading is listed in §3 and goes into [`GDD.md`](../../GDD.md) marked `[INFERRED]`, for him to strike. What the GDD does not say stays a question in [`OPEN_QUESTIONS.md`](../OPEN_QUESTIONS.md).

---

## 1. What phase 1 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 1:

1. The hex grid in `core`, with flat sides up (Q17): positions, the six hexes each one touches, the straight columns, and the uneven top edge, where the top hex of every column is on the surface. Which columns sit half a hex lower is a setting (Q41).
2. The board: each hex is one of the seven rocks or a nugget (GDD §2).
3. `generateBoard(seed, config)`, meeting Andrei's aims as he gave them (Q15, Q26, Q27, Q29).
4. The measuring report, whose checks become tests.
5. The board page on the preview site: type a seed and see that board, with the seven textures told apart by colour and by pattern (Q29), and a switch between candidate widths, starting from the 10 across he named (Q17). Nothing on it is playable.
6. A reference board committed as text.

**Andrei decides here:** `board_width`, from the candidates on his phone; if it comes out odd, which columns sit lower (Q41); and whether the boards and the textures look right.

**Done when:** any seed draws its board on the preview site, the batch numbers meet the aims, and `board_width` has a number.

He has also been told in the project chat that the board page will let him try, on his phone: hexes with flat sides up at about 10 across, the shape of a hex, the width, and the board's height. All four are on the page (§7).

---

## 2. What was checked before planning

| Checked | Found |
|---|---|
| The grid's arithmetic | A trial of the neighbour rule and the distance formula of §5.1, on boards 5 and 6 wide with either columns lowered: the six hexes the rule gives are exactly those whose centres lie one hex away, and the formula equals the number of steps of the shortest walk, for every pair of hexes. |
| Whether one generator can meet all the aims at once | A trial of the generator of §5.3, over 300 seeds at each of 16 sizes from 6 by 12 to 12 by 48, with either columns lowered. Its numbers are in §5.4. Every aim held at every size, and no board broke a hard rule. |
| How fast it is | About half a millisecond a board at 10 by 24. A batch of 200 runs in a browser without a wait worth a progress bar. |
| What the knobs do | Nugget spacing from 2 to 4 moves a 10 by 24 board from about 61 nuggets to about 17, smoothly (§5.4). The layer spread from 0.06 to 0.25 moves the board from clear strata to rocks at any depth. Both are matters of taste, so the page shows them (§7). |
| Fewer rock types than seven | With 5 or 6 the generator behaves as with 7. With 4, one board in fifty is made again. With 3, about three in ten are, and clusters wider than half the board appear. With 2 it gives up. This is the map-colouring limit of §5.3 step 3, and it is why the generator checks its own boards. |
| Running the tools | Node 22.24 runs a TypeScript file under `tools/` that imports the workspace's packages, with no build step, as AdventureGame's `pnpm map` does. |
| AdventureGame's conventions | Its `core` data is camelCase with `readonly` fields; its tools are one `cli.ts` behind `pnpm map` and `pnpm map:batch`; its reference map is `golden/maps/<seed>.txt`; its generator makes a rejected map again from the same seed, up to a fixed number of attempts. All four are followed here. |

The trial code is not kept. It was a sketch to learn what to plan, and the real code is written from this plan with its tests.

---

## 3. Readings of Andrei's aims

Each aim he gave has to become something that can be counted. These are the readings. They go into GDD §2 marked `[INFERRED]`, and he can strike any of them.

| His words (Q15, Q27) | Read as | Why this reading |
|---|---|---|
| Nuggets "about 2-4 hexes apart on average" | Distance is counted in steps from a hex to one it touches, so two nuggets that touch are 1 apart. Each nugget's distance is to the nugget nearest to it, and the average over all nuggets is between 2 and 4. | The plan's phase 1 already measures "how far each nugget is from its nearest neighbour". Counting steps is the only distance a hex board has without drawing it. |
| "Let them touch from time to time" | Over many boards, some nuggets touch another, and they are few. | The generator has a knob for it, and the report gives the share. |
| Nothing said of depth when asked whether nuggets get closer deeper down (Q27) | Spacing is the same at every depth. | The register already records it under Q27. |
| Clusters "typically block a quarter to half width" | A cluster is a group of hexes of one rock, each touching another of the group. The width it blocks is the number of columns it stands in. "Typically" is counted by rock, not by cluster: of all rock hexes, the share lying in clusters a quarter to half the board wide. | A cluster of one hex and a cluster of twenty are both one cluster. Counting hexes asks what a player meets when they dig. |
| "It should still be possible to dig around them" | A rule every board keeps: no cluster reaches from one side of the board to the other. | A cluster across the whole width is the one kind that cannot be passed without its tool. |
| "It starts with mostly sand, clay, and sandstone, and goes down to granite and basalt" (ice now stands for sandstone, Q29) | In the top quarter of the rows, the first three rocks of the order are together more than half of the rock. In the bottom quarter, the last two are. Each rock lies deeper on average than the one before it in the order. | "Mostly" is more than half. A quarter of the depth is deep enough to hold whole clusters and shallow enough to be "the start". |

One point the aims leave open becomes a question, **Q45: may a nugget lie in the top row?** Q15 asked whether nuggets can be anywhere or only below some depth, and the answer did not cover it. The generator applies no rule Andrei did not give, so nuggets can be anywhere, the top row included, and the board page shows what that looks like. If he rules them out of the top rows, the change is one line in the nugget step (§5.3, step 1) and a new row in GDD §9.

Two things are shown and not asked, because nothing has to be decided for the board to be built:

- **How common each rock is over the whole board.** The generator makes the middle rocks about twice as common as sand and basalt (§5.4), which follows from the layers and was not chosen. The report prints the shares.
- **How many nuggets there are.** It follows from the spacing and the board's size. The page prints the count and what the nuggets pay in all, and phase 2 measures how many rounds they last.

---

## 4. Decisions of this plan, with reasons

All are engineering. None is a rule or a number of the game.

1. **Positions are a column and a row.** `{ col, row }`, both from 0: `col` from the left, `row` from the top of its own column. It is how GDD §2 counts (`board_width` columns, `board_height` hexes in each), it is what a person would say aloud, and the reference file reads the same way. Distances are worked out by a short formula, with no second coordinate system kept beside the first.
2. **Which columns sit lower is a value of the config, not decided (Q41).** It joins the first table of GDD §9 as one row, `lower_columns`, held as a not-decided marker like `board_width`. Nothing reads a default: the tests, the tools and the page each pass a candidate. Counting the leftmost column as the first, as Q41 does, `'even'` is its option A (the first column is a high one) and `'odd'` its option B.
3. **A board carries its own shape.** `Board` is `{ width, height, lowerColumns, cells }`. The rules engine of phase 2 and every page then read the shape from the board they were given, never from the config, so a board sent to every player (GDD §11.8) means the same on each device.
4. **The generator's knobs are few, and each of Andrei's numbers is used as he gave it.** The cluster widths come straight from `cluster_width_share`. The nugget spacing is a knob that a test keeps inside `nugget_distance_average`. Four numbers are added, all in the engineering part of the config (§5.5).
5. **The generator checks its own boards.** A board that breaks a hard rule (§5.3, step 4) is thrown away and made again from the same seed's next stream, up to a fixed number of attempts. With seven rocks the trial never needed a second attempt. The check is there so that the rule holds by more than luck, and so that changing `n_rock_types` cannot quietly produce a wall.
6. **Each step of the generator draws from a stream of its own** (`fork`), so that a change to how rocks are chosen cannot move the nuggets, and a reference file's diff points at the step that changed.
7. **What measures a board lives beside what makes it,** in `boardgen`. The generator's own check, the report, the tests and the page all count clusters and distances with the same functions.
8. **The reference files are a board and a report.** The board is drawn in text the way it lies (§6.1). The report is the batch's numbers (§6.2). Both are exact functions of their seeds, so either moving is a finding.
9. **The page keeps what phase 0's page showed,** folded away at the bottom: the commit it was built from, and every number of GDD §9 beside the value the code holds, now with the generator's own numbers under them. The plan said phase 1 replaces that page; keeping the list costs nothing and Andrei can still check numbers on his phone.
10. **The page's choices are in the address,** so a link opens the same board with the same settings. Andrei can send back the address of a board he likes or dislikes.
11. **Tapping a hex names it.** The width is to be judged by whether hexes are "still clickable" (Q13), so the page must answer a tap: it outlines the hex and its cluster and says what they are. This is looking, not playing: nothing changes on the board.
12. **`erasableSyntaxOnly` joins the compiler's settings.** The tools are run by Node as they are, which only works for TypeScript that can be erased. With the setting, the type check refuses anything else, in any package.
13. **No test drives the page in a browser yet.** That comes with the first game screens in phase 3, as phase 0's plan says. The page's logic is tested as plain functions, the board's drawing through React's own rendering to text, and the built page is looked at in a headless browser at a phone's size before the pull request.

---

## 5. The grid, the board and the generator

### 5.1 `core`: the hex grid (`hex.ts`)

Flat sides up: columns are straight, and every other column sits half a hex lower.

- `Hex` is `{ col, row }`. `Grid` is `{ width, height, lowerColumns }`.
- `isLowered(grid, col)`: with `'even'`, the second, fourth, sixth column and so on (`col` 1, 3, 5); with `'odd'`, the first, third, fifth.
- `contains(grid, hex)`, `indexOf(grid, hex)` (`row * width + col`), `hexAt(grid, index)`, `allHexes(grid)` in index order.
- `neighbours(grid, hex)`: the hexes it touches that are on the board, at most six. In its own column, `row - 1` and `row + 1`. In each column beside it: `row - 1` and `row` when its own column is a high one, `row` and `row + 1` when it is a lowered one.
- `distance(grid, a, b)`: steps of the shortest walk. With `y = 2 * row + (lowered ? 1 : 0)`, `dx = |a.col - b.col|` and `dy = |a.y - b.y|`, it is `dx + max(0, (dy - dx) / 2)`.
- `hexesWithin(grid, hex, steps)`: every other hex at that distance or nearer.
- `surface(grid)`: the top hex of every column, `row` 0, the lowered columns included (GDD §2).
- `centre(grid, hex)`: where the hex's middle lies, in units of the distance from a hex's middle to a corner: `x = 1 + 1.5 * col`, `y = (√3 / 2) * (1 + 2 * row + (lowered ? 1 : 0))`. The page draws from it, and a test ties it to `neighbours`.

The generator works on indexes for speed, so each of `neighbours`, `distance` and `hexesWithin` also comes in a form that takes and gives indexes.

### 5.2 `core`: the board (`board.ts`)

- `NUGGET` is `'nugget'`. `Cell` is a `RockType` or `NUGGET`.
- `Board` is a `Grid` with `cells`, one for each hex in index order. Nothing in it changes during play: what has been cleared belongs to the state of a game, in phase 2.
- `cellAt(board, hex)`, `nuggets(board)`.
- `boardToText(board)` and `boardFromText(text)` (§6.1). Phase 2's tests are to run on "small hand-made boards that can be read line by line", and this is how they will be written.

### 5.3 `boardgen`: `generateBoard(seed, config)`

It reads `board_width`, `board_height` and `lower_columns` through `read`, so a number that is not decided stops it with that number's question. It refuses a width below 2 (one column cannot be dug around) and sizes that are not whole numbers above 0.

Each attempt runs three steps, each on its own stream of the seed's random numbers.

**Step 1: the nuggets.** Go through every hex in shuffled order. Each draws the distance it would keep: `nugget_spacing`, or for a spacing between two whole numbers, the one below or the one above, as likely as the spacing is near to each. The hex becomes a nugget if every nugget already placed is at least that far away, and at least as far as that nugget's own distance. Besides, each hex has a small chance, `nugget_stray_chance`, of becoming a nugget whatever is near it: that is what lets two touch (Q27). Depth plays no part.

Both nuggets keeping their distance matters. In the trial, letting only the new one count made a spacing of 2.5 behave like 2: the short distances filled every gap the long ones left.

**Step 2: the clusters.** Only the rock hexes take part, so a cluster is never held together through a nugget.

- A cluster may stand in a whole number of columns between `cluster_width_share.min` and `cluster_width_share.max` of the board's width: 3, 4 or 5 on a board 10 wide. Each cluster draws its own limit from those, all equally likely. It may be no taller in rows than that same limit, which keeps clusters round instead of running down the board as veins.
- Starting hexes are scattered as nuggets are, kept apart by the middle of that same range of widths (3.75 steps at 10 wide), with no strays.
- All clusters then grow at once. Every hex beside a cluster is a candidate for it, once for each side it touches the cluster on. One candidate is drawn at random and joins its cluster, unless it is already taken or would make the cluster too wide or too tall. This repeats until no candidate is left. Counting a candidate once for each side makes hexes in a cluster's hollows likelier than hexes at its tips, so clusters fill out.
- Hexes that no cluster could take are then gone through in shuffled order: each one still free starts a new cluster with a limit of its own, which grows alone until it can grow no more.

**Step 3: the rocks.** Each rock has a home depth, and the homes are spread evenly from the top of the board to the bottom in the order of `rock_types`: the first at 1/14 of the depth, the last at 13/14. Clusters choose from the top one down. A cluster may not take a rock that a cluster touching it already has, so clusters never merge into wider ones. Among the rest it draws by a bell curve on how far the cluster's own middle is from each rock's home, of width `layer_spread`.

If every rock is taken by a neighbour, it draws from all of them, and step 4 judges the result. If the curve gives nothing at all to any rock it may take, which only a very small spread can cause, it takes the one whose home is nearest.

Choosing from the top down matters. In the trial, choosing in random order put slate, granite or basalt on 4% of the top quarter, because a cluster chosen late could find every likely rock taken. From the top down it is 0.3%.

**Step 4: the hard rules.** The board is kept if all hold, and made again otherwise:

- No cluster stands in both the leftmost and the rightmost column (§3).
- It has at least one nugget and at least one rock hex. Every nugget is then next to rock or joined to one that is, so every nugget can be collected.

After `max_attempts` boards thrown away it gives up with an error that says which rule kept failing.

`generateBoardWithAttempts(seed, config)` gives the board and the number of attempts, for the report. `generateBoard` is the board alone.

### 5.4 What the trial measured

300 boards, 10 wide and 24 deep, with the knobs of §5.5:

| Aim | Measured |
|---|---|
| Sand, clay and ice in the top quarter | 90.5% of the rock there |
| Granite and basalt in the bottom quarter | 61.3% (slate is most of the rest: touching clusters differ, so two rocks alone cannot fill a layer) |
| Rocks in their order by average depth | sand 0.15, clay 0.20, ice 0.33, limestone 0.51, slate 0.66, granite 0.75, basalt 0.82 of the depth |
| Rock in clusters a quarter to half the width across | 91.4% (3 columns 26%, 4 columns 32%, 5 columns 33%); none wider than half; 8.6% narrower |
| A rock from side to side | never |
| Nearest nugget, on average | 2.90 steps (88% of nuggets at 3) |
| Nuggets touching another | 3.9%; 43% of boards have at least one such pair |
| Nuggets on a board | 28 on average, from 22 to 33: 11.7% of the hexes |
| Each rock's share of all rock | sand 9%, clay 14%, ice 16%, limestone 18%, slate 17.5%, granite 14%, basalt 11% |

Across the other sizes, from 6 by 12 to 12 by 48 with either columns lowered: the top quarter 86% to 95%, the bottom quarter 58% to 74%, in clusters of the right width 87% to 94%, nearest nugget 2.88 to 2.95, touching 3% to 5%.

What the nugget spacing does, on a board 10 by 24:

| `nugget_spacing` | Nuggets on a board | Nearest nugget, on average |
|---|---|---|
| 2 | 61 | 1.97, below his 2 |
| 2.5 | 38 | 2.33 |
| 3 | 28 | 2.90 |
| 3.5 | 20 | 3.30 |
| 4 | 17 | 3.75 |

The real code will not give these exact numbers, since its streams are named differently. It has to give numbers that pass the same checks, and its own are committed as the reference report.

### 5.5 The numbers the code adds

All in `packages/config/src/engineering.ts`, in three groups. None is Andrei's, and each says so.

**`boardgen`: the generator's knobs.**

| Name | Value | What it is |
|---|---|---|
| `nugget_spacing` | 3 | Steps a nugget keeps the others away. The middle of his 2 to 4. A test keeps it inside `nugget_distance_average`. |
| `nugget_stray_chance` | 0.005 | For each hex, the chance of a nugget that keeps no distance. |
| `layer_spread` | 0.1 | How far a rock strays from its home depth, as a share of the board's depth. |
| `max_attempts` | 100 | Boards thrown away before giving up. |

**`board_checks`: how the report reads his words** (§3).

| Name | Value | What it is |
|---|---|---|
| `depth_band_share` | 0.25 | The share of the rows that counts as the top, and as the bottom. |
| `top_rocks`, `bottom_rocks` | 3, 2 | How many rocks of the order he named for the top and for the bottom. |
| `mostly_share` | 0.5 | "Mostly" is more than this. |
| `typical_share` | 0.5 | "Typically" is at least this. |
| `touching_share_max` | 0.1 | "From time to time" is no more than this share of nuggets, and more than none. |
| `report_boards` | 200 | Boards in a batch. |

**`board_page`: what the page offers to try.** None of these is a decision, and the page says so.

| Name | Value |
|---|---|
| `width_candidates` | 8, 9, 10, 11, 12 |
| `height_candidates`, `height_start` | 16, 24, 32, 40, 48; starting at 24 |
| `hex_height_shares` | 1, 0.85, 0.7: a hex as tall as a regular one, and two flatter ones |
| `nugget_spacing_candidates` | 2.5, 3, 3.5, 4 |
| `layer_spread_candidates` | 0.06, 0.1, 0.16 |

`EngineeringConfig` becomes these three groups, typed. `withGameValues(config, values)` joins `setting.ts`: a copy of the config with those values of the game part replaced, which is how a candidate is tried.

---

## 6. The reference files and the report

### 6.1 A board as text

Two lines of text for each row of hexes: the high columns on the first, the lowered ones on the second, set in by half a column. A hex is two letters, the first two of its rock's name, and a nugget is `Au`. A test keeps the seven codes distinct.

```
sa    cl    Au    sa    sa
   sa    cl    ic    sa    sa
sa    cl    ic    sa    sa
   cl    cl    ic    ic    sa
```

Read it as the board lies: a hex touches the one two lines above and two lines below, and the four on the lines just above and just below. `boardFromText` reads the same text back, taking the width, the height and which columns are lowered from where the codes stand; it skips empty lines and lines that start with `#`, and it refuses a text with a hex missing, a hex twice or a code it does not know.

`golden/boards/digdug-10x24.txt` is the board for the seed `digdug`, 10 wide and 24 deep, with the even columns lowered as in the picture Andrei was shown for Q17. Its first lines, each starting with `#`, give the seed, the size and the nugget count. Neither the 24 nor the lowered columns is a decision: a reference file needs some size, and its name says which.

### 6.2 The report

`measureBoard(board)` counts one board: each rock in each row; every cluster with its rock, its hexes and the columns it stands in; each nugget's distance to the nearest other; how many nuggets touch another; whether any cluster reaches both sides.

`summariseBoards(measures, config)` turns a batch into the report: the checks of §3, each with what it measured, its aim and whether it holds, and under them the tables behind them: nuggets on a board, the distances to the nearest nugget, the columns clusters stand in, each rock's share row by row and over the whole board, and how many boards were made again. `formatBoardReport` writes it as plain text.

`golden/boards/report-10x24.txt` is the report for `report_boards` boards, 10 by 24, seeds `board-1` upwards. Every number of §5.4 is then on GitHub to read, from the real code.

The checks, as the report words them:

| Check | Aim | From |
|---|---|---|
| Sand, clay and ice in the top quarter | more than half of the rock | Q15, Q29 |
| Granite and basalt in the bottom quarter | more than half of the rock | Q15 |
| Rocks in their order, by average depth | each deeper than the one before | Q15, Q26, Q29 |
| Rock in clusters a quarter to half the width across | at least half | Q15 |
| Boards with one rock from side to side | none | Q15 |
| Nearest nugget, on average | 2 to 4 steps | Q15 |
| Nuggets touching another | more than none, at most a tenth | Q27 |
| Boards with no nugget or no rock | none | GDD §5 |

The rocks named in the first two are read from `rock_types` and `top_rocks`, `bottom_rocks`, not written into the code.

---

## 7. The board page

Phone first, since a phone held upright is the measure the width is chosen by (Q13). Vite and React, with the board as SVG behind one component (`STACK.md`). It replaces phase 0's page.

**From the top:**

1. "Dig It Up", and one line: this is a board to look at, and nothing on it can be played yet.
2. **Seed:** a box to type in, and "Another board", which fills in a random one. The board follows every keystroke. It starts at `digdug`, which is the reference board.
3. **Width:** 8, 9, 10, 11, 12, starting at the 10 Andrei named.
4. **Depth:** 16, 24, 32, 40, 48, starting at 24, with a note that the depth is measured from played games in phase 2 (Q13) and these are only to look at.
5. **First column:** high or low. Shown only while the width is odd, where the two differ (Q41).
6. **Hex shape:** regular, flatter, flattest. It changes how tall a hex is drawn and nothing about the board.
7. **More to try,** folded away: **Nuggets** about 2.5, 3, 3.5 or 4 apart, and **Layers** sharp, medium or loose. Each replaces one knob of the generator for the boards on this page.
8. **The board.** As wide as the screen. It scrolls with the page, and the top edge is uneven as it will be in the game.
9. A line under it: how many pixels wide and tall one hex is on this screen.
10. **What you tapped:** a bar that stays at the bottom of the screen. Tapping a hex outlines it and its cluster and says, for one: "Column 4, row 12: slate. A cluster of 11 hexes in 4 of the 10 columns." For a nugget: how far the nearest other nugget is.
11. **The key:** the seven rocks in their order from the top down, and the nugget, each with its texture and name.
12. **This board in numbers:** hexes; nuggets, their share of the hexes and what they pay in all at `nugget_reward` each; the nearest nugget on average beside the aim of 2 to 4; nuggets touching; clusters, and the share of rock in clusters of the right width; each rock's share in each quarter of the depth.
13. **Many boards like this:** a button that makes `report_boards` boards with the page's settings and shows the report of §6.2, the same text as the reference file.
14. Folded away: the commit the page was built from, and the game's numbers as on phase 0's page, with the three groups of §5.5 under them.

**The textures** (Q29: "easy to tell apart, by color and pattern"). Each rock has a colour and a pattern of its own, and the seven differ in how light they are as well as in hue, so they hold up for someone who does not see colour well:

| Rock | Colour | Pattern |
|---|---|---|
| sand | pale yellow | fine dots |
| clay | terracotta | short level dashes |
| ice | very pale blue | white slanting streaks |
| limestone | light warm grey | courses, like laid blocks |
| slate | dark blue-grey | thin slanting lines, close together |
| granite | pink-grey | dark and light speckles |
| basalt | near black | upright joints in lighter grey |
| nugget | gold on dark earth | a faceted lump with a highlight |

The patterns run on from hex to hex, so a cluster reads as one body of rock, and a thin outline keeps every hex visible. They are SVG patterns in one file of the page. They are first drafts for Andrei to judge, which is what the plan asks of this phase.

**How it is built:**

- `apps/web/src/board/BoardView.tsx`: the board as SVG. One `<polygon>` for each hex, carrying its column, its row and what it is, so a test can find a hex by its position. It takes a board, the hex shape and what is selected, and reports taps. It works nothing out about the game.
- `apps/web/src/board/geometry.ts`: a hex's corners and the picture's size, from `core`'s `centre` and the hex shape.
- `apps/web/src/board/textures.tsx`: the eight patterns.
- `apps/web/src/settings.ts`: the page's choices, read from the address and written back to it. A value the page does not offer falls back to the starting one.
- `apps/web/src/App.tsx`: the page. `apps/web/src/Numbers.tsx`: phase 0's list, folded away.
- The page calls `generateBoard`, `measureBoard` and `summariseBoards` and adds no arithmetic of its own about the board.

---

## 8. The files

```
packages/config/src/     vocabulary (LOWER_COLUMNS), types, game (lower_columns), gdd (its row),
                         engineering (the three groups), setting (withGameValues), and tests
packages/core/src/       hex.ts, hex.test.ts, board.ts, board.test.ts, index.ts
packages/boardgen/src/   scatter.ts, clusters.ts, rocks.ts, generate.ts, measure.ts, report.ts,
                         index.ts, and a test beside each
tools/harness/src/       cli.ts (board, batch), index.ts
apps/web/src/            App.tsx, Numbers.tsx, settings.ts, board/*, style.css, and tests
golden/boards/           digdug-10x24.txt, report-10x24.txt
golden/README.md         the two new files
package.json             the board and board:batch scripts
tsconfig.base.json       erasableSyntaxOnly
docs/                    ARCHITECTURE, STACK, IMPLEMENTATION_PLAN, OPEN_QUESTIONS; GDD.md; README.md
```

`boardgen` depends on `core` and `config`; `web` and `harness` on all three. `pnpm-lock.yaml` changes only by those links.

**The tools.** `pnpm board [<seed>] [--width=] [--height=] [--lower=even|odd]` prints the board as text and its numbers. `pnpm board:batch [<n>]`, with the same three, prints the report. A size that is not decided and not given is taken from the value to try first where the config names one (the width's 10), and otherwise the tool stops and names the question.

**The documents.**

- `GDD.md`: the status paragraph (the board is built, no other rule yet); in §2, the readings of §3 marked `[INFERRED]`, and `[OPEN Q45]`; in §9, the `lower_columns` row and a word in the sentence above the table for a row that is a choice still open and not a number.
- `docs/OPEN_QUESTIONS.md`: Q45; the count of outstanding questions; under Q41, that the page shows both for odd widths.
- `docs/ARCHITECTURE.md`: the grid, the board, the generator's steps, the report, the tools and the page, as built.
- `docs/STACK.md`: `erasableSyntaxOnly`, and that Node runs the tools as they are.
- `docs/IMPLEMENTATION_PLAN.md`: phase 1's "What actually landed".
- `README.md`: the board page and the two commands.

---

## 9. The tests

**`core`, the grid.** For both settings of the lowered columns, on an odd and an even width:

- the hexes a hex touches are exactly those whose centres lie one hex away;
- touching goes both ways; a hex in the middle touches six; a corner touches two or three;
- a column is straight: the hex above and the hex below are in it;
- `distance` equals the steps of the shortest walk, for every pair on a small board;
- `hexesWithin` gives exactly the hexes at that distance or nearer;
- the surface is the top hex of every column, the lowered ones included;
- which columns are lowered under `'even'` and under `'odd'`;
- with an even width the two settings are mirror images, and with an odd width they are not. This is what Q41 rests on.

**`core`, the board.** A board written as text and read back is the same board, for both settings; the text of a small board is exactly as §6.1 draws it; every faulty text is refused with a message that says what is wrong; the seven codes differ.

**`boardgen`.**

- The same seed and config give the same board; another seed gives another.
- With the config as it stands it stops, naming `board_width` and Q13. With a width and no depth it names `board_height`. No default sneaks in.
- It refuses a width of 1 and sizes that are not whole numbers above 0.
- The config it was given is unchanged.
- Each step alone: scattered hexes keep their distances, and none more could be added; every rock hex is in exactly one cluster, each cluster is one connected piece within its limits; no two touching clusters share a rock.
- The knobs do what they say: a wider spacing gives fewer nuggets; with no stray chance no two nuggets ever touch; a narrower layer spread puts more of the first three rocks in the top quarter.
- `measureBoard`, on boards written by hand: the clusters and the columns each stands in; the nearest-nugget distances; nuggets touching; a wall is seen, and a near-wall is not.
- The hard rules, on a board written by hand that breaks each.
- **The aims, across a batch:** for each candidate width, at two depths and both settings of the lowered columns, every check of §6.2 holds and no board needed a second attempt.
- The reference board and the reference report.

**`config`.** The engineering numbers: every share is between 0 and 1; each list of candidates is in order with no value twice, and its starting value is in it; `nugget_spacing` lies inside `nugget_distance_average`; the starting width offered is the one the game config names to try first. `withGameValues` leaves the config it was given alone. The existing tests cover the new GDD row.

**`web`.** The settings survive a round trip through the address, and a value not on offer falls back; a hex's corners and the picture's size for each hex shape; `BoardView` draws one polygon for each hex with its column, row and kind; there is one pattern for each rock and for the nugget, and no two share a colour.

---

## 10. How it is verified before the pull request

1. `pnpm run typecheck` and `pnpm test`, all green.
2. Each new alarm is seen to ring once: a changed knob fails the reference board and the report; a board written by hand with a wall fails the hard rule; a non-erasable construct fails the type check.
3. `pnpm board digdug --height=24` prints the reference board, and `pnpm board:batch` the reference report.
4. `pnpm build`, then the built page opened in a headless browser at a phone's size, 360 by 740: at each width from 8 to 12 the board fits the screen's width with no sideways scroll; the textures can be told apart; a tap on a hex names that hex; the address carries the settings and opens the same board; the batch button shows the report.
5. The same at a desktop's size, and in the dark colour scheme.

Then on the pull request: Typecheck and Test green, the Preview job green, and its address serving the board page for the pull request's last commit.

---

## 11. What could go wrong, and what happens then

| If | Then |
|---|---|
| The real code's numbers miss a check that the trial passed | The knob is tuned until it passes, and the pull request says which and why. If no value of the knobs passes, it goes to Andrei as numbers, with the aim it misses. |
| A phone struggles with several hundred patterned hexes | The patterns are simplified first. The board is behind one component, so a canvas can replace the SVG without touching anything else (`STACK.md`). |
| The textures do not read well at a phone's hex size | They are redrawn. They are first drafts, and the pull request says so. |
| Andrei picks an odd width | The page already shows both settings of Q41, and he picks by looking. |
| Andrei changes an aim, a rock, or rules nuggets out of the top rows | The GDD and the config change first, then the knob or the one line of the step it touches, and the reference files are updated with the reason given. |

---

## 12. Not in phase 1

- Which hexes are exposed, digging, tools, the market: phase 2.
- A number for `board_height`: phase 2, from played-out games.
- A game screen, seats, excavator pictures: phase 3.
- A version stamp on a board, by which the server refuses one made with other rules (GDD §11.8): phase 5, where the server is.
- Final art. The textures here are to tell rocks apart and to be judged.

---

## 13. What Andrei is asked

Nothing before the work starts. With the pull request up, on his phone:

1. **Which width?** Try 8 to 12. Are hexes comfortable to tap at 10? If the width he wants is odd, which first column looks right (Q41).
2. **Do the boards look right?** Clusters, layers and nuggets, over a handful of seeds, with the two switches under "More to try" if something looks off.
3. **Can the seven rocks be told apart at a glance?**
4. **May a nugget lie in the top row?** (Q45)
5. The readings of §3, which he can strike.

`board_width` is set in the GDD and the config once he names it, and that closes the phase.
