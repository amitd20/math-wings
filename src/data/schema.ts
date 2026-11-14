import type { ModeId } from '../config/modes';
import type { AvatarId } from '../avatars/avatars';

export const SCHEMA_VERSION = 2;
export const MAX_USERS = 12;

export type Lang = 'he' | 'en';

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface User {
  id: string;
  name: string;
  avatarId: AvatarId;
  faceImage?: string;
  createdAt: number;
  achievements: UnlockedAchievement[];
  seenTutorial: boolean;
}

export interface GameRecord {
  id: string;
  userId: string;
  mode: ModeId;
  score: number;
  correct: number;
  wrong: number;
  /** All lost hearts (wrong answers + ground hits). */
  strikes: number;
  bestStreak: number;
  maxLanes: number;
  /** Correct answers given after losing the 2nd heart (for "Comeback Kid"). */
  comebackCorrect: number;
  durationMs: number;
  playedAt: number;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  lang: Lang;
}

export interface AppData {
  schemaVersion: number;
  users: User[];
  games: GameRecord[];
  settings: Settings;
  lastSelectedUserId: string | null;
}

export function defaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    users: [],
    games: [],
    settings: { sound: true, music: true, lang: 'he' },
    lastSelectedUserId: null,
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
