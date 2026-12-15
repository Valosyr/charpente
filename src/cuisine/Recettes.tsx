import React, { useMemo, useState } from 'react';
import { Chips, Icon, Sheet, useToast } from '../core/ui';
import { db, setKV, uid } from '../core/db';
import { startTimer } from '../core/timers';
import { eur } from '../core/util';
import { MP } from './mp';
import { artSvg } from './art';
import { AISLE_NAME, CuisineData, guessAisle } from './store';

export function Art({ r, cat, size = 56 }: { r: any; cat: any; size?: number }) {
  if (!r) return <span className="art-empty" style={{ width: size, height: size }} />;
  return <span style={{ display: 'block', width: size, height: size, flex: 'none' }} dangerouslySetInnerHTML={{ __html: artSvg(r, size, cat) }} />;
}
export const CATS: [string, string][] = [['viande', 'Viande'], ['poisson', 'Poisson'], ['vege', 'Végé']];
export const CUISINES: [string, string][] = [['fr', 'Française'], ['it', 'Italienne'], ['as', 'Asiatique'], ['mo', 'Monde']];
const PROTS: [string, string][] = [['volaille', 'Volaille'], ['boeuf', 'Bœuf'], ['porc', 'Porc'], ['saumon', 'Saumon'], ['poisson-blanc', 'Poisson blanc'], ['thon', 'Thon'], ['oeuf', 'Œuf'], ['lentilles', 'Lentilles'], ['pois-chiches', 'Pois chiches'], ['tofu', 'Tofu'], ['fromage', 'Fromage']];

/* Étape avec minuteurs repérés dans le texte */
function Step({ t, title }: { t: string; title: string }) {
  const sec = MP.stepTime(t);
  return <li>{t}{sec > 0 && <button className="tmr" onClick={() => startTimer(title.slice(0, 28) + ' · ' + MP.fmtDur(sec), sec)} aria-label={'Lancer un minuteur de ' + MP.fmtDur(sec)}>{MP.fmtDur(sec)}</button>}</li>;
}

export function RecipeSheet({ c, r, portions, subs, onClose, onLog, onEdit }: { c: CuisineData; r: any; portions?: number; subs?: any; onClose: () => void; onLog?: () => void; onEdit?: () => void }) {
  const toast = useToast();
  const [p, setP] = useState(portions || c.prefs.portions || 2);
  const rr = MP.applySubs(r, subs || {}, c.cat), f = p / (r.serves || 1);
  const nu = MP.nutriOf(r, c.cat), cpp = MP.costPerPortion(r, c.cat);
  const fav = !!c.lists.fav?.[r.id], never = !!c.lists.never?.[r.id];
  const setList = (k: 'fav' | 'never', on: boolean) => { const l = { fav: { ...(c.lists.fav || {}) }, never: { ...(c.lists.never || {}) } }; if (on) l[k][r.id] = 1; else delete l[k][r.id]; if (on) delete l[k === 'fav' ? 'never' : 'fav'][r.id]; setKV('lists', l); };
  return (
    <Sheet title={r.title} onClose={onClose} tone="mandarine">
      <div className="row" style={{ gap: 16, flexWrap: 'nowrap', marginBottom: 12 }}>
        <Art r={r} cat={c.cat} size={96} />
        <div className="grow">
          <div className="chips" style={{ gap: 6 }}>
            <span className="badge plain">{r.time ? r.time + ' min' : 'Durée libre'}</span>
            {cpp > 0 && <span className="badge plain">≈ {eur(cpp)} / part</span>}
            {nu.kcal > 0 && <span className="badge plain">{nu.kcal} kcal · {nu.p} g prot.</span>}
          </div>
          {r.source && <p className="note">{r.source}</p>}
        </div>
      </div>
      <div className="row" style={{ marginBottom: 8 }}>
        <button className="btn sm" aria-pressed={fav} onClick={() => setList('fav', !fav)}>{fav ? 'Favorite' : 'Mettre en favori'}</button>
        <button className="btn sm" onClick={() => { setList('never', !never); toast(never ? 'Recette remise dans les propositions' : 'Recette écartée des menus'); }}>{never ? 'Écartée des menus' : 'Ne plus proposer'}</button>
        {onEdit && <button className="btn sm" onClick={onEdit}>Modifier</button>}
      </div>
      <div className="spread"><h3>Ingrédients</h3>
        <div className="row" style={{ gap: 4 }}><button className="icon-btn" aria-label="Moins de portions" onClick={() => setP(Math.max(1, p - 1))}>−</button><span className="num" style={{ minWidth: 70, textAlign: 'center' }}>{p} part{p > 1 ? 's' : ''}</span><button className="icon-btn" aria-label="Plus de portions" onClick={() => setP(p + 1)}>+</button></div></div>
      <ul className="ing">{rr.ing.map((l: any, i: number) => { const x = MP.fmtLine(l, f, c.cat); return <li key={i}><span className="q">{x.qty}</span><span>{x.name}{x.opt ? ' (facultatif)' : ''}{l.was ? <small className="note"> · à la place de {l.was.toLowerCase()}</small> : null}</span></li>; })}</ul>
      <h3>Étapes</h3>
      {r.steps?.length ? <ol className="steps">{r.steps.map((s: string, i: number) => <Step key={i} t={s} title={r.title} />)}</ol> : <p className="muted">Pas d’étapes notées.</p>}
      {onLog && <button className="btn go wide" onClick={onLog}>Noter ce repas dans le journal</button>}
    </Sheet>
  );
}

