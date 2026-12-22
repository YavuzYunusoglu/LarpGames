// Hazır + kullanıcının kendi paketleri
import { SPY_PACKS } from './spy.js';
import { CLUE_PACKS } from './clue.js';
import { AGENT_PACKS } from './agents.js';
import { FIB_PACKS } from './fib.js';
import { WHO_PACKS } from './who.js';
import { DRAW_PACKS } from './draw.js';
import { STOCK_PACKS } from './stock.js';
import { QUIP_PACKS, HERD_PACKS, SCALE_PACKS, MIME_PACKS } from './party.js';
import { TABU_PACKS } from './tabu.js';
import { CITY_PACKS } from './city.js';
import { HEAD_PACKS } from './head.js';
import { familyPack } from './family.js';
import { store, rid } from '../core/util.js';

const KEY = 'larrp.packs';
const BUILTIN = { spy: SPY_PACKS, clue: CLUE_PACKS, agents: AGENT_PACKS, fib: FIB_PACKS, who: WHO_PACKS, draw: DRAW_PACKS, stock: STOCK_PACKS, quip: QUIP_PACKS, herd: HERD_PACKS, scale: SCALE_PACKS, mime: MIME_PACKS, tabu: TABU_PACKS, city: CITY_PACKS, head: HEAD_PACKS };

export const PACK_TYPES = {
  spy: { name: 'Casus Kim? kategorileri', emoji: '🕵️' },
  clue: { name: 'Tek İpucu kelime paketleri', emoji: '💡' },
  agents: { name: 'Gölge Ajanlar operasyon dosyaları', emoji: '🕶️' },
  fib: { name: 'Yalancı Ansiklopedi soruları', emoji: '📚' },
  who: { name: 'Kim Yazdı? soruları', emoji: '✍️' },
  draw: { name: 'Çizgi Zinciri başlangıç cümleleri', emoji: '🖍️' },
  stock: { name: 'Tahmin Borsası oyun & film listeleri', emoji: '📈' },
  quip: { name: 'Kapışma Arenası & Lafı Yapıştır soruları', emoji: '🥊' },
  herd: { name: 'Sürü Psikolojisi soruları', emoji: '🐑' },
  scale: { name: 'Dalga Boyu skalaları', emoji: '📡' },
  mime: { name: 'Sessiz Sinema kategorileri', emoji: '🎭' },
  tabu: { name: 'Tabu kartları', emoji: '🚫' },
  city: { name: 'İsim Şehir Hayvan kategorileri', emoji: '🏙️' },
  head: { name: 'Alnımda Ne Var? kartları', emoji: '🤔' },
};

