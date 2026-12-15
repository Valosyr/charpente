import React, { useEffect, useState } from 'react';
import { beep, unlockAudio } from './sound';
import { Icon } from './ui';

/* Minuteurs de recette : visibles en haut de l'écran, quel que soit l'onglet */
type T = { id: string; label: string; end: number; total: number; paused?: number; done?: boolean };
let timers: T[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export function startTimer(label: string, sec: number) {
  unlockAudio();
  timers = [...timers.filter(t => t.label !== label), { id: Math.random().toString(36).slice(2), label, end: Date.now() + sec * 1000, total: sec }];
  emit();
}
const fmt = (s: number) => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60), r = s % 60; return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0'); };

export function TimersBar() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set(x => x + 1); subs.add(f); const t = setInterval(() => {
    let ch = false;
    timers.forEach(x => { if (!x.done && !x.paused && x.end <= Date.now()) { x.done = true; ch = true; beep(3); } });
    if (ch) emit(); else if (timers.some(x => !x.done && !x.paused)) f();
  }, 500); return () => { subs.delete(f); clearInterval(t); }; }, []);
  if (!timers.length) return null;
  return (
    <div className="timers no-print" role="region" aria-label="Minuteurs">
      {timers.map(t => {
        const left = t.paused ? t.paused : (t.end - Date.now()) / 1000;
        return (
          <div key={t.id} className={'timer' + (t.done ? ' done' : '')} role="timer">
            <span className="l">{t.done ? 'Terminé · ' : ''}{t.label}</span>
            <b>{t.done ? '0:00' : fmt(left)}</b>
            {!t.done && <button className="icon-btn" aria-label={t.paused ? 'Reprendre' : 'Pause'} onClick={() => { if (t.paused) { t.end = Date.now() + t.paused * 1000; t.paused = undefined; } else t.paused = (t.end - Date.now()) / 1000; emit(); }}><Icon n={t.paused ? 'play' : 'pause'} /></button>}
            <button className="icon-btn" aria-label="Fermer le minuteur" onClick={() => { timers = timers.filter(x => x !== t); emit(); }}><Icon n="close" /></button>
          </div>
        );
      })}
    </div>
  );
}
