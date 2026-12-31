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

After phase 5, `config` and `core` are complete for the game as it is decided, `boardgen` makes and measures boards, `ai` has the computer player, `web` has the game on one device, with people and computers, the online pages up to the start of a game, and the board page, `protocol`, `session` and `server` have accounts, the game list and setting up a game online, and `harness` the commands that print boards and games and play batches of them, the stand-in players, and the tests of the repository.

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
| `engineering` | Numbers the code needs for itself, in nine groups: `boardgen`, the generator's knobs; `board_checks`, how the report reads Andrei's words; `board_page`, what the board page offers to try; `game_page`, the longest name and seed, and how long a notice stays; `computer_page`, how long a computer thinks between two drawings of the page; `online`, the sizes of what is stored, how passwords are hashed, and how a page sends and reconnects; `standin`, how far a stand-in player looks; `game_report` and `computer_report`, how many games a batch plays and on which depths |

Six names are Andrei's, letter for letter: `board_width`, `board_height`, `n_rock_types`, `n_tools_max`, `starting_money`, `market_size`. The other rows of §9 are numbers he gave without naming them, and the code's names for those follow the same style.

**A number that is not decided** is held as `{ not_decided: true, question: 'Q99' }`, and typed `Setting<number>`, which does not let code use it without `read`. `read(part, 'the_number')` returns the value once there is one, and until then throws an error naming the question. None is waiting today. To try another value for a number of the game, decided or not, take a copy with it in place, with `withGameValues`.

**The config and the GDD cannot drift apart.** `GDD_ROWS` (`packages/config/src/gdd.ts`) holds the rows of §9 word for word, each with the values that carry it. A test in `tools/harness` reads `GDD.md` and fails when a row differs. So changing a number takes one pull request with three edits: the GDD, the value, and the row.

**Nor can the rules.** `GDD_RULES` (`packages/config/src/gdd-rules.ts`) holds every tagged statement of GDD §3 to §7 word for word, each under a short name. The tests of the rules are grouped by those names, in `packages/core/src/rules.*.test.ts`, and in `apps/web/src/setup/rules.setup.test.tsx` for the one statement that is about a screen: starting tools are chosen on the setup screen, with the board in view. One test in `tools/harness` fails when a statement and its copy differ, and another when a statement has no test. So a rule cannot change in the GDD without its tests being looked at in the same pull request.

## `core`: random numbers

`createRng(seed)` gives a stream of random numbers that is the same on every machine for the same seed. A seed is a string. The generator is AdventureGame's (sfc32), and gives the same numbers as that one. `fork(label)` gives a separate stream that leaves the first untouched, so that a new use of randomness in one place cannot shift another.

`golden/rng/` holds its stream for the seed `digdug`.

**The scan for rule 2** is in `tools/harness/src/purity.ts`. It reads every file under `packages/`, tests included, and reports any use of `Math.random`, `Date`, `performance`, `crypto`, `setTimeout`, `setInterval` or `globalThis` in the code, with its file and line. Comments and quoted text may name them.

## `core`: the hex grid and the board

**The grid** (`hex.ts`) has flat sides up (Q17): straight columns, every other one half a hex lower. A hex is held as one number, its id, `row * width + column`, with columns counted from the left and rows from the top of each column, both from 0. What people read counts from 1. A `Grid` is a width, a height and which columns are lowered (Q41), and it gives the hexes a hex touches, the steps between two hexes, every hex within some steps, the surface, and where a hex's middle is drawn. The tests check touching against the drawing and distance against walking, for even and odd widths with either columns lowered.

**The board** (`board.ts`) is a grid and what each hex holds: one of the seven rocks, or a nugget. It carries its own shape, so whoever is sent a board needs nothing else to read it. Nothing in it changes during play; what has been cleared belongs to the state of a game.

**As text,** each row of hexes takes two lines, the high columns on the first and the lowered ones on the second. A rock is the first two letters of its name and a nugget is `Au`:

```
sa    cl    Au
   sa    cl    ic
```

A hex touches the hexes two lines above and below it, and the four beside it on the lines just above and just below. `boardFromText` reads the same text back, which is how tests write small boards by hand.

## `core`: the rules

**The state of a game** (`state.ts`) is plain data that can be written as JSON and read back: the numbers it is played by, the board as it was before anyone dug, which hexes are empty now, each player's money and tools, the market, whose turn it is and what they have done in it, how many passes there were in a row, how many nuggets are left, and the result once there is one. The numbers are copied from the config when the game is created, so a stored game replays the same after a number changes. Players are seats, counted from 0 in turn order; the engine knows no names (rule 5).

