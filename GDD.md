# Game Design Document: Dig It Up

Dig It Up is the game's name as it stands (Q18). Digdug was the working title, and is still the name of the repository.

Status: first draft of the rules, from Andrei's first statement of them on 2026-12-25 and his answers to Q1 to Q12, Q13 to Q15, Q20 to Q24 and Q26 to Q29 the same day, with the one-place rule of §4 he added at 17:58 UTC. §11 adds who plays and how (online, on one device, and computer players), carried over from AdventureGame at his word of 18:57 UTC, which answers Q16. His answers of 19:27 UTC to Q17, Q25 and Q36 to Q40 are in, with Q17 as he settled it at 19:48 after changing it and changing it back, and so are his answers of 19:56 to Q19, Q30 to Q32, Q34 and Q35, and the name he gave at 20:00 (Q18). What he said on 2026-12-26 at 00:22 and 00:23 UTC, on seeing the first boards on his phone, is in too (Q13, Q27, Q29, Q41, Q45 to Q47), and so is the board's depth, as he changed it between 12:32 and 13:08 on seeing how long games last (Q48 to Q50), and the rule of 13:12 on which tool a dig takes (§4). The board of §2 is built and can be looked at on the site. The rules of §3 to §7 are built and tested, and can be played by 2 to 6 players on one device: people passing it round (§11.6), and computers in any seat (§11.7). The numbers of §9 are in the code's config. The tech stack is agreed (Q36), and so is the build plan in [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md), which Andrei merged on 2026-12-25 with the words "we can start working on it according to the plan" (20:02 UTC).

Changed on 2026-12-26 at 05:55 UTC, at Andrei's word: a player starts with 2 tools, not 1, and `n_tools_max` is 5, not 3 (§3, §9, Q13).

Changed on 2026-12-26 at 14:11 UTC, in Andrei's answers on the first game screens (Q43, Q51 to Q59): a player can start their turn over until it ends (§4), and the tool that takes the place of one just bought is not shown until the next turn (§6). What the answers say of the screens themselves is in §11.2, §11.6 and §11.10.

Changed on 2026-12-27 at 16:33 UTC, at Andrei's word on trying the first game screens: a tap digs at once, with no Dig button, and the hexes that can be dug are always outlined, in one colour for a free dig and in another for one that costs a coin, in place of everything else that said what a dig costs (§11.10, Q51, Q55). No rule changed.

Changed on 2026-12-28 at 03:39 UTC, at Andrei's word on playing it: the board is wider than 10 hexes, and can be scrolled and zoomed. At 08:53 UTC Andrei chose its size: 20 across, and half as deep as before (§2, §9, §11.10, Q60).

Changed on 2026-12-28 at 14:52 UTC, at Andrei's word on playing it: the tools the player on turn can still use are shown large, right beside the board (§11.10, Q61). No rule changed.

Changed on 2026-12-29 at 02:13 UTC, at Andrei's word on playing it: every player's tools are shown beside the board, not only those of the player on turn (§11.10, Q61). No rule changed.

Changed on 2026-12-29 at 02:25 UTC, at Andrei's word, to see how it feels: the market never has two tools for the same rock (§6, §9, Q62). In his trial games he "would end up blocked with no way to dig farther, and no tools on the market that would help".

Changed on 2026-12-31 at 08:45 UTC, at Andrei's word on the computer players built to a proposal: "the computer players are strong enough for now, let us finish that pr and keep moving forward. We can work on improving them later". How the computer chooses its move and its starting tools, and how fast its turn plays out, are decided as proposed (§9, §11.7, Q33, Q63). No rule of the game changed.

Added on 2026-12-31, with the first online pages (phase 5): how the points of setting up a game online that §11 did not spell out were read, each marked `[INFERRED]` for Andrei to strike (§11.2 to §11.4), and three questions, Q64 to Q66, that are built as recommended until he answers. No rule of the game changed.

This file is the single source of truth. If it doesn't say something, it isn't decided. Every statement carries a tag saying where it came from:

| Tag | Meaning |
|---|---|
| `[SOURCE ¶n]` | Andrei's rules message of 2026-12-25, paragraph n. The message is kept word for word in §10. |
| `[SOURCE chat, date, Qn]` | Something else Andrei said in the project chat, with its date. Qn is the question in the register that it answers, where his words are quoted. |
| `[SOURCE chat, date, Qn; AG x]` | The same, where what Andrei said was to do as AdventureGame does (his message is in §12). `AG x` is where that game decided it: `AG §x` is a section of its `GDD.md`, `AG Qn` a question in its `docs/OPEN_QUESTIONS.md` and `AG STACK` its `docs/STACK.md`, all as they stood in `adagioburner/AdventureGame` at commit `4012534` of 2026-11-04. |
| `[INFERRED ¶n]`, `[INFERRED Qn]` | Not said outright, but follows from paragraph n, or from the answer to Qn. Andrei can strike any of these. |
| `[OPEN Qn]` | Not decided. The question is in [`docs/OPEN_QUESTIONS.md`](./docs/OPEN_QUESTIONS.md); do not fill it in. |

---

## 1. Overview

[SOURCE chat, 2026-12-25] An online multiplayer game.

[SOURCE ¶6] The goal of the game is to end up with the most money when all gold nuggets have been dug out.

[SOURCE chat, 2026-12-25, Q13] A game takes 2 to 6 players.

[SOURCE chat, 2026-12-26, Q50] "The idea of the game is that players share tools". How they do is in §4.

[SOURCE chat, 2026-12-25, Q16; AG §1] The game supports computer players alongside people, and is playable online or on one device, passed from player to player (hot seat). §11 has all of it.

[SOURCE chat, 2026-12-25, Q18] The name should remind of two games Andrei played when he was small: "I liked playing digdug and digger when I was small, so I wanted this game to remind of them, at least in the name."

[SOURCE chat, 2026-12-25, Q18] The name, as it stands, is Dig It Up. Andrei at 20:00 UTC: "dig it up, maybe?" The capitals are not his, and the "maybe" is: he may yet change it.

---

## 2. The Board

[SOURCE ¶1] The board is a rectangular hex grid, `board_width` x `board_height`, representing a monolith.

[SOURCE ¶1] Each hex is either filled with one of several types of rock (`n_rock_types`), or is a gold nugget.

[SOURCE ¶1] Rocks of the same kind tend to cluster.

[SOURCE chat, 2026-12-25, Q13] The board's width is set "so it fits comfortably into the screen of a phone, with hexes still clickable", and its depth is "enough to work for a 10-15 round game".

[INFERRED Q13] A round is one turn for every player. A game lasts as many rounds as the one it ends in, whether or not everyone had their turn in it.

