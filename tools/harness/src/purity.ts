/**
 * Finds the clock and the system's random numbers in a source file. A board or
 * a game has to come out the same from the same seed, so `packages/` may use
 * neither: time and randomness are passed in.
 */

export interface ForbiddenUse {
  /** Counted from 1. */
  readonly line: number;
  readonly name: string;
}

const FORBIDDEN: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  // `Math` is fine for anything but `random`; used in any way that hides which
  // member is meant (`Math['random']`, `const { random } = Math`), it is not.
  { name: 'Math.random', pattern: /(?<![.\w$])Math\b(?!\s*\.\s*(?!random\b)\w)/g },
  ...['Date', 'performance', 'crypto', 'setTimeout', 'setInterval', 'globalThis'].map((name) => ({
    name,
    pattern: new RegExp(`(?<![.\\w$])${name}\\b`, 'g'),
  })),
];

/** Every forbidden use in the code itself, comments and quoted text aside. */
export function findClockAndRandomUses(source: string): ForbiddenUse[] {
  const code = blankCommentsAndText(source);
  return FORBIDDEN.flatMap(({ name, pattern }) =>
    [...code.matchAll(pattern)].map((match) => ({ line: code.slice(0, match.index).split('\n').length, name })),
  ).sort((a, b) => a.line - b.line);
}

/**
 * The source with comments and quoted text turned to spaces, line for line.
 * What stands inside `${}` in a template is code, and stays.
 */
function blankCommentsAndText(source: string): string {
  let out = '';
  let at = 0;
  const keep = (): void => {
    out += source[at++] ?? '';
  };
  const blank = (count = 1): void => {
    for (const char of source.slice(at, at + count)) out += char === '\n' ? '\n' : ' ';
    at += count;
  };

  /** Code up to the end of the file, or to the `}` that closes a `${`. */
  const code = (insideTemplate: boolean): void => {
    let depth = 0;
    while (at < source.length) {
      const char = source[at] ?? '';
      if (source.startsWith('//', at)) {
        while (at < source.length && source[at] !== '\n') blank();
      } else if (source.startsWith('/*', at)) {
        const end = source.indexOf('*/', at + 2);
        blank((end === -1 ? source.length : end + 2) - at);
      } else if (char === "'" || char === '"') {
        blank();
        // Quoted text ends with its line at the latest, so a stray quote (in a
        // regular expression, say) can hide no more than the rest of one line.
        while (at < source.length && source[at] !== char && source[at] !== '\n') blank(source[at] === '\\' ? 2 : 1);
        if (source[at] === char) blank();
      } else if (char === '`') {
        template();
      } else if (insideTemplate && char === '}' && depth === 0) {
        return;
      } else {
        if (char === '{') depth++;
        if (char === '}') depth--;
        keep();
      }
    }
  };

  const template = (): void => {
    blank();
    while (at < source.length && source[at] !== '`') {
      if (source.startsWith('${', at)) {
        blank(2);
        code(true);
        blank();
      } else {
        blank(source[at] === '\\' ? 2 : 1);
      }
    }
    blank();
  };

  code(false);
  return out;
}
