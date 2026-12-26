# Phase 2, in detail: the rules engine

Written on 2026-12-26 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually landed is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 2, and where the two differ, that file is the true one.

This plan decides no rule and no number of the game. Where the engine cannot be written without reading a rule one way or another, the reading is listed in §3 and goes into [`GDD.md`](../../GDD.md) marked `[INFERRED]`, for Andrei to strike. What the GDD does not say stays a question in [`OPEN_QUESTIONS.md`](../OPEN_QUESTIONS.md).

---

## 1. What phase 2 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 2: everything in GDD §3 to §7, as pure functions in `core`. No page, no server.

1. The state of a game.
2. The actions: dig a hex with a named tool, one's own or another player's; buy a market tool, naming the tool to get rid of when the excavator is full; end the turn.
3. `applyAction(state, action, draws)`, the one writer, which returns the new state and a list of what happened. Market draws are passed in.
4. Each rule, with its source.
5. `legalActions(state)`: everything the player on turn may do.
6. A game written out turn by turn by stand-in players, and one such game committed as a reference file.
7. Whether `board_height` is right at each number of players: a batch of those games, against Andrei's aim of 10 to 15 rounds (Q13, Q47).

**Tests:** at least one per tagged statement of GDD §3 to §7, named after it, on small hand-made boards. Then, over many random games: every game ends; coins are conserved; the same seed, actions and draws give the same game; `applyAction` never changes the state it was given; everything `legalActions` lists is accepted, and what it does not list is refused.

**Done when:** a whole game plays from start to a winner or a shared win in a test, the written-out game reads correctly on GitHub, and the batch says how many rounds a game lasts at each number of players.

---

## 2. What was checked before planning

A sketch of the engine and of several stand-in players was written and run, about 5,000 whole games in all. It is not kept: the real code is written from this plan, with its tests.

| Checked | Found |
|---|---|
| Whether the rules as the GDD has them can be played without a gap | They can. Every point where the sketch had to choose a reading is in §3. None needs an answer before the code is written. |
| Whether one dig at a time can keep the rule of one place | Yes, and nothing is lost by it (§3, the second row). |
| A stand-in that only ever takes a sure profit this turn | It gets stuck. With 2 to 4 players nearly every game ended by everyone passing, after 4 to 6 rounds, with more than half the nuggets still in the board. Rock clusters are 3 to 5 hexes across, so the way to a nugget often runs through two or three hexes of one rock, and a player with one tool for it gets through one hex a turn. A player has to dig towards nuggets and buy tools without being paid at once. |
| A stand-in that also digs towards a nugget and buys the tool it lacks (§6.1) | Games finish. Between 1 game in 50 and 1 in 7 still ends by everyone passing, the more players the fewer, most often with a last nugget or two that nobody holds the tool for. |
| How many rounds a game lasts at 12 hexes a player (Q47) | It depends on how much players use each other's tools. The numbers are in §6.4: about 14 rounds at every number of players when nobody does, and from 11 rounds with 2 players down to 7 with 6 when everybody does whenever it pays. |
| How fast it is | 3 to 25 thousandths of a second for a whole game between stand-ins, the larger number for 6 players. A batch of 100 games at each number of players, for two kinds of stand-in, takes about ten seconds. |
| How far ahead the stand-in has to look for a nugget | 4 digs is enough: looking 9 ahead changed no average by more than 0.1 rounds and took three times as long. |

---

## 3. Readings of the rules

Each is something the engine has to do one way or the other, where the GDD's words point one way without saying it outright. They go into GDD §2, §4, §6 and §7 marked `[INFERRED]`, and Andrei can strike any of them.