// İçe aktarılan/kayıtlı setin yalnız geçerli kısımlarını alır; kullanılabilir içerik yoksa null.
// Okurken de uygulanır: eski sürümde kabul edilmiş bozuk bir set artık sayfayı çökertmez.
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const strs = (a) => (Array.isArray(a) ? a.map(str).filter(Boolean) : []);
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const LINES = (x) => str(x) || null;
const ITEM = {
  spy: (x) => x && str(x.name) && { name: str(x.name), roles: strs(x.roles).length ? strs(x.roles) : ['Ziyaretçi'] },
  fib: (x) => x && str(x.q) && str(x.a) && { q: str(x.q), a: str(x.a), alt: strs(x.alt), decoys: strs(x.decoys) },
  scale: (x) => x && str(x.a) && str(x.b) && { a: str(x.a), b: str(x.b) },
  tabu: (x) => x && str(x.w) && { w: str(x.w), ban: strs(x.ban), ...(['kolay', 'orta', 'zor'].includes(x.lv) && { lv: x.lv }) },
  stock: (x) => {
    if (!x || !str(x.name) || !num(x.year)) return null;
    const base = { name: str(x.name), img: /^(\d+|https?:\/\/[^\s"'()\\]+)$/i.test(String(x.img || '')) ? String(x.img) : '', year: x.year };
    if (x.film) return num(x.imdb) && x.year > 1880 && x.imdb >= 1 && x.imdb <= 10 ? { ...base, imdb: x.imdb, film: true } : null;
    return x.year > 1970 && num(x.price) && x.price >= 0 && num(x.score) && x.score >= 0 && x.score <= 100
      ? { ...base, price: x.price, score: x.score, meta: num(x.meta) && x.meta >= 1 && x.meta <= 100 ? x.meta : null } : null;
  },
  who: LINES, draw: LINES, quip: LINES, herd: LINES, city: LINES, head: LINES,
};
function cleanPack(p) {
  if (!p || typeof p !== 'object' || !Object.hasOwn(BUILTIN, p.type) || !str(p.name)) return null;
  const out = { id: str(p.id) || undefined, type: p.type, name: str(p.name).slice(0, 60), emoji: str(p.emoji).slice(0, 8), builtin: false, ...(p.adult === true && { adult: true }) };
  if (p.type === 'clue' || p.type === 'mime') {
    const w = p.words || {};
    out.words = { kolay: strs(w.kolay), orta: strs(w.orta), zor: strs(w.zor) };
    return out.words.kolay.length + out.words.orta.length + out.words.zor.length ? out : null;
  }
  if (p.type === 'agents') {
    out.scenarios = (Array.isArray(p.scenarios) ? p.scenarios : []).filter((s) => s && str(s.title)).map((s) => ({ title: str(s.title), text: str(s.text) }));
    out.flavors = Object.fromEntries(Object.entries(p.flavors && typeof p.flavors === 'object' ? p.flavors : {}).map(([k, v]) => [k, strs(v)]).filter(([, v]) => v.length));
    return out.scenarios.length || Object.keys(out.flavors).length ? out : null;
  }
  if (p.type === 'spy') out.desc = str(p.desc);
  out.items = (Array.isArray(p.items) ? p.items : []).map(ITEM[p.type]).filter(Boolean);
  return out.items.length ? out : null;
}

export const customPacks = () => {
  const all = store.get(KEY, []);
  return (Array.isArray(all) ? all : []).map(cleanPack).filter((p) => p && p.id);
};
// Aile modu odanın tercihidir; oda her hamlede söyler. all: true → set sayfasında her şey görünür
let family = false;
export const setFamily = (on) => (family = !!on);
const mild = {};
export function packsFor(type, { all } = {}) {
  const own = customPacks().filter((p) => p.type === type);
  if (!family || all) return [...(BUILTIN[type] || []), ...own];
  mild[type] ||= (BUILTIN[type] || []).map(familyPack).filter(Boolean);
  return [...mild[type], ...own.map(familyPack).filter(Boolean)];
}
export function getPack(type, id) {
  return packsFor(type).find((p) => p.id === id);
}
export function savePack(p) {
  const all = customPacks();
  if (!p.id || p.builtin) p = { ...p, id: 'c_' + rid(6), builtin: false };
  const i = all.findIndex((x) => x.id === p.id);
  if (i >= 0) all[i] = p;
  else all.push(p);
  store.set(KEY, all);
  return p;
}
export function deletePack(id) {
  store.set(KEY, customPacks().filter((p) => p.id !== id));
}

// İçe aktarma: tek paket, paket dizisi ya da {packs:[...]} kabul eder
// Paylaşım linki: paketi doğrulanmış hâliyle okur, bozuksa null
export const readPack = (p) => cleanPack({ ...p, id: undefined });

export function importPacks(json) {
  let data = typeof json === 'string' ? JSON.parse(json) : json;
  if (data && data.packs) data = data.packs;
  if (!Array.isArray(data)) data = [data];
  let n = 0;
  for (const p of data) {
    const c = cleanPack(p);
    if (!c) continue;
    const exists = customPacks().find((x) => x.id === c.id);
    savePack({ ...c, id: exists ? c.id : undefined });
    n++;
  }
  return n;
}
export function exportPacks() {
  return JSON.stringify({ app: 'LarpGames', version: 1, packs: customPacks() }, null, 2);
}
