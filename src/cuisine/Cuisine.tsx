import React, { useEffect, useRef } from 'react';
import { Seg } from '../core/ui';
import { useCuisine, closePastWeeks } from './store';
import Menu from './Menu';
import Courses from './Courses';
import Recettes from './Recettes';
import Plus from './Plus';
import type { Tab } from '../App';

export default function Cuisine({ sub, go }: { sub?: string; go: (t: Tab, s?: string) => void }) {
  const c = useCuisine();
  const view = sub === 'courses' || sub === 'recettes' || sub === 'plus' ? sub : 'menu';
  const closed = useRef(false);
  useEffect(() => { if (c.loaded && !closed.current) { closed.current = true; closePastWeeks(c); } }, [c.loaded]);
  return (
    <div className="page">
      <div className="page-h"><h1>Cuisine</h1></div>
      <Seg items={[['menu', 'Menu'], ['courses', 'Courses'], ['recettes', 'Recettes'], ['plus', 'Plus']]} value={view} onChange={v => go('cuisine', v === 'menu' ? undefined : v)} />
      {!c.loaded ? null : view === 'menu' ? <Menu c={c} go={go} /> : view === 'courses' ? <Courses c={c} /> : view === 'recettes' ? <Recettes c={c} /> : <Plus c={c} />}
    </div>
  );
}
