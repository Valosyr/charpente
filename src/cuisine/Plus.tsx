import React, { useMemo, useState } from 'react';
import { Chips, Icon, LineChart, Sheet, useToast } from '../core/ui';
import { useRows } from '../core/hooks';
import { db, setKV, uid } from '../core/db';
import { dec, eur, frDay, frLong, frShort, num, todayIso } from '../core/util';
import { MP } from './mp';
import { CUISINES } from './Recettes';
import { AISLE_NAME, CuisineData, GOALS, ORGS, curWeekId, nutriTargets, perKg, savePrefs, shop, unitLabel } from './store';

const set = (c: CuisineData, patch: any) => savePrefs({ ...c.prefs, ...patch });

/* ---------- Sèche : poids, objectifs, apports prévus ---------- */
export function useWeights() { return ((useRows('weights') || []) as any[]).slice().sort((a, b) => a.date.localeCompare(b.date)); }

function Seche({ c }: { c: CuisineData }) {
  const toast = useToast();
  const W = useWeights(), last = W[W.length - 1];
  const [w, setW] = useState('');
  const B = c.prefs.body || {};
  const T = nutriTargets(c, last?.v);
  const cw = curWeekId(c.prefs.shopDay);
  const days = useMemo(() => {
    const nb = MP.nutriByDate(c.weeks.filter(x => x.id === cw), c.byId, c.cat, c.prefs);
    return Object.keys(nb).sort().map(d => ({ d, ...nb[d] }));
  }, [c.weeks, c.byId, c.cat, c.prefs, cw]);
  const body = (k: string, v: any) => set(c, { body: { ...B, [k]: v } });
  async function addW() {
    const v = num(w); if (!(v > 25 && v < 300)) { toast('Indique un poids en kg, par exemple 78,4'); return; }
    await db.weights.put({ id: todayIso(), date: todayIso(), v: Math.round(v * 10) / 10 }); setW(''); toast('Poids noté');
  }
  return <>
    <div className="field"><span>Objectif</span><Chips items={GOALS} value={c.prefs.goal} onChange={g => set(c, { goal: g })} /></div>
    <p className="note">L’objectif oriente le choix des recettes : en sèche, plus de protéines et des plats plus légers.</p>
    <h3>Poids</h3>
    <div className="card">
      <div className="row" style={{ flexWrap: 'nowrap' }}><input className="grow" inputMode="decimal" placeholder={last ? 'Dernier : ' + dec(last.v) + ' kg' : 'Poids en kg'} aria-label="Poids du jour en kg" value={w} onChange={e => setW(e.target.value)} /><button className="btn go" onClick={addW}>Noter</button></div>
      <p className="note">Le matin, à jeun, même balance. Une fois par semaine suffit.</p>
      <LineChart pts={W.slice(-20).map(x => ({ date: x.date, v: x.v }))} color="var(--lagon-encre)" unit=" kg" />
      {W.length > 0 && <details><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>Toutes les pesées</summary>
        <div className="list">{W.slice().reverse().map(x => <div className="cell" key={x.id}><span className="grow">{frLong(x.date)}</span><b className="num">{dec(x.v)} kg</b><button className="icon-btn" aria-label="Supprimer" onClick={() => db.weights.delete(x.id)}><Icon n="trash" /></button></div>)}</div></details>}
    </div>
    <h3>Repères du jour</h3>
    <div className="grid2" style={{ marginBottom: 8 }}>
      <div className="kpi t"><span className="note">Énergie</span><b>{T.kcal || '–'}</b><span className="note">kcal par jour</span></div>
      <div className="kpi t"><span className="note">Protéines</span><b>{T.p || '–'}</b><span className="note">g par jour</span></div>
    </div>
    <p className="note">{T.calc ? `Calcul indicatif (Mifflin-St Jeor, ${T.calc.age} ans, ${dec(T.calc.w)} kg) : un déficit modéré et 2 g de protéines par kg. Ce ne sont que des repères.` : 'Renseigne ton profil ci-dessous pour un calcul indicatif, ou fixe tes repères à la main.'}</p>
    <details className="card"><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', fontWeight: 600, cursor: 'pointer' }}>Profil et repères</summary>
      <div className="grid2">
        <label className="field"><span>Taille (cm)</span><input inputMode="numeric" defaultValue={B.h || ''} onBlur={e => body('h', +e.target.value || undefined)} /></label>
        <label className="field"><span>Année de naissance</span><input inputMode="numeric" defaultValue={B.born || ''} onBlur={e => body('born', +e.target.value || undefined)} /></label>
        <label className="field"><span>Sexe (pour le calcul)</span><select value={B.sex || 'm'} onChange={e => body('sex', e.target.value)}><option value="m">Homme</option><option value="f">Femme</option></select></label>
        <label className="field"><span>Activité</span><select value={B.act || 1.5} onChange={e => body('act', +e.target.value)}><option value={1.3}>Plutôt assis</option><option value={1.5}>Modérée</option><option value={1.7}>Active</option><option value={1.9}>Très active</option></select></label>
        <label className="field"><span>Repère kcal à la main</span><input inputMode="numeric" placeholder="auto" defaultValue={c.prefs.nut?.kcal || ''} onBlur={e => set(c, { nut: { ...c.prefs.nut, kcal: +e.target.value || 0 } })} /></label>
        <label className="field"><span>Repère protéines (g)</span><input inputMode="numeric" placeholder="auto" defaultValue={c.prefs.nut?.p || ''} onBlur={e => set(c, { nut: { ...c.prefs.nut, p: +e.target.value || 0 } })} /></label>
      </div>
      <label className="field"><span>Ma part de chaque plat</span><select value={c.prefs.nut?.my || 1} onChange={e => set(c, { nut: { ...c.prefs.nut, my: +e.target.value } })}>{[0.75, 1, 1.25, 1.5, 2].map(v => <option key={v} value={v}>{dec(v, 2)} part{v > 1 ? 's' : ''}</option>)}</select></label>
    </details>
    <h3>Apports prévus cette semaine</h3>
    <p className="note">Midi et soir d’après le menu, hors petits-déjeuners et en-cas.</p>
    {days.length ? <div className="list">{days.map(x => <div className="cell" key={x.d} style={{ display: 'block' }}>
      <div className="spread"><b>{frLong(x.d)}</b><span className="note">{Math.round(x.kcal)} kcal · {Math.round(x.p)} g prot.{x.partial ? ' · estimation incomplète' : ''}</span></div>
      {T.kcal > 0 && <div className="meter" title="Énergie"><i style={{ width: Math.min(100, x.kcal / T.kcal * 100) + '%', background: 'var(--mandarine)' }} /></div>}
      {T.p > 0 && <div className="meter" title="Protéines"><i style={{ width: Math.min(100, x.p / T.p * 100) + '%', background: 'var(--menthe)' }} /></div>}
      <small className="note">{x.items.map((i: any) => i.title).join(' · ')}</small></div>)}</div>
      : <p className="muted">Pas de menu cette semaine, ou recettes sans valeurs nutritionnelles.</p>}
    {days.length > 0 && <p className="note">{T.kcal > 0 ? 'Barre orange : énergie des repas prévus face à ton repère. Barre verte : protéines. ' : ''}« Estimation incomplète » : certains ingrédients n’ont pas de valeurs nutritionnelles, le total réel est un peu plus haut.</p>}
  </>;
}

