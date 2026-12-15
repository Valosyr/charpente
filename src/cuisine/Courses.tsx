import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Chips, Icon, Seg, Sheet, useToast } from '../core/ui';
import { db, setKV, uid } from '../core/db';
import { eur, todayIso } from '../core/util';
import { MP } from './mp';
import { AISLE_COLOR, AISLE_NAME, CuisineData, curWeekId, guessAisle, perKg, saveWeek, shop, unitLabel } from './store';

const CK = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

export function StorePrices({ it, k, sp }: { it: any; k: string; sp: any }) {
  const o = sp?.items?.[k]; if (!o) return null;
  const rows = (['u', 'carrefour'] as const).filter(s => o[s] && o[s].e > 0).map(s => ({ s, e: o[s].e, kg: perKg(it, o[s].e) }));
  if (!rows.length) return null;
  const min = Math.min(...rows.map(r => r.e));
  return <div className="row" style={{ gap: 6 }}>{rows.map(r => <span key={r.s} className={'badge' + (r.e === min && rows.length > 1 ? '' : ' plain')}>{r.s === 'u' ? 'U' : 'Carrefour'} {r.kg != null ? eur(r.kg) + ' ' + unitLabel(it).replace('€', '').trim() : eur(r.e)}{r.e === min && rows.length > 1 ? ' · moins cher' : ''}</span>)}</div>;
}

function ItemSheet({ c, w, x, onClose }: { c: CuisineData; w: any; x: any; onClose: () => void }) {
  const toast = useToast();
  const it = c.cat[x.k] || {};
  const subs = x.extra ? [] : MP.subOptions(x.fromK?.[0] || x.k, c.cat).filter((k: string) => k !== x.k);
  async function upd(fn: (y: any) => void, msg: string) { const y = JSON.parse(JSON.stringify(w)); fn(y); await saveWeek(y); toast(msg); onClose(); }
  async function have() {
    const st = JSON.parse(JSON.stringify(c.stock)); st.items = st.items || {}; st.pantry = st.pantry || {};
    if (x.pantry) st.pantry[x.k] = 'ok'; else st.items[x.k] = { q: Math.round(x.need * 100) / 100, d: todayIso(), exp: it.f ? MP.iso(MP.addDays(new Date(), 4)) : null };
    await setKV('stock', st); toast('Noté dans ton stock'); onClose();
  }
  return (
    <Sheet title={x.label} onClose={onClose} tone="mandarine">
      {!x.extra && <p style={{ marginTop: 0 }}>Il te faut {x.needTxt}{x.haveTxt ? ', tu as déjà ' + x.haveTxt : ''}. À acheter : {x.buy.text || 'rien'}.</p>}
      {x.extra && <p style={{ marginTop: 0 }}>Ajouté à la main{x.extra.rec ? ', chaque ' + (x.extra.rec === 2 ? 'quinzaine' : 'semaine') : ''}.</p>}
      {x.rs?.length > 0 && <p className="note">Pour : {x.rs.join(', ')}</p>}
      {x.from?.length > 0 && <p className="note">Remplace : {x.from.join(', ').toLowerCase()}</p>}
      <StorePrices it={it} k={x.k} sp={c.storePrices} />
      <div className="list" style={{ marginTop: 12 }}>
        {!x.extra && <button className="cell" onClick={have}><span className="grow">J’en ai déjà<small>Le retirer de la liste et le noter dans le stock</small></span></button>}
        {!x.extra && !x.pantry && <button className="cell" onClick={() => upd(y => { y.skip = y.skip || {}; if (x.skipped) delete y.skip[x.k]; else y.skip[x.k] = 1; }, x.skipped ? 'Remis sur la liste' : 'Retiré pour cette semaine')}><span className="grow">{x.skipped ? 'Finalement j’en prends' : 'Je m’en passe cette semaine'}</span></button>}
        {x.from?.length > 0 && <button className="cell" onClick={() => upd(y => { x.fromK.forEach((f: string) => { delete y.subs[f]; }); }, 'Ingrédient d’origine remis')}><span className="grow">Revenir à l’ingrédient d’origine</span></button>}
        {x.extra && <button className="cell" onClick={async () => { const e = JSON.parse(JSON.stringify(c.extras)); if (x.extra.rec) { e.items[x.extra.id].skip = { ...(e.items[x.extra.id].skip || {}), [w.id]: 1 }; } else delete e.items[x.extra.id]; await setKV('extras', e); toast('Retiré'); onClose(); }}><span className="grow">Retirer {x.extra.rec ? 'pour cette semaine' : 'de la liste'}</span></button>}
        {x.extra?.rec && <button className="cell" onClick={async () => { const e = JSON.parse(JSON.stringify(c.extras)); delete e.items[x.extra.id]; await setKV('extras', e); toast('Article récurrent supprimé'); onClose(); }}><span className="grow">Ne plus l’ajouter chaque semaine</span></button>}
      </div>
      {subs.length > 0 && !x.pantry && <><h3>Remplacer par</h3><Chips small items={subs.map((k: string) => [k, c.cat[k].n] as [string, string])} value="" onChange={k => upd(y => { y.subs = y.subs || {}; y.subs[x.fromK?.[0] || x.k] = k; }, 'Remplacé par ' + c.cat[k].n.toLowerCase())} /></>}
    </Sheet>
  );
}

