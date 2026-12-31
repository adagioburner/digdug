# Tech stack

Agreed on 2026-12-25 (Q36, GDD §11.8): AdventureGame's stack with one change, the board drawn as SVG and not with PixiJS.

## The choices

| Choice | Decision | Why |
|---|---|---|
| Language | TypeScript everywhere, strict settings | One rules engine is then the same code in the page, on the server, in the computer player and in the tools. What a page offers a player to tap is the very check the server will make. |
| Workspace | pnpm, with `packages/`, `apps/` and `tools/` | As AdventureGame. The lockfile pins every tool, so a pull request and Andrei's preview run the same code. |
| Tests | Vitest, with committed reference files in `golden/` | As AdventureGame. A board or a game is an exact function of its seed, so a committed copy is the cheapest alarm there is. |
| A game played by taps | Playwright, in Chromium | As the plan asks of phase 3. It is the one test that needs a browser: everything else about the pages is plain functions, or markup checked as text. |
| Pages | Vite and React | As AdventureGame. Setup screens, lists and panels are ordinary forms. |
| The board on screen | **SVG, not PixiJS** | See below. |
| Online games | Cloudflare Workers and Durable Objects, behind adapters | Decided: GDD §11.8. |

**Why SVG for the board.** AdventureGame draws about 240 map spaces with layered art under constant panning and zooming, which is what PixiJS is for. It came at a price: that repository carries a patch to the library for a lost graphics context, and a special import so that it runs under a strict security policy. Digdug's board is a few hundred hexes that change one at a time:

- a board larger than the screen scrolls with the phone's own scrolling, and zooms by being drawn larger, so there is no camera to write;
- each hex is its own element, so tapping one needs no hit-testing code, and tests can find a hex by its position;
- the seven textures are SVG patterns, colour plus pattern (Q29), kept as text in the repository (`apps/web/src/board/textures.tsx`);
- it stays sharp at any zoom.

The board sits behind one component, so it can be redrawn on a canvas later if a phone ever struggles.

## Versions

| Tool | Version | Where it is set |
|---|---|---|
| Node | 22 | The workflows; `engines` in `package.json` asks for 22.19 or later |
| pnpm | 10.0.0 | `packageManager` in `package.json` |
| TypeScript | 7.1 | `package.json` |
| Vitest | 5.1 | `package.json` |
| Vite, React | 8.4, 19.3 | `apps/web/package.json` |
| Playwright | 1.63.0 exactly, since each release wants a browser of its own | `apps/web/package.json` |
| Wrangler, Cloudflare's tool | 4.177.0 exactly | `apps/server/package.json` |

`pnpm-lock.yaml` pins the exact release of each, and the checks refuse to run if it is behind. TypeScript is one major version ahead of AdventureGame's: it was the current release when this repository started. Node 22 is supported until April 2027.

The packages need no library at run time. Fewer libraries means fewer places where an update could change a board that a seed gives.

## The type check

`pnpm run typecheck` runs five programs, so that code sees only what it will have where it runs:

| Program | Covers | Has |
|---|---|---|
| `tsconfig.json` | `packages/`, without the tests | Neither the browser nor Node |
| `apps/web/tsconfig.json` | The pages, without their tests | The browser |
| `apps/server/tsconfig.json` | The server, without its tests | Cloudflare's runtime, and neither the browser nor Node |
| `tools/tsconfig.json` | `tools/` | Node |
| `tsconfig.tests.json` | The tests of the packages and the apps | Both |

The tests are apart because Vitest's own types bring in Node's. In one program with the tests, a package that used Node by mistake would pass.

There is no build step for the packages: Vite and Vitest read the TypeScript as it is, and so does Node, which is how `pnpm board` runs. Node can only erase types, not translate the few parts of TypeScript that are more than types, such as enums; the setting `erasableSyntaxOnly` makes the type check refuse those. No linter or formatter is set up.

## The tests

- `pnpm test` runs all of them once but the one below. Each sits beside the code it covers, as `*.test.ts`.
- The tests of the whole server are in `apps/server/test`. They start the Worker with its Durable Objects in Cloudflare's own runtime on this machine, through Wrangler, with nothing stored, and talk to it over requests and sockets. They run with the rest.
- `pnpm run test:e2e` builds the pages, serves them with that same Worker, and plays on them by taps, at the size of a small phone (`apps/web/e2e/`): whole games between two people, between a person and a computer, and between computers, and an online game set up and started by two people with a browser each. It takes about three minutes. The browser has to be there: `pnpm --filter @digdug/web exec playwright install chromium` fetches it. The Test check runs it last.
- Reference files are in [`golden/`](../golden/README.md), which says when updating one is legitimate.
- Tests that read the repository's own files, and those that play whole games between stand-ins, are in `tools/harness`. Only `tools/` may use Node.

## Hosting

The site is one Cloudflare Worker named `digdug`, set up in `apps/server/wrangler.jsonc`. It serves the built pages, and answers what is under `/api/` itself: the accounts, the game list and the games, which are kept in Durable Objects with SQLite storage, the only kind the free plan runs. `pnpm run site` runs all of it on this machine.

- **Pull requests** each get a preview at an address of their own, `pr-<number>-digdug.<account>.workers.dev`, through Cloudflare's [Worker Previews](https://developers.cloudflare.com/workers/previews/). Each has its own accounts and games, which is why the bindings stand twice in the settings: a preview does not get those at the top. It is deleted when the pull request closes. Wrangler still calls the feature an open beta; if it fails us, the fallback is AdventureGame's one preview site shared by all pull requests.
- **Main** is the live site, at `digdug.<account>.workers.dev`, updated by every merge.
- **Every deploy is checked.** The page carries the commit it was built from. After deploying, the workflow opens the address and looks for that commit, asks `/api/health` whether the server can store something and read it back, and only then posts the link.

The two secrets it needs, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, are set on the repository. The token must be allowed to edit Workers Scripts. A pull request from a fork never sees them, so it is checked but not deployed.
