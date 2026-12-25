# Implementation Plan

Status: **proposed on 2026-12-25, not agreed.** No code exists. Coding starts only once Andrei has agreed this plan. The tech stack of §3 is agreed (Q36), and the rules questions phases 1 and 2 waited for are answered (Q17, Q25, Q37 to Q40), as are most of those for the later phases (Q18, Q19, Q30 to Q32, Q34, Q35).

The design of record is [`GDD.md`](../GDD.md), and every open point is in [`OPEN_QUESTIONS.md`](./OPEN_QUESTIONS.md). This plan decides no rule and no number. Where it needs something the GDD does not say, it names the question and the phase that waits for the answer.

It follows the project's rules, and §9 shows where each one is met. The order of the phases, and most of what is in phases 5 to 7, come from how AdventureGame was built ([its plan](https://github.com/adagioburner/AdventureGame/blob/main/docs/IMPLEMENTATION_PLAN.md)), since Digdug takes that game's setup for online play, one device and computer players (GDD §11).

---

## 1. The phases at a glance

| Phase | What lands | What Andrei can look at | Waits for |
|---|---|---|---|
| [0](#phase-0-the-workspace-the-checks-and-the-preview-site) | The workspace, the config, the type check and test checks, and a preview site for every pull request | A pull request with two green checks and a link that opens on a phone | This plan agreed |
| [1](#phase-1-the-board) | The hex board and its generator, reproducible from a seed | A page that draws the board for any seed, and the numbers behind it | Phase 0 |
| [2](#phase-2-the-rules-engine-with-no-screens) | Every rule of GDD §3 to §7 as tested code, with no screens | A whole game written out turn by turn, readable on GitHub | Phase 1 |
| [3](#phase-3-the-game-on-one-device) | The first game screens: a full game on one device, people only | The game itself, on his phone | Q43 |
| [4](#phase-4-computer-players) | The computer player, and games it plays against itself | A game against the computer, and the first numbers on balance | Q33, as a proposal |
| [5](#phase-5-the-server-accounts-the-game-list-and-setting-up-online) | The server, accounts, the game list, and setting up an online game | Two browsers registering, joining and starting a game | Phase 3 |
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

The project's rules leave the stack open until the game's rules are known. They are now. GDD §11.8 fixes the hosting, and Andrei agreed the rest on 2026-12-25 ("36 yes"): AdventureGame's stack with one change.

| Choice | Decision | Why |
|---|---|---|
| Language | TypeScript everywhere, strict settings | One rules engine is then the same code in the page, on the server, in the computer player and in the tools. What a page offers a player to tap is the very check the server will make. |
| Workspace | pnpm, with `packages/`, `apps/` and `tools/` | As AdventureGame. The lockfile pins every tool, so a pull request and Andrei's preview run the same code. |
| Tests | Vitest, with committed reference files in `golden/` | As AdventureGame. A board or a game is an exact function of its seed, so a committed copy is the cheapest alarm there is. |
| Pages | Vite and React | As AdventureGame. Setup screens, lists and panels are ordinary forms. |
| The board on screen | **SVG, not PixiJS** | See below. |
| Online games | Cloudflare Workers and Durable Objects, behind adapters | Decided: GDD §11.8. |

**Why SVG for the board.** AdventureGame draws about 240 map spaces with layered art under constant panning and zooming, which is what PixiJS is for. It came at a price: that repository carries a patch to the library for a lost graphics context, and a special import so that it runs under a strict security policy. Digdug's board is a few hundred hexes that change one at a time:

- a tall board scrolls with the phone's own scrolling, so there is no camera to write;
- each hex is its own element, so tapping one needs no hit-testing code, and tests can find a hex by its position;
- the seven textures are SVG patterns, colour plus pattern (Q29), kept as text in the repository;
- it stays sharp at any zoom.

The board sits behind one component, so it can be redrawn on a canvas later if a phone ever struggles.

---

## 4. The shape of the code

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

Five rules hold it together. Each comes from the project's rules.

1. **The rules of the game live in `core` and nowhere else.** The pages, the server, the computer player and the tools all import it. A page and the server disagreeing about a move is then a bug, never a difference of opinion.
2. **Randomness and time are passed in.** Nothing in `packages/` calls the clock or the system's random numbers; a test scans the source to keep it so. A board comes from `(seed, config)`, and a game replays exactly from its seed, its actions and the market draws recorded with them.
3. **Every design number is in `config`.** A number Andrei has not given has no default: reading it fails and names its question. Numbers that are only engineering (the generator's inner knobs, for one) are kept in a separate part, so what Andrei specified and what the code added cannot be confused.
4. **Hosting sits behind adapters.** `session` imports no network, storage or timer. It reaches them through a few named ports, its tests run on in-memory ones, and Durable Objects are one set of adapters in `apps/server`.
5. **The engine does not know who is the game master or who is a computer.** Authority belongs to `session`; the engine only plays actions.

Phase 0 moves §3 and §4 into `docs/STACK.md` and `docs/ARCHITECTURE.md` as agreed, and those two are kept up from then on.

---

## 5. Reviewing without installing anything

- **Every pull request gets its own preview site**, with the link posted on the pull request. **Merging to main updates the live site.** Both exist from phase 0, before there is a game: each phase adds what can be seen there.
- **How.** Cloudflare's Worker Previews, released in September 2026, give each pull request its own address and, once there is a server, its own accounts and stored games, so two open pull requests share nothing. AdventureGame predates them and uses one preview site shared by all pull requests; that is the fallback if previews are not available on Andrei's Cloudflare plan, which phase 0 checks. ([Previews](https://developers.cloudflare.com/workers/previews/), [what each preview keeps to itself](https://developers.cloudflare.com/workers/previews/resources/), [the GitHub workflow](https://developers.cloudflare.com/workers/previews/automation-examples/).)
- **What it needs from Andrei:** the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets on this repository, as he set on AdventureGame's. He added both on 2026-12-25 and showed the settings page listing them; that they work is proven by the first preview deploy, in phase 0. If a deploy cannot run, the workflow says so and deploys nothing, and pages come to the thread instead.
- **Reference files read on GitHub.** A board and a whole game are committed as text, one hex row or one turn per line, so they render on a pull request's Files tab.
- **Numbers come to the thread.** When a question can only be answered by running something (how many rounds does a game last, how wide are the clusters), running it is the implementer's job and the answer is posted, with the machine it ran on where that matters.
- **Two checks, Typecheck and Test,** run on every pull request and on main. Making them required on main is a repository setting only Andrei can change.

---

## Phase 0: the workspace, the checks and the preview site

Small, and everything after it reports into it.

1. The pnpm workspace and strict TypeScript settings, with the layout of §4 as empty packages.
2. `config`: every row of GDD §9 under Andrei's names. `board_width` and `board_height` have no value yet and say so when read.
3. A seeded random number generator in `core`, and the test that keeps the clock and the system's random numbers out of `packages/`.
4. Vitest, tests beside the code they cover, and `golden/` with a README on when updating a reference file is legitimate. The first reference file is the generator's number stream, since every later one rests on it.
5. The checks: Typecheck and Test on every pull request and on main.
6. The deploy workflow of §5, proven with a placeholder page that names the commit it was built from. The site's address uses the repository's name, digdug, unless Andrei asks for another; the game's own name, Dig It Up as it stands (Q18), goes on the pages.
7. `docs/STACK.md` and `docs/ARCHITECTURE.md`, and a README that says how to look at the work.

**Waits for:** this plan agreed. The two secrets are set.

**Done when:** a pull request shows two green checks and a preview link that opens on a phone, and merging it updates the live address.

---

## Phase 1: the board

Delivers a board that is reproducible from `(seed, config)`, and the means to judge it.

1. **The hex grid** in `core`, with flat sides up (Q17): positions, the six hexes each one touches, the straight columns, and the uneven top edge, where the top hex of every column is on the surface (GDD §2). Which columns sit half a hex lower is a setting (Q41).
2. **The board:** each hex is one of the seven rocks or a nugget (GDD §2).
3. **`generateBoard(seed, config)`**, meeting Andrei's aims as he gave them: the mix of rocks shifts with depth in the order sand, clay, ice, limestone, slate, granite, basalt (Q15, Q26, Q29); clusters typically block a quarter to half of the width and can be dug around (Q15); nuggets are about 2 to 4 hexes apart on average and touch from time to time (Q15, Q27). How clusters are grown and how the mix shifts is engineering, written up in this phase's own plan. Every knob it needs goes in the engineering part of the config, and anything that is a matter of taste is shown to Andrei as boards, not chosen for him.
4. **The measuring report:** over many seeds, each rock's share at each depth, how wide clusters are as a share of the board, how far each nugget is from its nearest neighbour, and how often two touch. It turns the aims into numbers that can be checked, and its checks become tests.
5. **The board page** on the preview site: type a seed and see that board, with the seven textures told apart by colour and by pattern (Q29), and a switch between candidate widths so Andrei can hold each on his phone, starting from the 10 across he named (Q17). Nothing on it is playable.
6. **A reference board** committed as text.

**Waits for:** phase 0.

**Andrei decides here:** `board_width`, from the candidates on his phone, 10 first; if it comes out odd, which columns sit lower ([Q41](./OPEN_QUESTIONS.md#q41)); and whether the boards and the textures look right.

**Tests:** the same seed gives the same board; every aim of item 3 holds across a batch of seeds; the reference board.

**Done when:** any seed draws its board on the preview site, the batch numbers meet the aims, and `board_width` has a number.

---

## Phase 2: the rules engine, with no screens

Everything in GDD §3 to §7, as pure functions in `core`. No page, no server.

1. **The state of a game:** the board with what has been cleared, each player's money and tools, the market with its prices, whose turn it is, which tools have been used this turn, and what has been dug this turn.
2. **The actions:** dig a hex with a named tool, one's own or another player's; buy a market tool, naming the tool to get rid of when the excavator is full (the only place ¶5 has a tool got rid of); end the turn. Starting tools are given when the game is created, however players come to choose them (Q35).
3. **`applyAction(state, action, draws)`**, the one writer. It returns the new state and a list of what happened (a hex cleared, a coin paid, a nugget collected, a price dropped, a tool replaced), which the turn log and the screens will read. Market draws are passed in.
4. **Each rule, with its source:** which hexes are exposed (¶2, Q2); a tool clears one rock and works once a turn (¶2, Q1); another player's tool costs 1 coin a dig, paid to its owner, who cannot refuse and can still use it on their own turn (Q5, Q20, Q21); one turn's digging forms a connected set, counting hexes where nuggets were (the rule of 17:58); clearing a hex collects every nugget next to it for 5 coins each, along a chain (¶3, Q6, Q15, Q22); the market's prices, their drop after every turn, replacement at 0 and on purchase, with a tool that arrived during the turn keeping its 10, and every rock equally likely in a draw (¶5, Q7, Q23, Q24, Q38, Q39); buying any number of tools and using them at once (Q8); a full excavator (¶5, Q10); the ending at once on the last nugget (¶6, Q40); the ending when every player in a row does nothing at all on their turn (Q12, Q37); the most money, with tools counting for nothing, and a shared win (Q14, Q25).
5. **`legalActions(state)`:** everything the player on turn may do. The screens will offer exactly this, the computer player will choose from it, and the server will refuse anything outside it.
6. **A game written out.** A command plays a whole game on a seed, with stand-in players that follow one fixed simple rule (not the computer player of phase 4), and prints it turn by turn so every coin can be checked by hand. One such game is committed as a reference file.
7. **A first number for `board_height`.** A batch of those games reports how many rounds a game lasts at each number of players, for a range of depths, against Andrei's aim of 10 to 15 rounds (Q13). Stand-in players are not people, so this is a first value to try. It is measured again with the computer player in phase 4, and Andrei's own games in phase 3 will say more. Whether one depth suits every number of players is put to him with these numbers.

**Waits for:** phase 1. The five rules points it needed (Q25, Q37 to Q40) are answered.

**Tests:** at least one per tagged statement of GDD §3 to §7, named after it, on small hand-made boards that can be read line by line. Then, over many random games: every game ends; coins are conserved (all the money in play is what the players started with, plus 5 for each nugget collected, minus what was paid to the market); the same seed, actions and draws give the same game; `applyAction` never changes the state it was given; everything `legalActions` lists is accepted, and what it does not list is refused.

**Done when:** a whole game plays from start to a winner or a shared win in a test, the written-out game reads correctly on GitHub, and the batch gives a depth to propose.

---

## Phase 3: the game on one device

The first game screens: a whole game on one device, 2 to 6 people passing it round (GDD §11.6). Computers come in phase 4.

It opens with the details page of §2. Among the things that page will ask, none of which is decided here: whether a dig is final the moment it is tapped or can be taken back until the turn ends; how a player chooses between tools that could clear the same hex; and what the turn log says.

1. **New game:** the seats, each with its name, its excavator picture (Q30) and its starting tool, set with the board in view (Q35); the board by its seed with a preview; and "Shuffle seats" (GDD §11.1, §11.2).
2. **The play screen**, phone first, since a phone held upright is the measure the board was sized for (Q13): the board with the exposed hexes marked; for a hex, the tools that can clear it and what each costs; the market and its prices; every player's money and tools, open to all (Q34); whose turn it is, with that player's name and picture shown prominently; ending the turn; the turn log.
3. **The end:** the winner or the shared win, and everyone's money.
4. **The page works nothing out for itself.** What can be tapped comes from `legalActions`, and what happened comes from `applyAction`.
5. **The game survives a reload:** it is kept in that browser as its seed and actions and replayed (GDD §11.6).
6. **One screen for both kinds of game.** The play screen takes its game from a source: here, the engine in the page; from phase 6, the server. Online play then adds no second screen.

**Waits for:** [Q43](./OPEN_QUESTIONS.md#q43), the excavator pictures, which goes on this phase's details page. The page carries the name as it stands, Dig It Up (Q18).

**Tests:** the screen's logic against the engine; a scripted game played through the built page in a headless browser, start to end, as part of the Test check.

**Done when:** Andrei can play a whole game on his phone from the preview link, and every number on the screen came out of `core`.

---

## Phase 4: computer players

It opens with the proposal for [Q33](./OPEN_QUESTIONS.md#q33): what the search weighs on a turn, how it plays out the games it imagines, how it scores them, and who chooses a computer seat's starting tool. Andrei rules on it before it is built.

1. **The search** in `ai`: MCTS with the standard defaults, thinking for a number of seconds (GDD §11.7). The three parts Q33 settles are separate named pieces, so one can be changed without touching the others.
2. **Computer seats on the setup screen:** Human and Computer on every seat, and a thinking time of 1 to 60 seconds for each computer (GDD §11.2, §11.7).
3. **The computer's turn on screen:** "<name> is thinking…" over a filling bar, then its move played out as a person's is (GDD §11.7). It thinks in short slices so the page never freezes.
4. **Games it plays against itself,** in the harness: any number of games, reporting wins by seat, rounds, money, and the machine they ran on, since thinking time in seconds makes results depend on the machine. And one version against another, to tell whether a change made it stronger.
5. **The first numbers on balance,** brought to Andrei as proposals he rules on one at a time: how long games last against the aim of 10 to 15 rounds, whether moving first is an advantage, and how often a game ends by everyone passing.

**Tests:** with a fake clock, the search stops within its time and returns a legal action; games it plays against itself always end.

**Done when:** a person can play against one to five computers on the preview site, and a batch of games between computers all end.

---

## Phase 5: the server, accounts, the game list and setting up online

GDD §11.2, §11.3 and §11.8.

1. **`protocol` and `session`:** the messages, and setting up a game as pure functions: the number of players, asking to join, accepting and declining, names, Human and Computer seats, the lifetime, renaming, cancelling, and every race detected and told (GDD §11.2).
2. **The server:** one Worker serving the pages and the account endpoints; one Durable Object for the accounts and the game list; one for each game.
3. **Accounts:** username and password behind one port, so stronger security can replace it (GDD §11.3).
4. **The game list:** "Your games" and "Open games", and the one New game button.
5. **The one setup screen** with its "Play online" switch (GDD §11.2), on the screens of phase 3.
6. **Starting:** the game master's page makes the board and sends it, the server refuses one made with other rules than its own, and computers take the empty seats (GDD §11.8).

**Tests:** `session` on in-memory ports; the server in Cloudflare's local runtime, driven from tests.

**Done when:** two browsers can register, see the same list, and one creates a game the other joins and is accepted into, up to the game master starting it. Each pull request's preview has its own accounts and games.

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

To start phase 0:

1. Agree this plan, or say what to change. Merging its pull request is taken as agreeing it.

Nothing else is needed for phases 0 to 2. The stack (Q36), the way the hexes point (Q17) and the five rules points of phase 2 (Q25, Q37 to Q40) were answered on 2026-12-25, and the two Cloudflare secrets were added the same day (§5).

Four questions are open, and each waits for its phase: which columns sit lower (Q41), the excavator pictures (Q43), how the computer chooses its move (Q33), and the details of moving a player on (Q44).

The register's first table says which phase needs which.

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
| The stack is chosen once the rules are known | §3, agreed as Q36 |
| A phased plan agreed first; rules built and tested before any screens | This file; phases 2 and 3 |
| Type checks and tests on every pull request; a changed reference file explained | §2, §5; phase 0 |
| Review without installing anything; previews for pull requests, main goes live | §5; phase 0 |
| Fable 5.2 plans, Opus 5.6 codes, both at extra-high effort | §2 |
