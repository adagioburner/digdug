import { DEFAULT_CONFIG } from '@digdug/config';

import { listed } from '../game/words.ts';
import { Build } from '../pages/Numbers.tsx';
import { BOARD_PAGE } from '../pages/settings.ts';
import {
  limitsOf,
  type LocalSeat,
  type LocalSetup,
  localView,
  nameInSetup,
  stillChoosing,
  withComputer,
  withCount,
  withName,
  withoutThinkingTime,
  withPicture,
  withThinking,
  withTool,
} from './local.ts';
import { PlayOnline } from './PlayOnline.tsx';
import { SetupScreen, StartBar } from './SetupScreen.tsx';
import type { SetupChanges } from './view.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const { players, thinking_seconds: thinking } = LIMITS;

interface Props {
  readonly setup: LocalSetup;
  readonly onChange: (setup: LocalSetup) => void;
  readonly onStart: () => void;
  /** For someone who is logged in: "Play online", and the way back to the games. Without it neither is there. */
  readonly online?: { readonly onTurnOn: () => void; readonly busy: boolean; readonly problem: string | null; readonly onGames: () => void } | undefined;
}

/** New game on this device. */
export function DeviceSetup({ setup, onChange, onStart, online }: Props) {
  const changes: SetupChanges = {
    count: (count) => onChange(withCount(setup, count, LIMITS)),
    shuffle: (shuffleSeats) => onChange({ ...setup, shuffleSeats }),
    seed: (seed) => onChange({ ...setup, seed }),
    control: (id, computer) => onChange(withComputer(setup, Number(id), computer)),
    name: (id, name) => onChange(withName(setup, Number(id), name)),
    picture: (id, picture) => onChange(withPicture(setup, Number(id), picture)),
    tool: (id, place, rock) => onChange(withTool(setup, Number(id), place, rock)),
    thinking: (id, seconds) => onChange(withThinking(setup, Number(id), seconds)),
    // Nobody is taken out of a game on one device: the number of players is changed.
    remove: () => {},
  };
  const names = (seats: readonly LocalSeat[]): string => listed(seats.map(({ id }) => nameInSetup(setup, id)));
  const choosing = names(stillChoosing(setup));
  const timeless = names(withoutThinkingTime(setup, LIMITS));
  const waits = [
    ...(choosing ? [`Still to choose tools: ${choosing}.`] : []),
    ...(timeless ? [`Thinking time from ${thinking.min} to ${thinking.max} seconds: ${timeless}.`] : []),
  ];

  return (
    <SetupScreen
      view={localView(setup, LIMITS)}
      changes={changes}
      settleMs={null}
      header={
        <header>
          <h1>Dig It Up</h1>
          <p>
            {players.min} to {players.max} players on one device, people or computers.
          </p>
        </header>
      }
      above={
        online && (
          <>
            <button type="button" onClick={online.onGames}>
              Your games
            </button>
            <PlayOnline on={false} disabled={online.busy} onSwitch={online.onTurnOn} />
            {online.problem !== null && (
              <p className="problem" role="alert">
                {online.problem}
              </p>
            )}
          </>
        )
      }
      footer={
        <footer>
          <p>
            <a href={`?page=${BOARD_PAGE}`}>The board page</a>, with every number of the game.
          </p>
          <p>
            <Build />
          </p>
        </footer>
      }
      bar={<StartBar words={waits.join(' ') || 'Everyone is ready.'} button={{ words: 'Start', onTap: onStart, disabled: waits.length > 0 }} />}
    />
  );
}
