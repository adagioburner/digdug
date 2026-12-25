/**
 * A number the GDD has not decided yet, held as plain data so that the config
 * can still be copied, compared and sent. `question` is where the number is
 * being asked for in docs/OPEN_QUESTIONS.md.
 */
export interface NotDecided {
  readonly not_decided: true;
  readonly question: string;
  /** A value Andrei has named to try first. Trying it does not decide it. */
  readonly first_to_try?: number;
}

/** A value of the config: decided, or waiting for its question's answer. */
export type Setting<T> = T | NotDecided;

export function isNotDecided(value: unknown): value is NotDecided {
  return typeof value === 'object' && value !== null && (value as Partial<NotDecided>).not_decided === true;
}

/** Thrown when code asks for a number nobody has decided. */
export class NotDecidedError extends Error {
  readonly parameter: string;
  readonly question: string;

  constructor(parameter: string, { question, first_to_try }: NotDecided) {
    const candidate = first_to_try === undefined ? '' : ` The value to try first is ${first_to_try}.`;
    super(`${parameter} has no value yet: it waits for ${question} in docs/OPEN_QUESTIONS.md.${candidate}`);
    this.name = 'NotDecidedError';
    this.parameter = parameter;
    this.question = question;
  }
}

/**
 * The value of `part[key]`. A number that is not decided has no default: this
 * throws and names its question. To try a candidate, pass a copy with that row
 * replaced (`withGameValues`).
 */
export function read<Part extends object, Key extends keyof Part & string>(
  part: Part,
  key: Key,
): Exclude<Part[Key], NotDecided> {
  const value = part[key];
  if (isNotDecided(value)) throw new NotDecidedError(key, value);
  return value as Exclude<Part[Key], NotDecided>;
}
