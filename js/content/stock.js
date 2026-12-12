// Tahmin Borsası — Steam oyunları ve filmler.
// Oyun satırı: "Oyun adı | Steam uygulama no (ya da görsel URL'si) | çıkış yılı | fiyat (USD, indirimsiz; ücretsizse 0) | olumlu inceleme % | Metacritic (yoksa -)"
// Film satırı (3 alan): "Film adı | vizyon yılı | IMDb puanı" — IMDb puanları yaklaşıktır, zamanla 0,1 oynayabilir.
// Yıl ve fiyatlar Aralık 2026'da Steam mağazasından doğrulandı; inceleme yüzdeleri yaklaşıktır. Oyun, yakın tahmine de puan verir.
const RAW = [
  {
    id: 'populer', name: 'Popüler Oyunlar', emoji: '🔥',
    text: `
Counter-Strike 2 | 730 | 2012 | 0 | 86 | -
Dota 2 | 570 | 2013 | 0 | 81 | 90
Team Fortress 2 | 440 | 2007 | 0 | 90 | 92
Grand Theft Auto V | 271590 | 2015 | 29.99 | 86 | 96
Red Dead Redemption 2 | 1174180 | 2019 | 59.99 | 91 | 93
The Witcher 3: Wild Hunt | 292030 | 2015 | 49.99 | 96 | 93
Cyberpunk 2077 | 1091500 | 2020 | 59.99 | 84 | 86
Elden Ring | 1245620 | 2022 | 59.99 | 92 | 94
Baldur's Gate 3 | 1086940 | 2023 | 59.99 | 96 | 96
Hogwarts Legacy | 990080 | 2023 | 59.99 | 91 | 83
Starfield | 1716740 | 2023 | 49.99 | 59 | -
Black Myth: Wukong | 2358720 | 2024 | 59.99 | 96 | -
Helldivers 2 | 553850 | 2024 | 39.99 | 80 | -
Palworld | 1623730 | 2026 | 29.99 | 94 | -
PUBG: BATTLEGROUNDS | 578080 | 2017 | 0 | 58 | -
Apex Legends | 1172470 | 2020 | 0 | 65 | 88
Overwatch 2 | 2357570 | 2023 | 0 | 24 | -
Battlefield 2042 | 1517290 | 2021 | 59.99 | 55 | -
Warframe | 230410 | 2013 | 0 | 87 | 69
Path of Exile | 238960 | 2013 | 0 | 87 | 86
Rust | 252490 | 2018 | 39.99 | 87 | 69
Forza Horizon 5 | 1551360 | 2021 | 59.99 | 86 | -
God of War | 1593500 | 2022 | 49.99 | 97 | 93
Marvel's Spider-Man Remastered | 1817070 | 2022 | 59.99 | 94 | -
Sekiro: Shadows Die Twice | 814380 | 2019 | 59.99 | 95 | 88
Dark Souls III | 374320 | 2016 | 59.99 | 94 | 89
Resident Evil 4 | 2050650 | 2023 | 39.99 | 96 | 91
Resident Evil 2 | 883710 | 2019 | 39.99 | 97 | 89
Monster Hunter: World | 582010 | 2018 | 29.99 | 89 | 88
Assassin's Creed Odyssey | 812140 | 2018 | 59.99 | 83 | -
Fallout 4 | 377160 | 2015 | 19.99 | 82 | 84
The Elder Scrolls V: Skyrim Special Edition | 489830 | 2016 | 39.99 | 93 | 74
Fallout: New Vegas | 22380 | 2010 | 9.99 | 95 | 84
Sea of Thieves | 1172620 | 2020 | 39.99 | 87 | -
Detroit: Become Human | 1222140 | 2020 | 39.99 | 94 | 80
Persona 5 Royal | 1687950 | 2022 | 59.99 | 96 | 95
`,
  },
  {
    id: 'indie', name: 'Bağımsız (Indie) Efsaneler', emoji: '🌱',
    text: `
Stardew Valley | 413150 | 2016 | 14.99 | 98 | 89
Terraria | 105600 | 2011 | 9.99 | 97 | 83
Hollow Knight | 367520 | 2017 | 14.99 | 97 | 87
Hades | 1145360 | 2020 | 24.99 | 98 | 93
Celeste | 504230 | 2018 | 19.99 | 97 | 88
Undertale | 391540 | 2015 | 9.99 | 96 | 92
Cuphead | 268910 | 2017 | 19.99 | 96 | 88
Vampire Survivors | 1794680 | 2022 | 4.99 | 98 | 86
Slay the Spire | 646570 | 2019 | 24.99 | 97 | 89
Balatro | 2379780 | 2024 | 14.99 | 98 | 90
Dead Cells | 588650 | 2018 | 24.99 | 96 | 89
The Binding of Isaac: Rebirth | 250900 | 2014 | 14.99 | 97 | -
Inscryption | 1092790 | 2021 | 19.99 | 96 | 85
Outer Wilds | 753640 | 2020 | 24.99 | 95 | 85
OMORI | 1150690 | 2020 | 19.99 | 97 | 88
Papers, Please | 239030 | 2013 | 9.99 | 97 | 85
Limbo | 48000 | 2011 | 12.49 | 93 | 88
Inside | 304430 | 2016 | 24.99 | 94 | 87
Firewatch | 383870 | 2016 | 19.99 | 87 | 81
Ori and the Will of the Wisps | 1057090 | 2020 | 29.99 | 96 | 88
Geometry Dash | 322170 | 2014 | 4.99 | 92 | -
Plants vs. Zombies GOTY Edition | 3590 | 2009 | 4.99 | 97 | 87
Among Us | 945360 | 2018 | 4.99 | 91 | 85
Lethal Company | 1966720 | 2023 | 9.99 | 97 | -
Phasmophobia | 739630 | 2020 | 19.99 | 95 | -
`,
  },
  {
    id: 'kum', name: 'Hayatta Kalma, Strateji & Simülasyon', emoji: '🏗️',
    text: `
RimWorld | 294100 | 2018 | 34.99 | 98 | 87
Factorio | 427520 | 2020 | 35 | 98 | 90
Satisfactory | 526870 | 2024 | 39.99 | 96 | 91
Cities: Skylines | 255710 | 2015 | 29.99 | 93 | 85
Sid Meier's Civilization V | 8930 | 2010 | 29.99 | 96 | 90
Sid Meier's Civilization VI | 289070 | 2016 | 59.99 | 83 | 88
Crusader Kings III | 1158310 | 2020 | 49.99 | 86 | 91
Hearts of Iron IV | 394360 | 2016 | 49.99 | 88 | 83
Stellaris | 281990 | 2016 | 49.99 | 85 | 78
Kerbal Space Program | 220200 | 2015 | 39.99 | 95 | 88
Euro Truck Simulator 2 | 227300 | 2012 | 19.99 | 97 | 79
American Truck Simulator | 270880 | 2016 | 19.99 | 96 | 76
Mount & Blade II: Bannerlord | 261550 | 2022 | 49.99 | 85 | 77
Project Zomboid | 108600 | 2013 | 24.99 | 93 | -
Don't Starve Together | 322330 | 2016 | 14.99 | 95 | 83
Valheim | 892970 | 2026 | 29.99 | 94 | 89
Subnautica | 264710 | 2018 | 29.99 | 96 | 87
The Forest | 242760 | 2018 | 19.99 | 95 | 83
Sons Of The Forest | 1326470 | 2024 | 29.99 | 86 | -
Raft | 648800 | 2022 | 19.99 | 94 | -
Grounded | 962130 | 2022 | 39.99 | 89 | 83
Unturned | 304930 | 2017 | 0 | 89 | -
`,
  },
  {
    id: 'parti', name: 'Klasikler & Arkadaşlarla', emoji: '🎉',
    text: `
Portal | 400 | 2007 | 9.99 | 98 | 90
Portal 2 | 620 | 2011 | 9.99 | 99 | 95
Half-Life 2 | 220 | 2004 | 9.99 | 97 | 96
Left 4 Dead 2 | 550 | 2009 | 9.99 | 97 | 89
Garry's Mod | 4000 | 2006 | 9.99 | 97 | -
PAYDAY 2 | 218620 | 2013 | 9.99 | 87 | 79
Borderlands 2 | 49520 | 2012 | 19.99 | 94 | 89
Divinity: Original Sin 2 | 435150 | 2017 | 44.99 | 95 | 93
It Takes Two | 1426210 | 2021 | 39.99 | 95 | 89
Deep Rock Galactic | 548430 | 2020 | 29.99 | 97 | 85
Dead by Daylight | 381210 | 2016 | 19.99 | 80 | -
Human: Fall Flat | 477160 | 2016 | 19.99 | 92 | 70
Goat Simulator | 265930 | 2014 | 9.99 | 90 | 62
`,
  },
];