**There are three actions** (`actions.ts`): dig a hex; buy the tool at a spot of the market, naming the tool to get rid of when the excavator is full; and end the turn. A turn that is ended with nothing done is a pass.

**`applyAction(state, action, draws)`** (`apply.ts`) is the only thing that changes a game. It returns the new state and a list of what happened, in order: a hex dug, a fee paid, a nugget collected, a price dropped, a tool replaced, the game ended. The state it was given is left as it was. What the rules refuse it throws back, with one of a fixed list of reasons.

**What is allowed** is in one place, `whyIllegal(state, action)` (`legal.ts`), which gives the reason or nothing. `legalActions(state)` lists everything the player on turn may do, and is exactly the actions `whyIllegal` has nothing against. A test tries every action there is, allowed or not, against `applyAction`.

**No player chooses the tool for a dig.** `toolForDig(state, hex)` gives the tool the rules take, whose it is and what it costs: the player's own if one can still dig that rock this turn, otherwise that of the next player in turn order who has one (GDD §4). `toolsAtHand(state)` gives everyone's tools that can still dig this turn, in that same order and with what each costs, for the band beside the board (Q61).

**One place a turn** is kept dig by dig: after a turn's first dig, each one must touch a hex emptied earlier in the same turn. This and the other points where the GDD's words had to be read one way are in the GDD, marked `[INFERRED]`.

**The market's draws are passed in** (`market.ts`). `drawsNeeded(state, action)` says how many tools an action brings onto the market, `marketDraws` draws them from a stream, and `applyAction` takes them as a list. No two tools on the market are for the same rock (Q62), so each is drawn from the rocks that no tool staying there is for, and `applyAction` refuses a list that breaks this. A game kept in a browser from before that rule does not have it among its numbers, and is drawn as it always was. A game is then its start and its actions, each with its draws, and `replay` (`replay.ts`) plays it again with no random numbers at all. `marketStream(seed)` is the stream a seeded game draws from. Online, the server will draw from a source of its own (GDD §11.4) and record the draws in the same way.

**A turn can be started over** until it ends (GDD §4, Q51). Tools come onto the market only as a turn ends, those in place of bought ones included, so a turn being played has no draws in it and has shown nothing of what comes next. Starting it over is then only dropping its steps: `endedTurns(steps)` gives those that stay, and `canStartOver(state)` says whether there is anything to take back. It is not an action, since a game's record has no trace of it. Until the turn ends, the spot of a bought tool is null in the state.

**A position as text** (`position.ts`) is the board with `..` where a hex is empty.

The tests also play 200 whole games at random, on boards of every shape. They check that no coin is made or lost, that every empty hex is joined to the surface, that a turn's hexes hang together, that no nugget is left beside a dug hex, that every game replays to the same end, and that every game ends.

## `boardgen`: how a board is made

`generateBoard(seed, players, config)` makes the board for a seed and a number of players, which sets its depth (Q47). So the same seed gives different boards for 2 players and for 3. There are three steps, each drawing from a stream of its own, so that a change to one step cannot move the others.

1. **Nuggets** (`scatter.ts`). Every hex below the first `nugget_free_rows` (Q45) is tried once, in shuffled order, and becomes a nugget if every nugget already placed is `nugget_spacing` steps away. A spacing between two whole numbers is met by each nugget drawing one or the other. It is never less than `nugget_distance_min`, 3 steps, the nearest two nuggets can be without some hex touching both (Q27).
2. **Clusters** (`clusters.ts`). Starting hexes are scattered through the rock in the same way, `cluster_spacing` apart, and clusters then grow from all of them at once, one hex drawn at random at a time. Each draws the most columns it may stand in, 3 to 5 (`cluster_columns`), and may be no taller than that either, so that clusters are round and not veins. It stops at `cluster_size_max` hexes (Q46). Rock that no cluster could take starts small clusters of its own.
3. **Rocks** (`rocks.ts`). Each rock has a home depth, spread evenly down the board in their order, and each cluster draws its rock by a bell curve, `layer_spread` wide, around the depth it lies at. No cluster takes the rock of one it touches, so clusters never merge into larger ones. They choose from the top down: chosen in any order, a late cluster near the top could find every rock of the top taken around it, and end up as slate.

The board is then checked against the hard rules, and made again from the seed's next stream if it breaks one: there is a nugget, none is in the first rows, no two are too close together, no cluster is too large, and none reaches from side to side. The steps above keep all of them but for one case: a cluster surrounded by every rock there is has to take the rock of one it touches. With seven rocks that has not yet made a board break a rule.