| The GDD says | Read as | Why this reading |
|---|---|---|
| "You can only clear 'exposed hexes' that are reachable from the surface. Clearing hexes exposes new ones" (¶2); the surface is the top edge, and the top hex of every column is on it (Q2, Q17) | A hex is exposed when it holds rock and either is the top hex of its column or touches an empty hex. | Every empty hex was itself exposed when it was dug, or held a nugget next to one that was, so every empty hex is joined to the surface through empty hexes. Touching one is then the same as being reachable from the surface. A test holds that over random games. |
| "On one turn, one can only dig in one place, that is, cleared hexes should form a connected set (including those where nuggets were)" (17:58) | It is checked dig by dig. The first dig of a turn may be any exposed hex. Each later one must touch a hex emptied earlier in the same turn, by a dig or by a nugget collected. Hexes emptied on earlier turns do not count. | A dig is final when it is made, so the engine cannot wait for the end of the turn to judge the set. Nothing is lost: any connected set that could be dug in some order can be dug in an order where each hex touches an earlier one, with the same tools, fees and nuggets. |
| "When you use someone else's excavator, you pay that person 1 coin" (¶2); "a player can purchase a tool on their turn for its current price" (¶5) | A player cannot pay what they do not have. With no coin they cannot use someone else's tool, and with less than its price they cannot buy a tool. The coin is paid when the tool is used, before any nugget that the dig collects. | Nothing in the GDD lets a player owe money. |
| "If a player's excavator has reached its maximum size, they need to first get rid of one tool to install a new one" (¶5) | A tool is got rid of only there: when a player whose excavator is full buys a tool. The player chooses which tool goes. | It is the only place the rules have a tool got rid of, as the agreed plan already says. |
| "One tool can be used only once during each player's turn" (¶2); a player may buy any number of tools in a turn "and can use them the same turn" (Q8) | A tool bought in place of one already used that turn is a new tool, and can be used that turn. | It follows from the two. It also means that a full excavator does not stop a player from buying and using several tools in one turn, which Andrei may not have had in mind when he said that "having excavators of limited capacity will be enough" (Q8). It is told to him with the pull request. |
| Nothing on the order of a turn | Within a turn a player digs and buys in any order. | Q8 has a tool bought and then used. Nothing forbids buying after a dig. |
| "Prices drop after every player's turn" (Q7); "a pass is a turn in which the player does nothing at all" (Q37) | Prices drop after a pass too. | A pass is a turn. |
| "The game also ends when every player passes in a row" (Q12) | It ends when as many turns in a row were passes as there are players, at once, as the other ending does (Q40). | The plain count. |
| "Deep enough to work for a 10-15 round game" (Q13) | A round is one turn for every player, and a game lasts as many rounds as the one it ends in: its turns divided by its players, rounded up. | Needed to count. |

Nothing here becomes a question. One question does come out of this phase, from its measuring and not from its rules: **Q48, how deep the board should be now that games have been measured** (§6.4, §12).

---

## 4. Decisions of this plan, with reasons

All are engineering. None is a rule or a number of the game.

1. **A game carries its own rules.** The state holds the numbers it is played by, copied from the config when the game is created (`rules`), as a board carries its own shape. `applyAction(state, action, draws)` then needs no config, a stored game replays the same after a number changes in the GDD, and two devices cannot play one game by different numbers.
2. **The state is plain data** that can be written as JSON and read back: arrays, numbers, strings and `null`, nothing else. The server will send the whole of it to every player (GDD §11.4) and a browser will keep it (GDD §11.6).
3. **The board in the state never changes.** What has been dug is kept beside it, as one true-or-false for each hex (`empty`). The board Andrei sees at the start is the board the state holds at the end.
4. **A tool is named by where it is:** the seat whose excavator holds it and its place there, from 0. A market tool is named by its spot. A tool bought for a full excavator takes the place of the one got rid of, and otherwise goes at the end, so places never shift during a turn.
5. **Whether a tool was used this turn is kept on the tool,** and so is whether a market tool arrived this turn (Q38). The end of the turn clears both.
6. **Market draws are plain data too.** `applyAction` takes the rocks drawn as a list and uses exactly as many as the action needs: one for a purchase, one for each tool that reaches 0 when a turn ends. `drawsNeeded(state, action)` says how many, and `drawTools(rng, rules, count)` draws them by the config's weights (Q39). A stored game is then its start and a list of actions, each with its draws, and replays without a random number generator. Online, the server's unpredictable draws (GDD §11.4) go the same way.
7. **A refused action says why,** with one of a fixed list of reasons. `whyIllegal(state, action)` gives the reason or nothing, `applyAction` throws it, and `legalActions` lists exactly the actions it gives nothing for. The screens of phase 3 can then say why a tap does nothing.
8. **The engine does not know names, people or computers** (rule 5 of `ARCHITECTURE.md`). Players are seats, counted from 0 in turn order.
9. **Every tagged statement of GDD §3 to §7 is held word for word** in `packages/config/src/gdd-rules.ts`, as §9's rows already are in `gdd.ts`, each under a short name. A rule's tests are grouped under its statement, by that name. Two tests in `tools/harness` keep it true: one reads `GDD.md` and fails when a statement and its copy differ, the other fails when a statement has no test and is not listed, with a reason, as not being a rule of play. A rule then cannot change in the GDD without its tests being looked at in the same pull request.
10. **The stand-in players, the written-out game and the batch live in `tools/harness`,** not in `packages/`. They are measuring tools, not the game and not the computer player of phase 4. They play only through `legalActions` and `applyAction`, so every game they play also tests the engine.
11. **Two kinds of stand-in, not one.** The plan asked for "one fixed simple rule". The sketch showed that the length of a game turns on how much players use each other's tools, which a single rule would have hidden. The two kinds differ in that alone (§6.1), and the report gives both.
12. **The stand-ins' own numbers are in the engineering part of the config** (§7), with the batch's size. The stand-ins' rule is otherwise built from the game's numbers: a nugget's reward, the fee, the prices.
13. **The reference files are one game and one report.** The game is for the seed `digdug` and 2 players. The report is the batch at the game's own depths. The table for other depths comes from the same command and goes into the register under Q48 and into the pull request, since running it on every pull request would take minutes.

