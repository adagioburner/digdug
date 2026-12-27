# Phase 3, in detail: the game on one device

Written on 2026-12-26 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually landed is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 3, and where the two differ, that file is the true one.

This plan decides no rule and no number of the game, and nothing about how the game looks or reads that is Andrei's to decide. Those points are the phase's details page, §3: ten questions put to him on 2026-12-26 at 13:46 UTC, each with a recommendation. The plan is written to the recommendations so that work can start, and §3 says for each question what changes if he answers otherwise.

---

## 1. What phase 3 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 3: a whole game on one device, 2 to 6 people passing it round (GDD §11.6). Computers come in phase 4.

1. **New game:** the seats, each with its name, its excavator picture (Q30) and its starting tools, set with the board in view (Q35); the board by its seed with a preview; and "Shuffle seats" (GDD §11.1, §11.2).
2. **The play screen,** phone first: the board with the exposed hexes marked; for a hex, whose tool clears it and what that costs; the market and its prices; every player's money and tools; whose turn it is, with that player's name and picture shown prominently; ending the turn; the turn log.
3. **The end:** the winner or the shared win, and everyone's money.
4. **The page works nothing out for itself.** What can be tapped comes from `legalActions`, and what happened comes from `applyAction`.
5. **The game survives a reload:** it is kept in that browser and replayed (GDD §11.6).
6. **One screen for both kinds of game.** The play screen takes its game from a source: here, the engine in the page; from phase 6, the server.

**Tests:** the screen's logic against the engine; a scripted game played through the built page in a headless browser, start to end, as part of the Test check.

**Done when:** Andrei can play a whole game on his phone from the preview link, and every number on the screen came out of `core`.

---

## 2. What was checked before planning

| Checked | Found |
|---|---|
| Whether `core` already says everything a screen has to show | Nearly. `whyIllegal` gives the reason a tap does nothing, `toolForDig` whose tool a dig takes and its fee, `legalActions` everything that may be done. Three things are missing, all of them already worked out inside `core` and not handed out: whether ending the turn now would be a pass, whether that pass would end the game, and what a dig of a given rock costs before any hex is named. §6.1 hands them out. Without them the page would have to repeat a rule. |
| How many hexes can be dug at the start of a turn | A quarter of the board on average and up to half: 72 of 300 hexes with 2 players, 125 of 500 with 4, 193 of 700 with 6 (20 games between stand-ins at each number). The first idea, to outline every hex that can be dug now, would outline a quarter of the board. During a turn it is different: after the first dig only the hexes around the turn's own can be dug, a handful. So what is marked changed before it was built (Q55). |
| How many digs a turn has | 2.4 on average with 2 players and 4.1 with 6, and up to 15. A dig that takes two taps is then 5 to 8 taps a turn, which Q51's option B can afford. |
| How big a kept game is | 7 to 13 thousand characters as JSON, with its board and every action, for 2 to 6 players. A browser keeps five million. It is written again after every action. |
| What AdventureGame's screens do, as the starting point GDD §11 names | Read at commit `4012534`: one setup screen with seat cards, a seed box and Shuffle seats (its Q48, Q51, Q165); on a phone, player cards in one row that scrolls sideways and slides to the player on turn (Q58); a turn log behind a button, newest first; no hand-over screen; a confirmation before a commit that looks like a slip, and no undo (Q318, Q190); one game kept per browser and New game starting over (Q56, 66); a die seeded afresh for every game on one device. Each is carried into §3 as a recommendation, not as a decision. |
| A headless browser for the scripted game | Playwright runs here and on GitHub's runners. Its browser is not in the repository: the Test check downloads it, which adds about a minute. |
| The checks as they stand | Typecheck and Test pass on main at `826c821`: 344 tests in 11 seconds. |

---

## 3. The details page

`IMPLEMENTATION_PLAN.md` §2: a phase that builds screens opens with a details page, and nothing is drawn before it is put to Andrei. These are in the register as Q43 and Q51 to Q59. "Recommended" is what this plan is written to.

