import React, { useMemo, useState } from 'react';
import { Seg, useToast } from '../core/ui';
import { addDays, dec, frDay, frShort, iso, todayIso } from '../core/util';
import { shareFile } from '../core/backup';
import { FAMILIES, FAM_COLOR } from './rose';
import { COMFORT, Emotion, FULL, HUNGER, Meal, MOMENTS, Note, famName } from './data';

type Sum = ReturnType<typeof summarize>;
const avg = (a: number[]) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const word = (labels: string[], v: number | null) => v == null ? '–' : labels[Math.min(4, Math.max(0, Math.round(v) - 1))].toLowerCase() + ' (' + dec(v) + ' sur 5)';

function summarize(em: Emotion[], me: Meal[], no: Note[], from: string, to: string) {
  const inR = (d: string) => d >= from && d <= to;
  const E = em.filter(x => inR(x.date)), M = me.filter(x => inR(x.date)), N = no.filter(x => inR(x.date)).sort((a, b) => a.date.localeCompare(b.date));
  const fams = FAMILIES.map(f => { const l = E.filter(e => e.fam === f.id); return { id: f.id, name: f.name, n: l.length, int: avg(l.map(e => e.int)) }; }).filter(f => f.n).sort((a, b) => b.n - a.n);
  const nu: Record<string, number> = {}; E.forEach(e => { const k = e.ter || e.sec; if (k) nu[k] = (nu[k] || 0) + 1; });
  const nuances = Object.entries(nu).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const bo: Record<string, number> = {}; E.forEach(e => e.body?.forEach(b => { bo[b] = (bo[b] || 0) + 1; }));
  const body = Object.entries(bo).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const strong = E.filter(e => e.int >= 4).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const moments = MOMENTS.map(m => [m, M.filter(x => x.moment === m).length] as [string, number]).filter(x => x[1]);
  const mealEmo: Record<string, number> = {}; M.forEach(m => { if (m.emo) mealEmo[m.emo] = (mealEmo[m.emo] || 0) + 1; });
  return {
    from, to, nE: E.length, fams, nuances, body, strong, avgInt: avg(E.map(e => e.int)),
    nM: M.length, moments, hunger: avg(M.filter(m => m.hunger).map(m => m.hunger!)), full: avg(M.filter(m => m.full).map(m => m.full!)), comfort: avg(M.filter(m => m.comfort).map(m => m.comfort!)),
    mealEmo: Object.entries(mealEmo).sort((a, b) => b[1] - a[1]), notes: N
  };
}

