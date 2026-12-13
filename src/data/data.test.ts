import { describe, expect, it } from 'vitest';
import { MODES } from '../config/modes';
import { migrate, MigrationError, sanitize } from './migrations';
import { BACKUP_KEY, createRepository, STORAGE_KEY, type KeyValueStorage } from './repository';
import { defaultData, type GameRecord, type User } from './schema';
import { gamesPlayedForUser, rankOf, ranking, scoreFor, topN, userStats } from './selectors';

function user(id: string): User {
  return { id, name: id, avatarId: 'bird', createdAt: 0, achievements: [], seenTutorial: true };
}

let gid = 0;
function game(userId: string, mode: GameRecord['mode'], correct: number, playedAt: number): GameRecord {
  return {
    id: `g${gid++}`, userId, mode, score: scoreFor(correct, MODES[mode].multiplier), correct, wrong: 3,
    strikes: 3, bestStreak: correct, maxLanes: 2, comebackCorrect: 0, durationMs: 1000, playedAt,
  };
}

function memStorage(init: Record<string, string> = {}): KeyValueStorage & { map: Record<string, string> } {
  const map = { ...init };
  return { map, getItem: (k) => map[k] ?? null, setItem: (k, v) => void (map[k] = v) };
}

describe('scoring', () => {
  it('multiplies correct answers by the mode multiplier', () => {
    expect(scoreFor(10, MODES.add10.multiplier)).toBe(10);
    expect(scoreFor(10, MODES.add20.multiplier)).toBe(20);
    expect(scoreFor(10, MODES.mul5.multiplier)).toBe(30);
    expect(scoreFor(10, MODES.mul10.multiplier)).toBe(40);
    expect(scoreFor(0, 4)).toBe(0);
  });
});

describe('ranking', () => {
  const users = ['a', 'b', 'c'].map(user);

  it('uses the best single game per mode', () => {
    const games = [game('a', 'add10', 5, 1), game('a', 'add10', 9, 2), game('a', 'add10', 3, 3)];
    expect(rankOf('add10', 'a', users, games)?.score).toBe(9);
  });

  it('sums best scores across modes for the total', () => {
    const games = [game('a', 'add10', 5, 1), game('a', 'mul10', 2, 2), game('b', 'add10', 14, 3)];
    expect(rankOf('total', 'a', users, games)?.score).toBe(5 + 8);
    expect(ranking('total', users, games).map((e) => e.userId)).toEqual(['b', 'a']);
  });

  it('breaks ties in favor of whoever reached the score first', () => {
    const games = [game('b', 'add10', 7, 10), game('a', 'add10', 7, 20), game('c', 'add10', 7, 5)];
    expect(ranking('add10', users, games).map((e) => e.userId)).toEqual(['c', 'b', 'a']);
  });

  it('keeps the first time a best score was reached when it is matched later', () => {
    const games = [game('a', 'add10', 7, 30), game('a', 'add10', 7, 1), game('b', 'add10', 7, 10)];
    expect(ranking('add10', users, games).map((e) => e.userId)).toEqual(['a', 'b']);
  });

  it('total tie uses the time the total was reached', () => {
    // a: 5 (t=1) + 4 (t=50) = 9 reached at 50. b: 9 reached at 20.
    const games = [game('a', 'add10', 5, 1), game('a', 'add20', 2, 50), game('b', 'add10', 9, 20)];
    expect(ranking('total', users, games).map((e) => e.userId)).toEqual(['b', 'a']);
  });

  it('excludes zero scores and deleted users, top 5 only', () => {
    const many = Array.from({ length: 8 }, (_, i) => user(`u${i}`));
    const games = many.map((u, i) => game(u.id, 'mul5', i, i));
    expect(topN('mul5', many, games)).toHaveLength(5);
    expect(topN('mul5', many, games)[0].userId).toBe('u7');
    expect(ranking('mul5', many, games).find((e) => e.userId === 'u0')).toBeUndefined();
    expect(ranking('mul5', many.slice(1, 3), games).map((e) => e.position)).toEqual([1, 2]);
  });

  it('computes user stats', () => {
    const games = [game('a', 'add10', 5, 1), game('a', 'mul5', 4, 2), game('b', 'mul5', 6, 3)];
    const s = userStats('a', users, games);
    expect(s.gamesPlayed).toBe(2);
    expect(s.totalCorrect).toBe(9);
    expect(s.boards.mul5).toEqual({ score: 12, position: 2 });
    expect(s.boards.add10).toEqual({ score: 5, position: 1 });
    expect(s.boards.mul10).toEqual({ score: 0, position: null });
    expect(s.modesPlayed).toEqual(['add10', 'mul5']);
  });
});