---

## 5. The engine

All in `packages/core/src`, exported from its `index.ts`.

### 5.1 The state (`state.ts`)

```ts
type Seat = number;                      // a player's place in the turn order, from 0

interface Tool        { rock: RockType; used: boolean }           // used: has dug this turn
interface Player      { money: number; tools: Tool[] }            // tools: the excavator, in order
interface MarketTool  { rock: RockType; price: number; arrivedThisTurn: boolean }
interface Turn        { number: number; cleared: HexId[]; bought: number }
interface GameResult  { reason: 'last nugget' | 'everyone passed'; winners: Seat[] }

interface GameState {
  rules: Rules;             // the numbers this game is played by
  board: Board;             // as it was before anyone dug
  empty: boolean[];         // for each hex: dug out, or a nugget collected from it
  players: Player[];        // in turn order
  market: MarketTool[];     // one for each spot
  onTurn: Seat;
  turn: Turn;               // number: from 1. cleared: the hexes emptied this turn, in order
  passesInARow: number;
  nuggetsLeft: number;
  result: GameResult | null;
}
```

Every field is `readonly`, as in the rest of `core`.

`Rules` is the part of `GameConfig` a game in progress is played by: `rock_types`, `players`, `n_tools_max`, `starting_money`, `starting_tools`, `market_size`, `excavator_fee`, `purchases_per_turn_max`, `nugget_reward`, `market_starting_price`, `market_price_drop`, `market_replacement_price`, `market_draw_weights`. `rulesOf(config.game)` copies exactly those. A test sorts every key of `GameConfig` into a rule of play or a number of the board, so a new row of GDD §9 cannot be left out of both.

`createGame({ board, tools, rules, market })` makes the first state. `tools` is the starting tools of each seat, in turn order, however they came to be chosen (Q35). `market` is the first draws, one for each spot. It refuses: a number of players outside `rules.players`; a seat with another number of tools than `starting_tools`; a rock that is not one of `rock_types`; another number of market draws than `market_size`; a board with no nugget, since there would be nothing to play for.

`roundOf(state)` is the round a turn belongs to (the last reading of §3).

### 5.2 Exposed hexes (`exposure.ts`)

- `isExposed(state, hex)`: the hex holds rock, is not empty, and is in the top row of its column or touches an empty hex.
- `mayDig(state, hex)`: it is exposed, and nothing was emptied this turn or it touches a hex that was.
- `exposedHexes(state)` and `diggableHexes(state)`: all of them, in the order of their ids.

### 5.3 Actions, and what happened (`actions.ts`)

