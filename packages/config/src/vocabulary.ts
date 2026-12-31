/**
 * The seven rock types, from the top of the board down (GDD §2, Q26, Q29).
 * Sand, clay, granite and basalt are Andrei's; ice he put in place of
 * sandstone; limestone and slate were chosen by Claude at his request and are
 * his to change.
 */
export const ROCK_TYPES = ['sand', 'clay', 'ice', 'limestone', 'slate', 'granite', 'basalt'] as const;

export type RockType = (typeof ROCK_TYPES)[number];

/**
 * Which columns sit half a hex lower, counting the leftmost column as the
 * first (Q41): `'even'` is its option A, the first column a high one, and
 * `'odd'` its option B, the first column a low one.
 */
export const LOWER_COLUMNS = ['even', 'odd'] as const;

export type LowerColumns = (typeof LOWER_COLUMNS)[number];

/** The excavator pictures a player chooses from, by their colours (Q30, Q43). The pages draw them. */
export const PICTURES = ['orange', 'blue', 'green', 'yellow', 'red', 'sky', 'pink', 'grey'] as const;

export type PictureId = (typeof PICTURES)[number];
