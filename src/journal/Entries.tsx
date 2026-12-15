import React, { useState } from 'react';
import { Sheet, Chips, Scale, useToast } from '../core/ui';
import { db, uid } from '../core/db';
import { nowTime, todayIso } from '../core/util';
import { FAMILIES, FAM, FAM_COLOR, INTENS, BODY } from './rose';
import { COMFORT, Emotion, FULL, HUNGER, Meal, MOMENTS, Note, onColor } from './data';

/* Roue des familles : 8 secteurs cliquables */
export function Wheel({ value, onPick }: { value?: string; onPick: (id: string) => void }) {
  const n = FAMILIES.length, cx = 150, cy = 150, r0 = 46, r1 = 140;
  const pt = (a: number, r: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  return (
    <div className="wheel-wrap">
      <svg viewBox="0 0 300 300" role="group" aria-label="Roue des émotions">
        {FAMILIES.map((f, i) => {
          const a0 = -Math.PI / 2 + (i / n) * 2 * Math.PI + 0.012, a1 = -Math.PI / 2 + ((i + 1) / n) * 2 * Math.PI - 0.012, am = (a0 + a1) / 2;
          const [x0, y0] = pt(a0, r0), [x1, y1] = pt(a0, r1), [x2, y2] = pt(a1, r1), [x3, y3] = pt(a1, r0), [tx, ty] = pt(am, (r0 + r1) / 2 + 6);
          const col = FAM_COLOR[f.id], on = value === f.id, dim = value && !on;
          return (
            <g key={f.id} role="button" tabIndex={0} aria-label={f.name} aria-pressed={on} onClick={() => onPick(f.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(f.id); } }} style={{ cursor: 'pointer', outline: 'none' }}>
              <path d={`M${x0} ${y0} L${x1} ${y1} A${r1} ${r1} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 0 0 ${x0} ${y0} Z`} fill={col} opacity={dim ? .35 : 1} stroke={on ? 'var(--texte)' : 'none'} strokeWidth={on ? 3 : 0} />
              <text x={tx} y={ty} textAnchor="middle" fontSize="14" fontWeight="700" fill={onColor(col)} style={{ pointerEvents: 'none', fontFamily: 'var(--sans)' }}>{f.name}</text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={r0 - 6} fill="var(--surface)" />
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fill="var(--texte-2)" style={{ fontFamily: 'var(--sans)' }}>{value ? FAM[value].name : 'Touche'}</text>
      </svg>
    </div>
  );
}

export function EmotionSheet({ edit, onClose }: { edit?: Emotion; onClose: () => void }) {
  const toast = useToast();
  const [fam, setFam] = useState(edit?.fam || '');
  const [sec, setSec] = useState(edit?.sec || '');
  const [ter, setTer] = useState(edit?.ter || '');
  const [int, setInt] = useState<number | null>(edit?.int || 3);
  const [note, setNote] = useState(edit?.note || '');
  const [body, setBody] = useState<string[]>(edit?.body || []);
  const [date, setDate] = useState(edit?.date || todayIso());
  const [time, setTime] = useState(edit?.time || nowTime());
  const [saved, setSaved] = useState(false);
  const F = fam ? FAM[fam] : null, S = F && sec ? F.secs.find((s: any) => s.name === sec) : null;
  async function save() {
    if (!fam) return;
    await db.emotions.put({ id: edit?.id || uid(), date, time, fam, sec: sec || undefined, ter: ter || undefined, int: int || 3, note: note.trim() || undefined, body: body.length ? body : undefined, ts: edit?.ts || Date.now() });
    if (edit) { toast('Modifié'); onClose(); } else setSaved(true);
  }
  if (saved && F) return (
    <Sheet title="C’est noté" onClose={onClose} tone="lilas">
      <div className="card" style={{ borderLeft: `6px solid ${FAM_COLOR[fam]}` }}>
        <b>{ter || sec || F.name}</b>
        <p>{F.message}</p>
        <p className="note">Besoins possibles : {F.needs.join(', ').toLowerCase()}.</p>
      </div>
      <h3>Une piste, si tu veux</h3>
      <div className="card pastel"><p style={{ margin: 0 }}>{F.tips[Math.floor(Math.random() * F.tips.length)]}</p></div>
      <button className="btn go wide" onClick={onClose}>Fermer</button>
    </Sheet>
  );
  return (
    <Sheet title={edit ? 'Modifier l’émotion' : 'Comment je me sens ?'} onClose={onClose} tone="lilas">
      <Wheel value={fam} onPick={id => { setFam(id); setSec(''); setTer(''); }} />
      {F && <>
        <p className="note" style={{ textAlign: 'center' }}>{F.message}</p>
        <h3>Plus précisément</h3>
        <Chips items={F.secs.map((s: any) => [s.name, s.name] as [string, string])} value={sec} onChange={v => { setSec(v === sec ? '' : v); setTer(''); }} />
        {S && <><p className="note">{S.desc}</p><Chips small items={S.ters.map((t: string) => [t, t] as [string, string])} value={ter} onChange={v => setTer(v === ter ? '' : v)} /></>}
        <h3>Intensité</h3>
        <Scale value={int} onChange={setInt} labels={INTENS} />
        <details style={{ marginTop: 16 }}><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', fontWeight: 600, cursor: 'pointer' }}>Dans le corps (facultatif)</summary>
          <Chips small items={BODY.map(b => [b, b] as [string, string])} value={body} onChange={b => setBody(body.includes(b) ? body.filter(x => x !== b) : [...body, b])} /></details>
        <label className="field" style={{ marginTop: 12 }}><span>Note (facultatif)</span><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ce qui s’est passé, ce que tu en penses…" /></label>
        <div className="grid2"><label className="field"><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><label className="field"><span>Heure</span><input type="time" value={time} onChange={e => setTime(e.target.value)} /></label></div>
        <button className="btn go big wide" onClick={save}>Enregistrer</button>
        {edit && <DeleteBtn onDel={async () => { await db.emotions.delete(edit.id); toast('Supprimé', 'Annuler', () => db.emotions.put(edit)); onClose(); }} />}
      </>}
    </Sheet>
  );
}

function DeleteBtn({ onDel }: { onDel: () => void }) {
  return <button className="btn danger wide" style={{ marginTop: 8 }} onClick={onDel}>Supprimer</button>;
}

export function MealSheet({ edit, prefill, onClose }: { edit?: Meal; prefill?: { moment?: string; text?: string }; onClose: () => void }) {
  const toast = useToast();
  const h = new Date().getHours();
  const [moment, setMoment] = useState(edit?.moment || prefill?.moment || (h < 10 ? 'Petit-déjeuner' : h < 15 ? 'Déjeuner' : h < 18 ? 'Goûter' : 'Dîner'));
  const [text, setText] = useState(edit?.text || prefill?.text || '');
  const [hunger, setHunger] = useState<number | null>(edit?.hunger ?? null);
  const [full, setFull] = useState<number | null>(edit?.full ?? null);
  const [emo, setEmo] = useState<string>(edit?.emo || '');
  const [comfort, setComfort] = useState<number | null>(edit?.comfort ?? null);
  const [note, setNote] = useState(edit?.note || '');
  const [date, setDate] = useState(edit?.date || todayIso());
  const [time, setTime] = useState(edit?.time || nowTime());
  async function save() {
    if (!text.trim()) { toast('Écris en quelques mots ce que tu as mangé'); return; }
    await db.meals.put({ id: edit?.id || uid(), date, time, moment, text: text.trim(), hunger, full, emo: emo || null, comfort, note: note.trim() || undefined, ts: edit?.ts || Date.now() });
    toast(edit ? 'Modifié' : 'Repas noté'); onClose();
  }
  return (
    <Sheet title={edit ? 'Modifier le repas' : 'Noter un repas'} onClose={onClose} tone="lilas">
      <div className="field"><span>Moment</span><Chips items={MOMENTS.map(m => [m, m] as [string, string])} value={moment} onChange={setMoment} /></div>
      <label className="field"><span>Ce que j’ai mangé</span><textarea value={text} onChange={e => setText(e.target.value)} placeholder="En quelques mots, sans compter" style={{ minHeight: 72 }} /></label>
      <h3>Faim avant</h3><Scale value={hunger} onChange={setHunger} labels={HUNGER} />
      <h3>Satiété après</h3><Scale value={full} onChange={setFull} labels={FULL} />
      <h3>Émotion du moment (facultatif)</h3>
      <div className="chips">{FAMILIES.map(f => <button key={f.id} type="button" className="chip sm" aria-pressed={emo === f.id} onClick={() => setEmo(emo === f.id ? '' : f.id)}><span className="dot" style={{ background: FAM_COLOR[f.id], marginRight: 6 }} />{f.name}</button>)}</div>
      <h3>Confort digestif (facultatif)</h3><Scale value={comfort} onChange={setComfort} labels={COMFORT} />
      <label className="field" style={{ marginTop: 12 }}><span>Note (facultatif)</span><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Contexte, avec qui, comment c’était…" /></label>
      <div className="grid2"><label className="field"><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><label className="field"><span>Heure</span><input type="time" value={time} onChange={e => setTime(e.target.value)} /></label></div>
      <button className="btn go big wide" onClick={save}>Enregistrer</button>
      {edit && <DeleteBtn onDel={async () => { await db.meals.delete(edit.id); toast('Supprimé', 'Annuler', () => db.meals.put(edit)); onClose(); }} />}
    </Sheet>
  );
}

export function NoteSheet({ edit, onClose }: { edit?: Note; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState(edit?.text || '');
  const [emo, setEmo] = useState(edit?.emo || '');
  const [date, setDate] = useState(edit?.date || todayIso());
  async function save() {
    if (!text.trim()) { onClose(); return; }
    await db.notes.put({ id: edit?.id || uid(), date, time: edit?.time || nowTime(), text: text.trim(), emo: emo || null, ts: edit?.ts || Date.now() });
    toast(edit ? 'Modifié' : 'Enregistré'); onClose();
  }
  return (
    <Sheet title={edit ? 'Modifier la note' : 'Écrire'} onClose={onClose} tone="lilas">
      <label className="field"><span className="sr">Texte</span><textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Ce qui te passe par la tête" style={{ minHeight: 220 }} /></label>
      <h3>Émotion associée (facultatif)</h3>
      <div className="chips">{FAMILIES.map(f => <button key={f.id} type="button" className="chip sm" aria-pressed={emo === f.id} onClick={() => setEmo(emo === f.id ? '' : f.id)}><span className="dot" style={{ background: FAM_COLOR[f.id], marginRight: 6 }} />{f.name}</button>)}</div>
      <label className="field" style={{ marginTop: 12 }}><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <button className="btn go big wide" onClick={save}>Enregistrer</button>
      {edit && <DeleteBtn onDel={async () => { await db.notes.delete(edit.id); toast('Supprimé', 'Annuler', () => db.notes.put(edit)); onClose(); }} />}
    </Sheet>
  );
}
