import { DurableObject } from 'cloudflare:workers';

import type { Env } from './env.ts';

/** One game. */
export class GameRoom extends DurableObject<Env> {}