[SOURCE chat, 2026-12-28, Q60] The board is wider than 10 hexes: "10 is not enough width. It leaves players very little choice as to what nugget to go after. we will need a wider board, which means we need scrolling and zooming of the board". This replaces the 10 across of 2026-12-26, of which Andrei had said "10 across works well" (Q13), and that it fits the screen of a phone.

[SOURCE chat, 2026-12-28, Q60] It is 20 hexes across, and half as deep as it was: 5 hexes and 5 more for each player, which is 15 for 2 players, 20 for 3, 25 for 4, 30 for 5 and 35 for 6. Andrei chose it from three sizes Claude had measured. It has as many hexes as before, so that games last about as many turns as he aims for (Q49).

[SOURCE chat, 2026-12-26, Q47] "The depth should depend on the number of players."

[SOURCE chat, 2026-12-26, Q50] On a board 10 across it was 10 hexes deep and 10 more for each player: 30 for 2 players, 40 for 3, 50 for 4, 60 for 5 and 70 for 6. Claude worked this out from the turns Andrei aims for (below), in games where players share tools, and Andrei chose it from three. It replaces the 12 for each player he took "for the moment" (Q47), and the "25+5*n_players" he gave on the way (Q48).

[SOURCE chat, 2026-12-26, Q49] A game should last "from about 25 turns for 2 players to 40 for 6", counting the turns of all players together. This replaces the 10 to 15 rounds above.

[INFERRED Q49] With 3, 4 and 5 players the number of turns lies in between.

[SOURCE chat, 2026-12-26, Q48] So games with 5 or 6 players take fewer rounds, "because otherwise they will be too long in turns": "We are aiming for a balance between games with different numbers of players".

[SOURCE chat, 2026-12-25, Q13] These are starting values: "We will probably change all these numbers but we need to start with something".

[SOURCE chat, 2026-12-25, Q15] Which rock types are more common changes with depth: "it starts with mostly sand, clay, and sandstone, and goes down to granite and basalt."

[INFERRED Q15, Q26, Q29] "Mostly" is read as more than half: at the top of the board, sand, clay and ice, which took sandstone's place, are together more than half of the rock, and at the bottom granite and basalt are. Each rock lies deeper on average than the one before it in the order below.

[SOURCE chat, 2026-12-25, Q15] Clusters "should be big enough to typically block a quarter to half width, though it should still be possible to dig around them."

[INFERRED Q15, Q46, Q60] He said so of a board 10 across, where that is 3 to 5 columns, and it stays 3 to 5 columns on a wider one. A quarter to half of 20 would be 5 to 10 columns, which clusters of at most 11 hexes cannot typically stand in.

[SOURCE chat, 2026-12-26, Q46] A cluster of 12 hexes or more is too large: "large clusters: 12+ is I guess too large". [INFERRED Q46] The largest a board may have is therefore 11.

[INFERRED Q15] A cluster is a group of hexes of one rock, each touching another of the group. The width it blocks is the number of columns it stands in, and "typically" is counted by how much of the rock is in clusters of that width, not by how many clusters there are. "Possible to dig around them" is read as a rule every board keeps: no cluster reaches from one side of the board to the other.

[SOURCE chat, 2026-12-25, Q15] Gold nuggets are common, "about 2-4 hexes apart on average". The aim: "There should be enough gold nuggets for everyone to be able to get at least one each turn; more later in the game."

[INFERRED Q15] The distance is counted in steps from a hex to one it touches, so two nuggets that touched would be 1 apart. It is measured from each nugget to the nearest other one, and the average of those is what lies between 2 and 4.

[SOURCE chat, 2026-12-25, Q26] The seven rock types, from the top down: sand, clay, ice, limestone, slate, granite, basalt. Sand, clay, granite and basalt are Andrei's. Limestone and slate, and their place in the order, were chosen by Claude at his request ("Please improvise") and are his to change.

[SOURCE chat, 2026-12-25, Q29] Ice takes the place of sandstone, which Andrei named in Q15 and is no longer a rock type.

[SOURCE chat, 2026-12-25, Q29] The rock types need seven textures "that would be easy to tell apart, by color and pattern".

[SOURCE chat, 2026-12-26, Q29] None of them has a pattern like bricks, which the first ones did for some rocks and which "does not work".

[SOURCE chat, 2026-12-26, Q27] Nuggets are kept apart: "let us keep nuggets from clustering after all. it's unfair" when a player gets "two or more with no effort". This replaces his answer of the day before, that they may touch "from time to time".

[INFERRED Q27] So no two nuggets are closer than 3 steps. At 1 step they touch, and one dig collects both along the chain (§5); at 2 steps there is always a hex that touches both, and digging it collects both. From 3 steps on, one dig never collects more than one.

[INFERRED Q27] How far apart nuggets are does not depend on depth. Andrei was asked whether they should lie closer together deeper down, and answered only whether they may touch.

[SOURCE chat, 2026-12-26, Q45] There are no nuggets in the first two rows. [INFERRED Q45] That is the top two hexes of every column.

[SOURCE chat, 2026-12-25, Q4] Players see the whole board, all rocks and all nuggets, from the start. Andrei added that "hiding some far parts of the board can be an option later"; that is not decided.

[SOURCE chat, 2026-12-25, Q17] The hexes have flat sides up: columns are straight and rows zigzag, so the top edge is uneven. Andrei said so at 19:27 UTC, changed to points up at 19:38, and came back to it at 19:48 on seeing how many fit across a phone each way: "point taken, let's go back to flat side up, so we can fit 10 across".

[SOURCE chat, 2026-12-26, Q17] The hexes are drawn regular, "not flattened".

[INFERRED ¶1, Q17] `board_width` counts columns and `board_height` counts the hexes in each column.

[INFERRED Q2, Q17] The top hex of every column is on the surface, the ones that sit half a hex lower included: nothing is above them.

[INFERRED Q17] What Andrei said at 19:40 about drawing the hexes "pretty flat, almost as bricks overlayed by half their length" was about hexes with points up, and is not carried over to flat sides up.

[INFERRED Q13, Q17] Every other column sits half a hex lower, starting with the second. With an even number across, starting with the first would only give the mirror image, so nothing depends on it. It would become a question again (Q41) if `board_width` became odd.

---

## 3. Excavators and Tools

[SOURCE ¶2] Each player owns an excavator with several tools, up to `n_tools_max`, that can be used to dig.

[SOURCE ¶2] Each tool can clear only one type of rock.

[SOURCE ¶4] Players start with an excavator and tools of their choice, plus `starting_money`.