const FILMS = [
  {
    id: 'f-efsane', name: 'Filmler: IMDb Efsaneleri', emoji: '🎬',
    text: `
Esaretin Bedeli (The Shawshank Redemption) | 1994 | 9.3
Baba (The Godfather) | 1972 | 9.2
Kara Şövalye (The Dark Knight) | 2008 | 9.0
Baba 2 (The Godfather Part II) | 1974 | 9.0
12 Öfkeli Adam (12 Angry Men) | 1957 | 9.0
Schindler'in Listesi | 1993 | 9.0
Yüzüklerin Efendisi: Kralın Dönüşü | 2003 | 9.0
Ucuz Roman (Pulp Fiction) | 1994 | 8.9
Yüzüklerin Efendisi: Yüzük Kardeşliği | 2001 | 8.9
İyi, Kötü ve Çirkin | 1966 | 8.8
Forrest Gump | 1994 | 8.8
Dövüş Kulübü (Fight Club) | 1999 | 8.8
Başlangıç (Inception) | 2010 | 8.8
Yüzüklerin Efendisi: İki Kule | 2002 | 8.8
Matrix | 1999 | 8.7
Sıkı Dostlar (Goodfellas) | 1990 | 8.7
Yıldızlararası (Interstellar) | 2014 | 8.7
Guguk Kuşu | 1975 | 8.7
Yedi (Se7en) | 1995 | 8.6
Kuzuların Sessizliği | 1991 | 8.6
Er Ryan'ı Kurtarmak | 1998 | 8.6
Hayat Güzeldir (La vita è bella) | 1997 | 8.6
Yeşil Yol (The Green Mile) | 1999 | 8.6
Ruhların Kaçışı (Spirited Away) | 2001 | 8.6
Terminatör 2 | 1991 | 8.6
Geleceğe Dönüş | 1985 | 8.5
Parazit (Parasite) | 2019 | 8.5
Gladyatör | 2000 | 8.5
Aslan Kral | 1994 | 8.5
Leon | 1994 | 8.5
Köstebek (The Departed) | 2006 | 8.5
Whiplash | 2014 | 8.5
Prestij (The Prestige) | 2006 | 8.5
Olağan Şüpheliler | 1995 | 8.5
Can Dostum (Intouchables) | 2011 | 8.5
Zincirsiz (Django Unchained) | 2012 | 8.5
Piyanist | 2002 | 8.5
Psycho | 1960 | 8.5
Casablanca | 1942 | 8.5
Cinnet (The Shining) | 1980 | 8.4
Akıl Defteri (Memento) | 2000 | 8.4
Adsız Kahramanlar (Inglourious Basterds) | 2009 | 8.4
Senin Adın (Your Name) | 2016 | 8.4
Oldboy | 2003 | 8.3
Amelie | 2001 | 8.3
Cesur Yürek | 1995 | 8.3
Can Dostum (Good Will Hunting) | 1997 | 8.3
Oppenheimer | 2023 | 8.3
`,
  },
  {
    id: 'f-gise', name: 'Filmler: Gişe Rekortmenleri', emoji: '🍿',
    text: `
Titanik | 1997 | 7.9
Avatar | 2009 | 7.9
Avatar: Suyun Yolu | 2022 | 7.5
Yenilmezler: Son Oyun (Endgame) | 2019 | 8.4
Yenilmezler: Sonsuzluk Savaşı | 2018 | 8.4
Yenilmezler (The Avengers) | 2012 | 8.0
Örümcek Adam: Eve Dönüş Yok | 2021 | 8.2
Demir Adam (Iron Man) | 2008 | 7.9
Kara Panter | 2018 | 7.3
Kaptan Marvel | 2019 | 6.8
Thor: Aşk ve Gök Gürültüsü | 2022 | 6.2
Deadpool | 2016 | 8.0
Deadpool & Wolverine | 2024 | 7.6
Logan | 2017 | 8.1
Joker | 2019 | 8.4
Joker: İkili Delilik | 2024 | 5.2
Batman (The Batman) | 2022 | 7.8
Batman v Süpermen | 2016 | 6.5
Çelik Adam (Man of Steel) | 2013 | 7.1
Intihar Timi (Suicide Squad) | 2016 | 5.9
Venom | 2018 | 6.6
Jurassic Park | 1993 | 8.2
Karayip Korsanları: Siyah İncinin Laneti | 2003 | 8.1
Harry Potter ve Felsefe Taşı | 2001 | 7.6
Harry Potter ve Ölüm Yadigârları: Bölüm 2 | 2011 | 8.1
Yıldız Savaşları: Güç Uyanıyor | 2015 | 7.8
Yıldız Savaşları: Skywalker'ın Yükselişi | 2019 | 6.4
Yıldız Savaşları (1977) | 1977 | 8.6
İmparator Geri Dönüyor | 1980 | 8.7
Hızlı ve Öfkeli (2001) | 2001 | 6.8
Hızlı ve Öfkeli 10 (Fast X) | 2023 | 5.8
Transformers | 2007 | 7.0
Top Gun: Maverick | 2022 | 8.2
Çılgın Max: Fury Road | 2015 | 8.1
Dune: Çöl Gezegeni | 2021 | 8.0
Dune: Çöl Gezegeni Bölüm İki | 2024 | 8.5
Barbie | 2023 | 6.8
John Wick | 2014 | 7.4
Kill Bill: Vol. 1 | 2003 | 8.2
Para Avcısı (The Wolf of Wall Street) | 2013 | 8.2
Zindan Adası (Shutter Island) | 2010 | 8.2
Kayıp Kız (Gone Girl) | 2014 | 8.1
Marslı (The Martian) | 2015 | 8.0
Yerçekimi (Gravity) | 2013 | 7.7
Matrix Resurrections | 2021 | 5.7
Jaws | 1975 | 8.1
E.T. | 1982 | 7.9
Evde Tek Başına | 1990 | 7.7
Felekten Bir Gece (The Hangover) | 2009 | 7.7
La La Land | 2016 | 8.0
Kapan (Get Out) | 2017 | 7.8
Her Şey Her Yerde Aynı Anda | 2022 | 7.8
Sosyal Ağ | 2010 | 7.8
Truman Show | 1998 | 8.2
`,
  },
  {
    id: 'f-anim', name: 'Filmler: Animasyon', emoji: '🧸',
    text: `
Oyuncak Hikâyesi | 1995 | 8.3
Yukarı Bak (Up) | 2009 | 8.3
WALL·E | 2008 | 8.4
Coco | 2017 | 8.4
Örümcek-Adam: Örümcek Evreninde | 2018 | 8.4
Kayıp Balık Nemo | 2003 | 8.2
Ters Yüz | 2015 | 8.1
Ters Yüz 2 | 2024 | 7.6
Ratatuy (Ratatouille) | 2007 | 8.1
İnanılmaz Aile | 2004 | 8.0
Shrek | 2001 | 7.9
Kung Fu Panda | 2008 | 7.6
Buz Devri | 2002 | 7.5
Karlar Ülkesi (Frozen) | 2013 | 7.4
Madagaskar | 2005 | 6.9
Minyonlar | 2015 | 6.4
Süper Mario Kardeşler Filmi | 2023 | 7.0
Ejderhanı Nasıl Eğitirsin | 2010 | 8.1
Zootropolis | 2016 | 8.0
Canavarlar Şirketi | 2001 | 8.1
Arabalar | 2006 | 7.3
Prenses Mononoke | 1997 | 8.3
Komşum Totoro | 1988 | 8.1
`,
  },
  {
    id: 'f-yerli', name: 'Filmler: Yerli Klasikler', emoji: '🇹🇷',
    text: `
Hababam Sınıfı | 1975 | 9.2
Tosun Paşa | 1976 | 8.9
Süt Kardeşler | 1976 | 8.8
Neşeli Günler | 1978 | 8.9
Selvi Boylum Al Yazmalım | 1977 | 8.3
Babam ve Oğlum | 2005 | 8.2
Eşkıya | 1996 | 8.1
7. Koğuştaki Mucize | 2019 | 8.2
Ayla | 2017 | 8.3
Kış Uykusu | 2014 | 8.0
Bir Zamanlar Anadolu'da | 2011 | 7.8
G.O.R.A. | 2004 | 8.0
Vizontele | 2001 | 8.0
Organize İşler | 2005 | 7.6
Yahşi Batı | 2009 | 7.4
Recep İvedik | 2008 | 4.6
`,
  },
  {
    id: 'f-fiyasko', name: 'Filmler: Meşhur Fiyaskolar', emoji: '🍅',
    text: `
Cats | 2019 | 2.8
Dragonball Evolution | 2009 | 2.5
The Room | 2003 | 3.6
Batman ve Robin | 1997 | 3.8
Kedi Kadın (Catwoman) | 2004 | 3.4
Son Hava Bükücü (The Last Airbender) | 2010 | 4.0
Grinin Elli Tonu | 2015 | 4.2
Alacakaranlık (Twilight) | 2008 | 5.3
Morbius | 2022 | 5.2
Freddy'nin Pizza Dükkânında Beş Gece | 2023 | 5.4
Pixels | 2015 | 5.6
Büyük Çocuklar (Grown Ups) | 2010 | 6.0
`,
  },
];

