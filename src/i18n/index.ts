import { useAppData } from '../data/store';
import type { Lang } from '../data/schema';
import { en, he, type StringKey } from './strings';

const TABLES: Record<Lang, Record<StringKey, string>> = { he, en };

export type TFunc = (key: StringKey, params?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: StringKey, params?: Record<string, string | number>): string {
  let s = TABLES[lang]?.[key] ?? he[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function useT(): TFunc {
  const lang = useAppData().settings.lang;
  return (key, params) => translate(lang, key, params);
}

export function useLang(): Lang {
  return useAppData().settings.lang;
}

export function formatDate(ts: number, lang: Lang): string {
  return new Date(ts).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB');
}

export type { StringKey };
