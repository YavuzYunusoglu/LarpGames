// Bağlantı yöntemlerini tek arayüzde toplar
import { FIREBASE_CONFIG } from '../../config.js';
import { store } from '../core/util.js';

export function getFbConfig() {
  const urlFb = new URLSearchParams(location.hash.split('?')[1] || '').get('fb');
  if (urlFb) {
    try { return JSON.parse(decodeURIComponent(escape(atob(urlFb)))); } catch {}
  }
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

export async function clientTransport(kind, code, pid, getName, h) {
  if (kind === 'fb') {
    const { joinFB } = await import('./fb.js');
    return joinFB(code, getFbConfig(), pid, getName, h);
  }
  const { joinP2P } = await import('./p2p.js');
  return joinP2P(code, pid, getName, h);
}

export function joinUrl(code, kind) {
  const base = location.origin + location.pathname;
  let q = kind === 'fb' ? '?n=fb' : '';
  // Firebase ayarı depoda değil, sadece bu cihazdaysa linke ekle ki oyuncular da bağlanabilsin
  if (kind === 'fb' && !FIREBASE_CONFIG && store.get('larrp.fbConfig')) q += '&fb=' + encodeFb(store.get('larrp.fbConfig'));
  return `${base}#/j/${code}${q}`;
}
