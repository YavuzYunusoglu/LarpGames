// Parti oyunları içerikleri: Kapışma Arenası / Lafı Yapıştır (quip), Sürü Psikolojisi (herd),
// Dalga Boyu (scale), Sessiz Sinema (mime)
import { parseLines } from './who.js';

// ---------- Kapışma Arenası & Lafı Yapıştır: absürt sorular ----------
const QUIP = [
  {
    id: 'absurt', name: 'Absürt Sorular', emoji: '🤪',
    text: `
Ameliyatta cerrahtan asla duymak istemeyeceğin cümle
Bir süper kahramanın sahip olabileceği en gereksiz güç
İlk buluşmada söylenebilecek en kötü cümle
Bir kedinin internetten sipariş edeceği ilk şey
Uzaylıların Dünya hakkında yazdığı tek yıldızlı yorum
Fal kurabiyesinden çıkabilecek en kötü not
En kötü dövme fikri
Mezar taşına yazılabilecek en komik söz
Bir dedektif dizisi için en saçma isim
Ev sahibinin kiracıya atabileceği en tuhaf mesaj
Bir robotun ilk aşk mektubunun ilk cümlesi
Aile WhatsApp grubuna yanlışlıkla atılan en kötü mesaj
Okul müdürünün anonsla söyleyebileceği en tuhaf şey
Bir dinozorun özgeçmişindeki "yetenekler" kısmı
Pilotun anonsla söyleyebileceği en korkutucu cümle
Bir kebapçının yeni "vegan" menüsündeki ürün
En kötü süper kötü adı
Kayınvalidenin hediye edebileceği en garip şey
Bir YouTuber'ın en saçma video başlığı
Taksicinin seninle konuşmaya başladığı en tuhaf konu
Bir parfüm reklamının en kötü sloganı
İnsanlığa verilebilecek en gereksiz kehanet
Bir köpeğin günlüğündeki en dramatik cümle
Kargo şirketinin en saçma "teslim edemedik" bahanesi
Bir zombinin diyet listesindeki tek madde
Hayalet olsan insanları korkutmak için yapacağın en zararsız şey
Öğretmenin karneye yazabileceği en acımasız not
Bir uzay istasyonunda asla söylenmemesi gereken cümle
İş görüşmesinde verilebilecek en kötü cevap
Çaycının müşteriye sorabileceği en tuhaf soru
Bir masal kahramanının vergi dairesine yazdığı dilekçe
Yeni bir ulusal bayramın adı
Bir korku filmindeki fazla sakin karakterin repliği
Akıllı buzdolabının sana attığı bildirim
Doktorun reçeteye yazabileceği en tuhaf ilaç
En kötü bebek adı önerisi
Bir dizi finalinin en saçma son sahnesi
Kediler dünyayı ele geçirse çıkaracakları ilk yasa
Mahalle muhtarının en tuhaf seçim vaadi
Bir sihirbazın yanlış giden numarası
Bir otel yorumundaki en kötü tek yıldız sebebi
Kahve falında çıkan en saçma şekil
Tatil valizinde asla olmaması gereken eşya
Yemek yarışmasında jürinin en kırıcı yorumu
Yapay zekânın asla öğrenmemesi gereken şey
Bir ev bitkisinin intikam planı
Hayatının tek cümlelik özeti
Bir hakemin verebileceği en saçma karar
Uçak yemeğinin gizli malzemesi
Bir kaplumbağanın motivasyon konuşması
Telefonun şarjı %1'deyken atılacak son mesaj
Bir şarkıcının konser ortasında söylememesi gereken şey
Dünyanın en kötü icadı
Annenin "konuşacağız" dedikten sonraki ilk cümlesi
Bir ninjanın en büyük korkusu
Okul gezisinde yaşanabilecek en kötü olay
Yeni bir olimpiyat sporu
Bir ejderhanın flört uygulaması biyografisi
Komşunun kapısına bırakılmış en kibar şikâyet notu
Bir pandanın sabah rutini
Lunaparkta asla binilmemesi gereken oyuncak
Uzaylıların insanlardan çaldığı ilk eşya
Bir korsanın en tuhaf hazinesi
Beden hocasının en sevdiği ceza
Bir kitabın en kötü son cümlesi
100 yıl sonra müzede sergilenecek bugünkü eşya
Bir patatesin hayat felsefesi
En kötü moral konuşması
Yeni çıkan bir cips aroması
Kafede asla sipariş edilmemesi gereken içecek
Muhtarlık panosundaki en tuhaf ilan
Bir mumyanın uyanınca söylediği ilk şey
Kardan adamın yaz tatili planı
Emekli bir kötü adamın yeni hobisi
Bir ofisteki en gereksiz toplantının konusu
Bir martının simit çalarken söylediği
Kutup ayısının Antalya'daki ilk şikâyeti
AVM'deki en gereksiz mağaza
Bir aşk şarkısının en kötü nakaratı
Bir ağacın sonbaharda yazdığı veda notu
Kendi biyografi filminin adı
Kopya kâğıdında yazan en gereksiz bilgi
Bir uzay gemisinin acil durum talimatı
GPS'in seni kaybettiğinde söylediği cümle
Bir kafeteryanın "günün çorbası" tahtasına yazılan en kötü çorba
Robot süpürgenin gizli günlüğü
Bir zürafanın en büyük derdi
Kahramanın kötü adama söyleyebileceği en kötü laf sokma
`,
  },
  {
    id: 'bizden', name: 'Bizden Laflar', emoji: '🧿',
    text: `
Bayram ziyaretinde teyzenin sorabileceği en can sıkıcı soru
Dolmuşta "inecek var" yerine söylenebilecek en tuhaf cümle
Kapıcının asansöre astığı yeni kural
Halı sahada kalecinin en büyük bahanesi
Babanın kumandayı kaybettiğinde kurduğu ilk cümle
Mahalle bakkalının veresiye defterindeki en tuhaf kayıt
Düğünde takı merasiminde duyulabilecek en kötü anons
Pazarcının en yaratıcı bağırması
Yeni bir Türk dizisinin en klişe adı
Askerlik anısının en abartılı versiyonu
Kına gecesinde söylenmemesi gereken şey
Annenin "Bu ne hal?" demesine verilebilecek en kötü cevap
Ehliyet sınavında söylenebilecek en kötü cümle
Komşu teyzenin balkondan bağırdığı en tuhaf şey
Muhtarın mahalle WhatsApp grubuna attığı mesaj
Vapurda martılara hitaben yapılan konuşma
Simitçinin yeni lüks simit çeşidi
Kahvehanede okey masasında duyulan en büyük yalan
Nenenin en ağır nasihati
Kurban bayramında yaşanabilecek en kaotik olay
`,
  },
  {
    id: 'oyun', name: 'Oyuncu Lafları', emoji: '🎮',
    text: `
Bir oyun güncellemesinin yama notlarında görmek istemeyeceğin cümle
Ölünce çıkan "GAME OVER" yerine yazsa daha çok koyacak şey
Bir NPC'nin gizli günlüğündeki ilk cümle
Kaybedince kumandayı fırlatan arkadaşın bahanesi
Yükleme ekranında çıkan en işe yaramaz ipucu
Takım arkadaşının sesli sohbette yemek yerken söylediği şey
Bir oyun kutusunun arkasına eklenmesi gereken yeni uyarı
Bir boss'un ikinci fazda söylediği en ezik cümle
Oyun içi mağazada satılan en saçma ürün
Annen "bir el daha" dediğinde aslında kastettiği süre
Rank düşünce kendini teselli etmek için söylediğin söz
Bir oyun yapımcısının gecikmeyi açıklarken kullandığı bahane
Tüccar NPC'nin müşteriye asla söylememesi gereken şey
Creeper'ın patlamadan önceki son sözleri
Among Us'ta acil toplantıda yapılmış en kötü savunma
Ping 999 iken söylenecek en iyi bahane
"Zor" modun da üstüne eklenecek yeni zorluk seviyesinin adı
Steam'de görebileceğin en dürüst olumsuz yorum
Oyun kolunun gizli bir tuşu olsaydı ne işe yarardı?
Battle pass'in 100. seviye ödülü olarak verilen hayal kırıklığı
"Son maç, söz" diyen birinin 3 saat sonra kurduğu cümle
Yeni bir ajanın/şampiyonun en işe yaramaz yeteneği
Futbol oyununda maç kaybedince söylenen "hile var" cümlesinin uzun versiyonu
Bir korku oyunu karakterinin yapabileceği en mantıklı şey
Speedrunner'ların yeni keşfettiği en absürt kısayol
Bir RPG karakterinin özgeçmişindeki "özel yetenekler" kısmı
Kayıt noktası olmayan bir oyunun yapımcısına yazılan mektup
Konsolunun açılışta fısıldadığı gizli mesaj
Bir oyunun film uyarlamasının en kötü olabilecek sloganı
Oyunda "AFK" kalan arkadaşın döndüğünde söylediği ilk şey
`,
  },
];