[SOURCE chat, 2026-12-26, Q13] A player starts with 2 tools, and `n_tools_max` is 5: "let's update the initial number of tools to 2, and the maximum to 5. Otherwise players will find themselves too often without good moves". The 2 replaces the "one tool" of ¶4, and the 5 replaces the 3 Andrei gave the day before (Q13).

[SOURCE chat, 2026-12-25, Q9] A starting tool is free and of any type, and two players may choose the same.

[SOURCE chat, 2026-12-25, Q35] Each player chooses their starting tools on the setup screen, with the board in view. They may change them until the game starts, and everyone sees the choices.

[INFERRED ¶4, Q9, Q35] ¶4, Q9 and Q35 were said when a player started with one tool. They are read as holding for each of the two: both are of the player's choice, free and of any type, and both are chosen on the setup screen.

[INFERRED Q9, Q11] A player's two starting tools may be for the same rock: each is of any type (Q9), and an excavator may hold two tools for the same rock (Q11).

[SOURCE chat, 2026-12-25, Q3] An excavator has no place on the board. Any player can dig any exposed hex anywhere.

[SOURCE chat, 2026-12-25, Q11] An excavator may hold two tools for the same rock.

---

## 4. Digging

[SOURCE ¶2] Digging means clearing a hex.

[SOURCE ¶2] You can only clear "exposed hexes" that are reachable from the surface. Clearing hexes exposes new ones.

[SOURCE chat, 2026-12-25, Q2] The surface is the top edge of the board only.

[INFERRED ¶2, Q2, Q17] A hex is exposed when it holds rock and is the top hex of its column or touches an empty hex. Every empty hex was exposed itself, or held a nugget beside one that was, so touching one is being reachable from the surface.

[SOURCE chat, 2026-12-25] On one turn a player can dig in only one place: "cleared hexes should form a connected set (including those where nuggets were)".

[INFERRED chat, 2026-12-25] This holds from dig to dig: after the first dig of a turn, each one must touch a hex emptied earlier in the same turn, by digging or by collecting a nugget. Hexes emptied on earlier turns do not count. No set that could be dug is lost this way, only some orders of digging it.

[SOURCE ¶2] One tool can be used only once during each player's turn.

[SOURCE chat, 2026-12-25, Q1] That is the only limit. In one turn a player can use each of their own tools once, plus each of everyone else's tools once if they pay.

[SOURCE chat, 2026-12-25, Q20] A tool someone else used on their turn can still be used by its owner on the owner's own turn.

[SOURCE ¶2] Players can use their own excavators as well as others'. When you use someone else's excavator, you pay that person 1 coin.

[SOURCE chat, 2026-12-25, Q5] The coin is paid for each dig with someone else's tool.

[INFERRED ¶2] It is paid when the tool is used, before any nugget that the dig collects. A player with no coins cannot use someone else's tool.

[SOURCE chat, 2026-12-25, Q21] The owner cannot refuse.

[SOURCE chat, 2026-12-26] A player does not choose the tool for a dig: "we don't need to give them a choice as to what tool to use. They use theirs if it's available, and the next available player's otherwise".

[INFERRED chat, 2026-12-26] A tool is available when it clears the hex's rock and has not been used this turn. The next available player is the first one with such a tool, going round in turn order from the player whose turn it is. So a player cannot choose whom they pay.

[SOURCE chat, 2026-12-26, Q51] Until their turn ends, a player can start it over: "let's make a 'start over' button that would let one redo the whole turn; otherwise actions are final".

[INFERRED Q40, Q51] Everything the player did in the turn is undone, and the game is as it was when the turn began. A dig that collects the last nugget ends the game, and the turn with it, so that turn cannot be started over.

---

## 5. Gold Nuggets

[SOURCE ¶3] When you reach a gold nugget, that is, clear a hex next to it, you collect it and receive coins.

[SOURCE chat, 2026-12-25, Q15] The payout for each nugget is 5 coins. This replaces the 10 of ¶3: "let us change the payout for each one to 5".

[INFERRED ¶1, ¶3] No tool digs a nugget: a nugget is not rock, and it is collected by clearing a hex next to it.

[SOURCE chat, 2026-12-25, Q6] A collected nugget's hex becomes empty, and any nugget touching it is collected too, and so on along a chain. Andrei is "not sure if we will allow this situation": settled since: nuggets are kept apart (§2, Q27), so on the boards as they are made it does not come up.

[SOURCE chat, 2026-12-25, Q22] Clearing one hex next to two nuggets collects both. [INFERRED Q27] With nuggets kept apart this does not come up either.

---

## 6. The Market

[SOURCE ¶5] There are always `market_size` tools available to purchase. [INFERRED Q51] The spots of tools bought in the turn being played are the exception: they are empty until it ends.

[SOURCE ¶5] A tool's price starts at 10 coins and drops by 1 each turn.

[SOURCE ¶5] When the price reaches 0, the tool is substituted for another, chosen randomly.

[INFERRED ¶5] A tool is therefore never sold at 0; the lowest price anyone pays is 1.

[SOURCE ¶5] A player can purchase a tool on their turn for its current price. Its spot on the market is then substituted for a different random tool at 10.

[SOURCE chat, 2026-12-26, Q51] The tool that takes the place of one just bought is not shown until the next turn: "Don't reveal the new tool on the market until the next turn".

[INFERRED Q51] Until then its spot is empty, and nothing can be bought from it. So no more than the `market_size` tools on the market when a turn begins can be bought in it.

[INFERRED ¶5] A player with fewer coins than the price cannot buy the tool.

[SOURCE ¶5] If a player's excavator has reached its maximum size, they need to first get rid of one tool to install a new one.

[INFERRED ¶5] That is the only time a tool is got rid of. The player chooses which.

[SOURCE chat, 2026-12-25, Q7] Prices drop after every player's turn.

[INFERRED Q7, Q37] That includes a turn that was a pass.

[SOURCE chat, 2026-12-25, Q8] A player may buy any number of tools in a turn, and can use them the same turn. Andrei: "we may introduce a cap later, but I think having excavators of limited capacity will be enough"; no cap is decided.

[INFERRED Q8] A player may dig and buy in any order within a turn.

[INFERRED ¶2, Q8] A tool bought in place of one already used that turn is a new tool, and can be used that turn too. So a full excavator does not stop a player from buying and using several tools in one turn.

[SOURCE chat, 2026-12-25, Q10] A tool a player gets rid of is gone, for nothing.

[SOURCE chat, 2026-12-29, Q62] The market never has two tools for the same rock at the same time. Andrei took it to try: "let us try it and see how it feels". This replaces his "yes" for the market in Q11, of 2026-12-25.

