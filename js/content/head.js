// Alnımda Ne Var? — her satır bir kart. Sessiz Sinema'nın kategorileri de aynı destede kullanılır.
import { parseLines } from './who.js';
import { MIME_PACKS } from './party.js';

const RAW = [
  { id: 'unlu', name: 'Ünlüler & Tarih', emoji: '⭐', text: `
Mustafa Kemal Atatürk
Fatih Sultan Mehmet
Kanuni Sultan Süleyman
Nasreddin Hoca
Mevlana
Yunus Emre
Mimar Sinan
Barış Manço
Cem Karaca
Zeki Müren
Müslüm Gürses
Tarkan
Sezen Aksu
Ajda Pekkan
Kemal Sunal
Adile Naşit
Şener Şen
Cem Yılmaz
Naim Süleymanoğlu
Aziz Sancar
Sabiha Gökçen
Albert Einstein
Isaac Newton
Leonardo da Vinci
Mozart
Beethoven
Pablo Picasso
Vincent van Gogh
Kleopatra
Julius Caesar
Napolyon
Nikola Tesla
Marie Curie
Charlie Chaplin
Michael Jackson
Elvis Presley
Marilyn Monroe
Freddie Mercury
Bruce Lee
Muhammed Ali
Michael Jordan
Lionel Messi
Cristiano Ronaldo
Pele
Maradona
William Shakespeare
Neil Armstrong
Stephen Hawking
Kristof Kolomb
Agatha Christie` },
  { id: 'yiyecek', name: 'Yiyecek & İçecek', emoji: '🍕', text: `
Pizza
Lahmacun
İskender
Adana kebap
Çiğ köfte
Mantı
Yaprak sarma
Karnıyarık
Menemen
Simit
Börek
Kumpir
Midye dolma
Kokoreç
Baklava
Künefe
Sütlaç
Aşure
Lokum
Dondurma
Türk kahvesi
Çay
Ayran
Şalgam
Boza
Salep
Limonata
Suşi
Hamburger
Patates kızartması
Makarna
Patlamış mısır
Cips
Çikolata
Pamuk şeker
Karpuz
Nar
Ananas
Avokado
Hindistan cevizi
Muz
Limon
Soğan
Sarımsak
Turşu
Zeytin
Bal
Tahin pekmez
Sucuklu yumurta
Mercimek çorbası` },
  { id: 'yer', name: 'Yerler', emoji: '🗺️', text: `
Kapadokya
Ayasofya
Kız Kulesi
Galata Kulesi
Anıtkabir
Pamukkale
Efes
Nemrut Dağı
Sümela Manastırı
Kapalıçarşı
İstanbul Boğazı
Uludağ
Ağrı Dağı
Van Gölü
Çanakkale
Eyfel Kulesi
Mısır piramitleri
Çin Seddi
Özgürlük Heykeli
Pisa Kulesi
Tac Mahal
Big Ben
Kolezyum
Everest
Sahra Çölü
Amazon Ormanı
Niagara Şelalesi
Kuzey Kutbu
Japonya
Brezilya
Hawaii
Ay
Mars
Havalimanı
Hastane
Hayvanat bahçesi
Lunapark
Sinema
Kütüphane
Berber
Hamam
Stadyum
Mezarlık
Hapishane
Denizaltı
Uzay istasyonu
Metro
Düğün salonu
Köy kahvesi
Pazar yeri` },
  { id: 'esya', name: 'Eşyalar', emoji: '🎒', text: `
Telefon
Şemsiye
Diş fırçası
Tuvalet kâğıdı
Kumanda
Saç kurutma makinesi
Elektrik süpürgesi
Çamaşır makinesi
Buzdolabı
Çaydanlık
Tost makinesi
Yastık
Battaniye
Ayna
Tarak
Tırnak makası
Güneş gözlüğü
Kol saati
Cüzdan
Anahtar
Terlik
Çorap
Kravat
Topuklu ayakkabı
Mayo
Sırt çantası
Valiz
Çadır
El feneri
Çakmak
Mum
Balon
Uçurtma
Bisiklet
Kaykay
Trambolin
Gitar
Davul
Tavla
Satranç
Rubik küpü
Yapboz
Fotoğraf makinesi
Kulaklık
Hesap makinesi
Zımba
Makas
Çekiç
Merdiven
Yangın tüpü
Nazar boncuğu
Oklava` },
];
const own = RAW.map(({ id, name, emoji, text }) => ({ id, type: 'head', name, emoji, builtin: true, items: parseLines(text) }));
// deyim ve soyut kavramlar anlatılarak bulunması çok zor olduğundan alınmaz
const shared = MIME_PACKS.filter((p) => !['deyim', 'soyut'].includes(p.id)).map((p) => ({
  id: p.id, type: 'head', name: p.name, emoji: p.emoji, builtin: true, items: [...p.words.kolay, ...p.words.orta, ...(p.words.zor || [])],
}));
export const HEAD_PACKS = [...own, ...shared];
