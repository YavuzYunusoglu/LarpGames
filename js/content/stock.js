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
Esaretin Bedeli (The Shawshank Redemption) | 1994 | 9.3 | https://upload.wikimedia.org/wikipedia/en/8/81/ShawshankRedemptionMoviePoster.jpg
Baba (The Godfather) | 1972 | 9.2 | https://upload.wikimedia.org/wikipedia/en/1/1c/Godfather_ver1.jpg
Kara Şövalye (The Dark Knight) | 2008 | 9.0 | https://upload.wikimedia.org/wikipedia/en/1/1c/The_Dark_Knight_%282008_film%29.jpg
Baba 2 (The Godfather Part II) | 1974 | 9.0 | https://upload.wikimedia.org/wikipedia/en/0/03/Godfather_part_ii.jpg
12 Öfkeli Adam (12 Angry Men) | 1957 | 9.0 | https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/12_Angry_Men_%281957_film_poster%29.jpg/500px-12_Angry_Men_%281957_film_poster%29.jpg
Schindler'in Listesi | 1993 | 9.0 | https://upload.wikimedia.org/wikipedia/en/3/38/Schindler%27s_List_movie.jpg
Yüzüklerin Efendisi: Kralın Dönüşü | 2003 | 9.0 | https://upload.wikimedia.org/wikipedia/en/4/48/Lord_Rings_Return_King.jpg
Ucuz Roman (Pulp Fiction) | 1994 | 8.9 | https://upload.wikimedia.org/wikipedia/en/3/3b/Pulp_Fiction_%281994%29_poster.jpg
Yüzüklerin Efendisi: Yüzük Kardeşliği | 2001 | 8.9 | https://upload.wikimedia.org/wikipedia/en/f/fb/Lord_Rings_Fellowship_Ring.jpg
İyi, Kötü ve Çirkin | 1966 | 8.8 | https://upload.wikimedia.org/wikipedia/en/4/45/Good_the_bad_and_the_ugly_poster.jpg
Forrest Gump | 1994 | 8.8 | https://upload.wikimedia.org/wikipedia/en/6/67/Forrest_Gump_poster.jpg
Dövüş Kulübü (Fight Club) | 1999 | 8.8 | https://upload.wikimedia.org/wikipedia/en/f/fc/Fight_Club_poster.jpg
Başlangıç (Inception) | 2010 | 8.8 | https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg
Yüzüklerin Efendisi: İki Kule | 2002 | 8.8 | https://upload.wikimedia.org/wikipedia/en/a/a1/Lord_Rings_Two_Towers.jpg
Matrix | 1999 | 8.7 | https://upload.wikimedia.org/wikipedia/en/d/db/The_Matrix.png
Sıkı Dostlar (Goodfellas) | 1990 | 8.7 | https://upload.wikimedia.org/wikipedia/en/7/7b/Goodfellas.jpg
Yıldızlararası (Interstellar) | 2014 | 8.7 | https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg
Guguk Kuşu | 1975 | 8.7 | https://upload.wikimedia.org/wikipedia/en/2/26/One_Flew_Over_the_Cuckoo%27s_Nest_poster.jpg
Yedi (Se7en) | 1995 | 8.6 | https://upload.wikimedia.org/wikipedia/en/6/68/Seven_%28movie%29_poster.jpg
Kuzuların Sessizliği | 1991 | 8.6 | https://upload.wikimedia.org/wikipedia/en/8/86/The_Silence_of_the_Lambs_poster.jpg
Er Ryan'ı Kurtarmak | 1998 | 8.6 | https://upload.wikimedia.org/wikipedia/en/a/ac/Saving_Private_Ryan_poster.jpg
Hayat Güzeldir (La vita è bella) | 1997 | 8.6 | https://upload.wikimedia.org/wikipedia/en/7/7c/Vitaebella.jpg
Yeşil Yol (The Green Mile) | 1999 | 8.6 | https://upload.wikimedia.org/wikipedia/en/e/e2/The_Green_Mile_%28movie_poster%29.jpg
Ruhların Kaçışı (Spirited Away) | 2001 | 8.6 | https://upload.wikimedia.org/wikipedia/en/d/db/Spirited_Away_Japanese_poster.png
Terminatör 2 | 1991 | 8.6 | https://upload.wikimedia.org/wikipedia/en/5/5e/Terminator_2-Judgment_Day.png
Geleceğe Dönüş | 1985 | 8.5 | https://upload.wikimedia.org/wikipedia/en/d/d2/Back_to_the_Future.jpg
Parazit (Parasite) | 2019 | 8.5 | https://upload.wikimedia.org/wikipedia/en/5/53/Parasite_%282019_film%29.png
Gladyatör | 2000 | 8.5 | https://upload.wikimedia.org/wikipedia/en/f/fb/Gladiator_%282000_film_poster%29.png
Aslan Kral | 1994 | 8.5 | https://upload.wikimedia.org/wikipedia/en/3/3d/The_Lion_King_poster.jpg
Leon | 1994 | 8.5 | https://upload.wikimedia.org/wikipedia/en/0/03/Leon-poster.jpg
Köstebek (The Departed) | 2006 | 8.5 | https://upload.wikimedia.org/wikipedia/en/5/50/Departed234.jpg
Whiplash | 2014 | 8.5 | https://upload.wikimedia.org/wikipedia/en/0/01/Whiplash_poster.jpg
Prestij (The Prestige) | 2006 | 8.5 | https://upload.wikimedia.org/wikipedia/en/d/d2/Prestige_poster.jpg
Olağan Şüpheliler | 1995 | 8.5 | https://upload.wikimedia.org/wikipedia/en/9/9c/Usual_suspects_ver1.jpg
Can Dostum (Intouchables) | 2011 | 8.5 | https://upload.wikimedia.org/wikipedia/en/9/93/The_Intouchables.jpg
Zincirsiz (Django Unchained) | 2012 | 8.5 | https://upload.wikimedia.org/wikipedia/en/8/8b/Django_Unchained_Poster.jpg
Piyanist | 2002 | 8.5 | https://upload.wikimedia.org/wikipedia/en/a/a6/The_Pianist_movie.jpg
Psycho | 1960 | 8.5 | https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Psycho_%281960%29_theatrical_poster_%28retouched%29.jpg/500px-Psycho_%281960%29_theatrical_poster_%28retouched%29.jpg
Casablanca | 1942 | 8.5 | https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/CasablancaPoster-Gold.jpg/500px-CasablancaPoster-Gold.jpg
Cinnet (The Shining) | 1980 | 8.4 | https://upload.wikimedia.org/wikipedia/en/1/1d/The_Shining_%281980%29_U.K._release_poster_-_The_tide_of_terror_that_swept_America_IS_HERE.jpg
Akıl Defteri (Memento) | 2000 | 8.4 | https://upload.wikimedia.org/wikipedia/en/c/c7/Memento_poster.jpg
Adsız Kahramanlar (Inglourious Basterds) | 2009 | 8.4 | https://upload.wikimedia.org/wikipedia/en/c/c3/Inglourious_Basterds_poster.jpg
Senin Adın (Your Name) | 2016 | 8.4 | https://upload.wikimedia.org/wikipedia/en/0/0b/Your_Name_poster.png
Oldboy | 2003 | 8.3 | https://upload.wikimedia.org/wikipedia/en/6/67/Oldboykoreanposter.jpg
Amelie | 2001 | 8.3 | https://upload.wikimedia.org/wikipedia/en/5/53/Amelie_poster.jpg
Cesur Yürek | 1995 | 8.3 | https://upload.wikimedia.org/wikipedia/en/e/e1/Braveheart_film_poster.png
Can Dostum (Good Will Hunting) | 1997 | 8.3 | https://upload.wikimedia.org/wikipedia/en/5/52/Good_Will_Hunting.png
Oppenheimer | 2023 | 8.3 | https://upload.wikimedia.org/wikipedia/en/4/4a/Oppenheimer_%28film%29.jpg
`,
  },
  {
    id: 'f-gise', name: 'Filmler: Gişe Rekortmenleri', emoji: '🍿',
    text: `
