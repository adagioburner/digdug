# Phase 4, in detail: computer players

Written on 2026-12-29 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually lands is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 4, and where the two differ, that file is the true one.

This plan decides no rule and no number of the game, and nothing about how the computer plays that is Andrei's to decide. Those points are the proposal for [Q33](../OPEN_QUESTIONS.md#q33), §3, and one question on the screen, §4. Both were put to him on 2026-12-29, each part with a recommendation. The plan is written to the recommendations so that work can start, and says for each what changes if he rules otherwise. Nothing of the proposal was to be in the GDD until he had ruled.

**He ruled on 2026-12-31,** with the computers on the preview site: "the computer players are strong enough for now, let us finish that pr and keep moving forward. We can work on improving them later". Everything is as proposed, in GDD §11.7 and §9. Below, the plan stands as it was written, with "proposed" and "recommended" where it now says "decided".

---

## 1. What phase 4 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 4:

1. **The search** in `packages/ai`: MCTS with the standard defaults, thinking for a number of seconds (GDD §11.7). The three parts Q33 settles are separate named pieces, so that one can be changed without touching the others.
2. **Computer seats on the setup screen:** Human and Computer on every seat, and for each computer its thinking time, 1 to 60 seconds, starting at 10.
3. **The computer's turn on screen:** "<name> is thinking…" over a bar that fills, the turn's buttons hidden, then its move played out as a person's is. It thinks in short slices, so the page never freezes.
4. **Games it plays against itself,** in the harness: any number of them, reporting wins by seat, rounds, money and the machine they ran on, and one version against another.
5. **The first numbers on balance,** brought to Andrei as proposals: how long games last against Q49's aim, whether moving first is an advantage, and how often a game ends by everyone passing.

**Tests:** with a clock that is passed in, the search stops within its time and returns a legal action; games it plays against itself always end.

**Done when:** a person can play against one to five computers on the preview site, and a batch of games between computers all end.

---

## 2. What was checked before planning

