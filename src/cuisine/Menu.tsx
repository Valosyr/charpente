import React, { useState } from 'react';
import { Icon, Sheet, useToast, Empty } from '../core/ui';
import { eur, frLong, todayIso } from '../core/util';
import { MP } from './mp';
import { Art, RecipeSheet } from './Recettes';
import { CuisineData, curWeekId, saveWeek, shop } from './store';
import { pending } from '../journal/Journal';
import type { Tab } from '../App';

export function eventOf(w: any, i: number) { return (w.events || []).find((e: any) => e.meals.includes(i)); }
export function mealLabel(w: any, e: any, i: number) {
  if (!e) return '';
  const first = Math.min(...e.meals);
  if (e.kind === 'batch') return i === first && e.cookD === w.meals[i].d ? 'À cuisiner' : 'Préparé à l’avance';
  if (e.kind === 'double') return i === first ? 'À cuisiner, en double' : 'Restes de la veille';
  return 'À cuisiner';
}

export function composeWeek(c: CuisineData, weekId: string, salt?: string) {
  const prevId = MP.iso(MP.addDays(MP.parseISO(weekId), -7)), prev = c.weekMap[prevId];
  const keep = prev && prev.carry ? prev.carry : undefined;
  const w = MP.compose({ prefs: c.prefs, cat: c.cat, lists: c.lists, weekId, recipes: c.recipes, weeks: c.weeks, stock: c.stock, keep, salt });
  if (keep) w.carried = keep;
  return w;
}

