import { useSyncExternalStore } from 'react';

import type { GameView, PlaySource } from './source.ts';

/** The game a source has, kept up as it is played. */
export function useGame({ subscribe, view }: PlaySource): GameView {
  return useSyncExternalStore(subscribe, view, view);
}
