import { useSyncExternalStore } from 'react';
import { evaluateAchievements } from '../achievements/evaluator';
import type { AvatarId } from '../avatars/avatars';
import { browserStorage, createRepository } from './repository';
import { defaultData, newId, type AppData, type GameRecord, type Settings, type User } from './schema';

type Listener = () => void;

const repo = createRepository(typeof window !== 'undefined' ? browserStorage() : null);
const loaded = repo.load();
let data: AppData = loaded.data;
const listeners = new Set<Listener>();

// ---- Toast notices (shared by the store and screens) ----
export interface Notice {
  id: number;
  text: string;
  icon?: string;
  kind?: 'info' | 'error' | 'reward';
}
let notices: Notice[] = [];
let noticeId = 0;
const noticeListeners = new Set<Listener>();

export function notify(text: string, opts: { icon?: string; kind?: Notice['kind']; ms?: number } = {}): void {
  const n: Notice = { id: ++noticeId, text, icon: opts.icon, kind: opts.kind ?? 'info' };
  notices = [...notices, n].slice(-3);
  noticeListeners.forEach((l) => l());
  setTimeout(() => {
    notices = notices.filter((x) => x.id !== n.id);
    noticeListeners.forEach((l) => l());
  }, opts.ms ?? 3200);
}

export function useNotices(): Notice[] {
  return useSyncExternalStore(
    (l) => (noticeListeners.add(l), () => noticeListeners.delete(l)),
    () => notices,
  );
}

/** Key of the message to show on start-up when stored data was damaged (handled by App). */
export const startupRecovered = loaded.recovered;

/** Called with an i18n'd message when saving fails (set by App). */
let saveFailedMessage = 'Saving failed';
export function setSaveFailedMessage(msg: string): void {
  saveFailedMessage = msg;
}

function commit(next: AppData): boolean {
  data = next;
  listeners.forEach((l) => l());
  const res = repo.save(data);
  if (!res.ok) notify(saveFailedMessage, { kind: 'error', icon: '⚠️', ms: 5000 });
  return res.ok;
}

export function getData(): AppData {
  return data;
}

export function useAppData(): AppData {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => data,
  );
}

export function isNameTaken(name: string, exceptId?: string): boolean {
  const n = name.trim().toLocaleLowerCase();
  return data.users.some((u) => u.id !== exceptId && u.name.trim().toLocaleLowerCase() === n);
}

export const actions = {
  createUser(input: { name: string; avatarId: AvatarId; faceImage?: string }): User {
    const user: User = {
      id: newId(),
      name: input.name.trim(),
      avatarId: input.avatarId,
      faceImage: input.faceImage,
      createdAt: Date.now(),
      achievements: [],
      seenTutorial: false,
    };
    commit({ ...data, users: [...data.users, user], lastSelectedUserId: user.id });
    return user;
  },

  updateUser(id: string, patch: Partial<Pick<User, 'name' | 'avatarId' | 'faceImage' | 'seenTutorial'>>): void {
    const users = data.users.map((u) =>
      u.id === id ? { ...u, ...patch, name: (patch.name ?? u.name).trim() } : u,
    );
    commit({ ...data, users });
  },

  deleteUser(id: string): void {
    commit({
      ...data,
      users: data.users.filter((u) => u.id !== id),
      games: data.games.filter((g) => g.userId !== id),
      lastSelectedUserId: data.lastSelectedUserId === id ? null : data.lastSelectedUserId,
    });
  },

  selectUser(id: string | null): void {
    commit({ ...data, lastSelectedUserId: id });
  },

  /** Unlocks achievements immediately (used for live, in-game unlocks). */
  unlock(userId: string, ids: string[]): void {
    if (ids.length === 0) return;
    const now = Date.now();
    const users = data.users.map((u) => {
      if (u.id !== userId) return u;
      const have = new Set(u.achievements.map((a) => a.id));
      const added = ids.filter((id) => !have.has(id)).map((id) => ({ id, unlockedAt: now }));
      return { ...u, achievements: [...u.achievements, ...added] };
    });
    commit({ ...data, users });
  },

  /** Saves a finished game and returns newly unlocked achievement ids. */
  recordGame(game: Omit<GameRecord, 'id'>): { record: GameRecord; unlocked: string[] } {
    const record: GameRecord = { ...game, id: newId() };
    const games = [...data.games, record];
    const user = data.users.find((u) => u.id === game.userId);
    const unlocked = user
      ? evaluateAchievements({ userId: user.id, users: data.users, games }, user.achievements.map((a) => a.id))
      : [];
    const now = Date.now();
    const users = data.users.map((u) =>
      u.id === game.userId
        ? { ...u, achievements: [...u.achievements, ...unlocked.map((id) => ({ id, unlockedAt: now }))] }
        : u,
    );
    commit({ ...data, games, users });
    return { record, unlocked };
  },

  setSettings(patch: Partial<Settings>): void {
    commit({ ...data, settings: { ...data.settings, ...patch } });
  },

  resetAll(): void {
    commit({ ...defaultData(), settings: data.settings });
  },
};
