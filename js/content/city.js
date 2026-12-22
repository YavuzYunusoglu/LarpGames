// İsim Şehir Hayvan — her satır bir kategori
import { parseLines } from './who.js';

const RAW = [
  { id: 'klasik', name: 'Klasik', emoji: '📝', text: `
İsim
Şehir
Hayvan
Bitki
Eşya
Ülke` },
  { id: 'gundelik', name: 'Gündelik', emoji: '🏠', text: `
Yiyecek ya da içecek
Meslek
Ünlü kişi
Renk
Giysi ya da aksesuar
Vücut bölümü
Okulda bulunan bir şey
Mutfakta bulunan bir şey
Spor dalı` },
  { id: 'eglence', name: 'Film, Müzik & Oyun', emoji: '🎬', text: `
Film ya da dizi
Şarkı adı
Şarkıcı ya da grup
Kurgusal karakter
Dijital oyun
Marka
Kitap ya da yazar` },
  { id: 'komik', name: 'Komik', emoji: '😂', text: `
Kediye verilecek kötü bir isim
İlk buluşmada söylenmeyecek kelime
Anneye söylenen bahane
Uçağa alınmayan bir şey
Çöpte bulunca sevineceğin şey
Süper güç
Öfkelenince söylenen kelime` },
];
export const CITY_PACKS = RAW.map(({ id, name, emoji, text }) => ({ id, type: 'city', name, emoji, builtin: true, items: parseLines(text) }));
