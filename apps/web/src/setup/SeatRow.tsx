import { DEFAULT_CONFIG, type RockType } from '@digdug/config';

import { Excavator, nameOfPicture } from '../art/excavators.tsx';
import { Swatch } from '../board/Swatch.tsx';
import { Choice } from '../Choice.tsx';
import { limitsOf, secondsIn } from './local.ts';
import { TextBox } from './TextBox.tsx';
import type { SeatView, SetupChanges } from './view.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const THINKING = LIMITS.thinking_seconds;
const { name_max_characters } = DEFAULT_CONFIG.engineering.game_page;
export const PLACES = ['first', 'second', 'third', 'fourth', 'fifth'];

/** What is being chosen in the bar at the bottom: a seat's picture, or one of its tools. */
export type Choosing = { readonly id: string; readonly what: 'picture' } | { readonly id: string; readonly what: 'tool'; readonly place: number };

interface Props {
  readonly seat: SeatView;
  readonly choosing: Choosing | null;
  readonly settleMs: number | null;
  readonly changes: Pick<SetupChanges, 'control' | 'name' | 'thinking' | 'remove'>;
  readonly onChoose: (choosing: Choosing) => void;
}

/**
 * One seat: who plays it, its picture and its name, and then a person's starting
 * tools, for everyone to see (Q35), or how long a computer thinks (GDD §11.7).
 * What this page may not change of it is there to look at.
 */
export function SeatRow({ seat, choosing, settleMs, changes, onChoose }: Props) {
  const { id, called, holder, may } = seat;
  return (
    <>
      {may.control && (
        <Choice
          legend={`${called} is played by a`}
          offered={['person', 'computer']}
          words={['Human', 'Computer']}
          chosen={holder === 'computer' ? 'computer' : 'person'}
          onChoose={(player) => changes.control(id, player === 'computer')}
        />
      )}
      {seat.tag !== null && <p className="tag">{seat.tag}</p>}
      <Picture seat={seat} chosen={choosing?.what === 'picture'} onTap={() => onChoose({ id, what: 'picture' })} />
      {may.person ? (
        <TextBox
          aria-label={`Name of ${called}`}
          placeholder={called}
          value={seat.typed}
          maxLength={name_max_characters}
          onText={(name) => changes.name(id, name)}
          settleMs={settleMs}
          autoComplete="off"
          spellCheck={false}
        />
      ) : (
        <span className="name">{called}</span>
      )}
      {seat.tools.map((rock, place) =>
        may.tools ? (
          <button
            key={place}
            type="button"
            className="tool"
            aria-label={toolInWords(seat, rock, place)}
            aria-pressed={choosing?.what === 'tool' && choosing.place === place}
            onClick={() => onChoose({ id, what: 'tool', place })}
          >
            <ToolFace rock={rock} />
          </button>
        ) : (
          <span key={place} className="tool" role="img" aria-label={toolInWords(seat, rock, place)}>
            <ToolFace rock={rock} />
          </span>
        ),
      )}
      {may.thinking && (
        <div className="computer">
          <label>
            Thinking time
            <TextBox
              type="number"
              inputMode="numeric"
              min={THINKING.min}
              max={THINKING.max}
              value={seat.thinking}
              aria-label={`Thinking time of ${called}, in seconds`}
              aria-invalid={false}
              isWrong={(typed) => secondsIn(typed, LIMITS) === null}
              onText={(seconds) => changes.thinking(id, seconds)}
              settleMs={settleMs}
            />
            seconds
          </label>
          <span className="note">
            {THINKING.min} to {THINKING.max}
          </span>
          <p className="note">Chooses its own tools when the game starts.</p>
        </div>
      )}
      {may.remove && (
        <button type="button" className="remove" onClick={() => changes.remove(id)}>
          Take {called} out of the game
        </button>
      )}
    </>
  );
}

function Picture({ seat: { called, picture, may }, chosen, onTap }: { readonly seat: SeatView; readonly chosen: boolean; readonly onTap: () => void }) {
  if (picture === null) return <span className="picture nobody" />;
  if (!may.person) {
    return (
      <span className="picture">
        <Excavator picture={picture} width={44} />
      </span>
    );
  }
  return (
    <button type="button" className="picture" aria-label={`${called}: ${nameOfPicture(picture)}. Change it.`} aria-pressed={chosen} onClick={onTap}>
      <Excavator picture={picture} width={44} />
    </button>
  );
}

function toolInWords({ called }: SeatView, rock: RockType | null, place: number): string {
  return `${called}’s ${PLACES[place]} tool: ${rock ?? 'not chosen'}`;
}

function ToolFace({ rock }: { readonly rock: RockType | null }) {
  return (
    <>
      {rock === null ? <span className="no-tool">?</span> : <Swatch cell={rock} />}
      <span>{rock ?? 'tool'}</span>
    </>
  );
}
