import React, { useMemo, useState } from 'react';
import { Icon, LineChart, Ring, Seg, Sheet, Chips, useToast, Empty } from '../core/ui';
import { useRows } from '../core/hooks';
import { db, uid } from '../core/db';
import { frLong, frShort, todayIso } from '../core/util';
import { EX, EXI, TYPES, Session, heroMsg, history, progressPct, recordOf, regularity, sortSessions, unitTxt, weekInfo } from './data';
import Player from './Player';
import type { Tab } from '../App';

export function RegularityBars({ sessions }: { sessions: Session[] }) {
  const reg = regularity(sessions), max = Math.max(6, ...reg.map(r => r.n));
  const y = (v: number) => (v / max) * 100;
  return (
    <div>
      <div className="bars" role="img" aria-label={'Séances par semaine sur 8 semaines : ' + reg.map(r => r.n).join(', ')}>
        <div className="band" style={{ bottom: `calc(${y(3)}% * (150 - 40) / 150 + 40px)`, height: `calc(${y(5) - y(3)}% * (150 - 40) / 150)` }} />
        {reg.map(r => <div key={r.start} className={'b' + (r.cur ? ' cur' : r.n >= 3 ? ' ok' : '')}><em>{r.n}</em><i style={{ height: `calc(${y(r.n)}% * (150 - 40) / 150)` }} /><small>{r.label}</small></div>)}
      </div>
      <p className="note">Bande verte : ta zone de 3 à 5 séances. La barre bleue est la semaine en cours.</p>
    </div>
  );
}

export function WeekHero({ sessions, compact }: { sessions: Session[]; compact?: boolean }) {
  const w = weekInfo(sessions);
  const status = w.count >= 3 ? 'Dans ta zone' : w.count > 0 ? 'En route' : 'À démarrer';
  return (
    <div className="hero">
      <div className="hero-top">
        <Ring value={w.count} max={5} color="var(--menthe)" label={`${w.count} séance${w.count > 1 ? 's' : ''} cette semaine, objectif 3 à 5`} sub={'séance' + (w.count > 1 ? 's' : '')} />
        <div className="hero-txt">
          <span className={'badge' + (w.count >= 3 ? ' vif' : '')}>{status}</span>
          <b>Cette semaine</b>
          <p>{heroMsg(w.count)}</p>
        </div>
      </div>
      {!compact && <div className="days" aria-label="Jours de la semaine">{w.days.map(d => <span key={d.date} className={(d.on ? 'on ' : '') + (d.today ? 'auj' : '')} aria-label={frLong(d.date) + (d.on ? ', séance faite' : '')}>{d.label}</span>)}</div>}
    </div>
  );
}

