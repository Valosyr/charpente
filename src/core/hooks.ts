import { useLiveQuery } from 'dexie-react-hooks';
import { db, setKV, Row } from './db';

/* Valeur de réglage lue en direct depuis IndexedDB */
export function useKV<T>(key: string, def: T): [T, (v: T) => Promise<any>, boolean] {
  const r = useLiveQuery(() => db.kv.get(key).then(x => x ?? null), [key]);
  const loaded = r !== undefined;
  const v = r ? (r.value as T) : def;
  return [v, (nv: T) => setKV(key, nv), loaded];
}

export function useRows(table: 'sessions' | 'waist' | 'emotions' | 'meals' | 'notes' | 'weights' | 'recipes' | 'weeks' | 'checks'): Row[] | undefined {
  return useLiveQuery(() => (db as any)[table].toArray(), [table]);
}
