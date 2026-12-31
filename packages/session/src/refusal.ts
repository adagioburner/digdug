import type { RefusalCode } from '@digdug/protocol';

/** Something a person asked for that is not done, with a sentence that tells them why. */
export class Refusal extends Error {
  override readonly name = 'Refusal';
  readonly code: RefusalCode;

  constructor(code: RefusalCode, message: string) {
    super(message);
    this.code = code;
  }
}
