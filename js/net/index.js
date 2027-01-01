// Bağlantı yöntemlerini tek arayüzde toplar
import { FIREBASE_CONFIG, SITE } from '../../config.js';
import { store } from '../core/util.js';

// Davet linkindeki Firebase ayarı (varsa). Adres değişince kaybolur; katılırken okunup istemciyle saklanır.
export function linkFbConfig() {
  const urlFb = new URLSearchParams(location.hash.split('?')[1] || '').get('fb');
  if (!urlFb) return null;
  // eski linklerde kodlanmamış '+' işareti boşluğa dönüşür
  try { return JSON.parse(decodeURIComponent(escape(atob(urlFb.replace(/ /g, '+'))))); } catch { return null; }
}
export function getFbConfig() {
  return store.get('larrp.fbConfig') || FIREBASE_CONFIG || null;
}
export const fbFromRepo = () => !!FIREBASE_CONFIG;

export function encodeFb(cfg) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));
}

// Yapıştırılan Firebase yapılandırmasını (JSON ya da JS nesnesi) ayrıştırır
export function parseFbConfig(text) {
  const keys = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const out = {};
  for (const k of keys) {
    const m = text.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) out[k] = m[1];
  }
  if (!out.databaseURL || !out.apiKey) return null;
  return out;
}

export async function hostTransport(kind, code, h) {
  if (kind === 'fb') {
    const { hostFB } = await import('./fb.js');
    return hostFB(code, getFbConfig(), h);
  }
  const { hostP2P } = await import('./p2p.js');
  return hostP2P(code, h);
}

// me: { pid, key, sid } — key yalnız moderatörle paylaşılan gizli anahtar, sid bu sekmenin numarası
export async function clientTransport(kind, code, me, getHello, h, fb) {
  if (kind === 'fb') {
    const { joinFB } = await import('./fb.js');
    return joinFB(code, fb || getFbConfig(), me, getHello, h);
  }
  const { joinP2P } = await import('./p2p.js');
  return joinP2P(code, me, getHello, h);
}

export const onLocalhost = () => /^(localhost|127\.|\[::1\])/.test(location.hostname);
// Başka telefonda da açılacak adres
export const siteBase = () => (SITE && onLocalhost() ? SITE : location.origin + location.pathname);

export function joinUrl(code, kind) {
  const base = siteBase();
  let q = kind === 'fb' ? '?n=fb' : '';
  // Firebase ayarı depoda değil, sadece bu cihazdaysa linke ekle ki oyuncular da bağlanabilsin
  if (kind === 'fb' && !FIREBASE_CONFIG && store.get('larrp.fbConfig')) q += '&fb=' + encodeURIComponent(encodeFb(store.get('larrp.fbConfig')));
  return `${base}#/j/${code}${q}`;
}
