import { MODE_IDS, type ModeId } from '../config/modes';
import type { GameRecord, User } from './schema';

export type BoardId = 'total' | ModeId;
export const BOARD_IDS: BoardId[] = ['total', ...MODE_IDS];

export interface BestEntry {
  score: number;
  /** When this score was first reached (used for ties: earlier ranks higher). */
  achievedAt: number;
}

export interface RankEntry {
  userId: string;
  score: number;
  achievedAt: number;
  position: number;
}

type BestMap = Map<string, Partial<Record<ModeId, BestEntry>>>;

const bestCache = new WeakMap<GameRecord[], BestMap>();

/** Best single-game score per user per mode. Memoized by the games array identity. */
export function bestScores(games: GameRecord[]): BestMap {
  const cached = bestCache.get(games);
  if (cached) return cached;
  const map: BestMap = new Map();
  const sorted = games.slice().sort((a, b) => a.playedAt - b.playedAt);
  for (const g of sorted) {
    const perMode = map.get(g.userId) ?? {};
    const cur = perMode[g.mode];
    // Strictly greater: an equal score later does not replace the earlier one.
    if (!cur || g.score > cur.score) perMode[g.mode] = { score: g.score, achievedAt: g.playedAt };
    map.set(g.userId, perMode);
  }
  bestCache.set(games, map);
  return map;
}

export function totalBest(perMode: Partial<Record<ModeId, BestEntry>> | undefined): BestEntry {
  let score = 0;
  let achievedAt = 0;
  for (const m of MODE_IDS) {
    const e = perMode?.[m];
    if (e && e.score > 0) {
      score += e.score;
      achievedAt = Math.max(achievedAt, e.achievedAt);
    }
  }
  return { score, achievedAt };
}

const rankCache = new WeakMap<GameRecord[], Map<BoardId, RankEntry[]>>();

/** Full ranking for one board (users with a score > 0), sorted best first. */
export function ranking(board: BoardId, users: User[], games: GameRecord[]): RankEntry[] {
  let perBoard = rankCache.get(games);
  if (!perBoard) {
    perBoard = new Map();
    rankCache.set(games, perBoard);
  }
  let list = perBoard.get(board);
  if (!list) {
    const best = bestScores(games);
    const entries: Omit<RankEntry, 'position'>[] = [];
    for (const [userId, perMode] of best) {
      const e = board === 'total' ? totalBest(perMode) : perMode[board];
      if (e && e.score > 0) entries.push({ userId, score: e.score, achievedAt: e.achievedAt });
    }
    entries.sort((a, b) => b.score - a.score || a.achievedAt - b.achievedAt || a.userId.localeCompare(b.userId));
    list = entries.map((e, i) => ({ ...e, position: i + 1 }));
    perBoard.set(board, list);
  }
  const ids = new Set(users.map((u) => u.id));
  return list.filter((e) => ids.has(e.userId)).map((e, i) => ({ ...e, position: i + 1 }));
}

export function topN(board: BoardId, users: User[], games: GameRecord[], n = 5): RankEntry[] {
  return ranking(board, users, games).slice(0, n);
}

export function rankOf(board: BoardId, userId: string, users: User[], games: GameRecord[]): RankEntry | null {
  return ranking(board, users, games).find((e) => e.userId === userId) ?? null;
}

export interface UserStats {
  gamesPlayed: number;
  totalCorrect: number;
  bestStreak: number;
  modesPlayed: ModeId[];
  boards: Record<BoardId, { score: number; position: number | null }>;
}

export function userStats(userId: string, users: User[], games: GameRecord[]): UserStats {
  const mine = games.filter((g) => g.userId === userId);
  const boards = {} as UserStats['boards'];
  const perMode = bestScores(games).get(userId);
  for (const b of BOARD_IDS) {
    const r = rankOf(b, userId, users, games);
    const score = b === 'total' ? totalBest(perMode).score : perMode?.[b]?.score ?? 0;
    boards[b] = { score, position: r?.position ?? null };
  }
  return {
    gamesPlayed: mine.length,
    totalCorrect: mine.reduce((s, g) => s + g.correct, 0),
    bestStreak: mine.reduce((s, g) => Math.max(s, g.bestStreak), 0),
    modesPlayed: MODE_IDS.filter((m) => mine.some((g) => g.mode === m)),
    boards,
  };
}

/** Count recorded games for one player; no schema change required. */
export function gamesPlayedForUser(userId: string, games: GameRecord[]): number {
  return games.filter((record) => record.userId === userId).length;
}

export function scoreFor(correct: number, multiplier: number): number {
  return correct * multiplier;
}