| Checked | Found |
|---|---|
| What AdventureGame's computer does, since GDD §11.7 carries its frame over | Read at commit `4012534`. Its tree holds only the computer's own decisions: a branch is its move followed by every other seat's turn as it imagines them, and a place in the tree holds no game, so every imagined game is played again from the turn's start. It tries every branch once before any twice, then picks by UCT, and plays the branch it looked at most. It thinks in slices of 12 ms and hands the page back between them. It thinks once a turn. Its dice are its own, seeded from the game's. All of that fits this game as it is. What it weighs, how its imagined players play and what it scores are that game's map, and §3 proposes this game's. |
| What a turn here is made of | A quarter of the board can be dug as a turn starts: 72 of 300 hexes with 2 players and 193 of 700 with 6 (phase 3's count). A search that weighed single digs would have 72 branches before its first step and as many again after it, and most digs do nothing by themselves. What a turn is for is nuggets, and the nuggets in reach are few. So the search weighs nuggets, not digs (§3a). |
| Whether anything in a turn is left to chance | Nothing is. The only dice in the game are the market's, and a tool bought leaves its place empty until the turn ends (Q51). So a whole turn can be thought out before its first dig, and the computer thinks once a turn (§5). |
| How fast a game can be imagined | Measured with a throwaway prototype on the machine this was planned on (4 cores of a 2.3 GHz Xeon, Node 22, one core used). One game imagined from the first turn to its end takes 2.2 ms with 2 players, 4.1 with 4 and 5.3 with 6. Nearly all of it is finding the cheapest way to each nugget. Imagined 4 rounds ahead instead, it takes 0.4, 1.3 and 2.2 ms. So 10 seconds are 2,000 to 4,500 whole games from the first turn, or 4,500 to 23,000 that stop after 4 rounds, and more as the board empties. A phone is several times slower. |
| Whether the engine has what the search needs | It has: `applyAction`, `legalActions`, `diggableHexes`, `toolForDig`, `marketDraws`, `passEndsTheGame`. A game is plain data that is never changed, so an imagined game cannot touch the real one. Nothing in `core` changes in this phase. |
| The rule that code under `packages/` reads no clock and no dice of its own | The purity scan refuses `Date`, `performance`, `Math.random` and timers anywhere under `packages/`. The search therefore takes its clock and its dice as arguments, which is also what makes it testable (§6). |
| Which designs play well | Some forty matches between candidate designs, most of 80 games with 2 players, every board played from every seat. §3 gives the proposal and the table of what was measured. The prototype is not in the repository. |
| How the stand-ins do as opponents | They are a fixed rule ([`ARCHITECTURE.md`](../ARCHITECTURE.md#harness-stand-in-players)), and a measuring tool. The proposal beats them in 98% of 80 games with a third of a second to think. They stay what they are: the harness's players for counting, and from now a floor to test the computer against. |

---

## 3. The proposal for Q33

GDD §11.7 has decided the frame: MCTS, UCT with √2, the move looked at most, a thinking time in seconds. Q33 is the four things it leaves open. Each is proposed here with what was measured and what else could be chosen. The numbers in it (10 nuggets, 4 digs, 3 choices, 4 rounds) are proposals too. Once Andrei rules, they go into GDD §9 and the config, and the wording into GDD §11.7.

### 3a. What the computer weighs on its turn

At every point of its turn the computer weighs:

1. **Collecting a nugget:** one branch for each of the **10** nuggets that are cheapest to collect from where the turn stands. A nugget is collected by its cheapest run of digs, of at most **4** digs. A run uses the computer's own tools first, then other players' at the fee, and buys from the market any tool it still lacks. With a full excavator, the tool that goes is one the run does not dig with: one already used this turn if there is one, and otherwise the one with the least of its rock left on the board.
2. **Ending the turn.**
3. **When no nugget pays for itself** (every one costs 5 coins or more to collect): also one dig with a tool of its own, the one that brings it nearest to a nugget.

After any of these but the second, it weighs the same things again from where the turn then stands. So a turn is a string of nuggets, and how many to take before stopping is what the search works out.

What it never weighs: a dearer run to a nugget when a cheaper one exists, a run of more than 4 digs, and buying a tool it will not dig with this turn.

**Why this.** It is this game's version of AdventureGame's "the 10 closest sites, or a rest": the few things worth doing, and doing nothing. Money is the whole score, so "cheapest" is this game's "closest".

**Measured.** Weighing every market purchase as a branch of its own made the computer much weaker: it won 13% of 80 games against the same computer without those branches. A narrower rule, a tool for a rock it has none for and only when no nugget pays, still lost (36%). The purchases that matter are already inside the runs. Weighing 5 nuggets plays as well as 10, and 10 is kept as AdventureGame's number. Without the dig of item 3 it wins as often, but more games then end early by everyone passing (7 of 80, with 9 nuggets left).

**What it costs.** The computer never buys a tool for later turns, as a person might when one is cheap. It buys what a nugget of this turn needs.

### 3b. How the games it imagines are played

Every player in an imagined game plays by one rule, and so does the computer itself once the game has run past what its tree holds:

1. A player who has more money than anyone else, and whose pass would end the game, passes.
2. Otherwise, while a nugget pays for itself (it costs less to collect than the 5 coins it brings), the player collects one of the **3** cheapest, picked at random.
3. With none that pays: the player with more money than anyone else ends the turn. Any other player who has collected nothing yet this turn takes the cheapest nugget in reach, even at a loss. After that, or with no nugget in reach, the player ends the turn.

The market's new tools in an imagined game are drawn from the computer's own dice. It does not know what the real market will bring.

An imagined game is played **4 rounds** ahead (this turn, and after it 4 turns of every player), not to its end.

**Why this.** A game between players who only take what pays ends early by everyone passing: 70% to 83% of games between two such players did, with 14 nuggets left. People do not play like that, and Andrei's answer to Q12 expects players to dig out a nugget "and still turn a profit" with everyone's tools. Items 1 and 3 came from watching the first prototype lose its way: it imagined opponents who gave nuggets away, so it passed and waited for gifts; and it did not see that a leader can end the game by passing, so it passed while behind.

**Measured.** Imagining 4 rounds ahead beat imagining to the end of the game in 78% of 80 games at the same thinking time: it sees about five times as many games, and each is less of a guess. 2 rounds are too few (38%), and 6 are no better than 4. Picking among the 3 cheapest beat always taking the cheapest (74%): an opponent who is easy to foresee is a poor guide. What an imagined player does with nothing to collect was tried three ways, and ending the turn is the simplest of the two that play best.

### 3c. How an imagined game is scored

- A game that **ended** within those rounds counts 1 if the computer won it, its share of 1 for a shared win (½ with two winners, ⅓ with three), and 0 if it lost. As first put to Andrei, a shared win was ½ however many shared it. That was changed the same day, before he had answered. It makes no clear difference to how the computer plays (§3g).
- A game that was **cut short** counts by AdventureGame's formula, `(lead / (|lead| + 1) + 1) / 2`, where the lead is the computer's money less the richest other player's. Level is ½, one coin ahead is ¾, and five coins ahead is 11/12.

**Why this.** The formula is Andrei's from AdventureGame, and the lead in money is exactly what wins this game. Scoring a finished game by the same formula was tried first, and it makes a computer that is one coin behind happy to end the game there: a narrow loss scores ¼, and fighting on risks ⅛. Counting a finished game as won or lost removes that. A trailing computer keeps the game going, and a leading one ends it when it can.

**Measured.** Between two computers that score this way, 77 games of 80 ended by the last nugget, and the other 3 by everyone passing with 2 nuggets left. Head to head with a computer that uses the formula alone the two are level (46% to 54% of 80 games), but 26 of those games ended early by everyone passing, with 13 nuggets left. A third way, the lead counted against the nuggets still in the ground, lost to this one (43% to 58%).

### 3d. Who chooses a computer seat's starting tools

**Recommended: the computer chooses its own, the way it chooses a move.** When the game starts, the computer seats choose in turn order, after the people. Each imagines games with every pair of tools it could take (28 pairs: 7 rocks, and a pair may be two of one rock), played and scored as §3b and §3c say, with the tools already chosen in the other seats and a pair at random for a seat that has not chosen yet. It takes the pair it looked at most. It thinks about it as long as about a move, and the screen reads "<name> is choosing its tools…" over the same bar. Then the first turn begins.

On the New game screen a computer seat shows no tools to pick, and a line in their place: "Chooses its own tools when the game starts." Start waits only for the people's.

**Why this.** GDD §11.7 already reads `[INFERRED Q16]` that computers follow the same rules as people, "including choosing starting tools". The pair matters a great deal: a computer with a well chosen pair won two games in three against the same computer with the stand-ins' pair. And imagining games is the one way of choosing that takes the other seats into account, since a tool another player holds can be used for a coin.

**Measured.** Three ways of choosing were tried, each for a computer that then plays as §3a to §3c:

- *By imagining games,* as recommended.
- *By a plain rule,* which takes no thinking: the two rocks that by themselves open the way from the top of the board to the most nuggets.
- *The stand-ins' pair:* the two rocks there are most of in the top quarter of the board. It stands for a pair chosen without much thought.

With 2 players, imagining and the plain rule each beat the stand-ins' pair two games in three, and are level with each other. With 4 players the plain rule gives every computer the same pair, and that costs them: one computer that chose by imagining won 42% of games against three that chose by the rule, where a quarter would be its share. The other way round, one that chose by the rule among three that imagined won 24%, so the rule's pair is no worse in itself. Ten times as many imagined games chose no better.

**What else could be chosen.**

- *B: the plain rule.* The computer's pair would show on its seat on the New game screen at once, so a person could choose theirs knowing it, and the game would start without a wait. But every computer in a game takes the same pair.
- *C: whoever sets up the game chooses,* as for a person's seat. Nothing to build, and the person decides how well the computer is equipped. Start then waits for ten tools with five computers.

**What it costs.** A wait before the first turn: every computer's thinking time once, so 50 seconds with five computers at 10 seconds each. And the people choose before they have seen the computers' tools, where Q35 has everyone see every choice. Someone has to choose last, and here it is the computers.

### 3e. What was measured

All with 2 players unless said, on boards `game-1` and up, every board played once from each seat, the computers thinking 0.3 seconds a turn unless said. In the rows of §3d every seat plays as proposed, 200 imagined games a turn, and only the way of choosing tools differs. In all the others every seat has the stand-ins' pair. With 80 games, a split nearer than about 60 to 40 is no finding.

In all but the first two rows, an imagined player with nothing to collect went on as the stand-ins do, and did not end the turn as §3b.3 has it. The two play alike (51% to 49%), and the shorter rule was taken for the proposal, so what the other rows compare is taken to hold for it too. That is an inference and not a measurement.

| Match | Games | Result |
|---|---|---|
| The proposal as written, against the stand-ins | 80 | 98% to 2% |
| The proposal as written, against itself | 80 | 77 games ended by the last nugget and 3 by everyone passing, with 1 nugget left. 23 turns a game. The first seat won 53%. |
| **3a.** Weighing 5 nuggets, against 10 | 80 | 50% to 50% |
| **3a.** Also weighing every purchase on the market (with an earlier score) | 80 | 13% to 88% |
| **3a.** Also weighing, when no nugget pays, a tool for a rock it has none for | 80 | 36% to 64% |
| **3a.** Without the dig of item 3, against with it | 80 | 48% to 53%, and 7 games ended early by everyone passing, with 9 nuggets left |
| **3b.** Imagined players always take the cheapest nugget, against one of the 3 cheapest | 80 | 26% to 74% |
| **3b.** Imagined to the end of the game, against 4 rounds ahead (with an earlier score) | 80 | 22% to 78% |
| **3b.** 2 rounds ahead, against 4 (with an earlier score) | 80 | 38% to 62% |
| **3b.** 6 rounds ahead, against 4 | 80 | 46% to 54% |
| **3b.** Imagined players with nothing to collect go on as the stand-ins do (a step towards a nugget, or a tool they lack), against ending the turn | 80 | 51% to 49% |
| **3b.** The same players dig towards the nearest nugget with their own tools, against going on as the stand-ins do | 80 | 38% to 63% |
| **3c.** The formula for a finished game too, against the proposed score | 80 | 54% to 46%, and 26 games ended early by everyone passing |
| **3c.** The lead counted against the nuggets left, against the proposed score | 80 | 43% to 58% |
| 200 imagined games a turn, against 2,000 | 80 | 38% to 63% |
| Thinking 1 second a turn, against a quarter of a second | 40 | 50% to 50% |
| 4 computers | 40 | All ended by the last nugget, in 20 turns. Wins by seat: 20, 10, 8, 2. 1,800 imagined games a turn. |
| 6 computers | 24 | All ended by the last nugget, in 23 turns. Wins by seat: 10.5, 6, 4.5, 2, 1, 0. 700 imagined games a turn. |
| **3d.** Tools chosen by imagining 2,000 games, against the stand-ins' pair | 80 | 67% to 33% |
| **3d.** Tools chosen by the plain rule, against the stand-ins' pair | 80 | 66% to 34% |
| **3d.** Tools chosen by imagining, against the plain rule | 80 | 45% to 55% |
| **3d.** Tools chosen by imagining 20,000 games, against 2,000 | 80 | 50% to 50% |
| **3d.** 4 players: one seat chooses by imagining, the other three by the plain rule | 80 | The one seat won 42%. A quarter would be its share. |
| **3d.** 4 players: one seat chooses by the plain rule, the other three by imagining | 80 | The one seat won 24%, which is its share. |

Three things in it are worth saying in words.

- **Thinking helps up to a few thousand imagined games a turn, and not beyond.** A computer that sees 200 a turn loses to one that sees 2,000. Between a quarter of a second and a whole one, 40 games showed no difference. A second on this machine is some 1,600 imagined games on the first turn with 2 players and 230 with 6, and many more later, as the board empties. So on a desktop with 2 players the thinking time is mostly how long a person waits. With 6 players, and on a phone, which is several times slower, the 10 seconds may be what it needs.
- **Games between computers with 4 and 6 players are short:** 20 and 23 turns, against Andrei's aim of about 25 up to about 40 (Q49), which was set from the stand-ins' games. With 2 players they took 20 to 23. The computers take more nuggets a turn, by using everyone's tools.
- **The first seat wins more often with 4 and 6 players,** and the last seats hardly at all. With turns this few, the first seat often gets one turn more than the last. With 2 players it won 60% to 72% in the other rows, but 53% with the proposal as written, so there it is open.

The last two are numbers on balance, which item 5 of §1 brings to Andrei. They are from the prototype and a few dozen games each. §3g has them from the real harness and 200 games each, with starting tools the computers chose, and it is §3g that counts.

### 3f. What the proposal does not settle

- **It is tuned on 2 players.** The rule is the same for 3 to 6, and games with 4 and 6 computers were run to see that they end and how long a turn's thinking gets it (§3e). How well it plays there is for phase 4's own batches.
- **Moving first, and how long games last.** §3e has what showed up. Between stand-ins the first of 2 seats wins 55% and a game takes 24 turns. Both are numbers item 5 of §1 asks for, and nothing here changes a rule because of them.
- **Strength depends on the machine,** as GDD §11.7 already says. The matches above ran at 0.3 seconds a turn on one core of a server. How much longer a phone needs for as many games is measured on the preview.

### 3g. What the harness measured

The first numbers on balance, item 5 of §1. 200 games between computers at each number of players, on boards `game-1` to `game-200`, with everything as proposed: each computer chose its own starting tools and thought 0.3 seconds a turn, on 4 cores of a 2.3 GHz Xeon with Node 22. `pnpm computer:batch 200 --players=4 --seconds=0.3` plays such a batch, and no two give quite the same numbers, since seconds are not the same thought twice.

| | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Turns in a game | 17.1 | 16.8 | 17.9 | 18.8 | 20.1 |
| Between stand-ins ([`game-lengths.txt`](../../golden/games/game-lengths.txt)) | 24.3 | 27.4 | 30.4 | 34.0 | 36.0 |
| Rounds | 8.8 | 5.9 | 4.8 | 4.1 | 3.8 |
| Nuggets a turn | 1.6 | 2.3 | 2.7 | 3.1 | 3.4 |
| Coins at the end, the richest and the poorest player | 99, 90 | 102, 85 | 108, 85 | 111, 84 | 116, 84 |
| Won by each seat, in turn order | 59%, 50% | 42%, 37%, 29% | 31%, 28%, 30%, 21% | 21%, 30%, 29%, 23%, 14% | 25%, 35%, 22%, 15%, 9%, 7% |
| Ended by everyone passing | 7% | 2% | 2% | 3% | 1% |

A shared win counts for every seat that shares it, so a column adds up to more than 100%. With 200 games a share is known to about 7 in a hundred either way.

- **Games are short.** They take 17 to 20 turns, against Andrei's aim of about 25 with 2 players up to about 40 with 6 (Q49), which the stand-ins' games met. Computers take more nuggets a turn than stand-ins, by digging with everyone's tools. With 6 players each has fewer than four turns in a whole game.
- **The last to play win less often, and the more players the less.** With 2 to 4 players the seats before the last are level, as far as 200 games can tell, and the last wins a little less. With 6, the first two seats win 60% of the games between them and the last two 16%. In AdventureGame later seats start with more stamina. Nothing like it is in this game's design.
- **Computers sometimes share a game that nobody has played.** Whoever digs first may open the way for the others, so now and then all would rather pass, and the rules then end the game with 50 coins each. Counted on 400 boards each, only until somebody collected a nugget, it was 14 games with 2 players, 7 with 3 and 5 with 5.

**A shared win counts as its share since the first batches.** As first put to Andrei it was ½ however many shared it, which is more than the third of a chance each of three players has. That looked like the reason for the games nobody played, since of the first 200 between three computers 6 were such, and of 200 with the change 1. On 400 boards the difference is not there to rely on: with 3 players 14 such games became 7, and with 5 players 2 became 5. The share stays because it is the plainer way to count, not because it was shown to play better.

None of it changes a rule or a number of the game. They are for Andrei to rule on, one at a time.

---

## 4. The details page

`IMPLEMENTATION_PLAN.md` §2: a phase that builds screens opens with a details page. GDD §11.7 already says most of what the screens of this phase show, word for word from AdventureGame: Human and Computer on every seat, a thinking time from 1 to 60, a name and a picture chosen as a person's are, "<name> is thinking…" over a bar, the turn's buttons hidden. One thing is not said, and it is in the register as Q63.

| | Question | Recommended | If he answers otherwise |
|---|---|---|---|
| Q63 | How fast does the computer's turn play out? A person's dig happens at the tap. A computer's whole turn is known the moment it stops thinking. | One step at a time, half a second apart: each purchase, each dig, with the same "+5" over a nugget as for a person, then the end of the turn. The page does not scroll by itself to where it digs (Q56: nothing moves under a finger). The turn log has every step, as for a person. | All at once: the pause is 0. Following the dig: the board is scrolled to it before each step. Either is a line in the driver (§7.4). |

What is carried over without a question, since GDD §11.7 says it: a seat switched between Human and Computer keeps its name, its picture and its thinking time (AdventureGame's Q41); the thinking time is a number box labelled "Thinking time" with "1 to 60" beside it; while a computer is on turn the board outlines nothing and takes no taps, the market takes none, and the Menu still opens, so a game can be left.

---

## 5. Readings, and what is carried over

- **[INFERRED] "A set time per move" is a set time per turn.** GDD §11.7 gives the computer 10 seconds "per move". A move in AdventureGame is a turn, and its computer "thinks once a turn, then buys and moves". Here a turn is several digs and purchases, and nothing in it is left to chance (§2), so the computer thinks once, as its turn starts, for its whole thinking time, and then plays the turn out. The other reading, 10 seconds before every dig, would make a turn with three nuggets take a minute.
- **[INFERRED] A turn that is interrupted is thought out again.** If the page is reloaded while a computer thinks or plays its turn out, the turn is started over, as a person may start theirs over (Q51), and thought out again for its full time. (As planned, what it had already played would have stayed played. Then the screen could not have told a computer that thinks from one whose turn plays out.)
- **Carried over from AdventureGame as engineering, none of it a rule:** the tree of the computer's own decisions with no game held in it; every branch tried once before any twice; ties for "looked at most" broken by the better average and then by the order of §3a; slices of 12 ms with the page handed back between them; dice of its own, seeded from the game's market seed, so that it cannot know the market's.
- **Not carried over:** AdventureGame's cap of 250 imagined turns. It was a safety cap on games imagined to their end, and the 4 rounds of §3b end every imagined game long before. If Andrei rules that games are imagined to their end, a cap comes back as a number of his.
- **The stand-ins are not the computer.** `ai` does not use them, and the harness keeps them as they are.

---

## 6. Decisions of this plan, with reasons

These are engineering, and none is Andrei's rule or number.

1. **The search knows nothing of the game but three functions.** `search.ts` is handed what to weigh, how an imagined player steps, and how to score, and is otherwise the textbook: select by UCT, expand one branch, play out, back up. That is the plan's "separate named pieces": a ruling that changes one part of Q33 changes one file.
2. **A branch is named by its nugget, not by its digs.** The same branch can come out as different digs in different imagined games, since the market and the other players' tools differ. Within the computer's own turn nothing differs, so the turn it plays is exactly the one it looked at.
3. **The clock and the dice are arguments.** `startThinking(state, { thinkingMs, now, rng, … })`. The page passes `performance.now`. A test passes a clock it moves by hand. The harness can pass a clock that is the number of games imagined so far: "a thinking time of 2,000" is then exactly 2,000 imagined games, on any machine, and a batch of games gives the same result every time it is run. The harness can also be told to use the real clock, to measure what a second is worth.
4. **Thinking is a thing that is stepped, not a call that blocks.** `thinking.step(sliceMs)` works for one slice and says whether the time is up. The page calls it between frames. The harness calls it in a loop.
5. **Finding the cheapest runs is the search's own code, checked against the engine.** It is the inner loop, called for every imagined turn, and asking the engine dig by dig would be several times slower. So `ways.ts` works out a run's cost itself, and a test plays every run it finds on a thousand positions through `applyAction` and holds that the run is legal, collects its nugget, and costs what `ways.ts` said. The engine stays the only judge of what a move costs.
6. **The computer plays through the same door as a person.** Its actions go to the game source's `act`, one at a time, and are refused like anyone's if they are not legal. The page that shows a person's dig shows the computer's with the same code.
7. **The seats a computer plays are not the page's.** `localSeats` already says which seats the page plays for. The play screen starts to honour it: for any other seat it shows no buttons and takes no taps. Phase 6 needs exactly that for the players at other devices.
8. **What is kept gains a field that old games lack.** A kept game's seats gain `thinkingSeconds`, absent for a person. A game kept before this phase has none, which reads as "every seat a person", so no game in progress is lost when this goes live. The seats remembered for the next New game gain the same.
9. **A version of the computer is a name for its three parts and their numbers.** The harness plays any two against each other. When a part changes later, its old form can stay under its old name for as long as comparing is useful.

---

## 7. The code

### 7.1 `core`

Nothing changes. If the build finds something `ai` has to ask that `core` works out inside itself and does not hand out, it is handed out with a test, as phase 3 did, and never worked out a second time in `ai`. The one exception is decision 5.

### 7.2 `config`

- `play`, once Andrei has ruled, one row each in GDD §9's second table: `computer_nuggets_weighed` (10), `computer_run_digs_max` (4), `computer_imagined_choices` (3), `computer_rounds_ahead` (4), and whatever Q63 and §3d bring. `computer_thinking_seconds` and `search_exploration_constant` are there already.
- `engineering`: `computer_page.slice_ms` (12), and for the harness `computer_report`: the boards in a batch, and the games imagined for a turn when no thinking time is given.

Q63 brought `computer_step_seconds` (0.5). Until he ruled, the four numbers were not in `play` but in one place in `ai`, marked as not ruled on. That place is gone.

### 7.3 `packages/ai/src`

| File | What it holds |
|---|---|
| `ways.ts` | `waysToNuggets(state, digsMax)`: for every nugget that can be collected this turn, its cheapest run: the hexes in order, what each dig is paid with, and the cost. Cheapest first, then shortest, then by hex, so that the same position always gives the same list. `actionsOf(state, way)`: the purchases and digs that play it. `approach(state)`: the dig of §3a item 3, or none. |
| `weigh.ts` | §3a: the branches at a point of a turn, and how each is played. |
| `imagine.ts` | §3b: one step of an imagined player. |
| `score.ts` | §3c. |
| `search.ts` | The tree and UCT. `startThinking(state, options)` returns `{ step(sliceMs), done(), turn(), imagined() }`. Nothing in it names a nugget or a coin. |
| `turn.ts` | From the finished tree, the turn to play: the branches looked at most from the root down, as actions, until the turn ends. Where the tree runs out before the turn does, it goes on by §3b's rule without the dice (the cheapest nugget that pays, and then the end of the turn). The last action is always the end of the turn, unless the game ends first. |
| `tools.ts` | §3d: `startChoosingTools(board, seat, chosen, options)`, stepped in slices like a move. Each pair is one branch, picked by the same UCT, and the pair looked at most is taken. An imagined game starts from a first market drawn with the computer's own dice. |
| `versions.ts` | Decision 9: `versionOf(play)`, the parts of §3 with their numbers from the config. |
| `index.ts` | What the page and the harness use: `startThinking`, `startChoosingTools`, the versions. |

`ai` depends on `core` and `config` and nothing else.

### 7.4 `apps/web/src`

| File | Change |
|---|---|
| `setup/local.ts` | A seat gains `computer: boolean` and `thinkingSeconds`, kept when the seat is switched back and forth. `stillChoosing` leaves computer seats out (§3d). The seats remembered for the next New game carry both. |
| `setup/SetupScreen.tsx` | Human and Computer at the top of every seat card. For a computer, the "Thinking time" box, and the line of §3d where a person's tool buttons are. |
| `setup/start.ts` | What Start gives is no longer a whole game: the seats in their order, each with its thinking time or nothing, and the tools of the people. `choosing.ts` (new) makes it whole: the computer seats choose one after another, in slices, and then the game is made and kept. A reload during it comes back to the New game screen with its seats as they were. |
| `game/source.ts`, `game/hotseat.ts` | `localSeats` is the seats people play. A seat's info gains its thinking time. The plan had the source say who is thinking. The screen needs no such word: a computer thinks from the start of its turn until something is done in it. |
| `game/computer.ts` (new) | The driver. When the seat on turn is a computer's and nothing is running: start thinking, step it in slices between frames, then play the turn's actions through `act`, the pause of Q63 apart, then look again. It takes its clock, its "between frames" and its timer as arguments, so its test runs without a browser. `stop()` ends it when the game is left. |
| `game/kept.ts` | Decision 8. |
| `play/PlayScreen.tsx` | With a seat on turn that the page does not play: the turn bar reads "<name> is thinking…" over the bar, or "<name>’s turn" while its move plays out, with no buttons; no outlines and no taps on the board or the market. The bar fills by a CSS animation as long as the thinking time, as the notice already fades, so the screen is not drawn again for every slice. |
| `play/ChoosingScreen.tsx` (new) | Between Start and the first turn, when a computer has tools to choose: the board, the seats with the tools chosen so far, and "<name> is choosing its tools…" over the bar. |
| `pages/GamePage.tsx` | The stage between Start and the game. Starts the driver with the game and stops it with it. |

### 7.5 `tools/harness/src`

- `computer-game.ts`: plays one game between computers, each a version with a thinking time, on the counting clock or the real one. Every seat first chooses its starting tools as §3d says, in turn order, so that what is measured is what a person meets.
- `computers-report.ts`: any number of games at one number of players. It reports wins by seat, turns and rounds, how games ended and with how many nuggets left, money by seat, imagined games a turn, and the machine (its processor, cores and Node version). With two versions named, every board is played from every seating and the report is wins by version.
- `cli.ts`: `pnpm computer:batch [boards] --players=N` with `--imagined=N` or `--seconds=S`, and `--against=` the stand-ins or the computer with other numbers. `pnpm computer [seed]` prints one game turn by turn, with what the computer weighed.

---

## 8. What follows from a ruling other than the one recommended

| Part | Another ruling | What changes |
|---|---|---|
| §3a | Another number of nuggets or digs | A number in the config. |
| §3a | The computer also weighs buying for later | `weigh.ts`. It was measured weaker when every purchase is weighed, so a narrower rule would be proposed and measured first. |
| §3b | Imagined players play another way | `imagine.ts`. |
| §3b | Games are imagined to their end | A number, and the safety cap of §5 comes back. |
| §3c | Another score | `score.ts`. |
| §3d | B: the plain rule | `tools.ts` becomes a function of the board with no thinking. The pair shows on the seat on the New game screen, and the stage between Start and the first turn (§7.4) is not built. |
| §3d | C: whoever sets up chooses | Nothing in `ai`. A computer seat keeps the tool buttons a person's has, and Start waits for them. |
| Q63 | Another pace | A number, or a scroll in the driver. |

---

## 9. Tests

### 9.1 In Vitest, beside the code

- **`ways.ts`:** decision 5's check against the engine, on positions taken from stand-in games at every number of players; the cheapest run on small boards built by hand, among them a run that needs two tools for one rock, one that must buy, and one that must let a tool go; no run through a hex that is already empty or that would leave the turn's digs in two pieces.
- **`weigh.ts`, `imagine.ts`, `score.ts`:** each line of §3a to §3c as a case of its own, so that a ruling changes a test that names it.
- **`search.ts`:** with a clock moved by hand it stops within its time, however short, and `turn()` is then a string of legal actions ending the turn (item "Tests" of §1); the same position, dice and clock give the same turn; a position where one branch wins outright is found.
- **`tools.ts`:** within its time it gives two of the game's rocks; the same board, seats, dice and clock give the same pair; on a board built by hand where one pair alone reaches the nuggets, it takes that pair.
- **Games it plays against itself always end:** a batch at every number of players on the counting clock, each ending by the last nugget or by everyone passing, none running past a number of turns no real game reaches.
- **It beats the stand-ins:** a small batch on the counting clock, held to a floor well under what was measured, so that a change that breaks the computer fails a test and an unlucky seed does not.
- **The setup, the source, what is kept, the driver:** a seat switched to Computer and back; `localSeats`; an old kept game read as all people; the driver on a clock and a timer moved by hand, through a whole computer turn and into the next computer's.
- **The purity scan** goes on covering `packages/ai`.

### 9.2 What does not change

The golden game and the golden boards: no rule changes. No reference snapshot is updated in this phase.

### 9.3 In a headless browser

One more scripted game through the built page: a person against a computer with 1 second to think. The script plays the person's turns, waits out the computer's, sees "is thinking…" and no End turn button during them, and reaches the end card. And one with every seat a computer, which plays itself to the end card.

---

## 10. The order of the work

1. `ways.ts` with its tests. Nothing in it waits for a ruling.
2. `search.ts` on a toy game, with the fake clock tests. Nothing in it waits either.
3. The three parts, `turn.ts` and `tools.ts`, to the proposal or to the ruling if it has come.
4. The harness: one game, the report, one version against another. The first batch at each number of players.
5. The setup screen and what is kept.
6. The driver and the play screen, and the stage between Start and the first turn if §3d stands.
7. The scripted games in the browser. Docs: `ARCHITECTURE.md`, `README.md`, "What actually landed", and after the ruling the GDD and the register.
8. The pull request, with the first numbers on balance in its description and in a message to Andrei.

---

## 11. Not in this phase

- Moving a player on, and the computer that then plays their seat (Q44): phase 6.
- Computers in games online, and where they think there: phase 6.
- Any change to a rule or a number because of what the batches show. They are brought as proposals.
- A stronger computer than the proposal: opening books, remembering between turns, thinking on the other players' time. GDD §11.7: "the purpose of this game is fun, not the strongest and most consistent AI."

---

## 12. What could go wrong

| Risk | What is done about it |
|---|---|
| A phone thinks several times slower, and the computer is weak there at short thinking times | The harness reports imagined games a turn, and the preview is tried on a phone at 1, 10 and 60 seconds before the pull request is called ready. If 1 second gives too few games to play sensibly, that is brought to Andrei as a number, not patched. |
| A page in the background is given no frames, so a computer would stall there | The driver falls back to a timer when the page is hidden. |
| The computer is tuned to beat itself and the stand-ins, and plays oddly against a person | Andrei plays it on the preview before the merge. The harness prints any game turn by turn, with what the computer weighed, so that an odd move can be looked at. |
| With 6 players an imagined game takes 2 ms, so a 1 second computer sees a few hundred | Measured in §3e. The rule degrades to "the cheapest nugget that pays", which is the floor the imagined players themselves play at. |
| With five computers the wait before the first turn is every thinking time once (§3d) | It is said on the proposal as its cost. The bar names who is choosing, so the wait is not a blank screen. If it is too long in play, B of §3d or a shorter time for this one choice is a ruling away. |
| The tree grows large at 60 seconds | Measured: 60 seconds on the first turn are 26,000 places in the tree and 5 MB with 2 players, and 13,000 places with 6. It needs no cap. |