describe('MVP-001 completed games on player cards', () => {
  it('MVP-T01: returns zero for a player with no games', () => {
    expect(gamesPlayedForUser('a', [])).toBe(0);
  });

  it('MVP-T02: counts only games belonging to the requested player', () => {
    const games = [
      game('a', 'add10', 1, 1),
      game('b', 'add20', 2, 2),
      game('a', 'mul5', 3, 3),
      game('b', 'mul10', 4, 4),
    ];
    expect(gamesPlayedForUser('a', games)).toBe(2);
    expect(gamesPlayedForUser('b', games)).toBe(2);
  });

  it('MVP-T03: derives a fresh count when a game is added', () => {
    const before = [game('a', 'add10', 2, 1)];
    expect(gamesPlayedForUser('a', before)).toBe(1);
    expect(gamesPlayedForUser('a', [...before, game('a', 'mul10', 2, 2)])).toBe(2);
  });

  it('MVP-T04: returns zero for an unknown user', () => {
    expect(gamesPlayedForUser('missing', [game('a', 'add10', 1, 1)])).toBe(0);
  });
});

describe('migrations and repository', () => {
  it('migrates unversioned (v0) data to the current version', () => {
    const out = sanitize(migrate({ users: [user('a')], games: [] }));
    expect(out.schemaVersion).toBe(2);
    expect(out.users).toHaveLength(1);
  });

  it('v1 → v2 turns bee avatars into the piglet and keeps others', () => {
    const bee = { ...user('b'), avatarId: 'bee' };
    const out = sanitize(migrate({ schemaVersion: 1, users: [bee, user('a')], games: [] }));
    expect(out.users.map((u) => u.avatarId)).toEqual(['pig', 'bird']);
  });

  it('runs a chain of custom migrations in order', () => {
    const migrations = {
      0: (d: any) => ({ ...d, schemaVersion: 1, a: 1 }),
      1: (d: any) => ({ ...d, schemaVersion: 2, b: d.a + 1 }),
    };
    expect(migrate({}, migrations, 2)).toEqual({ schemaVersion: 2, a: 1, b: 2 });
  });

  it('rejects data from a newer version and missing steps', () => {
    expect(() => migrate({ schemaVersion: 99 })).toThrow(MigrationError);
    expect(() => migrate({ schemaVersion: 1 }, {}, 3)).toThrow(MigrationError);
  });

  it('drops broken entries and orphaned games', () => {
    const out = sanitize({
      schemaVersion: 1,
      users: [user('a'), { nope: true }],
      games: [game('a', 'add10', 1, 1), game('zzz', 'add10', 1, 1), { id: 'x', userId: 'a', mode: 'bad' }],
      lastSelectedUserId: 'gone',
    });
    expect(out.users).toHaveLength(1);
    expect(out.games).toHaveLength(1);
    expect(out.lastSelectedUserId).toBeNull();
  });

  it('round-trips through the repository', () => {
    const storage = memStorage();
    const repo = createRepository(storage);
    const data = { ...defaultData(), users: [user('a')] };
    expect(repo.save(data)).toEqual({ ok: true });
    expect(repo.load().data.users[0].id).toBe('a');
  });

  it('recovers from corrupted data and backs it up', () => {
    const storage = memStorage({ [STORAGE_KEY]: '{not json' });
    const res = createRepository(storage).load();
    expect(res.recovered).toBe(true);
    expect(res.data.users).toEqual([]);
    expect(storage.map[BACKUP_KEY]).toBe('{not json');
  });

  it('reports quota errors instead of throwing', () => {
    const storage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        const e = new Error('full');
        e.name = 'QuotaExceededError';
        throw e;
      },
    };
    expect(createRepository(storage).save(defaultData())).toEqual({ ok: false, reason: 'quota' });
  });
});
