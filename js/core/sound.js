// Ses ve titreşim uyarıları. Dosya indirmez: sesler tarayıcıda üretilir. Ayarlar'dan kapatılabilir.
import { store, vibrate } from './util.js';

const KEY = 'larrp.sound';
export const soundPrefs = () => ({ sound: true, vibrate: true, ...(store.get(KEY) || {}) });
export const setSoundPrefs = (p) => store.set(KEY, { ...soundPrefs(), ...p });

let ac = null;
// Tarayıcılar sesi ilk dokunuştan önce açtırmaz: ilk dokunuşta hazırla
function wake() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ac && AC) ac = new AC();
    if (ac && ac.state !== 'running') ac.resume();
  } catch {}
}
if (typeof window !== 'undefined' && window.addEventListener) {
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, wake, { passive: true });
}

// [frekans, başlangıç sn, süre sn, ses]
const TUNES = {
  turn: [[660, 0, .12], [880, .13, .2]],
  good: [[784, 0, .09], [1175, .09, .16]],
  pass: [[330, 0, .12, .5]],
  bad: [[220, 0, .22, .7]],
  tick: [[1000, 0, .04, .4]],
  end: [[523, 0, .13], [659, .13, .13], [784, .26, .13], [1047, .39, .35]],
  time: [[440, 0, .15], [440, .2, .15], [330, .4, .3]],
};
const BUZZ = { turn: [70, 50, 70], end: [90, 60, 90, 60, 160], time: 220 };

export function sound(name) {
  const p = soundPrefs();
  if (p.vibrate && BUZZ[name]) vibrate(BUZZ[name]);
  if (!p.sound || !ac || ac.state !== 'running' || !TUNES[name]) return;
  try {
    const t0 = ac.currentTime + .01;
    for (const [f, at, len, vol = 1] of TUNES[name]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(.16 * vol, t0 + at + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
      o.connect(g).connect(ac.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + .03);
    }
  } catch {}
}
