# Architecture

How the code is laid out, and what holds it together. The tools it is built with are in [`STACK.md`](./STACK.md), the order it is built in is in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md), and the game is in [`GDD.md`](../GDD.md).

## The layout

```
packages/
  config/     Every number of GDD §9, under Andrei's names. Depends on nothing.
  core/       The hex grid, the board, the state of a game, and the rules engine.
  boardgen/   generateBoard(seed, players, config).
  ai/         The computer player.
  protocol/   The messages between a page and the server, as plain data.
  session/    Online: who may do what, and in what order. Setting up a game.
apps/
  web/        The pages, for one device and for online play.
  server/     The Cloudflare Worker and its Durable Objects.
tools/
  harness/    Command-line tools: draw a board, play a game, run batches.
golden/       Committed reference outputs.
```

After phase 1, `config` is complete, `core` has the random number generator, the hex grid and the board, `boardgen` makes and measures boards, `web` has the board page, `server` its settings, and `harness` the commands that print boards and two tests of the repository. The others are empty, and each says in its `src/index.ts` which phase fills it.

## The five rules

Each comes from the project's rules.

1. **The rules of the game live in `core` and nowhere else.** The pages, the server, the computer player and the tools all import it. A page and the server disagreeing about a move is then a bug, never a difference of opinion.
2. **Randomness and time are passed in.** Nothing in `packages/` calls the clock or the system's random numbers; a test scans the source to keep it so. A board comes from `(seed, players, config)`, and a game replays exactly from its seed, its actions and the market draws recorded with them.
3. **Every design number is in `config`.** A number Andrei has not given has no default: reading it fails and names its question. Numbers that are only engineering (the generator's inner knobs, for one) are kept in a separate part, so what Andrei specified and what the code added cannot be confused.
4. **Hosting sits behind adapters.** `session` imports no network, storage or timer. It reaches them through a few named ports, its tests run on in-memory ones, and Durable Objects are one set of adapters in `apps/server`.
5. **The engine does not know who is the game master or who is a computer.** Authority belongs to `session`; the engine only plays actions.

## `config`

`DEFAULT_CONFIG` has three parts:

| Part | Holds |
|---|---|
| `game` | The first table of GDD §9: the game itself |
| `play` | The second table of GDD §9: who plays and how |
| `engineering` | Numbers the code needs for itself, in three groups: `boardgen`, the generator's knobs; `board_checks`, how the report reads Andrei's words; `board_page`, what the board page offers to try |

Six names are Andrei's, letter for letter: `board_width`, `board_height`, `n_rock_types`, `n_tools_max`, `starting_money`, `market_size`. The other rows of §9 are numbers he gave without naming them, and the code's names for those follow the same style.

**A number that is not decided** is held as `{ not_decided: true, question: 'Q47' }`. `read(DEFAULT_CONFIG.game, 'board_height')` returns the value once there is one, and until then throws an error naming the question. The type of `board_height` does not let code use it without `read`. To try a candidate, take a copy with it in place, with `withGameValues`. Two are waiting today: `board_height`, which is one depth for each number of players, and `excavator_pictures`. The board page, the commands and the tests all use `withHeightsToTry`, which puts the depths to look at (`heights_to_try` in `board_page`) in the place of `board_height`.

**The config and the GDD cannot drift apart.** `GDD_ROWS` (`packages/config/src/gdd.ts`) holds the rows of §9 word for word, each with the values that carry it. A test in `tools/harness` reads `GDD.md` and fails when a row differs. So changing a number takes one pull request with three edits: the GDD, the value, and the row.

## `core`: random numbers

`createRng(seed)` gives a stream of random numbers that is the same on every machine for the same seed. A seed is a string. The generator is AdventureGame's (sfc32), and gives the same numbers as that one. `fork(label)` gives a separate stream that leaves the first untouched, so that a new use of randomness in one place cannot shift another.

`golden/rng/` holds its stream for the seed `digdug`.

**The scan for rule 2** is in `tools/harness/src/purity.ts`. It reads every file under `packages/`, tests included, and reports any use of `Math.random`, `Date`, `performance`, `crypto`, `setTimeout`, `setInterval` or `globalThis` in the code, with its file and line. Comments and quoted text may name them.

## `core`: the hex grid and the board

**The grid** (`hex.ts`) has flat sides up (Q17): straight columns, every other one half a hex lower. A hex is held as one number, its id, `row * width + column`, with columns counted from the left and rows from the top of each column, both from 0. What people read counts from 1. A `Grid` is a width, a height and which columns are lowered (Q41), and it gives the hexes a hex touches, the steps between two hexes, every hex within some steps, the surface, and where a hex's middle is drawn. The tests check touching against the drawing and distance against walking, for even and odd widths with either columns lowered.

**The board** (`board.ts`) is a grid and what each hex holds: one of the seven rocks, or a nugget. It carries its own shape, so whoever is sent a board needs nothing else to read it. Nothing in it changes during play; what has been cleared will belong to the state of a game.

**As text,** each row of hexes takes two lines, the high columns on the first and the lowered ones on the second. A rock is the first two letters of its name and a nugget is `Au`:

```
sa    cl    Au
   sa    cl    ic
```

A hex touches the hexes two lines above and below it, and the four beside it on the lines just above and just below. `boardFromText` reads the same text back, which is how tests write small boards by hand.

## `boardgen`: how a board is made

`generateBoard(seed, players, config)` makes the board for a seed and a number of players, which sets its depth (Q47). So the same seed gives different boards for 2 players and for 3. There are three steps, each drawing from a stream of its own, so that a change to one step cannot move the others.

1. **Nuggets** (`scatter.ts`). Every hex below the first `nugget_free_rows` (Q45) is tried once, in shuffled order, and becomes a nugget if every nugget already placed is `nugget_spacing` steps away. A spacing between two whole numbers is met by each nugget drawing one or the other. It is never less than `nugget_distance_min`, 3 steps, the nearest two nuggets can be without some hex touching both (Q27).
2. **Clusters** (`clusters.ts`). Starting hexes are scattered through the rock in the same way, `cluster_spacing` apart, and clusters then grow from all of them at once, one hex drawn at random at a time. Each draws the most columns it may stand in, from a quarter to half of the board's, and may be no taller than that either, so that clusters are round and not veins. It stops at `cluster_size_max` hexes (Q46). Rock that no cluster could take starts small clusters of its own.
3. **Rocks** (`rocks.ts`). Each rock has a home depth, spread evenly down the board in their order, and each cluster draws its rock by a bell curve, `layer_spread` wide, around the depth it lies at. No cluster takes the rock of one it touches, so clusters never merge into larger ones. They choose from the top down: chosen in any order, a late cluster near the top could find every rock of the top taken around it, and end up as slate.

The board is then checked against the hard rules, and made again from the seed's next stream if it breaks one: there is a nugget, none is in the first rows, no two are too close together, no cluster is too large, and none reaches from side to side. The steps above keep all of them but for one case: a cluster surrounded by every rock there is has to take the rock of one it touches. With seven rocks that has not yet made a board break a rule.

**The report** (`report.ts`) measures a batch of boards against Andrei's aims for them. How each aim is read is in GDD §2, marked `[INFERRED]`. The thresholds are the code's own, in `board_checks`, and are not Andrei's numbers: "the top" and "the bottom" are a quarter of the rows each; "mostly" is more than half; "typically" is at least half. The tests hold every check at each number of players, 200 boards each.

**How the knobs were found.** `nugget_spacing` is the middle of Andrei's 2 to 4. `cluster_spacing` was tried from 2.5 to 4 over 200 boards each: all of them keep the aims, and the smaller it is, the fewer clusters end up at exactly the largest size and the fewer hexes are left on their own. At 2.5 a cluster has 5.6 hexes on average, one in twelve has the full 11, and 80% of the rock is still in clusters a quarter to half as wide as the board. `layer_spread` is from the phase's plan ([`plans/PHASE_1.md`](./plans/PHASE_1.md) §5.5). `heights_to_try` is 12 hexes a player, which gives each 12 to 13 nuggets (Q47).

`golden/boards/` holds one board, and the report on 200.

**From the command line,** Node runs the tools as they are:

```sh
pnpm board kodami --players=4            # one board, as text
pnpm board:batch --players=4             # the report on 200 boards
```

Without `--players` it is 2. `--height=` tries another depth than the one in `heights_to_try`.

## `web`: the board page

It draws any seed's board as SVG, with one element for each hex that says its column, its row and what it holds, for 2 to 6 players. The board is behind one component, `BoardView`, that draws and reports taps and knows nothing of the rules; the textures are in `textures.tsx`. Everything the page counts comes from `boardgen`. Its settings are in the address, so a board can be sent as a link.

## From a commit to a page

`.github/workflows/ci.yml` runs the two checks, Typecheck and Test, on every pull request and on main. `.github/workflows/deploy.yml` puts the site up: it builds the pages with the commit's id in them, and `.github/deploy.sh` hands them to Cloudflare and then opens the address to see that commit there. [`STACK.md`](./STACK.md#hosting) has the addresses.