Titanik | 1997 | 7.9 | https://upload.wikimedia.org/wikipedia/en/1/18/Titanic_%281997_film%29_poster.png
Avatar | 2009 | 7.9 | https://upload.wikimedia.org/wikipedia/en/d/d6/Avatar_%282009_film%29_poster.jpg
Avatar: Suyun Yolu | 2022 | 7.5 | https://upload.wikimedia.org/wikipedia/en/5/54/Avatar_The_Way_of_Water_poster.jpg
Yenilmezler: Son Oyun (Endgame) | 2019 | 8.4 | https://upload.wikimedia.org/wikipedia/en/0/0d/Avengers_Endgame_poster.jpg
Yenilmezler: Sonsuzluk Savaşı | 2018 | 8.4 | https://upload.wikimedia.org/wikipedia/en/4/4d/Avengers_Infinity_War_poster.jpg
Yenilmezler (The Avengers) | 2012 | 8.0 | https://upload.wikimedia.org/wikipedia/en/8/8a/The_Avengers_%282012_film%29_poster.jpg
Örümcek Adam: Eve Dönüş Yok | 2021 | 8.2 | https://upload.wikimedia.org/wikipedia/en/0/00/Spider-Man_No_Way_Home_poster.jpg
Demir Adam (Iron Man) | 2008 | 7.9 | https://upload.wikimedia.org/wikipedia/en/0/02/Iron_Man_%282008_film%29_poster.jpg
Kara Panter | 2018 | 7.3 | https://upload.wikimedia.org/wikipedia/en/d/d6/Black_Panther_%28film%29_poster.jpg
Kaptan Marvel | 2019 | 6.8 | https://upload.wikimedia.org/wikipedia/en/4/4e/Captain_Marvel_%28film%29_poster.jpg
Thor: Aşk ve Gök Gürültüsü | 2022 | 6.2 | https://upload.wikimedia.org/wikipedia/en/8/88/Thor_Love_and_Thunder_poster.jpeg
Deadpool | 2016 | 8.0 | https://upload.wikimedia.org/wikipedia/en/2/23/Deadpool_%282016_poster%29.png
Deadpool & Wolverine | 2024 | 7.6 | https://upload.wikimedia.org/wikipedia/en/4/4c/Deadpool_%26_Wolverine_poster.jpg
Logan | 2017 | 8.1 | https://upload.wikimedia.org/wikipedia/en/3/37/Logan_2017_poster.jpg
Joker | 2019 | 8.4 | https://upload.wikimedia.org/wikipedia/en/e/e1/Joker_%282019_film%29_poster.jpg
Joker: İkili Delilik | 2024 | 5.2 | https://upload.wikimedia.org/wikipedia/en/e/e8/Joker_-_Folie_%C3%A0_Deux_poster.jpg
Batman (The Batman) | 2022 | 7.8 | https://upload.wikimedia.org/wikipedia/en/f/ff/The_Batman_%28film%29_poster.jpg
Batman v Süpermen | 2016 | 6.5 | https://upload.wikimedia.org/wikipedia/en/3/31/Batman_v_Superman_Dawn_of_Justice_poster.jpg
Çelik Adam (Man of Steel) | 2013 | 7.1 | https://upload.wikimedia.org/wikipedia/en/5/50/Man_of_Steel_%28film%29_poster.jpg
Intihar Timi (Suicide Squad) | 2016 | 5.9 | https://upload.wikimedia.org/wikipedia/en/5/5c/Suicide_Squad_%282016_film%29_poster.png
Venom | 2018 | 6.6 | https://upload.wikimedia.org/wikipedia/en/1/10/Venom_%282018_film%29_poster.png
Jurassic Park | 1993 | 8.2 | https://upload.wikimedia.org/wikipedia/en/e/e7/Jurassic_Park_poster.jpg
Karayip Korsanları: Siyah İncinin Laneti | 2003 | 8.1 | https://upload.wikimedia.org/wikipedia/en/8/89/Pirates_of_the_Caribbean_-_The_Curse_of_the_Black_Pearl.png
Harry Potter ve Felsefe Taşı | 2001 | 7.6 | https://upload.wikimedia.org/wikipedia/en/7/7a/Harry_Potter_and_the_Philosopher%27s_Stone_banner.jpg
Harry Potter ve Ölüm Yadigârları: Bölüm 2 | 2011 | 8.1 | https://upload.wikimedia.org/wikipedia/en/d/df/Harry_Potter_and_the_Deathly_Hallows_%E2%80%93_Part_2.jpg
Yıldız Savaşları: Güç Uyanıyor | 2015 | 7.8 | https://upload.wikimedia.org/wikipedia/en/a/a2/Star_Wars_The_Force_Awakens_Theatrical_Poster.jpg
Yıldız Savaşları: Skywalker'ın Yükselişi | 2019 | 6.4 | https://upload.wikimedia.org/wikipedia/en/a/af/Star_Wars_The_Rise_of_Skywalker_poster.jpg
Yıldız Savaşları (1977) | 1977 | 8.6 | https://upload.wikimedia.org/wikipedia/en/8/87/StarWarsMoviePoster1977.jpg
İmparator Geri Dönüyor | 1980 | 8.7 | https://upload.wikimedia.org/wikipedia/en/3/3f/The_Empire_Strikes_Back_%281980_film%29.jpg
Hızlı ve Öfkeli (2001) | 2001 | 6.8 | https://upload.wikimedia.org/wikipedia/en/5/54/Fast_and_the_furious_poster.jpg
Hızlı ve Öfkeli 10 (Fast X) | 2023 | 5.8 | https://upload.wikimedia.org/wikipedia/en/f/f2/Fast_X_poster.jpg
Transformers | 2007 | 7.0 | https://upload.wikimedia.org/wikipedia/en/6/66/Transformers07.jpg
Top Gun: Maverick | 2022 | 8.2 | https://upload.wikimedia.org/wikipedia/en/1/13/Top_Gun_Maverick_Poster.jpg
Çılgın Max: Fury Road | 2015 | 8.1 | https://upload.wikimedia.org/wikipedia/en/6/6e/Mad_Max_Fury_Road.jpg
Dune: Çöl Gezegeni | 2021 | 8.0 | https://upload.wikimedia.org/wikipedia/en/8/8e/Dune_%282021_film%29.jpg
Dune: Çöl Gezegeni Bölüm İki | 2024 | 8.5 | https://upload.wikimedia.org/wikipedia/en/5/52/Dune_Part_Two_poster.jpeg
Barbie | 2023 | 6.8 | https://upload.wikimedia.org/wikipedia/en/0/0b/Barbie_2023_poster.jpg
John Wick | 2014 | 7.4 | https://upload.wikimedia.org/wikipedia/en/9/98/John_Wick_TeaserPoster.jpg
Kill Bill: Vol. 1 | 2003 | 8.2 | https://upload.wikimedia.org/wikipedia/en/2/2c/Kill_Bill_Volume_1.png
Para Avcısı (The Wolf of Wall Street) | 2013 | 8.2 | https://upload.wikimedia.org/wikipedia/en/d/d8/The_Wolf_of_Wall_Street_%282013%29.png
Zindan Adası (Shutter Island) | 2010 | 8.2 | https://upload.wikimedia.org/wikipedia/en/7/76/Shutterislandposter.jpg
Kayıp Kız (Gone Girl) | 2014 | 8.1 | https://upload.wikimedia.org/wikipedia/en/0/05/Gone_Girl_Poster.jpg
Marslı (The Martian) | 2015 | 8.0 | https://upload.wikimedia.org/wikipedia/en/c/cd/The_Martian_film_poster.jpg
Yerçekimi (Gravity) | 2013 | 7.7 | https://upload.wikimedia.org/wikipedia/en/f/f6/Gravity_Poster.jpg
Matrix Resurrections | 2021 | 5.7 | https://upload.wikimedia.org/wikipedia/en/5/50/The_Matrix_Resurrections.jpg
Jaws | 1975 | 8.1 | https://upload.wikimedia.org/wikipedia/tr/d/da/Jawsfilm.JPG
E.T. | 1982 | 7.9 | https://upload.wikimedia.org/wikipedia/en/6/66/E_t_the_extra_terrestrial_ver3.jpg
Evde Tek Başına | 1990 | 7.7 | https://upload.wikimedia.org/wikipedia/en/7/76/Home_alone_poster.jpg
Felekten Bir Gece (The Hangover) | 2009 | 7.7 | https://upload.wikimedia.org/wikipedia/en/b/b9/Hangoverposter09.jpg
La La Land | 2016 | 8.0 | https://upload.wikimedia.org/wikipedia/en/a/ab/La_La_Land_%28film%29.png
Kapan (Get Out) | 2017 | 7.8 | https://upload.wikimedia.org/wikipedia/en/a/a3/Get_Out_poster.png
Her Şey Her Yerde Aynı Anda | 2022 | 7.8 | https://upload.wikimedia.org/wikipedia/en/1/1e/Everything_Everywhere_All_at_Once.jpg
Sosyal Ağ | 2010 | 7.8 | https://upload.wikimedia.org/wikipedia/en/8/8c/The_Social_Network_film_poster.png
Truman Show | 1998 | 8.2 | https://upload.wikimedia.org/wikipedia/en/c/cd/Trumanshow.jpg
`,
  },
  {
    id: 'f-anim', name: 'Filmler: Animasyon', emoji: '🧸',
    text: `