```ts
type Action =
  | { type: 'dig'; hex: HexId; owner: Seat; tool: number }   // tool: its place in the owner's excavator
  | { type: 'buy'; spot: number; discard: number | null }    // discard: the place of the tool to get rid of
  | { type: 'endTurn' };

type GameEvent =
  | { type: 'dug'; seat; hex; rock; owner; tool }
  | { type: 'feePaid'; from; to; coins }
  | { type: 'nuggetCollected'; seat; hex; coins }
  | { type: 'toolDiscarded'; seat; tool; rock }
  | { type: 'toolBought'; seat; spot; rock; price; tool }    // tool: the place it took
  | { type: 'toolArrived'; spot; rock; price }               // onto the market
  | { type: 'turnEnded'; seat; passed }
  | { type: 'priceDropped'; spot; rock; price }              // price: the new one
  | { type: 'toolWithdrawn'; spot; rock }                    // it reached the replacement price
  | { type: 'turnStarted'; seat; turn }
  | { type: 'gameEnded'; reason; winners };
```

### 5.4 The rules, in the order the engine applies them (`legal.ts`, `apply.ts`)

`whyIllegal(state, action)` checks in this order and gives the first reason that holds.

**Any action:** the game is over.

**Dig** (GDD §3, §4, §5):

1. There is no such hex. The hex is empty. The hex is a nugget, which no tool digs.
2. The hex is not exposed (¶2, Q2).
3. Something was emptied this turn and the hex touches none of it (17:58).
4. There is no such tool. Any seat may be named: an excavator has no place (Q3) and its owner cannot refuse (Q21).
5. The tool is for another rock (¶2).
6. The tool was used this turn (¶2, Q1). Two tools for one rock are two tools (Q11).
7. The tool is someone else's and the player has less than the fee (a reading: §3 of this plan).

Then, in `applyAction`: the fee goes from the player to the owner (¶2, Q5); the tool is marked used; the hex becomes empty and joins the turn's cleared hexes. Every nugget touching it is collected: its hex becomes empty and joins the cleared hexes, the player receives `nugget_reward` (¶3, Q15), and every nugget touching *that* hex is collected in the same way (Q6, Q22). If no nugget is left, the game ends at once (¶6, Q40): the result is set, and nothing else happens.

**Buy** (GDD §6):

1. There is no such spot.
2. `purchases_per_turn_max` is a number and the player has bought that many this turn. It is "no limit" today (Q8), so this never refuses; it is there for the answer to drop in.
3. The player has less than the price (a reading: §3 of this plan).
4. The excavator is full and no tool is named to get rid of (¶5). It has room and one is named (a reading: §3 of this plan). The tool named is not there.

Then: the price is paid, to nobody (¶5). The tool named is gone, for nothing (Q10). The new tool takes its place, or the end of the excavator, unused, so it can dig this turn (Q8). The spot takes the next draw at `market_starting_price`, marked as arrived this turn (¶5, Q24, Q38).

**End the turn** (GDD §6, §7) is never refused while the game goes on. A turn in which nothing was emptied and nothing bought is a pass (Q37) and adds one to the passes in a row; any other turn sets them to 0. When they equal the number of players, the game ends at once (Q12). Otherwise, spot by spot: a tool that arrived this turn keeps its price and loses its mark (Q38); any other drops by `market_price_drop` (¶5, Q7), and one that is then at `market_replacement_price` or under is withdrawn and the next draw takes its spot at `market_starting_price` (¶5). Every tool of every player becomes unused (Q20). The next seat is on turn, with a new turn that has nothing cleared and nothing bought.

**The end:** the winners are every seat with the most money (¶6, Q14). Tools are not counted (Q25). `richest(players)` gives them, on its own, for the game master's "end the game" and the end by time of phase 6 (GDD §11.4, §11.5).

`applyAction(state, action, draws = [])` throws `IllegalAction` with the reason, and a `RangeError` when it was given another number of draws than `drawsNeeded(state, action)` or a draw that is not a rock of the game. It returns `{ state, events }` and changes nothing it was given.

### 5.5 Everything the player may do (`legal.ts`)

