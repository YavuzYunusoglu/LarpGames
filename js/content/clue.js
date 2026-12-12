// Tek İpucu — hazır kelime paketleri (kolay / orta / zor)
const RAW = [
  {
    id: 'esya', name: 'Eşyalar', emoji: '🧸',
    kolay: 'araba, kitap, telefon, kalem, masa, sandalye, kapı, pencere, ayakkabı, şemsiye, saat, gözlük, anahtar, yatak, televizyon, buzdolabı, bisiklet, top, balon, çanta, cüzdan, makas, tarak, havlu, sabun, bardak, kaşık, mum, ayna, yastık',
    orta: 'pusula, fener, merdiven, asansör, harita, takvim, termometre, mıknatıs, dürbün, çadır, kumbara, salıncak, bavul, battaniye, perde, avize, priz, kumanda, mikrofon, hoparlör, fotoğraf makinesi, kupa, madalya, zarf, pul, düdük, çekiç, tornavida, kilit, valiz',
    zor: 'paraşüt, teleskop, mikroskop, metronom, kum saati, kaleydoskop, yapboz, hamak, kalkan, zırh, taç, taht, mühür, çapa, dümen, kazan, el feneri, rozet, pergel, cetvel, iskele, vantilatör, ataş, zımba, kurdele',
  },
  {
    id: 'hayvan', name: 'Hayvanlar', emoji: '🐾',
    kolay: 'kedi, köpek, aslan, kaplan, fil, zürafa, maymun, tavşan, at, inek, koyun, keçi, tavuk, horoz, ördek, balık, kuş, kelebek, arı, karınca, ayı, kurt, tilki, yılan, kaplumbağa, penguen, yunus, balina, köpekbalığı, fare',
    orta: 'kanguru, timsah, su aygırı, gergedan, deve, zebra, panda, koala, baykuş, kartal, papağan, flamingo, ahtapot, yengeç, deniz yıldızı, salyangoz, örümcek, çekirge, uğur böceği, kirpi, sincap, yarasa, kunduz, geyik, keklik, hamster, kertenkele, kurbağa, sinek, sivrisinek',
    zor: 'bukalemun, armadillo, tembel hayvan, karıncayiyen, denizatı, denizanası, istiridye, ıstakoz, akbaba, tavus kuşu, pelikan, leylek, martı, ateş böceği, ipek böceği, solucan, mors, fok, susamuru, lama, bizon, porsuk, gelincik, piranha, çita',
  },
  {
    id: 'yemek', name: 'Yiyecek & İçecek', emoji: '🍕',
    kolay: 'ekmek, peynir, süt, yumurta, elma, muz, portakal, çilek, karpuz, domates, patates, havuç, pizza, hamburger, makarna, pilav, çorba, dondurma, çikolata, pasta, kurabiye, bal, çay, kahve, limonata, su, kek, salata, sucuk, zeytin',
    orta: 'lahmacun, döner, kebap, mantı, dolma, sarma, börek, simit, baklava, lokum, ayran, şalgam, turşu, kokoreç, mısır, patlamış mısır, gözleme, menemen, köfte, tost, sandviç, waffle, krep, sütlaç, kumpir, midye, hamsi, çiğ köfte, pide, helva',
    zor: 'sushi, taco, hardal, ketçap, mayonez, tarçın, vanilya, karabiber, nane, maydanoz, sarımsak, zencefil, avokado, ananas, hindistan cevizi, enginar, kuşkonmaz, mantar, karnabahar, brokoli, aşure, kaymak, tahin, pekmez, boza',
  },
  {
    id: 'meslek', name: 'Meslekler & İnsanlar', emoji: '👩‍🍳',
    kolay: 'doktor, öğretmen, polis, itfaiyeci, aşçı, pilot, şoför, çiftçi, berber, garson, hemşire, asker, futbolcu, şarkıcı, ressam, dansçı, öğrenci, bebek, dede, nine, kral, kraliçe, prenses, palyaço, korsan, astronot, dişçi, kasap, postacı, satıcı',
    orta: 'avukat, hâkim, mimar, mühendis, gazeteci, fotoğrafçı, yazar, şair, kaptan, dalgıç, cankurtaran, veteriner, eczacı, kuaför, terzi, marangoz, elektrikçi, tesisatçı, bahçıvan, çoban, balıkçı, fırıncı, kuyumcu, sihirbaz, hakem, antrenör, rehber, kütüphaneci, sunucu, youtuber',
    zor: 'diplomat, dedektif, arkeolog, astronom, kimyager, cerrah, psikolog, heykeltıraş, besteci, orkestra şefi, yönetmen, dublör, tercüman, muhasebeci, emlakçı, sigortacı, simyacı, keşiş, şövalye, gladyatör, kâhin, muhtar, bekçi, hamal, seyyah',
  },
  {
    id: 'yer', name: 'Yerler', emoji: '🗺️',
    kolay: 'okul, hastane, ev, park, plaj, deniz, orman, dağ, havaalanı, market, restoran, sinema, kütüphane, müze, hayvanat bahçesi, stadyum, lunapark, otel, kafe, fırın, köprü, çiftlik, bahçe, mutfak, banyo, yatak odası, otobüs durağı, tren istasyonu, kale, saray',
    orta: 'kamp, mağara, ada, çöl, göl, şelale, liman, deniz feneri, metro, otopark, benzinlik, eczane, karakol, hapishane, itfaiye, postane, banka, berber, kuaför, düğün salonu, hamam, pazar, çarşı, sirk, akvaryum, yayla, köy, apartman, çatı, bodrum',
    zor: 'rasathane, kervansaray, labirent, bataklık, vadi, kanyon, yanardağ, buzul, mezarlık, şantiye, adliye, gümrük, konsolosluk, darphane, matbaa, tersane, maden, laboratuvar, stüdyo, kulis, tavan arası, kiler, sığınak, zindan, gökdelen',
  },
  {
    id: 'doga', name: 'Doğa & Hava', emoji: '🌦️',
    kolay: 'güneş, ay, yıldız, bulut, yağmur, kar, rüzgar, şimşek, gökkuşağı, deniz, nehir, çiçek, ağaç, yaprak, çimen, kum, taş, ateş, su, buz, sis, dolu, gece, sabah, yaz, kış, sonbahar, ilkbahar, toprak, dalga',
    orta: 'kasırga, deprem, sel, çığ, fırtına, gün batımı, şafak, dolunay, tutulma, kuyruklu yıldız, gezegen, galaksi, uzay, okyanus, mercan, yosun, kaktüs, gül, lale, papatya, ayçiçeği, mantar, kozalak, palmiye, çam, meşe, söğüt, kuraklık, çiy, kırağı',
    zor: 'kutup ışıkları, meteor, kara delik, takımyıldız, ekvator, kutup, tropik, yağmur ormanı, savan, tundra, gelgit, akıntı, magma, lav, fosil, kristal, mineral, erozyon, iklim, mevsim, girdap, serap, yankı, ozon, oksijen',
  },
  {
    id: 'spor', name: 'Spor & Hobiler', emoji: '⚽',
    kolay: 'futbol, basketbol, voleybol, tenis, yüzme, koşu, bisiklet, kayak, boks, güreş, e-spor, resim, müzik, dans, gitar, piyano, davul, kamp, balık tutma, kitap okumak, yemek yapmak, örgü, oyun, bulmaca, fotoğraf, bahçe, yoga, kaykay, paten, sörf',
    orta: 'okçuluk, eskrim, judo, karate, tekvando, jimnastik, halter, golf, bowling, bilardo, dart, masa tenisi, badminton, hentbol, su topu, kürek, yelken, dalış, tırmanış, paraşüt, maraton, triatlon, olimpiyat, madalya, kupa, hakem, penaltı, ofsayt, smaç, gol',
    zor: 'kriket, rugby, polo, curling, buz hokeyi, beyzbol, sumo, parkur, origami, seramik, kaligrafi, heykel, koleksiyon, filateli, numismatik, sudoku, rubik küpü, speedrun, cosplay, modlama, LAN partisi, retro oyun, oyun yayını, kaya tırmanışı, yamaç paraşütü',
  },
  {
    id: 'tekno', name: 'Teknoloji & İnternet', emoji: '💻',
    kolay: 'bilgisayar, telefon, internet, oyun, robot, kamera, kulaklık, klavye, fare, ekran, şarj, pil, tablet, mesaj, fotoğraf, video, müzik, şifre, e-posta, uygulama, televizyon, radyo, lamba, kablo, saat, hesap makinesi, yazıcı, oyun konsolu, drone, uydu',
    orta: 'wifi, bluetooth, selfie, emoji, hashtag, beğeni, takipçi, yorum, profil, şarj aleti, power bank, usb, hoparlör, mikrofon, sanal gerçeklik, yapay zeka, virüs, hacker, güncelleme, yükleme, indirme, bulut, kod, oyun kolu, akıllı saat, navigasyon, gps, barkod, qr kod, kripto',
    zor: 'algoritma, veritabanı, sunucu, işlemci, ekran kartı, anakart, yazılım, donanım, piksel, çözünürlük, bant genişliği, şifreleme, güvenlik duvarı, yedekleme, format, kısayol, ekran görüntüsü, podcast, yayıncı, abonelik, reklam engelleyici, spam, captcha, emülatör, hologram',
  },
  {
    id: 'eylem', name: 'Eylemler', emoji: '🏃',
    kolay: 'koşmak, yüzmek, uyumak, yemek, içmek, gülmek, ağlamak, dans etmek, şarkı söylemek, okumak, yazmak, çizmek, oynamak, zıplamak, uçmak, düşmek, yürümek, konuşmak, dinlemek, bakmak, öpmek, sarılmak, alkışlamak, pişirmek, yıkamak, temizlemek, açmak, kapatmak, atmak, tutmak',
    orta: 'fısıldamak, bağırmak, esnemek, hapşırmak, horlamak, saklanmak, aramak, kovalamak, tırmanmak, kaymak, sürünmek, dalmak, kazmak, ekmek, biçmek, örmek, dikmek, boyamak, ütülemek, paketlemek, beklemek, unutmak, hatırlamak, yalan söylemek, şaka yapmak, kıskanmak, korkmak, utanmak, özlemek, şaşırmak',
    zor: 'ertelemek, abartmak, taklit etmek, pazarlık yapmak, dedikodu yapmak, rüya görmek, düşünmek, karar vermek, affetmek, tahmin etmek, keşfetmek, icat etmek, ikna etmek, yalvarmak, böbürlenmek, hayal kurmak, mırıldanmak, sırıtmak, göz kırpmak, omuz silkmek, kaş çatmak, tökezlemek, sendelemek, gerinmek, ürpermek',
  },
  {
    id: 'kavram', name: 'Duygular & Kavramlar', emoji: '💭',
    kolay: 'aşk, mutluluk, korku, öfke, hüzün, sevgi, arkadaş, aile, tatil, doğum günü, bayram, hediye, oyun, rüya, sır, sürpriz, şans, para, zaman, hız, sessizlik, gürültü, sıcak, soğuk, karanlık, ışık, renk, müzik, yalan, şaka',
    orta: 'kıskançlık, utanç, gurur, merak, sabır, cesaret, tembellik, özlem, nostalji, heyecan, sıkıntı, yalnızlık, dostluk, güven, ihanet, kader, tesadüf, hayal, umut, başarı, rekabet, zafer, yenilgi, adalet, özgürlük, macera, gizem, tehlike, sorumluluk, alışkanlık',
    zor: 'ironi, paradoks, empati, vicdan, ilham, hafıza, sezgi, kibir, tevazu, ikilem, kaos, düzen, denge, sonsuzluk, mükemmellik, kriz, kehanet, efsane, gelenek, moda, trend, tabu, ütopya, anarşi, kibarlık',
  },
  {
    id: 'bizden', name: 'Bizden', emoji: '🧿',
    kolay: 'simit, çay, nazar boncuğu, bayram, düğün, halay, dolmuş, lokum, baklava, ayran, kebap, hamam, çarşı, pazar, misafir, kolonya, sucuk, döner, kahve, çay ocağı, lahmacun, mangal, piknik, yayla, karpuz, plaj, minibüs, bakkal, muhtar, kına',
    orta: 'çay bardağı, semaver, cezve, fal, kahve falı, el öpmek, harçlık, şeker bayramı, sünnet, nişan, söz, kız isteme, mahalle, kapıcı, apartman, balkon, çamaşır ipi, terlik, battaniye, kombi, köfteci, kokoreç, midye dolma, çiğ köfte, boza, salep, poğaça, ezan, iftar, sahur',
    zor: 'karagöz, hacivat, nasreddin hoca, keloğlan, ortaoyunu, meddah, ebru, çini, hat sanatı, kilim, saz, bağlama, zurna, davul zurna, mehter, köçek, zeybek, horon, imece, hıdrellez, nevruz, yaren, aşure, kervansaray, han',
  },
  {
    id: 'masal', name: 'Masal & Fantastik', emoji: '🧙',
    kolay: 'ejderha, cadı, peri, prenses, prens, kral, şato, sihir, büyü, hayalet, canavar, dev, cüce, robot, uzaylı, uzay gemisi, korsan, hazine, harita, süpürge, asa, taç, kılıç, kalkan, şövalye, sihirli halı, lamba, yüzük, iksir, tek boynuzlu at',
    orta: 'vampir, kurt adam, zombi, mumya, deniz kızı, cin, goblin, trol, elf, büyücü, sihirbaz, kâhin, kristal küre, büyülü ayna, uçan halı, zaman makinesi, ışınlanma, görünmezlik, süper güç, kahraman, kötü adam, pelerin, maske, zindan, labirent, kule, köprü altı, yasak orman, kehanet, lanet',
    zor: 'anka kuşu, pegasus, minotor, medusa, kraken, golem, simya, rün, totem, muska, tılsım, portal, paralel evren, kıyamet, distopya, siborg, android, klon, mutant, ışın kılıcı, hiperuzay, karadelik, yıldız geçidi, ölümsüzlük, reenkarnasyon',
  },
  {
    id: 'eglence', name: 'Eğlence & Medya', emoji: '🎬',
    kolay: 'film, dizi, sinema, konser, şarkı, tiyatro, çizgi film, oyun, palyaço, sirk, parti, doğum günü, karaoke, dans, müzik, radyo, televizyon, haber, reklam, yarışma, ödül, yıldız, kamera, sahne, perde, bilet, mısır, kostüm, maske, balon',
    orta: 'senaryo, oyuncu, yönetmen, figüran, dublör, fragman, altyazı, dublaj, kamera arkası, kırmızı halı, festival, gala, sezon finali, bölüm, spoiler, hayran, imza günü, albüm, klip, düet, orkestra, koro, sihirbazlık, talk show, stand-up, skeç, podcast, canlı yayın, fenomen, meme',
    zor: 'jüri, reyting, prömiyer, gişe, oscar, playlist, remiks, akustik, a capella, sitcom, belgesel, animasyon, kukla, pandomim, doğaçlama, vantrilok, sahne korkusu, kulis, perde arası, sufle, monolog, karikatür, mizah dergisi, çizgi roman, fan fiction',
  },
  {
    id: 'film', name: 'Filmler', emoji: '🎬',
    kolay: 'Titanik, Avatar, Shrek, Batman, Süpermen, Örümcek Adam, Harry Potter, Joker, Matrix, Aslan Kral, Karlar Ülkesi, Oyuncak Hikâyesi, Buz Devri, Arabalar, Minyonlar, Kung Fu Panda, Madagaskar, Hulk, Thor, Iron Man, King Kong, Godzilla, Rocky, Rambo, Tarzan, Aladdin, Pinokyo, Recep İvedik, Hababam Sınıfı, Kayıp Balık Nemo',
    orta: 'Yüzüklerin Efendisi, Yıldız Savaşları, Jurassic Park, Karayip Korsanları, Hızlı ve Öfkeli, James Bond, Geleceğe Dönüş, Terminatör, Yenilmezler, Ters Yüz, Coco, Zootropolis, Hayalet Avcıları, Indiana Jones, Açlık Oyunları, Alacakaranlık, Transformers, Deadpool, Wolverine, Kara Panter, G.O.R.A., Eşkıya, Babam ve Oğlum, Yahşi Batı, Arog, Organize İşler, Mutlu Ayaklar, Çizmeli Kedi, Narnia, Rio',
    zor: 'Esaretin Bedeli, Baba, Forrest Gump, Başlangıç, Yıldızlararası, Kuzuların Sessizliği, Dövüş Kulübü, Gladyatör, Cesur Yürek, Truman Show, Yeşil Yol, Hayat Güzeldir, Ucuz Roman, Leon, Amelie, Prestij, Vizontele, Ayla, Müslüm, Kış Uykusu, Selvi Boylum Al Yazmalım, Tosun Paşa, Süt Kardeşler, Kibar Feyzo, Neşeli Günler',
  },
  {
    id: 'oyun', name: 'Dijital Oyunlar', emoji: '🎮',
    kolay: 'Minecraft, Tetris, Super Mario, Pac-Man, Among Us, Fortnite, Roblox, Angry Birds, Candy Crush, Subway Surfers, Pokémon, Sonic, FIFA, Counter-Strike, GTA, The Sims, Clash of Clans, PUBG, Call of Duty, Temple Run, Fruit Ninja, Flappy Bird, Mario Kart, Brawl Stars, Clash Royale, Zelda, Pou, Talking Tom, Hay Day, Just Dance',
    orta: 'League of Legends, Valorant, Witcher, Skyrim, Red Dead Redemption, Elden Ring, Assassin\'s Creed, God of War, Overwatch, Rocket League, Terraria, Stardew Valley, Hollow Knight, Portal, Half-Life, Doom, Street Fighter, Mortal Kombat, Tekken, Need for Speed, Euro Truck Simulator, Plants vs Zombies, Geometry Dash, Fall Guys, Rust, Valheim, Mount and Blade, Dota, Apex Legends, Dead by Daylight',
    zor: 'Baldur\'s Gate, Dark Souls, Sekiro, Bloodborne, Cuphead, Celeste, Undertale, Hades, Factorio, RimWorld, Civilization, Age of Empires, Warcraft, StarCraft, Diablo, Metal Gear Solid, Silent Hill, Resident Evil, BioShock, Mass Effect, Halo, Cyberpunk 2077, Death Stranding, Disco Elysium, Hitman, Outer Wilds, Slay the Spire, Papers Please, Inscryption, Balatro, Lethal Company, Phasmophobia, Kerbal Space Program, Subnautica, Vampire Survivors',
  },
];

const split = (s) => String(s || '').split(/[,\n]/).map((w) => w.trim()).filter(Boolean);

export const CLUE_PACKS = RAW.map((p) => ({
  id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'clue',
  words: { kolay: [...new Set(split(p.kolay))], orta: [...new Set(split(p.orta))], zor: [...new Set(split(p.zor))] },
}));

export const splitWords = split;
