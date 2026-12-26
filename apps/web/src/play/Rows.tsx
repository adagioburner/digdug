import type { RockType } from '@digdug/config';
import type { Tool } from '@digdug/core';

import { Swatch } from '../board/Swatch.tsx';
import type { Offer, RockCost } from '../game/view.ts';
import { coins, costInShort } from '../game/words.ts';

interface RockRowProps {
  readonly costs: readonly RockCost[];
  readonly over: boolean;
  readonly chosen: RockType | null;
  readonly onChoose: (rock: RockType) => void;
}

/** What digging each rock costs the player on turn now (Q55). */
export function RockRow({ costs, over, chosen, onChoose }: RockRowProps) {
  return (
    <div className="rocks" role="group" aria-label="What digging each rock costs now">
      {costs.map((cost) => {
        const { rock, tool, refusal } = cost;
        const kind = tool === null || refusal !== null ? 'cannot' : tool.fee === 0 ? 'free' : 'paid';
        return (
          <button key={rock} type="button" className={kind} aria-pressed={rock === chosen} disabled={over} onClick={() => onChoose(rock)}>
            <Swatch cell={rock} />
            <span className="rock">{rock}</span>
            <span className="cost">{over ? '' : costInShort(cost)}</span>
          </button>
        );
      })}
    </div>
  );
}

interface MarketRowProps {
  readonly offers: readonly (Offer | null)[];
  readonly over: boolean;
  readonly chosen: number | null;
  readonly onChoose: (spot: number) => void;
}

/** The tools for sale (GDD §6). The spot of one bought this turn is empty until the next turn (Q51). */
export function MarketRow({ offers, over, chosen, onChoose }: MarketRowProps) {
  return (
    <div className="market" role="group" aria-label="The market">
      {offers.map((offer, spot) =>
        offer === null ? (
          <p key={spot} className="sold">
            bought
          </p>
        ) : (
          <button
            key={spot}
            type="button"
            className={offer.refusal === null ? undefined : 'cannot'}
            aria-pressed={spot === chosen}
            aria-label={`${offer.rock} tool, ${coins(offer.price)}`}
            disabled={over}
            onClick={() => onChoose(spot)}
          >
            <Swatch cell={offer.rock} />
            <span className="rock">{offer.rock}</span>
            <span className="price">{offer.price}</span>
          </button>
        ),
      )}
    </div>
  );
}

interface ToolsToGoProps {
  readonly tools: readonly Tool[];
  readonly chosen: number | null;
  readonly onChoose: (place: number) => void;
}

/** The player's own tools, one of which has to go before a full excavator takes another (GDD §6). */
export function ToolsToGo({ tools, chosen, onChoose }: ToolsToGoProps) {
  return (
    <div className="to-go" role="group" aria-label="The tool to get rid of">
      {tools.map(({ rock, used }, place) => (
        <button key={place} type="button" className="tool" aria-pressed={place === chosen} onClick={() => onChoose(place)}>
          <Swatch cell={rock} />
          <span>{used ? `${rock}, used` : rock}</span>
        </button>
      ))}
    </div>
  );
}
