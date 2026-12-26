// Oyuncu simgesi ve rengi. Seçim bu cihazda saklanır; odaya katılırken moderatöre gider.
import { store, pick } from './util.js';
import { winter } from './season.js';
import { BADGES, FESTIVE, TRIMS } from './badges.js';

export const FACES = Object.keys(BADGES);
export const HUE_NAMES = ['Kırmızı', 'Turuncu', 'Sarı', 'Yeşil', 'Turkuaz', 'Mavi', 'Mor', 'Pembe'];
export const HUES = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];
const KEY = 'larrp.avatar';

// Oyun rozetli eski cihaz ve oda kayıtlarını, rengi ve süsü koruyarak taşı.
// Bu kimlikler yeni seçimlere ve rastgele karakterlere girmez.
const retired = new Map(Object.entries({
  spy:'alien', wolf:'raccoon', clue:'bee', head:'knight', tabu:'punk',
  city:'mushroom', agents:'penguin', mime:'mummy', truth:'cat', fake:'pirate',
  herd:'panda', fib:'oracle', who:'axolotl', stock:'scientist', draw:'dragon',
  quip:'frog', clash:'yeti', wave:'octopus', bomb:'ninja', derby:'lion',
}));
// İlk sürümlerdeki emoji seçimlerini de aynı geçişten geçir.
const oldFaces = new Map([
  [0x1f98a, 'fox'], [0x1f43c, 'herd'], [0x1f438, 'quip'], [0x1f981, 'derby'], [0x1f419, 'wave'],
  [0x1f984, 'draw'], [0x1f427, 'agents'], [0x1f41d, 'clue'], [0x1f989, 'owl'], [0x1f422, 'head'],
  [0x1f996, 'clash'], [0x1f42c, 'who'], [0x1f431, 'larp'], [0x1f436, 'wolf'], [0x1f435, 'truth'],
  [0x1f428, 'fib'], [0x1f47b, 'ghost'], [0x1f916, 'robot'], [0x1f47d, 'spy'], [0x1f920, 'outlaw'],
  [0x1f9d9, 'mage'], [0x1f977, 'bomb'], [0x1f9db, 'count'], [0x1f921, 'palyacos'], [0x1f355, 'tabu'],
  [0x1f335, 'city'], [0x1f680, 'rocket'], [0x26a1, 'stock'], [0x1f525, 'flame'], [0x1f3b8, 'fake'],
].map(([code, key]) => [String.fromCodePoint(code), key]));

export function okAvatar(a) {
  if (!a || !HUES.includes(a.c)) return null;
  const key = oldFaces.get(a.e) || a.e;
  const e = retired.get(key) || key;
  if (!FACES.includes(e)) return null;
  const av = { e, c: a.c };
  if (typeof a.trim === 'string' && Object.hasOwn(TRIMS, a.trim)) av.trim = a.trim;
  return av;
}
const classics = FACES.filter(e => !Object.hasOwn(FESTIVE, e));
export const availableFaces = () => winter ? FACES : classics;
export const randomAvatar = () => ({ e: pick(availableFaces()), c: pick(HUES) });
export function myAvatar() {
  const saved = store.get(KEY);
  const a = okAvatar(saved) || randomAvatar();
  if (a.e !== saved?.e || a.c !== saved?.c || a.trim !== saved?.trim) store.set(KEY, a);
  return a;
}
export const setMyAvatar = (a) => store.set(KEY, a);

// Odadaki yüzler: oyun ekranları yalnız ad/kimlik bilir, simgeyi buradan bulur
let byKey = new Map();
export function setFaces(players) {
  byKey = new Map();
  for (const p of players || []) {
    const face = okAvatar(p.av);
    if (face) { byKey.set(p.name, face); byKey.set(p.id, face); }
  }
}
export const faceOf = (id, name) => byKey.get(id) || byKey.get(name) || null;
