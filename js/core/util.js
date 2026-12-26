// Genel yardımcılar

export const rid = (n = 10) => {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  const r = crypto.getRandomValues(new Uint8Array(n));
  for (const x of r) s += a[x % a.length];
  return s;
};

export const makeCode = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const r = crypto.getRandomValues(new Uint8Array(4));
  for (const x of r) s += a[x % a.length];
  return s;
};

export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (arr) => arr[rand(arr.length)];
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Dakika ayarları: 3 dakikanın altında yarım, üstünde birer dakika oynar
export const halfStep = (v, up) => ((up ? v < 3 : v <= 3) ? 0.5 : 1);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- localStorage (her erişim korumalı) ----
export const store = {
  get(k, d = null) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

// ---- Türkçe metin işlemleri ----
export const trLower = (s) => (s || '').toLocaleLowerCase('tr-TR');
export const trUpper = (s) => (s || '').toLocaleUpperCase('tr-TR');

export function normWord(s) {
  return trLower(s).trim().replace(/[^a-zçğıöşüâîû0-9]/g, '');
}
export function fold(s) {
  return normWord(s)
    .replace(/[çc]/g, 'c').replace(/ğ/g, 'g').replace(/[ıiîİ]/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/[üûu]/g, 'u').replace(/â/g, 'a');
}

// Türkçe ekler (fold edilmiş hâlleriyle: ı→i, ü→u, ş→s, ğ→g)
const CASES = '(?:(?:y|n)?(?:i|u)|(?:y|n)?(?:e|a)|(?:n?(?:d|t)(?:e|a)n?)|n?(?:i|u)n|yl(?:e|a)|l(?:e|a))';
const OWNER = '(?:(?:i|u)?m(?:(?:i|u)z)?|s(?:i|u)|l(?:e|a)r(?:i|u))';
const INFLECT = new RegExp(`^(?:l(?:e|a)r)?${OWNER}?${CASES}?$`); // kedi → kediler, kedilerin, kedimi…
const DERIVE = new RegExp(`^(?:c(?:i|u)k|(?:c|s)(?:i|u)(?:z|l(?:i|u)k)?|l(?:i|u)(?:k)?)(?:l(?:e|a)r)?${CASES}?$`); // kedicik, balıkçı, gözlük, şekerli…
const PLURAL = new RegExp(`^l(?:e|a)r${CASES}?$`);
const VOWEL = /[aeiou]$/;

// uzun kelime = kısa kelime + ek mi? (kökün son harfi yumuşayabilir: kitap → kitabı, çiçek → çiçeği)
function isForm(short, long, derive) {
  if (short.length < 2 || long.length <= short.length) return false;
  let rest = null;
  if (long.startsWith(short)) rest = long.slice(short.length);
  else {
    const soft = { p: 'b', t: 'd', k: 'g', c: 'c' }[short.at(-1)];
    if (soft && short.length >= 4 && long.startsWith(short.slice(0, -1) + soft)) {
      rest = long.slice(short.length);
      if (!/^[aeiou]/.test(rest)) return false; // yumuşama yalnız ünlüyle başlayan ekten önce olur
    }
  }
  if (!rest) return false;
  // kısa köklerde yalnız çoğul: "alt/altın", "tel/telsiz", "kar/karı" ayrı kelimelerdir
  if (short.length < 4) return PLURAL.test(rest);
  // ünlüyle biten kök kaynaştırma harfi ister (kale → kaleyi); tek "m" (kale/kalem) ek sayılmaz
  if (VOWEL.test(short) && /^[aeiou]/.test(rest)) return false;
  if (!VOWEL.test(short) && /^(?:y|s(?:i|u)$|n)/.test(rest)) return false;
  if (rest === 'm' || rest === 'la' || rest === 'le') return false;
  return INFLECT.test(rest) || (derive && DERIVE.test(rest));
}

export function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// İki kelime "aynı" mı: büyük/küçük harf, Türkçe karakter ve çekim eki farkı gözetmeden.
// derive: true ise aynı kökten türeyenler de aynı sayılır (şeker / şekerlik) — ipucu elemesi için.
export function sameWord(a, b, { derive = false } = {}) {
  const fa = fold(a), fb = fold(b);
  if (!fa || !fb) return false;
  if (fa === fb) return true;
  if (isForm(fa, fb, derive) || isForm(fb, fa, derive)) return true;
  // iki çekimli hâl: kedinin / kedileri
  const n = Math.min(fa.length, fb.length);
  for (let k = n - 1; k >= 4; k--) {
    const root = fa.slice(0, k);
    if (fb.startsWith(root) && /^l(?:e|a)r/.test(fa.slice(k)) && /^l(?:e|a)r/.test(fb.slice(k)) && isForm(root, fa) && isForm(root, fb)) return true;
  }
  return false;
}
// Tahmin doğru mu: aynı kelime ya da uzun kelimede tek harflik yazım hatası
export function rightGuess(guess, word) {
  if (sameWord(guess, word)) return true;
  const g = fold(guess), w = fold(word);
  return w.length >= 7 && g[0] === w[0] && lev(g, w) <= 1;
}
export function similarWord(a, b) {
  const fa = fold(a), fb = fold(b);
  return fa.length >= 5 && fb.length >= 5 && lev(fa, fb) <= 1;
}

// ---- dış script yükleme (PeerJS, QR) ----
const loaded = {};
export function loadScript(src) {
  if (!loaded[src]) {
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => res();
      s.onerror = () => {
        delete loaded[src];
        rej(new Error('Yüklenemedi: ' + src));
      };
      document.head.appendChild(s);
    });
  }
  return loaded[src];
}

// Ekran kilitlenmesin (moderatör cihazı için)
let wakeLock = null;
export async function keepAwake(on = true) {
  try {
    if (on && 'wakeLock' in navigator) {
      if (!wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => (wakeLock = null));
      }
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && keepAwake.want) keepAwake(true);
});

// iOS Safari: çizim yüzeyinde çift dokunma/sıkıştırma yakınlaştırmasını ve sayfa kaymasını tamamen kapatır
export function lockTouch(el) {
  if (!el) return () => {};
  const stop = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  const evs = ['touchstart', 'touchmove', 'touchend', 'dblclick', 'gesturestart', 'gesturechange'];
  evs.forEach((t) => el.addEventListener(t, stop, { passive: false }));
  return () => evs.forEach((t) => el.removeEventListener(t, stop));
}

// Sekme arkadayken de düzenli çalışan sayaç: sayfa zamanlayıcıları arka planda yavaşlatılır, işçininki yavaşlatılmaz
export function ticker(fn, ms) {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${+ms})`], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = fn;
    let t = null;
    w.onerror = () => { t ||= setInterval(fn, ms); };
    return () => { w.terminate(); clearInterval(t); URL.revokeObjectURL(url); };
  } catch {
    const t = setInterval(fn, ms);
    return () => clearInterval(t);
  }
}

export function vibrate(p = 30) {
  try {
    const off = (store.get('larrp.sound') || {}).vibrate === false;
    // 8–25 ms'lik titreşimi çoğu telefonun motoru hissettirmez
    if (!off && navigator.vibrate) navigator.vibrate(typeof p === 'number' ? Math.max(40, p) : p);
  } catch {}
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

// ortak saat: istemci, moderatörün saatine göre kayma düzeltir
export const clock = {
  offset: 0,
  now() {
    return Date.now() + this.offset;
  },
};

export function fmtTime(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(t / 60), s = t % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