// ---------- Sürü Psikolojisi: herkesin aynı cevabı vermeye çalıştığı sorular ----------
const HERD = [
  {
    id: 'genel', name: 'Genel', emoji: '🐑',
    text: `
Pizzaya asla konmaması gereken malzeme?
Bir kediye en çok verilen isim?
Sabah uyanınca ilk yapılan şey?
En çok kullanılan emoji?
Kahvaltının olmazsa olmazı?
Bir meyve söyle.
Bir renk söyle.
En sinir bozucu ses?
Bir süper kahraman söyle.
En sevilen dondurma aroması?
Bir köpek ırkı söyle.
En korkulan hayvan?
Uzaya götürülecek tek yiyecek?
Yağmurlu bir günde yapılacak şey?
Okulda en sevilmeyen ders?
Sinemada yenen şey?
Bir mevsim söyle.
Bir çizgi film karakteri söyle.
En iyi tatil aktivitesi?
Telefonda en çok kullanılan uygulama?
Alkolsüz bir içecek söyle.
Bir ülke söyle.
Kamp ateşinde ne pişirilir?
Bir müzik aleti söyle.
Bir spor dalı söyle.
Bir oyun konsolu söyle.
Bir kuş söyle.
Doğum gününde en çok verilen hediye?
Bir masal kahramanı söyle.
Bir deniz canlısı söyle.
Bir çiçek söyle.
Plaja mutlaka götürülen şey?
Bir gezegen söyle.
Kış denince akla gelen ilk şey?
En sevilen pizza malzemesi?
Bir sosyal medya uygulaması söyle.
Markette en çok unutulan şey?
Bir böcek söyle.
Bir otomobil markası söyle.
Hastalanınca içilen şey?
Bir süper güç söyle.
En korkutucu film karakteri?
Bir oyuncak söyle.
Ofiste en çok kullanılan eşya?
Bir dinozor türü söyle.
Uçakta en kötü koltuk?
Bir Disney filmi söyle.
Bir mutfak aleti söyle.
Haftanın en sevilen günü?
Bir çorba söyle.
Bir peynir türü söyle.
Bir dağ söyle.
`,
  },
  {
    id: 'bizden', name: 'Bizden', emoji: '🧿',
    text: `
Bir Türk yemeği söyle.
Türkiye'den bir şehir söyle.
Bir futbol takımı söyle.
Bayramda en çok yenen tatlı?
Çayın yanına ne yenir?
Düğünde mutlaka çalan şarkı türü?
Bir Türk dizisi söyle.
Kahvaltıda olmazsa olmaz peynir?
Bir börek çeşidi söyle.
Annelerin en çok söylediği söz?
Mahallede en çok bulunan dükkân?
Bir kebap çeşidi söyle.
Bir Türk tatlısı söyle.
Tatile en çok gidilen ilçe?
Bir halk oyunu söyle.
Sokak lezzeti söyle.
Bir Türk şarkıcı söyle.
Misafire ilk ikram edilen şey?
`,
  },
  {
    id: 'oyun', name: 'Oyuncular', emoji: '🎮',
    text: `
Bir video oyunu karakteri söyle.
Bir oyun konsolu söyle.
Bir battle royale oyunu söyle.
Bir oyun şirketi söyle.
Minecraft'ta bir yaratık söyle.
Bir Pokémon söyle.
Bir FPS (nişancı) oyunu söyle.
Telefonda oynanan bir oyun söyle.
Bir Nintendo karakteri söyle.
Oyunlarda en sinir bozucu şey ne?
Bir korku oyunu söyle.
Bir yarış oyunu söyle.
Bir dövüş oyunu söyle.
Bir açık dünya oyunu söyle.
Bir oyun yayıncısı (streamer/YouTuber) söyle.
Oyunlarda bir silah söyle.
Bir oyun kötü karakteri söyle.
Arkadaşlarla oynanan bir kooperatif oyun söyle.
Bir oyun türü söyle.
Bir Rockstar ya da Valve oyunu söyle.
Çocukken oynadığın ilk oyunlardan birini söyle.
Bir futbol ya da spor oyunu söyle.
Steam'de herkesin kütüphanesinde olan bir oyun söyle.
Bir oyun dünyasında yaşamak istediğin yeri söyle.
Oyunlarda en sevilen evcil hayvan / yol arkadaşını söyle.
Oyun kolunda bir tuş söyle.
`,
  },
];

