# Reference files

A reference file is a committed copy of what the code makes from a fixed seed. A board, a game and a stream of random numbers are each an exact function of their seed, so a copy taken once is the cheapest alarm there is: anything that changes the outcome changes the file, and the test fails.

## The convention

- One file for each thing copied, in a folder named after what it covers.
- Plain text, one record on each line, so that a change can be read on a pull request.
- The seed is part of the file's name.
- A test writes it, with Vitest's `toMatchFileSnapshot()`.

## When one changes

A changed reference file is a finding, not a chore. It is one of two things:

1. **A mistake.** The file was right. Fix the code.
2. **An intended change** to a rule, a number or an algorithm. Then update the file, and say in the pull request what moved and why. That comes first, before the update.

To update, once it is known to be the second:

```sh
pnpm run test:update-golden
```

When a file in `boards/` moves because boards are made another way, raise `boardgen.version` in `packages/config/src/engineering.ts` too. It tells the server and a page that was loaded before the change that they no longer make the same board.

Then read what changed before committing it. The Test check never rewrites a file; it fails.

## What is here

| Folder | What it copies |
|---|---|
| `rng/` | The random number generator's stream. Every later file rests on it: if this one moves, every board and every game has moved too, and no other change means anything until this one is explained. |
| `boards/` | `digdug-20x15.txt` is the board for one seed and 2 players, drawn as it lies ([`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) says how to read it). `report-20x15.txt` measures 200 boards for 2 players against Andrei's aims for them (GDD §2). A change to how boards are made moves the report nearly always, and the one board often. 20 by 15 is the size of a board for 2. |
| `games/` | `digdug-2-players.txt` is one whole game between stand-in players, turn by turn, so that every dig, coin and price can be checked by hand against the board at its head. `game-lengths.txt` counts how long 100 such games last at each number of players, and how often one is blocked, with no nugget in reach of any tool there is (Q62). Both move with any change to a rule, a number of the game, how boards are made, or how the stand-ins play ([`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) says how that is). |
