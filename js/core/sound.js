// Ses ve titreşim uyarıları. Dosya indirmez: sesler tarayıcıda üretilir. Ayarlar'dan kapatılabilir.
import { store, vibrate } from './util.js';

const KEY = 'larrp.sound';
export const soundPrefs = () => ({ sound: true, vibrate: true, ...(store.get(KEY) || {}) });
export const setSoundPrefs = (p) => store.set(KEY, { ...soundPrefs(), ...p });
// iPhone'da ve bazı tarayıcılarda titreşim hiç yok
export const canVibrate = () => typeof navigator !== 'undefined' && !!navigator.vibrate;

let ac = null;
// Tarayıcılar sesi ilk dokunuştan önce açtırmaz: ilk dokunuşta hazırla
function wake() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ac && AC) ac = new AC();
    if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
}
if (typeof window !== 'undefined' && window.addEventListener) {
  // Safari parmağın değmesini (pointerdown) dokunuş saymaz, kalkmasını sayar; o yüzden hepsi dinlenir.
  // capture: düğmenin kendi sesi çalmadan önce hazır olsun
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, wake, { passive: true, capture: true });
  // telefon kilitlenip açılınca ya da arama gelince ses durur
  document.addEventListener('visibilitychange', () => { if (ac && !document.hidden) wake(); });
}

// [frekans, başlangıç sn, süre sn, ses] — telefon hoparlörü 500 Hz altını çok kısık verir
const TUNES = {
  turn: [[784, 0, .14], [1047, .15, .24]],
  step: [[880, 0, .12, .5]],
  good: [[1047, 0, .09], [1568, .09, .18]],
  pass: [[660, 0, .13, .7]],
  bad: [[587, 0, .14], [523, .15, .26]],
  tick: [[1200, 0, .05, .6]],
  end: [[784, 0, .13], [988, .13, .13], [1175, .26, .13], [1568, .39, .38]],
  time: [[880, 0, .16], [880, .21, .16], [660, .42, .34]],
};
const BUZZ = { turn: [90, 60, 90], step: 60, good: 50, pass: 40, bad: [120, 60, 120], end: [120, 60, 120, 60, 220], time: 300 };
const LOUD = .45;

function play(name) {
  try {
    const t0 = ac.currentTime + .01;
    for (const [f, at, len, vol = 1] of TUNES[name]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(LOUD * vol, t0 + at + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
      o.connect(g).connect(ac.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + .03);
    }
  } catch {}
}

let last = 0;
export function sound(name) {
  const now = Date.now();
  // aşama sesi, az önce çalan asıl uyarının (süre bitti, doğru, tabu) üstüne binmesin
  if (name === 'step' && now - last < 1200) return;
  if (name !== 'tick') last = now;
  const p = soundPrefs();
  if (p.vibrate && BUZZ[name]) vibrate(BUZZ[name]);
  if (!p.sound || !ac || !TUNES[name]) return;
  if (ac.state === 'running') return play(name);
  // ses henüz açılıyorsa bekle; geç açılırsa bayat uyarıyı çalma
  try { ac.resume().then(() => { if (Date.now() - now < 500) play(name); }, () => {}); } catch {}
}