**The report** (`report.ts`) measures a batch of boards against Andrei's aims for them. How each aim is read is in GDD §2, marked `[INFERRED]`. The thresholds are the code's own, in `board_checks`, and are not Andrei's numbers: "the top" and "the bottom" are a quarter of the rows each; "mostly" is more than half; "typically" is at least half. The tests hold every check at each number of players, 200 boards each.

**How the knobs were found.** `nugget_spacing` is the middle of Andrei's 2 to 4. `cluster_spacing` was tried from 2.5 to 4 over 200 boards each: all of them keep the aims, and the smaller it is, the fewer clusters end up at exactly the largest size and the fewer hexes are left on their own. At 2.5 a cluster has 5.8 hexes on average, one in eleven has the full 11, and 84% of the rock is still in clusters 3 to 5 columns wide. `layer_spread` is from the phase's plan ([`plans/PHASE_1.md`](./plans/PHASE_1.md) §5.5). The board's width and depth are not knobs but Andrei's (Q60): 20 across, and 5 deep and 5 more for each player. That makes 14 nuggets each for 2 players and 12 each for 6.

`golden/boards/` holds one board, and the report on 200.

**From the command line,** Node runs the tools as they are:

```sh
pnpm board kodami --players=4            # one board, as text
pnpm board:batch --players=4             # the report on 200 boards
```

Without `--players` it is 2. `--height=` tries another depth than the game's.

## `ai`: the computer player

It is a Monte Carlo tree search (GDD §11.7): it plays many games in its head, looks longest at what does best in them, and plays what it looked at most. How it does so is Andrei's answer to [Q33](./OPEN_QUESTIONS.md#q33), and [`plans/PHASE_4.md`](./plans/PHASE_4.md) §3 has what was measured for it. Every imagined game is played by `applyAction`, so the computer cannot plan what the rules refuse.

| File | What it is |
|---|---|
| `search.ts` | The search, which knows nothing of this game. It looks next at what UCT picks, for as long as the clock it is given says, a slice at a time. |
| `ways.ts` | The cheapest way to each nugget in reach this turn: which hexes, whose tools, what to buy and what to get rid of. |
| `weigh.ts` | Part a of Q33: what there is to choose from. The cheapest nuggets, a step towards one when none pays, or the end of the turn. |
| `imagine.ts` | Part b: what everyone does in an imagined game. |
| `score.ts` | Part c: what the end of an imagined game is worth. |
| `versions.ts` | The three parts and their numbers under one name, so that one can be changed without the others and two versions can play each other. |
| `turn.ts`, `tools.ts` | What a page or the harness calls: the computer thinking about its turn, and about its starting tools (part d). |

**The tree holds only the computer's own decisions.** What the others do between them, and what comes onto the market, is drawn anew each time a decision is passed through, so a branch is worth what it brings on average.

**It thinks once a turn.** Nothing in a turn is left to chance, since new tools come only as it ends, so the search gives the whole turn: from the top of the tree down, what it looked at most.

**Its dice are its own.** They come from the seed of the game's market, in streams named for the turn or the seat, and say nothing about what the market will bring. So a turn thought out over the same number of imagined games is the same turn. A thinking time in seconds gives a different number of them on every machine, and each run.

## `harness`: stand-in players

To write out a whole game, and to count how long games last, somebody has to play them. The stand-ins (`standin.ts`) do, by a fixed rule. They are measuring tools: neither people nor the computer player, and nothing in them is part of the answer to Q33.

Every stand-in starts with tools for the two rocks there are most of in the top quarter of the board. On its turn it does the first of these that it can, and asks again after each action:

1. **Collect a nugget.** It looks for the cheapest run to a nugget: up to `run_digs_max` digs, each touching the one before. A dig is free with a tool of its own, costs the fee with someone else's, and costs the price with a tool from the market. It takes the run if that is less than a nugget pays. If it has collected nothing yet this turn, it takes the run at any price it can pay, because a tool it buys stays its own.
2. **Head for a nugget,** if it has collected nothing this turn. It takes the way that needs the least buying and digs along it with its own tools, buying the cheapest tool it lacks.
3. **Buy a tool** for a rock it has none for, the cheapest, if it has done nothing at all.
4. **End its turn.**

When its excavator is full and it buys, it gets rid of the tool with the least of its rock left on the board, but never one that the run needs. Every tie goes to the lowest hex, seat, place or spot, so a game is an exact function of its seed.

`playStandInGame` (`play-game.ts`) plays a seed's game through `applyAction`, so a stand-in cannot do what the rules refuse. `game-text.ts` writes a game out and `games-report.ts` measures a batch.

