/**
 * The seven rock types, from the top of the board down (GDD §2, Q26, Q29).
 * Sand, clay, granite and basalt are Andrei's; ice he put in place of
 * sandstone; limestone and slate were chosen by Claude at his request and are
 * his to change.
 */
export const ROCK_TYPES = ['sand', 'clay', 'ice', 'limestone', 'slate', 'granite', 'basalt'] as const;

export type RockType = (typeof ROCK_TYPES)[number];