[SOURCE chat, 2026-12-25, Q23] All market tools start the game at 10.

[SOURCE chat, 2026-12-25, Q24] A sold tool's replacement may be for the same rock as the one just sold.

[SOURCE chat, 2026-12-25, Q38] A tool that comes onto the market during a turn, in place of one just bought, does not drop in price at the end of that turn: the next player sees it at 10.

[SOURCE chat, 2026-12-25, Q39] Market tools are drawn with each of the seven rocks equally likely, the first five and every replacement. Andrei: "for now, yes". [INFERRED Q39, Q62] Each is drawn from the rocks that no other tool on the market is for, and each of those is equally likely.

---

## 7. End of the Game

[SOURCE ¶6] The game ends when all gold nuggets have been dug out, and the player with the most money wins.

[INFERRED ¶3, ¶6] A nugget counts as dug out when it is collected.

[SOURCE chat, 2026-12-25, Q40] The game ends at once when the last nugget is collected, in the middle of that player's turn: "there's no point continuing".

[SOURCE chat, 2026-12-25, Q12] The game also ends when every player passes in a row, and the most money wins. Andrei expects this to be rare: "hopefully one can always dig out a nugget by using everyone's tools, especially in the endgame when tools are plenty, and still turn a profit."

[INFERRED Q12] That is as many passes one after another as there are players. The game ends at the last of them, and no price drops after it.

[INFERRED Q12] A player may pass their turn.

[SOURCE chat, 2026-12-25, Q37] A pass is a turn in which the player does nothing at all. [INFERRED Q37] A turn with a purchase and no dig is therefore not a pass.

[SOURCE chat, 2026-12-25, Q14] A tie is a shared victory.

[SOURCE chat, 2026-12-25, Q25] Tools count for nothing at the end of the game.

---

## 8. Possible Additional Rules: not decided

[SOURCE ¶7] Andrei listed these as "possible additional rules". They are not part of the game until he says so.

[SOURCE chat, 2026-12-25, Q19] Both are left out until the basic game works.

- [SOURCE ¶7] Excavators of different size, available to purchase.
- [SOURCE ¶7] Special "lava" hexes that, when dug out, fill in a number of already cleared neighboring hexes with new rock.

---

## 9. Configuration Parameters

Every number lives in the config, never inline in the code. Names in `code` are Andrei's; the rows without one are numbers he gave without naming them, but for two: the smallest distance between nuggets is worked out from what he said it is for (§2, Q27), and the columns that sit lower make no difference.

| Parameter | Value | Source |
|---|---|---|
| `board_width` | 20 | ¶1, Q60 |
| `board_height` | 5, and 5 more for each player: 15, 20, 25, 30 and 35 for 2 to 6 players | ¶1, Q60 |
| Turns a game should last, all players together | about 25 with 2 players, up to about 40 with 6 | Q49 |
| Columns that sit half a hex lower | every other one; which makes no difference while `board_width` is even | Q17, Q41 |
| `n_rock_types` | 7: sand, clay, ice, limestone, slate, granite, basalt | ¶1, Q13, Q26, Q29 |
| `n_tools_max` | 5 | ¶2, Q13 |
| `starting_money` | 50 | ¶4, Q28 |
| `market_size` | 5 | ¶5, Q13 |
| Market tools for the same rock at the same time | never, to try | Q62, replacing Q11 for the market |
| Players in a game | 2 to 6 | Q13 |
| Tools a player starts with | 2 | Q13, replacing ¶4's 1 |
| Fee for using someone else's excavator | 1 coin | ¶2 |
| Tools a player may buy in a turn | no limit | Q8 |
| Reward for a gold nugget | 5 coins | Q15, replacing ¶3's 10 |
| Starting price of a market tool | 10 coins | ¶5 |
| Price drop each turn | 1 coin | ¶5 |
| Price at which a market tool is replaced | 0 | ¶5 |
| How likely each rock is when a market tool is drawn | equal, for now | Q39 |
| Average distance between gold nuggets | about 2 to 4 hexes | Q15 |
| Smallest distance between two gold nuggets | 3 hexes, so that no dig collects two | Q27 |
| Rows from the top with no gold nuggets | 2 | Q45 |
| Width a rock cluster typically blocks | 3 to 5 columns, which is a quarter to half of a board 10 across | Q15, Q60 |
| Hexes in the largest rock cluster | 11 | Q46 |

The numbers of §11. Those with Q16 are carried over from AdventureGame. None of them has a name from Andrei.

| Parameter | Value | Source |
|---|---|---|
| Seconds a computer player thinks for a move | 10 to start with; set for each computer seat, 1 to 60 | Q16; AG §9, AG Q41 |
| Seconds the computer thinks for a seat someone resigned | 10 | Q16; AG Q56 |
| Exploration constant of the computer player's search | √2 | Q16; AG §12 |
| Nuggets the computer player weighs at each point of its turn | 10, the cheapest to collect | Q33 |
| Most digs in a run to a nugget the computer player thinks of | 4 | Q33 |
| Nuggets a player in the games it imagines picks among | 3, the cheapest that pay for themselves | Q33 |
| Rounds it imagines ahead | 4 | Q33 |
| Seconds between two steps of a computer player's turn as it plays out | 0.5 | Q63 |
| Days an online game lasts | 1, 3, 7 or 14, chosen when it is created; 3 to start with | Q16; AG Q55 |
| Longest an online game can be extended to | 14 days from its creation, a day at a time | Q16; AG Q55 |
| Days a finished or cancelled game is kept | 7 | Q16; AG Q55 |
| Seconds between the signals an open page sends | 20 | Q16; AG Q54 |
| Seconds of silence before a player shows as away | 60 | Q16; AG Q54 |
| Longest post on a message board | 500 characters | Q16; AG Q56, AG §6.1 |
| Days a post stays on the site's message board | 14 | Q16; AG §6.1 |
| Length of a username | 3 to 20 letters, digits or underscores | Q16; AG Q48 |
| Shortest password | 8 characters | Q16; AG Q48 |
| Days a login lasts | 30 | Q16; AG Q48 |
| Excavator pictures to choose from | 8 | Q30, Q43 |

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

---

## 11. Who Plays, and How

Andrei, 2026-12-25 at 18:57 UTC (§12): for "decisions regarding multiplayer, hot seat and computer players", look at AdventureGame; "I am happy with the decisions made there and ready to have the same setup here". This section is those decisions, and it answers Q16. They were read from that game's `GDD.md`, `docs/STACK.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and `docs/OPEN_QUESTIONS.md` at commit `4012534`.

Three things were kept to in carrying them over:

- A decision is here only if it is about who plays and how: seats, setting up a game, accounts, playing online, the game master, playing on one device, computer players, and where it all runs. That game's own rules, map, art and screen layouts are not here.
- Where a decision names something of that game's, Digdug's own thing stands in for it in four cases only: its map is the board (§2); its gold, as what decides the winner, is money (§7); its dice, as the only chance during play, are the market's random tools (§6); and its 2 to 5 players are Digdug's 2 to 6 (Q13). Each use is marked `[INFERRED Q16]`.
- A decision that does not fit Digdug as it stands is not adapted. It is in §11.9, and where Digdug needs an answer it is a question in the register.

[INFERRED Q16] How AdventureGame's screens look and what their buttons say is not copied here (its Q48 to Q58, Q85 and Q165 hold dozens of such details). It is the starting point when Digdug's screens are built, and anything in it that does not fit Digdug is asked.

### 11.1 Seats and turn order

[SOURCE chat, 2026-12-25, Q16; AG §6] Turn order is fixed at the start of the game and never changes.

[SOURCE chat, 2026-12-25, Q16; AG Q165] Seat 1 moves first. Seats go in the order they are set up. Online the game master is in seat 1, and each person accepted takes the first free seat kept for a person (AG Q48, AG Q51).

[SOURCE chat, 2026-12-25, Q16; AG Q165] The setup screen has a "Shuffle seats" switch, on one device and online alike. With it on, every seat, the game master's too, is drawn at random when the game starts, so nobody sees the order before then. Online the server makes the draw, so nobody can foresee or redo it; on one device the browser's secure random source does.

### 11.2 Setting up a game

[SOURCE chat, 2026-12-25, Q16; AG §6.1, AG Q51] One setup screen serves a game on one device and an online game, with a "Play online" switch. Andrei there: "Can we unify these screens, with a simple toggle that tells us whether the game we create is stored?"

[SOURCE chat, 2026-12-25, Q16; AG Q51] A game on one device takes as many players as an online one. [INFERRED Q16] That is 2 to 6 (Q13).

[SOURCE chat, 2026-12-25, Q16; AG Q41, AG Q51] Every seat has Human and Computer buttons and starts as Human. Any seat, or every seat, can be the computer's.

[SOURCE chat, 2026-12-25, Q16; AG §6.1] Online, the setup screen lets the game master choose the number of players, lets other players ask to join, and lets the game master accept or reject them. The number is never below the seats already filled (AG Q48).

[SOURCE chat, 2026-12-25, Q16; AG Q51] With "Play online" on, the game is stored and listed at once and has a name. Seat 1 is the game master's. Every other Human seat is kept for someone who asks to join, and a request can be accepted only while one is free. The creator types the game's name, filled in as "<username>'s game" (AG Q48).

[INFERRED Q16] A new online game opens with 2 seats: the game master's, and one free for a person. The seats last set on one device are not carried into it. The game master's seat is always a person's.

[INFERRED Q16] Turning "Play online" on for a game that is being set up on one device keeps seat 1 for the game master, with its picture and its tools, and the name typed for it, or the username if none was. Computer seats stay as they are. Every other Human seat becomes free. Turning it off brings back the game master's seat and the computers, and every other seat is a Human one with no name and no tools.

[SOURCE chat, 2026-12-25, Q16; AG Q51] Turning the switch off before the start removes the game. If anyone has asked to join or taken a seat, the game master is asked first, and those people are told it was cancelled.

[SOURCE chat, 2026-12-25, Q16; AG Q51] Two people cannot yet share one device in an online game.

[SOURCE chat, 2026-12-25, Q16; AG §6.1, AG Q48] The game master may start before every seat is filled, and with nobody else joined. Computers play the empty seats. Andrei there: "the game master should be able to start the game before all seats are filled. The unfilled seats are played by the ai." They are named "Computer 1", "Computer 2" and so on, and the game master may rename them before the start.

[SOURCE chat, 2026-12-25, Q16; AG Q48] [INFERRED Q16: the board for its map] The game master picks the board by its seed, with a preview of it, and everyone else in the game sees it as it changes.

[SOURCE chat, 2026-12-25, Q16; AG §6.1, AG Q48] Each player picks a name. It is chosen when asking to join, filled in from the username, and can be changed until the start.

[SOURCE chat, 2026-12-25, Q30] Each player also picks a picture of an excavator, one each: no two players share a picture.

[SOURCE chat, 2026-12-25, Q16; AG §6.1, AG Q48] [INFERRED Q30: the excavator picture for its figure] The picture is chosen with the name and can be changed until the start. One that someone else in the game holds cannot be taken.

[SOURCE chat, 2026-12-26, Q43] There are eight pictures, so that one is always free: one excavator in eight colours, each with a marking of its own, drawn by Claude as first drafts for Andrei to judge. A picture that someone holds is greyed out for the others.

[SOURCE chat, 2026-12-26, Q43; AG Q49] A person who wants a picture that a computer holds gets it, and the computer takes a free one. Of two people who ask to join with the same picture, the first to be accepted gets it, and the other picks again.

[SOURCE chat, 2026-12-25, Q16; AG Q48] A declined player is told and may ask again. Anyone can withdraw a request or leave before the start. The game master can cancel a game before it starts, which takes it off the list.

[SOURCE chat, 2026-12-25, Q16; AG Q49, AG Q56] When two people's actions cross, the one that reaches the server first counts and the others are told. Andrei there: "What conflict resolution happens by default doesn't matter as long as such races are properly detected and resolved and the players are notified and allowed to act on it."

[SOURCE chat, 2026-12-25, Q35] Each player's starting tools are set on this screen too (§3).

[INFERRED Q35] Online, each person chooses their own, once they have a seat. Nobody chooses another person's, and everyone sees what is chosen.

[OPEN Q65] What the game master can do about someone who was accepted and has not chosen their tools. As built: take them out of their seat.

[OPEN Q66] Whether chosen tools are kept when the game master changes the board or the number of players. As built: they are cleared.

[INFERRED Q16] From Start until the last computer has its tools, the game can be cancelled, and nothing else about it can be changed.

[SOURCE chat, 2026-12-26, Q53] No starting tool is chosen when the screen opens, and the game can start only once every seat has its two.

[INFERRED Q16] The screen opens with 2 players, the fewest. A seat with no name typed is "Player 1", "Player 2" and so on, by its place.

[INFERRED Q16] The next New game opens with the seats as they were last set: the names, the pictures and the "Shuffle seats" switch. The board is a new one, and no tools are chosen, since those were chosen for another board.

### 11.3 Accounts and the game list

