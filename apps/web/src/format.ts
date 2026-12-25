import { isNotDecided } from '@digdug/config';

/** A value of the config, in words: what the code holds, not the GDD's wording. */
export function inWords(value: unknown): string {
  if (isNotDecided(value)) {
    const candidate = value.first_to_try === undefined ? '' : `, ${value.first_to_try} to try first`;
    return `not decided yet (${value.question})${candidate}`;
  }
  if (Array.isArray(value)) return value.map(inWords).join(', ');
  if (typeof value === 'object' && value !== null) {
    const { min, max, ...rest } = value as Record<string, unknown>;
    const range = min === undefined || max === undefined ? [] : [`${inWords(min)} to ${inWords(max)}`];
    const others = Object.entries(rest).map(([key, item]) => `${key.replaceAll('_', ' ')} ${inWords(item)}`);
    return [...range, ...others].join(', ');
  }
  return String(value);
}
