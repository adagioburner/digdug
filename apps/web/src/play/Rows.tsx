import type { Tool } from '@digdug/core';

import { Swatch } from '../board/Swatch.tsx';
import type { Offer } from '../game/view.ts';
import { coins } from '../game/words.ts';

interface MarketRowProps {
  readonly offers: readonly (Offer | null)[];
  /** The spot tapped, while a tool has to go before it is bought. */
  readonly chosen: number | null;
  /** Null while nobody at this page is on turn: then the market is only looked at. */
  readonly onTap: ((offer: Offer) => void) | null;
}

/** The tools for sale (GDD §6). The spot of one bought this turn is empty until the next turn (Q51). */
export function MarketRow({ offers, chosen, onTap }: MarketRowProps) {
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
            aria-pressed={spot === chosen}
            aria-label={`${offer.rock} tool, ${coins(offer.price)}`}
            className={offer.purchases.length === 0 ? 'cannot-buy' : undefined}
            disabled={onTap === null || offer.purchases.length === 0}
            onClick={() => onTap?.(offer)}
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
  readonly onChoose: (place: number) => void;
}

/** The player's own tools, one of which has to go before a full excavator takes another (GDD §6). */
export function ToolsToGo({ tools, onChoose }: ToolsToGoProps) {
  return (
    <>
      <p className="note">Your excavator is full. Which tool goes?</p>
      <div className="to-go" role="group" aria-label="The tool to get rid of">
        {tools.map(({ rock, used }, place) => (
          <button key={place} type="button" className="tool" onClick={() => onChoose(place)}>
            <Swatch cell={rock} />
            <span>{used ? `${rock}, used` : rock}</span>
          </button>
        ))}
      </div>
    </>
  );
}
