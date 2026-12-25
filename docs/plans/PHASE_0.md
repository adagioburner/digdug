# Phase 0, in detail: the workspace, the checks and the preview site

Written on 2026-12-25 by Fable 5.2 at extra-high effort, before any code, as the project's rules ask. The coding follows it on Opus 5.6 at extra-high effort. What actually landed is written back into [`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) under phase 0, and where the two differ, that file is the true one.

This plan decides no rule and no number of the game. It is engineering only: how the seven items of phase 0 are built. Everything it takes from the design is cited to [`GDD.md`](../../GDD.md) or to a question in [`OPEN_QUESTIONS.md`](../OPEN_QUESTIONS.md).

---

## 1. What phase 0 has to deliver

From `IMPLEMENTATION_PLAN.md`, phase 0:

1. The pnpm workspace and strict TypeScript settings, with the layout of the plan's §4 as empty packages.
2. `config`: every row of GDD §9 under Andrei's names. `board_width` and `board_height` have no value yet and say so when read.
3. A seeded random number generator in `core`, and the test that keeps the clock and the system's random numbers out of `packages/`.
4. Vitest, tests beside the code they cover, and `golden/` with a README. The first reference file is the generator's number stream.
5. The checks: Typecheck and Test on every pull request and on main.
6. The deploy workflow, proven with a placeholder page that names the commit it was built from.
7. `docs/STACK.md` and `docs/ARCHITECTURE.md`, and a README that says how to look at the work.

**Done when:** a pull request shows two green checks and a preview link that opens on a phone, and merging it updates the live address.

---

## 2. What was checked before planning

| Checked | Found | Source |
|---|---|---|
| Worker Previews exist and fit | `wrangler preview --name pr-N` creates or updates one preview per pull request under the same Worker, at `pr-N-<worker>.<subdomain>.workers.dev`. A Worker that only serves pages is supported: the documented settings for one are the pages folder and an empty `previews` block. No production deploy is needed first. Free plan: 100 previews per Worker, the least recently used deleted when full. | Cloudflare's docs, read 2026-12-25: [Previews](https://developers.cloudflare.com/workers/previews/), [Get started](https://developers.cloudflare.com/workers/previews/get-started/), [Configuration](https://developers.cloudflare.com/workers/previews/configuration/), [Examples](https://developers.cloudflare.com/workers/previews/examples/) |
| The feature's status | Wrangler 4.177.0 labels `wrangler preview` "open beta". So the fallback of the plan's §5 stays real. | `wrangler preview --help`, wrangler 4.177.0 |
| How to read the preview's address | Wrangler writes a line of JSON for every deploy to the file named by `WRANGLER_OUTPUT_FILE_PATH`: `preview_urls` for a preview, `targets` for a live deploy. Reading that file does not depend on what Wrangler prints. | wrangler 4.177.0's code |
| The preview needs a workers.dev address | A preview has an address only if the Worker's workers.dev addresses are on. The settings say so outright: `workers_dev: true` and `preview_urls: true`. | wrangler 4.177.0's code |
| Tool versions | Node 22.24 in the working container, as in AdventureGame's checks. pnpm 10.0.0. TypeScript 7.1.2, the current release, accepts every strict setting AdventureGame uses. Vitest 5.1, Vite 8.4, React 19.3. Wrangler needs Node 22.19 or later. | `npm view`, and a trial run of `tsc` 7.1.2 |
| AdventureGame's setup | Its workspace, its three settings files for the type check, its Vitest conventions, its `golden/` README, its random number generator and its two workflows, at commit `4012534`. | `adagioburner/AdventureGame` |
| The repository | Public. So the logs of every check are public too, and the workflows print no account details. | GitHub |

---

## 3. Decisions of this plan, with reasons

All are engineering. None is a rule or a number of the game.