/* Formulaire de recette manuelle */
export function RecipeForm({ c, edit, onClose }: { c: CuisineData; edit?: any; onClose: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(edit?.title || '');
  const [time, setTime] = useState(String(edit?.time || 30));
  const [serves, setServes] = useState(String(edit?.serves || 2));
  const [catg, setCatg] = useState(edit?.tags?.cat || 'viande');
  const [prot, setProt] = useState(edit?.tags?.prot || 'volaille');
  const [cu, setCu] = useState(edit?.tags?.cuisine || 'fr');
  const [keep, setKeep] = useState(edit?.tags?.keep ?? 1);
  const [ing, setIng] = useState<{ k: string; name: string; q: string; u: string }[]>(edit ? edit.ing.map((l: any) => ({ k: l.k, name: l.n || c.cat[l.k]?.n || l.k, q: String(l.q ?? ''), u: l.u || c.cat[l.k]?.u || 'g' })) : [{ k: '', name: '', q: '', u: 'g' }]);
  const [steps, setSteps] = useState((edit?.steps || []).join('\n'));
  const [kcal, setKcal] = useState(edit?.nutri?.kcal ? String(edit.nutri.kcal) : '');
  const [pr, setPr] = useState(edit?.nutri?.p ? String(edit.nutri.p) : '');
  const names = useMemo(() => Object.keys(c.cat).map(k => [k, c.cat[k].n] as [string, string]).sort((a, b) => a[1].localeCompare(b[1], 'fr')), [c.cat]);
  const byName = useMemo(() => Object.fromEntries(names.map(([k, n]) => [MP.norm(n), k])), [names]);
  async function save() {
    if (!title.trim()) { toast('Donne un titre à la recette'); return; }
    const extra = { items: { ...(c.catExtra?.items || {}) } }; let newProd = false;
    const lines = ing.filter(l => l.name.trim()).map(l => {
      let k = l.k && c.cat[l.k] && MP.norm(c.cat[l.k].n) === MP.norm(l.name) ? l.k : byName[MP.norm(l.name)];
      if (!k) { k = 'x-' + MP.norm(l.name).replace(/[^a-z0-9]+/g, '-').slice(0, 40); if (!c.cat[k] && !extra.items[k]) { extra.items[k] = { n: l.name.trim(), a: guessAisle(l.name), u: l.u === 'ml' || l.u === 'cl' || l.u === 'l' ? 'ml' : l.u === 'pc' ? 'pc' : 'g' }; newProd = true; } }
      return { k, n: l.name.trim(), q: parseFloat(l.q.replace(',', '.')) || 0, u: l.u };
    });
    if (!lines.length) { toast('Ajoute au moins un ingrédient'); return; }
    if (newProd) await setKV('catExtra', extra);
    const id = edit?.id || 'perso-' + uid();
    await db.recipes.put({ ...(edit || {}), id, title: title.trim(), source: edit?.source || 'Recette perso', time: +time || 30, serves: +serves || 2, ing: lines,
      steps: steps.split('\n').map((s: string) => s.trim()).filter(Boolean), tags: { ...(edit?.tags || {}), cat: catg, prot: catg === 'vege' && ['volaille', 'boeuf', 'porc', 'saumon', 'poisson-blanc', 'thon'].includes(prot) ? 'oeuf' : prot, cuisine: cu, keep, spice: edit?.tags?.spice || 0, equip: edit?.tags?.equip || [] },
      nutri: +kcal && +pr ? { kcal: +kcal, p: +pr, g: edit?.nutri?.g || 0, l: edit?.nutri?.l || 0 } : null, added: edit?.added || Date.now() });
    toast(edit ? 'Recette modifiée' : 'Recette ajoutée'); onClose();
  }
  return (
    <Sheet title={edit ? 'Modifier la recette' : 'Nouvelle recette'} onClose={onClose} tone="mandarine">
      <label className="field"><span>Titre</span><input value={title} onChange={e => setTitle(e.target.value)} /></label>
      <div className="grid2"><label className="field"><span>Temps total (min)</span><input inputMode="numeric" value={time} onChange={e => setTime(e.target.value)} /></label><label className="field"><span>Portions</span><input inputMode="numeric" value={serves} onChange={e => setServes(e.target.value)} /></label></div>
      <div className="field"><span>Catégorie</span><Chips items={CATS} value={catg} onChange={setCatg} /></div>
      <label className="field"><span>Protéine principale</span><select value={prot} onChange={e => setProt(e.target.value)}>{PROTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <div className="field"><span>Cuisine</span><Chips small items={CUISINES} value={cu} onChange={setCu} /></div>
      <div className="field"><span>Se garde</span><Chips small items={[[0, 'Le jour même'], [1, 'Jusqu’au lendemain'], [2, 'Deux jours ou plus']] as any} value={keep} onChange={setKeep} /></div>
      <h3>Ingrédients</h3>
      <datalist id="cat-names">{names.map(([k, n]) => <option key={k} value={n} />)}</datalist>
      {ing.map((l, i) => (
        <div className="row" key={i} style={{ marginBottom: 8, flexWrap: 'nowrap' }}>
          <input className="grow" list="cat-names" placeholder="Ingrédient" aria-label="Ingrédient" value={l.name} onChange={e => { const v = e.target.value, k = byName[MP.norm(v)]; const a = ing.slice(); a[i] = { ...l, name: v, k: k || '', u: k ? (c.cat[k].u === 'pc' ? 'pc' : c.cat[k].u) : l.u }; setIng(a); }} />
          <input style={{ width: 64 }} inputMode="decimal" placeholder="Qté" aria-label="Quantité" value={l.q} onChange={e => { const a = ing.slice(); a[i] = { ...l, q: e.target.value }; setIng(a); }} />
          <select style={{ width: 76 }} aria-label="Unité" value={l.u} onChange={e => { const a = ing.slice(); a[i] = { ...l, u: e.target.value }; setIng(a); }}>{['g', 'ml', 'pc', 'cs', 'cc', 'pincee', 'tranche', 'brin'].map(u => <option key={u} value={u}>{u === 'pc' ? 'pièce' : u === 'cs' ? 'c. s.' : u === 'cc' ? 'c. c.' : u === 'pincee' ? 'pincée' : u}</option>)}</select>
          <button className="icon-btn" aria-label="Retirer" onClick={() => setIng(ing.filter((_, k) => k !== i))}><Icon n="close" /></button>
        </div>))}
      <button className="btn soft wide" onClick={() => setIng([...ing, { k: '', name: '', q: '', u: 'g' }])}><Icon n="plus" />Ajouter un ingrédient</button>
      <label className="field" style={{ marginTop: 12 }}><span>Étapes, une par ligne</span><textarea value={steps} onChange={e => setSteps(e.target.value)} style={{ minHeight: 140 }} placeholder={'Faire revenir l’oignon 5 min\nAjouter…'} /></label>
      <p className="note">Une durée écrite dans une étape (« 12 min ») devient un minuteur.</p>
      <div className="grid2"><label className="field"><span>kcal par part (facultatif)</span><input inputMode="numeric" value={kcal} onChange={e => setKcal(e.target.value)} /></label><label className="field"><span>Protéines par part, en g</span><input inputMode="numeric" value={pr} onChange={e => setPr(e.target.value)} /></label></div>
      <button className="btn go big wide" onClick={save}>Enregistrer</button>
      {edit && <button className="btn danger wide" style={{ marginTop: 8 }} onClick={async () => { await db.recipes.delete(edit.id); toast('Recette supprimée', 'Annuler', () => db.recipes.put(edit)); onClose(); }}>Supprimer la recette</button>}
    </Sheet>
  );
}

export default function Recettes({ c }: { c: CuisineData }) {
  const [q, setQ] = useState('');
  const [fil, setFil] = useState<string>('tout');
  const [open, setOpen] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const list = useMemo(() => {
    const n = MP.norm(q);
    return c.recipes.filter(r => (!n || MP.norm(r.title).includes(n) || r.ing?.some((l: any) => MP.norm(l.n || c.cat[l.k]?.n || '').includes(n)))
      && (fil === 'tout' || (fil === 'fav' ? c.lists.fav?.[r.id] : fil === 'perso' ? String(r.id).startsWith('perso-') : r.tags?.cat === fil)))
      .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  }, [c.recipes, q, fil, c.lists]);
  return <>
    <div className="row" style={{ marginBottom: 12, flexWrap: 'nowrap' }}>
      <input className="grow" type="search" placeholder="Chercher une recette ou un ingrédient" aria-label="Chercher" value={q} onChange={e => setQ(e.target.value)} />
      <button className="icon-btn" aria-label="Nouvelle recette" onClick={() => setForm('new')}><Icon n="plus" /></button>
    </div>
    <div style={{ marginBottom: 12 }}><Chips small items={[['tout', 'Toutes'], ['fav', 'Favorites'], ...CATS, ['perso', 'Mes recettes']]} value={fil} onChange={setFil} /></div>
    <p className="note">{list.length} recette{list.length > 1 ? 's' : ''}</p>
    {list.length ? <div className="list">{list.slice(0, 120).map(r => (
      <button className="cell" key={r.id} onClick={() => setOpen(r)}>
        <Art r={r} cat={c.cat} size={48} />
        <span className="grow">{r.title}<small>{[r.time ? r.time + ' min' : '', c.lists.fav?.[r.id] ? 'favorite' : '', c.lists.never?.[r.id] ? 'écartée' : ''].filter(Boolean).join(' · ')}</small></span>
        <span className="chev"><Icon n="next" /></span></button>))}</div>
      : <div className="card pastel"><p style={{ margin: 0 }}>{c.recipes.length ? 'Aucune recette ne correspond.' : 'Pas encore de recettes. Importe la sauvegarde du planificateur depuis Réglages, ou ajoute ta première recette avec le bouton plus.'}</p></div>}
    {open && <RecipeSheet c={c} r={open} onClose={() => setOpen(null)} onEdit={() => { setForm(open); setOpen(null); }} />}
    {form && <RecipeForm c={c} edit={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
  </>;
}
export { AISLE_NAME };
