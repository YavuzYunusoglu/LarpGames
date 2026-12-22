// Sıkıştırma, metne çevirme ve şifreleme. Set paylaşma linki ve moderatör yedeği kullanır.
const enc = new TextEncoder(), dec = new TextDecoder();

export function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64(s) {
  const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
async function pipe(bytes, stream, limit = Infinity) {
  const out = [];
  let n = 0;
  const r = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > limit) throw new Error('İçerik çok büyük');
    out.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const c of out) { all.set(c, at); at += c.length; }
  return all;
}
// İlk bayt biçimi söyler: 1 sıkıştırılmış, 0 düz (eski tarayıcı)
export async function squeeze(obj) {
  const raw = enc.encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'undefined') {
    try { return join(1, await pipe(raw, new CompressionStream('deflate-raw'))); } catch {}
  }
  return join(0, raw);
}
const join = (flag, b) => { const o = new Uint8Array(b.length + 1); o[0] = flag; o.set(b, 1); return o; };
export async function unsqueeze(bytes, limit = 2e6) {
  const body = bytes.subarray(1);
  if (bytes[0] === 1) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Tarayıcın bu linki açamıyor; tarayıcını güncelle.');
    return JSON.parse(dec.decode(await pipe(body, new DecompressionStream('deflate-raw'), limit)));
  }
  if (bytes[0] !== 0 || body.length > limit) throw new Error('Link bozuk ya da eksik');
  return JSON.parse(dec.decode(body));
}

// ---- şifreli yedek (AES-GCM). Yalnız güvenli bağlantıda (https/localhost) vardır.
export const canSeal = () => typeof crypto !== 'undefined' && !!crypto.subtle;
export const newKey = () => toB64(crypto.getRandomValues(new Uint8Array(32)));
const key = (k, use) => crypto.subtle.importKey('raw', fromB64(k), 'AES-GCM', false, [use]);
export async function seal(k, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(k, 'encrypt'), await squeeze(obj)));
  return toB64(iv) + '.' + toB64(d);
}
export async function unseal(k, s) {
  const [iv, d] = String(s).split('.');
  return unsqueeze(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await key(k, 'decrypt'), fromB64(d))), 2e7);
}
