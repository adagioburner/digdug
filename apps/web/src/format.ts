import { isNotDecided } from '@digdug/config';

/** A value of the config, in words: what the code holds, not the GDD's wording. */
export function inWords(value: unknown): string {
  if (isNotDecided(value)) {
    return `not decided yet (${value.question})`;
  }
  if (Array.isArray(value)) return value.map(inWords).join(', ');
  if (typeof value === 'object' && value !== null) {
    const { min, max, ...rest } = value as Record<string, unknown>;
    const range = min === undefined || max === undefined ? [] : [`${inWords(min)} to ${inWords(max)}`];
    const others = Object.entries(rest).map(([key, item]) =>
      // A number for each number of players, such as the board's depth.
      /^\d+$/.test(key) ? `${inWords(item)} for ${key}` : `${key.replaceAll('_', ' ')} ${inWords(item)}`,
    );
    return [...range, ...others].join(', ');
  }
  return String(value);
}
