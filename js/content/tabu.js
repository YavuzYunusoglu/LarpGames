// Tabu — her satır: "Kelime: yasak1, yasak2, yasak3, yasak4, yasak5"
const RAW = [
  {
    id: 'esya', name: 'Eşyalar', emoji: '🧸',
    text: `
Telefon: arama, mesaj, ekran, akıllı, şarj
Şemsiye: yağmur, ıslanmak, açmak, sap, kapalı
Ayna: yansıma, bakmak, cam, yüz, kırık
Saat: zaman, dakika, kol, akrep, yelkovan
Anahtar: kapı, kilit, açmak, ev, kaybetmek
Yastık: uyku, yatak, baş, kılıf, kuş tüyü
Gözlük: göz, lens, görmek, cam, numara
Merdiven: basamak, çıkmak, kat, inmek, asansör
Bavul: valiz, tatil, eşya, seyahat, tekerlek
Mum: ateş, ışık, doğum günü, elektrik, balmumu
Buzdolabı: soğuk, mutfak, yiyecek, dondurucu, beyaz eşya
Kalem: yazmak, kâğıt, mürekkep, silgi, uç
Battaniye: örtü, soğuk, yatak, kış, sıcak
Çanta: omuz, okul, taşımak, el, sırt
Televizyon: kanal, kumanda, dizi, ekran, izlemek
Bisiklet: pedal, tekerlek, sürmek, zincir, iki
Balon: şişirmek, hava, patlamak, doğum günü, uçmak
Pusula: yön, kuzey, iğne, harita, kaybolmak
Takvim: gün, ay, yıl, tarih, duvar
Makas: kesmek, kâğıt, keskin, kuaför, iki
`,
  },
  {
    id: 'yemek', name: 'Yiyecek & İçecek', emoji: '🍕',
    text: `
Pizza: İtalyan, hamur, peynir, dilim, sipariş
Simit: susam, çay, halka, fırın, kahvaltı
Baklava: şerbet, fıstık, tatlı, Gaziantep, yufka
Döner: et, ekmek, dürüm, şiş, tavuk
Çay: bardak, demlik, sıcak, şeker, ince belli
Kahve: Türk, fincan, köpük, kafein, fal
Dondurma: soğuk, külah, yaz, top, erimek
Patlamış mısır: sinema, tuz, mikrodalga, patlamak, tane
Menemen: yumurta, domates, biber, soğan, kahvaltı
Lahmacun: ince, kıyma, limon, maydanoz, dürüm
Karpuz: yaz, kırmızı, çekirdek, yeşil, kavun
Mantı: Kayseri, yoğurt, hamur, küçük, sarımsak
Çikolata: kakao, tatlı, sütlü, bitter, tablet
Hamburger: köfte, ekmek, fast food, patates, ketçap
Limonata: limon, ekşi, içecek, şeker, soğuk
Turşu: sirke, salatalık, ekşi, kavanoz, suyu
`,
  },
  {
    id: 'hayvan', name: 'Hayvanlar', emoji: '🐾',
    text: `
Zürafa: boyun, uzun, Afrika, benekli, yaprak
Penguen: kutup, buz, kuş, siyah beyaz, uçamaz
Kanguru: Avustralya, zıplamak, kese, yavru, boks
Fil: hortum, büyük, gri, Afrika, fildişi
Kedi: miyav, tüy, fare, evcil, pati
Köpek: havlamak, kemik, sadık, kulübe, evcil
Arı: bal, sokmak, kovan, vızıldamak, çiçek
Yılan: zehir, sürünmek, tıslamak, deri, kobra
Baykuş: gece, göz, bilge, kuş, ötmek
Kaplumbağa: kabuk, yavaş, deniz, uzun ömürlü, ninja
Maymun: muz, ağaç, tırmanmak, şempanze, kuyruk
Timsah: nehir, diş, sürüngen, ağız, gözyaşı
Ahtapot: kol, sekiz, deniz, mürekkep, vantuz
Horoz: sabah, ötmek, tavuk, ibik, kümes
Kelebek: kanat, renkli, tırtıl, çiçek, uçmak
`,
  },
  {
    id: 'meslek', name: 'Meslekler', emoji: '👩‍🚒',
    text: `
Doktor: hastane, hasta, ilaç, muayene, hemşire
Öğretmen: okul, ders, öğrenci, sınıf, tahta
Polis: suç, karakol, hırsız, düdük, ceza
Aşçı: yemek, mutfak, şef, tencere, tarif
Pilot: uçak, kokpit, uçmak, havalimanı, kaptan
İtfaiyeci: yangın, su, hortum, merdiven, kurtarmak
Berber: saç, tıraş, makas, sakal, kesmek
Garson: restoran, sipariş, bahşiş, tepsi, masa
Astronot: uzay, roket, Ay, NASA, yerçekimi
Postacı: mektup, kargo, zarf, kapı, dağıtmak
Diş hekimi: diş, çürük, dolgu, ağrı, fırça
Hakem: maç, düdük, kart, futbol, ofsayt
Avukat: mahkeme, dava, hâkim, savunma, kanun
Fotoğrafçı: kamera, çekmek, poz, flaş, albüm
Çiftçi: tarla, traktör, ekin, köy, hasat
`,
  },
  {
    id: 'yer', name: 'Yerler', emoji: '🗺️',
    text: `
Hastane: doktor, hasta, ameliyat, acil, hemşire
Okul: öğrenci, öğretmen, ders, sınıf, teneffüs
Plaj: deniz, kum, güneş, havlu, yüzmek
Havalimanı: uçak, bilet, pasaport, bagaj, kalkış
Sinema: film, perde, bilet, mısır, salon
Kütüphane: kitap, sessiz, okumak, ödünç, raf
Market: alışveriş, kasa, sepet, ürün, reyon
Lunapark: dönme dolap, eğlence, bilet, gondol, çocuk
Hapishane: suçlu, mahkûm, parmaklık, gardiyan, ceza
Müze: tarih, eser, sergi, eski, ziyaret
Kamp: çadır, ateş, orman, doğa, uyku tulumu
Düğün: gelin, damat, nikâh, takı, halay
Otobüs durağı: beklemek, bilet, otobüs, sıra, kart
Hamam: kese, köpük, sıcak, göbek taşı, natır
`,
  },
  {
    id: 'eglence', name: 'Eğlence & Teknoloji', emoji: '🎮',
    text: `
İnternet: wifi, bağlantı, site, bilgisayar, çevrimiçi
Selfie: fotoğraf, telefon, kendi, poz, ön kamera
Oyun konsolu: kumanda, PlayStation, oyun, Xbox, televizyon
Robot: makine, yapay zekâ, metal, insan, program
Futbol: top, gol, kale, maç, takım
Satranç: şah, vezir, tahta, piyon, mat
Karaoke: şarkı, mikrofon, söylemek, ekran, eğlence
Sihirbaz: büyü, şapka, tavşan, numara, değnek
Konser: şarkıcı, sahne, müzik, bilet, kalabalık
Gitar: tel, çalmak, akor, müzik, enstrüman
YouTube: video, kanal, abone, izlemek, reklam
Şifre: parola, giriş, gizli, hesap, unutmak
Uzaylı: UFO, uzay, yeşil, gezegen, istila
Süper kahraman: pelerin, güç, kurtarmak, kötü adam, maske
Minecraft: blok, küp, kazmak, inşa, creeper
`,
  },
  {
    id: 'bizden', name: 'Bizden', emoji: '🧿',
    text: `
Bayram: şeker, harçlık, el öpmek, tatil, ziyaret
Nazar boncuğu: mavi, göz, kem, takmak, uğur
Tavla: zar, pul, kapı, mars, kahve
Halay: düğün, el ele, mendil, oynamak, davul
Dolmuş: minibüs, şoför, inecek var, para, durak
Kına gecesi: gelin, kına, düğün, ağlamak, el
Kapıcı: apartman, çöp, ekmek, bina, yönetici
Bakkal: veresiye, mahalle, ekmek, dükkân, alışveriş
Çay bahçesi: çay, masa, oturmak, simit, ağaç
Mangal: kömür, ızgara, et, piknik, ateş
Semt pazarı: tezgâh, sebze, meyve, pazarlık, bağırmak
Okey: taş, ıstaka, gösterge, dört, kahvehane
Kolonya: limon, el, misafir, ikram, koku
Muhtar: mahalle, seçim, ikametgâh, köy, mühür
Vapur: deniz, martı, simit, iskele, boğaz
`,
  },
];

export function parseTabu(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line || !line.includes(':')) continue;
    const i = line.indexOf(':');
    const w = line.slice(0, i).trim();
    const ban = line.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean);
    if (w) out.push({ w, ban });
  }
  return out;
}
export const tabuToText = (items) => items.map((x) => `${x.w}: ${x.ban.join(', ')}`).join('\n');
export const TABU_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'tabu', items: parseTabu(p.text) }));
