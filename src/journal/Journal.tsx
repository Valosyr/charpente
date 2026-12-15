import React, { useEffect, useMemo, useState } from 'react';
import { Icon, Seg } from '../core/ui';
import { useRows } from '../core/hooks';
import { addDays, frLong, iso, MONTHS, parse, todayIso } from '../core/util';
import { FAM, FAM_COLOR } from './rose';
import { Emotion, Entry, Meal, Note, famColor, famName, merge, HUNGER, FULL } from './data';
import { EmotionSheet, MealSheet, NoteSheet } from './Entries';
import Bilan from './Bilan';
import type { Tab } from '../App';

/* Pré-remplissage d'un repas depuis Aujourd'hui */
export const pending: { meal: { moment?: string; text?: string } | null } = { meal: null };

export function EntryCell({ e, onOpen }: { e: Entry; onOpen: (e: Entry) => void }) {
  const r = e.row;
  let title = '', sub = '', color = 'var(--lilas)';
  if (e.kind === 'emotion') { title = r.ter || r.sec || famName(r.fam); sub = famName(r.fam) + ' · intensité ' + r.int + ' sur 5' + (r.note ? ' · ' + r.note : ''); color = famColor(r.fam); }
  if (e.kind === 'meal') { title = r.moment + ' · ' + r.text; sub = [r.hunger ? 'faim : ' + HUNGER[r.hunger - 1].toLowerCase() : '', r.full ? 'après : ' + FULL[r.full - 1].toLowerCase() : '', r.emo ? famName(r.emo).toLowerCase() : ''].filter(Boolean).join(' · ') || 'Repas noté'; color = 'var(--mandarine)'; }
  if (e.kind === 'note') { title = r.text.split('\n')[0].slice(0, 80); sub = 'Note' + (r.emo ? ' · ' + famName(r.emo).toLowerCase() : ''); color = r.emo ? famColor(r.emo) : 'var(--lilas)'; }
  return (
    <button className="cell" onClick={() => onOpen(e)}>
      <span className="dot" style={{ background: color, width: 12, height: 12 }} />
      <span className="grow"><span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{title}</span><small>{e.time ? e.time + ' · ' : ''}{sub}</small></span>
      <span className="chev"><Icon n="next" /></span>
    </button>
  );
}

function Timeline({ entries, open }: { entries: Entry[]; open: (e: Entry) => void }) {
  const [n, setN] = useState(30);
  const days: [string, Entry[]][] = [];
  entries.slice(0, n).forEach(e => { const last = days[days.length - 1]; if (last && last[0] === e.date) last[1].push(e); else days.push([e.date, [e]]); });
  if (!entries.length) return <div className="card pastel"><p style={{ margin: 0 }}>Ton journal est vide pour l’instant. Commence par une émotion, un repas ou quelques lignes.</p></div>;
  return <>
    {days.map(([d, es]) => <div key={d}><h3>{d === todayIso() ? 'Aujourd’hui' : frLong(d)}</h3><div className="list">{es.map(e => <EntryCell key={e.kind + e.row.id} e={e} onOpen={open} />)}</div></div>)}
    {entries.length > n && <button className="btn wide" onClick={() => setN(n + 30)}>Voir plus</button>}
  </>;
}

