# Implementation Plan

Status: **agreed on 2026-12-25.** Andrei merged it and wrote at 20:02 UTC: "alright, merged. we can start working on it according to the plan". Phases 0 to 4 are built. Andrei settled `board_width` and `board_height` on 2026-12-26 from the board page and from measured games, and changed both on 2026-12-28 on playing it: 20 across, and half as deep ([Q60](./OPEN_QUESTIONS.md#q60)). The tech stack of §3 is agreed (Q36), and the rules questions phases 1 and 2 waited for are answered (Q17, Q25, Q37 to Q40), as are most of those for the later phases (Q18, Q19, Q30 to Q32, Q34, Q35).

The design of record is [`GDD.md`](../GDD.md), and every open point is in [`OPEN_QUESTIONS.md`](./OPEN_QUESTIONS.md). This plan decides no rule and no number. Where it needs something the GDD does not say, it names the question and the phase that waits for the answer.

It follows the project's rules, and §9 shows where each one is met. The order of the phases, and most of what is in phases 5 to 7, come from how AdventureGame was built ([its plan](https://github.com/adagioburner/AdventureGame/blob/main/docs/IMPLEMENTATION_PLAN.md)), since Digdug takes that game's setup for online play, one device and computer players (GDD §11).

---

## 1. The phases at a glance

| Phase | What lands | What Andrei can look at | Waits for |
|---|---|---|---|
| [0](#phase-0-the-workspace-the-checks-and-the-preview-site) | The workspace, the config, the type check and test checks, and a preview site for every pull request | A pull request with two green checks and a link that opens on a phone | Nothing: built |
| [1](#phase-1-the-board) | The hex board and its generator, reproducible from a seed | A page that draws the board for any seed, and the numbers behind it | Nothing: built |
| [2](#phase-2-the-rules-engine-with-no-screens) | Every rule of GDD §3 to §7 as tested code, with no screens | A whole game written out turn by turn, readable on GitHub | Nothing: built |
| [3](#phase-3-the-game-on-one-device) | The first game screens: a full game on one device, people only | The game itself, on his phone | Nothing: built |
| [4](#phase-4-computer-players) | The computer player, and games it plays against itself | A game against the computer, and the first numbers on balance | Nothing: built |
| [5](#phase-5-the-server-accounts-the-game-list-and-setting-up-online) | The server, accounts, the game list, and setting up an online game | Two browsers registering, joining and starting a game | Nothing: built, to the recommended answers to Q64 to Q66 |
| [6](#phase-6-playing-online) | Online play from start to end, with the game master's controls | A full online game between two devices | Q44, phase 4 |
| [7](#phase-7-the-rest-of-the-setup) | What is left of GDD §11 | The same site, finished | Phase 6 |

Phases 0 to 3 are strictly in order. Phase 5 does not need phase 4, so the two can swap if online play matters sooner than computer opponents; phase 6 needs both.

The rules are built and tested in phase 2, before any game screen exists in phase 3. Phase 1 has one page, and it is a picture of a generated board for review, not a game screen: nothing on it can be played.

---

## 2. How every phase runs

- **One thread per phase.** Each coding thread starts on Fable 5.2 at extra-high effort, which analyses the phase and writes its detailed plan, and then switches to Opus 5.6 at extra-high effort for the coding.
- **A phase that builds screens opens with a details page.** Whatever the GDD leaves open about those screens is put to Andrei with a recommendation each, numbered so he can answer in a line, before anything is drawn. AdventureGame did the same (its Q48 and Q56). The answers go into the register and the GDD.
- **Every pull request** passes the Typecheck and Test checks, gets its own preview site, and says what Andrei should look at there.
- **Nothing is invented on the way.** A gap found while building becomes a question in the register, and the code either waits or is built so that the answer drops in.
- **A changed reference file is explained before it is updated.** The pull request says what moved and why.
- **Each finished phase is written back here** under "What actually landed", as AdventureGame's plan did, so this file stays true.

---

## 3. The tech stack: agreed (Q36)

AdventureGame's stack with one change, the board drawn as SVG and not with PixiJS. Andrei agreed it on 2026-12-25 ("36 yes"). Phase 0 moved it to [`STACK.md`](./STACK.md), which is kept up from then on.

---

## 4. The shape of the code

Phase 0 moved the layout and the five rules that hold it together to [`ARCHITECTURE.md`](./ARCHITECTURE.md), which is kept up from then on. The rules, by the numbers this plan cites them by:

1. The rules of the game live in `core` and nowhere else.
2. Randomness and time are passed in.
3. Every design number is in `config`.
4. Hosting sits behind adapters.
5. The engine does not know who is the game master or who is a computer.

---

## 5. Reviewing without installing anything

- **Every pull request gets its own preview site**, with the link posted on the pull request. **Merging to main updates the live site.** Both exist from phase 0, before there is a game: each phase adds what can be seen there.
- **How.** Cloudflare's Worker Previews, released in September 2026, give each pull request its own address and, once there is a server, its own accounts and stored games, so two open pull requests share nothing. AdventureGame predates them and uses one preview site shared by all pull requests; that is the fallback if previews stop working. Phase 0 checked that they are available on Andrei's Cloudflare account. ([Previews](https://developers.cloudflare.com/workers/previews/), [what each preview keeps to itself](https://developers.cloudflare.com/workers/previews/resources/), [the GitHub workflow](https://developers.cloudflare.com/workers/previews/automation-examples/).)
- **What it needs from Andrei:** the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets on this repository, as he set on AdventureGame's. He added both on 2026-12-25 and showed the settings page listing them; the first preview deploy, on pull request 3 the same day, proved that they work. If a deploy cannot run, the workflow says so and deploys nothing, and pages come to the thread instead.
- **Reference files read on GitHub.** A board and a whole game are committed as text, one hex row or one turn per line, so they render on a pull request's Files tab.
- **Numbers come to the thread.** When a question can only be answered by running something (how many rounds does a game last, how wide are the clusters), running it is the implementer's job and the answer is posted, with the machine it ran on where that matters.
- **Two checks, Typecheck and Test,** run on every pull request and on main. Making them required on main is a repository setting only Andrei can change.

---

## Phase 0: the workspace, the checks and the preview site

Small, and everything after it reports into it. Its detailed plan is [`plans/PHASE_0.md`](./plans/PHASE_0.md).

1. The pnpm workspace and strict TypeScript settings, with the layout of §4 as empty packages.
2. `config`: every row of GDD §9 under Andrei's names. `board_width` and `board_height` have no value yet and say so when read.
3. A seeded random number generator in `core`, and the test that keeps the clock and the system's random numbers out of `packages/`.
4. Vitest, tests beside the code they cover, and `golden/` with a README on when updating a reference file is legitimate. The first reference file is the generator's number stream, since every later one rests on it.
5. The checks: Typecheck and Test on every pull request and on main.
6. The deploy workflow of §5, proven with a placeholder page that names the commit it was built from. The site's address uses the repository's name, digdug, unless Andrei asks for another; the game's own name, Dig It Up as it stands (Q18), goes on the pages.
7. `docs/STACK.md` and `docs/ARCHITECTURE.md`, and a README that says how to look at the work.

**Waits for:** nothing. This plan is agreed and the two secrets are set.

**Done when:** a pull request shows two green checks and a preview link that opens on a phone, and merging it updates the live address.

### What actually landed

All seven items. Where it differs from the list above or from the detailed plan, or adds to them:

- **The page also lists every number of GDD §9** beside the value the code holds, so the numbers can be checked on a phone. Phase 1 folded that list away under the board page.
- **A test ties the config to the GDD.** It reads §9 out of `GDD.md` and fails when a row and the config differ.
- **The type check is four programs, not three.** With the tests in the same program as the packages, Vitest's own types let a package use Node unnoticed. The tests now have a program of their own.
- **A deploy proves itself.** The workflow opens the new address and looks for the commit it has just built before it posts the link.
- **The random number generator is AdventureGame's**, and gives the same numbers for the same seed.
- **Worker Previews work on Andrei's account**, and so do the two secrets: the first deploy, on pull request 3, came up at its own address showing that pull request's commit. The fallback was not needed.

---

## Phase 1: the board

Delivers a board that is reproducible from `(seed, config)`, and the means to judge it.

1. **The hex grid** in `core`, with flat sides up (Q17): positions, the six hexes each one touches, the straight columns, and the uneven top edge, where the top hex of every column is on the surface (GDD §2). Which columns sit half a hex lower is a setting (Q41).
2. **The board:** each hex is one of the seven rocks or a nugget (GDD §2).
3. **`generateBoard(seed, config)`** (since 2026-12-26 also given the number of players), meeting Andrei's aims as he gave them: the mix of rocks shifts with depth in the order sand, clay, ice, limestone, slate, granite, basalt (Q15, Q26, Q29); clusters typically block a quarter to half of the width and can be dug around (Q15); nuggets are about 2 to 4 hexes apart on average and touch from time to time (Q15, Q27). How clusters are grown and how the mix shifts is engineering, written up in this phase's own plan. Every knob it needs goes in the engineering part of the config, and anything that is a matter of taste is shown to Andrei as boards, not chosen for him.
4. **The measuring report:** over many seeds, each rock's share at each depth, how wide clusters are as a share of the board, how far each nugget is from its nearest neighbour, and how often two touch. It turns the aims into numbers that can be checked, and its checks become tests.
5. **The board page** on the preview site: type a seed and see that board, with the seven textures told apart by colour and by pattern (Q29), and a switch between candidate widths so Andrei can hold each on his phone, starting from the 10 across he named (Q17). Nothing on it is playable.
6. **A reference board** committed as text.

**Waits for:** phase 0.

**Andrei decides here:** `board_width`, from the candidates on his phone, 10 first; if it comes out odd, which columns sit lower ([Q41](./OPEN_QUESTIONS.md#q41)); and whether the boards and the textures look right.

**Tests:** the same seed gives the same board; every aim of item 3 holds across a batch of seeds; the reference board.

**Done when:** any seed draws its board on the preview site, the batch numbers meet the aims, and `board_width` has a number.

### What actually landed

Its detailed plan is [`plans/PHASE_1.md`](./plans/PHASE_1.md), and [`ARCHITECTURE.md`](./ARCHITECTURE.md) says how a board is made and measured. All six items are built.

**Andrei looked at the first boards on his phone on 2026-12-26,** and what he said ([register, section I](./OPEN_QUESTIONS.md#i-raised-by-building-the-board)) is built too, in the same pull request:

- 10 across, with regular hexes. The page's switches for width, first column and hex shape are gone.
- The depth depends on the number of players. The page has the number of players in place of the depth, which was 12 hexes a player until phase 2 had measured games ([Q47](./OPEN_QUESTIONS.md#q47)) and is 10 and 10 more for each player since ([Q50](./OPEN_QUESTIONS.md#q50)).
- No nuggets in the first two rows (Q45), and none closer than 3 steps to another, so that one dig never collects two (Q27).
- No cluster of 12 hexes or more (Q46). On the first boards half of the rock was in such clusters.
- Clay, limestone and basalt drawn again, without the look of bricks (Q29).

Where it differs from the plans, or adds to them:

- **The aims are met with room to spare.** Over 200 boards for 2 players: sand, clay and ice are 86.5% of the rock in the top quarter, and granite and basalt 58.5% in the bottom one; 81.4% of the rock is in clusters a quarter to half as wide as the board; nuggets are 3.0 steps from the nearest other on average, and never closer than 3. The whole report on the boards as they are now is [`golden/boards/report-20x15.txt`](../golden/boards/report-20x15.txt). The same checks hold for every number of players.
- **A hex is held as one number,** with its column and row read from it, where the detailed plan had both forms of every function.
- **The page says how many pixels a hex takes on the screen it is on.** On a phone 360 wide that is 45 by 39.
- **The seven textures can be told apart without colour,** by their patterns alone. That was looked at with Chromium's simulation of colour blindness.
- **What phase 0's page showed is still there,** folded away at the bottom: the commit, and every number, now with the code's own numbers under Andrei's.

---

## Phase 2: the rules engine, with no screens

Everything in GDD §3 to §7, as pure functions in `core`. No page, no server.

1. **The state of a game:** the board with what has been cleared, each player's money and tools, the market with its prices, whose turn it is, which tools have been used this turn, and what has been dug this turn.
2. **The actions:** dig a hex with a named tool, one's own or another player's; buy a market tool, naming the tool to get rid of when the excavator is full (the only place ¶5 has a tool got rid of); end the turn. Starting tools are given when the game is created, however players come to choose them (Q35).
3. **`applyAction(state, action, draws)`**, the one writer. It returns the new state and a list of what happened (a hex cleared, a coin paid, a nugget collected, a price dropped, a tool replaced), which the turn log and the screens will read. Market draws are passed in.
4. **Each rule, with its source:** which hexes are exposed (¶2, Q2); a tool clears one rock and works once a turn (¶2, Q1); another player's tool costs 1 coin a dig, paid to its owner, who cannot refuse and can still use it on their own turn (Q5, Q20, Q21); one turn's digging forms a connected set, counting hexes where nuggets were (the rule of 17:58); clearing a hex collects every nugget next to it for 5 coins each, along a chain (¶3, Q6, Q15, Q22); the market's prices, their drop after every turn, replacement at 0 and on purchase, with a tool that arrived during the turn keeping its 10, and every rock equally likely in a draw (¶5, Q7, Q23, Q24, Q38, Q39); buying any number of tools and using them at once (Q8); a full excavator (¶5, Q10); the ending at once on the last nugget (¶6, Q40); the ending when every player in a row does nothing at all on their turn (Q12, Q37); the most money, with tools counting for nothing, and a shared win (Q14, Q25).
5. **`legalActions(state)`:** everything the player on turn may do. The screens will offer exactly this, the computer player will choose from it, and the server will refuse anything outside it.
6. **A game written out.** A command plays a whole game on a seed, with stand-in players that follow one fixed simple rule (not the computer player of phase 4), and prints it turn by turn so every coin can be checked by hand. One such game is committed as a reference file.
7. **Whether `board_height` is right,** at each number of players. It was 12 hexes a player when this phase began ([Q47](./OPEN_QUESTIONS.md#q47)). A batch of those games reports how many rounds a game lasts at each number of players, for a range of depths, against Andrei's aim of 10 to 15 rounds (Q13). Stand-in players are not people, so this is a first look. It is measured again with the computer player in phase 4, and Andrei's own games in phase 3 will say more. If the rounds come out wrong, other depths are put to him to rule on.

**Waits for:** phase 1. The five rules points it needed (Q25, Q37 to Q40) are answered.

**Tests:** at least one per tagged statement of GDD §3 to §7, named after it, on small hand-made boards that can be read line by line. Then, over many random games: every game ends; coins are conserved (all the money in play is what the players started with, plus 5 for each nugget collected, minus what was paid to the market); the same seed, actions and draws give the same game; `applyAction` never changes the state it was given; everything `legalActions` lists is accepted, and what it does not list is refused.

**Done when:** a whole game plays from start to a winner or a shared win in a test, the written-out game reads correctly on GitHub, and the batch says how many rounds a game lasts at each number of players.

### What actually landed

Its detailed plan is [`plans/PHASE_2.md`](./plans/PHASE_2.md), and [`ARCHITECTURE.md`](./ARCHITECTURE.md) says how the rules are held and how the stand-ins play. All seven items are built.

**How long games last.** This phase began with boards 12 hexes deep for each player. Andrei saw how long games between stand-ins lasted on them, and changed both the aim and the depth on 2026-12-26 ([Q48](./OPEN_QUESTIONS.md#q48) to [Q50](./OPEN_QUESTIONS.md#q50)). The aim is now about 25 turns with 2 players, up to about 40 with 6, all players' turns together, and boards are 10 hexes deep and 10 more for each player. Over 100 games at each number of players:

| | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Hexes deep | 30 | 40 | 50 | 60 | 70 |
| Turns | 25.1 | 29.0 | 32.7 | 34.8 | 37.9 |
| Rounds | 12.8 | 10.0 | 8.5 | 7.4 | 6.8 |

The whole report is [`golden/games/game-lengths.txt`](../golden/games/game-lengths.txt). It moved a little in phase 3, with the rule that a bought tool's place on the market stays empty until the next turn.

**The written-out game** is [`golden/games/digdug-2-players.txt`](../golden/games/digdug-2-players.txt). It was also checked from start to end by a separate program that shares no code with the engine: every dig, coin, price and the board at the end agreed.

**Nothing in the rules was missing.** Ten points had to be read one way or another before they could be code. They are in GDD §2, §4, §6 and §7, marked `[INFERRED]`, for Andrei to strike. The one that may surprise is that a full excavator does not limit how many tools a player buys and uses in a turn, since a tool bought in place of a used one is new (§6).

Where it differs from the plans, or adds to them:

- **Stand-ins use each other's tools wherever it pays.** For a while there was a second kind that never did, which showed that the length of a game depends on it. Andrei: "The idea of the game is that players share tools, so counting without sharing serves little purpose" (Q50).
- **A dig names only its hex.** Item 2 had the player name the tool. Since 2026-12-26 the rules pick it: the player's own first, then that of the next player in turn order (GDD §4). The stand-ins had always dug that way, so the written-out game and the report are as they were.
- **Games are measured in turns,** since Andrei's aim is in turns. `pnpm game:batch --depths` takes depths in hexes.
- **A stand-in that has collected nothing yet this turn buys its way to a nugget even at a loss.** The detailed plan had left that out, and without it games between the kind that never shared lasted about 19 rounds, not 14.
- **A stand-in with a full excavator still buys,** and never gets rid of a tool it is about to use. The detailed plan had it buy for a run only while there was room.
- **Every statement of GDD §3 to §7 is tied to its tests** (`GDD_RULES`). A rule that changes in the GDD fails the Test check until its tests have been looked at.
- **Finding the hexes a hex touches is faster** than phase 1 left it, with the same results. The rules ask it all the time, and batches of games were slow without it.

---

## Phase 3: the game on one device

The first game screens: a whole game on one device, 2 to 6 people passing it round (GDD §11.6). Computers come in phase 4.

It opens with the details page of §2. Among the things that page will ask, none of which is decided here: whether a dig is final the moment it is tapped or can be taken back until the turn ends, and what the turn log says. The page was put to Andrei on 2026-12-26 as Q43 and Q51 to Q59 ([register, section K](./OPEN_QUESTIONS.md#k-the-details-of-the-first-game-screens)), and the phase's detailed plan is [`plans/PHASE_3.md`](./plans/PHASE_3.md).

1. **New game:** the seats, each with its name, its excavator picture (Q30) and its starting tools, set with the board in view (Q35); the board by its seed with a preview; and "Shuffle seats" (GDD §11.1, §11.2).
2. **The play screen**, phone first, since a phone held upright is the measure the board was sized for (Q13): the board with the exposed hexes marked; for a hex, whose tool clears it and what that costs, since nobody chooses the tool (GDD §4); the market and its prices; every player's money and tools, open to all (Q34); whose turn it is, with that player's name and picture shown prominently; ending the turn; the turn log.
3. **The end:** the winner or the shared win, and everyone's money.
4. **The page works nothing out for itself.** What can be tapped comes from `legalActions`, and what happened comes from `applyAction`.
5. **The game survives a reload:** it is kept in that browser as its seed and actions and replayed (GDD §11.6).
6. **One screen for both kinds of game.** The play screen takes its game from a source: here, the engine in the page; from phase 6, the server. Online play then adds no second screen.

**Waits for:** nothing. Andrei answered the details page on 2026-12-26 at 14:11 UTC. The page carries the name as it stands, Dig It Up (Q18).

**Tests:** the screen's logic against the engine; a scripted game played through the built page in a headless browser, start to end, as part of the Test check.

**Done when:** Andrei can play a whole game on his phone from the preview link, and every number on the screen came out of `core`.

### What actually landed

All six items, by the detailed plan, [`plans/PHASE_3.md`](./plans/PHASE_3.md), as Andrei's answers changed it. [`ARCHITECTURE.md`](./ARCHITECTURE.md#web-the-game-on-one-device) says how the pages are laid out. The site's address now opens the game, and the board page is at `?page=board`.

**Two answers changed the rules** ([Q51](./OPEN_QUESTIONS.md#q51)). A turn can be started over until it ends, and the tool that takes the place of one just bought is not shown until the next turn. So the market's tools are now all drawn as a turn ends, and a turn has at most the five purchases that were there when it began. Both reference files of games moved with it. In the written-out game a tool comes in at the end of the turn; on turn 18, where one was bought and another reached 0, the two draws changed places; and on turn 26 Ben can no longer buy the granite tool that his own purchase had just brought in, so the game ends a turn later, and Ben wins it. Over 100 games at each number of players:

| | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Turns before | 25.1 | 29.0 | 32.7 | 34.8 | 37.9 |
| Turns with that rule | 25.3 | 29.3 | 33.2 | 35.4 | 38.0 |

That is still Andrei's aim of about 25 up to about 40 (Q49).

Where it differs from the detailed plan, or adds to it:

- **Everything on the play screen scrolls** ([Q56](./OPEN_QUESTIONS.md#q56)). The plan had bars that stay at the top and the bottom. The buttons for the turn are now both above the board and below it.
- **A tap digs, and the outlines say what it costs** ([Q51](./OPEN_QUESTIONS.md#q51), [Q55](./OPEN_QUESTIONS.md#q55)). The plan had a Dig button, a line about the tapped hex and a row of what each rock costs. They were built, and Andrei found them too much on 2026-12-27. Now a tap digs or buys at once, and every hex that can be dug is outlined, in white if it is free and in orange if it costs a coin.
- **The board is wider, and scrolls and zooms** ([Q60](./OPEN_QUESTIONS.md#q60)), which Andrei asked for on 2026-12-28 on playing it. It is 20 across and half as deep, so it has as many hexes as before, and games between stand-ins last 24.5 turns with 2 players, up to 36.9 with 6. One finger scrolls the whole screen both ways, and two zoom the board. Tests on the built pages do both with fingers, and with a finger that is no longer there.
- **The tools left for the turn stand beside the board** ([Q61](./OPEN_QUESTIONS.md#q61)), large and in the player's colour, which Andrei asked for on 2026-12-28 on playing it. The plan had them only on the player's card. Since 2026-12-29 everyone else's are there too, under the player's own, with what they cost.
- **The market never has two tools for the same rock** ([Q62](./OPEN_QUESTIONS.md#q62)), since 2026-12-29. Andrei's trial games came to a point where no tool there was would help. The game report now counts how often games between stand-ins do: 26% of those for 2 players before the change, and 5% since. They last about as long as before.
- **What is kept is the start and the actions,** without the first market: the market's seed gives it.
- **The scripted game also starts a turn over,** and tries the questions before a pass and before New game.
- **The browser of the Test check is fetched on every run,** and not cached.
- **The largest board redraws in under a tenth of a second** after a tap or a dig, all 700 hexes of it, on a browser slowed down six times to stand for a phone.

---

## Phase 4: computer players

It opens with the proposal for [Q33](./OPEN_QUESTIONS.md#q33): what the search weighs on a turn, how it plays out the games it imagines, how it scores them, and who chooses a computer seat's starting tools. The proposal was put to Andrei on 2026-12-29, with one question on the screens, [Q63](./OPEN_QUESTIONS.md#q63), and he took both as built on 2026-12-31. It is §3 of the phase's detailed plan, [`plans/PHASE_4.md`](./plans/PHASE_4.md), with everything that was measured for it.

1. **The search** in `ai`: MCTS with the standard defaults, thinking for a number of seconds (GDD §11.7). The three parts Q33 settles are separate named pieces, so one can be changed without touching the others.
2. **Computer seats on the setup screen:** Human and Computer on every seat, and a thinking time of 1 to 60 seconds for each computer (GDD §11.2, §11.7).
3. **The computer's turn on screen:** "<name> is thinking…" over a filling bar, then its move played out as a person's is (GDD §11.7). It thinks in short slices so the page never freezes.
4. **Games it plays against itself,** in the harness: any number of games, reporting wins by seat, rounds, money, and the machine they ran on, since thinking time in seconds makes results depend on the machine. And one version against another, to tell whether a change made it stronger.
5. **The first numbers on balance,** brought to Andrei as proposals he rules on one at a time: how long games last against the aim ([Q49](./OPEN_QUESTIONS.md#q49)), whether moving first is an advantage, and how often a game ends by everyone passing.

**Tests:** with a fake clock, the search stops within its time and returns a legal action; games it plays against itself always end.

**Done when:** a person can play against one to five computers on the preview site, and a batch of games between computers all end.

### What actually landed

All five items, by the detailed plan, [`plans/PHASE_4.md`](./plans/PHASE_4.md), on pull request 11. They were built to the proposal for [Q33](./OPEN_QUESTIONS.md#q33) and [Q63](./OPEN_QUESTIONS.md#q63) so that Andrei could play against the computer before ruling. He did on 2026-12-31: "the computer players are strong enough for now, let us finish that pr and keep moving forward. We can work on improving them later". The proposal is now GDD §11.7, and its numbers are in GDD §9 and the config. [`ARCHITECTURE.md`](./ARCHITECTURE.md#ai-the-computer-player) says how the computer is put together. The numbers on balance are in [§3g of the detailed plan](./plans/PHASE_4.md#3g-what-the-harness-measured).

Where it differs from the detailed plan, or adds to it:

- **A shared win counts as its share** in the games a computer imagines, a third among three, and not always as a half. It makes no clear difference to how they play.
- **The computers choose their tools on a page of their own,** between Start and the first turn, with a Back button to New game.
- **A turn cut in two by a reload is started over** and thought out again. The plan had the computer go on from where it stood.
- **The "+5" over a nugget stays its full time** when the next step comes before it has faded, for a person too.
- **The report gives the imagined games of the first turn apart from the average.** Imagined games get shorter as the board empties, and the average hid how few a computer gets when it has most to think about.

---

## Phase 5: the server, accounts, the game list and setting up online

GDD §11.2, §11.3 and §11.8.

Its detailed plan is [`plans/PHASE_5.md`](./plans/PHASE_5.md), written on 2026-12-31. Its details page is three questions, [Q64](./OPEN_QUESTIONS.md#q64) to [Q66](./OPEN_QUESTIONS.md#q66), put to Andrei the same day; it is built to the recommendations until he answers. One thing moves here from phase 6: a game that has not started is cancelled when its time runs out, and deleted 7 days later, so that abandoned setups do not stay on the lists.

1. **`protocol` and `session`:** the messages, and setting up a game as pure functions: the number of players, asking to join, accepting and declining, names, Human and Computer seats, the lifetime, renaming, cancelling, and every race detected and told (GDD §11.2).
2. **The server:** one Worker serving the pages and the account endpoints; one Durable Object for the accounts and the game list; one for each game.
3. **Accounts:** username and password behind one port, so stronger security can replace it (GDD §11.3).
4. **The game list:** "Your games" and "Open games", and the one New game button.
5. **The one setup screen** with its "Play online" switch (GDD §11.2), on the screens of phase 3.
6. **Starting:** the game master's page makes the board and sends it, the server refuses one made with other rules than its own, and computers take the empty seats (GDD §11.8).

**Tests:** `session` on in-memory ports; the server in Cloudflare's local runtime, driven from tests.

**Done when:** two browsers can register, see the same list, and one creates a game the other joins and is accepted into, up to the game master starting it. Each pull request's preview has its own accounts and games.

### What actually landed

All six items, by the detailed plan, [`plans/PHASE_5.md`](./plans/PHASE_5.md), on pull request 13. The online pages are at `?page=online` ([Q64](./OPEN_QUESTIONS.md#q64)). [`ARCHITECTURE.md`](./ARCHITECTURE.md#online-the-messages-the-rules-of-setting-up-and-the-server) says how it is put together. The readings of the plan's §4 are in GDD §11, marked `[INFERRED]`.

Where it differs from the detailed plan, or adds to it:

- **A cancelled game leaves every list at once.** GDD §11.4 said in one line that it stays in "Your games" for 7 days, and §11.2 that cancelling takes it off the list. AdventureGame does the second and keeps only the data for 7 days, and so does this.
- **Messages do not name their game,** since each game has a socket of its own.
- **Chosen tools carry the board they are for,** its seed and its number of players, so that tools sent as the board changes never land on another one.
- **The stamp of the rules is a short hash,** and a setup from before an update of the site has its tools chosen again, since its seed may give another board.
- **What a page has sent shows at once,** before the server's answer, so that two quick taps on tools add up. The server's word replaces it.
- **What is typed is sent when the typing rests,** after 0.7 seconds, or when the box is left.
- **The game list also has the games you wait to be let into,** so that a request can be found again.
- **Only people in a game are sent it once it has started.** Anyone else reads that it started without them.
- **The account rules are tested on Node's own SQLite,** beside the test of the whole Worker.
- **The browser tests are served by the Worker itself,** in Cloudflare's local runtime.

---

## Phase 6: playing online

GDD §11.4 and §11.5.

1. **The server plays every turn** through `core`, with market draws from its own unpredictable source, and stores each change as a numbered record that replays exactly. A page opens a game from its records.
2. **Coming back:** reconnecting, "Away", the turn log across turns missed, "Your turn" in the tab and in "Your games", one person on several devices.
3. **Computer turns:** the game master's page thinks for the computer on turn and sends its move. With the game master away the game waits, and says so.
4. **Resigning,** with the computer taking the seat.
5. **The game master's controls:** move a player on, which has the computer make that turn's move for them (Q31, with Q44 for the details); resign the player on turn; add a day; end the game.
6. **The game's message board,** with the game master's delete.
7. **Lifetime:** the end by time, and deleting games 7 days after they close. Each game sets its own alarm, so no scheduled job runs.

Nobody plans out of turn (Q32), so the play screen is the same on one device and online.

**Waits for:** [Q44](./OPEN_QUESTIONS.md#q44), which goes on this phase's details page, and phase 4: for the computer seats, and because moving a player on needs the computer player.

**Done when:** a whole online game is played from two browsers, survives a reload on both, has a computer seat, the game master can move a stalling player on, and a game ends when its time runs out.

---

## Phase 7: the rest of the setup

What GDD §11 decides and phases 5 and 6 leave.

1. **The game master switching a seat** between a person and the computer during a game, and handing a resigned seat back (GDD §11.5). Decided in AdventureGame and not yet built there.
2. **The computer thinking off the page's main thread** where the browser allows it.
3. **The message board on the game list page,** with its two checks and the moderator's tools (GDD §11.3).

**Done when:** every statement of GDD §11 is built or has an open question against it.

---

## 6. Not in any phase

Named so the plan is not read as having forgotten them. None is part of the game as decided, so none is planned.

- The possible additional rules: excavators of different size, and lava hexes. Andrei left both out until the basic game works (GDD §8, Q19).
- Hiding far parts of the board (Q4), and a cap on purchases in a turn (Q8). Andrei named both as things that may come later.
- Watching a game without playing, playing a finished game back, rankings, other languages, passing the game master's role on, and resetting a forgotten password.
- A rule book for players. AdventureGame has one; nothing says whether Digdug gets one.

---

## 7. What Andrei is asked now

**How the market feels, now that it never has two tools for the same rock** ([Q62](./OPEN_QUESTIONS.md#q62)). Andrei took it on 2026-12-29 to try, and wondered whether it leaves the market too little luck.

**What Andrei makes of the first playable game,** on a phone: the eight excavators, which are first drafts (Q43), how long a real game lasts, and anything in the way of playing it. And whether the changed boards look right, the redrawn textures included.

And one thing is his to do when he likes: make the Typecheck and Test checks required on main, in the repository's settings (§5).

The plan was agreed on 2026-12-25 by merging its pull request. The stack (Q36), the way the hexes point (Q17) and the five rules points of phase 2 (Q25, Q37 to Q40) were answered on 2026-12-25, and the two Cloudflare secrets were added the same day (§5).

**What the games between computers show** ([§3g of the phase 4 plan](./plans/PHASE_4.md#3g-what-the-harness-measured)): they are shorter than the aim of [Q49](./OPEN_QUESTIONS.md#q49), the last seats win less often, and a few in a hundred end by everyone passing. Andrei has had the numbers since 2026-12-29. Nothing changes unless he wants it to, and making the computer stronger is for later, at his word.

**Three details of setting up a game online** ([Q64](./OPEN_QUESTIONS.md#q64) to [Q66](./OPEN_QUESTIONS.md#q66)), put on 2026-12-31 with a recommendation each, and built as recommended: what the site's address opens while online games cannot yet be played, what the game master can do about someone who was accepted and has not chosen their tools, and what happens to chosen tools when the game master changes the board.

One more question waits for its phase: the details of moving a player on (Q44), in phase 6.

---

## 8. Sources

- Andrei's message of 2026-12-25 at 18:57 UTC, kept in GDD §12.
- `adagioburner/AdventureGame` at commit `4012534`: `GDD.md`, `docs/STACK.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/OPEN_QUESTIONS.md`, and its two workflows.
- Cloudflare's documentation of Worker Previews, read on 2026-12-25 (linked in §5). Phase 0 proves it in practice.

---

## 9. Where each of the project's rules is met

| Rule | Where |
|---|---|
| The GDD is the single source of truth; gaps become questions | This plan decides no rule or number; §2; the "Waits for" line of each phase |
| Every GDD statement records its source; questions are logged in the register | GDD §11 and the register, updated in the same pull request as this plan |
| One shared, pure engine for the client, server, computer player and tools | §4, rule 1; phase 2 |
| Randomness and time are passed in; boards and games replay from a seed | §4, rule 2; phases 1 and 2 |
| Every design number in the config | §4, rule 3; phase 0 |
| Hosting swappable behind adapters | §4, rule 4; phase 5 |
| The stack is chosen once the rules are known | [`STACK.md`](./STACK.md), agreed as Q36 |
| A phased plan agreed first; rules built and tested before any screens | This file; phases 2 and 3 |
| Type checks and tests on every pull request; a changed reference file explained | §2, §5; phase 0 |
| Review without installing anything; previews for pull requests, main goes live | §5; phase 0 |
| Fable 5.2 plans, Opus 5.6 codes, both at extra-high effort | §2 |