/* ---------- Prix U et Carrefour ---------- */
function PriceSheet({ c, k, onClose }: { c: CuisineData; k: string; onClose: () => void }) {
  const it = c.cat[k], o = c.storePrices?.items?.[k] || {};
  const base = it.u === 'ml' ? 'ml' : it.u === 'pc' ? 'pièces' : 'g';
  const [v, setV] = useState<any>({ u: { p: o.u?.p ?? '', q: o.u?.q ?? '' }, carrefour: { p: o.carrefour?.p ?? '', q: o.carrefour?.q ?? '' } });
  async function save() {
    const sp = JSON.parse(JSON.stringify(c.storePrices || { items: {} })); sp.items = sp.items || {}; const r: any = {};
    (['u', 'carrefour'] as const).forEach(s => { const p = num(v[s].p), q = num(v[s].q); if (p > 0 && q > 0) r[s] = { p, q, e: Math.round((it.u === 'pc' ? p / q : p / q * 1000) * 1000) / 1000, d: todayIso(), n: '' }; });
    if (Object.keys(r).length) sp.items[k] = r; else delete sp.items[k];
    sp.d = todayIso(); await setKV('storePrices', sp); onClose();
  }
  const row = (s: 'u' | 'carrefour', name: string) => { const p = num(v[s].p), q = num(v[s].q), e = p > 0 && q > 0 ? (it.u === 'pc' ? p / q : p / q * 1000) : 0; return (
    <div className="card" key={s}><h3>{name}</h3><div className="grid2">
      <label className="field"><span>Prix du paquet (€)</span><input inputMode="decimal" value={v[s].p} onChange={ev => setV({ ...v, [s]: { ...v[s], p: ev.target.value } })} /></label>
      <label className="field"><span>Contenu ({base})</span><input inputMode="decimal" value={v[s].q} onChange={ev => setV({ ...v, [s]: { ...v[s], q: ev.target.value } })} /></label></div>
      {e > 0 && <p className="note" style={{ margin: 0 }}>Soit {eur(e)} {it.u === 'pc' ? 'la pièce' : it.u === 'ml' ? 'le litre' : 'le kilo'}</p>}</div>); };
  return <Sheet title={it.n} onClose={onClose} tone="mandarine">
    <p className="note" style={{ marginTop: 0 }}>Relève le prix sur l’étiquette en rayon. Le moins cher sert à estimer tes courses.</p>
    {row('u', 'Magasin U')}{row('carrefour', 'Carrefour')}
    <button className="btn go big wide" onClick={save}>Enregistrer</button>
  </Sheet>;
}