function MealActions({ c, w, i, onClose, go }: { c: CuisineData; w: any; i: number; onClose: () => void; go: (t: Tab, s?: string) => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<'menu' | 'recette' | 'remplacer'>('menu');
  const e = eventOf(w, i), r = e && c.byId[e.rid], m = w.meals[i], out = MP.isOut(w, i);
  const k = w.events.indexOf(e);
  async function upd(fn: (x: any) => void, msg: string) { const x = JSON.parse(JSON.stringify(w)); fn(x); x.edited = true; await saveWeek(x); toast(msg); onClose(); }
  if (mode === 'recette' && r) return <RecipeSheet c={c} r={r} portions={Math.round(MP.effPortions(e, w))} subs={w.subs} onClose={onClose} onLog={() => { pending.meal = { moment: m.s === 'midi' ? 'Déjeuner' : 'Dîner', text: r.title }; onClose(); go('journal', 'repas'); }} />;
  if (mode === 'remplacer') {
    const opts = MP.replaceOptions({ prefs: c.prefs, cat: c.cat, lists: c.lists, recipes: c.recipes, weeks: c.weeks }, w, k).slice(0, 12);
    return <Sheet title="Remplacer par" onClose={onClose} tone="mandarine">
      {opts.length ? <div className="list">{opts.map((id: string) => { const x = c.byId[id]; return <button className="cell" key={id} onClick={() => upd(y => { y.events[k].rid = id; }, 'Recette remplacée')}><Art r={x} cat={c.cat} size={48} /><span className="grow">{x.title}<small>{x.time} min · ≈ {eur(MP.costPerPortion(x, c.cat))} / part</small></span></button>; })}</div>
        : <p className="muted">Aucune autre recette ne colle à tes réglages pour ce créneau.</p>}
    </Sheet>;
  }
  return (
    <Sheet title={frLong(m.date) + (m.s === 'midi' ? ', midi' : ', soir')} onClose={onClose} tone="mandarine">
      {r ? <button className="cell" style={{ background: 'var(--surface)', borderRadius: 26, marginBottom: 16 }} onClick={() => setMode('recette')}><Art r={r} cat={c.cat} size={64} /><span className="grow"><b>{r.title}</b><small>{mealLabel(w, e, i)} · {Math.round(MP.effPortions(e, w))} parts</small></span><span className="chev"><Icon n="next" /></span></button> : <p className="muted">Pas de recette sur ce repas.</p>}
      <div className="list">
        {r && <button className="cell" onClick={() => setMode('recette')}><span className="grow">Voir la recette et ses minuteurs</span></button>}
        {e && <button className="cell" onClick={() => setMode('remplacer')}><span className="grow">Remplacer la recette<small>Propositions adaptées à ta semaine</small></span></button>}
        <button className="cell" onClick={() => upd(y => { y.out = y.out || {}; if (out) { delete y.out[i]; if (y.keep) delete y.keep[i]; } else y.out[i] = { src: 'toi' }; }, out ? 'Repas remis au menu' : 'Noté : tu manges ailleurs')}><span className="grow">{out ? 'Finalement je mange à la maison' : 'Je mange ailleurs'}<small>Les quantités de courses s’ajustent</small></span></button>
        {r && !out && <button className="cell" onClick={() => upd(y => { y.carry = { ...(y.carry || {}), [r.id]: 1 }; y.out = y.out || {}; y.events[k].meals.forEach((j: number) => { if (w.meals[j].date >= todayIso()) y.out[j] = { src: 'toi' }; }); }, 'Recette reportée à la semaine suivante')}><span className="grow">Reporter à la semaine suivante</span></button>}
        {r && <button className="cell" onClick={() => { pending.meal = { moment: m.s === 'midi' ? 'Déjeuner' : 'Dîner', text: r.title }; onClose(); go('journal', 'repas'); }}><span className="grow">Noter ce repas dans le journal</span></button>}
      </div>
    </Sheet>
  );
}

export default function Menu({ c, go }: { c: CuisineData; go: (t: Tab, s?: string) => void }) {
  const toast = useToast();
  const cur = curWeekId(c.prefs.shopDay);
  const [off, setOff] = useState(0);
  const [act, setAct] = useState<number | null>(null);
  const weekId = MP.iso(MP.addDays(MP.parseISO(cur), 7 * off));
  const w = c.weekMap[weekId];
  const end = MP.addDays(MP.parseISO(weekId), 7);
  const nav = (
    <div className="spread" style={{ marginBottom: 12 }}>
      <button className="icon-btn" aria-label="Semaine précédente" onClick={() => setOff(off - 1)}><Icon n="back" /></button>
      <div style={{ textAlign: 'center' }}><b>{off === 0 ? 'Cette semaine' : off === 1 ? 'Semaine prochaine' : off < 0 ? 'Semaine passée' : 'Dans ' + off + ' semaines'}</b><div className="note">du {frLong(weekId).toLowerCase()} au {frLong(MP.iso(end)).toLowerCase()}</div></div>
      <button className="icon-btn" aria-label="Semaine suivante" disabled={off >= 2} onClick={() => setOff(off + 1)}><Icon n="next" /></button>
    </div>
  );
  async function compose(salt?: string) {
    if (!c.recipes.length) { toast('Ajoute ou importe des recettes d’abord'); return; }
    const nw = composeWeek(c, weekId, salt); await saveWeek(nw);
    toast(salt ? 'Nouveau menu proposé' : 'Menu prêt');
  }
  if (!w) return <>{nav}{c.recipes.length
    ? <Empty icon="cuisine" title="Pas encore de menu" action={off >= 0 ? 'Composer le menu' : undefined} onAction={() => compose()}>Le menu choisit tes recettes selon la saison, ton budget et ce qu’il te reste.</Empty>
    : <Empty icon="cuisine" title="Aucune recette pour l’instant">Importe la sauvegarde du planificateur depuis les réglages (roue dentée dans Aujourd’hui), ou ajoute tes recettes dans l’onglet Recettes.</Empty>}</>;

  const sh = shop(c, w), bud = c.prefs.budget || [70, 90];
  const days: Record<string, number[]> = {};
  w.meals.forEach((m: any, i: number) => { if (m.cov) (days[m.date] = days[m.date] || []).push(i); });
  async function lighten() {
    const costs = w.events.map((e: any, k: number) => ({ k, c: e.rid ? MP.costPerPortion(c.byId[e.rid], c.cat) * e.portions : 0 })).sort((a: any, b: any) => b.c - a.c);
    for (const x of costs.slice(0, 3)) {
      const opts = MP.replaceOptions({ prefs: c.prefs, cat: c.cat, lists: c.lists, recipes: c.recipes, weeks: c.weeks }, w, x.k).slice(0, 15)
        .map((id: string) => ({ id, c: MP.costPerPortion(c.byId[id], c.cat) * w.events[x.k].portions })).filter((o: any) => o.c < x.c - 1).sort((a: any, b: any) => a.c - b.c);
      if (opts.length) { const y = JSON.parse(JSON.stringify(w)); y.events[x.k].rid = opts[0].id; y.edited = true; await saveWeek(y); toast('Recette moins chère proposée : ' + c.byId[opts[0].id].title + ', environ ' + eur(x.c - opts[0].c) + ' de moins'); return; }
    }
    toast('Pas d’échange moins cher trouvé');
  }
  return <>
    {nav}
    <div className="grid2" style={{ marginBottom: 16 }}>
      <div className="kpi t"><span className="note">Courses estimées</span><b>{eur(sh.paid)}</b><span className="note">budget {bud[0]} à {bud[1]} €</span></div>
      <div className="kpi"><span className="note">Repas prévus</span><b>{w.meals.filter((m: any, i: number) => m.cov && !MP.isOut(w, i)).length}</b><span className="note">{w.portions} part{w.portions > 1 ? 's' : ''} par repas</span></div>
    </div>
    {sh.paid > bud[1] && <div className="card pastel"><p style={{ marginTop: 0 }}>L’estimation dépasse ton budget d’environ {eur(sh.paid - bud[1])}.</p><button className="btn soft wide" onClick={lighten}>Proposer un échange moins cher</button></div>}
    {Object.keys(days).sort().map(d => <div key={d} className={'day' + (d === todayIso() ? ' today' : '') + (d < todayIso() ? ' past' : '')}>
      <h3>{d === todayIso() ? 'Aujourd’hui' : frLong(d)}</h3>
      <div className="meals">{days[d].map(i => { const e = eventOf(w, i), r = e && c.byId[e.rid], out = MP.isOut(w, i), lab = out ? '' : mealLabel(w, e, i), cook = lab.startsWith('À cuisiner'); return (
        <button className={'meal-card' + (out ? ' out' : '')} key={i} onClick={() => setAct(i)}>
          <Art r={out ? null : r} cat={c.cat} size={64} />
          <span className="grow">
            <span className="slot">{w.meals[i].s === 'midi' ? 'Midi' : 'Soir'}</span>
            <b>{out ? 'Je mange ailleurs' : r ? r.title : 'Pas de recette trouvée'}</b>
            {lab && <span className={'badge' + (cook ? '' : ' plain')}>{lab}</span>}
          </span>
          <span className="chev"><Icon n="next" /></span></button>); })}</div>
    </div>)}
    {off >= 0 && <button className="btn wide" style={{ marginTop: 16 }} onClick={() => compose(String(Date.now()))}>Proposer un autre menu</button>}
    {w.stats && w.stats.relax > 0 && <p className="note">Certaines règles ont été assouplies faute d’assez de recettes compatibles ({w.stats.pool} recettes possibles).</p>}
    {act != null && <MealActions c={c} w={w} i={act} onClose={() => setAct(null)} go={go} />}
  </>;
}
