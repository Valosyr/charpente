import { Row } from '../core/db';
import { FAM, FAM_COLOR } from './rose';

export type Emotion = Row & { date: string; time: string; fam: string; sec?: string; ter?: string; int: number; note?: string; body?: string[]; ts: number };
export type Meal = Row & { date: string; time?: string; moment: string; text: string; hunger?: number | null; full?: number | null; emo?: string | null; comfort?: number | null; note?: string; ts: number };
export type Note = Row & { date: string; time?: string; text: string; emo?: string | null; ts: number };

export const MOMENTS = ['Petit-déjeuner', 'Déjeuner', 'Goûter', 'Dîner', 'En-cas'];
export const HUNGER = ['Pas faim', 'Un peu faim', 'Faim', 'Très faim', 'Affamé'];
export const FULL = ['Encore faim', 'Un peu léger', 'Rassasié', 'Bien plein', 'Trop plein'];
export const COMFORT = ['Inconfort fort', 'Inconfort', 'Correct', 'Bien', 'Très bien'];

export const famName = (id?: string | null) => (id && FAM[id] ? FAM[id].name : '');
export const famColor = (id?: string | null) => (id && FAM_COLOR[id]) || 'var(--texte-2)';

/* Texte noir ou blanc selon la clarté de la couleur */
export function onColor(hex: string) {
  const h = hex.replace('#', ''), r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const L = (c: number) => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  const lum = .2126 * L(r) + .7152 * L(g) + .0722 * L(b);
  return (lum + .05) / .05 > 1.05 / (lum + .05) ? '#000' : '#fff';
}

export type Entry = { kind: 'emotion' | 'meal' | 'note'; date: string; time: string; ts: number; row: any };
export function merge(em: Emotion[], me: Meal[], no: Note[]): Entry[] {
  const out: Entry[] = [];
  em.forEach(r => out.push({ kind: 'emotion', date: r.date, time: r.time || '', ts: r.ts, row: r }));
  me.forEach(r => out.push({ kind: 'meal', date: r.date, time: r.time || '', ts: r.ts, row: r }));
  no.forEach(r => out.push({ kind: 'note', date: r.date, time: r.time || '', ts: r.ts, row: r }));
  return out.sort((a, b) => (b.date + b.time + b.ts).localeCompare(a.date + a.time + a.ts));
}
