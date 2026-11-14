// Data-driven achievements. Add a new one by appending to ACHIEVEMENTS and adding its strings in i18n.
// Names and descriptions live in i18n under `ach.<id>.name` / `ach.<id>.desc`.

import { MODE_IDS, type ModeId } from '../config/modes';
import type { GameRecord, User } from '../data/schema';
import { BOARD_IDS, rankOf } from '../data/selectors';

export interface AchievementContext {
  userId: string;
  users: User[];
  /** All games, including the one that just finished. */
  games: GameRecord[];
}

/** Live state during a game (for streak-type achievements shown as a toast). */
export interface LiveRun {
  mode: ModeId;
  correct: number;
  streak: number;
  strikes: number;
  maxLanes: number;
  comebackCorrect: number;
}

export interface AchievementDef {
  id: string;
  icon: string;
  check: (ctx: AchievementContext) => boolean;
  live?: (run: LiveRun) => boolean;
}

export const MODE_MASTER_CORRECT = 25;

const mine = (ctx: AchievementContext) => ctx.games.filter((g) => g.userId === ctx.userId);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-flight', icon: '🪶', check: (c) => mine(c).length >= 1 },
  {
    id: 'first-answer', icon: '⭐',
    check: (c) => mine(c).some((g) => g.correct >= 1),
    live: (r) => r.correct >= 1,
  },
  {
    id: 'on-fire', icon: '🔥',
    check: (c) => mine(c).some((g) => g.bestStreak >= 5),
    live: (r) => r.streak >= 5,
  },
  {
    id: 'unstoppable', icon: '🚀',
    check: (c) => mine(c).some((g) => g.bestStreak >= 15),
    live: (r) => r.streak >= 15,
  },
  {
    id: 'triple-threat', icon: '🎯',
    check: (c) => mine(c).some((g) => g.maxLanes >= 3),
    live: (r) => r.maxLanes >= 3,
  },
  {
    id: 'perfect-run', icon: '💎',
    check: (c) => mine(c).some((g) => g.correct >= 15 && g.strikes === 0),
    live: (r) => r.correct >= 15 && r.strikes === 0,
  },
  { id: 'explorer', icon: '🧭', check: (c) => new Set(mine(c).map((g) => g.mode)).size >= MODE_IDS.length },
  ...MODE_IDS.map<AchievementDef>((m) => ({
    id: `master-${m}`, icon: '🏅',
    check: (c) => mine(c).some((g) => g.mode === m && g.correct >= MODE_MASTER_CORRECT),
    live: (r) => r.mode === m && r.correct >= MODE_MASTER_CORRECT,
  })),
  { id: 'centurion', icon: '💯', check: (c) => mine(c).reduce((s, g) => s + g.correct, 0) >= 100 },
  { id: 'dedicated', icon: '📅', check: (c) => mine(c).length >= 25 },
  {
    id: 'comeback-kid', icon: '💪',
    check: (c) => mine(c).some((g) => g.comebackCorrect >= 10),
    live: (r) => r.comebackCorrect >= 10,
  },
  {
    id: 'champion', icon: '👑',
    check: (c) => BOARD_IDS.some((b) => rankOf(b, c.userId, c.users, c.games)?.position === 1),
  },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
