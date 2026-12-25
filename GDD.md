# Game Design Document: Digdug

Status: first draft of the rules, from Andrei's first statement of them on 2026-12-25. Nothing here is implemented, and no tech stack or build plan has been chosen.

This file is the single source of truth. If it doesn't say something, it isn't decided. Every statement carries a tag saying where it came from:

| Tag | Meaning |
|---|---|
| `[SOURCE ¶n]` | Andrei's rules message of 2026-12-25, paragraph n. The message is kept word for word in §10. |
| `[SOURCE chat]` | Something else Andrei said in the project chat, with its date. |
| `[INFERRED ¶n]` | Not said outright, but follows from paragraph n. Andrei can strike any of these. |
| `[OPEN Qn]` | Not decided. The question is in [`docs/OPEN_QUESTIONS.md`](./docs/OPEN_QUESTIONS.md); do not fill it in. |

---

## 1. Overview

[SOURCE chat, 2026-12-25] An online multiplayer game.

[SOURCE ¶6] The goal of the game is to end up with the most money when all gold nuggets have been dug out.

[OPEN Q13] How many players a game takes. [OPEN Q16] Whether there are computer players or play on one device, and whether turns are timed. [OPEN Q18] Whether Digdug is the game's name.

---

## 2. The Board

[SOURCE ¶1] The board is a rectangular hex grid, `board_width` x `board_height`, representing a monolith.

[SOURCE ¶1] Each hex is either filled with one of several types of rock (`n_rock_types`), or is a gold nugget.

[SOURCE ¶1] Rocks of the same kind tend to cluster.

[OPEN Q15] How strongly rocks cluster, how common each type is, and how many nuggets there are and where they go.

[OPEN Q4] Whether players see the whole board from the start.

[OPEN Q17] Which way the hexes point, and how a row's ends line up.

---

## 3. Excavators and Tools

[SOURCE ¶2] Each player owns an excavator with several tools, up to `n_tools_max`, that can be used to dig.

[SOURCE ¶2] Each tool can clear only one type of rock.

[SOURCE ¶4] Players start with an excavator and one tool of their choice, plus `starting_money`.

[OPEN Q9] Whether the starting tool is free, who chooses first, and whether two players may choose the same one.

[OPEN Q3] Whether an excavator has a position on the board.

[OPEN Q11] Whether an excavator may hold two tools for the same rock.

---

## 4. Digging

[SOURCE ¶2] Digging means clearing a hex.

[SOURCE ¶2] You can only clear "exposed hexes" that are reachable from the surface. Clearing hexes exposes new ones.

[OPEN Q2] Which sides of the board are the surface.

[SOURCE ¶2] One tool can be used only once during each player's turn.

[OPEN Q1] Whether that is the only limit on how much a player digs in a turn.

[SOURCE ¶2] Players can use their own excavators as well as others'. When you use someone else's excavator, you pay that person 1 coin.

[OPEN Q5] Whether the coin is paid per dig or per excavator per turn.

---

## 5. Gold Nuggets

[SOURCE ¶3] When you reach a gold nugget, that is, clear a hex next to it, you collect it and receive 10 coins.

[INFERRED ¶1, ¶3] No tool digs a nugget: a nugget is not rock, and it is collected by clearing a hex next to it.

[OPEN Q6] What the nugget's own hex becomes, and what happens to other nuggets next to it.

---

## 6. The Market

[SOURCE ¶5] There are always `market_size` tools available to purchase.

[SOURCE ¶5] A tool's price starts at 10 coins and drops by 1 each turn.

[SOURCE ¶5] When the price reaches 0, the tool is substituted for another, chosen randomly.

[INFERRED ¶5] A tool is therefore never sold at 0; the lowest price anyone pays is 1.

[SOURCE ¶5] A player can purchase a tool on their turn for its current price. Its spot on the market is then substituted for a different random tool at 10.

[SOURCE ¶5] If a player's excavator has reached its maximum size, they need to first get rid of one tool to install a new one.

[OPEN Q7] What counts as a turn for the price drop. [OPEN Q8] How many tools a player may buy in a turn, and whether a new tool works at once. [OPEN Q10] What happens to a tool a player gets rid of. [OPEN Q11] What "different" means, and whether the market may hold duplicates.

---

## 7. End of the Game

[SOURCE ¶6] The game ends when all gold nuggets have been dug out, and the player with the most money wins.

[INFERRED ¶3, ¶6] A nugget counts as dug out when it is collected.

[OPEN Q12] What happens if nuggets are left and nobody can, or wants to, dig. [OPEN Q14] What happens on a tie, and whether tools count for anything.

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
| `board_width` | [OPEN Q13] | ¶1 |
| `board_height` | [OPEN Q13] | ¶1 |
| `n_rock_types` | [OPEN Q13] | ¶1 |
| `n_tools_max` | [OPEN Q13] | ¶2 |
| `starting_money` | [OPEN Q13] | ¶4 |
| `market_size` | [OPEN Q13] | ¶5 |
| Tools a player starts with | 1 | ¶4 |
| Fee for using someone else's excavator | 1 coin | ¶2 |
| Reward for a gold nugget | 10 coins | ¶3 |
| Starting price of a market tool | 10 coins | ¶5 |
| Price drop each turn | 1 coin | ¶5 |
| Price at which a market tool is replaced | 0 | ¶5 |
| Number of gold nuggets | [OPEN Q15] | not stated |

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
