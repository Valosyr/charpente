/* Bip discret et maintien de l'écran allumé, pour les minuteurs */
let ctx: AudioContext | null = null;
export function unlockAudio() {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* rien */ }
}
export function beep(times = 2) {
  try {
    if (!ctx) unlockAudio();
    if (!ctx) return;
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.28;
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.25);
    }
  } catch { /* rien */ }
  try { navigator.vibrate?.([180, 80, 180]); } catch { /* rien */ }
}

let lock: any = null;
export async function keepAwake(on: boolean) {
  try {
    const nav: any = navigator;
    if (on && nav.wakeLock && !lock) { lock = await nav.wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
