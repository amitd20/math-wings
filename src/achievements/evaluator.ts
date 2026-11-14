import { ACHIEVEMENTS, type AchievementContext, type LiveRun } from './definitions';

/** Ids of achievements whose condition holds now and that are not in `already`. Run at game end. */
export function evaluateAchievements(ctx: AchievementContext, already: Iterable<string>): string[] {
  const have = new Set(already);
  return ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.check(ctx)).map((a) => a.id);
}

/** Ids of live (in-game) achievements reached by the current run. */
export function evaluateLive(run: LiveRun, already: Iterable<string>): string[] {
  const have = new Set(already);
  return ACHIEVEMENTS.filter((a) => a.live && !have.has(a.id) && a.live(run)).map((a) => a.id);
}