Oyuncak Hikâyesi | 1995 | 8.3 | https://upload.wikimedia.org/wikipedia/en/1/13/Toy_Story.jpg
Yukarı Bak (Up) | 2009 | 8.3 | https://upload.wikimedia.org/wikipedia/en/0/05/Up_%282009_film%29.jpg
WALL·E | 2008 | 8.4 | https://upload.wikimedia.org/wikipedia/en/4/4c/WALL-E_poster.jpg
Coco | 2017 | 8.4 | https://upload.wikimedia.org/wikipedia/en/9/98/Coco_%282017_film%29_poster.jpg
Örümcek-Adam: Örümcek Evreninde | 2018 | 8.4 | https://upload.wikimedia.org/wikipedia/en/f/fa/Spider-Man_Into_the_Spider-Verse_poster.png
Kayıp Balık Nemo | 2003 | 8.2 | https://upload.wikimedia.org/wikipedia/en/2/29/Finding_Nemo.jpg
Ters Yüz | 2015 | 8.1 | https://upload.wikimedia.org/wikipedia/en/0/0a/Inside_Out_%282015_film%29_poster.jpg
Ters Yüz 2 | 2024 | 7.6 | https://upload.wikimedia.org/wikipedia/en/f/f7/Inside_Out_2_poster.jpg
Ratatuy (Ratatouille) | 2007 | 8.1 | https://upload.wikimedia.org/wikipedia/en/5/50/RatatouillePoster.jpg
İnanılmaz Aile | 2004 | 8.0 | https://upload.wikimedia.org/wikipedia/en/2/27/The_Incredibles_%282004_animated_feature_film%29.jpg
Shrek | 2001 | 7.9 | https://upload.wikimedia.org/wikipedia/en/7/7b/Shrek_%282001_animated_feature_film%29.jpg
Kung Fu Panda | 2008 | 7.6 | https://upload.wikimedia.org/wikipedia/en/7/76/Kungfupanda.jpg
Buz Devri | 2002 | 7.5 | https://upload.wikimedia.org/wikipedia/en/3/3c/Ice_Age_%282002_film%29_poster.jpg
Karlar Ülkesi (Frozen) | 2013 | 7.4 | https://upload.wikimedia.org/wikipedia/en/0/05/Frozen_%282013_film%29_poster.jpg
Madagaskar | 2005 | 6.9 | https://upload.wikimedia.org/wikipedia/en/3/36/Madagascar_Theatrical_Poster.jpg
Minyonlar | 2015 | 6.4 | https://upload.wikimedia.org/wikipedia/en/1/19/Minions_%282015_film%29.jpg
Süper Mario Kardeşler Filmi | 2023 | 7.0 | https://upload.wikimedia.org/wikipedia/en/4/44/The_Super_Mario_Bros._Movie_poster.jpg
Ejderhanı Nasıl Eğitirsin | 2010 | 8.1 | https://upload.wikimedia.org/wikipedia/en/9/99/How_to_Train_Your_Dragon_Poster.jpg
Zootropolis | 2016 | 8.0 | https://upload.wikimedia.org/wikipedia/en/9/96/Zootopia_%28movie_poster%29.jpg
Canavarlar Şirketi | 2001 | 8.1 | https://upload.wikimedia.org/wikipedia/en/6/63/Monsters_Inc.JPG
Arabalar | 2006 | 7.3 | https://upload.wikimedia.org/wikipedia/en/3/34/Cars_2006.jpg
Prenses Mononoke | 1997 | 8.3 | https://upload.wikimedia.org/wikipedia/en/8/8c/Princess_Mononoke_Japanese_poster.png
Komşum Totoro | 1988 | 8.1 | https://upload.wikimedia.org/wikipedia/en/0/02/My_Neighbor_Totoro_-_Tonari_no_Totoro_%28Movie_Poster%29.jpg
`,
  },
  {
    id: 'f-yerli', name: 'Filmler: Yerli Klasikler', emoji: '🇹🇷',
    text: `