`legalActions(state)` lists, in a fixed order: every dig, by hex, then by seat starting with the player's own, then by the tool's place; every purchase, by spot, then by the tool to get rid of; and ending the turn. It is empty when the game is over.

Two tools for the same rock in one excavator give two actions that do the same thing. That is left as it is: which tool to use is the player's choice, and phase 3's details page asks how the screen offers it.

### 5.6 Draws, and playing a game again (`market.ts`, `replay.ts`)

- `drawTools(rng, rules, count)`: that many rocks, each by `market_draw_weights` (Q39).
- `marketStream(seed)`: the stream a seeded game draws its market from, a fork of the seed's own. A game on one device will be kept as its seed and its actions (GDD §11.6), so both it and the tools need the same stream.
- `replay(start, steps)`: `start` is what `createGame` takes, and each step is an action with its draws. It gives the final state and everything that happened, and refuses a step the rules refuse.

### 5.7 A position as text (`position.ts`)

`positionToText(state)` draws the board as `boardToText` does, with `..` where a hex is empty. The written-out game ends with it. For the tests, `positionFromText` reads the same text into a state, so a test can start from a board that is already half dug.

---

## 6. The stand-in players, the written-out game and the batch

All in `tools/harness/src`.

### 6.1 How a stand-in plays (`standin.ts`)

A stand-in is not the computer player of phase 4 (Q33), and nothing here answers Q33. It is a fixed rule that plays a plausible game, so that the engine is exercised and games can be counted.

**Starting tools:** every seat takes tools for the two rocks there are most of in the top of the board. "The top" is the share of the rows the board report already uses, a quarter.

**A turn,** in three steps:

1. **Collect.** It looks for the cheapest run to one more nugget: a chain of digs, each touching the one before, from a hex it may dig now to a hex beside a nugget, no longer than `run_digs_max`. A dig costs nothing with a tool of its own, the fee with someone else's, and the price with a tool it would first buy, which it only does while its excavator has room. It takes the cheapest run if that costs less than a nugget pays and it has the coins, and looks again. Among runs that cost the same, the shortest.
2. **Otherwise head for a nugget.** If it found no run, it takes the way to a nugget that needs the least buying: a hex of a rock it holds a tool for counts nothing, a hex of a rock on the market counts that tool's lowest price, and a rock neither held nor for sale closes the way. Among equals, the shortest. It digs along that way with its own tools as far as they go. Where it holds no tool for the next hex, it buys the cheapest one on the market and goes on.
3. **Otherwise buy.** If it has still done nothing, it buys the cheapest market tool for a rock it holds no tool for.

Then it ends its turn. Having done nothing, that is a pass.

When it buys for a full excavator, it gets rid of the tool whose rock has the fewest hexes left on the board.

**The two kinds** differ in step 1 only. `uses-all` counts other players' tools, at the fee. `own-only` never uses them.

Every tie is broken by the lowest hex, seat, place or spot, so a stand-in's game is an exact function of its seed.

### 6.2 Playing a whole game (`play-game.ts`)

`playStandInGame(seed, players, config, kind)`: the board is `generateBoard(seed, players, config)`; the market's draws come from `marketStream(seed)`; stand-ins play until the game has a result. It returns the start, every step with its draws and its events, and the final state. Every action goes through `applyAction`, so a stand-in that tried something the rules refuse would stop the game with the reason.

### 6.3 The game written out (`game-text.ts`)

`golden/games/digdug-2-players.txt`: the game for the seed `digdug` and 2 players, with `uses-all` stand-ins. Plain text to read on GitHub, so that every coin can be checked by hand. The stand-ins are named Ann, Ben, Cat, Dan, Eve and Fay, by seat. Its shape, with numbers made up for this plan:

```
# The game for the seed "digdug" and 2 players, played by stand-ins that use each other's tools.
# 23 turns in 12 rounds. It ended when the last nugget was collected. Ann 96, Ben 93: Ann wins.
# A hex is named by its column and its row, both counted from 1: c4 r3 is the third hex down the fourth column.

The board, 10 wide and 24 deep, with 24 nuggets:

cl    cl    sa    cl    sa
   cl    cl    sa    cl    cl
...

Ann starts with 50 coins and tools for sand and clay.
Ben starts with 50 coins and tools for sand and clay.
The market: limestone 10, limestone 10, slate 10, granite 10, granite 10.

Round 1

Turn 1: Ann
  digs c4 r1, clay, with a clay tool of their own
  digs c5 r2, sand, with a sand tool of their own
  collects the nugget at c5 r3: 5 coins
  ends the turn
  Ann 55, Ben 50. The market: limestone 9, limestone 9, slate 9, granite 9, granite 9.

Turn 2: Ben
  digs c2 r1, clay, with a clay tool of their own
  digs c2 r2, clay, with Ann's clay tool, and pays Ann 1 coin
  collects the nugget at c2 r3: 5 coins
  ...
```

A purchase reads "buys the slate tool for 2 coins; a clay tool comes onto the market at 10", with ", and gets rid of a sand tool" where one goes. A tool that reaches 0 reads "The granite tool reached 0 and left the market; an ice tool comes on at 10." A pass reads "passes". The file ends with who won, everyone's money and tools, and the board as it was left, empty hexes as `..`.

`pnpm game [<seed>] [--players=<n>] [--standin=uses-all|own-only]` prints the same for any seed.

### 6.4 The batch (`games-report.ts`)

`golden/games/rounds.txt`: `games` games (seeds `game-1` upwards) at each number of players, at the game's own depths, for each kind of stand-in. For each: the rounds a game lasted, on average and from the 10th to the 90th game in a hundred, against the aim of 10 to 15 (Q13); the share of games inside the aim; how games ended, and how many nuggets were left in those that ended by everyone passing; nuggets collected in a turn; tools a player held at the end and bought on the way; the winner's money and the last player's; and the share of wins by seat, a shared win counting for each.

`pnpm game:batch [<n>] [--depths=<hexes a player>,...]` prints it for other depths.

**What the sketch measured,** 100 games each, as a guide to what the real code should give. It will not give these exact numbers.

Rounds a game lasted on average, with stand-ins that use each other's tools whenever it pays:

| Hexes a player | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| 8 | 8.3 | 6.9 | 6.1 | 5.6 | 5.4 |
| **12, as it is** | **10.9** | **9.3** | **8.2** | **7.5** | **6.7** |
| 16 | 13.8 | 11.3 | 10.2 | 9.1 | 8.4 |
| 20 | 16.2 | 13.3 | 11.7 | 10.3 | 9.5 |
| 24 | 18.4 | 14.8 | 12.9 | 11.6 | 10.6 |

With stand-ins that keep to their own tools:

| Hexes a player | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| 8 | 10.2 | 10.3 | 10.2 | 10.4 | 10.4 |
| **12, as it is** | **13.8** | **14.2** | **13.9** | **14.0** | **14.1** |
| 16 | 17.5 | 17.4 | 17.7 | 17.4 | 17.7 |

So 12 hexes a player is what Andrei's two aims work out to (Q47) only if each player digs with their own tools: just under one nugget a turn. A player who also uses everyone else's tools collects more in a turn, the more players there are (1.1 nuggets a turn with 2, 2.0 with 6), and the game is over sooner. Real players will be somewhere between the two, and the stand-ins cannot say where.

Also seen, and reported by the batch: with 2 players, about one game in ten ended by everyone passing; seat 1 won more than its share with 2 and 3 players when tools were used freely (57% of 2-player games); a third of the board's hexes were emptied by the end.

---

## 7. The files

```
packages/config/src/   gdd-rules.ts (GDD §3 to §7, statement by statement), types and engineering
                       (the two new groups), index, and tests
packages/core/src/     state.ts, exposure.ts, actions.ts, legal.ts, apply.ts, market.ts, replay.ts,
                       position.ts, index.ts
                       rules.tools.test.ts (§3), rules.digging.test.ts (§4), rules.nuggets.test.ts (§5),
                       rules.market.test.ts (§6), rules.end.test.ts (§7),
                       state.test.ts, legal.test.ts, replay.test.ts, position.test.ts,
                       games.test.ts (the checks over random games)
tools/harness/src/     standin.ts, play-game.ts, game-text.ts, games-report.ts, cli.ts (game, game:batch),
                       gdd-rules.test.ts, and a test beside each
apps/web/src/          Numbers.tsx: the two new groups of the code's own numbers
golden/games/          digdug-2-players.txt, rounds.txt
golden/README.md       the two new files
package.json           the game and game:batch scripts
docs/                  ARCHITECTURE, IMPLEMENTATION_PLAN, OPEN_QUESTIONS; GDD.md; README.md
```