[SOURCE chat, 2026-12-25, Q16; AG §6.1] Logged-in users see a list of games in progress and can join one or start a new one.

[SOURCE chat, 2026-12-25, Q16; AG §6.1] Logging in is by username and password in the first version. The part that checks who someone is must be built so that stronger security can be swapped in later without a rewrite.

[SOURCE chat, 2026-12-25, Q16; AG Q48] A username is 3 to 20 letters, digits or underscores, and capitals don't make a different name. A password is at least 8 characters, with nothing else required. There is no email address, so a forgotten password cannot be reset in the first version. A login lasts 30 days on that browser, and there is a Log out button.

[SOURCE chat, 2026-12-25, Q16; AG Q48] The game list has two parts. "Your games" is every game you are in, waiting or started, and a finished one for 7 days. "Open games" is the games still waiting for players, each with its name, its game master, how many seats are filled, and a button to ask to join.

[INFERRED Q16] "Open games" leaves out the games you are in and those with no free seat for a person, except where you wait for an answer. Anyone who is logged in can open a game before it starts and look at its seats and its board.

[INFERRED Q16] The letters of a username can be of any alphabet. It is shown as it was typed.

[SOURCE chat, 2026-12-25, Q16; AG Q48, AG Q51] The game list has one New game button, which opens the setup screen with "Play online" on. The login page has "Play on one device", which opens it without the switch and needs no account.

[OPEN Q64] What the site's address opens while online games cannot be played yet. As built: the game on one device, as before, with the online pages at `?page=online`.

[SOURCE chat, 2026-12-25, Q16; AG §6.1] The game list page has a message board, for players to arrange games. Only logged-in players read and post. Every post is checked before anyone sees it, by two checks: Meta's Llama Guard, and a general model asked about slurs and insults. A post either one flags is not put on the board, and while a check cannot run every post is refused. Swearing in passing and friendly teasing about the game are let through; an insult to a person or a group is not. An account can be marked as a moderator's, and Andrei's is. A moderator can delete a post and can stop its writer from posting. A post is up to 500 characters, cannot be edited, and goes 14 days after it was posted.

[INFERRED Q16] Digdug has its own site, with its own accounts and game list, built the same way. Nothing is shared with AdventureGame's site.

### 11.4 Playing online

[SOURCE chat, 2026-12-25, Q16; AG Q54] The whole game lives on the server. An open page reconnects by itself, a closed one reopens the game from "Your games", and on opening a page gets the whole game.