function Entry({ sessions, edit, onClose }: { sessions: Session[]; edit?: Session; onClose: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(edit?.date || todayIso());
  const [type, setType] = useState(edit?.type || 'A');
  const [items, setItems] = useState<{ ex: string; best: string }[]>(edit ? edit.items.map(i => ({ ex: i.ex, best: String(i.best) })) : [{ ex: 'pompes', best: '' }]);
  const [note, setNote] = useState(edit?.note || '');
  async function save() {
    const its = items.filter(i => i.ex && +i.best > 0).map(i => ({ ex: i.ex, best: Math.round(+i.best), sets: edit?.items.find(x => x.ex === i.ex)?.sets }));
    if (!its.length) { toast('Ajoute au moins un exercice avec un nombre'); return; }
    const recs = its.filter(i => i.best > recordOf(sessions, i.ex, edit?.id));
    await db.sessions.put({ id: edit?.id || uid(), date, type, items: its, note: note.trim() || undefined, ts: edit?.ts || Date.now() });
    toast(recs.length ? 'Enregistré. Nouveau record : ' + recs.map(r => EXI[r.ex].n.toLowerCase()).join(', ') : 'Séance enregistrée');
    onClose();
  }
  return (
    <Sheet title={edit ? 'Modifier la séance' : 'Noter une séance'} onClose={onClose} tone="menthe">
      <label className="field"><span>Date</span><input type="date" value={date} max={todayIso()} onChange={e => setDate(e.target.value)} /></label>
      <div className="field"><span>Type</span><Chips items={Object.keys(TYPES).map(k => [k, TYPES[k]] as [string, string])} value={type} onChange={setType} /></div>
      <h3>Meilleure série par exercice</h3>
      {items.map((it, i) => { const e = EXI[it.ex]; return (
        <div className="row" key={i} style={{ marginBottom: 8, flexWrap: 'nowrap' }}>
          <select className="grow" aria-label="Exercice" value={it.ex} onChange={ev => { const l = items.slice(); l[i] = { ...it, ex: ev.target.value }; setItems(l); }}>{EX.map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</select>
          <input style={{ width: 84 }} inputMode="numeric" placeholder={e?.u === 's' ? 's' : 'rép.'} aria-label={e?.u === 's' ? 'Secondes' : 'Répétitions'} value={it.best} onChange={ev => { const l = items.slice(); l[i] = { ...it, best: ev.target.value.replace(/[^\d]/g, '') }; setItems(l); }} />
          <button className="icon-btn" aria-label="Retirer la ligne" onClick={() => setItems(items.filter((_, k) => k !== i))}><Icon n="close" /></button>
        </div>); })}
      <button className="btn soft wide" onClick={() => setItems([...items, { ex: EX.find(x => !items.some(i => i.ex === x.id))?.id || 'pompes', best: '' }])}><Icon n="plus" />Ajouter un exercice</button>
      <label className="field" style={{ marginTop: 12 }}><span>Note (facultatif)</span><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ressenti, conditions…" /></label>
      <button className="btn go big wide" onClick={save}>Enregistrer</button>
      {edit && <button className="btn danger wide" style={{ marginTop: 8 }} onClick={async () => { await db.sessions.delete(edit.id); toast('Séance supprimée', 'Annuler', () => db.sessions.put(edit)); onClose(); }}>Supprimer cette séance</button>}
    </Sheet>
  );
}

function Progression({ sessions }: { sessions: Session[] }) {
  const done = useMemo(() => EX.filter(e => sessions.some(s => s.items?.some(i => i.ex === e.id))), [sessions]);
  const [ex, setEx] = useState(done[0]?.id || 'pompes');
  const e = EXI[ex], h = history(sessions, ex), rec = recordOf(sessions, ex), pct = progressPct(h);
  return <>
    <label className="field"><span>Exercice</span><select value={ex} onChange={ev => setEx(ev.target.value)}>
      {done.length > 0 && <optgroup label="Déjà pratiqués">{done.map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup>}
      <optgroup label="Tous">{EX.filter(x => !done.includes(x)).map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup></select></label>
    <div className="grid3" style={{ marginBottom: 16 }}>
      <div className="kpi t"><span className="note">Record</span><b>{rec || '–'}</b><span className="note">{e.u === 's' ? 'secondes' : 'répétitions'}</span></div>
      <div className="kpi"><span className="note">Progrès</span><b>{pct == null ? '–' : (pct > 0 ? '+' : '') + pct + ' %'}</b><span className="note">depuis le début</span></div>
      <div className="kpi"><span className="note">Séances</span><b>{h.length}</b><span className="note">avec cet exercice</span></div>
    </div>
    <div className="card"><h3>Meilleure série, séance après séance</h3><LineChart pts={h} color="var(--menthe-encre)" unit={e.u === 's' ? ' s' : ''} /></div>
    <div className="card"><h3>Régularité sur 8 semaines</h3><RegularityBars sessions={sessions} /></div>
  </>;
}

export default function Sport({ sub, go }: { sub?: string; go: (t: Tab, s?: string) => void }) {
  const raw = useRows('sessions') as Session[] | undefined;
  const sessions = raw || [];
  const view = sub === 'progression' ? 'progression' : 'seances';
  const [player, setPlayer] = useState<string | null>(null);
  const [entry, setEntry] = useState<Session | 'new' | null>(null);
  const sorted = sortSessions(sessions);
  return (
    <div className="page">
      <div className="page-h"><h1>Sport</h1><button className="icon-btn" aria-label="Noter une séance" onClick={() => setEntry('new')}><Icon n="plus" /></button></div>
      <Seg items={[['seances', 'Séances'], ['progression', 'Progression']]} value={view} onChange={v => go('sport', v === 'seances' ? undefined : v)} />
      {view === 'seances' ? <>
        <WeekHero sessions={sessions} />
        <h2>Lancer une séance guidée</h2>
        <div className="grid2" style={{ marginBottom: 8 }}>
          {['A', 'B', 'C', 'L'].map(k => <button key={k} className={'btn ' + (k === 'A' ? 'go' : 'soft')} style={{ minHeight: 56 }} onClick={() => setPlayer(k)}>{TYPES[k]}</button>)}
        </div>
        <p className="note">Le lecteur enchaîne séries et repos, et retient ta meilleure série.</p>
        <h2>Historique</h2>
        {raw === undefined ? null : sorted.length ? <div className="list">{sorted.slice(0, 40).map(s => {
          const recs = s.items.filter(i => i.best >= recordOf(sessions, i.ex) && sessions.filter(x => x.items?.some(y => y.ex === i.ex && y.best === i.best)).sort((a, b) => (a.date + a.ts) < (b.date + b.ts) ? -1 : 1)[0]?.id === s.id).length;
          return <button className="cell" key={s.id} onClick={() => setEntry(s)}>
            <span className="grow"><b>{frLong(s.date)}</b><small>{TYPES[s.type] || s.type} · {s.items.length} exercice{s.items.length > 1 ? 's' : ''}</small><small className="clip">{s.items.map(i => EXI[i.ex]?.n.split(' (')[0] + ' ' + unitTxt(EXI[i.ex] || { u: 'reps' } as any, i.best)).join(' · ')}</small></span>
            {recs > 0 && <span className="badge">{recs > 1 ? recs + ' records' : 'Record'}</span>}<span className="chev"><Icon n="next" /></span></button>;
        })}</div> : <Empty icon="sport" title="Pas encore de séance">Lance une séance guidée juste au-dessus, ou note une séance faite avec le bouton plus.</Empty>}
      </> : <Progression sessions={sessions} />}
      {player && <Player sessions={sessions} startType={player} onClose={() => setPlayer(null)} />}
      {entry && <Entry sessions={sessions} edit={entry === 'new' ? undefined : entry} onClose={() => setEntry(null)} />}
    </div>
  );
}