Andrei answered on 2026-12-26 at 14:11 UTC: as recommended, but for Q51 (a "Start over" button for the whole turn, and a bought tool's place on the market stays empty until the next turn) and Q56 (everything scrolls). The register has the answers word for word, and `IMPLEMENTATION_PLAN.md` says under "What actually landed" what that changed. On 2026-12-27, on trying the screens, Andrei changed Q51 and Q55 again: a tap digs at once, and outlines in two colours take the place of the Dig button and the row of costs. The rest of this plan is as it was written.

| | Question | Recommended | If he answers otherwise |
|---|---|---|---|
| Q43 | How many excavator pictures, who draws them, and who gets one that two seats want | Eight, drawn by Claude as first drafts for him to judge: one machine in eight colours, each with a marking of its own. A picture someone holds is greyed out for the others. The clashes that only come up with computers and online are AdventureGame's (its Q49). | His own art goes into `apps/web/src/art/` in place of the drawings. Another number is one row of the config. |
| Q51 | Is a dig final the moment it is tapped? | B: a tap shows whose tool digs the hex and what it costs, a Dig button does it, and then it is final. Buying asks the same way. | A: the tap digs, and the line that says what it cost comes after. C: §7. |
| Q52 | What the turn log says | A button opens it. Newest turn first. Every dig with whose tool and what was paid, every nugget, every purchase, and everyone's money after the turn, in the words of the written-out game. | Only `journal.ts` and its test change. |
| Q53 | Starting tools when New game opens | A: nothing chosen, and Start waits until every seat has its two. | B: a seat starts with tools for the two rocks there are most of in the top quarter of that board, which is what the stand-ins take. |
| Q54 | Does End turn ask first? | Only when nothing was done, since that is a pass. | It never asks, or always. |
| Q55 | What the board marks | A row of the seven rocks says what a dig of each costs now. Empty hexes are dark. Once a turn has a dig, the hexes it can go on to are outlined. Tapping any hex says whose tool would dig it, or why it cannot be dug. | Whatever he asks to see marked is asked of `core` in `view.ts` and drawn by `BoardView`. |
| Q56 | The layout on a phone | AdventureGame's: player cards in one row that scrolls sideways and slides to the player on turn; the market and the buttons in a bar at the bottom; the board scrolling between them. | CSS and the order of the parts. |
| Q57 | Between turns | No hand-over screen, since nothing is hidden (Q34). A notice names the next player. | A screen between turns is one more state of the play screen. |
| Q58 | The end | A card with the winner or the shared win, why the game ended, everyone's money, and how many turns it took. | Its words. |
| Q59 | What is kept, and where the market's tools come from | One game for each browser, and New game asks before replacing it. The market is drawn from a seed made afresh for every game, so a board's seed fixes the board and not the market. | A market drawn from the board's seed is one line in `start.ts`. |

**What waits for an answer and what does not.** The engine in the page, what is kept, the setup's logic, the turn log's entries and the tests of all of them depend on none of these but Q53, which is one function. The screens are built to the recommendations. The pictures wait for Q43: `excavator_pictures` has no value in the config until he gives one, and reading it fails.

---

## 4. Readings, and what is carried over

Where a screen cannot be built without settling a point the GDD does not spell out. Each goes into the GDD marked as shown, for Andrei to strike.

| Point | Read as | Why |
|---|---|---|
| The number of players on the New game screen | 2 to 6, starting at 2. | GDD §11.2 and Q13; AdventureGame's screen starts at its fewest (its Q48, 9). `[INFERRED Q16]` |
| A seat's name before anyone types one | "Player 1", "Player 2" and so on, and a name left empty reads so too. | AdventureGame's (`setup/local.ts`). `[INFERRED Q16]` |
| The board changes with the number of players | Changing the number of players makes another board from the same seed, since the depth depends on it (Q50). Tools already chosen stay chosen. | Follows from GDD §2. Nothing to mark. |
| The next New game | It opens with the seats as last set: their names, their pictures and the Shuffle seats switch. The board's seed is new, and the tools are not chosen. | AdventureGame's Q165, 655: "New game lists the seats as set". The tools are not kept because they were chosen for another board. `[INFERRED Q16]` |
| Shuffle seats and starting tools | A player's tools go with the player to whichever seat they draw. | The tools are the player's choice (¶4). Nothing to mark. |

Two engineering limits are not rules and are not in the GDD: a name is at most 20 characters, so that a player's card keeps its width, and a seed at most 40.

---

## 5. Decisions of this plan, with reasons

All are engineering.

1. **The page asks `core` everything.** One file, `apps/web/src/game/view.ts`, turns a state into what the screen shows, and every line of it is a call to `core`. No component reads money, tools or the board to decide what may be done. A test holds that what the screen offers to tap is exactly `legalActions(state)`, over whole random games.
2. **The play screen takes its game from a `PlaySource`** (item 6 of §1): the game as it stands, everything played so far, a way to play an action, and a way to hear of changes. On one device the source is the engine in the page. The screen never calls `applyAction`.
3. **A game on one device has a seed for its market,** made by the browser's secure random source when Start is pressed, as "Shuffle seats" draws its order (GDD §11.1). Randomness stays passed in: the engine in the page takes the seed and draws from `marketStream(seed)`, and the same seeds and actions give the same game.
4. **What is kept is the game's start and its actions:** the rules, the board, each seat's tools, the first market, the market's seed, who sits where, and every action. Reopening plays them again through `applyAction`. The board is kept itself, not made again from its seed, and the rules with it: a game then outlives a change to the generator or to a number, as a game already carries its own rules. One that no longer replays is dropped, and New game opens.
5. **The browser is passed in too.** The store, the random source and the clock reach the page's logic as arguments, so its tests run without a browser, on a store that is a plain object.
6. **Components are tested as markup,** with `renderToStaticMarkup`, as `BoardView` already is. What a tap does is in plain functions, tested as such. The one place a real browser is needed, the whole game played by taps, is the scripted game of §9.3. This adds no library for testing components.
7. **Dialogs are the browser's own** (`<dialog>`), for the question before a pass, the question before New game, the turn log and the end. They trap the focus and close on Escape with no code of ours.
8. **`BoardView` stays ignorant of the rules.** It is given which hexes are empty, which to outline and which is chosen, as plain data.
9. **The board page of phase 1 stays,** at `?page=board`, with a link from the New game screen. It is how Andrei judges boards and numbers. Its old links, which had no `page`, now open the game.
10. **One game, one key.** The kept game is under `digdug.game.1` and the seats as last set under `digdug.seats.1`. A later change of shape takes a new number and never reads the old.

---

## 6. The code

### 6.1 `core`: three things handed out

In `packages/core/src`, exported from `index.ts`.

```ts
/** What a dig of this rock would take now, whichever hex: the tool the rules pick, or why there is none. */
toolForRock(state, rock): PickedTool | null
whyNoTool(state, rock): Refusal | null     // nobody has one, all used this turn, too few coins for the fee
/** Whether ending the turn now would be a pass (Q37). */
endingIsAPass(state): boolean
/** Whether ending the turn now would end the game (Q12). */
passEndsTheGame(state): boolean
```

`toolForDig` and `whyIllegal` are rewritten on top of the first two, with no change to what they answer, and `apply.ts` uses the last two in place of its own private copies. The reference game and report do not move.

### 6.2 `config`

- `play.excavator_pictures` gets its number when Q43 is answered, with its row in GDD §9 and in `GDD_ROWS`.
- `engineering.game_page`: `name_max_characters` 20, `seed_max_characters` 40, `notice_seconds` 2.

### 6.3 `apps/web/src`

```
main.tsx
App.tsx                 which page: the board page, New game, or the game that is kept
pages/BoardPage.tsx     phase 1's page, moved as it is
art/excavators.tsx      the pictures (Q43)
board/                  BoardView, geometry, textures, as they are, BoardView with three more things to draw
setup/
  local.ts              the setup of a game on this device, as plain data and functions
  start.ts              from a setup to a game: the order, the board, the market's seed
  SetupScreen.tsx, ToolChooser.tsx, SeatCard.tsx
game/
  source.ts             PlaySource, and the hook that reads one
  hotseat.ts            the engine in the page
  kept.ts               keeping a game in the browser, and playing it again
  view.ts               what the screen shows, asked of core
  journal.ts            the turn log's entries, from what happened
  words.ts              a refusal, a rock, a number of coins, in words
play/
  PlayScreen.tsx, PlayerCards.tsx, RockRow.tsx, MarketBar.tsx, ActionBar.tsx
  TurnLog.tsx, EndCard.tsx, Ask.tsx
```

### 6.4 The setup (`setup/local.ts`, `setup/start.ts`)

```ts
interface LocalSeat  { id: string; name: string; picture: PictureId; tools: (RockType | null)[] }
interface LocalSetup { seed: string; seats: LocalSeat[]; nextId: number; shuffleSeats: boolean }
```

A seat's id is never reused, so a seat keeps its card as others come and go. `tools` is as long as `starting_tools`, and `null` is a tool not chosen yet (Q53).

- `newLocalSetup(limits, seed, remembered)`, `withCount`, `withName`, `withPicture`, `withTool`, `withSeed`, `withShuffle`: each returns a new setup. `withCount` gives a new seat the first picture nobody holds. `withPicture` refuses one that another seat holds.
- `stillChoosing(setup)`: the seats with a tool missing. Start is offered when there are none.
- `startingOrder(setup, pick)`: the seats' ids as set, or drawn with `pick` when Shuffle seats is on. `pick(n)` is a whole number below `n`; the page passes one made from `crypto.getRandomValues`, a test passes its own.
- `startGame(setup, config, random)` in `start.ts`: the order; `generateBoard(seed, seats, config)`; a new market seed; the first market from `drawTools`; and the `HotseatGame` of §6.5.

The limits (2 to 6 seats, 2 tools, the seven rocks, the pictures, the longest name) are read from the config in one place.

### 6.5 The game (`game/source.ts`, `game/hotseat.ts`, `game/kept.ts`)

```ts
interface SeatInfo   { name: string; picture: PictureId }
interface PlayedStep { action: Action; draws: RockType[]; events: GameEvent[]; state: GameState }
interface GameView   { start: GameState; steps: PlayedStep[]; state: GameState }

interface PlaySource {
  readonly seed: string;                 // the board's
  readonly marketSeed: string | null;    // null where the server draws (phase 6)
  readonly seats: readonly SeatInfo[];   // by seat, in turn order
  readonly localSeats: ReadonlySet<Seat>;  // the seats this page plays for: all of them on one device
  view(): GameView;                      // the same object until something is played
  act(action: Action): void;             // throws IllegalAction, as applyAction does
  subscribe(listener: () => void): () => void;
}
```

`useGame(source)` reads it with React's `useSyncExternalStore`. A view is never changed, only replaced.

`HotseatGame` is the source on one device. It holds the start, the steps and the market's stream. `act` asks `drawsNeeded`, draws that many with `drawTools`, plays `applyAction`, adds the step, keeps the game and tells its listeners.

```ts
interface KeptGame {
  version: 1; seed: string; marketSeed: string; seats: SeatInfo[];
  setup: GameSetup;             // the rules, the board, each seat's tools, the first market
  actions: Action[];
}
readKept(store): KeptGame | null     // null when there is none, or it is not this shape
keep(store, game): void              // a full or forbidden store is not an error: the game goes on
forget(store): void
resume(kept): HotseatGame | null     // plays it again; null if the rules refuse any of it
```

`resume` draws the first market again from the kept seed and refuses a game whose kept market differs.

### 6.6 What the screen shows (`game/view.ts`)

Each is a few calls to `core`.

```ts
/** A hex that was tapped. */
type Sight =
  | { kind: 'empty' }
  | { kind: 'nugget'; coins: number }
  | { kind: 'rock'; rock: RockType; tool: PickedTool | null; refusal: Refusal | null };
sightOf(state, hex): Sight            // refusal null: it can be dug now, with `tool`
nextDigs(state): HexId[]              // nothing before a turn's first dig; after it, the digs legalActions lists
rockCosts(state): { rock; tool: PickedTool | null; refusal: Refusal | null }[]   // the row of seven
offers(state): { spot; rock; price; refusal: Refusal | null; makeRoom: boolean }[]  // the market
offered(state): Action[]              // everything the screen lets the player do: the test compares it with legalActions
```

### 6.7 The turn log (`game/journal.ts`)

`journal(view, seats)` gives one entry for each turn, oldest first: its number and round, whose it was, a line for each thing that happened, everyone's money after it, and the result if it ended the game. It is written from the events alone, as `tools/harness/src/game-text.ts` writes the reference game, and in its words but for the hexes' places, which nobody can read off a phone:

```
Turn 6 · Ben
Bought the limestone tool for 5 coins. A basalt tool came onto the market at 10.
Dug limestone with a tool of their own.
Dug sand with Ann's tool and paid Ann 1 coin.
Collected a nugget: 5 coins.
Ann 73, Ben 62.
```

A pass reads "Passed." A market tool that reaches 0 reads "The slate tool on the market reached 0. A clay tool took its place at 10." The log's first line names the board's seed and the market's.

### 6.8 The screens

Sizes are for a phone 360 wide and about 660 tall inside the browser, where a hex is 45 by 39.

**New game.** From the top: the name; Players, 2 to 6; "Shuffle seats" with "Seats are drawn at random when the game starts." under it; a card for each seat with its picture, its name and its tools; the seed with "Another board"; the board, drawn whole with the key of the rocks under it; and a bar that stays at the bottom with Start and, until everyone has chosen, who has not.

Tapping a seat's tool opens the chooser in that bottom bar: the seven rocks, each a button with its texture and name. The page behind it still scrolls, so the board is in view while choosing (Q35). Tapping a picture opens the eight in the same bar, those held by others greyed out.

**The game.** Two parts stay in place while the board scrolls between them with the page's own scrolling.

- At the top, 104 tall: the row of player cards, then the row of the seven rocks. A card has the picture, the name, the coins and the tools, a used tool dimmed. The card of the player on turn is framed in its picture's colour and says the turn. A cell of the rock row has the texture, the rock's name and what a dig costs now: "free", "1 coin", or a dash.
- At the bottom, 112 tall: the market, five buttons with texture, name and price, one the player cannot pay for dimmed; and the line that says what is chosen, with its button.

That leaves about 11 rows of the board in sight.

What the bottom line says:

| When | The line | Its buttons |
|---|---|---|
| Nothing is chosen | "Ann, tap a hex to dig or a tool to buy." | End turn, which reads Pass while nothing was done |
| A hex that can be dug | "Clay. Your own tool digs it." or "Granite. Ben's tool digs it for 1 coin." | Dig |
| A hex that cannot | Why, from the refusal: "Slate. Every slate tool was used this turn." | none |
| A nugget, an empty hex | "A gold nugget, worth 5 coins. Clear a hex beside it to collect it." | none |
| A market tool | "Slate tool, 7 coins." With a full excavator the player's own tools are the buttons: "Which tool goes?" | Buy, once it can be |
| The game is over | The result in a line | Result, New game |

Tapping anything else chooses that instead.

A turn that starts shows "Ben's turn" for 2 seconds over the board, and the cards slide to Ben's. A nugget collected floats "+5" up from its hex.

A Menu button on the cards' row opens Turn log, New game and The board page.

**The end.** A card over the board when the game ends: "Ann wins with 109 coins." or "Ann and Ben share the win with 98 coins each."; "The last nugget was collected." or "Every player passed in a row."; everyone's picture, name and money, the most first; "27 turns, 14 rounds."; New game; and Close, after which the board and the log can still be read.

**On a laptop** the same column stands in the middle of the window, 480 wide. A layout of its own is not in this phase.

### 6.9 The pictures (`art/excavators.tsx`)

Waits for Q43. As recommended: one excavator drawn in SVG, side on, in eight colours that hold up for the common kinds of colour blindness, each with a marking on its cab so that no two are told apart by colour alone. `PICTURES` lists them, and a test holds that there are as many as the config says.

---

## 7. What follows from an answer other than the one recommended

Only where it is more than a word or a line.

**Q51, option C: digs can be taken back.** `PlaySource` gets `takeBack`, which a source may leave out. On one device it drops the last step when that step is a dig of the turn being played and nothing but digs came after the turn's last purchase, and the game is not over. The bottom line gets an Undo button. A purchase stays final, since it shows the next market tool. Online it would need a message of its own, which phase 6 would then have to carry. That cost is why B is recommended.

---

## 8. The parts of §1, and where each is met

| Item | Where |
|---|---|
| 1. New game | §6.4, §6.8 |
| 2. The play screen | §6.6, §6.8 |
| 3. The end | §6.8 |
| 4. The page works nothing out | §5 (1), §6.1, §6.6, and the test of §9.1 |
| 5. Survives a reload | §5 (4), §6.5 |
| 6. One screen for both kinds of game | §5 (2), §6.5 |

---

## 9. Tests

### 9.1 In Vitest, beside the code

- **`core`:** the three things of §6.1, on hand-made boards.
- **`view.ts`:** over 50 whole games played at random, at every state, `offered(state)` is exactly `legalActions(state)`; and each `Sight` and each market offer carries the refusal `whyIllegal` gives.
- **`local.ts`, `start.ts`:** 2 to 6 seats; no two seats with one picture; a tool chosen and changed; Start only when every seat has its two; the order as set, and as drawn with a `pick` the test supplies; the game that starts has exactly the tools chosen, seat by seat in the order drawn.
- **`hotseat.ts`:** an action is played through `applyAction` and nothing else; the same seeds and actions give the same game; what the rules refuse is refused and changes nothing; listeners hear each change once.
- **`kept.ts`:** a game kept halfway and resumed is the same game, and goes on to the same end; a store that throws does not stop the game; a kept game of another shape, or one whose actions the rules refuse, gives none.
- **`journal.ts`:** a scripted game on a hand-made board, read line by line: a dig of one's own, a dig that pays, a nugget, a purchase, a purchase that gets rid of a tool, a pass, a tool that reaches 0, and both endings.
- **The screens, as markup:** New game shows every seat's tools and the board on one page; the play screen shows each player's money and tools and each market price as the state has them.
- **GDD §3's statement on the setup screen** (`startingToolsOnSetupScreen`) gets its tests here, in `apps/web/src/setup/rules.setup.test.tsx`, and leaves the list of statements nothing could test. The test in `tools/harness` that ties statements to tests reads this file too.

### 9.2 What does not change

The reference files. Nothing in this phase touches a rule, a number of the game, the generator or the stand-ins.

### 9.3 The scripted game, in a headless browser

`apps/web/e2e/game.spec.ts`, run by Playwright against the built pages served by `vite preview`, at a phone's size.

1. Open the site: New game is there. Set 2 players, the seed `digdug`, names, pictures and tools; Start is offered only once both have their two.
2. Play Ann's first turn of the reference game by taps: two digs of her own, the nugget, a dig with Ben's tool. The cards show what the reference game says: Ann's coins and Ben's.
3. Reload the page. The same game is there, on the same turn.
4. Play on to the end by a fixed rule that reads only the page: dig a hex the page says can be dug, one beside a nugget first; buy the cheapest tool when nothing can be dug; else pass, answering the question. Every hex on the page says in its markup whether it can be dug now, outlined or not, which is how the script finds one. The market's seed is fixed by replacing the page's random source, so the game is the same on every run.
5. The end card is there. The test reads the kept game out of the browser, plays it again in Node with `replay`, and compares everyone's money and the winners with what the card says.
6. New game asks first, and then opens New game with the two names as they were.

The Test check runs it after Vitest: build the pages, fetch the browser, run the script. `pnpm run test:e2e` does the same on any machine with the browser.

---

## 10. The order of the work

1. This plan and the questions in the register.
2. `core`'s three functions, with tests; the checks green.
3. The board page moved to `?page=board`; `App.tsx` as the chooser of pages.
4. `game/` and `setup/` as plain code, with their tests. No screen yet.
5. The pictures and their number, once Q43 is answered.
6. New game, then the play screen, then the end and the turn log. Looked at in a headless browser at 360 by 740, light and dark, after each.
7. The scripted game, and its step in the Test check.
8. The documents: the answers into the GDD and the register, `ARCHITECTURE.md`, `STACK.md`, the README, and "What actually landed".
9. The pull request, with what Andrei should try on his phone.

---

## 11. Not in this phase

- Computer seats, and the Human and Computer buttons (phase 4).
- "Play online", accounts and the game list (phase 5).
- Sounds. AdventureGame has them; nothing says whether Digdug does.
- A rule book for players (`IMPLEMENTATION_PLAN.md` §6).
- A layout of its own for a laptop.
- Anything that advises a player: which dig pays, which tool to buy.

---

## 12. What could go wrong

| Risk | What is done about it |
|---|---|
| The bars at the top and bottom leave too little board on a small phone | Their heights are in one place in the CSS. The first look at 360 by 640 decides whether the rock row moves into the bottom bar or folds away. |
| A tall board is slow to redraw after a dig | 700 hexes at most, and only the hexes' fills change. Measured before the pull request, on a phone's speed in the browser's tools. |
| The browser's download makes the Test check flaky | The script is the last step of the check, so a failed download is told apart from a failed test, and the action caches the browser by its version. |
| A kept game from an older page | It carries its own rules and board, and a shape the page does not know is not read (§5, 10). |