function Prix({ c }: { c: CuisineData }) {
  const [q, setQ] = useState(''), [k, setK] = useState<string | null>(null), [onlySet, setOnlySet] = useState(false);
  const used = useMemo(() => { const s = new Set<string>(); c.recipes.forEach(r => r.ing?.forEach((l: any) => s.add(l.k))); return s; }, [c.recipes]);
  const list = Object.keys(c.cat).filter(x => !c.cat[x].p && (used.has(x) || c.storePrices?.items?.[x]) && (!onlySet || c.storePrices?.items?.[x]) && (!q || MP.norm(c.cat[x].n).includes(MP.norm(q)))).sort((a, b) => c.cat[a].n.localeCompare(c.cat[b].n, 'fr'));
  let cu = 0, cc = 0; Object.values<any>(c.storePrices?.items || {}).forEach(o => { if (o.u && o.carrefour) { if (o.u.e < o.carrefour.e) cu++; else if (o.carrefour.e < o.u.e) cc++; } });
  return <>
    <div className="field"><span>Prix utilisé pour les estimations</span><Chips items={[['min', 'Le moins cher'], ['u', 'U'], ['carrefour', 'Carrefour']]} value={c.prefs.priceStore || 'min'} onChange={v => set(c, { priceStore: v })} /></div>
    {(cu + cc) > 0 && <div className="card pastel"><p style={{ margin: 0 }}>Sur les produits relevés dans les deux magasins : U est moins cher pour {cu}, Carrefour pour {cc}.</p></div>}
    <div className="row" style={{ marginBottom: 8, flexWrap: 'nowrap' }}><input className="grow" type="search" placeholder="Chercher un produit" aria-label="Chercher un produit" value={q} onChange={e => setQ(e.target.value)} /><button className="btn sm" aria-pressed={onlySet} onClick={() => setOnlySet(!onlySet)}>{onlySet ? 'Tous' : 'Relevés'}</button></div>
    {list.length ? <div className="list">{list.slice(0, 150).map(x => { const it = c.cat[x], o = c.storePrices?.items?.[x], best = it.e ? perKg(it, it.e) : null; return (
      <button className="cell" key={x} onClick={() => setK(x)}><span className="grow">{it.n}<small>{AISLE_NAME[it.a] || ''}{o ? ' · ' + ['u', 'carrefour'].filter(s => o[s]).map(s => (s === 'u' ? 'U ' : 'Carrefour ') + eur(perKg(it, o[s].e) ?? o[s].e)).join(' · ') : ' · pas encore relevé'}</small></span>
        {best != null && <span className="price-tag">{eur(best)}<small className="note" style={{ display: 'block', textAlign: 'right' }}>{unitLabel(it)}</small></span>}</button>); })}</div>
      : <p className="muted">{Object.keys(c.cat).length ? 'Aucun produit ne correspond.' : 'Le catalogue de produits arrive avec la sauvegarde du planificateur.'}</p>}
    {k && <PriceSheet c={c} k={k} onClose={() => setK(null)} />}
  </>;
}

