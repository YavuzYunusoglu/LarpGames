// ÇEVİRİ — Kod Türkçe yazılır; başka dil seçiliyse html şablonları çizilmeden önce çevrilir.
// Sözlük (js/en.js) Türkçe metni anahtar olarak kullanır; {0} {1} araya giren değerlerin yeridir ve
// çeviride yerleri değişebilir. Sözlükte olmayan metin Türkçe kalır: yeni oyun eklemek için çeviri şart değildir.
// Eksikleri görmek için: node --expose-internals tests/strings.cjs
export const template = { on: null };

const mark = (i) => `\u0001${i}\u0002`;
const MARK = /\u0001(\d+)\u0002/g;
const ATTR = new Set(['title', 'placeholder', 'aria-label', 'alt', 'label', 'cover', 'pickLabel', 'detail', 'text']);
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
export const keyOf = (strings) => tidy(strings.map((s, i) => (i ? `{${i - 1}}` : '') + s).join(''));

// Şablonu metin ve öznitelik parçalarına ayırır. raw: işaretli ham metin, key: sözlük anahtarı, ids: alan numaraları
function scan(strings) {
  const src = strings.map((s, i) => (i ? mark(i - 1) : '') + s).join('');
  const segs = [], kind = {}; // kind: alan no → 'text' | öznitelik adı
  const add = (from, to, k) => {
    const raw = src.slice(from, to), ids = [];
    const key = tidy(raw.replace(MARK, (_, n) => `{${ids.push(+n) - 1}}`));
    for (const n of ids) kind[n] = k;
    segs.push({ from, to, raw, key, ids, k });
  };
  let i = 0;
  while (i < src.length) {
    if (src[i] !== '<') {
      let j = src.indexOf('<', i);
      if (j < 0) j = src.length;
      add(i, j, 'text');
      i = j;
      continue;
    }
    if (src.startsWith('<!--', i)) { i = src.indexOf('-->', i) + 3; continue; }
    // etiket: tırnaklı değerleri ve öznitelik adlarını izle
    i++;
    while (i < src.length && src[i] !== '>') {
      const m = /^([\w:@-]+)=/.exec(src.slice(i, i + 40));
      if (m && /\s/.test(src[i - 1])) {
        i += m[0].length;
        const q = src[i];
        if (q === '"' || q === "'") {
          const j = src.indexOf(q, i + 1);
          add(i + 1, j, m[1]);
          i = j + 1;
        } else {
          let j = i;
          while (j < src.length && !/[\s>]/.test(src[j])) j++;
          add(i, j, m[1]);
          i = j;
        }
      } else i++;
    }
    i++;
  }
  return { src, segs, kind };
}
export const segments = (strings) => scan(strings).segs.filter((s) => s.k === 'text' || ATTR.has(s.k));

let dict = null, pats = [];
const memo = new Map();
const letters = /\p{L}/u;

function byPattern(key) {
  if (key.length < 3) return null;
  for (const p of pats) {
    const m = p.re.exec(key);
    if (m) return p.to.replace(/\{(\d+)\}/g, (_, n) => t(m[+n + 1]));
  }
  return null;
}
// "A · B" ya da "koşul → sonuç" gibi birleştirilmiş metinler parça parça çevrilir
function bySplit(key) {
  for (const sep of [' · ', ' → ', ': ']) {
    const parts = key.split(sep);
    if (parts.length < 2) continue;
    const done = parts.map(t);
    return done.some((x, i) => x !== parts[i]) ? done.join(sep) : null;
  }
  return null;
}
// Baştaki simge ve sondaki işaret/sayı dışında kalan çekirdek: "🐺 Kurt Adam", "Köylü ×3"
function byCore(key) {
  const m = /^([^\p{L}“]*)(.*?)([^\p{L}”]*)$/su.exec(key);
  return m && (m[1] || m[3]) && Object.hasOwn(dict, m[2]) ? m[1] + dict[m[2]] + m[3] : null;
}
// "{0} kart" gibi çok kısa kalıplar yalnız sayıyla eşleşir; "Ünlü kişi" gibi içeriği bozmaz
const UNIT = /^\{0\} (sn|dk|kişi|kelime|oyun|kategori|kart|cümle|soru|skala|mekân|senaryo|galibiyet|yeni)$/;

// Sade metin (düz ya da içine değer konmuş). Bilinmeyen metin aynen döner.
export function t(s) {
  if (!dict || typeof s !== 'string' || !letters.test(s)) return s;
  const hit = memo.get(s);
  if (hit !== undefined) return hit;
  let out = s;
  const key = tidy(s);
  if (Object.hasOwn(dict, key)) out = s.replace(s.trim(), () => dict[key]);
  else out = byPattern(key) ?? bySplit(key) ?? byCore(key) ?? s;
  if (memo.size > 3000) memo.clear();
  memo.set(s, out);
  return out;
}

const cache = new WeakMap();
function compile(strings) {
  const { src, segs, kind } = scan(strings);
  let out = '', at = 0;
  for (const s of segs) {
    if ((s.k !== 'text' && !ATTR.has(s.k)) || !Object.hasOwn(dict, s.key)) continue;
    const tr = dict[s.key].replace(/\{(\d+)\}/g, (_, n) => mark(s.ids[+n]));
    out += src.slice(at, s.from) + /^\s*/.exec(s.raw)[0] + tr + (s.raw.trim() ? /\s*$/.exec(s.raw)[0] : '');
    at = s.to;
  }
  out += src.slice(at);
  const order = [], parts = [];
  let last = 0;
  for (const m of out.matchAll(MARK)) {
    parts.push(out.slice(last, m.index));
    order.push(+m[1]);
    last = m.index + m[0].length;
  }
  parts.push(out.slice(last));
  return { parts, order, live: order.map((n) => kind[n] === 'text' || ATTR.has(kind[n])) };
}

export function use(d) {
  dict = d;
  memo.clear();
  // en uzun sabit kısmı olan kalıp önce denenir
  pats = Object.keys(d).filter((k) => /\{\d+\}/.test(k) && k.replace(/\{\d+\}/g, '').replace(/[^\p{L}]/gu, '').length > 1)
    .map((k) => ({ to: d[k], n: k.replace(/\{\d+\}/g, '').length, re: new RegExp('^' + k.split(/\{\d+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(UNIT.test(k) ? '([\\d.,+−/-]+)' : '(.+?)') + '$', 'su') }))
    .sort((a, b) => b.n - a.n);
  template.on = (raw, strings, values) => {
    let c = cache.get(strings);
    if (!c) cache.set(strings, (c = compile(strings)));
    return raw(c.parts, ...c.order.map((n, i) => {
      const v = values[n];
      return c.live[i] && typeof v === 'string' ? t(v) : v;
    }));
  };
  for (const f of ['alert', 'confirm', 'prompt']) {
    const real = window[f].bind(window);
    window[f] = (m, ...x) => real(t(m), ...x);
  }
}
