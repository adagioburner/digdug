# Architecture

How the code is laid out, and what holds it together. The tools it is built with are in [`STACK.md`](./STACK.md), the order it is built in is in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md), and the game is in [`GDD.md`](../GDD.md).

## The layout

```
packages/
  config/     Every number of GDD §9, under Andrei's names. Depends on nothing.
  core/       The hex grid, the board, the state of a game, and the rules engine.
  boardgen/   generateBoard(seed, config).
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

After phase 0, `config` is complete, `core` holds the random number generator, `web` a first page, `server` its settings, and `harness` two tests of the repository. The others are empty, and each says in its `src/index.ts` which phase fills it.

## The five rules

Each comes from the project's rules.

1. **The rules of the game live in `core` and nowhere else.** The pages, the server, the computer player and the tools all import it. A page and the server disagreeing about a move is then a bug, never a difference of opinion.
2. **Randomness and time are passed in.** Nothing in `packages/` calls the clock or the system's random numbers; a test scans the source to keep it so. A board comes from `(seed, config)`, and a game replays exactly from its seed, its actions and the market draws recorded with them.
3. **Every design number is in `config`.** A number Andrei has not given has no default: reading it fails and names its question. Numbers that are only engineering (the generator's inner knobs, for one) are kept in a separate part, so what Andrei specified and what the code added cannot be confused.
4. **Hosting sits behind adapters.** `session` imports no network, storage or timer. It reaches them through a few named ports, its tests run on in-memory ones, and Durable Objects are one set of adapters in `apps/server`.
5. **The engine does not know who is the game master or who is a computer.** Authority belongs to `session`; the engine only plays actions.

## `config`

`DEFAULT_CONFIG` has three parts:

| Part | Holds |
|---|---|
| `game` | The first table of GDD §9: the game itself |
| `play` | The second table of GDD §9: who plays and how |
| `engineering` | Numbers the code needs for itself. Empty so far; the board generator's are the first. |

Six names are Andrei's, letter for letter: `board_width`, `board_height`, `n_rock_types`, `n_tools_max`, `starting_money`, `market_size`. The other rows of §9 are numbers he gave without naming them, and the code's names for those follow the same style.

**A number that is not decided** is held as `{ not_decided: true, question: 'Q13' }`. `read(DEFAULT_CONFIG.game, 'board_width')` returns a number once there is one, and until then throws an error naming the question. The type of `board_width` does not let code use it as a number without `read`. To try a candidate, pass a copy of the part with that one value replaced. Three are waiting today: `board_width`, `board_height` and `excavator_pictures`.

**The config and the GDD cannot drift apart.** `GDD_ROWS` (`packages/config/src/gdd.ts`) holds the rows of §9 word for word, each with the values that carry it. A test in `tools/harness` reads `GDD.md` and fails when a row differs. So changing a number takes one pull request with three edits: the GDD, the value, and the row.

## `core`: random numbers

`createRng(seed)` gives a stream of random numbers that is the same on every machine for the same seed. A seed is a string. The generator is AdventureGame's (sfc32), and gives the same numbers as that one. `fork(label)` gives a separate stream that leaves the first untouched, so that a new use of randomness in one place cannot shift another.

`golden/rng/` holds its stream for the seed `digdug`.

**The scan for rule 2** is in `tools/harness/src/purity.ts`. It reads every file under `packages/`, tests included, and reports any use of `Math.random`, `Date`, `performance`, `crypto`, `setTimeout`, `setInterval` or `globalThis` in the code, with its file and line. Comments and quoted text may name them.

## From a commit to a page

`.github/workflows/ci.yml` runs the two checks, Typecheck and Test, on every pull request and on main. `.github/workflows/deploy.yml` puts the site up: it builds the pages with the commit's id in them, and `.github/deploy.sh` hands them to Cloudflare and then opens the address to see that commit there. [`STACK.md`](./STACK.md#hosting) has the addresses.
