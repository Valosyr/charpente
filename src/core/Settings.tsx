import React, { useEffect, useRef, useState } from 'react';
import { Sheet, useToast } from './ui';
import { askPersist, isPersisted, db, TABLES } from './db';
import { exportAll, planImport, ImportPlan } from './backup';
import { useKV } from './hooks';
import { frDay } from './util';

export default function Settings({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [persist, setPersist] = useState<boolean | null>(null);
  const [settings] = useKV<any>('settings', {});
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [err, setErr] = useState('');
  const [usage, setUsage] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    isPersisted().then(setPersist);
    navigator.storage?.estimate?.().then(e => { if (e.usage != null) setUsage((e.usage / 1048576).toFixed(1).replace('.', ',') + ' Mo utilisés'); }).catch(() => {});
  }, []);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setErr('');
    try { setPlan(planImport(await f.text())); } catch (x: any) { setErr(x.message || 'Import impossible.'); }
  }
  async function apply(mode: 'merge' | 'replace') {
    if (!plan) return;
    try { await plan.apply(mode); toast(mode === 'merge' ? 'Données fusionnées' : 'Données remplacées'); setPlan(null); }
    catch (x: any) { setErr('Import interrompu : ' + (x.message || x)); }
  }
  async function wipe() {
    await db.transaction('rw', TABLES.map(t => (db as any)[t]), async () => { for (const t of TABLES) await (db as any)[t].clear(); });
    setConfirmWipe(false); toast('Toutes les données ont été effacées');
  }

  return (
    <Sheet title="Réglages et sauvegarde" onClose={onClose} tone="menthe">
      <h3>Stockage sur ce téléphone</h3>
      <div className="list">
        <div className="cell"><span className="grow">Stockage persistant<small>{persist === true ? 'Le navigateur ne videra pas tes données de lui-même.' : persist === false ? 'Le navigateur pourrait libérer l’espace s’il en manque. Installe l’app sur l’écran d’accueil pour l’obtenir.' : 'Statut inconnu sur ce navigateur.'}</small></span>
          <span className={'badge' + (persist ? '' : ' plain')}>{persist === true ? 'Actif' : persist === false ? 'Non accordé' : 'Inconnu'}</span></div>
        {persist !== true && <div className="cell"><button className="btn soft" onClick={async () => setPersist(await askPersist())}>Demander à nouveau</button></div>}
        {usage && <div className="cell"><span className="grow muted">{usage}</span></div>}
      </div>
      <p className="note">Aucune donnée ne quitte ce téléphone : pas de compte, pas de serveur. La seule copie en dehors, c’est la sauvegarde que tu fais toi-même.</p>

      <h3>Sauvegarde</h3>
      <div className="card">
        <p style={{ marginTop: 0 }}>{settings.lastBackup ? 'Dernière sauvegarde le ' + frDay(settings.lastBackup) + '.' : 'Aucune sauvegarde faite pour l’instant.'}</p>
        <button className="btn go wide" onClick={async () => { const r = await exportAll(); if (r !== 'cancelled') toast('Sauvegarde prête'); }}>Exporter mes données</button>
        <p className="note">Sur iPhone, choisis « Enregistrer dans Fichiers » dans la feuille de partage.</p>
        <button className="btn wide" style={{ marginTop: 8 }} onClick={() => file.current?.click()}>Importer une sauvegarde</button>
        <input ref={file} type="file" accept="application/json,.json" className="sr" onChange={pick} aria-label="Fichier de sauvegarde" />
        <p className="note">Accepte une sauvegarde de Charpente ou celle du planificateur de repas (bouton « Sauvegarder mes données »).</p>
        {err && <p className="warn" role="alert">{err}</p>}
      </div>

      {plan && (
        <div className="card pastel">
          <h3>{plan.kind === 'charpente' ? 'Sauvegarde de Charpente' : 'Sauvegarde du planificateur'}</h3>
          <ul style={{ margin: '0 0 12px', paddingLeft: 20 }}>{plan.summary.map(s => <li key={s}>{s}</li>)}</ul>
          <div className="stack">
            <button className="btn go wide" onClick={() => apply('merge')}>Fusionner avec mes données</button>
            <button className="btn wide" onClick={() => apply('replace')}>Remplacer {plan.kind === 'charpente' ? 'toutes mes données' : 'la partie cuisine'}</button>
            <button className="btn wide" onClick={() => setPlan(null)}>Annuler</button>
          </div>
        </div>
      )}

      <h3>Zone sensible</h3>
      {!confirmWipe ? <button className="btn danger wide" onClick={() => setConfirmWipe(true)}>Effacer toutes les données</button> : (
        <div className="card"><p style={{ marginTop: 0 }}>Tout sera supprimé de ce téléphone, sans retour possible. Fais une sauvegarde avant si tu veux la garder.</p>
          <div className="row"><button className="btn danger grow" onClick={wipe}>Tout effacer</button><button className="btn grow" onClick={() => setConfirmWipe(false)}>Garder</button></div></div>
      )}
      <p className="note" style={{ textAlign: 'center', marginTop: 24 }}>Charpente · version {__APP_VERSION__}</p>
    </Sheet>
  );
}
