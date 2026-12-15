import Dexie, { Table } from 'dexie';

/* Toutes les données restent dans IndexedDB, sur l'appareil. */
export interface Row { id: string; date?: string; [k: string]: any }
export interface KV { key: string; value: any }

export class CharpenteDB extends Dexie {
  kv!: Table<KV, string>;
  sessions!: Table<Row, string>;
  waist!: Table<Row, string>;
  emotions!: Table<Row, string>;
  meals!: Table<Row, string>;
  notes!: Table<Row, string>;
  weights!: Table<Row, string>;
  recipes!: Table<Row, string>;
  weeks!: Table<Row, string>;
  checks!: Table<Row, string>;
  constructor() {
    super('charpente');
    this.version(1).stores({
      kv: 'key',
      sessions: 'id, date',
      waist: 'id, date',
      emotions: 'id, date',
      meals: 'id, date',
      notes: 'id, date',
      weights: 'id, date',
      recipes: 'id',
      weeks: 'id',
      checks: 'id'
    });
  }
}

export const db = new CharpenteDB();
export const TABLES = ['kv', 'sessions', 'waist', 'emotions', 'meals', 'notes', 'weights', 'recipes', 'weeks', 'checks'] as const;
export type TableName = typeof TABLES[number];

export async function getKV<T = any>(key: string, def: T): Promise<T> {
  const r = await db.kv.get(key);
  return r ? (r.value as T) : def;
}
export function setKV(key: string, value: any) {
  return db.kv.put({ key, value: JSON.parse(JSON.stringify(value)) });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* Stockage persistant : demandé au premier lancement */
export async function askPersist(): Promise<boolean | null> {
  try {
    if (!navigator.storage || !navigator.storage.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch { return null; }
}
export async function isPersisted(): Promise<boolean | null> {
  try { return navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch { return null; }
}
