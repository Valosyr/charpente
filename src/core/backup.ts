import { db, TABLES, getKV, setKV } from './db';
import { todayIso } from './util';
import { MP } from '../cuisine/mp';

/* Sauvegarde : tout le contenu de la base dans un fichier JSON */
export async function buildBackup() {
  const tables: Record<string, any[]> = {};
  for (const t of TABLES) tables[t] = await (db as any)[t].toArray();
  return { app: 'charpente', v: 1, date: new Date().toISOString(), tables };
}

export async function shareFile(name: string, data: string | Blob, type = 'application/json') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const file = new File([blob], name, { type });
  const nav: any = navigator;
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (mobile && nav.canShare && nav.canShare({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return 'shared'; }
    catch (e: any) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export async function exportAll() {
  const data = await buildBackup();
  const r = await shareFile('charpente-sauvegarde-' + todayIso() + '.json', JSON.stringify(data));
  if (r !== 'cancelled') {
    const s = await getKV<any>('settings', {});
    await setKV('settings', { ...s, lastBackup: todayIso() });
  }
  return r;
}

export type ImportPlan = { kind: 'charpente' | 'planificateur'; summary: string[]; apply: (mode: 'merge' | 'replace') => Promise<void> };

const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
const okId = (id: any) => typeof id === 'string' && id.length > 0 && id.length < 200;

/* Lit un fichier et prépare l'import, sans rien écrire */
export function planImport(text: string): ImportPlan {
  let d: any; try { d = JSON.parse(text); } catch { throw new Error('Ce fichier n’est pas un JSON lisible.'); }
  if (isObj(d) && d.app === 'charpente' && isObj(d.tables)) {
    const tables = d.tables as Record<string, any[]>;
    const summary = TABLES.filter(t => Array.isArray(tables[t]) && tables[t].length).map(t => tables[t].length + ' × ' + LABEL[t]);
    return {
      kind: 'charpente', summary, apply: async (mode) => {
        await db.transaction('rw', TABLES.map(t => (db as any)[t]), async () => {
          for (const t of TABLES) {
            const rows = Array.isArray(tables[t]) ? tables[t] : [];
            if (mode === 'replace') await (db as any)[t].clear();
            if (rows.length) await (db as any)[t].bulkPut(rows);
          }
        });
      }
    };
  }
  if (isObj(d) && d.app === 'planificateur-repas') return planPlanner(d);
  throw new Error('Ce fichier n’est ni une sauvegarde de Charpente, ni une sauvegarde du planificateur de repas.');
}

const LABEL: Record<string, string> = { kv: 'réglage', sessions: 'séances', waist: 'tours de taille', emotions: 'émotions', meals: 'repas notés', notes: 'notes du journal', weights: 'pesées', recipes: 'recettes', weeks: 'semaines de menus', checks: 'listes cochées' };

/* Reprise d'une sauvegarde de l'ancien planificateur de repas */
function planPlanner(d: any): ImportPlan {
  const rec = isObj(d.recettes) ? d.recettes : {};
  const recipes = Object.keys(rec).filter(id => okId(id) && isObj(rec[id]) && rec[id].title && Array.isArray(rec[id].ing)).map(id => ({ ...rec[id], id }));
  const weeks = Object.keys(isObj(d.weeks) ? d.weeks : {}).filter(id => okId(id) && isObj(d.weeks[id]) && Array.isArray(d.weeks[id].events)).map(id => {
    const w = { ...d.weeks[id], id }; delete w.side; return w;
  });
  const checks = Object.keys(isObj(d.checks) ? d.checks : {}).filter(okId).map(id => ({ id, items: d.checks[id] }));
  const W = (d.poids && d.poids.w) || {};
  const weights = Object.keys(W).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && +W[k] > 0).map(k => ({ id: k, date: k, v: +W[k] }));
  const cat = isObj(d.catalogue) ? d.catalogue : null;
  const summary = [recipes.length + ' recettes', weeks.length + ' semaines de menus', weights.length + ' pesées'];
  if (cat) summary.push(Object.keys(cat).length + ' produits au catalogue'); else summary.push('pas de catalogue de produits dans ce fichier');
  return {
    kind: 'planificateur', summary, apply: async (mode) => {
      await db.transaction('rw', [db.kv, db.recipes, db.weeks, db.checks, db.weights], async () => {
        if (mode === 'replace') { await db.recipes.clear(); await db.weeks.clear(); await db.checks.clear(); await db.weights.clear(); }
        const prefs = MP.mergePrefs(d.prefs); delete (prefs as any).pdj; delete (prefs as any).colla; delete (prefs as any).sideNo;
        const kv: [string, any][] = [['prefs', prefs]];
        if (isObj(d.lists)) kv.push(['lists', { fav: d.lists.fav || {}, never: d.lists.never || {} }]);
        if (isObj(d.stock)) kv.push(['stock', d.stock]);
        if (isObj(d.extras)) kv.push(['extras', d.extras]);
        if (isObj(d.prix)) kv.push(['prices', { items: d.prix.items || {} }]);
        if (isObj(d.depenses)) kv.push(['spend', { tickets: d.depenses.tickets || {} }]);
        if (isObj(d.prixMagasins)) kv.push(['storePrices', { items: d.prixMagasins.items || {}, d: d.prixMagasins.d || '' }]);
        if (isObj(d.produitsAjoutes)) kv.push(['catExtra', { items: d.produitsAjoutes.items || {} }]);
        if (cat) kv.push(['catalog', cat]);
        if (isObj(d.prixMeta)) kv.push(['priceMeta', d.prixMeta]);
        if (Array.isArray(d.sources)) kv.push(['sources', d.sources]);
        for (const [k, v] of kv) await db.kv.put({ key: k, value: v });
        if (recipes.length) await db.recipes.bulkPut(recipes);
        if (weeks.length) await db.weeks.bulkPut(weeks);
        if (checks.length) await db.checks.bulkPut(checks);
        if (weights.length) await db.weights.bulkPut(weights);
      });
    }
  };
}