function AddExtra({ c, weekId, onClose }: { c: CuisineData; weekId: string; onClose: () => void }) {
  const [n, setN] = useState(''), [q, setQ] = useState(''), [p, setP] = useState(''), [rec, setRec] = useState(0);
  async function save() {
    if (!n.trim()) return;
    const e = JSON.parse(JSON.stringify(c.extras || { items: {} })); e.items = e.items || {};
    e.items['x' + uid()] = { n: n.trim(), q: q.trim(), p: parseFloat(p.replace(',', '.')) || 0, a: guessAisle(n), week: rec ? undefined : weekId, rec: rec || undefined, start: rec ? weekId : undefined };
    await setKV('extras', e); onClose();
  }
  return <Sheet title="Ajouter un article" onClose={onClose} tone="mandarine">
    <label className="field"><span>Article</span><input autoFocus value={n} onChange={e => setN(e.target.value)} placeholder="Lessive, café, fruits…" /></label>
    <div className="grid2"><label className="field"><span>Quantité (facultatif)</span><input value={q} onChange={e => setQ(e.target.value)} /></label><label className="field"><span>Prix estimé en €</span><input inputMode="decimal" value={p} onChange={e => setP(e.target.value)} /></label></div>
    <div className="field"><span>Fréquence</span><Chips items={[[0, 'Cette semaine'], [1, 'Chaque semaine'], [2, 'Une semaine sur deux']] as any} value={rec} onChange={setRec} /></div>
    <button className="btn go big wide" onClick={save}>Ajouter</button>
  </Sheet>;
}

