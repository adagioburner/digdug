import { DurableObject } from 'cloudflare:workers';

import type { Env } from './env.ts';

/** The one object for the whole site: the accounts and the game list. */
export class Lobby extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS health (id INTEGER PRIMARY KEY, checks INTEGER NOT NULL)');
  }

  /** Writes to the object's storage and reads it back: how often this was asked. */
  health(): number {
    const { sql } = this.ctx.storage;
    sql.exec('INSERT INTO health (id, checks) VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET checks = checks + 1');
    return Number(sql.exec('SELECT checks FROM health').one()['checks']);
  }
}