/* Rendu en image (PNG) pour partager le bilan */
function toImage(s: Sum, withNotes: boolean): Promise<Blob | null> {
  const W = 1080, P = 72, cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  const lines: { t: string; f: string; col?: string; gap?: number; bar?: [number, string] }[] = [];
  const add = (t: string, f = '400 32px Inter, sans-serif', col = '#14141a', gap = 12) => lines.push({ t, f, col, gap });
  add('Bilan du ' + frDay(s.from) + ' au ' + frDay(s.to), '800 54px Nunito, Inter, sans-serif', '#14141a', 24);
  add('Émotions', '700 40px Inter, sans-serif', '#7130d0', 16);
  add(s.nE ? `${s.nE} émotion${s.nE > 1 ? 's' : ''} notée${s.nE > 1 ? 's' : ''}, intensité moyenne ${dec(s.avgInt || 0)} sur 5` : 'Aucune émotion notée sur la période.');
  const mx = Math.max(1, ...s.fams.map(f => f.n));
  s.fams.forEach(f => lines.push({ t: `${f.name} · ${f.n} · intensité ${dec(f.int || 0)}`, f: '500 30px Inter, sans-serif', col: '#14141a', gap: 10, bar: [f.n / mx, FAM_COLOR[f.id]] }));
  if (s.nuances.length) add('Nuances fréquentes : ' + s.nuances.map(([k, n]) => k.toLowerCase() + ' (' + n + ')').join(', '));
  if (s.body.length) add('Dans le corps : ' + s.body.map(([k, n]) => k.toLowerCase() + ' (' + n + ')').join(', '));
  add('Repas', '700 40px Inter, sans-serif', '#a84300', 16);
  add(s.nM ? `${s.nM} repas noté${s.nM > 1 ? 's' : ''} · ${s.moments.map(([m, n]) => m.toLowerCase() + ' ' + n).join(', ')}` : 'Aucun repas noté sur la période.');
  if (s.nM) { add('Faim avant : ' + word(HUNGER, s.hunger)); add('Satiété après : ' + word(FULL, s.full)); if (s.comfort) add('Confort digestif : ' + word(COMFORT, s.comfort)); }
  if (s.mealEmo.length) add('Émotions autour des repas : ' + s.mealEmo.map(([k, n]) => famName(k).toLowerCase() + ' (' + n + ')').join(', '));
  if (s.strong.length) { add('Moments intenses', '700 40px Inter, sans-serif', '#7130d0', 16); s.strong.slice(0, 12).forEach(e => add(frShort(e.date) + ' · ' + (e.ter || e.sec || famName(e.fam)) + ' (' + e.int + '/5)' + (e.note ? ' : ' + e.note : ''))); }
  if (withNotes && s.notes.length) { add('Notes', '700 40px Inter, sans-serif', '#7130d0', 16); s.notes.slice(0, 15).forEach(n => add(frShort(n.date) + ' · ' + n.text)); }
  // mesure avec retour à la ligne
  const wrap = (t: string, f: string, w: number) => { c.font = f; const out: string[] = []; t.split('\n').forEach(par => { let cur = ''; par.split(' ').forEach(wd => { const tr = cur ? cur + ' ' + wd : wd; if (c.measureText(tr).width > w && cur) { out.push(cur); cur = wd; } else cur = tr; }); out.push(cur); }); return out; };
  let H = P; const laid = lines.map(l => { const lh = parseInt(l.f.split(' ')[1]) * 1.35; const ws = wrap(l.t, l.f, W - 2 * P - (l.bar ? 0 : 0)); const h = ws.length * lh + (l.bar ? 22 : 0) + (l.gap || 12); const y = H; H += h; return { ...l, ws, lh, y }; });
  H += P;
  cv.width = W; cv.height = H;
  c.fillStyle = '#f3f4f9'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff'; c.beginPath(); (c as any).roundRect ? (c as any).roundRect(24, 24, W - 48, H - 48, 38) : c.rect(24, 24, W - 48, H - 48); c.fill();
  c.textBaseline = 'top';
  laid.forEach(l => {
    c.font = l.f; c.fillStyle = l.col || '#14141a';
    l.ws.forEach((t, i) => c.fillText(t, P, l.y + i * l.lh));
    if (l.bar) { const y = l.y + l.ws.length * l.lh; c.fillStyle = '#ebecf2'; c.fillRect(P, y, W - 2 * P, 12); c.fillStyle = l.bar[1]; c.fillRect(P, y, (W - 2 * P) * l.bar[0], 12); }
  });
  c.font = '400 24px Inter, sans-serif'; c.fillStyle = '#5e5e6e'; c.fillText('Créé avec Charpente', P, H - P + 10);
  return new Promise(res => cv.toBlob(b => res(b), 'image/png'));
}

