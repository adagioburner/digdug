/**
 * Every tagged statement of GDD §3 to §7 word for word, in its order, each
 * under a short name. The tests of the rules (packages/core/src/rules.*.test.ts)
 * are grouped by these names. A test in tools/harness reads GDD.md and fails
 * when the two differ, or when a statement has no test: a rule then cannot
 * change in the GDD without its tests being looked at in the same pull request.
 */
export const GDD_RULES = {
  // GDD §3. Excavators and Tools
  excavatorOfTools:
    '[SOURCE ¶2] Each player owns an excavator with several tools, up to `n_tools_max`, that can be used to dig.',
  toolClearsOneRock:
    '[SOURCE ¶2] Each tool can clear only one type of rock.',
  startOfPlay:
    '[SOURCE ¶4] Players start with an excavator and tools of their choice, plus `starting_money`.',
  startingToolNumbers:
    '[SOURCE chat, 2026-12-26, Q13] A player starts with 2 tools, and `n_tools_max` is 5: "let\'s update the initial number of tools to 2, and the maximum to 5. Otherwise players will find themselves too often without good moves". The 2 replaces the "one tool" of ¶4, and the 5 replaces the 3 Andrei gave the day before (Q13).',
  startingToolFreeAndAny:
    '[SOURCE chat, 2026-12-25, Q9] A starting tool is free and of any type, and two players may choose the same.',
  startingToolsOnSetupScreen:
    '[SOURCE chat, 2026-12-25, Q35] Each player chooses their starting tools on the setup screen, with the board in view. They may change them until the game starts, and everyone sees the choices.',
  bothStartingTools:
    "[INFERRED ¶4, Q9, Q35] ¶4, Q9 and Q35 were said when a player started with one tool. They are read as holding for each of the two: both are of the player's choice, free and of any type, and both are chosen on the setup screen.",
  twoStartingToolsAlike:
    "[INFERRED Q9, Q11] A player's two starting tools may be for the same rock: each is of any type (Q9), and an excavator may hold two tools for the same rock (Q11).",
  excavatorHasNoPlace:
    '[SOURCE chat, 2026-12-25, Q3] An excavator has no place on the board. Any player can dig any exposed hex anywhere.',
  twoToolsAlike:
    '[SOURCE chat, 2026-12-25, Q11] An excavator may hold two tools for the same rock.',

  // GDD §4. Digging
  diggingClearsAHex:
    '[SOURCE ¶2] Digging means clearing a hex.',
  onlyExposedHexes:
    '[SOURCE ¶2] You can only clear "exposed hexes" that are reachable from the surface. Clearing hexes exposes new ones.',
  surfaceIsTheTop:
    '[SOURCE chat, 2026-12-25, Q2] The surface is the top edge of the board only.',
  whatIsExposed:
    '[INFERRED ¶2, Q2, Q17] A hex is exposed when it holds rock and is the top hex of its column or touches an empty hex. Every empty hex was exposed itself, or held a nugget beside one that was, so touching one is being reachable from the surface.',
  onePlaceATurn:
    '[SOURCE chat, 2026-12-25] On one turn a player can dig in only one place: "cleared hexes should form a connected set (including those where nuggets were)".',
  onePlaceDigByDig:
    '[INFERRED chat, 2026-12-25] This holds from dig to dig: after the first dig of a turn, each one must touch a hex emptied earlier in the same turn, by digging or by collecting a nugget. Hexes emptied on earlier turns do not count. No set that could be dug is lost this way, only some orders of digging it.',
  toolOnceATurn:
    "[SOURCE ¶2] One tool can be used only once during each player's turn.",
  noOtherLimit:
    "[SOURCE chat, 2026-12-25, Q1] That is the only limit. In one turn a player can use each of their own tools once, plus each of everyone else's tools once if they pay.",
  ownerCanStillUseIt:
    "[SOURCE chat, 2026-12-25, Q20] A tool someone else used on their turn can still be used by its owner on the owner's own turn.",
  payTheOwner:
    "[SOURCE ¶2] Players can use their own excavators as well as others'. When you use someone else's excavator, you pay that person 1 coin.",
  feeForEachDig:
    "[SOURCE chat, 2026-12-25, Q5] The coin is paid for each dig with someone else's tool.",
  feeWhenUsed:
    "[INFERRED ¶2] It is paid when the tool is used, before any nugget that the dig collects. A player with no coins cannot use someone else's tool.",
  ownerCannotRefuse:
    '[SOURCE chat, 2026-12-25, Q21] The owner cannot refuse.',
  toolIsPicked:
    `[SOURCE chat, 2026-12-26] A player does not choose the tool for a dig: "we don't need to give them a choice as to what tool to use. They use theirs if it's available, and the next available player's otherwise".`,
  whoseToolIsNext:
    `[INFERRED chat, 2026-12-26] A tool is available when it clears the hex's rock and has not been used this turn. The next available player is the first one with such a tool, going round in turn order from the player whose turn it is. So a player cannot choose whom they pay.`,
  startOver:
    `[SOURCE chat, 2026-12-26, Q51] Until their turn ends, a player can start it over: "let's make a 'start over' button that would let one redo the whole turn; otherwise actions are final".`,
  startOverUndoesAll:
    '[INFERRED Q40, Q51] Everything the player did in the turn is undone, and the game is as it was when the turn began. A dig that collects the last nugget ends the game, and the turn with it, so that turn cannot be started over.',

  // GDD §5. Gold Nuggets
  collectBesideAClearedHex:
    '[SOURCE ¶3] When you reach a gold nugget, that is, clear a hex next to it, you collect it and receive coins.',
  nuggetReward:
    '[SOURCE chat, 2026-12-25, Q15] The payout for each nugget is 5 coins. This replaces the 10 of ¶3: "let us change the payout for each one to 5".',
  noToolDigsANugget:
    '[INFERRED ¶1, ¶3] No tool digs a nugget: a nugget is not rock, and it is collected by clearing a hex next to it.',
  chainOfNuggets:
    '[SOURCE chat, 2026-12-25, Q6] A collected nugget\'s hex becomes empty, and any nugget touching it is collected too, and so on along a chain. Andrei is "not sure if we will allow this situation": settled since: nuggets are kept apart (§2, Q27), so on the boards as they are made it does not come up.',
  twoNuggetsAtOnce:
    '[SOURCE chat, 2026-12-25, Q22] Clearing one hex next to two nuggets collects both. [INFERRED Q27] With nuggets kept apart this does not come up either.',

  // GDD §6. The Market
  marketSize:
    '[SOURCE ¶5] There are always `market_size` tools available to purchase. [INFERRED Q51] The spots of tools bought in the turn being played are the exception: they are empty until it ends.',
  priceStartsAndDrops:
    "[SOURCE ¶5] A tool's price starts at 10 coins and drops by 1 each turn.",
  replacedAtZero:
    '[SOURCE ¶5] When the price reaches 0, the tool is substituted for another, chosen randomly.',
  neverSoldAtZero:
    '[INFERRED ¶5] A tool is therefore never sold at 0; the lowest price anyone pays is 1.',
  purchase:
    '[SOURCE ¶5] A player can purchase a tool on their turn for its current price. Its spot on the market is then substituted for a different random tool at 10.',
  newcomerShownNextTurn:
    `[SOURCE chat, 2026-12-26, Q51] The tool that takes the place of one just bought is not shown until the next turn: "Don't reveal the new tool on the market until the next turn".`,
  emptyUntilThen:
    '[INFERRED Q51] Until then its spot is empty, and nothing can be bought from it. So no more than the `market_size` tools on the market when a turn begins can be bought in it.',
  purchaseNeedsTheCoins:
    '[INFERRED ¶5] A player with fewer coins than the price cannot buy the tool.',
  fullExcavator:
    "[SOURCE ¶5] If a player's excavator has reached its maximum size, they need to first get rid of one tool to install a new one.",
  toolGoesOnlyThen:
    '[INFERRED ¶5] That is the only time a tool is got rid of. The player chooses which.',
  pricesDropAfterEveryTurn:
    "[SOURCE chat, 2026-12-25, Q7] Prices drop after every player's turn.",
  pricesDropAfterAPass:
    '[INFERRED Q7, Q37] That includes a turn that was a pass.',
  anyNumberUsableAtOnce:
    '[SOURCE chat, 2026-12-25, Q8] A player may buy any number of tools in a turn, and can use them the same turn. Andrei: "we may introduce a cap later, but I think having excavators of limited capacity will be enough"; no cap is decided.',
  anyOrder:
    '[INFERRED Q8] A player may dig and buy in any order within a turn.',
  replacedToolUsableAgain:
    '[INFERRED ¶2, Q8] A tool bought in place of one already used that turn is a new tool, and can be used that turn too. So a full excavator does not stop a player from buying and using several tools in one turn.',
  discardIsForNothing:
    '[SOURCE chat, 2026-12-25, Q10] A tool a player gets rid of is gone, for nothing.',
  marketNeverHasTwoAlike:
    '[SOURCE chat, 2026-12-29, Q62] The market never has two tools for the same rock at the same time. Andrei took it to try: "let us try it and see how it feels". This replaces his "yes" for the market in Q11, of 2026-12-25.',
  allStartAtTen:
    '[SOURCE chat, 2026-12-25, Q23] All market tools start the game at 10.',
  replacementMayBeTheSame:
    "[SOURCE chat, 2026-12-25, Q24] A sold tool's replacement may be for the same rock as the one just sold.",
  newcomerKeepsItsPrice:
    '[SOURCE chat, 2026-12-25, Q38] A tool that comes onto the market during a turn, in place of one just bought, does not drop in price at the end of that turn: the next player sees it at 10.',
  everyRockEquallyLikely:
    '[SOURCE chat, 2026-12-25, Q39] Market tools are drawn with each of the seven rocks equally likely, the first five and every replacement. Andrei: "for now, yes". [INFERRED Q39, Q62] Each is drawn from the rocks that no other tool on the market is for, and each of those is equally likely.',

  // GDD §7. End of the Game
  endOnTheLastNugget:
    '[SOURCE ¶6] The game ends when all gold nuggets have been dug out, and the player with the most money wins.',
  collectedIsDugOut:
    '[INFERRED ¶3, ¶6] A nugget counts as dug out when it is collected.',
  endsAtOnce:
    '[SOURCE chat, 2026-12-25, Q40] The game ends at once when the last nugget is collected, in the middle of that player\'s turn: "there\'s no point continuing".',
  endWhenEveryonePasses:
    '[SOURCE chat, 2026-12-25, Q12] The game also ends when every player passes in a row, and the most money wins. Andrei expects this to be rare: "hopefully one can always dig out a nugget by using everyone\'s tools, especially in the endgame when tools are plenty, and still turn a profit."',
  countOfPasses:
    '[INFERRED Q12] That is as many passes one after another as there are players. The game ends at the last of them, and no price drops after it.',
  mayPass:
    '[INFERRED Q12] A player may pass their turn.',
  whatAPassIs:
    '[SOURCE chat, 2026-12-25, Q37] A pass is a turn in which the player does nothing at all. [INFERRED Q37] A turn with a purchase and no dig is therefore not a pass.',
  tieIsShared:
    '[SOURCE chat, 2026-12-25, Q14] A tie is a shared victory.',
  toolsCountForNothing:
    '[SOURCE chat, 2026-12-25, Q25] Tools count for nothing at the end of the game.',
} as const;

export type RuleName = keyof typeof GDD_RULES;
