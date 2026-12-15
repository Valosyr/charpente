import { useMemo } from 'react';
import { useKV, useRows } from '../core/hooks';
import { db, setKV } from '../core/db';
import { MP } from './mp';

export const ORGS: [string, string][] = [['mix', 'Mixte'], ['restes', 'Restes du soir'], ['batch', 'Batch cooking'], ['frais', 'Tout frais']];
export const GOALS: [string, string][] = [['seche', 'Sèche'], ['muscle', 'Prise de muscle'], ['reequilibrage', 'Rééquilibrage'], ['equilibre', 'Équilibre']];
export const AISLE_NAME: Record<string, string> = Object.fromEntries(MP.AISLES.map((a: any) => [a[0], a[1]]));
export const AISLE_COLOR: Record<string, string> = Object.fromEntries(MP.AISLES.map((a: any) => [a[0], a[2]]));
export const curWeekId = (shopDay: number, d = new Date()) => MP.iso(MP.weekStartOf(d, shopDay));

/* Toutes les données cuisine, lues en direct */
export function useCuisine() {
  const [prefsRaw, , pl] = useKV<any>('prefs', null);
  const [lists] = useKV<any>('lists', { fav: {}, never: {} });
  const [stock] = useKV<any>('stock', { items: {}, pantry: {}, closed: {} });
  const [extras] = useKV<any>('extras', { items: {} });
  const [catBase] = useKV<any>('catalog', {});
  const [catExtra] = useKV<any>('catExtra', { items: {} });
  const [storePrices] = useKV<any>('storePrices', { items: {} });
  const [prices] = useKV<any>('prices', { items: {} });
  const [spend] = useKV<any>('spend', {});
  const recipes = useRows('recipes');
  const weeks = useRows('weeks');
  const prefs = useMemo(() => MP.mergePrefs(prefsRaw), [prefsRaw]);
  const cat = useMemo(() => MP.mergeCat(catBase, catExtra, storePrices, prices, prefs.priceStore), [catBase, catExtra, storePrices, prices, prefs.priceStore]);
  const byId = useMemo(() => Object.fromEntries((recipes || []).map(r => [r.id, r])), [recipes]);
  const weekMap = useMemo(() => Object.fromEntries((weeks || []).map(w => [w.id, w])), [weeks]);
  return { loaded: pl && recipes !== undefined && weeks !== undefined, prefs, lists, stock, extras, catBase, catExtra, storePrices, prices, spend, cat, recipes: recipes || [], byId, weeks: weeks || [], weekMap };
}
export type CuisineData = ReturnType<typeof useCuisine>;

export const savePrefs = (p: any) => setKV('prefs', p);
export const saveWeek = (w: any) => db.weeks.put(JSON.parse(JSON.stringify(w)));

/* Extras : articles ajoutés à la main, pour une semaine ou chaque semaine */
export function extrasFor(extras: any, weekId: string) {
  const out: any[] = [], items = (extras && extras.items) || {};
  Object.keys(items).forEach(id => {
    const x = items[id]; if (!x || (x.skip && x.skip[weekId])) return;
    if (!x.rec) { if (x.week !== weekId) return; }
    else { if (x.start && weekId < x.start) return; if (x.rec === 2 && Math.round((MP.parseISO(weekId) - MP.parseISO(x.start || weekId)) / 604800000) % 2) return; }
    out.push({ ...x, id });
  });
  return out;
}
const AISLE_KW: [string, RegExp][] = [['maison', /lessive|vaisselle|eponge|essuie|papier toilette|sopalin|dentifrice|brosse a dent|savon|gel douche|shampo|deodorant|poubelle|nettoyant|javel|coton|rasoir|mouchoir/], ['petitdej', /cafe|\bthe\b|infusion|cereale|muesli|granola|flocon|confiture|tartiner|biscotte|\bjus\b|chocolat|cacao|brioche|sirop|\beau\b|soda|biscuit/], ['legumes', /pomme|banane|orange|fruit|salade|tomate|carotte|courgette|avocat|citron|kiwi|poire|raisin|clementine|mandarine|legume|ananas|mangue|fraise/], ['cremerie', /lait|yaourt|beurre|creme|oeuf|skyr|fromage blanc|compote/], ['fromage', /fromage|comte|emmental|gruyere|mozza|parmesan|feta|beaufort/], ['boucherie', /jambon|poulet|dinde|boeuf|steak|saucisse|lardon|porc/], ['poisson', /saumon|cabillaud|poisson/], ['boulangerie', /pain|baguette|croissant/], ['surgeles', /surgele|glace/], ['conserves', /conserve|boite|sauce/]];
export function guessAisle(name: string) { const t = MP.norm(name); for (const [a, re] of AISLE_KW) if (re.test(t)) return a; return 'epicerie'; }

export function shop(c: CuisineData, w: any) {
  return MP.shopping(w, c.byId, c.cat, { stock: c.stock, extras: extrasFor(c.extras, w.id) });
}

/* Clôture des semaines passées : ce qui reste part dans le stock */
export async function closePastWeeks(c: CuisineData) {
  const cw = curWeekId(c.prefs.shopDay);
  let st = c.stock; const since = st.since || cw;
  if (!st.since) { await setKV('stock', { ...st, since: cw }); return; }
  const todo = c.weeks.filter(w => w.id >= since && w.id < cw && !(st.closed && st.closed[w.id])).sort((a, b) => a.id < b.id ? -1 : 1);
  if (!todo.length || !c.recipes.length) return;
  for (const w of todo) { const ck = await db.checks.get(w.id); st = MP.closeWeek(w, c.byId, c.cat, st, ck ? ck.items : {}); }
  await setKV('stock', st);
}

export function nutriTargets(c: CuisineData, lastWeight?: number) {
  const n = c.prefs.nut || {}, t = MP.calcTargets(c.prefs.body, lastWeight);
  return { kcal: n.kcal || (t && t.kcal) || 0, p: n.p || (t && t.p) || 0, calc: t };
}
export const perKg = (it: any, e: number) => it.u === 'pc' ? (it.w ? e / it.w * 1000 : null) : e;
export const unitLabel = (it: any) => it.u === 'ml' ? '€/L' : it.u === 'pc' && !it.w ? '€/pièce' : '€/kg';
