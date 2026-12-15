import { Row } from '../core/db';
import { addDays, iso, monday, parse } from '../core/util';

export type Ex = { id: string; n: string; u: 'reps' | 's' };
export const EX: Ex[] = ([
  ['pompes', 'Pompes', 'reps'], ['pompes-inclinees', 'Pompes inclinées (mains sur le lit)', 'reps'], ['pompes-declinees', 'Pompes déclinées', 'reps'], ['dips', 'Dips sur chaise', 'reps'], ['rowing', 'Rowing sous la table', 'reps'], ['pike', 'Pike push-ups', 'reps'],
  ['squats', 'Squats', 'reps'], ['fentes', 'Fentes (par jambe)', 'reps'], ['bulgare', 'Squat bulgare (par jambe)', 'reps'], ['pont', 'Pont fessier', 'reps'], ['mollets', 'Mollets debout', 'reps'], ['chaise', 'Chaise murale', 's'],
  ['gainage', 'Gainage', 's'], ['gainage-lat', 'Gainage latéral', 's'], ['crunch', 'Crunchs', 'reps'], ['releves', 'Relevés de jambes', 'reps'], ['superman', 'Superman', 'reps'], ['climbers', 'Mountain climbers', 'reps'], ['burpees', 'Burpees', 'reps']
] as [string, string, 'reps' | 's'][]).map(([id, n, u]) => ({ id, n, u }));
export const EXI: Record<string, Ex> = Object.fromEntries(EX.map(e => [e.id, e]));

export const TYPES: Record<string, string> = { A: 'A · haut du corps', B: 'B · bas du corps', C: 'C · complet', L: 'Libre' };
export const PROGRAMS: Record<string, string[]> = {
  A: ['pompes', 'rowing', 'dips', 'pike', 'pompes-inclinees', 'gainage'],
  B: ['squats', 'fentes', 'pont', 'bulgare', 'mollets', 'chaise'],
  C: ['pompes', 'squats', 'rowing', 'fentes', 'gainage', 'climbers', 'burpees'],
  L: []
};
export const unitTxt = (e: Ex, v: number) => e.u === 's' ? v + ' s' : v + ' rép.';

export type Session = Row & { date: string; type: string; items: { ex: string; best: number; sets?: number[] }[]; note?: string; ts: number };

/* Séances de la semaine (lundi → dimanche) */
export function weekInfo(sessions: Session[], today = new Date()) {
  const m = monday(today), days = [] as { date: string; on: boolean; today: boolean; label: string }[];
  const dates = new Set(sessions.map(s => s.date));
  for (let i = 0; i < 7; i++) { const d = addDays(m, i), k = iso(d); days.push({ date: k, on: dates.has(k), today: k === iso(today), label: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i] }); }
  const from = iso(m), to = iso(addDays(m, 6));
  const count = sessions.filter(s => s.date >= from && s.date <= to).length;
  return { days, count };
}
export function heroMsg(n: number) {
  if (n >= 5) return 'Semaine pleine. Le repos fait aussi partie du travail.';
  if (n >= 3) return 'Objectif atteint cette semaine. Tout ce qui vient en plus est du bonus.';
  if (n === 0) return 'Nouvelle semaine, page blanche. Objectif : 3 à 5 séances cette semaine.';
  const r = 3 - n; return `Encore ${r} séance${r > 1 ? 's' : ''} pour entrer dans ta zone cette semaine.`;
}

/* Régularité sur 8 semaines */
export function regularity(sessions: Session[], today = new Date()) {
  const m = monday(today), out = [] as { start: string; n: number; cur: boolean; label: string }[];
  for (let k = 7; k >= 0; k--) {
    const s = addDays(m, -7 * k), e = addDays(s, 6), a = iso(s), b = iso(e);
    out.push({ start: a, n: sessions.filter(x => x.date >= a && x.date <= b).length, cur: k === 0, label: s.getDate() + '/' + (s.getMonth() + 1) });
  }
  return out;
}

/* Historique d'un exercice : meilleure série par séance */
export function history(sessions: Session[], ex: string) {
  return sessions.filter(s => s.items?.some(i => i.ex === ex)).sort((a, b) => (a.date + a.ts) < (b.date + b.ts) ? -1 : 1)
    .map(s => ({ date: s.date, v: Math.max(...s.items.filter(i => i.ex === ex).map(i => i.best || 0)) }));
}
export function recordOf(sessions: Session[], ex: string, exceptId?: string) {
  let r = 0; sessions.forEach(s => { if (s.id === exceptId) return; s.items?.forEach(i => { if (i.ex === ex && i.best > r) r = i.best; }); }); return r;
}
export function progressPct(h: { v: number }[]) {
  if (h.length < 2 || !h[0].v) return null;
  const best = Math.max(...h.map(x => x.v)); return Math.round((best - h[0].v) / h[0].v * 100);
}
export const sortSessions = (s: Session[]) => s.slice().sort((a, b) => (b.date + String(b.ts)).localeCompare(a.date + String(a.ts)));
export const daysAgo = (date: string) => Math.round((parse(iso(new Date())).getTime() - parse(date).getTime()) / 864e5);
