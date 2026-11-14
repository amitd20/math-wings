import { AVATAR_IDS } from '../avatars/avatars';
import { isModeId } from '../config/modes';
import { defaultData, SCHEMA_VERSION, type AppData, type GameRecord, type User } from './schema';

/**
 * Migrations keyed by the version they upgrade FROM.
 * To change the schema: bump SCHEMA_VERSION and add `[oldVersion]: (d) => upgraded`.
 */
export const MIGRATIONS: Record<number, (data: any) => any> = {
  // Version 0 = data saved before versioning existed (no schemaVersion field).
  0: (d) => ({ ...d, schemaVersion: 1 }),
  // v1 → v2: the bee avatar was replaced by the piglet.
  1: (d) => ({
    ...d,
    schemaVersion: 2,
    users: Array.isArray(d.users)
      ? d.users.map((u: any) => (u && u.avatarId === 'bee' ? { ...u, avatarId: 'pig' } : u))
      : d.users,
  }),
};

export class MigrationError extends Error {}

export function migrate(raw: any, migrations = MIGRATIONS, target = SCHEMA_VERSION): any {
  if (raw === null || typeof raw !== 'object') throw new MigrationError('not an object');
  let data = raw;
  let v = typeof data.schemaVersion === 'number' ? data.schemaVersion : 0;
  if (v > target) throw new MigrationError(`data is from a newer version (${v})`);
  while (v < target) {
    const step = migrations[v];
    if (!step) throw new MigrationError(`no migration from version ${v}`);
    data = step(data);
    v = data.schemaVersion;
  }
  return data;
}

function sanitizeUser(u: any): User | null {
  if (!u || typeof u.id !== 'string' || typeof u.name !== 'string') return null;
  return {
    id: u.id,
    name: u.name.slice(0, 16),
    avatarId: AVATAR_IDS.includes(u.avatarId) ? u.avatarId : AVATAR_IDS[0],
    faceImage: typeof u.faceImage === 'string' && u.faceImage.startsWith('data:image/') ? u.faceImage : undefined,
    createdAt: Number(u.createdAt) || Date.now(),
    achievements: Array.isArray(u.achievements)
      ? u.achievements.filter((a: any) => a && typeof a.id === 'string').map((a: any) => ({ id: a.id, unlockedAt: Number(a.unlockedAt) || 0 }))
      : [],
    seenTutorial: !!u.seenTutorial,
  };
}

function sanitizeGame(g: any): GameRecord | null {
  if (!g || typeof g.id !== 'string' || typeof g.userId !== 'string' || !isModeId(g.mode)) return null;
  const n = (x: any) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  return {
    id: g.id, userId: g.userId, mode: g.mode,
    score: n(g.score), correct: n(g.correct), wrong: n(g.wrong), strikes: n(g.strikes ?? g.wrong),
    bestStreak: n(g.bestStreak), maxLanes: n(g.maxLanes) || 2, comebackCorrect: n(g.comebackCorrect),
    durationMs: n(g.durationMs), playedAt: n(g.playedAt),
  };
}

/** Coerces migrated data into a valid AppData, dropping broken entries. */
export function sanitize(d: any): AppData {
  const def = defaultData();
  const users = (Array.isArray(d.users) ? d.users : []).map(sanitizeUser).filter(Boolean) as User[];
  const userIds = new Set(users.map((u) => u.id));
  const games = (Array.isArray(d.games) ? d.games : [])
    .map(sanitizeGame)
    .filter((g: GameRecord | null): g is GameRecord => !!g && userIds.has(g.userId));
  const s = d.settings ?? {};
  return {
    schemaVersion: SCHEMA_VERSION,
    users,
    games,
    settings: {
      sound: typeof s.sound === 'boolean' ? s.sound : def.settings.sound,
      music: typeof s.music === 'boolean' ? s.music : def.settings.music,
      lang: s.lang === 'en' ? 'en' : 'he',
    },
    lastSelectedUserId: userIds.has(d.lastSelectedUserId) ? d.lastSelectedUserId : null,
  };
}
