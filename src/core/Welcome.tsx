import React from 'react';
import { Sheet } from './ui';
import { getKV, setKV } from './db';

/* Accueil au premier lancement : trois étapes, puis on n'en parle plus */
export default function Welcome({ onClose, openSettings }: { onClose: () => void; openSettings: () => void }) {
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone;
  async function done(then?: () => void) {
    const s = await getKV<any>('settings', {});
    await setKV('settings', { ...s, welcomed: true });
    onClose(); then?.();
  }
  return (
    <Sheet title="Bienvenue dans Charpente" onClose={() => done()} tone="menthe">
      <div className="welcome">
        <p style={{ marginTop: 0 }}>Sport, cuisine et journal au même endroit. Tout reste sur ce téléphone : pas de compte, pas de serveur.</p>
        <ol>
          <li><b>{standalone ? 'App installée' : 'Installe l’app'}</b><span>{standalone ? 'Elle s’ouvre en plein écran et marche hors ligne.' : 'Dans Safari : Partager, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis l’icône.'}</span></li>
          <li><b>Importe tes recettes</b><span>Dans le planificateur de repas, touche « Sauvegarder mes données », puis importe le fichier ici.</span></li>
          <li><b>Pense à sauvegarder</b><span>Un export de temps en temps suffit. L’app te le rappelle au bout de deux semaines.</span></li>
        </ol>
        <button className="btn go big wide" onClick={() => done(openSettings)}>Importer une sauvegarde</button>
        <button className="btn wide" style={{ marginTop: 8 }} onClick={() => done()}>Plus tard</button>
      </div>
    </Sheet>
  );
}