[SOURCE chat, 2026-12-25, Q16; AG Q56] [INFERRED Q16: the market's random tools for its dice] The server plays every turn. Online, the market's random tools are drawn by the server from an unpredictable source with no seed, so no player can work them out ahead, and every draw is in the turn log.

[SOURCE chat, 2026-12-25, Q34] Every player can see everyone's money and tools at all times. With the board open to all (§2, Q4), nothing in the game is hidden from any player.

[SOURCE chat, 2026-12-25, Q16; AG §1] So, as in AdventureGame, the server sends every player the whole game and works out no separate view for anyone, and one screen can show it all.

[SOURCE chat, 2026-12-25, Q16; AG §12] "The game cannot proceed for a player that cannot establish connection with the game state server." The game waits on an absent player's turn.

[SOURCE chat, 2026-12-25, Q16; AG §7.3] There is no time limit on a turn. How long to wait for a player is entirely at the game master's discretion (§11.5).

[SOURCE chat, 2026-12-25, Q16; AG Q54] A player with no connection shows as "Away". Each open page sends a small signal every 20 seconds, and a player whose pages have all been silent for a minute, or who closed the game, is away. The game says so when it is waiting for a player who is away, and when it is waiting for the game master.

[SOURCE chat, 2026-12-25, Q16; AG Q54] The turn log shows every turn of the game, the ones played while a player was away included. The server keeps a record of each turn, so a reload does not empty anyone's log.

[SOURCE chat, 2026-12-25, Q16; AG Q54] While it is your turn the browser tab's title says so, and "Your games" marks that game "Your turn". There are no emails.

[SOURCE chat, 2026-12-25, Q16; AG Q54] One person may have a game open on several devices. Whichever acts first counts, and the others see the result.

[SOURCE chat, 2026-12-25, Q16; AG Q55] An online game has a lifetime, chosen on the setup screen while "Play online" is on: 1, 3, 7 or 14 days from its creation, 3 to start with, and changeable until the start. Andrei there: "I'd make the lifetime explicit when a game is created, with probably a shorter default (few people want a game to last more than 3 days), and a possibility to extend the lifetime to 14 days." The time left is shown in the game lists and in the game.

[SOURCE chat, 2026-12-25, Q16; AG Q55] [INFERRED Q16: money for its gold] When the time runs out during a game, the game ends and the player with the most money wins, a tie shared. A game whose time runs out before it starts is cancelled.

[SOURCE chat, 2026-12-25, Q16; AG Q55] A finished or cancelled game stays in "Your games" for 7 days and is then deleted from the server.

[INFERRED Q16] That is a finished one. A game that was cancelled before it started, or whose time ran out before then, goes off every list at once, as §11.2 says of cancelling, and is deleted from the server after the same 7 days.

[SOURCE chat, 2026-12-25, Q16; AG §7.3, AG Q56] A person may resign at any time, and is asked first. The computer then plays that seat so the game goes on, thinking 10 seconds a move, and the person can still watch and post. Only the game master can hand the seat back to a person.

[SOURCE chat, 2026-12-25, Q16; AG §7.1, AG §12] An online game has a message board, where the people playing post messages everyone in the game sees. "The message board should be part of the game state and as such persistent along with the rest of the game." Everyone holding a seat can post from the start until the game is removed, after it ends too. A post is up to 500 characters and cannot be edited. The computer never posts (AG Q56).

[SOURCE chat, 2026-12-25, Q32] Nobody plans their turn while others play. A player can look at everything while waiting, and acts only on their own turn.

### 11.5 The game master

[SOURCE chat, 2026-12-25, Q16; AG §6.1] The game master is the person who created the game on the game's site. The role cannot be passed to anyone else in the first version.

[SOURCE chat, 2026-12-25, Q16; AG Q48] The game master plays in the game.

[SOURCE chat, 2026-12-25, Q16; AG §7.3] If a player takes too long, the game master can move them on. There is no fixed time after which this happens: it is entirely at the game master's discretion.

[SOURCE chat, 2026-12-25, Q31] When a player is moved on, the computer makes that turn's move for them: "the AI should make a move for them".

[INFERRED Q31] That is for the one turn. The seat stays the person's, which is what tells moving a player on from resigning them (below).

[OPEN Q44] How long the computer thinks for such a turn, and whether it carries on from what the player had already done in it.

[SOURCE chat, 2026-12-25, Q16; AG Q85] The game master can resign the player on turn, after being asked to confirm. It works as the player's own resignation does: the computer plays the seat from then on. It can be done to any seat a person still plays but the game master's own.

[SOURCE chat, 2026-12-25, Q16; AG §7.3] The game master may switch any player between a person's control and the computer's at will.

[SOURCE chat, 2026-12-25, Q16; AG Q55] The game master can extend the game's lifetime at any time before it ends, a day at a time, up to 14 days from its creation. Everyone sees the new end.

[SOURCE chat, 2026-12-25, Q16; AG Q85] [INFERRED Q16: money for its gold] The game master can end a game in progress, after being asked to confirm. The player with the most money wins, a tie shared, as when the time runs out.

[SOURCE chat, 2026-12-25, Q16; AG Q85] The game master can delete a post from the game's message board. The post keeps its place, writer and time, its words are replaced by a line saying it was deleted, and they are erased from the server.

[SOURCE chat, 2026-12-25, Q16; AG §12] "If the game master disconnects there is no one to force the next turn so the game stalls as well." There is no fallback: the game waits for the game master.

[SOURCE chat, 2026-12-25, Q16; AG STACK] Because the board is made and the computer players think on the game master's machine (§11.8), a game master who is away also stops every computer player's turn and the start of a game. An online game with only computers in it cannot advance without the game master online.

### 11.6 Playing on one device

[SOURCE chat, 2026-12-25, Q16; AG §7.2] [INFERRED Q30: the excavator picture for its avatar] The same device shows the game's controls to each participant in turn, in turn order. The current player's name and picture are prominently displayed.

[SOURCE chat, 2026-12-25, Q16; AG §7.2] Nobody plans out of turn on one device.

[SOURCE chat, 2026-12-25, Q16; AG §7.2, AG Q41] Any seat can be played by the computer. With every seat the computer's, the game plays itself.

[SOURCE chat, 2026-12-25, Q16; AG Q56] A game on one device survives a reload: it is kept in that browser. Another device does not see it.

[SOURCE chat, 2026-12-25, Q16; AG Q48] It needs no account.

[SOURCE chat, 2026-12-26, Q57] There is no screen between two players' turns, since nothing is hidden (Q34). A notice names the next player.

[SOURCE chat, 2026-12-26, Q59] One game is kept in each browser, and New game asks before it replaces one.

[SOURCE chat, 2026-12-26, Q59] The market's tools are drawn from a seed made afresh for every game, so a board's seed fixes the board and not the market.

### 11.7 Computer players

[SOURCE chat, 2026-12-25, Q16; AG §9] The computer player is implemented via MCTS (Monte Carlo tree search): it tries out moves by playing many games in its head.

[SOURCE chat, 2026-12-25, Q16; AG §12] "For everything else please use sensible defaults that are recommended for standard MCTS implementations": the search picks what to look at next by UCT with an exploration constant of √2, and the move played is the one it looked at most.

How it does so is Claude's proposal of 2026-12-29, which Andrei took as it was built, for now: "We can work on improving them later" (Q33). The next four statements are that proposal, and its numbers are in §9.

[SOURCE chat, 2026-12-31, Q33] **What it weighs.** At every point of its turn: collecting one of the 10 nuggets that are cheapest to collect from there, or ending the turn. Each nugget is collected by its cheapest run of at most 4 digs: with its own tools first, then other players' at the fee, buying from the market what the run still lacks. When no nugget pays for itself, it also weighs one dig with a tool of its own, the one that brings it nearest to a nugget. It never buys a tool it will not dig with that turn. [INFERRED Q33] When it buys with a full excavator, the tool that goes is one the run does not dig with: one already used this turn if there is one, and otherwise the one with the least of its rock left on the board.

[SOURCE chat, 2026-12-31, Q33] **How the games it imagines are played.** Every player in them plays by one rule. A player who has more money than anyone else, and whose pass would end the game, passes. Otherwise the player collects nuggets while one pays for itself, each time one of the 3 cheapest, picked at random. With none that pays, the player with more money than anyone else ends the turn, and any other player who has collected nothing yet this turn takes the cheapest nugget in reach, even at a loss. The market's new tools are drawn from the computer's own dice, so it does not know what the real market will bring. A game is imagined 4 rounds ahead, not to its end.

[SOURCE chat, 2026-12-31, Q33] **How it scores them.** An imagined game that ended counts 1 for a win, its share of 1 for a shared win (a half between two winners, a third among three) and 0 for a loss. One that was cut short counts `(lead / (|lead| + 1) + 1) / 2`, the lead being the computer's money less the richest other player's.

[SOURCE chat, 2026-12-31, Q33] **Its starting tools.** The computer chooses its own, the way it chooses a move. When the game starts, the computer seats choose in turn order, after the people. Each imagines games with every pair it could take, given the tools already chosen in the other seats, and takes the pair it looked at most. It thinks about it as long as about a move, and the game reads "<name> is choosing its tools…".

[SOURCE chat, 2026-12-25, Q16; AG §9, AG Q21] The computer thinks for a set time per move, 10 seconds to start with, counted in seconds and not in games imagined. Andrei there: "Let's stick to the seconds budget for AI, the purpose of this game is fun, not the strongest and most consistent AI." Its strength therefore depends on the machine it thinks on.

[SOURCE chat, 2026-12-25, Q16; AG Q41] Each computer seat has its own thinking time on the setup screen: whole seconds from 1 to 60, starting at 10.

[SOURCE chat, 2026-12-25, Q16; AG Q41] [INFERRED Q30: the excavator picture for its figure] A computer seat's name and picture are chosen as a person's are, and nothing in the game marks it as a computer except its thinking.

[SOURCE chat, 2026-12-25, Q16; AG Q42] While it thinks, the game reads "<name> is thinking…" over a bar that fills across its thinking time, and the turn's buttons are hidden. Its move then plays out as a person's does.

[SOURCE chat, 2026-12-31, Q63] It plays out one step at a time, half a second apart: each purchase and each dig, with the same "+5" over a nugget as for a person, and then the end of the turn. The page does not scroll by itself to where the computer digs.

[INFERRED Q16] Computer players follow the same rules as people. That includes choosing starting tools (§3).

### 11.8 Where it runs

[SOURCE chat, 2026-12-25, Q16; AG §12] "We confirm using Durable Objects, with flexible architecture to swap it for something else if DO don't fit the bill. Everything else, i.e. map generation and player AI, runs on the game master's machine."

[INFERRED Q16: the board for its map] So online games are held by Cloudflare Durable Objects, built so that another host can take their place, and making the board and the computer players' thinking run on the game master's machine. On one device both run in that browser.

[SOURCE chat, 2026-12-25, Q16; AG Q15] [INFERRED Q16: the board for its map] The finished board is sent to every player, not made again on each device: "Let[']s send the map over to all players, this is less error prone."

[SOURCE chat, 2026-12-25, Q16; AG Q285] [INFERRED Q16: the board for its map] The server refuses a board made with other rules than its own, and the game waits for an up-to-date page to start it.

[SOURCE chat, 2026-12-25, Q36] The rest of the tech stack is AdventureGame's too, with one change, the board drawn as SVG and not with PixiJS: TypeScript throughout with one shared rules engine, a pnpm workspace, Vitest for tests, Vite and React for the pages, and Cloudflare Workers. [`docs/STACK.md`](./docs/STACK.md) has the reasons.

### 11.9 Not carried over

Decisions of AdventureGame's that touch who plays and how, and do not fit Digdug as they stand. None of them was adapted; five have since been answered by Andrei.

| In AdventureGame | Why it does not carry over | Here |
|---|---|---|
| Each player picks one of six figures, their piece on the map and their picture on screen, and no two players share one. Rules settle who gets a figure two players want. | Digdug has no pieces on the board (§3, Q3) and no such art. | Answered (Q30, Q43): an excavator picture each, of eight, and AdventureGame's rules for clashes (§11.2). |
| The game master's "move on" plays the move the player had planned, or a rest if none. | Digdug has no planned move and no rest. | Answered (Q31): the computer makes the move. Details are [OPEN Q44]. |
| Online, a player may plan their next move while others play; it is kept on the server and played in one click on their turn. | A Digdug turn is several digs and purchases, and the board and market change with every turn before it. | Answered (Q32): no planning out of turn. |
| The computer's search weighs the 10 closest sites or a rest, imagines games in which each player heads for one of their closest sites, and scores them by the lead in gold. | All three are built on that game's map and stats. | Answered (Q33): Digdug has its own (§11.7). |
| There is no hidden information, so the server sends every player the whole game. | Digdug said the board is open (Q4) and said nothing about money and tools. | Answered (Q34): everything is open, so this carries over (§11.4). |
| Later seats start with more stamina. | A rule of that game. Every Digdug player starts alike (§3, ¶4), and nothing else is decided. | Not a question. Andrei can say if later seats should get something. |
| Games of 4 and 5 players get a larger map. | A rule of that game's map. Digdug's board has its own aims (Q13). | Not a question yet: whether one depth suits every number of players is asked when depths are measured. |
| The Track button, the map following a walk, rings and edge markers for figures, fight notices, and the layout of player cards. | Screens of that game. | Not copied. |

### 11.10 The play screen

Andrei's answers of 2026-12-26 at 14:11 UTC on the first game screens, quoted in full in [section K of the register](./docs/OPEN_QUESTIONS.md#k-the-details-of-the-first-game-screens).

[SOURCE chat, 2026-12-26, Q56] Everything on the play screen scrolls: "I'd rather everything scroll, so the digging area is not reduced and escavators and the market are not crammed into very limited space". [INFERRED Q56] So nothing stays in place at the top or the bottom of the screen while the board moves.

[SOURCE chat, 2026-12-28, Q60] The board can be scrolled and zoomed. [INFERRED Q60] One finger scrolls it in every direction, and what is above and below it scrolls up and down with it but not sideways. Two fingers zoom it, out to where its whole width is on the screen, and in to twice the size it opens at. It opens on its middle with 10 hexes across the screen of a phone, the size Andrei found right for tapping (Q13).

[SOURCE chat, 2026-12-28, Q61] The tools the player on turn can still use are close to the board and easy to see: "When one plays their turn, they need to first of all see the remaining tools they can use. Can we put them closer to the board and more visible?". [INFERRED Q61] They are in a band of the player's colour right above the board and again right below it, the player's own as large hexes with their names. A tool leaves the band once it is used this turn. The band scrolls with everything else (Q56).

[SOURCE chat, 2026-12-29, Q61] The other players' tools are in the band too: "we need to see all tools close to the digging area, not only the current player's. After all they can use all of them, the difference is only price". [INFERRED Q61] They are under the player's own, smaller, beside a picture of their owner's excavator, with one line that says what a dig with them costs. Their owners stand in turn order from the player on turn, which is the order in which a dig takes a tool (§4). An owner whose tools are all used keeps their place, so the board does not move in the middle of a turn. The others' tools are grey while the player has too few coins to pay for one.

[SOURCE chat, 2026-12-27, Q51] A tap on a hex that can be dug digs it at once: "The dig button is not needed if one can always restart their turn". [INFERRED Q51] A tap on any other hex does nothing.

[INFERRED Q51] Buying works the same way: a tap on a market tool buys it. When the excavator is full, the player's own tools are shown first, and a tap on one of them gets rid of it and buys the other (§6). A market tool the player cannot pay for is grey.

[SOURCE chat, 2026-12-26, Q51] A "Start over" button takes back the whole turn (§4).

[SOURCE chat, 2026-12-27, Q55] Every hex the player on turn can dig right now is always outlined, in one of two colours: "if we always outline hexrs one can dig, in two different colors, free and for one coin, that is enough". Nothing else on the screen says what a dig costs. [INFERRED Q55] White is free, and orange is for one coin.

[SOURCE chat, 2026-12-26, Q55] Empty hexes are dark.

[SOURCE chat, 2026-12-26, Q54] Ending a turn asks first only when nothing was done in it, since that is a pass. The question says so, and says when the pass would end the game.

[SOURCE chat, 2026-12-26, Q52] The turn log opens from a button, the newest turn first. It has every dig, with whose tool and what was paid, every nugget, every purchase, every tool that came onto the market, every market tool that reached 0, and everyone's money after the turn. [INFERRED Q51] What was taken back by starting a turn over is not in it.

[SOURCE chat, 2026-12-26, Q58] The end of the game shows a card with the winner or the shared win, why the game ended, everyone's money, and how many turns it took. The board and the turn log can still be read behind it.

---

## 12. Source: Andrei's message on who plays and how, 2026-12-25

Word for word, typo included, sent in the project chat at 18:57 UTC.

> For decisions regarding multiplayer, hot seat and computer players, you can look at what was done in agagioburner/AdventureGame . I am happy with the decisions made there and ready to have the same setup here

"agagioburner/AdventureGame" is read as the repository `adagioburner/AdventureGame` [INFERRED Q16].