**Blocked turns** (`blocked.ts`). Andrei's trial games came to a point where no tool there was would help (Q62), so the report counts how often that happens. A turn is blocked when it begins with no nugget in reach of the tools in everyone's excavators and on the market, however many turns the digging would take. Only another tool coming onto the market can then open the way. It counts which tools there are, not who can pay for them: a player who finds the tool that would help too dear is not blocked by this count, and shows instead in how many games end by everyone passing.

```sh
pnpm game kodami --players=4             # one game, turn by turn
pnpm game:batch                          # 100 games at each number of players
pnpm game:batch 100 --depths=30,60       # turns on boards of these depths, each at every number of players
```

`golden/games/` holds the game for the seed `digdug`, and the batch.

## `harness`: games between computers

`computer.ts` is a computer as a player of the harness, which chooses its own tools and thinks for some seconds a turn or for a number of imagined games. The seconds are what a person meets, and depend on the machine. The number gives the same games everywhere, so the tests use it. `computers-report.ts` plays a batch on every core there is and measures it as the stand-ins' games are measured.

```sh
pnpm computer kodami --players=2                                     # one game, with what the computer weighed on each turn
pnpm computer:batch 200 --players=4 --seconds=0.3                    # 200 games between computers
pnpm computer:batch 40 --who=roundsAhead=6 --against=computer        # one version against another, every board from every seating
pnpm computer:batch 40 --against=standins                            # or against the stand-ins
```

Nothing of these is in `golden/`: a change to the search changes every game, and none of them is wrong.

## Online: the messages, the rules of setting up, and the server

**`protocol`** is what a page and the server say to each other, as plain data: `messages.ts` lists every message, and `setup.ts` and `lobby.ts` what is in them. `stampOf(config)` is a short mark of everything that decides how a board comes out and what a game is played by. A page's stamp and the server's have to be the same for the page's board to be taken (GDD §11.8). So `boardgen.version` in the config is raised whenever the generator would give another board for a seed.

**`session`** has who may do what, and no network, storage or clock (rule 4). `applyMessage(state, by, message, around)` in `setup.ts` takes a game being set up and gives the next one, or throws a `Refusal` with a sentence for whoever asked. Each rule of GDD §11.1 and §11.2 is a branch there. Of two messages that cross, the first counts and the other is refused with what happened: a seat is named for who holds it and not for its place, and tools come with the board they are for. `GameSession` runs one game on top of it: it loads, applies, stores, and tells everyone, through the ports in `ports.ts`.

**`apps/server`** is the one Worker (`worker.ts`), which checks who is asking and passes sockets on, and two Durable Objects: `Lobby`, one for the site, with the accounts and the game list, and `GameRoom`, one for each game, which gives a `GameSession` its storage, its sockets and an alarm for when its time runs out. Sockets outlast the object's sleep, so a game nobody touches costs nothing. The accounts are behind `AuthProvider` (`auth/`), so that something stronger can replace passwords (GDD §11.3). A password is stored only as a salted PBKDF2 hash, and a login only as a hash of its token. The login is a cookie that no script can read, and requests from another site's page are refused.

**A start takes three steps,** since an object may sleep between two messages. Start fills the free seats with computers, draws the seats if they are shuffled, and moves the game to `starting`. The game master's page then sends the board, and after it each computer's tools, in turn order. With the last of them the server draws the first market from its own source and makes the game with `createGame`. If the game master's page is closed on the way, it goes on from there once it is open again.

**The pages** are in `apps/web/src/online/`, at `?page=online` (Q64):

| File | What it is |
|---|---|
| `OnlinePage.tsx` | Who is logged in, and which page shows: `LoginScreen`, `GameListScreen`, `OnlineGamePage`, or New game on this device with the "Play online" switch. |
| `socket.ts` | A socket that comes back by itself. Everything is sent again each time it opens. |
| `gameState.ts` | What a page knows of a game: the server's last word, with what this page has sent and not seen come back on top of it. |
| `view.ts` | The game as the setup screen shows it to the person looking, and the way of a setup to the server and back to this device. |
| `starting.ts` | What the game master's page does for a game that starts: the board, and the computers' tools. |
| `words.ts` | What the pages say of games and of what others did. |

**There is one setup screen** (`setup/SetupScreen.tsx`) for a game on one device and a game online. It draws a `SetupView` (`setup/view.ts`), which `local.ts` gives of a setup in the page and `online/view.ts` of one on the server, and passes on what is changed.

## `web`: the game on one device

**The pages** (`App.tsx`). The address opens the game on this device: the one this browser has kept, or New game when there is none. `?page=board` opens the board page, and `?page=online` the online pages above.