Hababam Sınıfı | 1975 | 9.2 | https://upload.wikimedia.org/wikipedia/en/2/25/HababamClassTheatricalPoster.jpg
Tosun Paşa | 1976 | 8.9 | https://upload.wikimedia.org/wikipedia/en/a/a7/Tosun_Pa%C5%9Fa.jpg
Süt Kardeşler | 1976 | 8.8 | https://upload.wikimedia.org/wikipedia/en/4/46/S%C3%BCt_Karde%C5%9Fler.jpg
Neşeli Günler | 1978 | 8.9
Selvi Boylum Al Yazmalım | 1977 | 8.3 | https://upload.wikimedia.org/wikipedia/en/a/aa/SelviBoylumAlYazmalim.jpg
Babam ve Oğlum | 2005 | 8.2 | https://upload.wikimedia.org/wikipedia/en/0/08/Posterbaba.jpg
Eşkıya | 1996 | 8.1 | https://upload.wikimedia.org/wikipedia/en/d/d2/E%C5%9Fk%C4%B1ya.jpg
7. Koğuştaki Mucize | 2019 | 8.2 | https://upload.wikimedia.org/wikipedia/en/4/4c/Miracle_in_Cell_No._7_poster.jpg
Ayla | 2017 | 8.3 | https://upload.wikimedia.org/wikipedia/en/8/89/Ayla_The_Daughter_of_War.jpg
Kış Uykusu | 2014 | 8.0 | https://upload.wikimedia.org/wikipedia/en/9/9c/Winter_Sleep_%28film%29.png
Bir Zamanlar Anadolu'da | 2011 | 7.8 | https://upload.wikimedia.org/wikipedia/en/6/6f/Once_Upon_a_Time_in_Anatolia.jpg
G.O.R.A. | 2004 | 8.0 | https://upload.wikimedia.org/wikipedia/en/1/17/G.O.R.A._%282004_movie_poster%29.jpg
Vizontele | 2001 | 8.0 | https://upload.wikimedia.org/wikipedia/en/3/35/Vizontele.jpg
Organize İşler | 2005 | 7.6 | https://upload.wikimedia.org/wikipedia/en/2/2d/MagicCarpetRide.jpg
Yahşi Batı | 2009 | 7.4 | https://upload.wikimedia.org/wikipedia/en/6/6f/OttomanRepublicFilmPoster.png
Recep İvedik | 2008 | 4.6 | https://upload.wikimedia.org/wikipedia/en/a/a3/RecepIvedikFilmPoster.jpg
`,
  },
  {
    id: 'f-fiyasko', name: 'Filmler: Meşhur Fiyaskolar', emoji: '🍅',
    text: `