/* ---------- Stock et placard ---------- */
function Stock({ c }: { c: CuisineData }) {
  const st = c.stock || { items: {}, pantry: {} };
  const keys = Object.keys(st.items || {}).filter(k => st.items[k]?.q > 0 && c.cat[k]).sort((a, b) => c.cat[a].n.localeCompare(c.cat[b].n, 'fr'));
  const pantry = useMemo(() => { const s = new Set<string>(); c.recipes.forEach(r => r.ing?.forEach((l: any) => { if (c.cat[l.k]?.p) s.add(l.k); })); return [...s].sort((a, b) => c.cat[a].n.localeCompare(c.cat[b].n, 'fr')); }, [c.recipes, c.cat]);
  const upd = (fn: (s: any) => void) => { const s = JSON.parse(JSON.stringify(st)); s.items = s.items || {}; s.pantry = s.pantry || {}; fn(s); return setKV('stock', s); };
  const next: Record<string, string> = { ok: 'low', low: 'none', none: 'ok' }, lab: Record<string, string> = { ok: 'En stock', low: 'Presque fini', none: 'À racheter' };
  return <>
    <p className="muted" style={{ marginTop: 0 }}>À la fin de chaque semaine, ce que tu as acheté en trop part ici, et le menu suivant en tient compte.</p>
    <h3>Frigo et réserves</h3>
    {keys.length ? <div className="list">{keys.map(k => { const s = st.items[k], old = s.exp && s.exp < todayIso(); return (
      <div className="cell" key={k}><span className="grow">{c.cat[k].n}<small>{MP.fmtAmount(c.cat[k], s.q)}{s.exp ? (old ? ' · à vérifier, depuis le ' + frShort(s.exp) : ' · à utiliser avant le ' + frShort(s.exp)) : ''}</small></span>
        <button className="icon-btn" aria-label={'Retirer ' + c.cat[k].n} onClick={() => upd(x => { delete x.items[k]; })}><Icon n="trash" /></button></div>); })}</div> : <p className="muted">Rien en stock pour l’instant.</p>}
    {pantry.length > 0 && <><h3>Placard</h3><p className="note">Touche un produit pour changer son état.</p>
      <div className="list">{pantry.map(k => { const s = st.pantry?.[k] || 'ok'; return <button className="cell" key={k} onClick={() => upd(x => { x.pantry[k] = next[s]; })}><span className="grow">{c.cat[k].n}</span><span className={'badge' + (s === 'ok' ? ' plain' : '')}>{lab[s]}</span></button>; })}</div></>}
  </>;
}

