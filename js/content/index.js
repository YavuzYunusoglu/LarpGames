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
import { store, rid } from '../core/util.js';

const KEY = 'larrp.packs';
const BUILTIN = { spy: SPY_PACKS, clue: CLUE_PACKS, agents: AGENT_PACKS, fib: FIB_PACKS, who: WHO_PACKS, draw: DRAW_PACKS, stock: STOCK_PACKS, quip: QUIP_PACKS, herd: HERD_PACKS, scale: SCALE_PACKS, mime: MIME_PACKS, tabu: TABU_PACKS };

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
};

export const customPacks = () => store.get(KEY, []);
export function packsFor(type) {
  return [...(BUILTIN[type] || []), ...customPacks().filter((p) => p.type === type)];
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
export function importPacks(json) {
  let data = typeof json === 'string' ? JSON.parse(json) : json;
  if (data && data.packs) data = data.packs;
  if (!Array.isArray(data)) data = [data];
  let n = 0;
  for (const p of data) {
    if (!p || !BUILTIN[p.type] || !p.name) continue;
    if (p.type === 'spy' && !Array.isArray(p.items)) continue;
    if ((p.type === 'clue' || p.type === 'mime') && !p.words) continue;
    if (p.type === 'agents' && !p.scenarios && !p.flavors) continue;
    if (['fib', 'who', 'draw', 'stock', 'quip', 'herd', 'scale', 'tabu'].includes(p.type) && !Array.isArray(p.items)) continue;
    const exists = customPacks().find((x) => x.id === p.id);
    savePack({ ...p, id: exists ? p.id : undefined, builtin: false });
    n++;
  }
  return n;
}
export function exportPacks() {
  return JSON.stringify({ app: 'LarpGames', version: 1, packs: customPacks() }, null, 2);
}
