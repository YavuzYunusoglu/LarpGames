// Steam Borsası — Steam oyunları.
// Satır: "Oyun adı | Steam uygulama no (ya da görsel URL'si) | çıkış yılı | fiyat (USD, indirimsiz; ücretsizse 0) | olumlu inceleme % | Metacritic (yoksa -)"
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

export function parseStock(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && l.includes('|')).map((l) => {
    const [name, img, year, price, score, meta] = l.split('|').map((x) => (x || '').trim());
    const mc = parseInt(meta, 10);
    return { name, img, year: +year, price: +String(price).replace(',', '.'), score: +score, meta: mc >= 1 && mc <= 100 ? mc : null };
  }).filter((g) => g.name && g.year > 1970 && !isNaN(g.price) && g.score >= 0 && g.score <= 100);
}
export const stockToText = (items) => items.map((g) => `${g.name} | ${g.img} | ${g.year} | ${g.price} | ${g.score} | ${g.meta || '-'}`).join('\n');
export const stockImage = (img) => (/^\d+$/.test(String(img)) ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${img}/header.jpg` : img || '');

export const STOCK_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'stock', items: parseStock(p.text) }));