/* ---------- Budget et tickets ---------- */
function Budget({ c }: { c: CuisineData }) {
  const [t, setT] = useState(''), [store, setStore] = useState('U'), [date, setDate] = useState(todayIso());
  const bud = c.prefs.budget || [70, 90];
  const tickets = Object.entries<any>(c.spend?.tickets || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.date.localeCompare(a.date));
  const weeks = c.weeks.slice().sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);
  async function add() {
    const v = num(t); if (!(v > 0)) return;
    const s = JSON.parse(JSON.stringify(c.spend || {})); s.tickets = s.tickets || {};
    s.tickets['t' + uid()] = { date, store, total: Math.round(v * 100) / 100, week: curWeekId(c.prefs.shopDay, MP.parseISO(date)) };
    await setKV('spend', s); setT('');
  }
  return <>
    <div className="grid2"><label className="field"><span>Budget mini par semaine (€)</span><input inputMode="numeric" defaultValue={bud[0]} onBlur={e => set(c, { budget: [+e.target.value || 0, bud[1]] })} /></label><label className="field"><span>Budget maxi (€)</span><input inputMode="numeric" defaultValue={bud[1]} onBlur={e => set(c, { budget: [bud[0], +e.target.value || bud[1]] })} /></label></div>
    <h3>Noter un ticket</h3>
    <div className="card"><div className="grid2"><label className="field"><span>Montant (€)</span><input inputMode="decimal" value={t} onChange={e => setT(e.target.value)} /></label><label className="field"><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label></div>
      <Chips small items={[['U', 'U'], ['Carrefour', 'Carrefour'], ['Autre', 'Autre']]} value={store} onChange={setStore} />
      <button className="btn go wide" style={{ marginTop: 12 }} onClick={add}>Ajouter le ticket</button></div>
    <h3>Semaine par semaine</h3>
    {weeks.length ? <div className="list">{weeks.map(w => { const est = shop(c, w).paid, real = tickets.filter(x => x.week === w.id).reduce((s, x) => s + (+x.total || 0), 0); return (
      <div className="cell" key={w.id}><span className="grow">Semaine du {frDay(w.id)}<small>Estimé {eur(est)}{real ? ' · dépensé ' + eur(real) : ''}</small></span>
        {real > 0 && <span className={'badge' + (real <= bud[1] ? '' : ' plain')}>{real <= bud[1] ? 'Dans le budget' : 'Au-dessus'}</span>}</div>); })}</div> : <p className="muted">Pas encore de semaine planifiée.</p>}
    {tickets.length > 0 && <details><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>Tous les tickets ({tickets.length})</summary>
      <div className="list">{tickets.map(x => <div className="cell" key={x.id}><span className="grow">{frLong(x.date)}<small>{x.store || ''}</small></span><b className="num">{eur(x.total)}</b><button className="icon-btn" aria-label="Supprimer le ticket" onClick={async () => { const s = JSON.parse(JSON.stringify(c.spend)); delete s.tickets[x.id]; await setKV('spend', s); }}><Icon n="trash" /></button></div>)}</div></details>}
  </>;
}