**The numbers the code adds,** in `packages/config/src/engineering.ts`. None is Andrei's.

| Group | Name | Value | What it is |
|---|---|---|---|
| `standin` | `run_digs_max` | 4 | The longest chain of digs a stand-in looks at to reach a nugget (§2). |
| `game_report` | `games` | 100 | Games at each number of players, for each kind of stand-in. Fewer if the Test check would take more than about half a minute on GitHub's machines. |
| `game_report` | `depths_per_player` | 8, 12, 16, 20, 24 | The depths `pnpm game:batch` tries when none are given. |

**The documents.**

- `GDD.md`: the status paragraph (the rules of §3 to §7 are built); the readings of §3 above, each marked `[INFERRED]`, in §2, §4, §6 and §7. No number of §9 changes.
- `docs/OPEN_QUESTIONS.md`: Q48 with the batch's table, and the count of outstanding questions.
- `docs/ARCHITECTURE.md`: the state, the actions, how a rule is applied, draws and replay, the stand-ins, the two commands.
- `docs/IMPLEMENTATION_PLAN.md`: phase 2's "What actually landed".
- `README.md` and `golden/README.md`: the commands and the reference files.

---

## 8. The tests

**Each rule, under its statement.** `GDD_RULES` holds every tagged statement of GDD §3 to §7 word for word (§4, decision 9). Each has a `describe` titled with the statement, holding one test or more on a small board written by hand as text. What each must show:

| Section | Statements, and what their tests show |
|---|---|
| §3 | An excavator never holds more than `n_tools_max`. A tool digs its own rock and no other. A game starts with the tools given and `starting_money`, nothing paid for them. 2 tools, no more and no fewer. Two seats with the same tools, and one seat with two for one rock. A player digs on either side of the board, wherever a hex is exposed. Two tools for one rock dig that rock twice in a turn. |
| §4 | A dug hex is empty. At the start the top hex of every column is exposed and nothing else; the sides and the bottom are not. Clearing a hex exposes the hexes around it. A second dig somewhere else in the same turn is refused; one touching the first is not; one touching a hex a nugget was collected from this turn is not; the next turn may start anywhere. A tool digs once a turn. A player uses every tool of their own and of everyone else's in one turn. An owner uses their tool after someone else did. 1 coin goes to the owner, for each dig. Nothing an owner can do refuses it. |
| §5 | Clearing a hex beside a nugget collects it for 5 coins. A nugget cannot be dug. A chain of touching nuggets is collected whole. One dig beside two nuggets collects both. |
| §6 | The market always has `market_size` tools. All start at 10. Each drops by 1 after every turn of every player, a pass included. A tool at 1 can be bought for 1; after the next turn it is gone and another is there at 10. A purchase takes the price and refills the spot at 10. A full excavator needs a tool named, and that tool is gone with nothing paid back. Several purchases in a turn, each usable at once, the one replacing a used tool included. Two market tools for one rock. A replacement for the rock just sold. A tool that arrived this turn is at 10 for the next player. Draws follow the weights: over many, each rock comes up about equally. |
| §7 | The game ends on the last nugget, in the middle of a turn, and nothing can be done after. It ends when every player in a row has passed, and not when one of them bought something. The most money wins; equal money shares the win; tools change nothing. |