// ---------- Dalga Boyu: iki uçlu skalalar ----------
const SCALES = [
  {
    id: 'genel', name: 'Genel Skalalar', emoji: '📡',
    text: `
Soğuk | Sıcak
Ucuz | Pahalı
Sıkıcı | Eğlenceli
Kolay | Zor
Küçük | Büyük
Yavaş | Hızlı
Sağlıksız | Sağlıklı
Ürkütücü | Sevimli
Eski moda | Modern
Gereksiz | Vazgeçilmez
Az bilinen | Çok ünlü
Sessiz | Gürültülü
Kötü film | İyi film
Abartılmış | Hakkı verilmemiş
Çocuksu | Olgun
Kötü süper güç | Harika süper güç
Hafif | Ağır
Tatsız | Lezzetli
Yumuşak | Sert
Kirli | Temiz
Kaba | Kibar
Zararsız | Tehlikeli
Kötü koku | Güzel koku
Kötü tatil | Harika tatil
Zayıf | Güçlü
Kısa ömürlü | Uzun ömürlü
Sakin | Sinirli
Hiç romantik değil | Çok romantik
Kırsal | Şehirli
Kötü hediye | Harika hediye
Doğal | Yapay
Basit | Karmaşık
Tembel | Çalışkan
Mantıklı | Saçma
Ciddi | Komik
Kötü icat | Harika icat
Ürkütücü | Rahatlatıcı
Sıradan | Tuhaf
Kötü isim | Harika isim
Kuru | Islak
Karanlık | Aydınlık
Dağınık | Düzenli
Sabah insanı | Gece kuşu
Kötü alışkanlık | İyi alışkanlık
Bayat | Taze
Tatlı | Tuzlu
Kolay unutulur | Akılda kalır
Kötü randevu yeri | Harika randevu yeri
Kalitesiz | Kaliteli
Geçici | Kalıcı
Gerçek | Hayal ürünü
Az kalorili | Çok kalorili
Ezik | Havalı
Kötü şarkı | Efsane şarkı
Kötü oyun | Efsane oyun
Değersiz | Paha biçilemez
Sıradan iş | Hayalimdeki iş
Zararsız kötü adam | Korkunç kötü adam
Bilim | Sanat
Lüks | Zorunlu ihtiyaç
Yorucu | Dinlendirici
Kötü kahvaltı | Mükemmel kahvaltı
Masum | Suçlu
Kolay telaffuz | Zor telaffuz
Kötü korku filmi | İyi korku filmi
Evcil | Vahşi
Kolay bulunur | Nadir
Düşük teknoloji | Yüksek teknoloji
Gençler sever | Yaşlılar sever
Sabah yapılır | Gece yapılır
Kötü yetenek | Harika yetenek
Gülünç | Etkileyici
Bilinçsiz harcama | Akıllı yatırım
Kötü süper kahraman | En iyi süper kahraman
Kendi başına | Kalabalıkla
`,
  },
  {
    id: 'oyun', name: 'Oyun Skalaları', emoji: '🎮',
    text: `
Kolay oyun | Zor oyun
Kötü grafik | Muhteşem grafik
Az bilinen oyun | Herkesin bildiği oyun
Sakinleştirici oyun | Sinir bozucu oyun
Kısa oyun | Bitmeyen oyun
Tek başına oynanır | Arkadaşla oynanır
Çocuk oyunu | Yetişkin oyunu
Eski oyun | Yeni oyun
Kötü hikâye | Efsane hikâye
Ucuz oyun | Pahalı oyun
Unutulmuş | Kült
Hiç korkutmaz | Çok korkutur
Zayıf boss | Efsane boss
Gerçekçi | Absürt
Kötü oyun müziği | Efsane oyun müziği
Gerçekten ücretsiz | Para tuzağı
Az bağımlılık yapar | Çok bağımlılık yapar
Toksik topluluk | Tatlı topluluk
Rahat oyun | Rekabetçi oyun
Unutulur NPC | Unutulmaz NPC
Kötü film uyarlaması | İyi film uyarlaması
Kötü oyun karakteri | İyi oyun karakteri
Gereksiz silah | Efsane silah
Yetenek oyunu | Şans oyunu
Abartılmış | Hak ettiği değeri görmemiş
`,
  },
];

