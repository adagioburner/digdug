# Game Design Document: Digdug

Status: first draft of the rules, from Andrei's first statement of them on 2026-12-25 and his answers to Q1 to Q12, Q13 to Q15, Q20 to Q24 and Q26 to Q29 the same day, with the one-place rule of §4 he added at 17:58 UTC. Nothing here is implemented, and no tech stack or build plan has been chosen.

This file is the single source of truth. If it doesn't say something, it isn't decided. Every statement carries a tag saying where it came from:

| Tag | Meaning |
|---|---|
| `[SOURCE ¶n]` | Andrei's rules message of 2026-12-25, paragraph n. The message is kept word for word in §10. |
| `[SOURCE chat, date, Qn]` | Something else Andrei said in the project chat, with its date. Qn is the question in the register that it answers, where his words are quoted. |
| `[INFERRED ¶n]` | Not said outright, but follows from paragraph n. Andrei can strike any of these. |
| `[OPEN Qn]` | Not decided. The question is in [`docs/OPEN_QUESTIONS.md`](./docs/OPEN_QUESTIONS.md); do not fill it in. |

---

## 1. Overview

[SOURCE chat, 2026-12-25] An online multiplayer game.

[SOURCE ¶6] The goal of the game is to end up with the most money when all gold nuggets have been dug out.

[SOURCE chat, 2026-12-25, Q13] A game takes 2 to 6 players.

[OPEN Q16] Whether there are computer players or play on one device, and whether turns are timed. [OPEN Q18] Whether Digdug is the game's name.

---

## 2. The Board

[SOURCE ¶1] The board is a rectangular hex grid, `board_width` x `board_height`, representing a monolith.

[SOURCE ¶1] Each hex is either filled with one of several types of rock (`n_rock_types`), or is a gold nugget.

[SOURCE ¶1] Rocks of the same kind tend to cluster.

[SOURCE chat, 2026-12-25, Q13] The board's width is set "so it fits comfortably into the screen of a phone, with hexes still clickable", and its depth is "enough to work for a 10-15 round game". No numbers are fixed yet.

[SOURCE chat, 2026-12-25, Q13] These are starting values: "We will probably change all these numbers but we need to start with something".

[SOURCE chat, 2026-12-25, Q15] Which rock types are more common changes with depth: "it starts with mostly sand, clay, and sandstone, and goes down to granite and basalt."

[SOURCE chat, 2026-12-25, Q15] Clusters "should be big enough to typically block a quarter to half width, though it should still be possible to dig around them."

[SOURCE chat, 2026-12-25, Q15] Gold nuggets are common, "about 2-4 hexes apart on average". The aim: "There should be enough gold nuggets for everyone to be able to get at least one each turn; more later in the game."

[SOURCE chat, 2026-12-25, Q26] The seven rock types, from the top down: sand, clay, ice, limestone, slate, granite, basalt. Sand, clay, granite and basalt are Andrei's. Limestone and slate, and their place in the order, were chosen by Claude at his request ("Please improvise") and are his to change.

[SOURCE chat, 2026-12-25, Q29] Ice takes the place of sandstone, which Andrei named in Q15 and is no longer a rock type.

[SOURCE chat, 2026-12-25, Q29] The rock types need seven textures "that would be easy to tell apart, by color and pattern".

[SOURCE chat, 2026-12-25, Q27] Nuggets may touch each other "from time to time".

[SOURCE chat, 2026-12-25, Q4] Players see the whole board, all rocks and all nuggets, from the start. Andrei added that "hiding some far parts of the board can be an option later"; that is not decided.

[OPEN Q17] Which way the hexes point, and how a row's ends line up.

---

## 3. Excavators and Tools

[SOURCE ¶2] Each player owns an excavator with several tools, up to `n_tools_max`, that can be used to dig.

[SOURCE ¶2] Each tool can clear only one type of rock.

[SOURCE ¶4] Players start with an excavator and one tool of their choice, plus `starting_money`.

[SOURCE chat, 2026-12-25, Q9] The starting tool is free and of any type, and two players may choose the same.

[SOURCE chat, 2026-12-25, Q3] An excavator has no place on the board. Any player can dig any exposed hex anywhere.

[SOURCE chat, 2026-12-25, Q11] An excavator may hold two tools for the same rock.

---

## 4. Digging

[SOURCE ¶2] Digging means clearing a hex.

[SOURCE ¶2] You can only clear "exposed hexes" that are reachable from the surface. Clearing hexes exposes new ones.

[SOURCE chat, 2026-12-25, Q2] The surface is the top edge of the board only.

[SOURCE chat, 2026-12-25] On one turn a player can dig in only one place: "cleared hexes should form a connected set (including those where nuggets were)".

[SOURCE ¶2] One tool can be used only once during each player's turn.

[SOURCE chat, 2026-12-25, Q1] That is the only limit. In one turn a player can use each of their own tools once, plus each of everyone else's tools once if they pay.

[SOURCE chat, 2026-12-25, Q20] A tool someone else used on their turn can still be used by its owner on the owner's own turn.

[SOURCE ¶2] Players can use their own excavators as well as others'. When you use someone else's excavator, you pay that person 1 coin.

[SOURCE chat, 2026-12-25, Q5] The coin is paid for each dig with someone else's tool.

[SOURCE chat, 2026-12-25, Q21] The owner cannot refuse.

---

## 5. Gold Nuggets

[SOURCE ¶3] When you reach a gold nugget, that is, clear a hex next to it, you collect it and receive coins.

[SOURCE chat, 2026-12-25, Q15] The payout for each nugget is 5 coins. This replaces the 10 of ¶3: "let us change the payout for each one to 5".

[INFERRED ¶1, ¶3] No tool digs a nugget: a nugget is not rock, and it is collected by clearing a hex next to it.