1. **TypeScript 7.1, not AdventureGame's 6.** It is the current release, it accepts the same strict settings, and nothing here uses the compiler as a library. A new project has no reason to start one major version behind.
2. **Node 22 and pnpm 10.0.0, as AdventureGame.** They are what the working containers run, so a coding thread and the checks run the same tools. Node 22 leaves long-term support in April 2027; the version is one line in each workflow.
3. **One Worker named `digdug`, serving pages only, for now.** Its settings live in `apps/server/wrangler.jsonc`, where the server's code will join them in phase 5. Phase 0 adds no server code and no Durable Object: those belong to phase 5, and a Durable Object class added now would stay in the live Worker's history.
4. **Per pull request previews through `wrangler preview`,** named `pr-<number>`, removed when the pull request closes. If Andrei's account refuses them, the fallback is AdventureGame's one shared preview Worker, and it is built only then.
5. **The preview is built from the pull request's own last commit,** not from GitHub's trial merge with main, so the commit the page names is one Andrei can find in the pull request. Typecheck and Test still run on the trial merge, which is the stricter check.
6. **Every deploy checks itself.** After deploying, the workflow fetches the new address and looks for the commit it just built. Only then does it post the link. A posted link is therefore a proven one.
7. **A number that is not decided is data, not a trap.** `board_width`, `board_height` and the number of excavator pictures are held as a marker naming their question, and `read(config, name)` fails on a marker. The config stays plain data that can be copied, compared and sent, and a tool can try a candidate value by overriding the row (phase 1's board page needs exactly that).
8. **A test ties the config to GDD §9.** The config carries a table of §9's rows as the GDD words them. A test reads `GDD.md` and fails if §9 and that table differ, or if a config value belongs to no row. A change to §9 then cannot merge without the config being looked at in the same pull request.
9. **The placeholder page also lists §9 as the code holds it.** Showing the commit is what the plan asks. The list costs little, proves that the page really imports the shared `config` package through the whole build and deploy, and lets Andrei check the numbers on his phone instead of reading TypeScript.
10. **The two tests that read the repository's own files live in `tools/harness`.** Only `tools/` may use Node's file access, and the plan's layout has no other place for them.
11. **No linter or formatter.** The plan asks for two checks, and the strict compiler settings carry the load, as in AdventureGame.

---

## 4. The files

```
package.json  pnpm-workspace.yaml  pnpm-lock.yaml  .gitignore
tsconfig.base.json  tsconfig.json  vitest.config.ts
packages/
  config/     src: index, setting, vocabulary, types, game, play, engineering, gdd, and tests
  core/       src: index, rng, rng.test
  boardgen/   src: index (empty)
  ai/         src: index (empty)
  protocol/   src: index (empty)
  session/    src: index (empty)
apps/
  web/        index.html, vite.config.ts, tsconfig.json, src: main, App, format, format.test, env.d.ts, style.css
  server/     wrangler.jsonc (no code yet)
tools/
  tsconfig.json
  harness/    src: index (empty), repo, purity, purity.test, gdd-config.test
golden/
  README.md
  rng/sfc32-seed-digdug.txt
.github/workflows/ci.yml  deploy.yml
docs/STACK.md  docs/ARCHITECTURE.md
```

### 4.1 The workspace

- Root `package.json`: private, `"type": "module"`, `"packageManager": "pnpm@10.0.0"`, `"engines": { "node": ">=22.19" }`. Dev dependencies: `typescript` ^7.1.2, `vitest` ^5.1.2, `@types/node` ^22.
- Scripts: `typecheck` (three programs, below), `test` (`vitest run`), `test:watch`, `test:update-golden` (`vitest run -u`), `dev` and `build` (the web app).
- `pnpm-workspace.yaml`: `packages/*`, `apps/*`, `tools/*`.
- Package names: `@digdug/config`, `@digdug/core`, `@digdug/boardgen`, `@digdug/ai`, `@digdug/protocol`, `@digdug/session`, `@digdug/web`, `@digdug/server`, `@digdug/harness`. Each is private, version 0.0.0, and points `main` and `types` at `src/index.ts`. There is no build step for packages.
- A package depends on another (`workspace:*`) only once it imports it. In phase 0 that is `web` and `harness` on `config`.
- An empty package is a `package.json` and a `src/index.ts` holding a comment (what will live there, and in which phase) and `export {};`.
- `tsconfig.base.json`: AdventureGame's settings. `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `isolatedModules`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `rewriteRelativeImportExtensions`, `noEmit`, `target` and `lib` ES2022, `module` ESNext, `moduleResolution` bundler, `types: []`, and `paths` mapping `@digdug/*` to `./packages/*/src/index.ts`.
- Three programs for the type check, each seeing only what its code may use:
  - `tsconfig.json`: `packages/*/src` and `vitest.config.ts`. No DOM, no Node.
  - `apps/web/tsconfig.json`: adds the DOM, JSX and Vite's client types.
  - `tools/tsconfig.json`: adds Node's types.
  - `apps/server` gets its own in phase 5, when it has code.
- `.gitignore`: `node_modules/`, `dist/`, `out/`, `coverage/`, `.wrangler/`, `*.tsbuildinfo`, `.DS_Store`, `.env`, `.env.local`.

### 4.2 `config`

No dependencies. Three parts, never merged, under one `Config`:

| Part | Holds | Rule |
|---|---|---|
| `game` | GDD §9, first table: the game itself | Exactly §9's rows |
| `play` | GDD §9, second table: the numbers of §11, who plays and how | Exactly §9's rows |
| `engineering` | Numbers the code adds for itself | Empty in phase 0. The board generator's knobs are the first, in phase 1. |

**Names.** Andrei's six names are kept letter for letter: `board_width`, `board_height`, `n_rock_types`, `n_tools_max`, `starting_money`, `market_size`. The other rows are numbers he gave without naming, so the code names them in the same style, and each carries a comment with the GDD's own wording and its source tag.

**`vocabulary.ts`.** `ROCK_TYPES`: sand, clay, ice, limestone, slate, granite, basalt, in that order, from the top of the board down (GDD §2, Q26, Q29). `RockType` is the type of its members.

**`setting.ts`.**

- `NotDecided`: `{ not_decided: true, question, first_to_try? }`. `question` is the register's number, such as `'Q13'`.
- `Setting<T>` is `T | NotDecided`.
- `isNotDecided(value)`.
- `NotDecidedError`, with `parameter` and `question`, and a message that names both and points at `docs/OPEN_QUESTIONS.md`.
- `read(part, key)`: returns the value, or throws `NotDecidedError`. Its return type leaves `NotDecided` out, so code that needs the number must go through it.

**`game.ts`: `GAME_CONFIG`, every row of the first table.**

| GDD §9 row | Key | Value |
|---|---|---|
| `board_width` | `board_width` | not decided, Q13; `first_to_try: 10` (Q17) |
| `board_height` | `board_height` | not decided, Q13 |
| `n_rock_types` | `n_rock_types`, `rock_types` | 7, and `ROCK_TYPES` |
| `n_tools_max` | `n_tools_max` | 3 |
| `starting_money` | `starting_money` | 50 |
| `market_size` | `market_size` | 5 |
| Players in a game | `players` | `{ min: 2, max: 6 }` |
| Tools a player starts with | `starting_tools` | 1 |
| Fee for using someone else's excavator | `excavator_fee` | 1 |
| Tools a player may buy in a turn | `purchases_per_turn_max` | `'no limit'` (typed as a number or `'no limit'`) |
| Reward for a gold nugget | `nugget_reward` | 5 |
| Starting price of a market tool | `market_starting_price` | 10 |
| Price drop each turn | `market_price_drop` | 1 |
| Price at which a market tool is replaced | `market_replacement_price` | 0 |
| How likely each rock is when a market tool is drawn | `market_draw_weights` | a weight for each rock, all 1: equal, for now (Q39) |
| Average distance between gold nuggets | `nugget_distance_average` | `{ min: 2, max: 4 }` |
| Width a rock cluster typically blocks | `cluster_width_share` | `{ min: 0.25, max: 0.5 }` |

The last two are aims for the board generator, which phase 1 measures boards against. They are Andrei's numbers, so they live here.

**`play.ts`: `PLAY_CONFIG`, every row of the second table.**

| GDD §9 row | Key | Value |
|---|---|---|
| Seconds a computer player thinks for a move | `computer_thinking_seconds` | `{ start: 10, min: 1, max: 60 }` |
| Seconds the computer thinks for a seat someone resigned | `resigned_seat_thinking_seconds` | 10 |
| Exploration constant of the computer player's search | `search_exploration_constant` | `Math.SQRT2` |
| Days an online game lasts | `online_game_days` | `{ choices: [1, 3, 7, 14], start: 3 }` |
| Longest an online game can be extended to | `online_game_extension` | `{ max_days: 14, step_days: 1 }` |
| Days a finished or cancelled game is kept | `closed_game_kept_days` | 7 |
| Seconds between the signals an open page sends | `page_signal_seconds` | 20 |
| Seconds of silence before a player shows as away | `away_after_seconds` | 60 |
| Longest post on a message board | `post_max_characters` | 500 |
| Days a post stays on the site's message board | `site_post_kept_days` | 14 |
| Length of a username | `username_length` | `{ min: 3, max: 20 }` |
| Shortest password | `password_min_length` | 8 |
| Days a login lasts | `login_days` | 30 |
| Excavator pictures to choose from | `excavator_pictures` | not decided, Q43 |

Which characters a username may hold is a rule, not a number, and is built with the accounts in phase 5.

**`gdd.ts`: `GDD_ROWS`.** One entry for each row above: which table, the GDD's three cells word for word (parameter, value, source), and the keys that hold it. The test of §4.5 and the placeholder page both read it.

**`index.ts`.** Exports all of it, and `DEFAULT_CONFIG = { game, play, engineering }`.

**Tests beside the code:**

- `read` returns a decided value, and throws `NotDecidedError` naming `board_width` and Q13, `board_height` and Q13, `excavator_pictures` and Q43.
- A candidate value overriding a not decided row is read back as that value.
- `n_rock_types` equals the number of `rock_types`, with no rock twice.
- `market_draw_weights` has a weight for exactly the rocks of `rock_types`.
- Every range has `min` no greater than `max`.
- Every key of `GAME_CONFIG` and `PLAY_CONFIG` is held by exactly one row of `GDD_ROWS`, and every row holds at least one key that exists.
- A row whose GDD name is in code style (Andrei's names) is held under exactly that name.

### 4.3 `core`: the random number generator

`packages/core/src/rng.ts`, carried over from AdventureGame's, which is proven there: the sfc32 generator, seeded from a string through the xmur3 hash.

- `Seed` is a string. `createRng(seed)` returns an `Rng`.
- `Rng`: `nextUint32`, `nextFloat` (0 up to but not including 1), `nextInt(maxExclusive)`, `nextIntInclusive(min, max)`, `pick`, `weightedPick`, `shuffle` (returns a new array), `fork(label)` (a separate stream that leaves the parent untouched).
- Not carried over: `rngOver` and `friendlySeed`. Nothing in phase 0 or the plan's phase 1 and 2 calls for them, and they come when something does.
- Tests, carried over with it: the same seed gives the same stream and another seed another; each accessor keeps its bounds and rejects bad input; `weightedPick` honours weights; `shuffle` permutes without changing its input; `fork` is repeatable, differs from its parent and leaves it untouched.
- The reference file `golden/rng/sfc32-seed-digdug.txt`: the first 16 draws of each accessor for the seed `digdug`, one per line, written with `toMatchFileSnapshot`.
- A check made once while coding, and reported in the pull request: with the seed `adventure`, the carried-over generator gives AdventureGame's own committed stream. That proves the copy is exact.

### 4.4 Vitest and `golden/`

- `vitest.config.ts` at the root: tests are `{packages,apps,tools}/*/src/**/*.test.{ts,tsx}`, no globals, the Node environment.
- `golden/README.md`: what a reference file is, the convention (one file per snapshot, plain text, one record per line, the seed in the file's name), and when updating one is legitimate: a change is a finding, either a bug to fix or an intended change to explain in the pull request before running `pnpm run test:update-golden`. It names `rng/` as the file every later one rests on.

### 4.5 `tools/harness`: the two tests that read the repository

- `repo.ts`: the repository's root, and reading and listing its files.
- `purity.ts` and `purity.test.ts`. `findClockAndRandomUses(source)` strips comments and quoted strings, then reports any use of `Math.random`, `Date`, `performance`, `crypto`, `setTimeout` or `setInterval`. The test runs it over every `.ts` file under `packages/*/src`, fails with the file, line and name of each use, and fails too if it found no files to scan. A second test plants each forbidden use in a sample and checks the alarm rings, and that a mention in a comment or a string does not ring it.
- `gdd-config.test.ts`. Reads `GDD.md`, takes the two tables of §9, and checks them cell for cell against `GDD_ROWS`, in order.

### 4.6 `apps/web`: the placeholder page

Vite and React, no other library. As in AdventureGame, no React plugin: Vite compiles JSX itself.

- `index.html`: the title "Dig It Up" (Q18), the phone viewport line, and `<meta name="build-commit" content="%VITE_BUILD_COMMIT%">`, which Vite fills in at build time and the deploy workflow looks for.
- The commit comes in as `VITE_BUILD_COMMIT`, and the repository's address as `VITE_BUILD_REPOSITORY_URL`, both set by the workflow. `env.d.ts` types them. Nothing in the page or its build settings touches Node or the clock.
- The page, phone first:
  - "Dig It Up".
  - That nothing can be played yet, and what the page is for: every pull request gets its own copy of the site, and merging to main updates the live one.
  - "Built from commit `abc1234`", linked to that commit on GitHub. A local build says it is a local build.
  - "The game's numbers": every row of `GDD_ROWS`, with the GDD's wording and the value the code holds. A row that is not decided says so, with its question and, for `board_width`, the 10 to try first.
- `format.ts` turns a config value into words (a number, a range as "2 to 6", a list, a weight for each rock, `'no limit'`, not decided), with tests beside it.
- Scripts: `dev`, `build` (to `apps/web/dist`), `preview`.

Phase 1 replaces this page with the board page.

### 4.7 `apps/server`: the Worker's settings

`wrangler.jsonc`:

- `name`: `digdug`. The site's address uses the repository's name unless Andrei asks for another (the plan, phase 0, item 6).
- `compatibility_date`: `2026-12-01`.
- `workers_dev: true` and `preview_urls: true`.
- `assets.directory`: `../web/dist`.
- `previews: {}`.

`package.json` pins `wrangler` at exactly 4.177.0, as AdventureGame pins its own: the tool that deploys does not move without a pull request.

### 4.8 The workflows

**`ci.yml`, "CI".** On every pull request and every push to main. Two jobs, `Typecheck` and `Test`, each: check out, set up pnpm from `packageManager`, Node 22 with pnpm's cache, `pnpm install --frozen-lockfile`, then `pnpm run typecheck` or `pnpm test`. A newer push to a pull request cancels the older run; a run on main is never cancelled. Read-only permissions.

**`deploy.yml`, "Deploy".** On pushes to main, and on pull requests being opened, pushed to, reopened and closed.

- Every job starts by looking for the two Cloudflare secrets. Without them (a pull request from a fork never sees them) it says so and deploys nothing.
- **`Preview`**, on a pull request that is not closing:
  1. Check out the pull request's last commit. Install with the locked versions.
  2. Build the page with that commit's id.
  3. `wrangler preview --name pr-<number>` from `apps/server`.
  4. Read the preview's address from Wrangler's output file.
  5. Fetch the address, with retries while a new address comes up, and require the commit's id in the page.
  6. Post the address on the pull request, in one comment that later pushes update, and in the run's summary.
- **`Live`**, on a push to main: the same build, `wrangler deploy`, the same self-check on the live address, and the address in the run's summary.
- **`Remove preview`**, on a pull request closing: `wrangler preview delete --name pr-<number>`.
- One deploy at a time for each target: a newer push to a pull request replaces a preview deploy still running, and a deploy of main always runs to the end.
- Permissions: read the code; write to pull requests for the comment only, in the `Preview` job only.
- The logs are public. The workflow prints addresses and commit ids, and nothing from the account.

### 4.9 The documents

- **`docs/STACK.md`**: the plan's §3 moved in (the stack table and why SVG), with the versions pinned in §2 and §3 above, the conventions for tests and reference files, the three type check programs, and how the site is hosted and previewed.
- **`docs/ARCHITECTURE.md`**: the plan's §4 moved in (the layout and the five rules), with what exists after phase 0: the shape of the config, `read`, the GDD check, the generator, the purity check, the placeholder page and the deploy path.
- **`docs/IMPLEMENTATION_PLAN.md`**: the status line corrected to agreed, with Andrei's words; §3 and §4 cut down to pointers at the two new files, keeping their numbers so nothing that cites them breaks; phase 0 marked done with "What actually landed"; §7 and §9 brought in line.
- **`README.md`**: what the project is, the documents, the layout, how to look at the work without installing anything (the preview link on each pull request, the live address, the reference files on GitHub, the two checks), and the commands for working on it.
- **`GDD.md`** and **`docs/OPEN_QUESTIONS.md`**: only the sentences that say the plan is "not agreed yet", corrected with the source. No rule or number changes.

---

## 5. How it is verified before the pull request

1. `pnpm install`, then `pnpm run typecheck` and `pnpm test`, all green.
2. Each alarm is seen to ring once: a planted `Math.random()` in a package fails the purity test; a changed cell in a copy of GDD §9 fails the GDD test; a changed draw fails the reference file.
3. The generator reproduces AdventureGame's committed stream for the seed `adventure`.
4. `pnpm build`, then the built page opened in a headless browser at a phone's size (360 by 740): it reads well, shows the commit it was given, and lists every row of §9.
5. `wrangler deploy --dry-run` accepts the settings.

Then, on the pull request itself:

6. Typecheck and Test are green.
7. The Preview job is green, its comment carries the address, and the address serves the page naming the pull request's last commit. This is also the first proof that the two Cloudflare secrets work.

And after the merge:

8. The Live job is green and the live address names main's commit. The preview is removed.

---

## 6. What could go wrong, and what happens then

| If | Then |
|---|---|
| The API token cannot create Workers or previews | The Preview job fails with Wrangler's message. It is reported to Andrei with what the token needs: permission to edit Workers Scripts on his account. |
| His account refuses Worker Previews, or the open beta misbehaves | The fallback of the plan's §5: one shared preview Worker, `digdug-preview`, deployed with `wrangler deploy --env preview`, as AdventureGame does. It shows whichever pull request pushed last. |
| A new address is slow to come up | The self-check retries for about two minutes before failing. |
| The self-check finds an older commit | The job fails and posts no link, so a stale page is never offered for review. |

---

## 7. Not in phase 0

- Any rule of the game, the hex grid or the board: phases 1 and 2.
- Server code, Durable Objects, accounts: phase 5.
- A test that drives the page in a browser: phase 3, with the first game screens.
- Making Typecheck and Test required on main. That is a repository setting only Andrei can change, and he is asked once the pull request is green.

---

## 8. What Andrei is asked

Nothing before the work starts. After the pull request is up:

1. Open the preview link on his phone.
2. Merge when content, which puts the live site up.
3. Make Typecheck and Test required on main, under the repository's settings, if he wants them enforced.
