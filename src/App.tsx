import React, { useEffect, useState } from 'react';
import { Icon } from './core/ui';
import { askPersist, getKV, setKV } from './core/db';
import Today from './today/Today';
import Cuisine from './cuisine/Cuisine';
import Sport from './sport/Sport';
import Journal from './journal/Journal';
import Evolution from './evolution/Evolution';
import Settings from './core/Settings';
import { TimersBar } from './core/timers';
import Welcome from './core/Welcome';
import { useKV } from './core/hooks';

export type Tab = 'today' | 'cuisine' | 'sport' | 'journal' | 'evolution';
export type Nav = { tab: Tab; sub?: string };
const TABS: [Tab, string, string][] = [
  ['today', 'Aujourd’hui', 'menthe'], ['cuisine', 'Cuisine', 'mandarine'], ['sport', 'Sport', 'menthe'], ['journal', 'Journal', 'lilas'], ['evolution', 'Évolution', 'lagon']
];

export default function App() {
  const [nav, setNav] = useState<Nav>(() => {
    const h = location.hash.slice(1).split('/');
    return TABS.some(t => t[0] === h[0]) ? { tab: h[0] as Tab, sub: h[1] } : { tab: 'today' };
  });
  const [settings, setSettings] = useState(false);
  const [st, , stLoaded] = useKV<any>('settings', {});
  const [hideWelcome, setHideWelcome] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getKV<any>('settings', {});
      if (!s.firstRun) {
        const p = await askPersist();
        await setKV('settings', { ...s, firstRun: new Date().toISOString(), persistAsked: p });
      }
    })();
  }, []);
  useEffect(() => {
    const f = () => { const h = location.hash.slice(1).split('/'); if (TABS.some(t => t[0] === h[0])) setNav({ tab: h[0] as Tab, sub: h[1] }); };
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => { history.replaceState(null, '', '#' + nav.tab + (nav.sub ? '/' + nav.sub : '')); window.scrollTo(0, 0); }, [nav.tab, nav.sub]);

  const go = (tab: Tab, sub?: string) => setNav({ tab, sub });
  const tone = TABS.find(t => t[0] === nav.tab)![2];
  return (
    <div className={'app t-' + tone}>
      <main className="view" key={nav.tab}>
      {nav.tab === 'today' && <Today go={go} openSettings={() => setSettings(true)} />}
      {nav.tab === 'cuisine' && <Cuisine sub={nav.sub} go={go} />}
      {nav.tab === 'sport' && <Sport sub={nav.sub} go={go} />}
      {nav.tab === 'journal' && <Journal sub={nav.sub} go={go} />}
      {nav.tab === 'evolution' && <Evolution go={go} />}
      </main>
      {stLoaded && st.firstRun && !st.welcomed && !hideWelcome && <Welcome onClose={() => setHideWelcome(true)} openSettings={() => setSettings(true)} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
      <TimersBar />
      <nav className="tabbar" aria-label="Onglets">
        {TABS.map(([id, label, t]) => (
          <button key={id} className={'t-' + t} aria-current={nav.tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon n={id} />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