export function parseStock(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && l.includes('|')).map((l) => {
    const parts = l.split('|').map((x) => (x || '').trim());
    if (parts.length === 3) {
      // film: ad | yıl | IMDb
      const imdb = Math.round(parseFloat(parts[2].replace(',', '.')) * 10) / 10;
      return { name: parts[0], img: '', year: +parts[1], imdb, film: true };
    }
    const [name, img, year, price, score, meta] = parts;
    const mc = parseInt(meta, 10);
    return { name, img, year: +year, price: +String(price).replace(',', '.'), score: +score, meta: mc >= 1 && mc <= 100 ? mc : null };
  }).filter((g) => g.name && (g.film ? g.year > 1880 && g.imdb >= 1 && g.imdb <= 10 : g.year > 1970 && !isNaN(g.price) && g.score >= 0 && g.score <= 100));
}
export const stockToText = (items) => items.map((g) => (g.film ? `${g.name} | ${g.year} | ${g.imdb}` : `${g.name} | ${g.img} | ${g.year} | ${g.price} | ${g.score} | ${g.meta || '-'}`)).join('\n');
export const stockImage = (img) => (/^\d+$/.test(String(img)) ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${img}/header.jpg` : img || '');

export const STOCK_PACKS = [...RAW, ...FILMS].map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'stock', items: parseStock(p.text) }));