function Calendar({ entries, open }: { entries: Entry[]; open: (e: Entry) => void }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1, 12); });
  const [sel, setSel] = useState(todayIso());
  const byDay = useMemo(() => { const m: Record<string, Entry[]> = {}; entries.forEach(e => { (m[e.date] = m[e.date] || []).push(e); }); return m; }, [entries]);
  const start = addDays(month, -((month.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const dots = (es: Entry[]) => {
    const c: string[] = [];
    es.forEach(e => { const col = e.kind === 'emotion' ? FAM_COLOR[e.row.fam] : e.kind === 'meal' ? 'var(--mandarine)' : 'var(--lilas)'; if (!c.includes(col)) c.push(col); });
    return c.slice(0, 3);
  };
  return <>
    <div className="spread" style={{ marginBottom: 8 }}>
      <button className="icon-btn" aria-label="Mois précédent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}><Icon n="back" /></button>
      <b style={{ fontSize: 18 }}>{MONTHS[month.getMonth()].replace(/^./, c => c.toUpperCase())} {month.getFullYear()}</b>
      <button className="icon-btn" aria-label="Mois suivant" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}><Icon n="next" /></button>
    </div>
    <div className="cal">
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <div className="h" key={i}>{d}</div>)}
      {cells.map(d => { const k = iso(d), es = byDay[k] || []; return (
        <button key={k} className={(d.getMonth() !== month.getMonth() ? 'out ' : '') + (k === sel ? 'sel' : '')} onClick={() => setSel(k)} aria-label={frLong(k) + (es.length ? ', ' + es.length + ' entrée' + (es.length > 1 ? 's' : '') : '')}>
          <span style={{ fontWeight: k === todayIso() ? 800 : 500 }}>{d.getDate()}</span><span className="dots">{dots(es).map((c, i) => <i key={i} style={{ background: c }} />)}</span>
        </button>); })}
    </div>
    <p className="note">Point de couleur : la famille d’émotion. Orange : un repas noté. Violet : une note.</p>
    <h3>{frLong(sel)}</h3>
    {(byDay[sel] || []).length ? <div className="list">{byDay[sel].map(e => <EntryCell key={e.kind + e.row.id} e={e} onOpen={open} />)}</div> : <p className="muted">Rien de noté ce jour-là.</p>}
  </>;
}

export default function Journal({ sub, go }: { sub?: string; go: (t: Tab, s?: string) => void }) {
  const em = (useRows('emotions') || []) as Emotion[], me = (useRows('meals') || []) as Meal[], no = (useRows('notes') || []) as Note[];
  const entries = useMemo(() => merge(em, me, no), [em, me, no]);
  const view = sub === 'calendrier' || sub === 'bilan' ? sub : 'fil';
  const [sheet, setSheet] = useState<{ kind: string; row?: any; prefill?: any } | null>(null);
  useEffect(() => {
    if (sub === 'emotion' || sub === 'repas' || sub === 'ecrire') {
      setSheet({ kind: sub, prefill: sub === 'repas' ? pending.meal : undefined }); pending.meal = null; go('journal');
    }
  }, [sub]);
  const open = (e: Entry) => setSheet({ kind: e.kind === 'emotion' ? 'emotion' : e.kind === 'meal' ? 'repas' : 'ecrire', row: e.row });
  return (
    <div className="page">
      <div className="page-h"><h1>Journal</h1></div>
      <Seg items={[['fil', 'Fil'], ['calendrier', 'Calendrier'], ['bilan', 'Bilan']]} value={view} onChange={v => go('journal', v === 'fil' ? undefined : v)} />
      {view === 'fil' && <>
        <button className="fam-btn" style={{ width: '100%', minHeight: 64, background: 'var(--lilas-pastel)', marginBottom: 8 }} onClick={() => setSheet({ kind: 'emotion' })}>
          <Icon n="heart" /><span className="grow">Comment je me sens ?<small className="note" style={{ display: 'block', fontWeight: 400, color: 'var(--texte)' }}>La roue des émotions, en trois touches</small></span></button>
        <div className="grid2" style={{ marginBottom: 8 }}>
          <button className="btn soft" style={{ minHeight: 52 }} onClick={() => setSheet({ kind: 'repas' })}>Noter un repas</button>
          <button className="btn soft" style={{ minHeight: 52 }} onClick={() => setSheet({ kind: 'ecrire' })}><Icon n="pen" />Écrire</button>
        </div>
        <Timeline entries={entries} open={open} />
      </>}
      {view === 'calendrier' && <Calendar entries={entries} open={open} />}
      {view === 'bilan' && <Bilan em={em} me={me} no={no} />}
      {sheet?.kind === 'emotion' && <EmotionSheet edit={sheet.row} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'repas' && <MealSheet edit={sheet.row} prefill={sheet.prefill} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'ecrire' && <NoteSheet edit={sheet.row} onClose={() => setSheet(null)} />}
    </div>
  );
}
export { FAM };
