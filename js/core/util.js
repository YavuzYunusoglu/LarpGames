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

const SUFFIXES = [
  'lerinden', 'larından', 'lerinin', 'larının', 'lerini', 'larını', 'leriyle', 'larıyla',
  'ciler', 'cılar', 'çiler', 'çılar', 'likler', 'lıklar',
  'lerde', 'larda', 'lerden', 'lardan', 'lere', 'lara', 'leri', 'ları', 'ler', 'lar',
  'cilik', 'cılık', 'çilik', 'çılık', 'lik', 'lık', 'luk', 'lük', 'siz', 'sız', 'suz', 'süz',
  'ci', 'cı', 'cu', 'cü', 'çi', 'çı', 'çu', 'çü', 'li', 'lı', 'lu', 'lü',
  'nın', 'nin', 'nun', 'nün', 'dan', 'den', 'tan', 'ten', 'da', 'de', 'ta', 'te',
  'ya', 'ye', 'yı', 'yi', 'yu', 'yü', 'ın', 'in', 'un', 'ün', 'mak', 'mek',
];

// Kaba Türkçe gövde bulma: kopya ipucu tespiti için yeterli
export function stem(w) {
  let s = normWord(w);
  for (let pass = 0; pass < 2; pass++) {
    for (const suf of SUFFIXES) {
      if (s.endsWith(suf) && s.length - suf.length >= 3) {
        s = s.slice(0, -suf.length);
        break;
      }
    }
  }
  return fold(s);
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

// İki kelime "aynı" mı (ek, büyük/küçük harf, Türkçe karakter farkı gözetmeden)
export function sameWord(a, b) {
  const fa = fold(a), fb = fold(b);
  if (!fa || !fb) return false;
  if (fa === fb) return true;
  const sa = stem(a), sb = stem(b);
  if (sa === sb && sa.length >= 3) return true;
  // biri diğerinin başı ve fark küçükse (kedi / kedicik)
  const [short, long] = fa.length <= fb.length ? [fa, fb] : [fb, fa];
  if (short.length >= 4 && long.startsWith(short) && long.length - short.length <= 4) return true;
  return false;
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

export function vibrate(p = 30) {
  try {
    navigator.vibrate && navigator.vibrate(p);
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