/* ---------- Réglages du menu ---------- */
function Reglages({ c }: { c: CuisineData }) {
  const P = c.prefs, m = P.meals || {};
  const EXCL: [string, string][] = [['chou-fleur', 'Chou-fleur'], ['betterave', 'Betterave'], ['endive', 'Endive'], ['fruits-de-mer', 'Fruits de mer'], ['abats', 'Abats'], ['fromage-fort', 'Fromages forts'], ['porc', 'Porc'], ['champignons', 'Champignons'], ['poivron', 'Poivron']];
  const DOW: [number, string][] = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']];
  return <>
    <h3>Repas à prévoir</h3>
    <div className="list">{([['wdLunch', 'Midi en semaine'], ['wdDinner', 'Soir en semaine'], ['weLunch', 'Midi le week-end'], ['weDinner', 'Soir le week-end']] as [string, string][]).map(([k, l]) =>
      <label className="cell" key={k}><span className="grow">{l}</span><input type="checkbox" checked={!!m[k]} onChange={e => set(c, { meals: { ...m, [k]: e.target.checked } })} /></label>)}</div>
    <div className="grid2">
      <label className="field"><span>Portions par repas</span><select value={P.portions} onChange={e => set(c, { portions: +e.target.value })}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
      <label className="field"><span>Jour des courses</span><select value={P.shopDay} onChange={e => set(c, { shopDay: +e.target.value })}>{DOW.map(([n, l]) => <option key={n} value={n}>{l}</option>)}</select></label>
      <label className="field"><span>Temps maxi par recette</span><select value={P.maxTime} onChange={e => set(c, { maxTime: +e.target.value })}>{[20, 30, 45, 60, 90].map(n => <option key={n} value={n}>{n} min</option>)}</select></label>
      <label className="field"><span>Piquant</span><select value={P.spice} onChange={e => set(c, { spice: +e.target.value })}><option value={0}>Pas du tout</option><option value={1}>Léger</option><option value={2}>Moyen</option><option value={3}>J’aime bien</option></select></label>
    </div>
    <div className="field"><span>Organisation</span><Chips items={ORGS} value={P.org} onChange={v => set(c, { org: v })} /></div>
    <p className="note">Mixte : batch le dimanche soir pour deux midis, et des restes du soir le lendemain midi en milieu de semaine.</p>
    <div className="field"><span>Équipement</span><Chips small items={[['airfryer', 'Air fryer'], ['mixeur', 'Mixeur'], ['four', 'Four'], ['cookeo', 'Cookeo']]} value={Object.keys(P.equip || {}).filter(k => P.equip[k])} onChange={k => set(c, { equip: { ...P.equip, [k]: !P.equip?.[k] } })} /></div>
    <div className="field"><span>Cuisines</span><Chips small items={CUISINES} value={Object.keys(P.cuisines || {}).filter(k => P.cuisines[k])} onChange={k => set(c, { cuisines: { ...P.cuisines, [k]: !P.cuisines?.[k] } })} /></div>
    <div className="field"><span>Répartition viande, poisson, végé (%)</span>
      <div className="grid3">{['Viande', 'Poisson', 'Végé'].map((l, i) => <input key={l} aria-label={l} inputMode="numeric" defaultValue={P.split[i]} onBlur={e => { const s = P.split.slice(); s[i] = +e.target.value || 0; set(c, { split: s }); }} />)}</div></div>
    <div className="field"><span>À éviter</span><Chips small items={EXCL} value={P.excl || []} onChange={k => set(c, { excl: (P.excl || []).includes(k) ? P.excl.filter((x: string) => x !== k) : [...(P.excl || []), k] })} /></div>
    <label className="field"><span>Autres mots à éviter, séparés par des virgules</span><input defaultValue={(P.exclText || []).join(', ')} onBlur={e => set(c, { exclText: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></label>
    <label className="cell" style={{ background: 'var(--surface)', borderRadius: 16 }}><span className="grow">Parmesan et feta acceptés</span><input type="checkbox" checked={P.parmFeta !== false} onChange={e => set(c, { parmFeta: e.target.checked })} /></label>
  </>;
}

const SECTIONS: [string, string, string][] = [['seche', 'Sèche', 'Poids, repères et apports prévus'], ['prix', 'Prix U et Carrefour', 'Relevés en rayon, prix au kilo'], ['stock', 'Stock et placard', 'Ce qui reste d’une semaine à l’autre'], ['budget', 'Budget', 'Tickets et estimation par semaine'], ['reglages', 'Réglages du menu', 'Repas, portions, goûts, organisation']];
export default function Plus({ c }: { c: CuisineData }) {
  const [s, setS] = useState<string | null>(null);
  const sec = SECTIONS.find(x => x[0] === s);
  return <>
    <div className="list">{SECTIONS.map(([k, t, d]) => <button className="cell" key={k} onClick={() => setS(k)}><span className="grow"><b style={{ fontWeight: 600 }}>{t}</b><small>{d}</small></span><span className="chev"><Icon n="next" /></span></button>)}</div>
    {sec && <Sheet title={sec[1]} onClose={() => setS(null)} tone="mandarine">
      {s === 'seche' && <Seche c={c} />}{s === 'prix' && <Prix c={c} />}{s === 'stock' && <Stock c={c} />}{s === 'budget' && <Budget c={c} />}{s === 'reglages' && <Reglages c={c} />}
    </Sheet>}
  </>;
}
