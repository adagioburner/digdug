# Open Questions

Every point [`GDD.md`](../GDD.md) leaves open, as a question to Andrei. Nothing here has been settled by picking something reasonable. The lettered options are there to make answering quick, and any other answer is fine.

When a question is answered, its heading is struck through and gains the answer and its date, Andrei's words are quoted under it, and the GDD changes to match. Numbers are never reused.

**Answered:** Q1 to Q32 and Q34 to Q40 on 2026-12-25, with Q13 completed and Q27 changed on 2026-12-26; Q43 and Q45 to Q59 on 2026-12-26, with Q51 and Q55 changed on 2026-12-27; Q60 and Q61 on 2026-12-28, with Q61 changed on 2026-12-29; Q62 on 2026-12-29, with Q11 changed by it; Q33 and Q63 on 2026-12-31. **Withdrawn:** Q41, Q42.

**Outstanding: 4.** Q44, from the answer to Q31, and Q64 to Q66, the details of setting up a game online, put to Andrei on 2026-12-31. When each is needed, by the phases of [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md):

| Needed before | Questions |
|---|---|
| The online setup is finished (phase 5); it is being built to the recommendations | [Q64](#q64), [Q65](#q65), [Q66](#q66) |
| Online play (phase 6) | [Q44](#q44) |

**A rule added without a question.** Andrei, 2026-12-25 at 17:58 UTC: *"There's one more important rule: on one turn, one can only dig in one place, that is, cleared hexes should form a connected set (including those where nuggets were)"*. It is in GDD §4.

**Another rule added without a question.** Andrei, 2026-12-26 at 13:12 UTC: *"For the actual game, as players dig, we don't need to give them a choice as to what tool to use. They use theirs if it's available, and the next available player's otherwise."* It is in GDD §4. "The next available player" is read there as the next one in turn order who has a tool for the rock that was not used this turn.

**Two numbers changed without a question.** Andrei, 2026-12-26 at 05:55 UTC: *"Also, let's update the initial number of tools to 2, and the macimum to 5. Otherwise players will find themselves too often without good moves"*. A player starts with 2 tools, not 1, and `n_tools_max` is 5, not 3. It is recorded under [Q13](#q13), with what follows from it, and is in GDD §3 and §9.

---

## A. How the game plays: all answered

Andrei answered Q1 to Q12 in one message, 2026-12-25 at 16:14 UTC, quoted here in full and cited below as "the answers":

> 1a 2a 3a 4a, but hiding some far parts of the board can be an option later 5a 6b, though I'm not sure if we will allow this situation 7a 8a, we may introduce a cap later, but I think having excavators of limited capacity will be enough 9a 10a 11 yes 12a, hopefully one can always dig out a nugget by using everyone's tools, especially in the endgame when tools are plenty,  and still turn a profit.

<a id="q1"></a>
### Q1. ~~How much can a player dig in one turn?~~ **Answered 2026-12-25: each of their own tools once, plus each of everyone else's tools once if they pay; no other cap**

GDD §4. The rules say each tool can be used once during each player's turn, and give no other limit.

- A: As much as they like: each of their own tools once, plus each of everyone else's tools once if they pay.
- B: There is also a cap on digs per turn.

**Answered:** A ("1a"). Follow-up: [Q20](#q20).

<a id="q2"></a>
### Q2. ~~Which sides of the board are the surface?~~ **Answered 2026-12-25: the top edge only**

GDD §4.

- A: The top edge only.
- B: All four sides.

**Answered:** A ("2a").

<a id="q3"></a>
### Q3. ~~Does an excavator have a place on the board?~~ **Answered 2026-12-25: no, any player can dig any exposed hex anywhere**

GDD §3.

- A: No. Any player can dig any exposed hex anywhere.
- B: Yes. It stands somewhere and has to move.

**Answered:** A ("3a").

<a id="q4"></a>
### Q4. ~~Can players see the whole board from the start?~~ **Answered 2026-12-25: yes, all rocks and all nuggets; hiding far parts may be an option later, not decided**

GDD §2.

- A: Yes, all rocks and all nuggets.
- B: Rocks yes, but nuggets are hidden until reached.
- C: Only the exposed hexes; the rest is hidden.

**Answered:** A, "but hiding some far parts of the board can be an option later". The option is recorded in the GDD as not decided.

<a id="q5"></a>
### Q5. ~~Is the 1 coin paid per dig, or once per turn?~~ **Answered 2026-12-25: per dig**

GDD §4.

- A: 1 coin for each dig with someone else's tool.
- B: 1 coin per excavator per turn, then any of its tools.

**Answered:** A ("5a"). Follow-up: [Q21](#q21).

<a id="q6"></a>
### Q6. ~~What happens to a nugget's hex once it is collected?~~ **Answered 2026-12-25: it becomes empty and any nugget touching it is collected too, along a chain; whether nuggets may touch at all is not settled (Q15)**

GDD §5.

- A: It becomes empty and exposes the hexes around it.
- B: It becomes empty, and any nugget touching it is collected too, and so on along a chain.
- C: Something else.

**Answered:** B, "though I'm not sure if we will allow this situation". Whether nuggets may touch stays open under [Q15](#q15). Follow-up: [Q22](#q22).

<a id="q7"></a>
### Q7. ~~When do market prices drop?~~ **Answered 2026-12-25: after every player's turn**

GDD §6.

- A: After every player's turn.
- B: Once per round, when everyone has had a turn.

**Answered:** A ("7a"). Follow-up: [Q23](#q23).

<a id="q8"></a>
### Q8. ~~How many tools can a player buy in one turn, and can they use them at once?~~ **Answered 2026-12-25: any number, usable the same turn; a cap may come later, not decided**

GDD §6.

- A: Any number, usable the same turn.
- B: One per turn, usable the same turn.
- C: Usable only from the next turn.

**Answered:** A, "we may introduce a cap later, but I think having excavators of limited capacity will be enough". No cap is decided.

<a id="q9"></a>
### Q9. ~~How do players choose their starting tool?~~ **Answered 2026-12-25: free, any type, and two players may choose the same**

GDD §3.

- A: Free, any type, and two players may choose the same.
- B: Free, but each player must choose a different type.

**Answered:** A ("9a").

Since 2026-12-26 a player starts with two tools ([Q13](#q13)). The answer is read as holding for each of them, which is marked `[INFERRED]` in GDD §3.

<a id="q10"></a>
### Q10. ~~What happens to a tool a player gets rid of?~~ **Answered 2026-12-25: it is gone, for nothing**

GDD §6.

- A: It is gone, for nothing.
- B: The player gets some money back.
- C: It goes to the market.

**Answered:** A ("10a").

<a id="q11"></a>
### Q11. ~~Can there be two tools for the same rock?~~ **Answered 2026-12-25: yes, on one excavator and on the market. Changed 2026-12-29: no longer on the market (Q62)**

GDD §3 and §6.

- On one excavator, which would dig that rock twice a turn: yes or no?
- On the market at the same time: yes or no?

**Answered:** "11 yes", read as yes to both parts. Follow-up: [Q24](#q24).

**Changed 2026-12-29** for the market, by the answer to [Q62](#q62): it never has two tools for the same rock. An excavator may still hold two.

<a id="q12"></a>
### Q12. ~~What if nuggets are left but nobody digs?~~ **Answered 2026-12-25: the game ends when everyone passes in a row, and the most money wins**

GDD §7.

- A: The game ends when everyone passes in a row, and the most money wins.
- B: A player who can dig must dig.
- C: Something else.

**Answered:** A, "hopefully one can always dig out a nugget by using everyone's tools, especially in the endgame when tools are plenty, and still turn a profit". That a player may pass their turn follows from A and is marked `[INFERRED]` in the GDD.

---

## B. Numbers and the board

<a id="q13"></a>
### Q13. ~~What are the starting numbers?~~ **Answered 2026-12-25: 2 to 6 players; a board as wide as fits comfortably on a phone with hexes still clickable, and deep enough for 10 to 15 rounds; `n_tools_max` 3; `market_size` 5; `n_rock_types` 7; `starting_money` not given (Q28). Changed 2026-12-26: `n_tools_max` 5, and 2 tools to start with**

Andrei, 2026-12-25 at 17:45 UTC: *"number of players: 2 to 6, board_width: so it fis comfortably into the screen of a phone, eith hexes still clickable, and depth enough to work for a 10-15 round game, tools_max: let's start with 3, and market size of 5. n_rock_types can start at 7. We will probably change all these numbers but we need to start with something"*.

The board's width and height are given as aims, not numbers. The numbers have to come from measuring: a width from a phone mock-up, a depth from played-out games, both for Andrei to confirm.

**The width, 2026-12-28: 20 across,** which replaces the next line: [Q60](#q60).

**The width, 2026-12-26: 10 across,** in his [answers on seeing the board](#i-raised-by-building-the-board): "10 across works well, not flattened." The depth depends on the number of players: [Q50](#q50). The 10 to 15 rounds became a number of turns: [Q49](#q49).

The question as asked:

GDD §1 and §9. These are only first values to try, and live in the config.

- Players in a game, fewest and most
- `board_width` and `board_height`
- `n_rock_types`
- `n_tools_max`
- `starting_money`
- `market_size`

**The tools, changed 2026-12-26.** Andrei at 05:55 UTC: *"that woll do for the moment. Also, let's update the initial number of tools to 2, and the macimum to 5. Otherwise players will find themselves too often without good moves"*. The first sentence is about the depth of the board, a separate matter.

- "The maximum" is `n_tools_max`: 5, replacing the 3 above.
- "The initial number of tools" is the tools a player starts with: 2, replacing the "one tool" of his rules message (¶4). This question had not asked for it.

`market_size`, `starting_money` and the prices were not mentioned and stay as they are.

What follows from it, marked `[INFERRED]` in GDD §3 for Andrei to strike:

- What was said of the one starting tool holds for each of the two: both are of the player's choice (¶4), free and of any type ([Q9](#q9)), and both are set on the setup screen ([Q35](#q35)).
- A player's two starting tools may be for the same rock, since each is of any type (Q9) and an excavator may hold two tools for the same rock ([Q11](#q11)).

### Q14. ~~What happens on a tie, and do tools count at the end?~~ **Answered 2026-12-25: a tie is a shared victory; whether tools count is Q25**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*. The part about tools was not answered and is now [Q25](#q25).

GDD §7. The goal mentions only money.

- A: Shared victory, and tools are worth nothing.
- B: A tie-break. Which?

<a id="q15"></a>
### Q15. ~~How is the board filled?~~ **Answered 2026-12-25: rock types change with depth, from mostly sand, clay and sandstone down to granite and basalt; clusters typically block a quarter to half of the width and can still be dug around; nuggets are about 2 to 4 hexes apart on average and pay 5 coins, not 10**

Andrei, 2026-12-25 at 17:40 UTC:

> Let us change which rock types are more common with depth; it starts with mostly sand, clay, and sandstone, and goes down to granite and basalt.The clusters should be big enough to typically block a quarter to half width, though it should still be possible to dig around them.
> There should be enough gold nuggets for everyone to be able to get at least one each turn; more later in the game. So let us change the payout for each one to 5, and make them common enough, about 2-4 hexes apart on average.

The payout of 5 replaces the 10 of his rules message. Market prices were not mentioned and still start at 10. Follow-ups: [Q26](#q26) and [Q27](#q27). The question as asked:

GDD §2.

- How many nuggets, or what share of the hexes?
- Can nuggets be anywhere, or only below some depth? May they touch each other?
- Is every rock type equally common?
- How big is a typical cluster of one rock: a few hexes, or large areas?

---

## C. Who plays, the hexes, the name and the extra rules

This section was "Can wait" in the first draft. Q16 is answered, and each of the others now says when it is needed.

<a id="q16"></a>
### Q16. ~~Who plays, and how?~~ **Answered 2026-12-25: as in AdventureGame. Computer players and play on one device: yes. No time limit on a turn, and an online game lasts 1, 3, 7 or 14 days. Seat 1 goes first, seats in the order set up or drawn at random**

Andrei, 2026-12-25 at 18:57 UTC: *"For decisions regarding multiplayer, hot seat and computer players, you can look at what was done in agagioburner/AdventureGame . I am happy with the decisions made there and ready to have the same setup here"*.

The decisions were read from `adagioburner/AdventureGame` at commit `4012534` of 2026-11-04 (its `GDD.md`, `docs/STACK.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` and `docs/OPEN_QUESTIONS.md`) and are recorded in GDD §11, each tagged with where that game decided it. The four parts of the question:

- **Computer players:** yes. Any seat can be the computer's, each with its own thinking time, and computers play the seats left empty when an online game starts (GDD §11.2, §11.7).
- **Several people on one device:** yes, with no account needed (GDD §11.6).
- **Time limit:** none on a turn. Online, the game master may move a slow player on at their own discretion, and a game lasts 1, 3, 7 or 14 days, after which the most money wins (GDD §11.4, §11.5).
- **Who goes first:** seat 1. Turn order is fixed at the start. Seats go in the order set up, with the game master in seat 1 online, or are drawn at random with "Shuffle seats" on (GDD §11.1).

**How "the same setup" was read,** so Andrei can narrow it. Taken as part of it: accounts and the game list, the game master and their controls, the lifetime of online games, resigning to the computer, the message board in each online game, the checked message board on the game list page, and hosting on Durable Objects with the board made and the computers thinking on the game master's machine. Not taken as part of it: how AdventureGame's screens look and what their buttons say, which is the starting point when Digdug's screens are built, and the rest of its tech stack, which is [Q36](#q36).

**Four stand-ins,** each marked `[INFERRED Q16]` in the GDD: AdventureGame's map is Digdug's board; its gold, as what decides the winner, is money; its dice, as the only chance during play, are the market's random tools; and its 2 to 5 players are Digdug's 2 to 6 (Q13).

**What does not carry over** is in GDD §11.9 and has not been adapted. Follow-ups: [Q30](#q30) to [Q36](#q36). The question as asked:

GDD §1. Andrei has said "online multiplayer" (project chat, 2026-12-25).

- Computer players: yes or no?
- Several people on one device: yes or no?
- Is there a time limit on a turn, or can a game run over days?
- Who goes first?

<a id="q17"></a>
### Q17. ~~Which way do the hexes point?~~ **Answered 2026-12-25: flat sides up, after a change to points up and back; 10 across is the width to try first**

GDD §2. With points up, rows are straight and columns zigzag. With flat sides up, columns are straight and rows zigzag, so the top edge is uneven.

- A: Points up.
- B: Flat sides up.

**Answered:** B. Andrei gave four messages on 2026-12-25, and the last stands:

- 19:27 UTC, B: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*.
- 19:38 UTC, changed to A: *"actually I think more hexes will fit horizontally if we have them pointy side up, so we should choose that"*.
- 19:40 UTC, on drawing hexes with points up: *"we actually can draw them pretty flat, almost as bricks overlayed by half their length"*.
- 19:48 UTC, back to B: *"point taken, let's go back to flat side up, so we can fit 10 across"*.

**What came between the last two.** His reason for points up was checked and put to him with a picture (`design/hex-orientation.png` in the project's files). On a phone screen 360 wide, with every hex 40 across at its narrowest: points up fits 8 across, or 9 in the long rows if every other row is one hex short; flat sides up fits 10, because its columns lock into each other. Points up fits more rows down the screen, 18 against 16, and 23 when drawn 32 tall like bricks, and it gives a straight top edge.

What follows from the answer, marked `[INFERRED]` in GDD §2 for Andrei to strike:

- 10 across is the first `board_width` to try, and is not fixed until he has held it on his phone (Q13). He has since: it is 10, with the hexes drawn regular, "not flattened" (2026-12-26).
- `board_width` counts columns and `board_height` the hexes in each column.
- The top hex of every column is on the surface, the columns that sit half a hex lower included, since nothing is above them.
- The drawing "pretty flat, almost as bricks" was said of hexes with points up and is not carried over to flat sides up.

Follow-up: [Q41](#q41).

<a id="q18"></a>
### Q18. ~~Is Digdug the game's name, or a working title?~~ **Answered 2026-12-25: a working title; the name as it stands is Dig It Up ("dig it up, maybe?")**

GDD §1. Dig Dug is also the name of a well-known Namco arcade game.

**Answered** in two messages on 2026-12-25:

- 19:56 UTC, on what the name should do: *"I liked playing digdug and digger when I was small, so I wanted this game to remind of them, at least in the name. Please suggest a name that would sound in the same vein"*.
- 20:00 UTC, after names were suggested to him in the project chat, "Dig It" among them: *"dig it up, maybe?"*

So the name as it stands is Dig It Up. The capitals are not his, and with "maybe" he may yet change it. The game's screens carry this name. The repository, the code and the preview site's address keep "digdug", the working title, unless Andrei asks to change them.

<a id="q19"></a>
### Q19. ~~Are the possible additional rules in the first version?~~ **Answered 2026-12-25: no, both are left out until the basic game works**

GDD §8. Excavators of different size, and lava hexes.

- A: Leave both out until the basic game works.
- B: Include one or both. Prices, sizes and how lava refills would then need rules.

**Answered:** A ("19 A"), in Andrei's message of 2026-12-25 at 19:56 UTC, quoted in full at the head of [section E](#e-follow-ups-to-q16-where-adventuregames-setup-does-not-fit-as-it-stands).

---

## D. Follow-ups to the answers

Small points the answers left open.

<a id="q20"></a>
### Q20. ~~If someone uses my tool on their turn, can I still use it on mine?~~ **Answered 2026-12-25: yes**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*.

GDD §4, from Q1. "One tool can be used only once during each player's turn" suggests yes: the limit starts again every turn.

<a id="q21"></a>
### Q21. ~~Can an owner refuse to let others use their excavator?~~ **Answered 2026-12-25: no**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*.

GDD §4, from Q5. The rules mention no permission, which suggests no.

<a id="q22"></a>
### Q22. ~~Does clearing one hex next to two nuggets collect both?~~ **Answered 2026-12-25: yes**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*.

GDD §5, from Q6. The wording suggests yes, for 20 coins.

<a id="q23"></a>
### Q23. ~~Do all market tools start the game at 10?~~ **Answered 2026-12-25: yes**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*.

GDD §6, from Q7. If so, they all fall together and all reach 0 on the same turn unless bought.

- A: Yes, all at 10.
- B: Staggered. How?

<a id="q24"></a>
### Q24. ~~Can a sold tool's replacement be for the same rock?~~ **Answered 2026-12-25: it can**

Andrei, 2026-12-25 at 16:31 UTC: *"20 yes, 21 no, 22 yes, 23 yes, 24 it can but it makes no sense for the player to do it, 14 it's a shared victory"*. His remark about the player reads as being about a player swapping a tool for one of the same rock, which the rules allow (Q11) and leave to the player.

GDD §6, from Q11. "A different random tool" could mean a tool for a different rock than the one just sold, or simply another tool.

- A: Any rock, the same one included.
- B: A different rock from the one just sold.

<a id="q25"></a>
### Q25. ~~Do tools count for anything at the end of the game?~~ **Answered 2026-12-25: no**

Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*.

GDD §7, from Q14. The goal mentions only money, which suggests no.

<a id="q26"></a>
### Q26. ~~Which two rocks join sand, clay, sandstone, granite and basalt?~~ **Answered 2026-12-25: left to Claude; limestone and slate, between sandstone and granite**

Andrei, 2026-12-25 at 17:58 UTC: *"What other common rock types are there? Please improvise."* Chosen: limestone and slate, giving sand, clay, sandstone, limestone, slate, granite, basalt from the top down. The two names and their place are Claude's choice, made because Andrei asked for one, and his to change. The question as asked:

GDD §2, from Q15 and Q13. Andrei named five rocks and then set `n_rock_types` to 7 (the question first asked whether the five were the full list). Which are the other two, and what is the order of all seven from the top down?

<a id="q27"></a>
### Q27. ~~May nuggets touch, and do they get denser with depth?~~ **Changed 2026-12-26: they are kept apart, so that no one gets two with no effort (on 2026-12-25: they may touch from time to time); nothing said on depth, so spacing does not depend on it**

Andrei, 2026-12-25 at 17:58 UTC: *"Yes, let them touch from time to time."* Then, on seeing the boards, 2026-12-26 at 00:23 UTC: *"and let us keep nuggets from clustering after all. it's unfair ehen a player grts two or more with no effort"*. The second stands.

Read as at least 3 steps between any two, marked `[INFERRED]` in GDD §2 for Andrei to strike: nuggets 1 step apart touch, and two that are 2 steps apart always have a hex between them that touches both, so one dig would still collect two. From 3 steps on, one dig never does. The rules for collecting several at once (Q6, Q22) stay as they are and no longer come up.

The question as asked:

GDD §2 and §5, from Q6 and Q15. Touching nuggets are collected together in a chain (Q6), and Andrei was not sure the situation would be allowed. "More later in the game" could come from players owning more tools, or from more nuggets deeper down.

- May two nuggets touch: yes or no?
- Spacing: the same at every depth, or closer together deeper down?

<a id="q28"></a>
### Q28. ~~What is `starting_money`?~~ **Answered 2026-12-25: 50**

Andrei, 2026-12-25 at 17:58 UTC: *"We can be generous, so people don't feel that their options are limited. Shall we say 50?"* The question as asked:

GDD §3 and §9, from Q13, which gave every other starting value. For scale: a market tool starts at 10 coins, a nugget pays 5, and using someone else's tool costs 1.

<a id="q29"></a>
### Q29. ~~Does ice replace sandstone or limestone?~~ **Answered 2026-12-25: ice replaces sandstone, in its place: sand, clay, ice, limestone, slate, granite, basalt**

GDD §2, from Q26. Andrei, 2026-12-25 at 18:06 UTC: *"maybe if we use ice instead of sandstone or limestone, it will be easy to draw? We need sevel textures that would be easy to tell apart, bu cilir and pattern"*. The need for seven textures easy to tell apart by color and pattern is recorded in the GDD. Sandstone is the closest in color to sand; limestone is a pale grey near slate and granite.

- A: Ice replaces sandstone, in its place: sand, clay, ice, limestone, slate, granite, basalt.
- B: Ice replaces limestone: sand, clay, sandstone, ice, slate, granite, basalt.
- C: Ice goes somewhere else in the order. Where?

**Answered** at 18:08 UTC: *"A sounds good"*.

---

## E. Follow-ups to Q16: where AdventureGame's setup does not fit as it stands

Q30 to Q34 are decisions of AdventureGame's that touch who plays and how and cannot be carried over unchanged (GDD §11.9). None has been adapted. Q35 and Q36 are two things the same setup left undecided here. "Recommended" marks the option Claude would have built if asked to choose; it was not a decision.

All are answered. Q36 was answered at 19:27 UTC, and [Q33](#q33) on 2026-12-31. Andrei, 2026-12-25 at 19:56 UTC, answered the rest in one message, quoted here in full and cited below as "the answers of 19:56":

> 18. I liked playing digdug and digger when I was small, so I wanted this game to remind of them, at least in the name. Please suggest a name that would sound in the same vein
> 19 A
> 30 B
> 31 the AI should make a move for them
> 32 A
> 34 yes
> 35 A

<a id="q30"></a>
### Q30. ~~What does a player choose besides a name?~~ **Answered 2026-12-25: a picture of an excavator, one each**

GDD §11.2. In AdventureGame each player picks one of six figures: it is their piece on the map and their picture on screen, and no two players share one. Digdug has no pieces on the board (Q3).

- A: A colour, one each, used wherever that player is shown. Needs no art. Recommended.
- B: A picture of an excavator, one each. Needs six pictures.
- C: Only a name.

**Answered:** B ("30 B"), in the answers of 19:56. With pictures in place of figures, what AdventureGame decided about choosing a figure fits again and is in GDD §11.2: the picture is chosen with the name, can be changed until the start, and one that someone else holds cannot be taken. Follow-up: [Q43](#q43).

<a id="q31"></a>
### Q31. ~~What does the game master's "move on" do to a player who is taking too long?~~ **Answered 2026-12-25: the computer makes the move for them**

GDD §11.5. In AdventureGame it plays the move the player had planned, or a rest if there is none. Digdug has no planned move and no rest.

- A: It ends the player's turn as it stands. What they already dug and bought this turn stays, and nothing more is done for them. Recommended.
- B: Something else. What?

**Answered:** B, in the answers of 19:56: *"the AI should make a move for them"*. Marked `[INFERRED Q31]` in GDD §11.5, for Andrei to strike: it is for that one turn, and the seat stays the person's, which is what tells moving a player on from resigning them. Follow-up: [Q44](#q44).

<a id="q32"></a>
### Q32. ~~Online, can a player plan their turn while others play?~~ **Answered 2026-12-25: no**

GDD §11.4. In AdventureGame a player online may draw their next move while the others play, and one click plays it when their turn comes. On one device nobody plans out of turn. In Digdug the board and the market change with every turn before yours, so a plan can go stale.

- A: No. You can look at everything while you wait, and act only on your turn. Recommended to start with.
- B: Yes. You line up digs and purchases, and on your turn the ones still possible are offered to play.

**Answered:** A ("32 A"), in the answers of 19:56.

<a id="q33"></a>
### Q33. ~~How does the computer player choose its move?~~ **Answered 2026-12-31: as proposed, for now**

GDD §11.7. Carried over: it is MCTS with the standard defaults, thinking for a set number of seconds. Not carried over, because in AdventureGame each is built on that game's map:

- what the search weighs on a turn (there: the 10 closest sites, or a rest);
- how the games it imagines are played out (there: each player heads for a random one of their closest sites);
- how an imagined game is scored (there: by the lead in gold).

As first asked, there was nothing to answer: a proposal for all three was to come at the start of the computer player phase (phase 4), for Andrei to rule on, as happened in AdventureGame.

Added 2026-12-25, from Q35: starting tools are set on the setup screen. The same proposal asks whether a computer seat's starting tool is chosen by the computer or by whoever sets up the game. Since 2026-12-26 that is two starting tools for each seat ([Q13](#q13)).

**The proposal, put to Andrei on 2026-12-29.** He wrote "phase 4 can start now" at 09:13 UTC. What follows is what Claude proposed to build, in four parts, each his to change. [`plans/PHASE_4.md`](./plans/PHASE_4.md) §3 has the reasons, what else could be chosen, and the table of everything that was measured: some forty matches between candidate designs on a prototype that is not in the repository. Every number in it (10, 4, 3, 4) was part of the proposal.

- **a. What it weighs on its turn.** At every point of its turn: collecting one of the 10 nuggets that are cheapest to collect from there, each by its cheapest run of at most 4 digs (its own tools first, then other players' at the fee, buying from the market what the run still lacks); or ending the turn. When no nugget pays for itself, also one dig with a tool of its own, the one that brings it nearest to a nugget. It never buys a tool it will not dig with that turn.
- **b. How the games it imagines are played.** Every player in them plays by one rule. A player who has more money than anyone else and whose pass would end the game passes. Otherwise the player collects nuggets while one pays for itself, each time one of the 3 cheapest, picked at random. With none that pays, the player with more money than anyone else ends the turn, and any other player who has collected nothing yet this turn takes the cheapest nugget in reach, even at a loss. The market's new tools are drawn from the computer's own dice, so it does not know what the real market will bring. A game is imagined 4 rounds ahead, not to its end.
- **c. How an imagined game is scored.** One that ended within those rounds: 1 for a win, its share of 1 for a shared win (½ with two winners, ⅓ with three; as first put, ½ always; changed the same day, with no clear difference to how it plays), 0 for a loss. One that was cut short: AdventureGame's formula on the lead in money, `(lead / (|lead| + 1) + 1) / 2`, the lead being its money less the richest other player's.
- **d. Who chooses a computer seat's starting tools.** The computer chooses its own, the way it chooses a move. When the game starts, the computer seats choose in turn order, after the people: each imagines games with every pair it could take, given the tools already chosen in the other seats, and takes the pair it looked at most. It thinks about it as long as about a move, under "<name> is choosing its tools…". The other ways: B, a plain rule with no thinking (the two rocks that by themselves open the way to the most nuggets), shown on its seat on the New game screen, with which every computer in a game takes the same pair; and C, whoever sets up the game chooses.

What was measured, in short, with 2 players and a third of a second to think: the proposal beat the stand-ins in 98% of 80 games; between two of them, 77 games of 80 ended by the last nugget; and thinking four times as long made it no stronger.

**Answered** at 08:45 UTC on 2026-12-31, with the computers built to the proposal and on the preview site since 2026-12-29: *"the computer players are strong enough for now, let us finish that pr and keep moving forward. We can work on improving them later"*. He did not go through the parts. It is read as all four as proposed, with the shared win counted as its share, and as the pace of [Q63](#q63) too, since that is what the pull request he asks to finish holds. It is in GDD §11.7, and its numbers in §9.

"For now" and "later" leave the computer open to be improved. What was measured of games between computers, in [`plans/PHASE_4.md`](./plans/PHASE_4.md#3g-what-the-harness-measured), was put to him on 2026-12-29 and he has said nothing on it: they are shorter than the aim of [Q49](#q49), the last seats win less often, and a few in a hundred end by everyone passing. Nothing follows from it until he does.

<a id="q34"></a>
### Q34. ~~Can every player see everyone's money and tools at all times?~~ **Answered 2026-12-25: yes**

GDD §11.4. The board is open to all (Q4), and other players' tools have to be seen to be used (GDD §4). Money is not mentioned. AdventureGame has no hidden information at all, and its online play and its one-device play both rest on that: the server sends everyone the whole game, and one screen shows it all.

- A: Yes, everything is open. The wording so far suggests this.
- B: Money is hidden. Play on one device then needs a way to hide it between turns, and the server must send each player a different view.

**Answered:** A ("34 yes"), in the answers of 19:56. Nothing in the game is hidden from any player, so AdventureGame's way carries over: the server sends everyone the whole game (GDD §11.4).

<a id="q35"></a>
### Q35. ~~How and when does each player choose their starting tool?~~ **Answered 2026-12-25: on the setup screen, with the board in view, changeable until the start, and everyone sees the choices**

GDD §3 and §11.2. ¶4 gives each player "one tool of their choice", free, of any type, and two players may choose the same (Q9). AdventureGame has nothing like it. The rules engine takes the starting tools as given, whichever way they are chosen.

- A: On the setup screen, with the board in view. Each player sets theirs and may change it until the game starts, and everyone sees the choices. The least to build.
- B: In turn order once the game starts, each player seeing the choices made before theirs. Gives later seats something for moving later.
- C: All at once and in secret, shown together.

**Answered:** A ("35 A"), in the answers of 19:56. It is in GDD §3 and §11.2. Who chooses for a computer seat is answered under [Q33](#q33): the computer.

Since 2026-12-26 a player starts with two tools ([Q13](#q13)). Both are read as set this way, which is marked `[INFERRED]` in GDD §3.

<a id="q36"></a>
### Q36. ~~Is the rest of the tech stack AdventureGame's too?~~ **Answered 2026-12-25: yes, as proposed, with the board drawn as SVG**

GDD §11.8 carries over the hosting: Durable Objects, swappable, with the board made and the computers thinking on the game master's machine. The project's rules say the rest of the stack is chosen once the game's rules are known. The plan's proposal ([`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) §3): the same as AdventureGame (TypeScript throughout with one shared rules engine, a pnpm workspace, Vitest for tests, Vite and React for the pages, Cloudflare Workers), with one change: the board is drawn as SVG, not with PixiJS.

- A: As proposed.
- B: Something else. What?

**Answered:** A ("36 yes"). Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*. It is in GDD §11.8.

---

## F. Raised by drafting the build plan: what the rules engine needs

Small points the rules leave open that the engine cannot be written without. All four are answered.

<a id="q37"></a>
### Q37. ~~What counts as a pass?~~ **Answered 2026-12-25: a turn in which the player does nothing at all**

GDD §7, from Q12: the game ends when every player passes in a row.

- A: A turn with no dig. Buying or getting rid of a tool does not change that.
- B: A turn in which the player does nothing at all.

Q12 was asked as "what if nuggets are left but nobody digs?", which suggests A.

**Answered:** B ("37 b"). Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*. So a turn with a purchase and no dig is not a pass, which is marked `[INFERRED Q37]` in GDD §7.

<a id="q38"></a>
### Q38. ~~Does a tool that comes onto the market during a turn drop in price at the end of that turn?~~ **Answered 2026-12-25: no, the next player sees it at 10**

GDD §6. A tool bought is replaced at once by another at 10, and prices drop by 1 after every player's turn (Q7).

- A: Yes, with the rest. The next player sees it at 9, and only the buyer could have had it at 10.
- B: No. The next player sees it at 10.

"Drops by 1 each turn" suggests A.

**Answered:** B ("38 b"). Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*.

<a id="q39"></a>
### Q39. ~~Are market tools drawn with every rock equally likely?~~ **Answered 2026-12-25: yes, for now**

GDD §6: a replacement is "chosen randomly". ¶5 says there are always `market_size` tools, so the first five are drawn too.

- A: Yes. Each of the seven rocks is equally likely, for the first five and for every replacement.
- B: Some rocks are likelier. Which, and how much?

The wording suggests A.

**Answered:** A, "for now, yes". Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*.

<a id="q40"></a>
### Q40. ~~When the last nugget is collected, does the game end at once?~~ **Answered 2026-12-25: at once**

GDD §7, ¶6: the game ends "when all gold nuggets have been dug out".

- A: At once, in the middle of that player's turn.
- B: At the end of the round, so that every player has had the same number of turns.

The wording suggests A.

**Answered:** A, "there's no point continuing". Andrei, 2026-12-25 at 19:27 UTC: *"36 yes, 17 let's say B, 25 no, 37 b, 38 b, 39 for now, yes, 40 A, there's no point continuing"*.

---

## G. Follow-ups to Q17

<a id="q41"></a>
### Q41. ~~With flat sides up, which columns sit half a hex lower?~~ **Withdrawn 2026-12-26: `board_width` is 10, and with an even width nothing depends on it**

GDD §2, from Q17. Every other column sits half a hex lower than its neighbours. Counting the leftmost column as the first:

- A: The even columns sit lower, so the first column is a high one.
- B: The odd columns sit lower, so the first column is a low one.

With an even `board_width` the two are mirror images and nothing depends on the choice. That includes 10, the width to try first (Q17). With an odd one they differ: under A both edge columns are high ones, under B both are low ones.

Andrei chose 10 across on 2026-12-26 (Q13), so the question falls away. The boards are made as in A. It comes back if the width ever becomes odd.

It had been withdrawn once before, on 2026-12-25 at 19:38 UTC, when Q17 changed to points up, and reopened at 19:48, when it changed back.

<a id="q42"></a>
### Q42. ~~With points up, does every row have the same number of hexes?~~ **Withdrawn 2026-12-25: Q17 went back to flat sides up, so no row is set off**

It was asked while Q17 stood at points up, between 19:38 and 19:48 UTC, and never answered. The question as asked:

GDD §2, from Q17. Every other row is set off by half a hex, "as bricks overlayed by half their length".

- A: Every row has `board_width` hexes. The board's two sides then zigzag by half a hex, and it needs half a hex more room across.
- B: Every other row is one hex short. The board's sides stay straight, and at the same hex size one more hex fits across in the long rows. Then: is the top row a long one or a short one?

---

## H. Follow-ups to the answers of 19:56

Two details the answers left open. Neither needs answering now: each goes on the details page that opens its phase.

<a id="q43"></a>
### Q43. ~~How many excavator pictures are there, who draws them, and who gets one that two seats want?~~ **Answered 2026-12-26: eight, drawn by Claude for Andrei to judge, and a picture someone holds is greyed out**

GDD §11.2, from Q30. A game takes up to 6 players, so at least six pictures are needed.

- How many: six, or more than six so that one is always free?
- Who draws them: Claude, as simple drawings for Andrei to approve, or Andrei supplies them?
- Clashes: AdventureGame's rules (its Q49) are that a person who wants a figure a computer holds gets it and the computer switches to a free one, and that of two people asking to join with the same figure, the first to be accepted gets it and the other picks again. The first rule counts on a figure always being free, which six figures for five seats guaranteed there. With six pictures and six seats it is not guaranteed here.

Needed before the first game screens (phase 3).

**Put to Andrei on 2026-12-26** with the details of [section K](#k-the-details-of-the-first-game-screens), as one question with a recommendation: eight pictures, so that one is always free even with six seats; drawn by Claude as first drafts for him to judge on the preview site, one machine in eight colours, each with a marking of its own; a picture someone holds greyed out for the others; and AdventureGame's rules for the two clashes, which only come up once there are computers and online games.

**Answered:** as recommended ("43 yes"), in the [answers of 14:11](#k-the-details-of-the-first-game-screens). The drawings are first drafts, and Andrei has yet to see them.

<a id="q44"></a>
### Q44. When the game master moves a player on, how long does the computer think, and from where does it carry on?

GDD §11.5, from Q31.

- Thinking time: the 10 seconds a resigned seat gets (GDD §11.4), or another number?
- If the player had already dug or bought something in that turn: does the computer carry on from there, keeping what was done?

Needed before online play (phase 6).

---

## I. Raised by building the board

Andrei looked at the first boards on his phone and answered in two messages on 2026-12-26, quoted here in full. At 00:22 UTC:

> 10 across works well, not flattened. The depth should depend on the number of players.
> What does not work:
> nuggets in the first two rows
> brivk like pattern for some rock types
> large clusters: 12+ is I guess too large

And at 00:23 UTC:

> and let us keep nuggets from clustering after all. it's unfair ehen a player grts two or more with no effort

What each part settles: the width, [Q13](#q13), and with it [Q41](#q41); hexes drawn regular, [Q17](#q17); the depth, [Q47](#q47); the first two rows, [Q45](#q45); the size of clusters, [Q46](#q46); nuggets kept apart, [Q27](#q27). The brick-like patterns are about [Q29](#q29): clay, limestone and basalt had rows of pieces with shifted joints, and have been drawn again without them.

<a id="q45"></a>
### Q45. ~~May a nugget lie in the top row?~~ **Answered 2026-12-26: no, and not in the second row either**

GDD §2 and §5. Q15 asked whether nuggets can be anywhere or only below some depth, and the answer did not say. On the first boards they could be anywhere, and a board 10 across had two in the top row on average. Such a nugget can be collected on the very first turn, by clearing any hex beside it.

- A: Yes, anywhere.
- B: Not in the top row.
- C: Only below some depth. How deep?

**Answered:** C, below the second row. "Nuggets in the first two rows" is on his list of what does not work.

<a id="q46"></a>
### Q46. ~~How large may a cluster of one rock be?~~ **Answered 2026-12-26: 12 hexes or more is too large**

GDD §2, from Q15, which gave the width a cluster blocks and not its size. This was not asked: Andrei said it on seeing the boards, where half of all the rock was in clusters of 12 hexes or more, up to 23. With his "I guess", 11 is the largest for now and his to change.

<a id="q47"></a>
### Q47. ~~How deep is the board for each number of players?~~ **Answered 2026-12-26: 12 hexes for each player, for now; changed the same day (Q48 to Q50)**

GDD §2 and §9, from Q13. Andrei, 2026-12-26 at 00:22 UTC: *"The depth should depend on the number of players."* He gave no numbers, so these were put on the board page and to him, to confirm or replace:

| Players | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Hexes deep | 24 | 36 | 48 | 60 | 72 |

They are worked out from two things he said: a game lasts 10 to 15 rounds (Q13), and there should be enough nuggets for everyone to get at least one each turn (Q15). At 12 hexes a player, each has 12 to 13 nuggets, one for each round of a game in the middle of that range. On a phone 360 wide a board for 2 is about one and a third screens tall, and one for 6 about four.

**Answered** at 05:55 UTC: *"that woll do for the moment"*. How many rounds a game really lasts is not known until games are played. Phase 2 measures it for each number of players, and if it is not 10 to 15, brings other depths for Andrei to rule on. **Measured and changed the same day:** [Q48](#q48) to [Q50](#q50).

---

## J. Raised by measuring games

<a id="q48"></a>
### Q48. ~~Now that games have been measured, how deep should the board be?~~ **Answered 2026-12-26: 25 hexes and 5 more for each player, so that games with 5 or 6 take fewer rounds; changed within the hour (Q49, Q50)**

GDD §2 and §9, from Q13 and Q47. The aim is a game of 10 to 15 rounds. No person has played yet, so phase 2 measured games between stand-ins: players that follow a fixed rule ([`ARCHITECTURE.md`](./ARCHITECTURE.md) has it). How long a game lasts turned out to depend on how much players dig with each other's tools, so there are two kinds. One does it whenever it pays, the other never does. Each number is the average over 100 games, with the share of those games that lasted 10 to 15 rounds.

**When everyone uses everyone's tools whenever it pays:**

| Hexes a player | 2 players | 3 players | 4 players | 5 players | 6 players |
|---|---|---|---|---|---|
| **12, as it is** | 10.8 (81%) | 9.3 (42%) | 8.1 (8%) | 7.4 (4%) | 6.7 (0%) |
| 14 | 12.2 (89%) | 10.4 (76%) | 8.8 (23%) | 8.0 (9%) | 7.6 (2%) |
| 16 | 13.8 (82%) | 11.4 (89%) | 10.1 (69%) | 8.8 (21%) | 8.3 (8%) |
| 20 | 15.9 (35%) | 13.3 (89%) | 11.5 (91%) | 10.3 (76%) | 9.5 (49%) |
| 24 | 18.1 (7%) | 14.6 (64%) | 12.9 (91%) | 11.8 (95%) | 10.5 (80%) |

**When everyone digs with their own tools only:**

| Hexes a player | 2 players | 3 players | 4 players | 5 players | 6 players |
|---|---|---|---|---|---|
| **12, as it is** | 13.2 (86%) | 13.6 (89%) | 13.6 (95%) | 13.7 (89%) | 13.8 (96%) |
| 14 | 15.2 (68%) | 15.4 (56%) | 15.3 (60%) | 15.6 (49%) | 15.6 (53%) |
| 16 | 16.9 (23%) | 17.1 (15%) | 17.2 (11%) | 16.9 (7%) | 17.4 (5%) |
| 20 | 20.1 (0%) | 20.2 (0%) | 20.3 (0%) | 20.3 (0%) | 20.6 (0%) |
| 24 | 23.4 (2%) | 23.3 (0%) | 23.3 (0%) | 23.5 (0%) | 23.4 (0%) |

So for 2 players 12 hexes each is right either way. For more, it is right if they keep to their own tools and too shallow if they share: with 6 players each turn then collects two nuggets, not one, and the game is over in 7 rounds. No one depth suits both from 4 players on. Real players will be somewhere between, and the stand-ins cannot say where, though Q12's answer expects that players will use everyone's tools, "especially in the endgame".

Depth also costs scrolling: a board for 6 is about four phone screens tall at 12 hexes a player, and about eight at 24.

- A: Keep 12 for each player until you have played real games in phase 3, then decide.
- B: Make the boards for 3 to 6 players deeper now, for players who share tools: 16 a player for 3 (48 deep), 20 for 4 and 5 (80 and 100), and 24 for 6 (144).
- C: Something else.

Claude's suggestion was A.

**Answered:** C. Andrei, 2026-12-26 at 12:32 UTC: *"Concerning the length of the game, the rule should be different after all. We are aiming for a balance between games with different numbers of players: we want games with 5 or 6 players take less rounds because otherwise they will be too long in turns. 25+5\*n_players sounds more like it."*

The formula is read as the depth in hexes, since it takes the place of 12 for each player: 35, 40, 45, 50 and 55 for 2 to 6 players. Measured the same way as above, 100 games each:

| | 2 players | 3 players | 4 players | 5 players | 6 players |
|---|---|---|---|---|---|
| Hexes deep | 35 | 40 | 45 | 50 | 55 |
| Rounds, using everyone's tools whenever it pays | 14.3 | 10.0 | 7.7 | 6.7 | 5.8 |
| Rounds, own tools only | 18.5 | 14.9 | 13.2 | 12.1 | 11.3 |
| Turns, using everyone's tools whenever it pays | 28 | 29 | 29 | 31 | 32 |
| Turns, own tools only | 36 | 44 | 51 | 58 | 65 |

What followed: how many rounds are aimed at was no longer the same for every number of players ([Q49](#q49)).

<a id="q49"></a>
### Q49. ~~How long should a game last at each number of players?~~ **Answered 2026-12-26: about 25 turns with 2 players, up to about 40 with 6**

GDD §2 and §9, from Q13 and Q48. The aim was 10 to 15 rounds for everyone. Since Q48, games with 5 or 6 players should take fewer. He was shown the table above and asked how many, and whether 10 to 15 still held for fewer players.

**Answered** at 13:05 UTC, by turns and not by rounds: *"the formula needs adjusting, I'm aiming for from about 25 turns for 2 players to 40 for 6"*. That is about 12 rounds for 2 players and 7 for 6. It takes the place of the 10 to 15 rounds.

<a id="q50"></a>
### Q50. ~~How much sharing of tools are the 25 to 40 turns meant for?~~ **Answered 2026-12-26: players share tools wherever it pays, so the board is 10 hexes deep and 10 more for each player**

GDD §1, §2 and §9, from Q49. The depth that gives those turns depends on how much players dig with each other's tools. Turns a game lasted, on average over 100 games between stand-ins:

| Depth | Stand-ins | 2 players | 3 players | 4 players | 5 players | 6 players |
|---|---|---|---|---|---|---|
| 15 + 5 for each player | share | 23 | 24 | 25 | 27 | 27 |
| | do not | 27 | 34 | 41 | 48 | 56 |
| **10 + 10 for each player** | **share** | **25** | **29** | **33** | **35** | **38** |
| | do not | 31 | 44 | 56 | 67 | 78 |
| 18 + 2 for each player | share | 20 | 20 | 20 | 21 | 21 |
| | do not | 25 | 29 | 33 | 36 | 40 |

- A: In between, 15 + 5 for each player. The turns come out right halfway between the two.
- B: Everybody shares, 10 + 10 for each player.
- C: Nobody shares, 18 + 2 for each player.

**Answered** at 13:07 UTC: B. At 13:08 he added: *"The idea of the game is that players share tools, so counting without sharing serves little purpose."* The stand-ins that never share are gone since, and the measurements with them.

On a phone 360 wide a board for 2 is a little under two screens tall, and one for 6 about four.

---

## K. The details of the first game screens

[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) §2: a phase that builds screens opens with a details page. This is phase 3's. Andrei wrote "let's start" on 2026-12-26 at 13:43 UTC, and these were put to him at 13:46 with [Q43](#q43), each with a recommendation. "Recommended" marks what Claude would build if asked to choose; it is not a decision. Where AdventureGame's screens answer the same point, the recommendation is theirs, since GDD §11 names them as the starting point.

The detailed plan, [`plans/PHASE_3.md`](./plans/PHASE_3.md), is written to the recommendations and says what changes with another answer.

Andrei answered them all in one message, 2026-12-26 at 14:11 UTC, quoted here in full and cited below as "the answers of 14:11":

> 43 yes, 51 let's make a "start over" button that would let one redo the whole turn; otherwise actions are final. Don't reveal the new tool on the market until the next turn. 53 a, 56 I'd rather everything scroll, so the digging area is not reduced and escavators and the market are not crammed into very limited space
> the rest is fine as suggested

<a id="q51"></a>
### Q51. ~~Is a dig final the moment it is tapped?~~ **Changed 2026-12-27: a tap digs at once, with no Dig button (on 2026-12-26: a "Start over" button takes back the whole turn until it ends; otherwise actions are final, which stands)**

GDD §4. Nothing in the rules has a dig taken back, and nothing says whether a tap is a dig.

- A: It is final the moment a hex is tapped.
- B: A tap shows whose tool digs the hex and what it costs, a Dig button does it, and then it is final. Recommended: a hex is 45 by 39 on a phone, and a slip of the thumb would otherwise cost a tool's use for the turn.
- C: Digs can be taken back until the turn ends. A purchase could never be, because it shows the next market tool.

Under B, buying asks the same way: tap a market tool, then Buy. AdventureGame has no undo, and asks before a commit that looks like a slip (its Q190, Q318).

**Answered**, with something other than the three, in the answers of 14:11: *"let's make a "start over" button that would let one redo the whole turn; otherwise actions are final. Don't reveal the new tool on the market until the next turn."*

The second sentence is what makes the first possible: a purchase no longer shows what comes next, so taking it back gives nothing away. What follows, each marked `[INFERRED]` in the GDD for Andrei to strike:

- The spot of a tool just bought is empty until the turn ends (§6). So a turn has at most the five purchases that were on the market when it began. Before, a player could buy the tool that had just come in, and so on.
- A turn that collected the last nugget has ended the game (Q40), so it cannot be started over (§4).
- A tap on a hex still showed whose tool digs it and what that costs, with a Dig button, as recommended under B, since the answer did not say whether a tap should dig at once. Andrei struck this the next day:

**Changed 2026-12-27.** Andrei at 16:33 UTC, on trying the first game screens: *"This UI is clearly too much. The dig button is not needed if one can always restart their turn. The UI to djow costs is not necessary either: if we always outline hexrs one can dig, in two different colors, free and for one coin, that is enough"*. So a tap digs, and the note with the cost and the button is gone (§11.10). What the second half says is under [Q55](#q55). What follows, marked `[INFERRED]` in the GDD for Andrei to strike:

- A tap on a hex that cannot be dug does nothing.
- The Buy button is gone for the same reason: a tap on a market tool buys it. Only a full excavator still takes a second tap, on the tool that goes.

<a id="q52"></a>
### Q52. ~~What does the turn log say?~~ **Answered 2026-12-26: as recommended**

GDD §11.4 has a turn log that shows every turn; nothing says what an entry holds.

Recommended: it opens from a button and is closed to start with. Newest turn first. Each entry has every dig with whose tool and what was paid, every nugget, every purchase with the tool that came onto the market, a market tool that reached 0, and everyone's money after the turn, in the words of the written-out game Andrei read ([`golden/games/digdug-2-players.txt`](../golden/games/digdug-2-players.txt)) but without the hexes' places.

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11. Since a tool that comes in place of one bought is now shown as the turn ends (Q51), the log has it there and not beside the purchase.

<a id="q53"></a>
### Q53. ~~What are a seat's starting tools when the New game screen opens?~~ **Answered 2026-12-26: nothing is chosen, and Start waits**

GDD §3: each player chooses their two starting tools on the setup screen.

- A: Nothing is chosen, and Start waits until every seat has its two. Recommended: the tools are each player's first choice in the game.
- B: Each seat starts with tools for the two rocks there are most of at the top of that board, and can change them. Quicker to start, and it suggests the same two to everyone.

**Answered:** A ("53 a"), in the answers of 14:11.

<a id="q54"></a>
### Q54. ~~Does End turn ask first?~~ **Answered 2026-12-26: only when nothing was done**

GDD §7: a turn in which the player does nothing at all is a pass, and passes in a row end the game.

Recommended: only when nothing was done, since that is a pass. The question says so, and says when the pass would end the game. AdventureGame asks before an End turn that looks like a slip (its Q318).

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11.

<a id="q55"></a>
### Q55. ~~What does the board mark?~~ **Changed 2026-12-27: every hex that can be dug, always, in one colour if it is free and in another if it costs a coin; no row of costs (on 2026-12-26: as recommended)**

The plan's play screen has "the board with the exposed hexes marked" and, for a hex, whose tool clears it and what that costs.

Recommended: a row of the seven rocks says what a dig of each costs the player on turn right now: free with a tool of their own, 1 coin with someone else's, or not possible this turn. Empty hexes are dark, so the board itself shows what is exposed. Once a turn has a dig, the hexes it can go on to are outlined (the rule of one place, GDD §4). Tapping any hex says whose tool would dig it, or why it cannot be dug.

As first put to Andrei, every hex that can be dug now was outlined. Counting them in games between stand-ins showed that to be a quarter of the board on average at the start of a turn and up to half, so the recommendation was changed at 13:53, in the message itself, with a line saying what had changed.

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11.

**Changed 2026-12-27**, in the words quoted under [Q51](#q51): *"The UI to djow costs is not necessary either: if we always outline hexrs one can dig, in two different colors, free and for one coin, that is enough"*. So the row of the seven rocks is gone, and the outlines are there from the start of a turn. Empty hexes stay dark. The colours are not Andrei's: white for free and orange for a coin, marked `[INFERRED]` in GDD §11.10. They show on all seven rocks, and one is much lighter than the other for those who see few colours.

<a id="q56"></a>
### Q56. ~~How is the play screen laid out on a phone?~~ **Answered 2026-12-26: everything scrolls, and nothing stays in place**

Recommended: AdventureGame's layout on a phone (its Q58). Player cards with picture, name, coins and tools stand in one row that scrolls sideways and slides to the player on turn. The market and the buttons are a bar at the bottom. The board scrolls between them.

**Answered**, not as recommended, in the answers of 14:11: *"I'd rather everything scroll, so the digging area is not reduced and escavators and the market are not crammed into very limited space"*. So the players and the market stand above the board at their full size and scroll away with it. The buttons that end a turn or start it over are both above the board and below it.

<a id="q57"></a>
### Q57. ~~What happens between two players' turns on one device?~~ **Answered 2026-12-26: a notice, and no hand-over screen**

GDD §11.6: the device shows the controls to each participant in turn, with the current player's name and picture prominently displayed.

Recommended: no hand-over screen, since nothing is hidden from anyone (Q34). A notice names the next player. AdventureGame has none either.

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11.

<a id="q58"></a>
### Q58. ~~What does the end of the game show?~~ **Answered 2026-12-26: as recommended**

GDD §7; the plan's "the winner or the shared win, and everyone's money".

Recommended: a card with the winner or the shared win, why the game ended, everyone's money, and how many turns it took. The board and the turn log can still be read behind it.

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11.

<a id="q59"></a>
### Q59. ~~What is kept on one device, and where do the market's tools come from there?~~ **Answered 2026-12-26: one game for each browser, and a market drawn afresh for every game**

GDD §11.6: a game on one device is kept in that browser. GDD §11.4 says where the market's tools come from online, and nothing says it for one device.

Recommended: one game is kept for each browser, as AdventureGame keeps one (its Q56, 66), and New game asks before replacing it. The market's tools are drawn from a seed made afresh for every game, as that game's dice are on one device, so a board's seed fixes the board and not the market.

**Answered:** as recommended ("the rest is fine as suggested"), in the answers of 14:11.

<a id="q60"></a>
### Q60. ~~How wide is the wider board, and how deep?~~ **Answered 2026-12-28: 20 across, and half as deep as before**

GDD §2 and §9. Andrei, 2026-12-28 at 03:39 UTC, on playing it: *"this works. However it's clear now that 10 is not enough width.  It leaves players very little choice as to what nugget to go after.  we will need a wider board, which means we need scrolling and zooming of the board"*. So the 10 across of [Q13](#q13) is gone. He named no size.

How much choice there is was measured in 60 games between stand-ins at each size, at the start of every turn. "Near" is how many nuggets lie at most 3 digs from what is exposed. "Now" is how many of them the player could collect that same turn for less than a nugget pays, with the tools in everyone's excavators.

| | | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| 10 across, 30 to 70 deep, as it was | near | 3.9 | 4.1 | 4.3 | 4.3 | 4.7 |
| | now | 1.6 | 1.8 | 2.1 | 2.2 | 2.6 |
| | turns a game | 25 | 29 | 33 | 35 | 38 |
| A: 20 across, 15 to 35 deep | near | 5.9 | 6.4 | 7.0 | 7.3 | 7.5 |
| | now | 1.8 | 2.4 | 2.6 | 3.1 | 3.5 |
| | turns a game | 24 | 28 | 32 | 34 | 37 |
| B: 20 across, 30 to 70 deep | near | 7.2 | 7.8 | 8.2 | 8.6 | 8.9 |
| | now | 3.3 | 4.4 | 5.1 | 5.4 | 6.0 |
| | turns a game | 42 | 45 | 49 | 52 | 56 |
| C: 16 across, 19 to 44 deep | near | 5.2 | 5.7 | 6.1 | 6.4 | 6.6 |
| | now | 1.8 | 2.1 | 2.6 | 2.9 | 3.2 |
| | turns a game | 25 | 28 | 33 | 34 | 38 |

- A: 20 across and half as deep. Recommended: it keeps the 25 to 40 turns of [Q49](#q49).
- B: 20 across and as deep as before. The most choice, since players own more tools by the end of a longer game, and games half as long again or more.
- C: 16 across, 19 to 44 deep.

**Answered** at 08:53 UTC: A, picked from the three as "20 across, half as deep as now". The depth is 5 hexes and 5 more for each player, in place of the 10 and 10 of [Q50](#q50).

What else follows, marked `[INFERRED]` in the GDD for Andrei to strike:

- A cluster of rock typically stands in 3 to 5 columns, as it did. He asked for a quarter to half of the width ([Q15](#q15)) when that was 10, and later for no more than 11 hexes ([Q46](#q46)). On a board 20 across the two cannot both hold.
- How scrolling and zooming work (§11.10): one finger scrolls, two zoom, and a game opens with 10 hexes across the screen.

<a id="q61"></a>
### Q61. ~~Where does a player see the tools left for their turn?~~ **Changed 2026-12-29: right beside the board, everyone's tools and not only their own (on 2026-12-28: large, right beside the board, which stands)**

GDD §11.10. This came from Andrei and not from a question here, 2026-12-28 at 14:52 UTC, on playing it: *"one last change here. Ehen one plays their turn, they need to first of all see the remaining tools they can use. Can we put them closer to the board and more visible?"*. Until then they were only on the player's card, small, above the buttons and the market.

What follows, marked `[INFERRED]` in the GDD for Andrei to strike:

- The band has the player's own tools that are not used yet, and a used one leaves it. The other players' tools can be used too, for a coin each. They stayed on their cards only, which Andrei changed the next day, below.
- It is there twice, above the board and below it, as the buttons that end a turn are, so the next player sees their tools wherever the turn before was ended.
- It scrolls away with the rest, since everything does ([Q56](#q56)).
- To make room, the market moved up, and whose turn it is now shares a line with the buttons.

**Changed 2026-12-29.** Andrei at 02:13 UTC, on playing it: *"we need to see all tools close to the digging area, not only the current player's. After all they can use all of them, the difference is only price"*. So the band has everyone's tools that are left for the turn. What follows, marked `[INFERRED]` in the GDD for Andrei to strike:

- The player's own come first and stay large, with their names. The others' are under them, smaller and without names, since with 6 players there can be 25 of them. The line above them says what each costs.
- Their owners stand in turn order from the player on turn. A dig takes the first tool in that order that clears the rock (GDD §4), so the band also shows who would be paid.
- An owner whose tools are all used keeps their place, so the band is as tall at the end of a turn as at its start and the board does not move under the finger.
- The others' tools are grey while the player has too few coins to pay for one, as a market tool is.
- The cards at the top of the page still have everyone's tools as well, beside their money.

---

## L. Raised by playing it: the market

<a id="q62"></a>
### Q62. ~~How does the market change, so that players do not end up blocked?~~ **Answered 2026-12-29: it never has two tools for the same rock, to see how that feels**

GDD §6 and §9. Andrei, 2026-12-29 at 01:56 UTC, on his trial games: *"WE need to do something about the market though: the prices start too high, or drop too slowly, but in my trial games I would end up blocked with no way to dig farther, and no tools on the market that would help"*.

**What was measured.** Games between stand-ins ([`ARCHITECTURE.md`](./ARCHITECTURE.md#harness-stand-in-players)): 500 with 2 players, and 200 at each other number. A turn is "blocked" when it begins with no nugget in reach of any tool, in anyone's excavator or on the market, however many turns the digging takes. It does not count a player who finds the tool too dear.

| | 2 players | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Games with a blocked turn | 22% | 19% | 23% | 16% | 18% |
| Turns blocked | 3.6% | 3.5% | 4.4% | 1.9% | 3.1% |

With 2 players:

- It comes late: in half of those games the first blocked turn is turn 23 or later. On average 15% of the nuggets are left. It lasts 4 turns on average, and up to 28.
- It is about which tools there are. By then the players hold tools for 5 of the 7 rocks between them, and 92% of the market's tools are for rocks someone already holds. In 64% of blocked turns only one rock would open the way. The rocks that would are most often basalt and slate.
- The market draws every tool on its own, each rock equally likely ([Q39](#q39)), and may hold several for one rock ([Q11](#q11)). So its 5 tools are for 3.8 different rocks on average, and any one rock is missing from it nearly half of the time.
- Tools nobody needs are not bought, so each takes its spot until its price is 0. In 80 of 117 blocked stretches, the way opened because a stand-in bought a tool it had no use for and another took its place. 33 ended with everyone passing.

Prices do something else. A nugget pays 5 coins, so a tool at 6 or more costs more than the nugget it leads to, and a player who will not pay that passes though the tool is there. When the stand-ins pay 4 coins at most, 45% of games for 2 end by everyone passing, with 11 nuggets left on average, against 7% when they pay any price.

**What each change does,** with 2 players. "Careful" is with stand-ins that pay 4 coins at most for a tool.

| | Games with a blocked turn | Ended by everyone passing | The same, careful | Turns a game |
|---|---|---|---|---|
| As it is: from 10, 1 less each turn, 5 spots | 22% | 7% | 45% | 24.6 |
| Prices drop by 2 | 23% | 4% | 39% | 23.4 |
| 7 spots, drawn as now | 12% | 2% | 31% | 22.7 |
| **A: no two tools for the same rock on the market** | 3% | 0% | 16% | 24.0 |
| **B: prices start at 5** | 15% | 2% | 4% | 19.6 |
| **C: both A and B** | 2% | 0% | 0% | 18.4 |
| **D: 7 spots, always one for each rock** | 0% | 0% | 7% | 22.1 |
| A, and prices start at 8 | 2% | 0% | 9% | 22.5 |
| A, and prices start at 7 | 3% | 0% | 4% | 21.5 |

Turns a game with 3, 4, 5 and 6 players: 28.6, 31.7, 34.2 and 37.6 as it is; 27.4, 30.4, 33.6 and 36.5 with A; 21.5, 23.9, 25.5 and 27.4 with B; 20.5, 21.9, 23.7 and 25.6 with C; 25.2, 27.8, 30.1 and 32.6 with D. The aim is about 25 turns with 2 players, up to about 40 with 6 ([Q49](#q49)), so B and C would need a deeper board.

- A: The market never has two tools for the same rock. It takes the place of the market's half of [Q11](#q11). An excavator may still hold two alike.
- B: A tool's price starts at 5 and not at 10. It is replaced after 5 turns.
- C: Both.
- D: The market has 7 spots, one for each rock, and a tool that leaves is replaced by one for the same rock. Nothing about the market is random any more.

Recommended: A. It takes away nearly all blocked games and leaves prices and the length of games as they are, so prices can be judged on their own once it has been played.

**Answered** at 02:25 UTC: A, to try. *"with "no two alike on the market" the luck is already gone almost entirely since we have 5 out of 7 tools available. But let us try it and see how it feels"*. So it may change again once he has played it, and how much luck the market should have is part of that.

If it turns out to have too little luck, a smaller market with no two alike has more. Measured as above, 4 spots give 7% of games with a blocked turn and 25.0 turns a game, and 3 spots give 20% and 26.7. It is not proposed yet.

What follows from it:

- A tool that comes onto the market is drawn from the rocks that no tool staying there is for, each equally likely, which is how [Q39](#q39) is read now. It is marked `[INFERRED]` in the GDD for Andrei to strike.
- The rock of a tool that was just sold, or that just reached 0, may come back at once, as [Q24](#q24) has it.
- A game that was begun before the change, and is kept in a browser, goes on with the market it had.

---

## M. The details of the computer's screens

[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) §2: a phase that builds screens opens with a details page. This is phase 4's, put to Andrei on 2026-12-29 with the proposal for [Q33](#q33). GDD §11.7 already says most of what these screens show, in AdventureGame's words: Human and Computer on every seat, a thinking time from 1 to 60 seconds, a name and a picture chosen as a person's are, "<name> is thinking…" over a bar that fills, and the turn's buttons hidden. One thing it does not say.

<a id="q63"></a>
### Q63. ~~How fast does the computer's turn play out?~~ **Answered 2026-12-31: a step every half second, and the page does not scroll by itself**

GDD §11.7: "Its move then plays out as a person's does." A person's dig happens at the tap ([Q51](#q51)). A computer's whole turn is known the moment it stops thinking, and a turn can be ten steps.

- A: One step at a time, half a second apart: each purchase and each dig, with the same "+5" over a nugget as for a person, and then the end of the turn. The page does not scroll by itself to where the computer digs ([Q56](#q56): everything scrolls, and nothing moves under a finger). The turn log has every step, as for a person.
- B: All at once, the moment it stops thinking.
- C: As A, and the board scrolls to each dig.

Recommended: A.

**Answered:** A, as built on the preview site, in the words quoted under [Q33](#q33). It is in GDD §11.7, and the half second in §9.

---

## N. The details of setting up a game online

[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) §2: a phase that builds screens opens with a details page. This is phase 5's, put to Andrei on 2026-12-31. AdventureGame's page for the same screens had 29 points (its Q48, Q49 and Q51). Andrei's answers to them are already Digdug's, in GDD §11.1 to §11.3, and are not asked again. These three come from what Digdug has and that game did not: a game on one device that already works at the site's address, and starting tools chosen on the setup screen for the board in view ([Q35](#q35), [Q53](#q53)).

"Recommended" marks what Claude would build if asked to choose; it is not a decision. The detailed plan, [`plans/PHASE_5.md`](./plans/PHASE_5.md), is written to the recommendations and says what changes with another answer. Its §4 lists the points read as AdventureGame built them, which go into the GDD marked `[INFERRED]` for Andrei to strike.

<a id="q64"></a>
### Q64. What does the site's address open once accounts and the game list are merged?

GDD §11.3: the login page has "Play on one device", and the game list has New game. Today the address opens the game on one device at once. After phase 5 an online game can be set up and started, and it can be played only after phase 6.

- A: The login page, or the game list for someone logged in, as the finished site will. The game on one device is one tap further, behind "Play on one device". An online game can be set up and started on the live site, and says that playing it comes next.
- B: Nothing changes at the address until online games can be played. It keeps opening the game on one device, and the login page, the game list and the online setup are at `?page=online`, on the live site and on every preview. Phase 6 then makes them the front page.

Recommended: B. A first page that asks for a login to set up games nobody can play yet is a step back for the one thing that works today.

<a id="q65"></a>
### Q65. Someone was accepted and has not chosen their tools: what can the game master do?

GDD §11.2: the game can start only once every seat has its two tools ([Q53](#q53)), and anyone can leave before the start. Nothing lets the game master take a person out of a seat. So one person who is accepted and walks away stops the start for everyone.

- A: Start says who is still choosing, and the game master can take an accepted person out of their seat before the start. They are told, the seat is free again, and they may ask again.
- B: The game master can only wait, or cancel the game, which is what the GDD gives today.
- C: The game master may start anyway, and the computer chooses the tools of whoever has not, as it does for a computer's seat.

Recommended: A. During play the game master can already move a player on or resign them (GDD §11.5); this is the same before the start. C gives a person tools they did not choose.

<a id="q66"></a>
### Q66. The game master changes the board after people have chosen their tools: what happens to the tools?

GDD §3: tools are chosen "with the board in view" ([Q35](#q35)). The board changes with its seed, and also with the number of players, since the depth depends on it and the same seed then gives another board. On one device the tools stay chosen, and everyone there sees the change. Online the board is the game master's alone to change.

- A: Everyone's chosen tools are cleared, since they were chosen for another board. Everyone is told, and Start waits until they have chosen again.
- B: The tools stay chosen, as on one device. Everyone sees the board change and can change their tools until the start.

Recommended: A. Under B the game master could change the board and start before anyone has looked. The cost of A is that adding a seat late makes everyone choose again, so the screen says so before the number of players is changed.
