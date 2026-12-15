import React from 'react';
import { Icon } from '../core/ui';
import { useKV, useRows } from '../core/hooks';
import { exportAll } from '../core/backup';
import { frLong, parse, todayIso } from '../core/util';
import { WeekHero } from '../sport/Sport';
import { Session, weekInfo } from '../sport/data';
import { useCuisine, curWeekId } from '../cuisine/store';
import { eventOf, mealLabel } from '../cuisine/Menu';
import { Art } from '../cuisine/Recettes';
import { MP } from '../cuisine/mp';
import { pending } from '../journal/Journal';
import type { Tab } from '../App';

function contextMsg(sessions: Session[]) {
  const t = todayIso(), w = weekInfo(sessions), dow = (new Date().getDay() + 6) % 7, left = 7 - dow;
  if (sessions.some(s => s.date === t)) return 'Séance faite aujourd’hui. Pense à boire et à bien dormir, c’est là que ça se construit.';
  if (w.count >= 5) return 'Ta semaine est pleine. Aujourd’hui, le repos compte autant que l’effort.';
  if (w.count >= 3) return 'Ta zone est atteinte cette semaine. Une séance de plus si l’envie est là, sinon profite.';
  const need = 3 - w.count;
  if (need >= left) return `Il reste ${left} jour${left > 1 ? 's' : ''} dans la semaine. Une séance courte compte autant qu’une longue.`;
  return 'Une séance de 20 minutes suffit pour avancer. Le lecteur s’occupe des repos.';
}

export default function Today({ go, openSettings }: { go: (t: Tab, s?: string) => void; openSettings: () => void }) {
  const sessions = (useRows('sessions') || []) as Session[];
  const [settings] = useKV<any>('settings', {});
  const c = useCuisine();
  const em = useRows('emotions') || [], me = useRows('meals') || [];
  const t = todayIso();
  const w = c.weekMap[curWeekId(c.prefs.shopDay)];
  const meals = w ? w.meals.map((m: any, i: number) => ({ m, i })).filter((x: any) => x.m.date === t && x.m.cov) : [];
  const logged = (me as any[]).filter(m => m.date === t);
  const hasData = sessions.length + em.length + me.length + c.recipes.length > 0;
  const lb = settings.lastBackup, old = hasData && (!lb || (parse(t).getTime() - parse(lb).getTime()) / 864e5 > 14);
  const feltToday = (em as any[]).some(e => e.date === t);
  return (
    <div className="page">
      <div className="page-h"><h1>Aujourd’hui</h1><button className="icon-btn" aria-label="Réglages et sauvegarde" onClick={openSettings}><Icon n="settings" /></button></div>
      <p className="muted" style={{ marginTop: -8 }}>{frLong(t)}</p>

      <WeekHero sessions={sessions} />
      <p className="context">{contextMsg(sessions)}</p>

      <div className="shortcuts t-lilas">
        <button className={'shortcut' + (feltToday ? ' on' : '')} onClick={() => go('journal', 'emotion')}>
          <span className="ico"><Icon n="heart" /></span>
          <span className="grow"><b>Comment je me sens ?</b><small>{feltToday ? 'Déjà noté aujourd’hui, tu peux en ajouter' : 'La roue des émotions, en trois touches'}</small></span>
          <span className="chev"><Icon n="next" /></span>
        </button>
        <button className="shortcut" onClick={() => go('journal', 'ecrire')}>
          <span className="ico"><Icon n="pen" /></span>
          <span className="grow"><b>Écrire</b><small>Quelques lignes, pour toi</small></span>
          <span className="chev"><Icon n="next" /></span>
        </button>
      </div>

      <h2>Repas du jour</h2>
      {meals.length ? <div className="list t-mandarine">{meals.map(({ m, i }: any) => {
        const e = eventOf(w, i), r = e && c.byId[e.rid], out = MP.isOut(w, i);
        const moment = m.s === 'midi' ? 'Déjeuner' : 'Dîner', done = logged.some((x: any) => x.moment === moment);
        return <div className="cell" key={i}>
          <Art r={out ? null : r} cat={c.cat} size={52} />
          <button className="grow" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0, minHeight: 44, cursor: 'pointer' }} onClick={() => go('cuisine')}>
            <span className="note" style={{ display: 'block' }}>{m.s === 'midi' ? 'Midi' : 'Soir'}</span>{out ? 'Je mange ailleurs' : r ? r.title : 'Rien de prévu'}<small>{out || !r ? '' : mealLabel(w, e, i)}</small></button>
          {done ? <span className="badge">Noté</span> : <button className="btn sm soft" onClick={() => { pending.meal = { moment, text: out || !r ? '' : r.title }; go('journal', 'repas'); }}>Noter</button>}
        </div>;
      })}</div> : <div className="card"><p style={{ margin: 0 }}>{w ? 'Pas de repas prévu aujourd’hui dans le menu.' : 'Pas encore de menu cette semaine.'}</p>
        <div className="row" style={{ marginTop: 12 }}><button className="btn sm soft t-mandarine" onClick={() => go('cuisine')}>Voir la cuisine</button><button className="btn sm" onClick={() => go('journal', 'repas')}>Noter un repas</button></div></div>}

      {old && <div className="card" style={{ marginTop: 16 }}>
        <p style={{ marginTop: 0 }}>{lb ? 'Ta dernière sauvegarde date de plus de deux semaines.' : 'Tu n’as pas encore fait de sauvegarde.'} Tes données ne vivent que sur ce téléphone.</p>
        <button className="btn soft wide" onClick={() => exportAll()}>Exporter une sauvegarde</button>
      </div>}
    </div>
  );
}