// ---------- Sessiz Sinema: kategoriler ve zorluk ----------
// Zor: çok kelimeli, soyut ya da az bilinen — gerçekten zorlasın diye.
const MIME = [
  {
    id: 'film', name: 'Filmler', emoji: '🎬',
    kolay: 'Titanik, Shrek, Batman, Örümcek Adam, Harry Potter, Aslan Kral, Karlar Ülkesi, Buz Devri, Arabalar, Kung Fu Panda, Madagaskar, King Kong, Rocky, Tarzan, Aladdin, Pinokyo, Süpermen, Joker, Kayıp Balık Nemo, Oyuncak Hikâyesi, Minyonlar, Evde Tek Başına, Jaws, Hulk, Barbie, Avatar, Godzilla, Rambo, Ratatuy, Yukarı Bak',
    orta: 'Yüzüklerin Efendisi, Yıldız Savaşları, Jurassic Park, Karayip Korsanları, Hızlı ve Öfkeli, James Bond, Geleceğe Dönüş, Terminatör, Hayalet Avcıları, Indiana Jones, Açlık Oyunları, Transformers, Matrix, Çizmeli Kedi, Mutlu Ayaklar, Zootropolis, Ters Yüz, Ejderhanı Nasıl Eğitirsin, Görevimiz Tehlike, Yenilmezler, Deadpool, Dune, John Wick, Top Gun, Kara Panter, Canavarlar Şirketi, Coco, Hobbit, Venom, Maske',
    zor: 'Esaretin Bedeli, Baba, Forrest Gump, Başlangıç, Yıldızlararası, Kuzuların Sessizliği, Gladyatör, Cesur Yürek, Truman Show, Yeşil Yol, Hayat Güzeldir, Leon, Prestij, Dövüş Kulübü, Akıl Defteri, Zindan Adası, Ucuz Roman, Guguk Kuşu, Parazit, Whiplash, Oppenheimer, Her Şey Her Yerde Aynı Anda, Kapan, Sıkı Dostlar, Er Ryan\'ı Kurtarmak, Benjamin Button\'ın Tuhaf Hikâyesi, Sil Baştan, Uçurtma Avcısı, Piyanist, Yağmur Adam',
  },
  {
    id: 'yerli', name: 'Türk Filmleri & Dizileri', emoji: '🇹🇷',
    kolay: 'Hababam Sınıfı, Recep İvedik, G.O.R.A., Kurtlar Vadisi, Leyla ile Mecnun, Çocuklar Duymasın, Avrupa Yakası, Kardeş Payı, Ezel, Muhteşem Yüzyıl, Yalı Çapkını, Kuzey Güney, Aşk-ı Memnu, Yaprak Dökümü, Arka Sokaklar',
    orta: 'Eşkıya, Babam ve Oğlum, Yahşi Batı, Arog, Organize İşler, Vizontele, Düğün Dernek, Ayla, Müslüm, Kolpaçino, Behzat Ç., Diriliş Ertuğrul, Kurtlar Vadisi Pusu, Bizim Ev, 7. Koğuştaki Mucize, Ekşi Elmalar, Kuruluş Osman, Sen Çal Kapımı, Erşan Kuneri, Prens, Gibi, Yahşi Cazibe, Tatlı Hayat, Kavak Yelleri, Ramo',
    zor: 'Selvi Boylum Al Yazmalım, Tosun Paşa, Süt Kardeşler, Kibar Feyzo, Neşeli Günler, Şaban Oğlu Şaban, Kış Uykusu, Bir Zamanlar Anadolu\'da, Gönül Yarası, Kahpe Bizans, Kader, Ahlat Ağacı, Mustang, Uzak, Kelebeğin Rüyası, Masumiyet, Yol, Sürü, Züğürt Ağa, Çiçek Abbas, Hokkabaz, Bal, Dedemin İnsanları, Mucize, Sonbahar',
  },
  {
    id: 'dizi', name: 'Yabancı Diziler', emoji: '📺',
    kolay: 'Simpsonlar, Sünger Bob, Friends, Squid Game, Stranger Things, Tom ve Jerry, Pokémon, Peppa Pig, Kral Şakir, Game of Thrones, Wednesday, Mr. Bean, Rick and Morty, The Walking Dead, La Casa de Papel',
    orta: 'Breaking Bad, Sherlock, The Office, Dark, Vikings, The Witcher, Lost, Prison Break, Peaky Blinders, Black Mirror, Dexter, How I Met Your Mother, The Boys, The Last of Us, Arcane, The Mandalorian, House of the Dragon, Lucifer, Narcos, Brooklyn Nine-Nine, The Big Bang Theory, Family Guy, Grey\'s Anatomy, The Crown',
    zor: 'Chernobyl, Westworld, True Detective, Fargo, Better Call Saul, Severance, Succession, The Sopranos, Twin Peaks, Mindhunter, Ozark, The Bear, Shōgun, Mr. Robot, Band of Brothers, The Wire, Fleabag, BoJack Horseman, Hannibal, Love Death and Robots, Black Sails, Dark Matter, Fallout, The Expanse',
  },
  {
    id: 'oyun', name: 'Dijital Oyunlar', emoji: '🎮',
    kolay: 'Minecraft, Tetris, Super Mario, Pac-Man, Among Us, Angry Birds, Subway Surfers, Fortnite, Candy Crush, Roblox, GTA, FIFA, Pokémon, Sonic, Temple Run, Fruit Ninja, Flappy Bird, Counter-Strike, The Sims, PUBG',
    orta: 'Call of Duty, Clash of Clans, Mortal Kombat, Street Fighter, Need for Speed, Plants vs Zombies, Fall Guys, Rocket League, League of Legends, Valorant, Zelda, The Witcher, Assassin\'s Creed, God of War, Overwatch, Euro Truck Simulator, Geometry Dash, Red Dead Redemption, Skyrim, Stardew Valley, Terraria, Tekken, Brawl Stars, Clash Royale, Hay Day, Mario Kart, Just Dance, Guitar Hero, Pou, Talking Tom',
    zor: 'Elden Ring, Dark Souls, Hollow Knight, Cuphead, Celeste, Portal, Half-Life, Dead by Daylight, Undertale, Hades, Factorio, Outer Wilds, Death Stranding, Disco Elysium, Baldur\'s Gate, Metal Gear Solid, Resident Evil, BioShock, Detroit Become Human, It Takes Two, Untitled Goose Game, Goat Simulator, Getting Over It, Papers Please, Kerbal Space Program, Slay the Spire, Lethal Company, Phasmophobia, Human Fall Flat, Inside',
  },
  {
    id: 'hayvan', name: 'Hayvanlar', emoji: '🐒',
    kolay: 'Maymun, Fil, Tavuk, Köpek, Kedi, Yılan, Tavşan, Kanguru, Penguen, Kurbağa, Ördek, Aslan, Balık, Kelebek, İnek, At, Ayı, Fare, Arı, Yengeç, Horoz, Kuzu, Keçi, Domuz',
    orta: 'Zürafa, Timsah, Ahtapot, Kirpi, Deve, Kaplumbağa, Baykuş, Flamingo, Yunus, Goril, Papağan, Örümcek, Sincap, Kartal, Su aygırı, Köpek balığı, Kurt, Kunduz, Gergedan, Tilki, Hindi, Salyangoz, Ağaçkakan, Yarasa, Panda',
    zor: 'Tembel hayvan, Bukalemun, Denizanası, Armadillo, Tavus kuşu, Fok, Lama, Akbaba, Ateş böceği, Ornitorenk, Mürekkep balığı, Karınca yiyen, Deniz atı, Leylek, Kaz, Istakoz, Vatoz, Dağ keçisi, Mors, Saksağan, Kene, Sivrisinek, Çekirge, Solucan, Kalamar',
  },
  {
    id: 'meslek', name: 'Meslekler', emoji: '👷',
    kolay: 'Doktor, Polis, İtfaiyeci, Aşçı, Garson, Öğretmen, Pilot, Futbolcu, Berber, Dişçi, Ressam, Şarkıcı, Fotoğrafçı, Postacı, Çiftçi, Şoför, Hemşire, Kasap',
    orta: 'Cerrah, Dalgıç, Cankurtaran, Hakem, Sihirbaz, Marangoz, Terzi, Kasiyer, Astronot, Palyaço, Bahçıvan, Kuaför, Taksici, Orkestra şefi, Boksör, Kurye, Youtuber, DJ, Yoga hocası, Veteriner',
    zor: 'Arkeolog, Dublör, Heykeltıraş, Mim sanatçısı, Bomba imha uzmanı, Vantrilok, Hayvan terbiyecisi, Barmen, Tamirci, Hava trafik kontrolörü, Borsacı, Dilbilimci, Simultane tercüman, Muhasebeci, Avukat, Psikolog, Diyetisyen, Saat tamircisi, Çilingir, Baca temizleyicisi, Arıcı, Kâhin, Koreograf, Kemancı, Jokey',
  },
  {
    id: 'eylem', name: 'Eylemler', emoji: '🏃',
    kolay: 'Yüzmek, Dişlerini fırçalamak, Uyumak, Ağlamak, Gülmek, Dans etmek, Araba sürmek, Kitap okumak, Yemek yapmak, Duş almak, Futbol oynamak, Bisiklete binmek, Selfie çekmek, Hapşırmak, Esnemek, Koşmak, Zıplamak, Telefonla konuşmak, Sakız çiğnemek, Alkışlamak',
    orta: 'Paraşütle atlamak, Halay çekmek, Balık tutmak, Çadır kurmak, Bulaşık yıkamak, Ütü yapmak, Kar topu atmak, Asansörde sıkışmak, Yağmurda ıslanmak, Kaykay yapmak, Ata binmek, Dağa tırmanmak, Mum üflemek, Pizza açmak, Saç kestirmek, Hediye paketlemek, Kravat bağlamak, Kek yapmak, Makyaj yapmak, Bavul toplamak',
    zor: 'Muz kabuğuna basıp kaymak, Sinek kovalamak, Trafikte sıkışmak, Sınavda kopya çekmek, Bebek uyutmak, Bavula fazla eşya sığdırmak, Çorap kaybetmek, Uykuda yürümek, Kaçan otobüsün arkasından koşmak, Sıcak çayı dökmek, Şifreyi unutmak, Mesajı yanlış kişiye göndermek, Alarmı erteleyip uyuyakalmak, Kapıda anahtarını aramak, Rüyada düştüğünü sanıp sıçramak, Asansörde yabancıyla göz göze gelmek, Ağır koltuğu merdivenden taşımak, Toplantıda uyuklamak, Sakızı saçına yapıştırmak, Telefon şarjının bitmesi, Kalabalıkta tanıdığa el sallayıp yanılmak, IKEA dolabı kurmak, Parmak ucunda gizlice eve girmek, Islak zeminde kaymamaya çalışmak, Wifi şifresi istemek',
  },
  {
    id: 'spor', name: 'Spor', emoji: '⚽',
    kolay: 'Futbol, Basketbol, Voleybol, Tenis, Yüzme, Boks, Koşu, Kayak, Bisiklet, Güreş, Masa tenisi, Halter',
    orta: 'Okçuluk, Eskrim, Golf, Bowling, Bilardo, Sörf, Kürek, Judo, Karate, Jimnastik, Dalış, Paten, Badminton, Dart, Formula 1, Beyzbol, Yelken, Kaykay',
    zor: 'Curling, Sumo, Polo, Kriket, Su topu, Buz hokeyi, Yamaç paraşütü, Atlı cirit, Triatlon, Senkronize yüzme, Ritmik jimnastik, Sırıkla atlama, Gülle atma, Çekiç atma, Engelli koşu, Bobsled, Kano, Artistik patinaj, Rugby, Tekvando',
  },
  {
    id: 'deyim', name: 'Deyimler & Atasözleri', emoji: '📜',
    kolay: 'Ağzı kulaklarına varmak, Etekleri zil çalmak, Kulak kabartmak, Göz kulak olmak, Eli kolu bağlı kalmak, Burnu havada olmak, Ağzı açık kalmak, Saçını başını yolmak, Gözü dönmek, Elini taşın altına koymak',
    orta: 'Pireyi deve yapmak, Dut yemiş bülbül gibi, Kulağına kar suyu kaçmak, Damdan düşer gibi, Eli ayağı buz kesmek, Dereyi görmeden paçaları sıvamak, Kaş yapayım derken göz çıkarmak, Bir taşla iki kuş vurmak, Ayağını denk almak, Tereyağından kıl çeker gibi, Atı alan Üsküdar\'ı geçti, Ayağını yorganına göre uzat',
    zor: 'Armut piş ağzıma düş, Kediye ciğer emanet etmek, İki ayağını bir pabuca sokmak, Tavşan dağa küsmüş dağın haberi olmamış, Su testisi su yolunda kırılır, Bin bilsen de bir bilene danış, Damlaya damlaya göl olur, Ak akçe kara gün içindir, Sakla samanı gelir zamanı, Üzüm üzüme baka baka kararır, Ateş düştüğü yeri yakar, Keskin sirke küpüne zarar, Dost acı söyler, Komşu komşunun külüne muhtaçtır, Balık baştan kokar, Yalancının mumu yatsıya kadar yanar, Sütten ağzı yanan yoğurdu üfleyerek yer, Atın ölümü arpadan olsun, Ağaç yaşken eğilir, Gülü seven dikenine katlanır',
  },
  {
    id: 'karakter', name: 'Çizgi Film & Masal Karakterleri', emoji: '🧚',
    kolay: 'Sünger Bob, Mickey Mouse, Pikachu, Şirinler, Temel Reis, Pembe Panter, Keloğlan, Nasreddin Hoca, Kırmızı Başlıklı Kız, Pinokyo, Külkedisi, Pamuk Prenses, Elsa, Shrek, Garfield',
    orta: 'Tom ve Jerry, Scooby-Doo, Heidi, Arı Maya, Tarzan, Peter Pan, Hulk, Örümcek Adam, Batman, Rapunzel, Hayalet Casper, Bugs Bunny, Winnie the Pooh, Rafadan Tayfa, Pepee, Maşa ile Koca Ayı, Kral Şakir, Ben 10',
    zor: 'Red Kit, Şeker Kız Candy, Kaptan Pilot, Heman, Daltonlar, Caillou, Şirin Baba, Gargamel, Dexter\'in Laboratuvarı, Johnny Bravo, Cesur Korkak Köpek, Kaptan Tsubasa, Sailor Moon, Dragon Ball, Avatar Aang, Gumball, Phineas ve Ferb, Kim Possible, Powerpuff Kızları, Hacivat ile Karagöz',
  },
  {
    id: 'soyut', name: 'Soyut & Zor Kavramlar', emoji: '🧠',
    kolay: 'Mutluluk, Korku, Aşk, Sinir, Utanç, Şaşkınlık, Uykusuzluk, Açlık',
    orta: 'Kıskançlık, Nostalji, Pişmanlık, Özgürlük, Yalnızlık, Tembellik, Heyecan, Hayal kırıklığı, Gurur, Merak, Sabır, Panik',
    zor: 'Demokrasi, Enflasyon, Yerçekimi, Evrim, Déjà vu, Karma, Bürokrasi, Kapitalizm, Fotosentez, Zaman yolculuğu, Paralel evren, Yapay zekâ, Küresel ısınma, İnternet bağımlılığı, Orta yaş krizi, Sosyal medya, Pazartesi sendromu, Sınav stresi, Ev hasreti, İlk görüşte aşk, Vicdan azabı, Ertelemek, Bilinçaltı, Kelebek etkisi, Murphy kanunu',
  },
];

const split = (s) => String(s || '').split(/[,\n]/).map((w) => w.trim()).filter(Boolean);
export function parseScales(text) {
  return parseLines(text).filter((l) => l.includes('|')).map((l) => {
    const [a, b] = l.split('|').map((x) => x.trim());
    return { a, b };
  }).filter((x) => x.a && x.b);
}
export const scalesToText = (items) => items.map((x) => `${x.a} | ${x.b}`).join('\n');

export const QUIP_PACKS = QUIP.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'quip', items: parseLines(p.text) }));
export const HERD_PACKS = HERD.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'herd', items: parseLines(p.text) }));
export const SCALE_PACKS = SCALES.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'scale', items: parseScales(p.text) }));
export const MIME_PACKS = MIME.map((p) => ({
  id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'mime',
  words: { kolay: split(p.kolay), orta: split(p.orta), zor: split(p.zor) },
}));
