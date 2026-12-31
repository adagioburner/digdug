# Phase 5, in detail: the server, accounts, the game list and setting up online

Written on 2026-12-31 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually lands is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 5, and where the two differ, that file is the true one.

Andrei, 2026-12-31 at 08:45 UTC, on the computer players: "let us finish that pr and keep moving forward". Pull request 11 was merged at 08:59, and this phase is built on it.

This plan decides no rule and no number of the game. GDD §11 already holds nearly everything these screens do, in AdventureGame's decisions. Three points it does not hold are the phase's details page, §3: put to Andrei on 2026-12-31, each with a recommendation. The plan is written to the recommendations so that work can start, and §8 says what changes with another answer.

---

## 1. What phase 5 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 5 (GDD §11.2, §11.3 and §11.8):

1. **`protocol` and `session`:** the messages, and setting up a game as pure functions: the number of players, asking to join, accepting and declining, names, Human and Computer seats, the lifetime, renaming, cancelling, and every race detected and told.
2. **The server:** one Worker serving the pages and the account endpoints; one Durable Object for the accounts and the game list; one for each game.
3. **Accounts:** username and password behind one port, so that stronger security can replace it.
4. **The game list:** "Your games" and "Open games", and the one New game button.
5. **The one setup screen** with its "Play online" switch, on the screens of phase 3.
6. **Starting:** the game master's page makes the board and sends it, the server refuses one made with other rules than its own, and computers take the empty seats.

**Tests:** `session` on in-memory ports; the server in Cloudflare's local runtime, driven from tests.

**Done when:** two browsers can register, see the same list, and one creates a game the other joins and is accepted into, up to the game master starting it. Each pull request's preview has its own accounts and games.

Playing a turn online is phase 6. So are "Away", the game master's controls, the game's message board and the end of a started game by time. The message board of the game list is phase 7.

---

## 2. What was checked before planning