export default function Bilan({ em, me, no }: { em: Emotion[]; me: Meal[]; no: Note[] }) {
  const toast = useToast();
  const [range, setRange] = useState<'7' | '30' | '90' | 'perso'>('30');
  const [from, setFrom] = useState(iso(addDays(new Date(), -29)));
  const [to, setTo] = useState(todayIso());
  const [withNotes, setWithNotes] = useState(false);
  const f = range === 'perso' ? from : iso(addDays(new Date(), -(+range - 1))), t = range === 'perso' ? to : todayIso();
  const s = useMemo(() => summarize(em, me, no, f, t), [em, me, no, f, t]);
  const mx = Math.max(1, ...s.fams.map(x => x.n));
  async function image() {
    const b = await toImage(s, withNotes);
    if (b) { const r = await shareFile('bilan-' + s.from + '-' + s.to + '.png', b, 'image/png'); if (r !== 'cancelled') toast('Image prête'); }
  }
  return <>
    <div className="no-print">
      <p className="muted" style={{ marginTop: 0 }}>Un résumé à montrer en rendez-vous. Tu choisis la période et ce que tu partages.</p>
      <Seg items={[['7', '7 jours'], ['30', '30 jours'], ['90', '3 mois'], ['perso', 'Dates']]} value={range} onChange={setRange} />
      {range === 'perso' && <div className="grid2"><label className="field"><span>Du</span><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label className="field"><span>Au</span><input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>}
      <label className="cell" style={{ background: 'var(--surface)', borderRadius: 16, marginBottom: 16 }}><input type="checkbox" checked={withNotes} onChange={e => setWithNotes(e.target.checked)} /><span className="grow">Inclure mes notes écrites</span></label>
    </div>
    <div className="print-area">
      <h2 style={{ marginTop: 0 }}>Bilan du {frDay(s.from)} au {frDay(s.to)}</h2>
      <div className="grid3" style={{ marginBottom: 16 }}>
        <div className="kpi t"><span className="note">Émotions</span><b>{s.nE}</b><span className="note">notées</span></div>
        <div className="kpi t-mandarine" style={{ background: 'var(--mandarine-pastel)' }}><span className="note">Repas</span><b>{s.nM}</b><span className="note">notés</span></div>
        <div className="kpi"><span className="note">Intensité</span><b>{s.avgInt ? dec(s.avgInt) : '–'}</b><span className="note">moyenne sur 5</span></div>
      </div>
      {s.fams[0] && <p className="context" style={{ margin: '0 4px 16px' }}>Famille la plus présente : <b>{s.fams[0].name.toLowerCase()}</b>{s.fams[1] ? ', puis ' + s.fams[1].name.toLowerCase() : ''}.</p>}
      <div className="card">
        <h3>Émotions</h3>
        <p style={{ marginTop: 0 }}>{s.nE ? `${s.nE} émotion${s.nE > 1 ? 's' : ''} notée${s.nE > 1 ? 's' : ''}, intensité moyenne ${dec(s.avgInt || 0)} sur 5.` : 'Aucune émotion notée sur la période.'}</p>
        {s.fams.map(x => <div key={x.id} style={{ marginBottom: 8 }}><div className="spread"><span><span className="dot" style={{ background: FAM_COLOR[x.id], marginRight: 8 }} />{x.name}</span><span className="note">{x.n} · intensité {dec(x.int || 0)}</span></div><div className="meter"><i style={{ width: (x.n / mx * 100) + '%', background: FAM_COLOR[x.id] }} /></div></div>)}
        {s.nuances.length > 0 && <p><b>Nuances fréquentes</b> : {s.nuances.map(([k, n]) => k.toLowerCase() + ' (' + n + ')').join(', ')}</p>}
        {s.body.length > 0 && <p><b>Dans le corps</b> : {s.body.map(([k, n]) => k.toLowerCase() + ' (' + n + ')').join(', ')}</p>}
      </div>
      <div className="card">
        <h3>Repas</h3>
        <p style={{ marginTop: 0 }}>{s.nM ? `${s.nM} repas noté${s.nM > 1 ? 's' : ''} : ${s.moments.map(([m, n]) => m.toLowerCase() + ' ' + n).join(', ')}.` : 'Aucun repas noté sur la période.'}</p>
        {s.nM > 0 && <ul style={{ paddingLeft: 20, margin: 0 }}><li>Faim avant : {word(HUNGER, s.hunger)}</li><li>Satiété après : {word(FULL, s.full)}</li>{s.comfort != null && <li>Confort digestif : {word(COMFORT, s.comfort)}</li>}{s.mealEmo.length > 0 && <li>Émotions autour des repas : {s.mealEmo.map(([k, n]) => famName(k).toLowerCase() + ' (' + n + ')').join(', ')}</li>}</ul>}
      </div>
      {s.strong.length > 0 && <div className="card"><h3>Moments intenses</h3><ul style={{ paddingLeft: 20, margin: 0 }}>{s.strong.map(e => <li key={e.id} style={{ marginBottom: 6 }}>{frShort(e.date)} · <b>{e.ter || e.sec || famName(e.fam)}</b> ({e.int} sur 5){e.note ? ' : ' + e.note : ''}</li>)}</ul></div>}
      {withNotes && s.notes.length > 0 && <div className="card"><h3>Notes</h3>{s.notes.map(n => <p key={n.id}><b>{frShort(n.date)}</b> · {n.text}</p>)}</div>}
    </div>
    <div className="grid2 no-print">
      <button className="btn go" onClick={() => window.print()}>PDF ou impression</button>
      <button className="btn soft" onClick={image}>Image</button>
    </div>
    <p className="note no-print">Sur iPhone, « PDF ou impression » ouvre l’aperçu : touche Partager pour l’enregistrer en PDF.</p>
  </>;
}
