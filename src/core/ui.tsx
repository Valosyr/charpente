import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { frShort } from './util';

/* Icônes au trait (famille Lucide) */
const P: Record<string, string> = {
  today: 'M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z',
  cuisine: 'M3.5 11h17v1.5a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7zM8 7.5c0-1.6 1.2-1.9 1.2-3.5M12 7.5c0-1.6 1.2-1.9 1.2-3.5M16 7.5c0-1.6 1.2-1.9 1.2-3.5',
  sport: 'M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11',
  journal: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  evolution: 'M4 19h16M6 15l4-5 3 3 5-7',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  play: 'M7 4.5v15l12-7.5z',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  pause: 'M8 5v14M16 5v14',
  timer: 'M12 13.5m-7.5 0a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M12 9.5v4l2.5 2M9.5 3h5',
  cart: 'M3 9.5h18l-1.8 9.5a1.5 1.5 0 0 1-1.5 1.2H6.3a1.5 1.5 0 0 1-1.5-1.2zM8.5 9.5l3.5-6 3.5 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  home: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'
};
export function Icon({ n, size }: { n: string; size?: number }) {
  return <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" style={size ? { width: size, height: size } : undefined}><path d={P[n] || ''} /></svg>;
}

/* Feuille modale */
export function Sheet({ title, onClose, children, full, tone }: { title: string; onClose: () => void; children: React.ReactNode; full?: boolean; tone?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const y = window.scrollY; const b = document.body;
    b.style.position = 'fixed'; b.style.top = -y + 'px'; b.style.left = '0'; b.style.right = '0';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => { b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; window.scrollTo(0, y); document.removeEventListener('keydown', onKey); };
  }, []);
  return (
    <div className="sheet-bg" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'sheet ' + (full ? 'full ' : '') + (tone ? 't-' + tone : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="sheet-top"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon n="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

/* Messages éphémères */
type ToastT = { msg: string; label?: string; fn?: () => void } | null;
const ToastCtx = createContext<(msg: string, label?: string, fn?: () => void) => void>(() => {});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<ToastT>(null);
  const timer = useRef<any>(null);
  const show = useCallback((msg: string, label?: string, fn?: () => void) => {
    setT({ msg, label, fn }); clearTimeout(timer.current); timer.current = setTimeout(() => setT(null), label ? 6000 : 2600);
  }, []);
  return <ToastCtx.Provider value={show}>{children}{t && <div className="toast" role="status"><span>{t.msg}</span>{t.label && <button onClick={() => { t.fn?.(); setT(null); }}>{t.label}</button>}</div>}</ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

/* Anneau de progression */
export function Ring({ value, max, color, label, sub }: { value: number; max: number; color: string; label: string; sub: string }) {
  const c = 264, p = Math.min(value / max, 1) * c;
  return (
    <div className="ring" role="img" aria-label={label}>
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--verre-bord)" strokeWidth="11" />{p > 0 && <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${p} ${c}`} />}</svg>
      <div><b>{value}</b><span className="note" style={{ color: 'var(--texte)' }}>{sub}</span></div>
    </div>
  );
}

/* Courbe simple, mesurée sur la largeur du conteneur */
export function LineChart({ pts, color, unit, height = 180, band }: { pts: { date: string; v: number }[]; color: string; unit?: string; height?: number; band?: [number, number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(e => setW(Math.max(200, e[0].contentRect.width)));
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  const h = height, p = { l: 36, r: 12, t: 18, b: 24 };
  if (!pts.length) return <div ref={ref}><p className="note" style={{ textAlign: 'center', padding: '24px 0' }}>Pas encore de données</p></div>;
  const vs = pts.map(x => x.v); let lo = Math.min(...vs), hi = Math.max(...vs); if (lo === hi) { lo -= 1; hi += 1; } const pd = (hi - lo) * .15; lo -= pd; hi += pd;
  const X = (i: number) => p.l + (pts.length === 1 ? (w - p.l - p.r) / 2 : i / (pts.length - 1) * (w - p.l - p.r));
  const Y = (v: number) => p.t + (hi - v) / (hi - lo) * (h - p.t - p.b);
  const d = pts.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.v).toFixed(1)).join('');
  const L = pts.length - 1;
  const grid = [0, 1, 2].map(k => { const v = lo + (hi - lo) * (k + .5) / 3; return <g key={k}><line x1={p.l} x2={w - p.r} y1={Y(v)} y2={Y(v)} stroke="var(--separateur)" /><text x={p.l - 6} y={Y(v) + 4} textAnchor="end">{Math.round(v)}</text></g>; });
  return (
    <div ref={ref}>
      <svg className="chart" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Courbe de ${pts[0].v} à ${pts[L].v}${unit || ''}`}>
        {band && <rect x={p.l} width={w - p.l - p.r} y={Y(Math.min(band[1], hi))} height={Math.max(0, Y(Math.max(band[0], lo)) - Y(Math.min(band[1], hi)))} fill="var(--menthe-pastel)" rx="6" />}
        {grid}
        <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((x, i) => <circle key={i} cx={X(i)} cy={Y(x.v)} r={i === L ? 6 : 3.5} fill={color} />)}
        <text x={Math.min(X(L), w - p.r)} y={Y(pts[L].v) - 12} textAnchor={L ? 'end' : 'middle'} style={{ fill: 'var(--texte)', fontWeight: 700 }}>{String(pts[L].v).replace('.', ',')}{unit}</text>
        {[0, L].filter((v, i, a) => a.indexOf(v) === i).map(i => <text key={'d' + i} x={X(i)} y={h - 4} textAnchor={pts.length === 1 ? 'middle' : i ? 'end' : 'start'}>{frShort(pts[i].date)}</text>)}
      </svg>
    </div>
  );
}

export function Chips<T = any>({ items, value, onChange, small }: { items: [T, string][]; value: T | T[]; onChange: (v: any) => void; small?: boolean }) {
  const on = (v: T) => Array.isArray(value) ? value.includes(v) : value === v;
  return <div className="chips">{items.map(([v, l]) => <button key={String(v)} type="button" className={'chip' + (small ? ' sm' : '')} aria-pressed={on(v)} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

export function Seg<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: any) => void }) {
  return <div className="seg" role="group">{items.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

/* Échelle de 1 à 5 */
export function Scale({ value, onChange, labels }: { value: number | null; onChange: (v: number | null) => void; labels?: string[] }) {
  return (
    <div>
      <div className="scale">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-pressed={value === n} aria-label={labels ? labels[n - 1] : String(n)} onClick={() => onChange(value === n ? null : n)}>{n}</button>)}</div>
      {labels && <div className="spread note" style={{ marginTop: 4 }}><span>{labels[0]}</span><span>{labels[4]}</span></div>}
    </div>
  );
}

/* État vide : icône, titre, texte, action facultative */
export function Empty({ icon, title, children, action, onAction }: { icon: string; title: string; children?: React.ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div className="empty">
      <span className="ico"><Icon n={icon} size={28} /></span>
      <b>{title}</b>
      {children && <p>{children}</p>}
      {action && <button className="btn go" onClick={onAction}>{action}</button>}
    </div>
  );
}