**The guard on those,** in `tools/harness`: `GDD_RULES` is GDD §3 to §7 word for word, statement for statement; and every statement has a test, or is listed as not a rule of play with its reason (Q35's setup screen is one).

**The whole engine,** in `legal.test.ts` and `games.test.ts`, over a few hundred games of random legal actions from seeds, on generated boards for 2 to 6 players and on small ones:

- every game ends, within the number of turns that the coins and hexes in it allow;
- coins are conserved: all the money in play is what the players started with, plus the reward for each nugget collected, minus what was paid to the market;
- no player's money is ever below 0, and no excavator ever above `n_tools_max`;
- no nugget is left touching an empty hex, and every empty hex is joined to the surface through empty hexes (the first reading of §3);
- the hexes emptied in one turn are one connected set;
- the market always has `market_size` tools, each priced above the replacement price and at most the starting price;
- `applyAction` leaves the state it was given exactly as it was;
- the same start, actions and draws give the same states and the same events, and `replay` gives the same game;
- the state survives being written as JSON and read back;
- everything `legalActions` lists is accepted, and of every action that could be written down at all (every hex, seat, place, spot and tool to get rid of, and some that do not exist), what it does not list is refused, with a reason.

**`state.ts`, `market.ts`, `position.ts`.** What `createGame` refuses. `rulesOf` takes every rule of play and nothing of the board. A position drawn as text reads back as itself.

**The stand-ins.** Each step of §6.1 on a board written by hand: it takes the cheaper of two runs; it does not pay 5 coins of fees for a nugget; it buys in step 1 only at a profit and only with room; it tunnels towards a nugget with its own tools; it buys the tool it lacks; it passes when nothing is for sale that it lacks; `own-only` never pays a fee. A whole game ends at each number of players, for both kinds.

**The reference files:** the game and the report (`golden/README.md` before updating them), and the written-out game replays from its own start and steps to the same end.

**`config`.** The new numbers are whole and above 0, and the depths are in order with the game's own 12 among them.

---

## 9. How it is verified before the pull request

1. `pnpm run typecheck` and `pnpm test`, all green.
2. Each new alarm is seen to ring once: a changed word in GDD §4 fails the statement guard; a statement without a test fails it; a changed fee fails the reference game; `Math.random` in the engine fails the purity scan.
3. The reference game is read line by line against the board at its head, for at least the first three rounds and the last turn: every dig is of an exposed hex with a tool for its rock, every fee and reward adds up, every price falls as it should.
4. `pnpm game` and `pnpm game:batch` print what the reference files hold.
5. `pnpm build` still builds the page, and the board page still opens with its numbers, the two new groups among them.

Then on the pull request: Typecheck and Test green, and the preview still serving the board page.

---

## 10. What could go wrong, and what happens then

| If | Then |
|---|---|
| The batch makes the Test check slow | `games` is lowered until it does not, and the pull request says to what. The command can still run any number. |
| The real stand-ins get stuck more often than the sketch's | The rule of §6.1 is checked against the sketch's first. If it is the same rule and games still stall, that is a finding about the game and goes to Andrei as numbers. |
| A reading of §3 is struck by Andrei | The GDD changes first, then the one check or step of §5.4 it touches, then the reference files, with the reason given. |
| The real numbers differ from the sketch's by more than chance | They are looked into before anything is reported: one of the two has a mistake. |
| Building it turns up a rule the GDD does not give | It becomes a question in the register, and the engine either refuses the case or is built so that the answer drops in. Nothing is chosen for Andrei. |

---

## 11. Not in phase 2

- Any screen, and how a player picks a hex, a tool or a purchase on one: phase 3.
- Names, pictures, who is a person and who a computer: phases 3 to 5.
- The computer player, and anything that answers Q33: phase 4. The stand-ins are not a first version of it.
- Ending a game by time or by the game master (GDD §11.4, §11.5): phase 6. `richest` is ready for it.
- A new `board_height`. The batch measures; Andrei rules (Q48).
- The possible additional rules of GDD §8.

---

## 12. What Andrei is asked

Nothing before the work starts. With the pull request up:

1. **Q48: how deep should the board be?** With the batch's own table. At 12 hexes a player, games between stand-ins last 10 to 15 rounds with 2 players either way, and with more players only if they keep to their own tools. The options put to him: keep 12 a player until he has played real games in phase 3; deepen the boards for 3 to 6 players now, to the depths the table gives; or something else.
2. **The readings of §3,** which he can strike. The one worth a look is that a full excavator does not cap how many tools a player buys and uses in one turn.
3. **The written-out game:** does it read as the game he has in mind?
