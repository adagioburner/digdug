import { ROCK_TYPES, type RockType } from '@digdug/config';

import { Excavator, nameOfPicture, type PictureId, PICTURES } from '../art/excavators.tsx';
import { Swatch } from '../board/Swatch.tsx';
import type { SeatView } from './view.ts';

/** The seven rocks, any of which a tool may be for (Q9). The page behind still scrolls, so the board stays in view. */
export function ToolChooser({ chosen, onChoose }: { readonly chosen: RockType | null; readonly onChoose: (rock: RockType) => void }) {
  return (
    <div className="rocks-to-choose">
      {ROCK_TYPES.map((rock) => (
        <button key={rock} type="button" className="tool" aria-pressed={rock === chosen} onClick={() => onChoose(rock)}>
          <Swatch cell={rock} />
          <span>{rock}</span>
        </button>
      ))}
    </div>
  );
}

interface PictureChooserProps {
  readonly seat: SeatView;
  readonly onChoose: (picture: PictureId) => void;
}

/** Every excavator there is. One that another seat holds cannot be taken (Q30). */
export function PictureChooser({ seat, onChoose }: PictureChooserProps) {
  return (
    <div className="pictures-to-choose">
      {PICTURES.map((picture) => {
        const holder = seat.taken.get(picture);
        return (
          <button
            key={picture}
            type="button"
            className="picture"
            disabled={holder !== undefined}
            aria-pressed={picture === seat.picture}
            aria-label={holder === undefined ? nameOfPicture(picture) : `${nameOfPicture(picture)}, taken by ${holder}`}
            onClick={() => onChoose(picture)}
          >
            <Excavator picture={picture} width={60} />
          </button>
        );
      })}
    </div>
  );
}
