// Oyuncu simgesi ve rengi. Seçim bu cihazda saklanır; odaya katılırken moderatöre gider.
import { store, pick } from './util.js';

export const FACES = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐧', '🐝', '🦉', '🐢', '🦖', '🐬', '🐱', '🐶', '🐵', '🐨', '👻', '🤖', '👽', '🤠', '🧙', '🥷', '🧛', '🤡', '🍕', '🌵', '🚀', '⚡', '🔥', '🎸'];
export const HUES = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];
const KEY = 'larrp.avatar';

export const okAvatar = (a) => (a && FACES.includes(a.e) && HUES.includes(a.c) ? { e: a.e, c: a.c } : null);
export const randomAvatar = () => ({ e: pick(FACES), c: pick(HUES) });
export function myAvatar() {
  let a = okAvatar(store.get(KEY));
  if (!a) store.set(KEY, (a = randomAvatar()));
  return a;
}
export const setMyAvatar = (a) => store.set(KEY, a);

// Odadaki yüzler: oyun ekranları yalnız ad/kimlik bilir, simgeyi buradan bulur
let byKey = new Map();
export function setFaces(players) {
  byKey = new Map();
  for (const p of players || []) if (p.av) { byKey.set(p.name, p.av); byKey.set(p.id, p.av); }
}
export const faceOf = (id, name) => byKey.get(id) || byKey.get(name) || null;
