// Tekrarı önleme: odayı kuran cihaz, daha önce çıkan kelime/mekân/soruları hatırlar.
// Yeni oyunda önce hiç çıkmamışlar (karışık sırayla), onlar bitince en eskiden çıkanlar gelir.
import { store, shuffle } from '../core/util.js';

const KEY = 'larrp.seen';
const MAX = 5000; // tür başına hatırlanan en fazla öğe
let mem = null;
let saveT = null;
const load = () => mem || (mem = store.get(KEY, {}) || {});
function save() {
  if (saveT) return;
  saveT = setTimeout(() => {
    saveT = null;
    store.set(KEY, mem);
  }, 300);
}

export function contentKey(x) {
  if (x == null) return '';
  if (typeof x === 'string') return x;
  if (x.w) return x.w;
  if (x.name) return x.name;
  if (x.q) return x.q;
  if (x.title) return x.title;
  if (x.a && x.b) return `${x.a}|${x.b}`;
  return JSON.stringify(x).slice(0, 80);
}

// İlk kullanılacak öğe başta olacak şekilde sıralar
export function freshOrder(type, items, kf = contentKey) {
  if (!type) return shuffle(items);
  const seen = load()[type] || {};
  const fresh = [], old = [];
  for (const it of items) (seen[kf(it)] ? old : fresh).push(it);
  // eskiler: en uzun zaman önce çıkan önce; aynı yaştakiler arasında karışık
  const o = shuffle(old).sort((a, b) => seen[kf(a)] - seen[kf(b)]);
  return [...shuffle(fresh), ...o];
}
// pop() ile tüketilecek indeks destesi (sondaki ilk çekilir)
export function freshDeckIdx(type, items, kf = contentKey) {
  const idx = new Map(items.map((it, i) => [it, i]));
  return freshOrder(type, items, kf).reverse().map((it) => idx.get(it));
}

export function markSeen(type, item, kf = contentKey) {
  if (!type || item == null) return;
  const m = load();
  const s = m[type] || (m[type] = {});
  m._n = (m._n || 0) + 1;
  s[kf(item)] = m._n;
  const keys = Object.keys(s);
  if (keys.length > MAX) {
    keys.sort((a, b) => s[a] - s[b]);
    for (const k of keys.slice(0, keys.length - MAX)) delete s[k];
  }
  save();
}

export function clearSeen() {
  mem = {};
  store.del(KEY);
}