Cats | 2019 | 2.8 | https://upload.wikimedia.org/wikipedia/en/c/cf/Cats_2019_poster.jpg
Dragonball Evolution | 2009 | 2.5 | https://upload.wikimedia.org/wikipedia/en/b/bf/Dragonball_Evolution_%282009_film%29.jpg
The Room | 2003 | 3.6 | https://upload.wikimedia.org/wikipedia/en/e/e1/TheRoomMovie.jpg
Batman ve Robin | 1997 | 3.8 | https://upload.wikimedia.org/wikipedia/en/3/37/Batman_%26_Robin_poster.jpg
Kedi Kadın (Catwoman) | 2004 | 3.4 | https://upload.wikimedia.org/wikipedia/en/0/04/Catwoman_poster.jpg
Son Hava Bükücü (The Last Airbender) | 2010 | 4.0 | https://upload.wikimedia.org/wikipedia/en/8/8e/The_Last_Airbender_Poster.png
Grinin Elli Tonu | 2015 | 4.2 | https://upload.wikimedia.org/wikipedia/en/7/73/Fifty_Shades_of_Grey_poster.jpg
Alacakaranlık (Twilight) | 2008 | 5.3 | https://upload.wikimedia.org/wikipedia/en/b/b6/Twilight_%282008_film%29_poster.jpg
Morbius | 2022 | 5.2 | https://upload.wikimedia.org/wikipedia/en/2/2f/Morbius_%28film%29_poster.jpg
Freddy'nin Pizza Dükkânında Beş Gece | 2023 | 5.4 | https://upload.wikimedia.org/wikipedia/en/d/d6/Five_Nights_At_Freddy%27s_poster.jpeg
Pixels | 2015 | 5.6 | https://upload.wikimedia.org/wikipedia/en/f/f0/PixelsOfficialPoster.jpg
Büyük Çocuklar (Grown Ups) | 2010 | 6.0 | https://upload.wikimedia.org/wikipedia/en/f/fe/Grownupsmovie.jpg
`,
  },
];

export function parseStock(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && l.includes('|')).map((l) => {
    const parts = l.split('|').map((x) => (x || '').trim());
    if (parts.length === 3 || parts.length === 4) {
      // film: ad | yıl | IMDb | afiş URL (isteğe bağlı)
      const imdb = Math.round(parseFloat(parts[2].replace(',', '.')) * 10) / 10;
      return { name: parts[0], img: parts[3] || '', year: +parts[1], imdb, film: true };
    }
    const [name, img, year, price, score, meta] = parts;
    const mc = parseInt(meta, 10);
    return { name, img, year: +year, price: +String(price).replace(',', '.'), score: +score, meta: mc >= 1 && mc <= 100 ? mc : null };
  }).filter((g) => g.name && (g.film ? g.year > 1880 && g.imdb >= 1 && g.imdb <= 10 : g.year > 1970 && !isNaN(g.price) && g.score >= 0 && g.score <= 100));
}
export const stockToText = (items) => items.map((g) => (g.film ? `${g.name} | ${g.year} | ${g.imdb}${g.img ? ` | ${g.img}` : ''}` : `${g.name} | ${g.img} | ${g.year} | ${g.price} | ${g.score} | ${g.meta || '-'}`)).join('\n');
export const stockImage = (img) => (/^\d+$/.test(String(img)) ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${img}/header.jpg` : img || '');

export const STOCK_PACKS = [...RAW, ...FILMS].map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'stock', items: parseStock(p.text) }));
