// Tabu — her satır: "Kelime: yasak1, yasak2, yasak3, yasak4, yasak5"
// "# kolay" / "# orta" / "# zor" satırları, altındaki kartların zorluğunu belirler.
// Başlıksız (kendi eklediğin) kartlar her zorlukta çıkar.
const RAW = [
  {
    id: 'esya', name: 'Eşyalar', emoji: '🧸',
    text: `
# kolay
Telefon: arama, mesaj, ekran, akıllı, şarj
Şemsiye: yağmur, ıslanmak, açmak, sap, kapalı
Ayna: yansıma, bakmak, cam, yüz, kırık
Saat: zaman, dakika, kol, akrep, yelkovan
Anahtar: kapı, kilit, açmak, ev, kaybetmek
Yastık: uyku, yatak, baş, kılıf, kuş tüyü
Gözlük: göz, lens, görmek, cam, numara
Bavul: valiz, tatil, eşya, seyahat, tekerlek
Buzdolabı: soğuk, mutfak, yiyecek, dondurucu, beyaz eşya
Kalem: yazmak, kâğıt, mürekkep, silgi, uç
Televizyon: kanal, kumanda, dizi, ekran, izlemek
Bisiklet: pedal, tekerlek, sürmek, zincir, iki
Balon: şişirmek, hava, patlamak, doğum günü, uçmak
Makas: kesmek, kâğıt, keskin, kuaför, iki
Diş fırçası: macun, sabah, ağız, temizlemek, banyo
Sandalye: oturmak, masa, ayak, koltuk, tahta
Ayakkabı: ayak, bağcık, çorap, giymek, numara
Çorap: ayak, kışlık, delik, tek, yün
# orta
Merdiven: basamak, çıkmak, kat, inmek, asansör
Mum: ateş, ışık, doğum günü, elektrik, balmumu
Battaniye: örtü, soğuk, yatak, kış, sıcak
Çanta: omuz, okul, taşımak, el, sırt
Pusula: yön, kuzey, iğne, harita, kaybolmak
Takvim: gün, ay, yıl, tarih, duvar
Çakmak: ateş, sigara, yakmak, gaz, alev
Kumanda: televizyon, kanal, pil, düğme, kanepe
Şarj aleti: telefon, priz, kablo, batarya, dolmak
Termos: sıcak, çay, kahve, tutmak, soğumak
Ütü: kırışık, gömlek, buhar, sıcak, masa
Çaydanlık: demlik, çay, kaynamak, ocak, su
Fermuar: mont, açmak, kapatmak, diş, pantolon
Kulaklık: müzik, dinlemek, kulak, kablosuz, ses
Priz: elektrik, fiş, duvar, çarpmak, şarj
Mikrodalga: ısıtmak, fırın, dakika, yemek, düğme
Elektrik süpürgesi: toz, temizlik, halı, ses, emmek
# zor
Kum saati: zaman, cam, akmak, ters çevirmek, dakika
Dürbün: uzak, görmek, göz, yakınlaştırmak, iki
Paratoner: yıldırım, çatı, elektrik, bina, demir
Mandal: çamaşır, ip, asmak, kurutmak, sıkıştırmak
Huni: dökmek, dar, sıvı, şişe, geniş
Rende: peynir, havuç, ince, mutfak, sürtmek
Abajur: lamba, ışık, yatak başı, gece, şapka
Metronom: müzik, ritim, tempo, tik tak, piyano
Pergel: daire, çizmek, geometri, sivri, matematik
Dikiş makinesi: iplik, iğne, kumaş, terzi, pedal
Tirbuşon: şarap, mantar, şişe, açmak, burgu
Turnike: metro, kart, geçmek, giriş, dönmek
Kalorifer: petek, ısınmak, kış, sıcak, kombi
Hesap makinesi: sayı, toplama, matematik, tuş, işlem
`,
  },
  {
    id: 'yemek', name: 'Yiyecek & İçecek', emoji: '🍕',
    text: `
# kolay
Pizza: İtalyan, hamur, peynir, dilim, sipariş
Simit: susam, çay, halka, fırın, kahvaltı
Döner: et, ekmek, dürüm, şiş, tavuk
Çay: bardak, demlik, sıcak, şeker, ince belli
Kahve: Türk, fincan, köpük, kafein, fal
Dondurma: soğuk, külah, yaz, top, erimek
Karpuz: yaz, kırmızı, çekirdek, yeşil, kavun
Çikolata: kakao, tatlı, sütlü, bitter, tablet
Hamburger: köfte, ekmek, fast food, patates, ketçap
Muz: sarı, maymun, kabuk, meyve, soymak
Yumurta: tavuk, sarı, kırmak, haşlamak, beyaz
Patates kızartması: yağ, ketçap, hamburger, tuz, çıtır
Süt: inek, beyaz, içmek, kalsiyum, kahvaltı
Ekmek: fırın, un, dilim, somun, taze
Elma: kırmızı, meyve, ağaç, yeşil, ısırmak
# orta
Baklava: şerbet, fıstık, tatlı, Gaziantep, yufka
Patlamış mısır: sinema, tuz, mikrodalga, patlamak, tane
Menemen: yumurta, domates, biber, soğan, kahvaltı
Lahmacun: ince, kıyma, limon, maydanoz, dürüm
Mantı: Kayseri, yoğurt, hamur, küçük, sarımsak
Limonata: limon, ekşi, içecek, şeker, soğuk
Turşu: sirke, salatalık, ekşi, kavanoz, suyu
Kokoreç: bağırsak, ekmek, kuzu, şiş, gece
İskender: Bursa, döner, tereyağı, yoğurt, domates sosu
Sushi: Japon, çiğ balık, pirinç, yosun, çubuk
Ayran: yoğurt, su, tuz, köpük, içmek
Börek: yufka, peynir, fırın, ıspanak, kahvaltı
Midye dolma: limon, pirinç, sokak, kabuk, deniz
Çiğ köfte: dürüm, marul, acı, bulgur, nar ekşisi
Kuru fasulye: pilav, tane, nohut, Türk, tencere
Waffle: çikolata, meyve, hamur, kare, sos
Mercimek çorbası: kırmızı, limon, kâse, sıcak, lokanta
# zor
Aşure: buğday, Muharrem, tatlı, komşu, nohut
Kokteyl: içki, bar, karışık, bardak, meyve
Şalgam: Adana, kırmızı, ekşi, havuç, içecek
Fondü: peynir, çikolata, erimiş, çatal, İsviçre
Kumpir: patates, Ortaköy, malzeme, fırın, büyük
Tantuni: Mersin, et, dürüm, sac, lavaş
Ciğer: karaciğer, sakatat, Arnavut, kırmızı, kebap
Kaymak: bal, kahvaltı, süt, Afyon, beyaz
Profiterol: çikolata, top, krema, tatlı, sos
Gözleme: sac, yufka, köy, peynir, ıspanak
Haşhaş: tohum, çörek, Afyon, gri, bitki
Brokoli: yeşil, sebze, ağaç, karnabahar, sağlıklı
Avokado: yeşil, çekirdek, guacamole, meyve, tost
Hünkâr beğendi: patlıcan, et, Osmanlı, beşamel, padişah
`,
  },
  {
    id: 'hayvan', name: 'Hayvanlar', emoji: '🐾',
    text: `
# kolay
Zürafa: boyun, uzun, Afrika, benekli, yaprak
Penguen: kutup, buz, kuş, siyah beyaz, uçamaz
Fil: hortum, büyük, gri, Afrika, fildişi
Kedi: miyav, tüy, fare, evcil, pati
Köpek: havlamak, kemik, sadık, kulübe, evcil
Arı: bal, sokmak, kovan, vızıldamak, çiçek
Yılan: zehir, sürünmek, tıslamak, deri, kobra
Maymun: muz, ağaç, tırmanmak, şempanze, kuyruk
Horoz: sabah, ötmek, tavuk, ibik, kümes
Kelebek: kanat, renkli, tırtıl, çiçek, uçmak
Aslan: kral, yele, orman, kükremek, kedi
İnek: süt, çiftlik, möö, siyah beyaz, ahır
Balık: deniz, yüzmek, pul, solungaç, olta
Tavşan: havuç, kulak, zıplamak, beyaz, hızlı
# orta
Kanguru: Avustralya, zıplamak, kese, yavru, boks
Baykuş: gece, göz, bilge, kuş, ötmek
Kaplumbağa: kabuk, yavaş, deniz, uzun ömürlü, ninja
Timsah: nehir, diş, sürüngen, ağız, gözyaşı
Ahtapot: kol, sekiz, deniz, mürekkep, vantuz
Yunus: deniz, zeki, akvaryum, gösteri, memeli
Papağan: konuşmak, renkli, kuş, tekrar, korsan
Kirpi: diken, top, yavaş, gece, yuvarlanmak
Deve: hörgüç, çöl, su, kervan, Arap
Köpek balığı: deniz, diş, yüzgeç, tehlike, saldırmak
Sincap: fındık, ağaç, kuyruk, ceviz, kış
Kurt: uluma, ay, sürü, orman, Bozkurt
Flamingo: pembe, tek ayak, kuş, göl, uzun
Örümcek: ağ, sekiz, bacak, sinek, böcek
# zor
Bukalemun: renk, değiştirmek, dil, kertenkele, kamuflaj
Tembel hayvan: yavaş, ağaç, uyumak, asılı, Güney Amerika
Ornitorenk: ördek, gaga, Avustralya, yumurta, memeli
Denizanası: şeffaf, yakmak, deniz, dokunaç, yüzmek
Ateş böceği: ışık, gece, yanıp sönmek, böcek, yaz
Yarasa: mağara, gece, ters, kan, kanat
Akbaba: leş, kuş, çöl, gaga, beklemek
Kunduz: baraj, diş, ağaç, nehir, kuyruk
Armadillo: zırh, top, kabuk, Amerika, kazmak
Lama: tükürmek, yün, And, deve, boyun
Su aygırı: nehir, büyük, Afrika, ağız, gri
Karınca yiyen: dil, uzun, burun, böcek, yuva
Vaşak: kedi, kulak, orman, yabani, püskül
Ağustos böceği: yaz, ses, ağaç, karınca, masal
`,
  },
  {
    id: 'meslek', name: 'Meslekler', emoji: '👩‍🚒',
    text: `
# kolay
Doktor: hastane, hasta, ilaç, muayene, hemşire
Öğretmen: okul, ders, öğrenci, sınıf, tahta
Polis: suç, karakol, hırsız, düdük, ceza
Aşçı: yemek, mutfak, şef, tencere, tarif
Pilot: uçak, kokpit, uçmak, havalimanı, kaptan
İtfaiyeci: yangın, su, hortum, merdiven, kurtarmak
Berber: saç, tıraş, makas, sakal, kesmek
Garson: restoran, sipariş, bahşiş, tepsi, masa
Postacı: mektup, kargo, zarf, kapı, dağıtmak
Çiftçi: tarla, traktör, ekin, köy, hasat
Şoför: araba, direksiyon, otobüs, sürmek, yol
Futbolcu: top, gol, takım, maç, saha
# orta
Astronot: uzay, roket, Ay, NASA, yerçekimi
Diş hekimi: diş, çürük, dolgu, ağrı, fırça
Hakem: maç, düdük, kart, futbol, ofsayt
Avukat: mahkeme, dava, hâkim, savunma, kanun
Fotoğrafçı: kamera, çekmek, poz, flaş, albüm
Kasap: et, bıçak, kıyma, dükkân, kesmek
Veteriner: hayvan, kedi, köpek, aşı, hasta
Mimar: bina, çizim, proje, inşaat, tasarım
Yazılımcı: kod, bilgisayar, program, hata, uygulama
Kuaför: saç, boya, fön, makas, kadın
Gazeteci: haber, muhabir, röportaj, yazmak, manşet
Eczacı: ilaç, reçete, nöbet, hap, eczane
Terzi: dikiş, kumaş, iğne, ölçü, elbise
Youtuber: video, kanal, abone, kamera, içerik
# zor
Arkeolog: kazı, tarih, kemik, eski, toprak
Dublör: tehlike, sahne, film, oyuncu, atlamak
Heykeltıraş: taş, mermer, yontmak, sanat, kil
Vantrilok: kukla, konuşmak, ses, ağız, gösteri
Bomba imha uzmanı: kablo, patlamak, kırmızı, mavi, polis
Kaptan: gemi, deniz, dümen, tayfa, liman
Simitçi: susam, tepsi, sokak, satmak, halka
Arıcı: bal, kovan, maske, sokmak, petek
Saatçi: tamir, akrep, pil, küçük, kol
Sommelier: şarap, tatmak, restoran, kadeh, uzman
Diyetisyen: kilo, beslenme, liste, sağlıklı, kalori
Psikolog: terapi, kanepe, dertleşmek, ruh, seans
Kurye: paket, motor, teslim, sipariş, kapı
Antrenör: takım, çalıştırmak, spor, taktik, idman
`,
  },
  {
    id: 'yer', name: 'Yerler', emoji: '🗺️',
    text: `
# kolay
Hastane: doktor, hasta, ameliyat, acil, hemşire
Okul: öğrenci, öğretmen, ders, sınıf, teneffüs
Plaj: deniz, kum, güneş, havlu, yüzmek
Havalimanı: uçak, bilet, pasaport, bagaj, kalkış
Sinema: film, perde, bilet, mısır, salon
Market: alışveriş, kasa, sepet, ürün, reyon
Lunapark: dönme dolap, eğlence, bilet, gondol, çocuk
Park: salıncak, kaydırak, ağaç, bank, çocuk
Mutfak: yemek, ocak, tencere, buzdolabı, pişirmek
Banyo: duş, küvet, havlu, lavabo, tuvalet
Hayvanat bahçesi: kafes, aslan, fil, ziyaret, bilet
# orta
Kütüphane: kitap, sessiz, okumak, ödünç, raf
Hapishane: suçlu, mahkûm, parmaklık, gardiyan, ceza
Müze: tarih, eser, sergi, eski, ziyaret
Kamp: çadır, ateş, orman, doğa, uyku tulumu
Düğün: gelin, damat, nikâh, takı, halay
Otobüs durağı: beklemek, bilet, otobüs, sıra, kart
Hamam: kese, köpük, sıcak, göbek taşı, natır
Stadyum: maç, taraftar, tribün, futbol, saha
Spor salonu: ağırlık, kas, koşu bandı, egzersiz, üyelik
Kaçış odası: kilit, ipucu, bulmaca, süre, kapı
Akvaryum: balık, cam, su, köpek balığı, tünel
Benzinlik: yakıt, araba, pompa, mazot, kasa
Metro: tren, yeraltı, istasyon, kart, durak
# zor
Rasathane: yıldız, teleskop, gökyüzü, gezegen, gözlem
Mezarlık: ölü, taş, cenaze, mezar, dua
Laboratuvar: deney, bilim, tüp, mikroskop, önlük
Ada: deniz, kara, çevre, tekne, Büyükada
Mağara: karanlık, kaya, yarasa, yeraltı, sarkıt
Fener: deniz, ışık, gemi, kule, kıyı
Gökdelen: bina, yüksek, kat, asansör, şehir
Antik kent: Efes, harabe, tarih, sütun, Roma
Konsolosluk: vize, ülke, pasaport, yabancı, büyükelçilik
Tersane: gemi, inşa, liman, işçi, vinç
Seracılık: domates, naylon, ısı, Antalya, bitki
Kervansaray: Selçuklu, han, deve, yol, konaklamak
Sahaf: eski, kitap, ikinci el, dükkân, nadir
`,
  },
  {
    id: 'eglence', name: 'Eğlence & Teknoloji', emoji: '📱',
    text: `
# kolay
İnternet: wifi, bağlantı, site, bilgisayar, çevrimiçi
Selfie: fotoğraf, telefon, kendi, poz, ön kamera
Robot: makine, yapay zekâ, metal, insan, program
Futbol: top, gol, kale, maç, takım
Karaoke: şarkı, mikrofon, söylemek, ekran, eğlence
Sihirbaz: büyü, şapka, tavşan, numara, değnek
Konser: şarkıcı, sahne, müzik, bilet, kalabalık
Gitar: tel, çalmak, akor, müzik, enstrüman
YouTube: video, kanal, abone, izlemek, reklam
Süper kahraman: pelerin, güç, kurtarmak, kötü adam, maske
Çizgi film: animasyon, çocuk, karakter, televizyon, Disney
# orta
Şifre: parola, giriş, gizli, hesap, unutmak
Uzaylı: UFO, uzay, yeşil, gezegen, istila
Podcast: dinlemek, bölüm, sohbet, mikrofon, yayın
Emoji: gülen yüz, mesaj, ikon, sarı, kalp
Meme: komik, internet, görsel, paylaşmak, caps
Influencer: takipçi, Instagram, reklam, paylaşım, ünlü
Bluetooth: kablosuz, bağlanmak, kulaklık, eşleştirmek, mavi
Yapay zekâ: robot, bilgisayar, öğrenmek, akıllı, sohbet
Netflix: dizi, film, abonelik, izlemek, bölüm
Spotify: müzik, çalma listesi, şarkı, dinlemek, abonelik
Drone: uçmak, kamera, kumanda, pervane, havadan
Dizi: bölüm, sezon, televizyon, oyuncu, final
Sanal gerçeklik: gözlük, VR, oyun, üç boyut, dünya
# zor
Spoiler: sonunu söylemek, dizi, film, bozmak, uyarı
Algoritma: kod, adım, program, öneri, matematik
Bulut: depolama, internet, dosya, yedek, Google Drive
Captcha: robot değilim, kutu, resim, doğrulamak, trafik lambası
Kripto para: Bitcoin, dijital, borsa, cüzdan, para
Wikipedia: ansiklopedi, bilgi, makale, internet, özgür
Siber zorbalık: internet, kötü, yorum, çocuk, sosyal medya
Fan teorisi: hayran, tahmin, dizi, internet, gizli
Trend: moda, popüler, gündem, sosyal medya, akım
Clickbait: başlık, tıklamak, yalan, video, merak
Deepfake: sahte, video, yüz, yapay zekâ, yüz değiştirme
Canlı yayın: yayıncı, Twitch, izleyici, sohbet, anlık
Yorum yapmak: alt kısım, görüş, yazmak, paylaşım, beğeni
`,
  },
  {
    id: 'oyun', name: 'Dijital Oyunlar', emoji: '🎮',
    text: `
# kolay
Minecraft: blok, küp, kazmak, inşa, creeper
Super Mario: tesisatçı, Nintendo, mantar, Luigi, prenses
Tetris: blok, düşmek, satır, dört, Rus
Pac-Man: sarı, hayalet, labirent, nokta, yemek
Among Us: sahtekâr, uzay, görev, oylama, mürettebat
Fortnite: battle royale, dans, inşa, fırtına, Epic
GTA: araba, çalmak, şehir, polis, Rockstar
FIFA: futbol, EA, kart, takım, Ultimate Team
Pokémon: Pikachu, yakalamak, top, antrenör, cep
Angry Birds: kuş, domuz, sapan, kırmızı, fırlatmak
Subway Surfers: tren, koşmak, telefon, kaykay, polis
Candy Crush: şeker, üçlü, patlatmak, telefon, renk
Sonic: kirpi, mavi, hızlı, halka, Sega
Roblox: oyun, çocuk, Robux, avatar, platform
Oyun kolu: kumanda, tuş, PlayStation, analog, titreşim
# orta
Counter-Strike: bomba, terörist, Dust, Valve, takım
League of Legends: şampiyon, koridor, Riot, MOBA, kule
Valorant: ajan, Riot, nişancı, bomba, yetenek
The Sims: karakter, ev, hayat, simülasyon, havuz
Call of Duty: savaş, asker, nişancı, Activision, zombi
Clash of Clans: köy, saldırı, klan, Supercell, barbar
The Witcher: Geralt, canavar, kılıç, Polonya, beyaz saç
Zelda: Link, Nintendo, kılıç, prenses, Hyrule
Elden Ring: zor, ruh, FromSoftware, boss, ölmek
Red Dead Redemption: kovboy, at, Arthur, Vahşi Batı, Rockstar
Rocket League: araba, futbol, top, uçmak, gol
Euro Truck Simulator: tır, kamyon, Avrupa, yük, yol
Plants vs. Zombies: bitki, zombi, ayçiçeği, bahçe, bezelye
Geometry Dash: zıplamak, müzik, küp, diken, zor
PUBG: battle royale, paraşüt, tava, tavuk yemeği, ada
Mortal Kombat: dövüş, ölümcül hamle, kan, Sub-Zero, Fatality
Hollow Knight: böcek, şövalye, mağara, indie, zor
Skyrim: ejderha, Bethesda, Elder Scrolls, kar, kuzey
Need for Speed: yarış, araba, polis, hız, kaçmak
Stardew Valley: çiftlik, köy, ekin, balık, indie
Terraria: kazmak, iki boyut, boss, piksel, Minecraft
Speedrun: hızlı, rekor, bitirmek, süre, hile
Battle royale: son kalan, harita, daralan, PUBG, Fortnite
Lag: gecikme, ping, internet, donmak, takılmak
# zor
Dark Souls: zor, ölmek, ateş, FromSoftware, boss
Portal: delik, test, kek, Valve, silah
Undertale: iskelet, merhamet, indie, piksel, Sans
Half-Life: Gordon Freeman, levye, Valve, üç, bilim insanı
Cuphead: fincan, çizgi film, boss, zor, 1930
Celeste: dağ, tırmanmak, piksel, Madeline, zor
Factorio: fabrika, otomasyon, bant, üretim, mühendis
Disco Elysium: dedektif, diyalog, yetenek, kasaba, polis
BioShock: su altı, şehir, Rapture, Big Daddy, Andrew Ryan
Age of Empires: strateji, çağ, köylü, ordu, uygarlık
StarCraft: Zerg, Protoss, strateji, Blizzard, Kore
Metal Gear Solid: Snake, kutu, gizlilik, Kojima, asker
Resident Evil: zombi, virüs, Umbrella, korku, ilaç
Baldur's Gate 3: zar, büyü, Larian, D&D, rol yapma
Outer Wilds: zaman döngüsü, uzay, güneş, gezegen, 22 dakika
Hades: yeraltı, Zagreus, Yunan, kaçmak, roguelike
Slay the Spire: kart, kule, deste, roguelike, tırmanmak
Bloodborne: avcı, kan, gotik, FromSoftware, Yharnam
Death Stranding: Kojima, kargo, bebek, yürümek, Norman Reedus
Kerbal Space Program: roket, uzay, yeşil, fizik, patlamak
Rage quit: sinirlenmek, kapatmak, çıkmak, kaybetmek, kumanda
NPC: karakter, oyuncu olmayan, köylü, yapay zekâ, diyalog
Easter egg: gizli, sürpriz, yapımcı, saklı, bulmak
Boss savaşı: son, düşman, güçlü, bölüm, can barı
`,
  },
  {
    id: 'spor', name: 'Spor', emoji: '⚽',
    text: `
# kolay
Basketbol: pota, top, smaç, NBA, sayı
Voleybol: file, smaç, servis, manşet, set
Tenis: raket, kort, top, Wimbledon, file
Yüzme: havuz, su, kulaç, mayo, gözlük
Boks: eldiven, ring, yumruk, nakavt, raunt
Kaleci: eldiven, futbol, gol, kurtarış, ağ
Penaltı: futbol, nokta, kaleci, şut, faul
Koşu: maraton, hız, ayakkabı, parkur, ter
# orta
Ofsayt: futbol, hakem, bayrak, çizgi, VAR
Olimpiyat: madalya, altın, oyunlar, meşale, halka
Kayak: kar, dağ, kış, baton, Uludağ
Güreş: yağlı, er, kispet, minder, Kırkpınar
Okçuluk: ok, yay, hedef, nişan, on ikiden vurmak
Bilardo: istaka, top, delik, masa, beyaz
Derbi: Fenerbahçe, Galatasaray, maç, rakip, gerginlik
Sarı kart: hakem, uyarı, futbol, faul, kırmızı
Halter: ağırlık, kaldırmak, Naim Süleymanoğlu, bar, kilo
Formula 1: yarış, araba, pist, pit stop, şampiyona
Bisiklet yarışı: pedal, Tur, kask, etap, pelaton
# zor
Eskrim: kılıç, maske, beyaz, dokunmak, kalkan
Curling: buz, taş, süpürge, kaydırmak, kış
Sumo: Japon, şişman, güreş, ring, itmek
Polo: at, sopa, top, zengin, takım
Kriket: İngiliz, sopa, top, Hindistan, beyzbol
Triatlon: yüzme, bisiklet, koşu, üç, dayanıklılık
Paraşüt: atlamak, uçak, gökyüzü, açmak, düşmek
Dart: ok, tahta, hedef, atmak, puan
Cirit: at, değnek, Erzurum, atmak, geleneksel
E-spor: turnuva, oyun, profesyonel, takım, ödül
`,
  },
  {
    id: 'bizden', name: 'Bizden', emoji: '🧿',
    text: `
# kolay
Bayram: şeker, harçlık, el öpmek, tatil, ziyaret
Nazar boncuğu: mavi, göz, kem, takmak, uğur
Halay: düğün, el ele, mendil, oynamak, davul
Dolmuş: minibüs, şoför, inecek var, para, durak
Bakkal: veresiye, mahalle, ekmek, dükkân, alışveriş
Mangal: kömür, ızgara, et, piknik, ateş
Vapur: deniz, martı, simit, iskele, boğaz
Çay bahçesi: çay, masa, oturmak, simit, ağaç
# orta
Kına gecesi: gelin, kına, düğün, ağlamak, el
Kapıcı: apartman, çöp, ekmek, bina, yönetici
Semt pazarı: tezgâh, sebze, meyve, pazarlık, bağırmak
Kolonya: limon, el, misafir, ikram, koku
Muhtar: mahalle, seçim, ikametgâh, köy, mühür
Çay ocağı: çay, bardak, ocakçı, iş yeri, tepsi
Pazar arabası: tekerlek, alışveriş, teyze, pazar, çekmek
Çeyiz: gelin, sandık, nakış, evlilik, eşya
Asker uğurlama: davul, otobüs, bayrak, korna, vatani görev
Kurban Bayramı: koyun, et, kesmek, dağıtmak, kasap
Ramazan: oruç, iftar, sahur, davulcu, pide
# zor
Nazar: göz, kıskanmak, kurşun dökmek, maşallah, boncuk
Gelin görme: kız evi, kahve, tuzlu, istemek, aile
Hıdrellez: bahar, gül ağacı, dilek, Mayıs, ateş
Mevlit: dua, şeker, cami, ölüm, okumak
Lodos: rüzgâr, İstanbul, güney, fırtına, vapur
Torpil: tanıdık, iş, kayırmak, adam, yer
Komşuluk: kapı, tabak, yardım, apartman, ödünç
Tüp: gaz, ocak, sarı, değiştirmek, bayi
Tespih: boncuk, çekmek, el, dua, sıkıntı
Kahve falı: fincan, telve, bakmak, yol, kısmet
`,
  },
  {
    id: 'kavram', name: 'Kavramlar & Duygular', emoji: '💭',
    text: `
# orta
Aşk: sevgi, kalp, sevgili, romantik, âşık
Kıskançlık: sevgili, başkası, kızmak, yeşil, istemek
Rüya: uyku, gece, görmek, kâbus, uyanmak
Sürpriz: beklenmedik, parti, hediye, şaşırmak, gizli
Utanmak: kızarmak, mahcup, yüz, ayıp, sıkılmak
Hayal kırıklığı: beklenti, üzülmek, umut, olmamak, düş
Özlem: uzak, hasret, görmek, eksik, sevgili
Can sıkıntısı: sıkılmak, yapacak, boş, esnemek, zaman
# zor
Nostalji: geçmiş, eski, hatıra, özlem, çocukluk
Déjà vu: daha önce, tanıdık, yaşamak, his, tekrar
İroni: alay, ters, söylemek, iğneleme, anlam
Empati: anlamak, karşı taraf, duygu, yerine koymak, his
Vicdan: iç ses, suçluluk, doğru, yanlış, rahatsız
Paradoks: çelişki, mantık, aynı anda, imkânsız, bilmece
Kibir: kendini beğenmiş, gurur, havalı, burnu havada, ego
Sezgi: hissetmek, içgüdü, altıncı his, bilmek, önsezi
Tembellik: yatmak, yapmamak, üşenmek, uyumak, hareket
Kehanet: gelecek, tahmin, falcı, olacak, peygamber
Ertelemek: sonra, yarın, yapmamak, iş, son dakika
Sabır: beklemek, dayanmak, acele, taş, sakin
`,
  },
];

export function parseTabu(text) {
  const out = [];
  let lv = null;
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    const h = line.match(/^#\s*(kolay|orta|zor)\s*$/i);
    if (h) {
      lv = h[1].toLowerCase();
      continue;
    }
    if (!line || !line.includes(':')) continue;
    const i = line.indexOf(':');
    const w = line.slice(0, i).trim();
    const ban = line.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean);
    if (w) out.push(lv ? { w, ban, lv } : { w, ban });
  }
  return out;
}
export function tabuToText(items) {
  let lv = null;
  const out = [];
  for (const x of items) {
    if ((x.lv || null) !== lv && x.lv) out.push(`# ${x.lv}`);
    lv = x.lv || lv;
    out.push(`${x.w}: ${x.ban.join(', ')}`);
  }
  return out.join('\n');
}
export const TABU_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'tabu', items: parseTabu(p.text) }));