| Checked | Found |
|---|---|
| How AdventureGame built the same phase, as the reference the project's rules name | Read at commit `4012534`: `packages/protocol`, `packages/session/src/setup.ts` and `session.ts`, `apps/server/src` (the Worker, the lobby object, the game object, the accounts, the adapters), `apps/web/src/online` and `setup`, its phase 6 under "What actually landed", and its Q48, Q49 and Q51. The shape is carried over (§6): setup as pure functions over one state, a session that owns authority and reaches everything through ports, one lobby object, one object for each game, and a start in two messages because a Durable Object may sleep between them. |
| What Digdug's setup has that AdventureGame's did not | Starting tools, chosen on the setup screen with the board in view (Q35, Q53), and computers that choose their own as the game starts (GDD §11.7). Both reach into the online setup, and they are where the three questions of §3 come from. |
| Whether a pull request's preview can have Durable Objects of its own | Cloudflare's documentation, read on 2026-12-31: "Durable Objects and Containers: provisioned automatically per Preview", with their own storage, kept across deploys of the same preview and deleted with it ([Resources](https://developers.cloudflare.com/workers/previews/resources/)). The classes and their migration are declared once at the top of the settings file; a binding read from `env` has to be repeated under `previews`, or the preview fails with error 1101 ([Configuration](https://developers.cloudflare.com/workers/previews/configuration/)). AdventureGame predates this and shares one preview. It has not been tried on Andrei's account with SQLite-backed objects, which are the only kind the free plan runs, so the first step of §10 proves it before anything is built on it. |
| The versions | Wrangler 4.177.0, which the repository pins, is the current release and has `unstable_startWorker`, the call AdventureGame's server tests use. Cloudflare's Vitest plugin (`@cloudflare/vitest-plugin` 1.13.2, the new name of the pool AdventureGame could not use) now accepts Vitest 5; it is the fallback. `@cloudflare/workers-types` is at 5.20261229.1. |
| Whether a test on Node can open a socket with a login | Node 22's own `WebSocket` accepts headers in its options, so a test can send the login cookie as a browser does (§5, decision 7). Step 6 of §10 proves that they arrive. |
| How big a board is, and how long it takes to make | 2,653 characters as JSON for 2 players and 6,159 for 6; about 2 ms to make. A page can make the preview from the seed at every keystroke, as the New game screen already does, and sending the finished board at the start costs nothing. |
| What phase 4 left that this phase builds on | A seat's info has an optional thinking time; the setup screen has Human and Computer on every seat; between Start and the first turn the computers choose their tools one after another (`setup/choosing.ts`), which is what the game master's page will do online. `PlaySource` already says "or null where the server draws it" of the market's seed. |
| The numbers | Every number of GDD §9 that this phase needs is already in the config, under `play`: the lifetime's choices and its start, the days a closed game is kept, the length of a username, the shortest password, the days a login lasts, the eight pictures, the thinking time. |
| The checks as they stand | Typecheck and Test pass on main at `6503225`, with pull request 11 in it. |

---

## 3. The details page

`IMPLEMENTATION_PLAN.md` §2: a phase that builds screens opens with a details page. Most of what AdventureGame's page asked (its Q48, Q49 and Q51) is already decided for Digdug, in GDD §11.1 to §11.3, and is not asked again. These three are in the register as Q64 to Q66. "Recommended" is what this plan is written to.

| | Question | Recommended | The other answers |
|---|---|---|---|
| Q64 | What does the site's address open once this phase is merged? | B: nothing changes at the address until online games can be played (phase 6). It keeps opening the game on one device. The login page, the game list and the online setup are at `?page=online`, on the live site and on every preview. | A: the address opens the login page, or the game list for someone logged in, as the finished site will. The game on one device is one tap further, behind "Play on one device". An online game can then be set up and started on the live site, and says that playing it comes next. |
| Q65 | Someone was accepted and has not chosen their tools. Start waits for every seat to have its two (Q53). What can the game master do? | A: Start says who is still choosing, and the game master can take an accepted person out of their seat before the start. They are told, the seat is free again, and they may ask again. | B: nothing but wait, or cancel the game. This is all GDD §11.2 gives today. C: the game master may start anyway, and the computer chooses the tools of whoever has not. |
| Q66 | The game master changes the board after people have chosen tools: another seed, or another number of players, which makes another board from the same seed. | A: everyone's chosen tools are cleared, since they were chosen for another board. Everyone is told, and Start waits until they have chosen again. | B: the tools stay chosen, as on one device. Everyone sees the board change and can change their tools until the start. |

Why each recommendation:

- **Q64.** A site whose first page asks for a login to set up games nobody can play yet is a step back for the one thing that works today. Under B the front page changes in the same pull request that makes online games playable. It is one line either way.
- **Q65.** Without A, one person who walks away after being accepted stops the game for good, and cancelling throws out everyone else too. During play the game master already has such a power, to move a player on or resign them (GDD §11.5); this is the same before the start. C gives a person tools they did not choose.
- **Q66.** Q35 has tools chosen "with the board in view". Online the board is one person's to change, and under B the game master could change it and start before anyone has looked. The cost of A is that adding a seat late makes everyone choose again, so the screen says so before the game master changes the number of players.

**What waits for an answer and what does not.** `protocol`, `session`, the server, the accounts and the game list depend on none of them: Q65 is one more message, and Q66 one line of `session`. Q64 is which page `App.tsx` picks.

---

## 4. Readings, and what is carried over

Where this phase cannot be built without settling a point the GDD does not spell out. Each is read as AdventureGame built it, since GDD §11 names its screens as the starting point, or follows from an answer Andrei gave. Each goes into the GDD marked as shown, in this phase's pull request, for Andrei to strike.

| Point | Read as | Why |
|---|---|---|
| Who sets a person's starting tools online | Each person their own, on their seat, once they hold one. Nobody sets another person's, the game master included. A request to join carries the name and the picture only. | Q35: "each player chooses"; GDD §11.2 names what is chosen when asking to join. `[INFERRED Q35]` |
| The computers' tools online | When the game master presses Start, the computer seats choose in turn order on the game master's page, and everyone's page reads "<name> is choosing its tools…". | GDD §11.7 says both, and §11.8 says where the computer thinks. Nothing to mark. |
| Shuffle seats and the computers' tools | The server draws the seats when Start is pressed, before the computers choose, since they choose in turn order. | GDD §11.1 and §11.7. Nothing to mark. |
| A new online game | It opens with 2 seats, the game master's and one free Human seat, a new board, and no tools chosen. The seats as last set on one device are not carried into it. | GDD §11.2: "The screen opens with 2 players". The remembered seats are the names of people at one device. `[INFERRED Q16]` |
| Turning "Play online" on | Seat 1 becomes the game master's, with its picture and its tools, and the name typed for it, or the username if none was. Computer seats stay as they are. Every other Human seat becomes free, and what was typed for it is dropped. | AdventureGame's Q51, 25. Their tools were chosen for this very board, so the game master's stay. `[INFERRED Q16]` |
| Turning it off | After the question GDD §11.2 asks for, the game comes back to the device: the game master's seat and the computers as they are, and every other seat a Human seat with no name and no tools. | The same. `[INFERRED Q16]` |
| The game master's seat | Always Human before the start. | AdventureGame's (`setup.ts`); GDD §11.5: "The game master plays in the game". `[INFERRED Q16]` |
| A computer that takes a seat left empty at Start | "Computer n", the first picture nobody holds, and the 10 seconds a computer seat starts with. | GDD §11.2 names it; AdventureGame's Q48, 14 and 15. Nothing to mark. |
| "Open games" | The games in setup that still have a free Human seat and that you are not in. | AdventureGame's (`games.ts`); GDD §11.3: "still waiting for players". `[INFERRED Q16]` |
| Who can open a game's page before it starts | Anyone logged in. They see the seats, the board and the requests' count, and can ask to join. | AdventureGame's. `[INFERRED Q16]` |
| Letters in a username | Any alphabet's. A username is shown as it was typed. | AdventureGame's (`auth/rules.ts`). `[INFERRED Q16]` |
| A game whose page was made before an update | Its board is refused at the start, the game master's page says "This page is out of date. Reload it.", and the game waits. | GDD §11.8. Nothing to mark. |

Engineering limits that are not rules and are not in the GDD, all in the config's engineering part: a game's name is at most 40 characters; a password at most 200, so that a request cannot make the server hash megabytes; a game's id is 10 letters and digits.

---

## 5. Decisions of this plan, with reasons

All are engineering. The first six are AdventureGame's, kept; the rest are where Digdug differs or adds.

1. **Setup is pure functions over one state.** `createSetup` and `applySetupAction(state, by, action, limits, now)` in `session` take a `SetupState` and return the next one, or refuse with a code and a sentence a page can show. They read no clock and draw nothing: the time and the draws are arguments (rule 2). `GameSession` runs them one message at a time and does the storing and the sending.
2. **`session` reaches the world through ports,** and imports no network, storage or timer (rule 4): a store for the game, a broadcaster, a clock, the game list, and a source of chance for the two draws the server makes, the seats and the first market (GDD §11.1, §11.4). Its tests run on in-memory ports. Durable Objects are one set of adapters in `apps/server`.
3. **A seat is named by who holds it, not by its number,** since numbers move as people come and go. A change aimed at a seat that has just changed hands is refused, and says so. This is most of "every race detected and told".
4. **The whole setup is sent on every change.** It is a few hundred characters. A page never patches its copy, so a page and the server cannot drift apart.
5. **Starting takes messages, not a call that waits.** A Durable Object may sleep while the game master's page works. So Start moves the game to `starting`, and what the game master's page sends moves it on. A game master who reloads in that moment finds the game as it stands and carries on.
6. **Accounts are behind `AuthProvider`,** with `Credentials` a union whose only member today is a username and a password. No other package knows what a password is. Passwords are hashed with PBKDF2-SHA256 through the runtime's own crypto, each with its own salt, and the stored record names its method and count so that either can change. Login tokens are random and stored only as their hash.
7. **The login is a cookie the page's scripts cannot read,** `HttpOnly`, `Secure`, `SameSite=Strict`, for 30 days (GDD §11.3). AdventureGame kept the token in the page and put it in the address of each socket, where logs keep it. The pages and the server are one site here, so the browser sends the cookie with every request and every socket by itself, and nothing secret is in an address. The Worker also refuses a socket whose `Origin` is not its own.
8. **The start is: seats, then the board, then the computers' tools, then the game.**
   - `setup.start`: the server checks that every person has their tools (Q53), gives each empty Human seat to a computer, draws the seats if "Shuffle seats" is on, and moves to `starting`.
   - `gm.board`: the game master's page makes the board for the seed and the number of players and sends it with the numbers it was made with. The server refuses it unless those are its own, the seed and the size are the game's, and every cell is a rock or a nugget. It makes no board itself (GDD §11.8).
   - `gm.computerTools`, once for each computer seat in turn order: the page thinks as `setup/choosing.ts` does on one device and sends each choice as it is made. Everyone sees it arrive, and a reload carries on with the next seat.
   - With the board and every seat's tools in hand, the server draws the first market from its own unpredictable source, makes the game with `core`'s `createGame`, stores it and sends it. The game is `started`.
9. **"The same rules" is a stamp.** `protocol` has `madeWith(config)`: the rules a game is played by (`rulesOf`), the board generator's knobs, and a new number, `boardgen.version`, raised whenever the generator would give another board for the same seed. The page sends its stamp with the board, and the server compares it with its own. The setup state carries the server's stamp too, so a page that is out of date says so as soon as it opens a game, before its preview can show a board the game will not have.
10. **The preview of the board is made on each page from the seed,** as on one device, and the finished board is sent once, at the start (GDD §11.8: "The finished board is sent to every player"). From then on every page shows the board it was sent.
11. **The pages keep nothing of an online game.** A page opens a socket and is sent the setup, and the game once there is one. A reload asks again.
12. **One screen, two models.** `SetupScreen` stops reading `LocalSetup` and draws a `SetupView`: the seats, what this person may change on each, the board's seed, the switch, and the buttons. `setup/local.ts` gives the view of a game on one device, and `online/view.ts` that of a stored game for the person looking at it. The screens cannot then deviate, which is what Andrei asked of AdventureGame's (its Q51).
13. **Addresses stay query strings,** as `?page=board` is: `?page=online` for the login page and the game list, and `?page=online&game=<id>` for a game. One built page serves all of them, so the Worker needs no rule for unknown paths.
14. **A game that has not started ends by time in this phase.** The build plan has the lifetime's end in phase 6. The part of it that concerns a game still in setup is built now: when its time runs out it is cancelled, and a cancelled game is deleted 7 days later (GDD §11.4). Otherwise every abandoned setup would stay on the lists until phase 6. Each game sets its own alarm, through a port. The end of a started game by time stays in phase 6.
15. **A started game waits for phase 6.** This phase stores it and shows how it starts: the seats in turn order with their tools and money, the market and the board, under a line that says playing online comes next. What is stored is what phase 6 plays from, and carries a format number, so that phase 6 can tell a game stored before it.
16. **The server gets a type check of its own,** with Cloudflare's types and neither the browser's nor Node's, as the packages have neither. `pnpm run typecheck` runs five programs.
17. **Classes without parameter properties.** The repository's settings refuse TypeScript that cannot be erased, so AdventureGame's classes cannot be copied as they are.

---

## 6. The code

### 6.1 `config`

- `engineering.online`: `game_name_max_characters` 40, `password_max_characters` 200, `game_id_characters` 10, `password_hash_iterations` (the most Cloudflare's runtime allows, looked up when it is written; AdventureGame found 100,000), `socket_retry_seconds`.
- `engineering.boardgen.version`: 1. `golden/README.md` says to raise it whenever the reference board is updated.
- Nothing in `game` or `play` changes. A test already holds §9 and the config together.

### 6.2 `packages/protocol/src`

Plain data and a few pure functions. No transport.

| File | What it holds |
|---|---|
| `auth.ts` | `Credentials`, `Principal` (a user's id and username), `AuthProvider`, and what the account endpoints answer: the user, or a refusal with one of `username_invalid`, `password_invalid`, `username_taken`, `wrong_credentials`, `bad_request` and a sentence. |
| `setup.ts` | `SetupState`: the game's id, name and game master, when it was made, `phase` (`setup`, `starting`, `started`, `cancelled`, `expired`), when its time runs out and when it closed, the seats in order, the requests waiting, the seed, "Shuffle seats", the server's stamp, and the board once it was sent. `SetupSeat`: its id (`person:<user>`, `computer:<n>` or `open:<n>`, an `n` never used twice), who holds it, name, picture, Human or Computer, thinking time, and its tools, each a rock or null. `JoinRequest`: who, the name and picture asked for, and when. |
| `lobby.ts` | `GameSummary`, a row of the game list as one user sees it: name, game master, phase, seats taken and seats for people, when it was made and when its time runs out, and whether it is theirs. |
| `messages.ts` | `ClientMessage` and `ServerMessage`, below. |
| `stamp.ts` | `madeWith(config)` and `sameStamp`, for decision 9. |
| `wire.ts` | `encodeMessage`, `decodeClientMessage`, which checks only that a message is an object with a type this contract names, and `decodeServerMessage`. A record of every type makes the type check fail when one is added and not listed. |

From a page, on the game list's socket: `lobby.create` with the name and the setup the page already has (the seed, the seats, "Shuffle seats", the lifetime).

From a page, on a game's socket:

| Who | Messages |
|---|---|
| Anyone logged in | `setup.requestJoin`, `setup.updateRequest`, `setup.withdraw` |
| A person in a seat | `setup.updateSeat` (name and picture), `setup.setTools`, `setup.leave` |
| The game master | `setup.setPlayerCount`, `setup.setSeatControl`, `setup.setThinkingTime`, `setup.updateSeat` for a computer's seat, `setup.respondToJoin`, `setup.removePlayer` (Q65), `setup.setSeed`, `setup.rename`, `setup.setLifetime`, `setup.setShuffleSeats`, `setup.cancel`, `setup.start`, and then `gm.board` and `gm.computerTools` |

To a page: `lobby.games`, `lobby.created`, `setup.state`, `setup.declined` and `setup.removed` to the one person they concern, `game.state` once the game has started, and `error` with a code (`not_game_master`, `not_your_seat`, `seat_changed`, `picture_taken`, `game_full`, `out_of_date`, `game_not_found`, `game_removed`, `invalid_action`) and a sentence.

### 6.3 `packages/session/src`

| File | What it holds |
|---|---|
| `ports.ts` | `GameStore` (the setup, the game, removing both and remembering that they were removed), `Broadcaster` (to everyone at a game, and to one user), `Clock`, `GameDirectory` (the game's row for the list, or none), `Chance` (a whole number below a count, from a source nobody can foresee), `SessionPorts`. |
| `limits.ts` | `SetupLimits`, read from the config in one place: players, thinking time, starting tools, the rocks, the pictures, the lifetime's choices, the longest name, game name and seed. |
| `setup.ts` | `createSetup`, `applySetupAction`, `drawSeats`, `acceptBoard`, `acceptComputerTools`, `openingOf` (the game as it starts, by `createGame`), `expire`. Each rule of GDD §11.1 and §11.2 is a branch here with its source beside it. |
| `listing.ts` | `listingOf(setup)`, the row a game reports, and `gameListFor(user, listings)`: "Your games", then "Open games", newest first in each. |
| `session.ts` | `GameSession`: `create`, `connected` (send the newcomer where the game stands), `handle` (one message: check, apply, store, send, report the row), `wake` (the time ran out, or the 7 days did) and `nextDeadline`. It holds no rule of the game and none of the setup. |

What `applySetupAction` holds, beyond AdventureGame's:

- `setup.setTools` is for the sender's own seat, takes as many tools as `starting_tools`, each a rock of the game or null, and is refused outside `setup`.
- A picture someone holds cannot be taken; a person who takes a computer's gets it, and the computer moves to the first free one; of two requests for one picture, the first accepted gets it and the other waits for its sender to pick again (GDD §11.2, Q43).
- `setup.start` is refused while a person has a tool to choose, and the refusal names them (Q53).
- `setup.setSeed` and `setup.setPlayerCount` clear every person's tools (Q66, A).
- `setup.removePlayer` frees the seat of anyone but the game master (Q65, A).

### 6.4 `apps/server`

| File | What it holds |
|---|---|
| `wrangler.jsonc` | `main`; the pages with the Worker first for `/api/*`; two Durable Object classes, `Lobby` and `GameRoom`, both SQLite-backed, in one migration; their bindings at the top and again under `previews`. |
| `src/worker.ts` | `POST /api/register`, `/api/login`, `/api/logout`; `GET /api/me`; `GET /api/lobby` and `GET /api/games/<id>`, which take a socket. It checks the login and the `Origin`, and hands the socket on with the user's id in a header it writes itself. Everything else is the built pages. |
| `src/lobby.ts` | The one object for the site: accounts, logins and one row for each game, in its SQLite. It makes a game's id, has the game's own object create it, and sends every open game list its rows when one changes. |
| `src/room.ts` | One game: it gives `GameSession` its storage, its sockets, the list and the alarm, and feeds it one message at a time through a queue, since waiting on the lobby lets an object take the next message. Sockets hibernate, so an idle game costs nothing. |
| `src/auth/` | `accounts.ts`, the `AuthProvider` for a username and a password over an `AccountStore`; `password.ts`, hashing and tokens; `rules.ts`, Andrei's rules for a username, a password and a login, read from the config; `cookie.ts`. |
| `src/adapters/` | The ports over a Durable Object's storage and sockets, the account store over SQLite, the secure source of chance, the system's clock, and in-memory ones for tests. They take the slices of an object they use, so they run under plain Vitest against fakes. |

Only this app and the pages may call the clock or the system's random numbers. The scan that keeps both out of `packages/` covers `session` and `protocol` as they are filled.

### 6.5 `apps/web/src`

| File | What it holds |
|---|---|
| `setup/view.ts` | `SetupView` and what can be asked of it. `SetupScreen.tsx` draws it and nothing else. |
| `setup/local.ts` | As it is, plus `localView`, and the two conversions of §4: to what `lobby.create` sends, and back from a stored setup. |
| `online/api.ts`, `online/socket.ts` | The account endpoints, and a socket that comes back by itself and is sent everything again when it does. |
| `online/OnlinePage.tsx` | Who is logged in, and which of the pages below shows. |
| `online/LoginScreen.tsx` | Log in, Register, and "Play on one device". |
| `online/GameListScreen.tsx` | "Your games" and "Open games" with the time each has left, New game, and Log out. |
| `online/view.ts` | The view of a stored game for the person looking: the game master, someone in a seat, someone who has asked, or someone who has not. |
| `online/OnlineGamePage.tsx` | A game's page: the setup screen with the switch on, the game's name and "Game lasts"; the requests with Accept and Decline for the game master; the notices of §4 and of the races; "<name> is choosing its tools…" while it starts; and the game as it starts (decision 15). |
| `online/starting.ts` | What the game master's page does while a game is `starting`: makes the board, sends it, and has each computer choose, with `startChoosingTools` as on one device. It is a plain function over a clock and a way to send, tested without a browser. |
| `pages/settings.ts`, `App.tsx` | Which page an address asks for (Q64). |

The words of every notice are in one file, as `game/words.ts` is, so that Andrei can read them in one place.

### 6.6 The workflows

- `ci.yml`: the type check's fifth program, and the server's tests in `pnpm test`.
- `deploy.yml` and `deploy.sh`: unchanged in shape. After the commit check, the script also asks the new address's `/api/health`, which reads and writes one value in a Durable Object, so that a preview without its objects fails the deploy and is not posted.
- The Playwright tests are served by the Worker in Cloudflare's local runtime, not by Vite's preview, so that one browser test can use accounts.

---

## 7. The parts of §1, and where each is met

| Part | Where |
|---|---|
| 1. `protocol` and `session` | §6.2, §6.3 |
| 2. The server | §6.4 |
| 3. Accounts | §5, decisions 6 and 7; §6.4 `auth/` |
| 4. The game list | `session/listing.ts`, `server/lobby.ts`, `GameListScreen.tsx` |
| 5. The one setup screen | §5, decision 12; §6.5 |
| 6. Starting | §5, decisions 8 to 10; `session/setup.ts`, `online/starting.ts` |
| Each preview has its own accounts and games | §2, §6.4 `wrangler.jsonc`, §6.6 |

---

## 8. What follows from an answer other than the one recommended

- **Q64, A.** `App.tsx` opens `OnlinePage` at the address, and the game on one device moves to `?page=device`, which "Play on one device" opens. The browser tests of phases 3 and 4 open that address.
- **Q65, B.** `setup.removePlayer` and its button are left out. **C.** Start is allowed with people's tools missing, and those seats are added to the ones the game master's page chooses for; `acceptComputerTools` takes them too.
- **Q66, B.** One line of `applySetupAction` goes, and the notice "The board changed" stays.

---

## 9. Tests

### 9.1 In Vitest, beside the code

- **`session/setup.test.ts`:** every branch of `applySetupAction` on small hand-made setups, named after the statement of GDD §11 it holds: the number never below the seats filled; a request accepted only while a Human seat is free; seat 1 the game master's; the first free seat taken; a declined person told and able to ask again; withdrawing and leaving; renaming computers; the two picture clashes; tools only on one's own seat; Start refused while someone is choosing; Start with nobody else joined; computers in the empty seats named "Computer n"; the lifetime's four choices, counted from creation; cancelling.
- **The races,** each as two messages in both orders: two people taking one picture; an edit of a request that crosses the answer; a change to a seat that has just changed hands; an accept that crosses a withdrawal; a Start that crosses a change of tools.
- **Over many random runs of setup messages from several users:** no two seats hold one picture; the seats are always as many as the number of players; nobody is in two seats or both seated and waiting; the game master is always seated; the state is never changed in place; what is refused changes nothing.
- **The start:** a board with another stamp, seed or size refused; computers' tools accepted only in turn order; the game made is `createGame` of exactly what was chosen; with "Shuffle seats" on, the order comes from the draws passed in, and each person's tools go with them.
- **`session/session.test.ts`** on in-memory ports: who is sent what; the row reported after each change; a reload in `starting` carries on; the time running out before the start; deletion 7 days after.
- **`protocol`:** every message survives `encode` and `decode`; an unknown type is refused; the stamp changes with a rule, a knob or the version, and not with the order of keys.
- **`server/auth`:** registering, the rules for names and passwords, capitals, a taken name, a wrong password answered as an unknown user is, a login that ends after 30 days by the clock passed in, logging out.
- **The pages:** `SetupView` of a local setup gives the screen of phase 4 unchanged, as markup; the view of a stored game for each of the four people who can look at it; `online/starting.ts` with a clock moved by hand; the two conversions of §4, there and back.

### 9.2 The server in Cloudflare's local runtime

`apps/server/test/worker.test.ts` starts the Worker with its Durable Objects through Wrangler, as AdventureGame's does, and plays the "Done when" of §1 with two users over real requests and sockets: register, log in, the same list on both, create, ask, the picture clash, accept, tools, Start refused and then allowed, the board refused from a stale stamp and accepted from a true one, the computers' tools, and the game on both sockets. Then a third user, declined. It needs Node, so it is in the tests' program of the type check and not in the server's own.

### 9.3 In a headless browser

`apps/web/e2e/online.spec.ts`: two browsers, each with its own cookies, at the size of a phone. One registers, opens New game, names it and chooses tools; the other registers, finds it under "Open games", asks, is accepted and chooses tools; the first starts it with a third seat left empty; both see the computer choose and then the same game. The games of phases 3 and 4 run as before.

### 9.4 What does not change

No reference file moves: this phase touches neither the generator nor a rule. The tests of the game and the three scripted games stay as they are but for the address they open, if Q64 is answered A.

---

## 10. The order of the work

Each step is a commit that passes both checks.

1. **Prove the host.** The Worker with one Durable Object behind `/api/health`, the settings for previews, and the deploy's new check. The pull request is opened here, so that its preview shows whether Andrei's account gives each preview its own SQLite-backed objects. If it does not, the fallback is AdventureGame's: one preview Worker shared by all pull requests, in an environment of its own.
2. **`config` and `protocol`.**
3. **`session`: the setup,** with its tests, the races and the random runs.
4. **`session`: the start and the lifetime.**
5. **The accounts,** and the Worker's endpoints.
6. **The lobby and the game objects,** and the server's test in the local runtime.
7. **`SetupView`,** with the one-device screen unchanged on it.
8. **The online pages:** login, the list, a game's page.
9. **The start on the game master's page,** and the game as it starts.
10. **The browser test,** and the documents: `STACK.md`, `ARCHITECTURE.md`, the GDD's readings, the register, and "What actually landed".

---

## 11. Not in this phase

- Playing a turn online, "Away", the turn log across turns missed, "Your turn" in the tab and the list: phase 6.
- Resigning, the game master's controls during play, the game's message board, the end of a started game by time: phase 6.
- The message board of the game list, its checks and the moderator's tools: phase 7.
- Two people sharing one device in an online game: GDD §11.2 says not yet.
- Resetting a forgotten password, passing the game master's role on, watching without playing: `IMPLEMENTATION_PLAN.md` §6.
- Any limit on how many accounts or games someone may make. The GDD has none. §12 says what that leaves open.

---

## 12. What could go wrong

| What | Then |
|---|---|
| Previews do not get Durable Objects of their own on Andrei's account, or not SQLite-backed ones | Step 1 shows it on the first push. The fallback is one shared preview Worker, as AdventureGame has, and `STACK.md` says so. |
| The free plan's limit on computing time stops a password being hashed | AdventureGame hashes the same way on the same account. Step 5 measures it on the preview; the count is one number in the config, and the stored record names it. |
| The local runtime does not start in the Test check | `unstable_startWorker` is in the pinned Wrangler and AdventureGame's check uses it. The fallback is Cloudflare's Vitest plugin, which now takes Vitest 5. |
| A started game stored now cannot be played by phase 6 | It carries a format number, and what is stored is the setup and `createGame`'s own state, which phase 6 needs as they are. Under Q64's B nobody is sent to the online pages on the live site before then. |
| Anyone who finds the address can register and make games | Sizes are capped (§4), a game ends by its lifetime, and a closed one is deleted. There is no limit on how many, since the GDD has none. If the live site is ever misused, a limit is a question for Andrei, not a default. |
| Someone else registers "Andrei" on the live site | Phase 7 marks Andrei's account as a moderator's by its username (GDD §11.3). He should register on the live site once this is merged. |
| The setup screen changes for one device while it is rebuilt on `SetupView` | A test holds its markup to what phase 4 built, and the scripted games of phases 3 and 4 tap through it. |
| A cookie is not sent with a socket in some browser | Step 6's test and the browser test both open sockets with it. The fallback is AdventureGame's token in the socket's address. |
