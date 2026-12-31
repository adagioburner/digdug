# Dig It Up

An online multiplayer game about digging for gold. Dig It Up is the name as it stands; Digdug was the working title and is still the repository's name.

The rules are decided, and the game is being built in phases. It can be played by 2 to 6 players on one phone or computer, people passing it round and computers in any seat. Online, at `?page=online`, players can register, set up a game together and start it. Taking turns online comes next. [A whole game between stand-in players](./golden/games/digdug-2-players.txt) is written out turn by turn, and the site's board page (`?page=board`) shows any seed's board and every number of the game.

## Looking at the work, with nothing to install

- **A pull request** has a comment with the address of its own preview site, which follows every push to it. Under it are two checks, Typecheck and Test.
- **The live site** is <https://digdug.aburago.workers.dev>, updated by every merge to main.
- **Reference files** in [`golden/`](./golden/README.md) are what the code makes from a fixed seed, as plain text to read here.

## Documents

| Document | What it holds |
|---|---|
| [`GDD.md`](./GDD.md) | The game design document: the single source of truth. If it doesn't say something, it isn't decided. |
| [`docs/OPEN_QUESTIONS.md`](./docs/OPEN_QUESTIONS.md) | Every open point as a question to Andrei, and every answer he has given. |
| [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) | The build plan, in phases, and what has landed. |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | How the code is laid out, and the rules that hold it together. |
| [`docs/STACK.md`](./docs/STACK.md) | What it is built with and where it runs. |
| [`docs/plans/`](./docs/plans) | The detailed plan each phase was built from. |

## Working on it

It needs Node 22.19 or later, and pnpm.

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run test:e2e              # whole games played by taps in a browser (docs/STACK.md)
pnpm dev                       # the pages alone, without the online part, at http://localhost:5173
pnpm run site                  # the whole site with its server, at http://localhost:8787
pnpm build                     # the site, as files in apps/web/dist
pnpm board digdug --players=2  # a board as text, for any seed
pnpm board:batch --players=2   # 200 boards measured against the design's aims
pnpm game digdug --players=2   # a whole game between stand-in players, turn by turn
pnpm game:batch                # how many turns such games last, for 2 to 6 players
pnpm computer digdug           # a game between computer players, with what they weighed
pnpm computer:batch            # games between computer players, measured
pnpm run test:update-golden    # only after reading golden/README.md
```
