import { migrate, sanitize } from './migrations';
import { defaultData, type AppData } from './schema';

export const STORAGE_KEY = 'mathwings:data';
export const BACKUP_KEY = 'mathwings:corrupt-backup';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type SaveResult = { ok: true } | { ok: false; reason: 'quota' | 'unavailable' };

export interface LoadResult {
  data: AppData;
  /** True when stored data was unreadable and defaults were used (the raw value is backed up). */
  recovered: boolean;
}

export function createRepository(storage: KeyValueStorage | null) {
  return {
    load(): LoadResult {
      if (!storage) return { data: defaultData(), recovered: false };
      let raw: string | null = null;
      try {
        raw = storage.getItem(STORAGE_KEY);
      } catch {
        return { data: defaultData(), recovered: false };
      }
      if (raw === null) return { data: defaultData(), recovered: false };
      try {
        return { data: sanitize(migrate(JSON.parse(raw))), recovered: false };
      } catch {
        try {
          storage.setItem(BACKUP_KEY, raw);
        } catch {
          /* ignore */
        }
        return { data: defaultData(), recovered: true };
      }
    },

    save(data: AppData): SaveResult {
      if (!storage) return { ok: false, reason: 'unavailable' };
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(data));
        return { ok: true };
      } catch (e) {
        const name = (e as { name?: string })?.name ?? '';
        const quota = name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
        return { ok: false, reason: quota ? 'quota' : 'unavailable' };
      }
    },
  };
}

export type Repository = ReturnType<typeof createRepository>;

export function browserStorage(): KeyValueStorage | null {
  try {
    const s = window.localStorage;
    const k = '__mw_probe__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}
