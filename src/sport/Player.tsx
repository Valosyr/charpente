import React, { useEffect, useRef, useState } from 'react';
import { Sheet, Chips, Icon, useToast } from '../core/ui';
import { db, uid } from '../core/db';
import { todayIso } from '../core/util';
import { beep, keepAwake, unlockAudio } from '../core/sound';
import { EX, EXI, PROGRAMS, TYPES, Session, recordOf, unitTxt } from './data';
import { useKV } from '../core/hooks';

type Phase = 'setup' | 'work' | 'rest' | 'done';

export default function Player({ sessions, startType, onClose }: { sessions: Session[]; startType: string; onClose: () => void }) {
  const toast = useToast();
  const [cfg, setCfg] = useKV<any>('playerCfg', { sets: 3, rest: 60, custom: {} });
  const [type, setType] = useState(startType);
  const [list, setList] = useState<string[]>(() => (cfg.custom && cfg.custom[startType]) || PROGRAMS[startType] || []);
  const [phase, setPhase] = useState<Phase>('setup');
  const [idx, setIdx] = useState(0);
  const [setN, setSetN] = useState(1);
  const [res, setRes] = useState<Record<string, number[]>>({});
  const [val, setVal] = useState(10);
  const [restEnd, setRestEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [hold, setHold] = useState<number | null>(null);
  const beeped = useRef(false);

  useEffect(() => { if (phase !== 'setup') { keepAwake(true); } return () => { keepAwake(false); }; }, [phase === 'setup']);
  useEffect(() => {
    if (phase !== 'rest' && hold == null) return;
    const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t);
  }, [phase, hold]);
  const left = Math.max(0, Math.ceil((restEnd - now) / 1000));
  useEffect(() => {
    if (phase === 'rest' && left === 0 && !beeped.current) { beeped.current = true; beep(2); nextWork(); }
  }, [left, phase]);

  const ex = EXI[list[idx]];
  const sets: number = cfg.sets || 3;

  function lastVal(id: string) {
    const r = res[id]; if (r && r.length) return r[r.length - 1];
    const best = recordOf(sessions, id); if (best) return best;
    return EXI[id].u === 's' ? 30 : 10;
  }
  function start() {
    if (!list.length) return;
    unlockAudio();
    setCfg({ ...cfg, custom: { ...(cfg.custom || {}), [type]: list } });
    setIdx(0); setSetN(1); setRes({}); setVal(lastVal(list[0])); setPhase('work');
  }
  function nextWork() { setPhase('work'); }
  function done() {
    const v = hold != null ? Math.round((Date.now() - hold) / 1000) : val;
    setHold(null);
    const r = { ...res, [ex.id]: [...(res[ex.id] || []), v] }; setRes(r);
    let ni = idx, ns = setN + 1;
    if (ns > sets) { ni = idx + 1; ns = 1; }
    if (ni >= list.length) { setPhase('done'); keepAwake(false); return; }
    setIdx(ni); setSetN(ns);
    setVal(ni === idx ? v : (r[list[ni]]?.slice(-1)[0] ?? lastVal(list[ni])));
    beeped.current = false; setRestEnd(Date.now() + (cfg.rest || 60) * 1000); setNow(Date.now()); setPhase('rest');
  }
  function skipEx() {
    setHold(null);
    const ni = idx + 1;
    if (ni >= list.length) { setPhase('done'); return; }
    setIdx(ni); setSetN(1); setVal(lastVal(list[ni])); setPhase('work');
  }
  async function save() {
    const items = Object.keys(res).filter(k => res[k].length).map(k => ({ ex: k, best: Math.max(...res[k]), sets: res[k] }));
    if (!items.length) { onClose(); return; }
    const recs = items.filter(i => i.best > recordOf(sessions, i.ex));
    const s: Session = { id: uid(), date: todayIso(), type, items, ts: Date.now() };
    await db.sessions.put(s);
    toast(recs.length ? `Séance enregistrée. Nouveau record : ${recs.map(r => EXI[r.ex].n.toLowerCase()).join(', ')}` : 'Séance enregistrée');
    onClose();
  }
  const quit = () => { if (phase === 'work' || phase === 'rest') { if (Object.keys(res).length) { setPhase('done'); return; } } onClose(); };

  return (
    <Sheet title={phase === 'setup' ? 'Lancer une séance' : phase === 'done' ? 'Séance terminée' : TYPES[type]} onClose={quit} full tone="menthe">
      {phase === 'setup' && <>
        <h3>Type</h3>
        <Chips items={Object.keys(TYPES).map(k => [k, TYPES[k]] as [string, string])} value={type} onChange={k => { setType(k); setList((cfg.custom && cfg.custom[k]) || PROGRAMS[k]); }} />
        <h3>Exercices, dans l’ordre</h3>
        {list.length ? <div className="list">{list.map((id, i) => (
          <div className="cell" key={id}><span className="num" style={{ width: 22 }}>{i + 1}</span><span className="grow">{EXI[id].n}<small>{recordOf(sessions, id) ? 'Record ' + unitTxt(EXI[id], recordOf(sessions, id)) : 'Pas encore de record'}</small></span>
            <button className="icon-btn" aria-label={'Monter ' + EXI[id].n} disabled={!i} onClick={() => { const l = list.slice(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; setList(l); }} style={{ transform: 'rotate(90deg)' }}><Icon n="back" /></button>
            <button className="icon-btn" aria-label={'Retirer ' + EXI[id].n} onClick={() => setList(list.filter(x => x !== id))}><Icon n="close" /></button></div>))}</div>
          : <p className="muted">Choisis au moins un exercice ci-dessous.</p>}
        <details className="card"><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', fontWeight: 600, cursor: 'pointer' }}>Ajouter un exercice</summary>
          <Chips small items={EX.filter(e => !list.includes(e.id)).map(e => [e.id, e.n] as [string, string])} value={[]} onChange={id => setList([...list, id])} /></details>
        <div className="grid2">
          <label className="field"><span>Séries par exercice</span><select value={sets} onChange={e => setCfg({ ...cfg, sets: +e.target.value })}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
          <label className="field"><span>Repos entre les séries</span><select value={cfg.rest} onChange={e => setCfg({ ...cfg, rest: +e.target.value })}>{[30, 45, 60, 75, 90, 120, 180].map(n => <option key={n} value={n}>{n < 60 ? n + ' s' : (n / 60).toString().replace('.', ',') + ' min'}</option>)}</select></label>
        </div>
        <button className="btn go big wide" disabled={!list.length} onClick={start}><Icon n="play" />Commencer</button>
        <p className="note">L’écran reste allumé pendant la séance. Un bip signale la fin du repos.</p>
      </>}

      {phase === 'work' && ex && <div className="player">
        <div className="spread note"><span>Exercice {idx + 1} sur {list.length}</span><span>Série {setN} sur {sets}</span></div>
        <div className="meter"><i style={{ width: ((idx * sets + setN - 1) / (list.length * sets) * 100) + '%' }} /></div>
        <div className="stage">
          <div className="step-name">{ex.n}</div>
          {res[ex.id]?.length ? <p className="muted" style={{ textAlign: 'center', margin: 0 }}>Séries faites : {res[ex.id].map(v => unitTxt(ex, v)).join(' · ')}</p> : <p className="muted" style={{ textAlign: 'center', margin: 0 }}>{recordOf(sessions, ex.id) ? 'Record : ' + unitTxt(ex, recordOf(sessions, ex.id)) : 'Première fois : vas-y à ton rythme.'}</p>}
          {ex.u === 's' && hold != null ? <>
            <div className="big-n" aria-live="polite">{Math.round((now - hold) / 1000)}<span style={{ fontSize: 28 }}> s</span></div>
            <button className="btn go big wide" onClick={done}>Arrêter et valider</button>
          </> : <>
            <div className="stepper">
              <button className="icon-btn" aria-label="Moins" onClick={() => setVal(Math.max(0, val - (ex.u === 's' ? 5 : 1)))}>−</button>
              <input inputMode="numeric" aria-label={ex.u === 's' ? 'Secondes' : 'Répétitions'} value={val} onChange={e => setVal(Math.max(0, parseInt(e.target.value) || 0))} />
              <button className="icon-btn" aria-label="Plus" onClick={() => setVal(val + (ex.u === 's' ? 5 : 1))}>+</button>
            </div>
            <p className="muted" style={{ textAlign: 'center', margin: 0 }}>{ex.u === 's' ? 'secondes tenues' : 'répétitions'}</p>
            {ex.u === 's' && <button className="btn soft wide" onClick={() => { unlockAudio(); setHold(Date.now()); setNow(Date.now()); }}><Icon n="timer" />Chronométrer la tenue</button>}
            <button className="btn go big wide" onClick={done}><Icon n="check" />Série faite</button>
          </>}
        </div>
        <div className="row"><button className="btn grow" onClick={skipEx}>Passer l’exercice</button><button className="btn grow" onClick={() => setPhase('done')}>Finir ici</button></div>
      </div>}

      {phase === 'rest' && ex && <div className="player">
        <div className="spread note"><span>Repos</span><span>Ensuite : {ex.n}, série {setN}</span></div>
        <div className="stage" style={{ alignItems: 'center' }}>
          <div className="ring" style={{ width: 220, height: 220 }} role="timer" aria-label={left + ' secondes de repos'}>
            <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-2)" strokeWidth="8" /><circle cx="50" cy="50" r="42" fill="none" stroke="var(--lagon)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${264 * left / (cfg.rest || 60)} 264`} /></svg>
            <div><b style={{ fontSize: 64 }}>{left}</b><span className="note">secondes</span></div>
          </div>
          <p className="muted">Respire, bois un peu d’eau.</p>
        </div>
        <div className="row"><button className="btn grow" onClick={() => setRestEnd(restEnd + 15000)}>+15 s</button><button className="btn go grow" onClick={() => { beeped.current = true; nextWork(); }}>Reprendre</button></div>
      </div>}

      {phase === 'done' && <>
        {Object.keys(res).length ? <>
          <p>Voici ce que tu as fait aujourd’hui.</p>
          <div className="list">{Object.keys(res).map(k => { const best = Math.max(...res[k]), rec = best > recordOf(sessions, k); return (
            <div className="cell" key={k}><span className="grow">{EXI[k].n}<small>{res[k].map(v => unitTxt(EXI[k], v)).join(' · ')}</small></span>{rec && <span className="badge">Record</span>}</div>); })}</div>
          <button className="btn go big wide" onClick={save}>Enregistrer la séance</button>
          <button className="btn wide" style={{ marginTop: 8 }} onClick={onClose}>Ne pas enregistrer</button>
        </> : <><p>Aucune série notée.</p><button className="btn wide" onClick={onClose}>Fermer</button></>}
      </>}
    </Sheet>
  );
}
