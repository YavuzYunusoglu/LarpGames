// Geçmiş oda yerine moderatörün tarayıcısında, içerik türü başına tutulur.
// Pozitif sıra numarası bu destede çekildi, negatif önceki destede kaldı.
// Eski sürümün pozitif sıra numaraları da aynı şekilde okunur.
import { store, shuffle, fold, trLower } from '../core/util.js';

const KEY = 'larrp.seen';
let mem;
let sessionStart;
const SESSION = 'larrp.seen.start';

// Önceki oturumdan yarım deste kaldıysa, karıştırdıktan sonra da
// bu oturumda gösterilmemiş kartları önce ver. Yenilemede sınırı koru.
function startSession() {
  const current = mem._n || 0;
  try {
    const saved = sessionStorage.getItem(SESSION);
    if (saved != null && +saved >= 0 && +saved <= current) return +saved;
    sessionStorage.setItem(SESSION, current);
  } catch {}
  return current;
}

if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (!e.key || e.key === KEY) {
    mem = null;
    if (e.newValue == null) sessionStart = 0;
  }
});

function keyOf(type, item) {
  const raw = typeof item === 'string' ? item : item.w || item.name || item.q || item.title ||
    (item.a && item.b ? item.a + '|' + item.b : JSON.stringify(item));
  const text = trLower(raw.normalize('NFC')).trim().replace(/\s+/g, ' ');
  if (type === 'scale') return text.split('|').map(s => s.trim()).sort().join('|');
  return ['clue', 'mime', 'tabu', 'head'].includes(type) ? fold(text) || text : text;
}

export function uniqueCards(type, items) {
  return [...new Map(items.map(item => [keyOf(type, item), item])).values()];
}

function history(type) {
  mem ||= store.get(KEY, {}) || {};
  sessionStart ??= startSession();
  if (!mem._normalized?.[type]) {
    const old = Object.entries(mem[type] || {}).sort((a, b) => a[1] - b[1]);
    mem[type] = Object.fromEntries(old.map(([k, n]) => [keyOf(type, k), n]));
    (mem._normalized ||= {})[type] = true;
  }
  return mem[type];
}

export function drawCards(type, items, count = 1) {
  if (!items.length || count < 1) return [];
  const pool = new Map(items.map(item => [keyOf(type, item), item]));
  const seen = history(type);
  const keys = [...pool.keys()];
  const result = [];
  while (result.length < count) {
    let first, last;
    let available = keys.filter(k => !Object.hasOwn(seen, k) || seen[k] < 0);
    if (!available.length) {
      // Yalnız seçili havuzu yenile. Diğer paketlerin geçmişi korunur.
      first = last = keys[0];
      for (const k of keys) {
        if (seen[k] < seen[first]) first = k;
        if (seen[k] > seen[last]) last = k;
      }
      for (const k of keys) seen[k] *= -1;
      available = keys;
    }
    // Önce elde olmayanları seç. Yeni desteyi son kartla veya eski
    // sırayla başlatma (iki kartta art arda tekrarı önlemek öncelikli).
    const unused = available.filter(k => !result.includes(k));
    let choices = unused.length ? unused : available;
    const newThisSession = choices.filter(k => !Object.hasOwn(seen, k) || Math.abs(seen[k]) <= sessionStart);
    if (newThisSession.length) choices = newThisSession;
    if (last !== undefined) {
      if (choices.length > 1) choices = choices.filter(k => k !== last);
      if (choices.length > 1) choices = choices.filter(k => k !== first);
    }
    const fresh = choices.filter(k => !Object.hasOwn(seen, k));
    const order = shuffle(fresh.length ? fresh : choices);
    if (last !== undefined) order.length = 1;
    for (const k of order) {
      mem._n = (mem._n || 0) + 1;
      Object.defineProperty(seen, k, { value: mem._n, writable: true, enumerable: true, configurable: true });
      result.push(k);
      if (result.length === count) break;
    }
  }
  // Çıkış ya da yenileme sırasında son kart kaybolmasın.
  store.set(KEY, mem);
  return result.map(k => pool.get(k));
}

export function clearSeen() {
  mem = {};
  sessionStart = 0;
  try { sessionStorage.removeItem(SESSION); } catch {}
  store.del(KEY);
}