**`game/` is the game behind the screens,** with no component in it:

| File | What it is |
|---|---|
| `source.ts` | `PlaySource`, what the play screen plays: the game so far, a way to play an action, a way to start the turn over, and a way to hear of changes. From phase 6 a game on the server is another one, and the screen stays the same. |
| `hotseat.ts` | The source on one device: the engine in the page, every person's seat played here, and the market drawn from the game's own seed (Q59). |
| `computer.ts` | The computers of a game on one device. Whenever one is on turn it thinks, and then plays its turn out through the source as a person would, a step at a time (Q63). |
| `clock.ts` | The page's time, passed to whatever thinks or waits, so that a test moves it by hand. |
| `view.ts` | What the screen shows of a game, all of it asked of `core`. A test holds that what it offers is exactly `legalActions`, over whole random games. No component decides what may be done. |
| `kept.ts` | The game as the browser keeps it: its start, with its own rules and board, and every action since. It is played again on opening the page. |
| `journal.ts`, `words.ts` | The turn log, and everything else a page of the game says. |

**`setup/`** is New game: `local.ts` has the seats and what may be done with them, `start.ts` makes a start of them, and `DeviceSetup.tsx` shows them on the setup screen. Between Start and the first turn the computers choose their tools one after another (`choosing.ts`, `ChoosingScreen.tsx`), and only then is there a game to keep. **`play/`** is the play screen and its parts. Nothing on it stays in place while the page scrolls (Q56). A tap digs or buys at once, since the turn can be started over (Q51), and `BoardView` outlines the hexes it is given by what each costs (Q55). `ToolsLeft`, right above the board and right below it, has everyone's tools that are left for the turn (Q61). It is as tall at the end of a turn as at its start, so that the board stays where it is while someone digs. A test holds that the outlines and the band say the same.

**The board scrolls and zooms** (Q60, `Zoomable.tsx`). The whole play screen is one element that scrolls both ways, so one finger can take the board in any direction with the browser's own scrolling, and everything but the board is held in place sideways by CSS alone. Two fingers are the page's own work, since a browser's zoom would take the buttons with it: while they move, the board is only stretched, and when they let go it is drawn at its new size and scrolled so that what was between the fingers still is. The arithmetic is in `zoom.ts`, apart from the page. How far it zooms is in the config, under `game_page`.

Which fingers count is in `hand.ts`. A browser's list of touches may hold a finger that is long gone or only rests on the edge of the phone, and such a finger, taken for the second of two, makes every drag a zoom and swallows every tap. That is most likely what Andrei met on 2026-12-28, on a phone, until the page was loaded again. So only fingers that came down or moved in the last half second can begin a zoom, and a touch is kept from being a tap only after a zoom really happened. The browser's own zoom is off on the play screen, except on a page that came to it zoomed, which would otherwise have no way back.

**The computers think on the page itself,** in slices of a few milliseconds, and the page is drawn between two slices, so it scrolls and zooms as ever while one thinks. The bar over the board is filled by CSS alone. The play screen asks the source which seats are played at this page (`localSeats`). While another seat is on turn it outlines nothing, takes no taps but on the Menu, and says that a computer is thinking until the turn has something done in it. If the page is closed in the middle of a computer's turn, that turn is started over and thought out again.

**Randomness is passed in here too** (`random.ts`): whatever draws takes a `Draw`, and only the pages hand it the browser's secure source. The scan of `packages/` does not cover the pages.

**The scripted games** (`e2e/`) are played by taps on the built pages, in a browser with no window. What to tap is chosen by what the page says and nothing else (`hands.ts`). In `game.spec.ts` two people play, and at the end the page is compared with the engine playing the kept game again. In `computers.spec.ts` a person plays a computer, and computers play each other with nobody touching the page. In `online.spec.ts` two people, each with a browser of their own, set up a game online and start it. [`STACK.md`](./STACK.md#the-tests) says how it runs.

## `web`: the board page

It draws any seed's board as SVG, with one element for each hex that says its column, its row and what it holds, for 2 to 6 players. The board is behind one component, `BoardView`, that draws and reports taps and knows nothing of the rules; the textures are in `textures.tsx`. Everything the page counts comes from `boardgen`. Its settings are in the address, so a board can be sent as a link.

## From a commit to a page

`.github/workflows/ci.yml` runs the two checks, Typecheck and Test, on every pull request and on main. `.github/workflows/deploy.yml` puts the site up: it builds the pages with the commit's id in them, and `.github/deploy.sh` hands them to Cloudflare and then opens the address to see that commit there. [`STACK.md`](./STACK.md#hosting) has the addresses.
