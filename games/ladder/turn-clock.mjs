// Launch on a fresh Pacific daily so everybody on a leaderboard plays by the same rules.
export const TIMED_FIRST_DAY=5;
export const TURN_MS=15_000;
export const isTimedDaily=day=>day>=TIMED_FIRST_DAY;
