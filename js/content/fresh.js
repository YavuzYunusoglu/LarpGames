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
  const raw = typeof item === 'string' ? item : item.w || item.name || item.q || item.title || item.t ||
    (item.a && item.b ? item.a + '|' + item.b : JSON.stringify(item));
  const text = trLower(raw.normalize('NFC')).trim().replace(/\s+/g, ' ');
  if (type === 'scale') return text.split('|').map(s => s.trim()).sort().join('|');
  return ['clue', 'mime', 'tabu'].includes(type) ? fold(text) || text : text;
}

export function uniqueCards(type, items) {
  return [...new Map(items.map(item => [keyOf(type, item), item])).values()];
}

// Kalıcı depolama dolu veya kapalıysa yenilemede aynı sekmeden devam et.
function readHistory() {
  const saved = store.get(KEY);
  try {
    const backup = JSON.parse(sessionStorage.getItem(KEY));
    if (backup && (!saved || backup._n > saved._n)) return backup;
  } catch {}
  return saved || {};
}

function saveHistory() {
  const data = JSON.stringify(mem);
  try {
    localStorage.setItem(KEY, data);
  } catch {
    try { sessionStorage.setItem(KEY, data); } catch {}
    return;
  }
  try { sessionStorage.removeItem(KEY); } catch {}
}

function history(type) {
  mem ||= readHistory();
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
    // Önce bu oturumda hiç gösterilmeyen TÜM kartları değerlendir.
    // Alt paketin yenilenmiş kartları, geniş paketin eski oturumdan
    // kalan pozitif kayıtlarının önüne geçmemeli.
    const unseen = keys.filter(k => !Object.hasOwn(seen, k) || Math.abs(seen[k]) <= sessionStart);
    const active = unseen.length ? unseen : keys;
    let available = active.filter(k => !Object.hasOwn(seen, k) || seen[k] < 0);
    if (!available.length) {
      // Yalnız seçili havuzu yenile. Diğer paketlerin geçmişi korunur.
      first = active.reduce((a, b) => seen[a] < seen[b] ? a : b);
      last = keys.reduce((a, b) => Math.abs(seen[a]) > Math.abs(seen[b]) ? a : b);
      for (const k of active) seen[k] *= -1;
      available = active;
    }
    // Önce elde olmayanları seç. Yeni desteyi son kartla veya eski
    // sırayla başlatma (iki kartta art arda tekrarı önlemek öncelikli).
    const unused = available.filter(k => !result.includes(k));
    let choices = unused.length ? unused : available;
    if (last !== undefined) {
      if (choices.length > 1) choices = choices.filter(k => k !== last);
      if (choices.length > 1) choices = choices.filter(k => k !== first);
    }
    const fresh = choices.filter(k => !Object.hasOwn(seen, k));
    const order = shuffle(fresh.length ? fresh : choices);
    // Bir el destenin sonundan yeni desteye taşarsa, elde olmayan tek
    // kart önceki destenin ilk kartı olabilir. Bu durumda ikinci kartı
    // mutlaka değiştir. Sonraki çekiliş sayfa yenilendikten sonra da olabilir.
    const avoid = mem._avoid?.[type];
    if (avoid !== undefined) {
      delete mem._avoid[type];
      if (order.length > 1 && order[0] === avoid) [order[0], order[1]] = [order[1], order[0]];
    }
    if (last !== undefined) {
      order.length = 1;
      if (first === order[0] && active.length > 2) {
        const rest = active.filter(k => k !== first);
        (mem._avoid ||= {})[type] = rest.reduce((a, b) => seen[a] > seen[b] ? a : b);
      }
    }
    for (const k of order) {
      mem._n = (mem._n || 0) + 1;
      Object.defineProperty(seen, k, { value: mem._n, writable: true, enumerable: true, configurable: true });
      result.push(k);
      if (result.length === count) break;
    }
  }
  // Çıkış ya da yenileme sırasında son kart kaybolmasın.
  saveHistory();
  return result.map(k => pool.get(k));
}

export function clearSeen() {
  mem = {};
  sessionStart = 0;
  try { sessionStorage.removeItem(SESSION); sessionStorage.removeItem(KEY); } catch {}
  store.del(KEY);
}