export default function Courses({ c }: { c: CuisineData }) {
  const cur = curWeekId(c.prefs.shopDay);
  const [off, setOff] = useState(0);
  const weekId = MP.iso(MP.addDays(MP.parseISO(cur), 7 * off));
  const w = c.weekMap[weekId];
  const ckRow = useLiveQuery(() => db.checks.get(weekId), [weekId]);
  const checks = (ckRow && ckRow.items) || {};
  const [mode, setMode] = useState<'liste' | 'magasin'>('liste');
  const [hide, setHide] = useState(false);
  const [item, setItem] = useState<any>(null);
  const [add, setAdd] = useState(false);
  const toggle = (k: string) => db.checks.put({ id: weekId, items: { ...checks, [k]: !checks[k] } });
  const nav = <div className="spread" style={{ marginBottom: 12 }}>
    <button className="icon-btn" aria-label="Semaine précédente" onClick={() => setOff(off - 1)}><Icon n="back" /></button>
    <b>{off === 0 ? 'Courses de cette semaine' : off === 1 ? 'Semaine prochaine' : off < 0 ? 'Semaine passée' : 'Dans ' + off + ' semaines'}</b>
    <button className="icon-btn" aria-label="Semaine suivante" disabled={off >= 2} onClick={() => setOff(off + 1)}><Icon n="next" /></button></div>;
  if (!w) return <>{nav}<div className="card pastel"><p style={{ margin: 0 }}>Compose d’abord le menu de cette semaine dans l’onglet Menu : la liste se fait toute seule.</p></div></>;
  const sh = shop(c, w);
  const order: string[] = (c.prefs.aisles && c.prefs.aisles.length ? c.prefs.aisles : MP.AISLES.map((a: any) => a[0]));
  const items = sh.items.filter((x: any) => !x.pantry && !x.covered && !x.skipped && !x.opt);
  const pantry = sh.items.filter((x: any) => x.pantry && x.status !== 'ok');
  const others = sh.items.filter((x: any) => (x.covered || x.skipped || x.opt || (x.pantry && x.status === 'ok')));
  const groups: [string, any[]][] = [];
  [...order, ...Object.keys(AISLE_NAME).filter(a => !order.includes(a))].forEach(a => { const l = items.filter((x: any) => x.aisle === a && !(hide && checks[x.k])); if (l.length) groups.push([a, l]); });
  const nDone = items.filter((x: any) => checks[x.k]).length, paidDone = items.filter((x: any) => checks[x.k]).reduce((s: number, x: any) => s + x.paid, 0);
  const store = mode === 'magasin';
  return <>
    {nav}
    <Seg items={[['liste', 'Liste'], ['magasin', 'Mode magasin']]} value={mode} onChange={setMode} />
    <div className="grid2" style={{ marginBottom: 12 }}>
      <div className="kpi t"><span className="note">Dans le panier</span><b>{nDone} / {items.length}</b><span className="note">articles</span></div>
      <div className="kpi"><span className="note">Estimation</span><b>{eur(sh.paid)}</b><span className="note">{eur(paidDone)} déjà coché</span></div>
    </div>
    <div className="row" style={{ marginBottom: 8 }}>
      <button className="btn sm" aria-pressed={hide} onClick={() => setHide(!hide)}>{hide ? 'Afficher les articles cochés' : 'Masquer les articles cochés'}</button>
      {!store && <button className="btn sm soft" onClick={() => setAdd(true)}><Icon n="plus" />Ajouter un article</button>}
    </div>
    <div className={store ? 'store' : ''}>
      {groups.map(([a, l]) => <div key={a}>
        <div className="aisle-h"><span className="dot" style={{ background: AISLE_COLOR[a] }} />{AISLE_NAME[a] || a}</div>
        <div className="list">{l.map((x: any) => { const on = !!checks[x.k], it = c.cat[x.k] || {}; return (
          <div key={x.k} className={'cell item' + (on ? ' done' : '')}>
            <button className="ck" style={{ border: undefined, background: undefined, cursor: 'pointer', padding: 0 }} role="checkbox" aria-checked={on} aria-label={x.label} onClick={() => toggle(x.k)}>{CK}</button>
            <button className="grow" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0, cursor: 'pointer', minHeight: 44 }} onClick={() => store ? toggle(x.k) : setItem(x)}>
              <b style={{ fontWeight: 600 }}>{x.label}</b><small>{x.buy.text}{!store && x.rs?.length ? ' · ' + x.rs.length + ' recette' + (x.rs.length > 1 ? 's' : '') : ''}</small>
              {!store && c.storePrices?.items?.[x.k] && <StorePrices it={it} k={x.k} sp={c.storePrices} />}
            </button>
            {x.paid > 0 && <span className="price-tag note">{eur(x.paid)}</span>}
          </div>); })}</div>
      </div>)}
      {!groups.length && <div className="card pastel"><p style={{ margin: 0 }}>{items.length ? 'Tout est coché. Bonnes courses.' : 'Rien à acheter cette semaine.'}</p></div>}
    </div>
    {!store && pantry.length > 0 && <><h3>Placard à vérifier</h3><div className="list">{pantry.map((x: any) => <button key={x.k} className="cell" onClick={() => setItem(x)}><span className="grow">{x.label}<small>{x.buy.text}</small></span></button>)}</div></>}
    {!store && others.length > 0 && <details><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', fontWeight: 600, cursor: 'pointer' }}>Déjà couvert ou facultatif ({others.length})</summary>
      <div className="list">{others.map((x: any) => <button key={x.k} className="cell" onClick={() => setItem(x)}><span className="grow">{x.label}<small>{x.skipped ? 'tu t’en passes' : x.opt ? 'facultatif' : x.buy.text}</small></span></button>)}</div></details>}
    {item && <ItemSheet c={c} w={w} x={item} onClose={() => setItem(null)} />}
    {add && <AddExtra c={c} weekId={weekId} onClose={() => setAdd(false)} />}
  </>;
}
