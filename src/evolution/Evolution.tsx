import React, { useState } from 'react';
import { Icon, LineChart, useToast } from '../core/ui';
import { useRows } from '../core/hooks';
import { db, uid } from '../core/db';
import { addDays, dec, frDay, frLong, iso, num, parse, todayIso } from '../core/util';
import { EX, EXI, Session, history, progressPct, recordOf, unitTxt } from '../sport/data';
import { RegularityBars } from '../sport/Sport';
import { FAMILIES, FAM_COLOR } from '../journal/rose';
import type { Tab } from '../App';

const nextMonth = (d: string) => { const x = parse(d); return iso(new Date(x.getFullYear(), x.getMonth() + 1, x.getDate(), 12)); };

function Waist() {
  const toast = useToast();
  const rows = ((useRows('waist') || []) as any[]).slice().sort((a, b) => a.date.localeCompare(b.date));
  const last = rows[rows.length - 1], next = last ? nextMonth(last.date) : null, ready = !next || next <= todayIso();
  const [v, setV] = useState('');
  async function save() {
    const x = num(v); if (!(x > 40 && x < 200)) { toast('Indique ton tour de taille en cm'); return; }
    await db.waist.put({ id: uid(), date: todayIso(), v: Math.round(x * 10) / 10 }); setV(''); toast('Tour de taille noté');
  }
  const diff = rows.length > 1 ? rows[rows.length - 1].v - rows[0].v : null;
  return (
    <div className="card">
      <h3>Tour de taille</h3>
      <p className="note" style={{ marginTop: 0 }}>Un relevé par mois, le matin, mètre ruban au niveau du nombril, sans rentrer le ventre.</p>
      {ready ? <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 12 }}><input className="grow" inputMode="decimal" placeholder="Tour de taille en cm" aria-label="Tour de taille en cm" value={v} onChange={e => setV(e.target.value)} /><button className="btn go" onClick={save}>Noter</button></div>
        : <p><span className="badge plain">Prochain relevé</span> le {frDay(next!)}</p>}
      <LineChart pts={rows.map(r => ({ date: r.date, v: r.v }))} color="var(--lagon-encre)" unit=" cm" />
      {diff != null && <p className="note">Depuis le premier relevé : {diff > 0 ? '+' : ''}{dec(diff)} cm.</p>}
      {rows.length > 0 && <details><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>Tous les relevés</summary>
        <div className="list">{rows.slice().reverse().map(r => <div className="cell" key={r.id}><span className="grow">{frLong(r.date)}</span><b className="num">{dec(r.v)} cm</b><button className="icon-btn" aria-label="Supprimer le relevé" onClick={async () => { await db.waist.delete(r.id); toast('Relevé supprimé', 'Annuler', () => db.waist.put(r)); }}><Icon n="trash" /></button></div>)}</div></details>}
    </div>
  );
}

function Trends() {
  const em = (useRows('emotions') || []) as any[], me = (useRows('meals') || []) as any[], no = (useRows('notes') || []) as any[];
  const a = iso(addDays(new Date(), -29)), b = iso(addDays(new Date(), -59));
  const cur = em.filter(e => e.date >= a), prev = em.filter(e => e.date >= b && e.date < a);
  const fams = FAMILIES.map(f => ({ id: f.id, name: f.name, n: cur.filter(e => e.fam === f.id).length, p: prev.filter(e => e.fam === f.id).length })).filter(f => f.n || f.p).sort((x, y) => y.n - x.n);
  const mx = Math.max(1, ...fams.map(f => Math.max(f.n, f.p)));
  const m30 = me.filter(m => m.date >= a), avg = (l: number[]) => l.length ? l.reduce((s, x) => s + x, 0) / l.length : null;
  const h = avg(m30.filter(m => m.hunger).map(m => m.hunger)), f = avg(m30.filter(m => m.full).map(m => m.full));
  const days = new Set([...em, ...me, ...no].filter(x => x.date >= a).map(x => x.date)).size;
  return (
    <div className="card">
      <h3>Journal, 30 derniers jours</h3>
      <p style={{ marginTop: 0 }}>Tu as écrit dans ton journal {days} jour{days > 1 ? 's' : ''} sur 30.</p>
      {fams.length ? <>{fams.map(x => <div key={x.id} style={{ marginBottom: 8 }}>
        <div className="spread"><span><span className="dot" style={{ background: FAM_COLOR[x.id], marginRight: 8 }} />{x.name}</span><span className="note">{x.n} · le mois d’avant {x.p}</span></div>
        <div className="meter"><i style={{ width: (x.n / mx * 100) + '%', background: FAM_COLOR[x.id] }} /></div></div>)}</> : <p className="muted">Pas encore d’émotions notées.</p>}
      {m30.length > 0 && <p className="note">{m30.length} repas notés · faim avant {h ? dec(h) : '–'} sur 5 · satiété après {f ? dec(f) : '–'} sur 5</p>}
    </div>
  );
}

export default function Evolution({ go }: { go: (t: Tab, s?: string) => void }) {
  const sessions = (useRows('sessions') || []) as Session[];
  const weights = ((useRows('weights') || []) as any[]).slice().sort((a, b) => a.date.localeCompare(b.date));
  const recs = EX.map(e => ({ e, r: recordOf(sessions, e.id), pct: progressPct(history(sessions, e.id)) })).filter(x => x.r > 0).sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
  return (
    <div className="page">
      <div className="page-h"><h1>Évolution</h1></div>
      <Waist />
      <div className="card">
        <div className="spread"><h3 style={{ margin: 0 }}>Poids</h3><button className="btn sm soft" onClick={() => go('cuisine', 'plus')}>Noter</button></div>
        <p className="note">Saisi dans Cuisine, section Sèche.</p>
        <LineChart pts={weights.slice(-26).map(w => ({ date: w.date, v: w.v }))} color="var(--lagon-encre)" unit=" kg" />
      </div>
      <div className="card"><h3>Régularité sportive</h3><RegularityBars sessions={sessions} /></div>
      <div className="card">
        <h3>Records</h3>
        {recs.length ? <div className="list" style={{ margin: 0, background: 'var(--surface-2)' }}>{recs.map(x => <button className="cell" key={x.e.id} onClick={() => go('sport', 'progression')}><span className="grow">{x.e.n}<small>{x.pct != null ? (x.pct >= 0 ? '+' : '') + x.pct + ' % depuis le début' : 'Premier relevé'}</small></span><b className="num">{unitTxt(EXI[x.e.id], x.r)}</b></button>)}</div>
          : <p className="muted">Tes records apparaîtront après tes premières séances.</p>}
      </div>
      <Trends />
      <p className="note" style={{ textAlign: 'center' }}>Pas de photos ici : on suit ce que ton corps sait faire.</p>
    </div>
  );
}
