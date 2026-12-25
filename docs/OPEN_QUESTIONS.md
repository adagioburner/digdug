# Open Questions

Every point [`GDD.md`](../GDD.md) leaves open, as a question to Andrei. Nothing here has been settled by picking something reasonable. The lettered options are there to make answering quick, and any other answer is fine.

When a question is answered, its heading is struck through and gains the answer and its date, Andrei's words are quoted under it, and the GDD changes to match. Numbers are never reused.

**Outstanding: all 19.** Q1 to Q12 decide how the game plays. Q13 to Q15 are needed before a full game can be tried out. Q16 to Q19 can wait.

---

## A. How the game plays

### Q1. How much can a player dig in one turn?

GDD §4. The rules say each tool can be used once during each player's turn, and give no other limit.

- A: As much as they like: each of their own tools once, plus each of everyone else's tools once if they pay.
- B: There is also a cap on digs per turn. What is it?

Also: if someone uses my tool on their turn, can I still use it on mine? The wording suggests yes.

### Q2. Which sides of the board are the surface?

GDD §4. This decides which hexes can be dug at the start.

- A: The top edge only.
- B: All four sides.

### Q3. Does an excavator have a place on the board?

GDD §3. The rules mention no movement.

- A: No. Any player can dig any exposed hex anywhere.
- B: Yes. It stands somewhere and has to move. How?

### Q4. Can players see the whole board from the start?

GDD §2.

- A: Yes, all rocks and all nuggets.
- B: Rocks yes, but nuggets are hidden until reached.
- C: Only the exposed hexes; the rest is hidden.

### Q5. Is the 1 coin paid per dig, or once per turn?

GDD §4.

- A: 1 coin for each dig with someone else's tool.
- B: 1 coin per excavator per turn, then any of its tools.

Also: can the owner refuse? The rules mention no permission.

### Q6. What happens to a nugget's hex once it is collected?

GDD §5.

- A: It becomes empty and exposes the hexes around it.
- B: It becomes empty, and any nugget touching it is collected too, and so on along a chain.
- C: Something else.

Also: does clearing one hex next to two nuggets collect both? The wording suggests yes.

### Q7. When do market prices drop?

GDD §6. "Each turn" can be read two ways. With 4 players, A makes prices fall four times as fast as B.

- A: After every player's turn.
- B: Once per round, when everyone has had a turn.

Also: at the start of the game, do all market tools cost 10, so that they fall together, or are the prices staggered?

### Q8. How many tools can a player buy in one turn, and can they use them at once?

GDD §6.

- A: Any number, usable the same turn.
- B: One per turn, usable the same turn.
- C: Usable only from the next turn. How many per turn?

### Q9. How do players choose their starting tool?

GDD §3.

- A: Free, any type, and two players may choose the same.
- B: Free, but each player must choose a different type. Who chooses first?

### Q10. What happens to a tool a player gets rid of?

GDD §6.

- A: It is gone, for nothing.
- B: The player gets some money back. How much?
- C: It goes to the market.

### Q11. Can there be two tools for the same rock?

GDD §3 and §6. "A different random tool" can mean different from the one just sold, or different from everything on the market.

- On one excavator, which would dig that rock twice a turn: yes or no?
- On the market at the same time: yes or no?

### Q12. What if nuggets are left but nobody digs?

GDD §7. The game ends only when all nuggets are out. That can fail in two ways: nobody has a tool for any exposed rock or a coin to buy or borrow one; or everybody prefers to wait, because digging that doesn't reach a nugget earns nothing and can open the way for the next player.

- A: The game ends when everyone passes in a row, and the most money wins.
- B: A player who can dig must dig.
- C: Something else.

Also: is passing a turn allowed?

---

## B. Numbers and the board

### Q13. What are the starting numbers?

GDD §1 and §9. These are only first values to try, and live in the config.

- Players in a game, fewest and most
- `board_width` and `board_height`
- `n_rock_types`
- `n_tools_max`
- `starting_money`
- `market_size`

### Q14. What happens on a tie, and do tools count at the end?

GDD §7. The goal mentions only money.

- A: Shared victory, and tools are worth nothing.
- B: A tie-break. Which?

### Q15. How is the board filled?

GDD §2.

- How many nuggets, or what share of the hexes?
- Can nuggets be anywhere, or only below some depth? May they touch each other?
- Is every rock type equally common?
- How big is a typical cluster of one rock: a few hexes, or large areas?

---

## C. Can wait

### Q16. Who plays, and how?

GDD §1. Andrei has said "online multiplayer" (project chat, 2026-12-25).

- Computer players: yes or no?
- Several people on one device: yes or no?
- Is there a time limit on a turn, or can a game run over days?
- Who goes first?

### Q17. Which way do the hexes point?

GDD §2. With points up, rows are straight and columns zigzag. With flat sides up, columns are straight and rows zigzag, so the top edge is uneven.

- A: Points up.
- B: Flat sides up.

### Q18. Is Digdug the game's name, or a working title?

GDD §1. Dig Dug is also the name of a well-known Namco arcade game.

### Q19. Are the possible additional rules in the first version?

GDD §8. Excavators of different size, and lava hexes.

- A: Leave both out until the basic game works.
- B: Include one or both. Prices, sizes and how lava refills would then need rules.