[SOURCE chat, 2026-12-25, Q6] A collected nugget's hex becomes empty, and any nugget touching it is collected too, and so on along a chain. Andrei is "not sure if we will allow this situation": settled since: they may touch from time to time (§2, Q27).

[SOURCE chat, 2026-12-25, Q22] Clearing one hex next to two nuggets collects both.

---

## 6. The Market

[SOURCE ¶5] There are always `market_size` tools available to purchase.

[SOURCE ¶5] A tool's price starts at 10 coins and drops by 1 each turn.

[SOURCE ¶5] When the price reaches 0, the tool is substituted for another, chosen randomly.

[INFERRED ¶5] A tool is therefore never sold at 0; the lowest price anyone pays is 1.

[SOURCE ¶5] A player can purchase a tool on their turn for its current price. Its spot on the market is then substituted for a different random tool at 10.

[SOURCE ¶5] If a player's excavator has reached its maximum size, they need to first get rid of one tool to install a new one.

[SOURCE chat, 2026-12-25, Q7] Prices drop after every player's turn.

[SOURCE chat, 2026-12-25, Q8] A player may buy any number of tools in a turn, and can use them the same turn. Andrei: "we may introduce a cap later, but I think having excavators of limited capacity will be enough"; no cap is decided.

[SOURCE chat, 2026-12-25, Q10] A tool a player gets rid of is gone, for nothing.

[SOURCE chat, 2026-12-25, Q11] The market may hold two tools for the same rock at the same time.

[SOURCE chat, 2026-12-25, Q23] All market tools start the game at 10.

[SOURCE chat, 2026-12-25, Q24] A sold tool's replacement may be for the same rock as the one just sold.

---

## 7. End of the Game

[SOURCE ¶6] The game ends when all gold nuggets have been dug out, and the player with the most money wins.

[INFERRED ¶3, ¶6] A nugget counts as dug out when it is collected.

[SOURCE chat, 2026-12-25, Q12] The game also ends when every player passes in a row, and the most money wins. Andrei expects this to be rare: "hopefully one can always dig out a nugget by using everyone's tools, especially in the endgame when tools are plenty, and still turn a profit."

[INFERRED Q12] A player may pass their turn.

[SOURCE chat, 2026-12-25, Q14] A tie is a shared victory.

[OPEN Q25] Whether tools count for anything at the end.

---

## 8. Possible Additional Rules: not decided

[SOURCE ¶7] Andrei listed these as "possible additional rules". They are not part of the game until he says so. [OPEN Q19]

- [SOURCE ¶7] Excavators of different size, available to purchase.
- [SOURCE ¶7] Special "lava" hexes that, when dug out, fill in a number of already cleared neighboring hexes with new rock.

---

## 9. Configuration Parameters

Every number lives in the config, never inline in the code. Names in `code` are Andrei's; the rows without one are numbers he gave without naming them.

| Parameter | Value | Source |
|---|---|---|
| `board_width` | not a number yet: fits comfortably on a phone screen with hexes still clickable | ¶1, Q13 |
| `board_height` | not a number yet: deep enough for a game of 10 to 15 rounds | ¶1, Q13 |
| `n_rock_types` | 7: sand, clay, ice, limestone, slate, granite, basalt | ¶1, Q13, Q26, Q29 |
| `n_tools_max` | 3 | ¶2, Q13 |
| `starting_money` | 50 | ¶4, Q28 |
| `market_size` | 5 | ¶5, Q13 |
| Players in a game | 2 to 6 | Q13 |
| Tools a player starts with | 1 | ¶4 |
| Fee for using someone else's excavator | 1 coin | ¶2 |
| Tools a player may buy in a turn | no limit | Q8 |
| Reward for a gold nugget | 5 coins | Q15, replacing ¶3's 10 |
| Starting price of a market tool | 10 coins | ¶5 |
| Price drop each turn | 1 coin | ¶5 |
| Price at which a market tool is replaced | 0 | ¶5 |
| Average distance between gold nuggets | about 2 to 4 hexes | Q15 |
| Width a rock cluster typically blocks | a quarter to half of the board's width | Q15 |

---

## 10. Source: Andrei's message, 2026-12-25

Word for word, typos included. The paragraph marks are added.

> **¶1** The game board is a rectangular hex grid, board_width x board_height, representing a monolith. Each hex is either filled with one of several types of rock (n_rock_types), or is a gold nugget. Rocks of the same kind tend to cluster.
>
> **¶2** Each player owns an excavator with several tools (up to n_tools_max) that can be used to dig. Digging means clearing a hex; each tool can clear only one type of rock. One tool can be used only once during each players turn. Players can use their own excavators as well as others'; when you use someone else's excavator, you pay that person 1 coin. You can only clear "exposed hexes" that are reachable from the surface. Clearing hexes exposes new ones.
>
> **¶3** When you reach a gold nugget, that is, clear a hex next to it, you collect it and receive 10 coins.
>
> **¶4** Players start with an excavator and one tool of their choice, plus starting_money.
>
> **¶5** Additionally, there are always market_size tools available to purchase. Their price starts at 10 coins and drops by 1 each turn. When it reaches 0, the tool is substituted for another, chosen randomly. A player can purchase a tool on their turn for its current price; its spot on the market is then substituted for a different random tool at 10. If a player's excavator reached its max size, they need to first get rid of one tool to install a new one.
>
> **¶6** The goal of the game is to end up with the most money when all hold nuggets have been dug out.
>
> **¶7** Possible additional rules: escavators of different size, available to purchase; special "lava" hexes that, when dug out, fill in a number of already cleared neighboring hexes with new rock.

"hold nuggets" in ¶6 is read as "gold nuggets" [INFERRED ¶6].
