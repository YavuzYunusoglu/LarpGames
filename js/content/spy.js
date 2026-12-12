// Casus Kim? — hazır kategoriler. Her satır: "Mekân: rol, rol, rol..."
const RAW = [
  {
    id: 'sehir', name: 'Şehir Hayatı', emoji: '🏙️', desc: 'Hastane, karakol, banka… her gün gördüğümüz yerler',
    text: `
Hastane: Doktor, Hemşire, Hasta, Hasta yakını, Cerrah, Güvenlik görevlisi, Stajyer doktor, Ambulans şoförü
Hapishane: Gardiyan, Mahkûm, Cezaevi müdürü, Avukat, Ziyaretçi, Aşçı, Yeni gelen mahkûm, Revir doktoru
Karakol: Komiser, Polis memuru, Şüpheli, Şikâyetçi, Avukat, Tanık, Çaycı, Stajyer polis
Banka: Veznedar, Şube müdürü, Müşteri, Güvenlik görevlisi, Kredi uzmanı, Soyguncu, Temizlik görevlisi, Emekli amca
Kargo şubesi: Gişe görevlisi, Kurye, Paket gönderen, Sırada bekleyen teyze, Şube şefi, Kayıp kargosunu arayan, Stajyer, Kamyon şoförü
Eczane: Eczacı, Kalfa, Hasta, Reçete getiren, İlaç temsilcisi, Nöbetçi eczacı, Tansiyon ölçtüren amca, Stajyer
Belediye otobüsü: Şoför, Öğrenci, Emekli, Kontrolör, Ayakta kalan yolcu, Kulaklıklı genç, Bebek arabalı anne, Yanlış otobüse binen
Metro: Makinist, Güvenlik görevlisi, Turnike görevlisi, Sokak müzisyeni, Yolcu, Turist, Kalabalıktan bunalan, Kayıp eşya arayan
Kütüphane: Kütüphaneci, Öğrenci, Sınava çalışan, Yazar, Uyuyan okuyucu, Gürültücü çocuk, Bilgisayar kullanan, Gönüllü
Sinema: Bilet satıcısı, Yer gösterici, Mısırcı, Film eleştirmeni, Sevgili çift, Telefonla konuşan izleyici, Makinist, Geç kalan izleyici
Alışveriş merkezi: Mağaza çalışanı, Güvenlik görevlisi, Kasiyer, Vitrin gezen, Kaybolan çocuk, Mağaza müdürü, Temizlik görevlisi, İndirim avcısı
Süpermarket: Kasiyer, Reyon görevlisi, Müşteri, Kasap, Market müdürü, Poşet isteyen, Sıra kaçıran, Tadım standı görevlisi
Berber: Berber, Çırak, Müşteri, Sıra bekleyen, Sakal tıraşı olan, Çaycı, Gazete okuyan amca, Damat adayı
Kuaför: Kuaför, Manikürcü, Gelin, Müşteri, Çırak, Fön çektiren, Boya bekleyen, Dedikoducu müşteri
Kapalı otopark: Otopark görevlisi, Vale, Araç sahibi, Araba hırsızı, Yer arayan sürücü, Çekici şoförü, Güvenlik görevlisi, Kamera izleyen
`,
  },
  {
    id: 'yemek', name: 'Yeme & İçme', emoji: '🍽️', desc: 'Kebapçıdan pastaneye, pazardan çay bahçesine',
    text: `
Kebapçı: Usta, Garson, Komi, Kasiyer, Müşteri, Paket servis kuryesi, Lahmacun ustası, Ayran dağıtan çırak
Kafe: Barista, Garson, Laptopla çalışan, İlk buluşmadaki çift, Kafe sahibi, Kitap okuyan, Fenomen, Kek pişiren
Pastane: Pastacı, Kasiyer, Doğum günü pastası sipariş eden, Çırak, Tatlı krizine giren, Diyetteki müşteri, Teslimatçı, Vitrin süsleyen
Balık restoranı: Garson, Şef, Balıkçı, Müşteri, Meze taşıyan, Rakı içen amca, Sokak kedisi, Mekân sahibi
Fırın: Fırıncı, Hamurkâr, Ekmek alan, Simitçi, Servis şoförü, Kasiyer, Sabahçı müşteri, Çırak
Fast food restoranı: Kasiyer, Kızartmacı, Restoran müdürü, Çocuk menüsü isteyen, Kurye, Temizlik görevlisi, Gece acıkan genç, Sipariş ekranıyla boğuşan teyze
Semt pazarı: Domatesçi, Meyveci, Müşteri teyze, Pazarlık yapan, Hamal, Zabıta, Pazar arabası çeken, Tezgâh toplayan
Çay bahçesi: Çaycı, Garson, Tavla oynayan, Emekli, Sevgili çift, Simitçi, Aile, Kuşlara yem atan
Dondurmacı: Dondurmacı, Çocuk, Ebeveyn, Turist, Kasiyer, Kahve isteyen, Külahını düşüren çocuk, Dondurma şovu izleyen
Esnaf lokantası: Aşçı, Garson, Esnaf, Kasiyer, Öğle arası memur, Bulaşıkçı, Hesabı yazdıran, Ev yemeği özleyen
Gece kokoreççisi: Kokoreççi, Eğlenceden çıkan genç, Taksici, Bekçi, Kasiyer, Çakırkeyif müşteri, Turşucu, Paket alan
Restoran mutfağı: Şef, Şef yardımcısı, Bulaşıkçı, Garson, Stajyer aşçı, Tatlı şefi, Malzemeci, Gizli restoran eleştirmeni
Yemek festivali: Stand sahibi, Jüri üyesi, Ziyaretçi, Sunucu, Ünlü şef, Gönüllü, Fotoğrafçı, Her şeyi tadan obur
`,
  },
  {
    id: 'tatil', name: 'Tatil & Seyahat', emoji: '🏖️', desc: 'Otel, plaj, havalimanı, kamp, lunapark…',
    text: `
Otel: Resepsiyonist, Kat görevlisi, Bellboy, Turist, Otel müdürü, Balayı çifti, Şikâyetçi müşteri, Animatör
Plaj: Cankurtaran, Güneşlenen, Dondurma satıcısı, Sörfçü, Kumdan kale yapan çocuk, Şezlong görevlisi, Voleybol oynayan, Midye satıcısı
Kamp alanı: Kamp lideri, İzci, Çadır kuran, Ateş yakan, Gitar çalan, Korkak kampçı, Orman bekçisi, Mangal ustası
Kayak merkezi: Kayak hocası, Snowboardcu, Telesiyej görevlisi, Acemi kayakçı, Kafe çalışanı, Kayak kiralayan, Kurtarma ekibi, Sıcak çikolata içen
Havalimanı: Pilot, Kabin memuru, Gümrük memuru, Güvenlik görevlisi, Yolcu, Bavulu kaybolan, Rötar yiyen, Duty free satıcısı
Uçak: Pilot, Yardımcı pilot, Kabin memuru, Ağlayan bebek, Cam kenarındaki yolcu, Uçmaktan korkan, İş insanı, Kabin şefi
Yolcu gemisi: Kaptan, Barmen, Animatör, Turist, Aşçı, Gemi doktoru, Dansçı, Deniz tutan yolcu
Otogar: Muavin, Şoför, Bilet satıcısı, Yolcu, Simitçi, Hamal, Firma çığırtkanı, Otobüsü kaçıran
Müze: Rehber, Müze görevlisi, Turist, Öğrenci grubu, Ressam, Güvenlik görevlisi, Arkeolog, Flaşla fotoğraf çeken
Lunapark: Bilet görevlisi, Dönme dolap operatörü, Pamuk şekerci, Korkan çocuk, Ebeveyn, Ayı kazanan, Palyaço, Hız tutkunu
Aquapark: Cankurtaran, Kaydırak görevlisi, Çocuk, Ebeveyn, Büfe çalışanı, Güneş kremi süren, Dalga havuzu fanatiği, Animatör
Her şey dahil tatil köyü: Animatör, Barmen, Garson, Turist aile, Mini disko çocuğu, Havuz başında uyuyan, Masaj terapisti, Açık büfe avcısı
Tren yolculuğu: Kondüktör, Makinist, Yemekli vagon garsonu, Yolcu, Yataklı vagon görevlisi, Kitap okuyan, Manzara fotoğrafçısı, Biletsiz yolcu
Safari: Rehber, Fotoğrafçı, Turist, Cip şoförü, Veteriner, Kaçak avcı, Park bekçisi, Belgesel çekeni
`,
  },
  {
    id: 'is', name: 'İş Yerleri', emoji: '💼', desc: 'Ofis, fabrika, şantiye, TV stüdyosu, sanayi…',
    text: `
Ofis: Müdür, Stajyer, Muhasebeci, İK uzmanı, Yazılımcı, Sekreter, Toplantıdan kaçan, Kahve makinesi tamircisi
Fabrika: Ustabaşı, İşçi, Mühendis, Forklift operatörü, Kalite kontrolcü, Fabrika sahibi, Yemekhane çalışanı, Güvenlik görevlisi
Şantiye: Şantiye şefi, Mimar, İnşaat işçisi, Vinç operatörü, İş güvenliği uzmanı, Müteahhit, Çaycı, Şikâyetçi komşu
Çağrı merkezi: Müşteri temsilcisi, Takım lideri, Sinirli müşteri, Kalite dinleyicisi, Yeni başlayan, Bilgi işlemci, Mola bekleyen, Satış temsilcisi
TV stüdyosu: Sunucu, Kameraman, Yönetmen, Makyöz, Konuk, Seyirci, Reji asistanı, Hava durumu sunucusu
Radyo: DJ, Programcı, Konuk sanatçı, Ses teknisyeni, Canlı yayına bağlanan dinleyici, Reklam okuyan, Stajyer, Haber spikeri
Gazete: Muhabir, Editör, Foto muhabiri, Köşe yazarı, Sayfa tasarımcısı, Genel yayın yönetmeni, Stajyer muhabir, Gazete dağıtıcısı
Laboratuvar: Bilim insanı, Laborant, Profesör, Asistan, Gönüllü denek, Güvenlik görevlisi, Temizlik görevlisi, Doktora öğrencisi
Çiftlik: Çiftçi, Çoban, Traktör sürücüsü, Veteriner, Mevsimlik işçi, Çiftçinin çocuğu, Sütçü, Şehirden kaçan
Sanayi sitesi: Usta, Çırak, Müşteri, Boyacı, Yedek parçacı, Kaportacı, Çaycı, Ekspertiz uzmanı
Veteriner kliniği: Veteriner, Asistan, Kedi sahibi, Köpek sahibi, Pet kuaförü, Sekreter, Korkmuş köpek, Aşı olacak kedi
Diş hekimi: Diş hekimi, Asistan, Korkan hasta, Çocuk hasta, Sekreter, Ortodontist, İmplant yaptıran, Bekleme salonundaki
Startup ofisi: Kurucu, Yazılımcı, Tasarımcı, Yatırımcı, Stajyer, Pazarlamacı, Ürün yöneticisi, Masa tenisi şampiyonu
Moda çekimi: Fotoğrafçı, Model, Stilist, Makyöz, Işıkçı, Asistan, Marka temsilcisi, Kuaför
`,
  },
  {
    id: 'eglence', name: 'Eğlence & Spor', emoji: '🎉', desc: 'Stadyum, konser, kaçış odası, halı saha…',
    text: `
Futbol stadyumu: Futbolcu, Hakem, Teknik direktör, Taraftar, Kaleci, Spiker, Çekirdekçi, Güvenlik görevlisi
Spor salonu: Kişisel antrenör, Vücut geliştirici, Yeni üye, Resepsiyonist, Zumba hocası, Aynada selfie çeken, Koşu bandındaki, Protein tozu satıcısı
Yüzme havuzu: Cankurtaran, Yüzücü, Antrenör, Çocuk, Atlama kulesinden atlayan, Bonesini unutan, Havuz temizlikçisi, Sauna müdavimi
Bowling salonu: Bowlingci, Ayakkabı görevlisi, Doğum günü grubu, Büfeci, Şampiyon oyuncu, Acemi, Skor görevlisi, Turnuva hakemi
Konser: Şarkıcı, Davulcu, Hayran, Ses teknisyeni, Güvenlik görevlisi, Bilet kontrolcüsü, Menajer, Omuzda taşınan seyirci
Gece kulübü: DJ, Barmen, Kapıdaki fedai, Dansçı, Garson, VIP müşteri, Doğum günü kutlayan, Taksi bekleyen
Sirk: Palyaço, Akrobat, Hokkabaz, Sirk müdürü, Seyirci, Hayvan bakıcısı, İp cambazı, Patlamış mısırcı
Atari salonu: Oyuncu, Jeton satıcısı, Rekor sahibi, Çocuk, Tamirci, Ebeveyn, Langırt fanatiği, Ödül masası görevlisi
Bilardo salonu: Bilardo oyuncusu, Salon sahibi, Seyirci, Çaycı, İddiacı, Acemi, Turnuva oyuncusu, Mahallenin abisi
Kaçış odası: Oyun yöneticisi, Takım lideri, Panik yapan oyuncu, İpucu arayan, Sessiz deha, Kilit uzmanı, Süreyi tutan, Zombi kılıklı oyuncu
Karaoke bar: Şarkı söyleyen, Barmen, Mikrofonu bırakmayan, Utangaç arkadaş, Sunucu, Alkışlayan, Ses teknisyeni, Düet partneri
Halı saha: Kaleci, Golcü, Hakem, Saha sahibi, Yedek oyuncu, Maçı ayarlayan, Kenardan izleyen, Sakatlanan
Paintball: Hakem, Takım kaptanı, Keskin nişancı, Acemi, Ekipman görevlisi, Kamuflajlı oyuncu, Kaçan oyuncu, Fotoğrafçı
Maraton: Koşucu, Su dağıtan gönüllü, Seyirci, Sağlık ekibi, Hakem, Kostümlü koşucu, Rekortmen, Yarışı bırakan
`,
  },
  {
    id: 'ev', name: 'Ev, Aile & Mahalle', emoji: '🏠', desc: 'Düğün, kına, bayram, apartman toplantısı…',
    text: `
Düğün: Gelin, Damat, Nikâh memuru, Fotoğrafçı, Davetli, Halay başı, Takı takan teyze, DJ
Kına gecesi: Gelin, Kayınvalide, Gelinin annesi, Darbukacı, Gelinin arkadaşı, Kına yakan, Ağlayan teyze, Video çeken
Doğum günü partisi: Doğum günü çocuğu, Palyaço, Ebeveyn, Pastayı getiren, Hediye açan, Davetsiz misafir, Balon şişiren, Fotoğrafçı
Bayram ziyareti: Dede, Babaanne, Torun, Misafir, Şeker ikram eden, Harçlık bekleyen çocuk, Kolonya dağıtan, Uzaktan gelen akraba
Apartman toplantısı: Yönetici, Kapıcı, Huysuz komşu, Kiracı, Ev sahibi, Aidat ödemeyen, Not tutan, Yeni taşınan
Taşınma günü: Nakliyeci, Ev sahibi, Yardıma gelen arkadaş, Meraklı komşu, Kapıcı, Eşya kıran, Koli bantlayan, Pizza ısmarlayan
Piknik: Mangalcı, Çocuk, Anne, Baba, Top oynayan, Semaver yakan, Karıncalardan kaçan, Fotoğraf çeken
Mahalle bakkalı: Bakkal, Veresiye yazdıran, Çocuk, Kapıcı, Toptancı, Ekmek alan, Gazete alan amca, Dükkânın kedisi
Mahalle kahvesi: Kahveci, Okey oynayan, Emekli, Muhtar, Gazete okuyan, Maç izleyen, Tavla şampiyonu, Çırak
Çamaşırhane: Görevli, Müşteri, Kurutma bekleyen, Kayıp çorap arayan, Öğrenci, Tamirci, Ütücü, Kitap okuyan
Ev partisi: Ev sahibi, DJ arkadaş, Davetsiz misafir, Mutfakta sohbet eden, Şikâyetçi komşu, Erken giden, Oyun kuran, Kapıyı çalan polis
Yılbaşı gecesi: Noel Baba kılığındaki, Ev sahibi, Tombala çeken, Hindi pişiren, Misafir, Geri sayım yapan, Hediye dağıtan, Uyuyakalan
Sünnet düğünü: Sünnet çocuğu, Sünnetçi, Anne, Baba, Kirve, Palyaço, Davetli çocuk, Fotoğrafçı
Muhtarlık: Muhtar, Aza, İkametgâh isteyen, Mahalle sakini, Çaycı, Muhtar adayı, Belediye görevlisi, Dertli teyze
`,
  },
  {
    id: 'okul', name: 'Okul & Kampüs', emoji: '🎓', desc: 'Sınıf, kantin, yurt, sınav salonu, mezuniyet…',
    text: `
Sınıf: Öğretmen, Öğrenci, Sınıf başkanı, Arka sırada uyuyan, Çalışkan öğrenci, Kopya çeken, Müdür yardımcısı, Yeni gelen öğrenci
Öğretmenler odası: Müdür, Matematik öğretmeni, Beden eğitimi öğretmeni, Stajyer öğretmen, Hizmetli, Veli, Nöbetçi öğretmen, Rehber öğretmen
Okul kantini: Kantinci, Öğrenci, Nöbetçi öğretmen, Tost bekleyen, Sıra kaçıran, Para üstü alamayan, Diyet yapan, Müdür
Üniversite yurdu: Yurt müdürü, Oda arkadaşı, Güvenlik görevlisi, Ders çalışan, Gece atıştıran, Erasmus öğrencisi, Temizlik görevlisi, Erkenci öğrenci
Mezuniyet töreni: Mezun, Rektör, Veli, Fotoğrafçı, Konuşma yapan birinci, Kep atan, Ağlayan anne, Dersten kalan
Sınav salonu: Gözetmen, Öğrenci, Salon başkanı, Geç kalan, Kalemini unutan, Panik yapan, Erken çıkan, Kopya şüphelisi
Okul gezisi: Öğretmen, Otobüs şoförü, Rehber, Kaybolan öğrenci, Midesi bulanan, Sınıf başkanı, Gönüllü veli, Kafasına göre takılan
Beden eğitimi dersi: Beden öğretmeni, Takım kaptanı, Raporlu öğrenci, Top toplayan, Sporcu öğrenci, Takıma en son seçilen, Hakem, Su dağıtan
Dershane: Koç öğretmen, Öğrenci, Deneme sınavı sorumlusu, Sekreter, Veli, Etüt öğretmeni, Rekor kıran öğrenci, Uykusuz öğrenci
Kampüs yemekhanesi: Aşçı, Öğrenci, Akademisyen, Kasa görevlisi, Kulüp başkanı, Sınav haftası zombisi, Bulaşıkçı, Değişim öğrencisi
Okul müsameresi: Sahnedeki öğrenci, Öğretmen, Veli, Sunucu, Işıkçı, Repliğini unutan, Kostüm hazırlayan, Kamera çeken baba
Mezuniyet balosu: Balo kraliçesi, DJ, Öğretmen, Fotoğrafçı, Dans eden çift, Yalnız gelen, Organizatör, Garson
`,
  },
  {
    id: 'resmi', name: 'Resmi Daireler', emoji: '🏛️', desc: 'Adliye, nüfus, belediye, noter, itfaiye…',
    text: `
Adliye: Hâkim, Savcı, Avukat, Sanık, Tanık, Mübaşir, Zabıt kâtibi, Muhabir
Nüfus müdürlüğü: Memur, Kimlik yenileyen, Sıra numarası bekleyen, Bebeğini kaydettiren, Evrakı eksik olan, Müdür, Vesikalıkçı, Güvenlik görevlisi
Belediye: Belediye başkanı, Zabıta, Memur, Vatandaş, Mimar, Temizlik işçisi, Basın sözcüsü, Meclis üyesi
Askeri kışla: Komutan, Er, Çavuş, Aşçı, Nöbetçi, Revir doktoru, Ziyarete gelen aile, Acemi asker
Seçim sandığı: Sandık başkanı, Seçmen, Parti gözlemcisi, Polis, İlk kez oy veren, Yaşlı seçmen, Muhabir, Sandık görevlisi
Vergi dairesi: Vergi memuru, Mali müşavir, Esnaf, Sıradaki vatandaş, Müdür, Stajyer, Fotokopici, Çaycı
Noter: Noter, Kâtip, Vekâlet veren, Araba satan, Araba alan, Yeminli tercüman, Sırada bekleyen, Avukat
Vize başvuru merkezi: Konsolos, Vize memuru, Başvuru sahibi, Tercüman, Güvenlik görevlisi, Evrakı eksik olan, Turist, Öğrenci
Gümrük kapısı: Gümrük memuru, Tır şoförü, Turist, Narkotik köpeği eğitmeni, Kaçakçı, Duty free çalışanı, Sürücü, Bekleyen yolcu
İtfaiye: İtfaiyeci, İtfaiye amiri, Arazöz şoförü, Kedisi ağaçta kalan, Telsizci, Stajyer, Yangın müfettişi, Çaycı
`,
  },
  {
    id: 'yolda', name: 'Yolda', emoji: '🚕', desc: 'Taksi, dolmuş, vapur, benzinlik, mola yeri…',
    text: `
Taksi: Taksici, Yolcu, Turist, Trafik polisi, Durakta bekleyen, Navigasyona bağımlı, Acelesi olan yolcu, Durak başkanı
Dolmuş: Dolmuşçu, Parayı uzatan yolcu, Ayakta yolcu, Öğrenci, Yaşlı teyze, "İnecek var" diyen, Şoförün arkadaşı, Duraktaki adam
Vapur: Kaptan, Çaycı, Martılara simit atan, Turist, İskele görevlisi, Gazete okuyan, Manzara fotoğrafçısı, Son anda yetişen
Benzinlik: Pompacı, Kasiyer, Sürücü, Tır şoförü, Lastikçi, Market çalışanı, Kahve alan, Araba yıkatan
Otoyol mola yeri: Garson, Otobüs yolcusu, Muavin, Tır şoförü, Gözlemeci, Tuvalet görevlisi, Hediyelik eşyacı, Uyuyan şoför
Köprü trafiği: Sürücü, Motokurye, Su satan, Trafik polisi, Korna çalan, Radyo dinleyen, Kaza yapan, Ambulans şoförü
Teleferik: Operatör, Turist, Yükseklik korkusu olan, Fotoğrafçı, Kayakçı, Bilet görevlisi, Bakım teknisyeni, Sevgili çift
Aile araba yolculuğu: Direksiyondaki baba, Haritayı tutan anne, Arka koltuktaki çocuk, Dede, Midesi bulanan, "Daha ne kadar var?" diyen, Uyuyan, Atıştırmalık dağıtan
Feribot: Kaptan, Güverte görevlisi, Araç sürücüsü, Yolcu, Kafeterya çalışanı, Martıları besleyen, Kamyoncu, Deniz tutan
Ehliyet sınavı: Sınav görevlisi, Aday, Sürücü kursu hocası, Trafik polisi, Sırada bekleyen, Paralel park yapamayan, Üçüncü kez giren, Destek veren veli
Bisiklet turu: Rehber, Bisikletçi, Lastiği patlayan, Fotoğrafçı, Su veren, En önde giden, Yolu kaybeden, Tamirci
`,
  },
  {
    id: 'fantastik', name: 'Fantastik & Macera', emoji: '🐉', desc: 'Korsan gemisi, uzay istasyonu, şato, zombiler…',
    text: `
Korsan gemisi: Kaptan, Tayfa, Topçu, Gözcü, Aşçı, Esir, Hazine haritası okuyan, Papağan
Uzay istasyonu: Komutan, Astronot, Mühendis, Bilim insanı, Uzaylı, Doktor, Robot, Uzay turisti
Ortaçağ şatosu: Kral, Kraliçe, Şövalye, Soytarı, Aşçı, Nöbetçi, Saray büyücüsü, Prenses
Perili ev: Hayalet, Medyum, Cesur genç, Korkak arkadaş, Ev sahibi, Hayalet avcısı, Kara kedi, Emlakçı
Zombi sığınağı: Grup lideri, Doktor, Isırılmış olan, Silah uzmanı, Aşçı, Gözcü, Bilim insanı, Paranoyak
Denizaltı: Kaptan, Sonar operatörü, Aşçı, Mühendis, Dalgıç, Torpido uzmanı, Doktor, Klostrofobik er
Vahşi Batı kasabası: Şerif, Kanun kaçağı, Barmen, Kumarbaz, Kovboy, Demirci, Ödül avcısı, Posta arabacısı
Büyücülük okulu: Müdür, Öğrenci, İksir öğretmeni, Kütüphaneci, Bekçi, Ejderha bakıcısı, Okul hayaleti, Süpürge yarışçısı
Issız ada: Kazazede, Kaptan, Hazine avcısı, Doktor, Balıkçı, Ateş yakan, Umudunu kaybeden, Gizemli münzevi
Dinozor parkı: Park müdürü, Paleontolog, Bekçi, Turist, Veteriner, Bilgisayarcı, Kaçan dinozorun bakıcısı, Çocuk
Süper kahraman karargâhı: Süper kahraman, Yardımcı, Esir kötü adam, Bilim insanı, Uşak, Gazeteci, Hacker, Kahraman adayı
Taş devri mağarası: Kabile reisi, Avcı, Ateş bekçisi, Mağara ressamı, Şaman, Çocuk, Toplayıcı, Mamut çobanı
Ninja okulu: Usta, Çırak, Gizli ajan, Kılıç ustası, Nöbetçi, Aşçı, Kaçak öğrenci, Rakip klan casusu
Zaman makinesi laboratuvarı: Mucit, Asistan, Gelecekten gelen, Geçmişten gelen, Güvenlik görevlisi, Yatırımcı, Gazeteci, Yanlış yüzyıla düşen turist
Uzaylı istilası (köy): Uzaylı, Çiftçi, Gizli ajan, Bilim insanı, İnek, Komplo teorisyeni, Muhabir, Köy muhtarı
`,
  },
  {
    id: 'film', name: 'Bilinen Film Evrenleri', emoji: '🎬', desc: 'Harry Potter, Star Wars, Marvel, Hababam Sınıfı…',
    text: `
Hogwarts (Harry Potter): Harry Potter, Hermione, Ron, Dumbledore, Snape, Hagrid, Voldemort, Ev cini Dobby
Yıldız Savaşları evreni: Luke Skywalker, Darth Vader, Prenses Leia, Han Solo, Yoda, Chewbacca, Stormtrooper, R2-D2
Yenilmezler karargâhı (Marvel): Iron Man, Kaptan Amerika, Thor, Hulk, Kara Dul, Örümcek Adam, Thanos, Nick Fury
Gotham (Batman): Batman, Joker, Robin, Uşak Alfred, Komiser Gordon, Kedi Kadın, Harley Quinn, Penguen
Orta Dünya (Yüzüklerin Efendisi): Frodo, Gandalf, Aragorn, Gollum, Legolas, Cüce Gimli, Sam, Ork askeri
Jurassic Park: Park sahibi, Paleontolog, T-Rex, Velociraptor, Turist çocuk, Bilgisayarcı, Bekçi, Matematikçi
Titanik: Kaptan, Jack, Rose, Zengin yolcu, Orkestra kemancısı, Gemi mühendisi, Gözcü, Üçüncü sınıf yolcu
Karayip Korsanları: Kaptan Jack Sparrow, Will Turner, Elizabeth, Barbossa, Davy Jones, Tayfa, Papağan, İngiliz subayı
Uzak Uzak Ülke (Shrek): Shrek, Eşek, Prenses Fiona, Çizmeli Kedi, Lord Farquaad, Zencefilli kurabiye adam, Ejderha, Pinokyo
Oyuncak Hikâyesi: Woody, Buzz Işıkyılı, Jessie, Bay Patates Kafa, Dinozor Rex, Andy, Kötü komşu Sid, Yeşil uzaylı
Aslan Kral: Simba, Mufasa, Scar, Timon, Pumbaa, Rafiki, Nala, Sırtlan
Karlar Ülkesi: Elsa, Anna, Kardan adam Olaf, Kristoff, Ren geyiği Sven, Prens Hans, Trol, Saray muhafızı
Kayıp Balık Nemo: Nemo, Marlin, Dory, Kaplumbağa Crush, Köpekbalığı Bruce, Diş hekimi, Akvaryum balığı, Martı
Matrix: Neo, Morpheus, Trinity, Ajan Smith, Kâhin, Kaşığı büken çocuk, Gemi pilotu, Hacker
Hızlı ve Öfkeli: Sokak yarışçısı, Tamirci, Polis ajanı, Kötü adam, Hacker, Aile reisi, Seyirci, Araba hırsızı
James Bond: Ajan 007, M, Q, Kötü dahi, Kumarbaz, Suikastçı, Barmen, Ajanın yardımcısı
Buz Devri: Mamut Manny, Tembel hayvan Sid, Kaplan Diego, Sincap Scrat, Bebek, Dinozor, Opossum, Mamut sürüsü
Çılgın Hırsız (Minyonlar): Gru, Minyon, Dr. Nefario, Agnes, Margo, Edith, Vector, Kötüler bankası müdürü
Geleceğe Dönüş: Marty, Doc Brown, Biff, Marty'nin annesi, Zaman makinesi, Okul müdürü, Gitar grubu, Kasaba saati
Pandora (Avatar): Na'vi savaşçı, Bilim insanı, Asker, Albay, Kabile şefi, Uçan ejder, Avatar pilotu, Şaman
Hababam Sınıfı: İnek Şaban, Damat Ferit, Güdük Necmi, Mahmut Hoca, Kel Mahmut, Hafize Ana, Paşa Nuri, Tulum Hayri
G.O.R.A.: Arif, Robot 216, Komutan Logar, Ceku, Kuna, Garavel, Uzaylı asker, Bob Marley Faruk
Kung Fu Panda: Po, Usta Şifu, Kaplan, Maymun, Turna, Engerek, Kaz Ping, Tai Lung
Madagaskar: Aslan Alex, Zebra Marty, Zürafa Melman, Su aygırı Gloria, Penguen, Kral Julien, Maymun, Hayvan bakıcısı
Arabalar: Şimşek McQueen, Mater, Doc Hudson, Sally, Yarış sunucusu, Rakip yarışçı, Lastikçi, Seyirci araba
Açlık Oyunları: Yarışmacı, Mentor, Sunucu, Başkan, Stilist, Barışgücü askeri, Kapitol vatandaşı, Bölge temsilcisi
Hayalet Avcıları: Hayalet avcısı, Sekreter, Bilim insanı, Hayalet, Belediye başkanı, Dev marshmallow adam, Kütüphaneci, Muhabir
Narnia: Aslan, Beyaz Cadı, Lucy, Edmund, Faun, Kunduz, Cüce, Kentaur
`,
  },
  {
    id: 'oyunlar', name: 'Dijital Oyun Dünyaları', emoji: '🎮', desc: 'Bilinen ve niş video oyunlarının dünyaları',
    text: `
Minecraft: Madenci, İnşaatçı, Creeper, Köylü, Zombi, Kızıltaş mühendisi, Enderman, Çiftçi
GTA şehri: Araba hırsızı, Polis, Taksici, Çete lideri, Turist, Banka soyguncusu, Kaskadör, Silahçı
Futbol oyunu (EA FC / FIFA): Forvet, Kaleci, Hakem, Teknik direktör, Taraftar, Kart koleksiyoncusu, Transfer menajeri, Spiker
Super Mario dünyası: Mario, Luigi, Prenses Peach, Bowser, Yoshi, Toad, Goomba, Koopa
Pac-Man labirenti: Pac-Man, Kırmızı hayalet, Pembe hayalet, Mavi hayalet, Turuncu hayalet, Kiraz, Güç hapı, Labirent duvarı
Among Us gemisi: Mürettebat, Sahtekâr, Hayalet, Acil toplantıyı çağıran, Görev yapan, Havalandırmadan çıkan, Kameraları izleyen, Oylamayla atılan
Fortnite adası: Paraşütle inen, Hızlı inşaatçı, Keskin nişancı, Dans eden, Takım arkadaşı, Fırtınadan kaçan, Sandık açan, Son kalan
League of Legends: Orta koridor, Ormancı, Destek, Nişancı, Üst koridor, Minyon, Kule, Ejderha
Counter-Strike haritası: Terörist, Anti-terörist, Bomba kuran, Bomba imha eden, Keskin nişancı, Rehine, Kamp yapan, Takım lideri
Pokémon dünyası: Antrenör, Pikachu, Profesör, Salon lideri, Pokémon merkezi hemşiresi, Rakip antrenör, Roket Takımı üyesi, Yabani Pokémon
The Sims evi: Sim, Komşu, Hizmetçi, Hırsız, Azrail, Pizza kuryesi, Bebek, Havuzda mahsur kalan
Angry Birds: Kırmızı kuş, Sarı kuş, Bomba kuş, Mavi kuşlar, Kral domuz, Kasklı domuz, Sapan, Tahta kule
Subway Surfers: Kaçan sörfçü, Güvenlik görevlisi, Köpek, Tren, Uçan kaykay, Mıknatıs, Jetpack, Duvar boyacısı
Clash of Clans köyü: Barbar, Okçu, Dev, Büyücü, Ejderha, Klan lideri, Köy binası, Hava savunması
Roblox: Avatar, Oyun yapımcısı, Robux harcayan, Engel parkuru oyuncusu, Moderatör, Acemi oyuncu, Rol yapan, Arkadaş arayan
Zelda (Hyrule): Link, Prenses Zelda, Ganon, Peri, Köylü, Demirci, Tapınak bulmacası, At
Call of Duty savaşı: Asker, Komutan, Keskin nişancı, Sıhhiyeci, Pilot, İstihbaratçı, Zombi, Silah ustası
Valorant maçı: Düellocu, Gözcü, Kontrol uzmanı, Öncü, Bombayı kuran, Bombayı çözen, Arkadan dolanan, Takım lideri
Skyrim: Ejderha doğumlu, Muhafız, Hancı, Demirci, Büyücü, Hırsız loncası üyesi, Dizine ok yemiş muhafız, Ejderha
The Witcher dünyası: Witcher, Büyücü kadın, Ozan, Canavar, Köy muhtarı, Hancı, Haydut, Kral
Red Dead Redemption: Kovboy, Şerif, Haydut çetesi, Tren soyguncusu, Saloon barmeni, At satıcısı, Ödül avcısı, Çiftçi
Elden Ring / Souls dünyası: Lekeli savaşçı, Boss, Ateş başında bekleyen, Gizemli tüccar, İstilacı oyuncu, Rehber, Dev, Ölüp duran oyuncu
Stardew Valley kasabası: Çiftçi, Balıkçı, Belediye başkanı, Bakkal, Madenci, Köylü kız, Yaşlı adam, Tavuk
Terraria: Kazmacı, Rehber NPC, Silah tüccarı, Hemşire, Boss, Zombi, Slime, İnşaatçı
Euro Truck Simulator yolu: Tır şoförü, Feribot görevlisi, Benzinci, Trafik polisi, Lojistik müdürü, Gece yolcusu, Kantar görevlisi, Mola veren şoför
Rocket League sahası: Hücumcu araba, Kaleci araba, Hava golcüsü, Spiker, Takım arkadaşı, Turbo toplayan, Topu kaçıran, Taraftar
Plants vs. Zombies bahçesi: Ayçiçeği, Bezelye atar, Ceviz duvar, Kiraz bombası, Zombi, Koni kafalı zombi, Çılgın Dave, Çim biçme makinesi
Hollow Knight (Hallownest): Şövalye, Böcek tüccarı, Harita satıcısı, Boss, Kayıp böcek, Gezgin, Kahin, Sinek
Portal test odası: Denek, Yapay zekâ, Taret, Ağırlıklı küp, Portal silahı, Test gözlemcisi, Kek, Kaçış planlayan
Resident Evil konağı: Ajan, Zombi, Bilim insanı, Kurtulan, Silah satıcısı, Canavar, Polis, Gizli laboratuvar çalışanı
Need for Speed yarışı: Yarışçı, Polis, Tamirci, Rakip, Spiker, Sokak yarışı organizatörü, Seyirci, Nitro kullanan
Mortal Kombat / Street Fighter turnuvası: Dövüşçü, Hakem, Sunucu, Seyirci, Antrenör, Final boss, Kombo yapan, Yenilen
Geometry Dash bölümü: Küp, Diken, Zıplama noktası, Gemi modu, Müzik, Son saniyede ölen, Bölüm yapımcısı, Pratik modu
Fall Guys parkuru: Sevimli fasulye, Düşen oyuncu, Yarışı kazanan, Engel, Takım oyuncusu, Son elenen, Kostümlü, Seyirci
Baldur's Gate 3: Büyücü, Savaşçı, Hırsız, Ozan, Ejderha, Zihin kurdu, Zar atan, Kamp ateşi
Undertale yeraltı dünyası: İnsan çocuk, İskelet, Keçi anne, Balık savaşçı, Çiçek, Robot sunucu, Hayalet, Köpek muhafız
Dead by Daylight: Katil, Kurtulan, Jeneratör tamircisi, Kancaya asılan, Kurtarıcı, Saklanan, Kaçış kapısı, Çalılıktaki
Phasmophobia evi: Hayalet avcısı, Hayalet, EMF ölçen, Kamerada bekleyen, Saklanan, Ses kaydeden, Kaçan, Kamyondaki
Lethal Company ayı: Hurda toplayan, Kamyondaki, Canavar, Kaybolan, Şirket, Takım lideri, Fener tutan, Gemide kalan
`,
  },
  {
    id: 'doga', name: 'Doğa & Açık Hava', emoji: '🌲', desc: 'Orman, yayla, çöl, kutup, hayvanat bahçesi…',
    text: `
Orman: Ormancı, Doğa yürüyüşçüsü, Ayı, Mantar toplayan, Kaybolan, Oduncu, Kuş gözlemcisi, Kampçı
Yayla şenliği: Çoban, Yayla evi sahibi, Horon oynayan, Kemençeci, Turist, Bal satıcısı, Fotoğrafçı, Muhtar
Çöl: Kervan lideri, Deve, Gezgin, Vaha bekçisi, Arkeolog, Serap gören, Kum fırtınasından kaçan, Rehber
Kuzey Kutbu: Kâşif, Bilim insanı, Kutup ayısı, Fotoğrafçı, Kızak köpekleri sürücüsü, Meteorolog, Buz balıkçısı, Kaybolan kâşif
Şelale: Rehber, Fotoğrafçı, Rafting yapan, Yüzen, Piknikçi, Dilek tutan, Kaygan taşta düşen, Seyyar satıcı
Göl kenarında balık tutma: Balıkçı, Yem satıcısı, Acemi balıkçı, Kedi, Kayıkçı, Hikâye anlatan amca, Orman muhafızı, Fotoğrafçı
Bağ bozumu: Bağ sahibi, İşçi, Üzüm ezen, Pekmez kaynatan, Turist, Çocuk, Arıcı, Traktör şoförü
Dağ zirvesi: Dağcı, Dağ rehberi, Fotoğrafçı, Doktor, Kamp sorumlusu, İrtifa hastası, Telsizci, Bayrak diken
Mağara keşfi: Mağara bilimci, Rehber, Turist, Yarasa, Fotoğrafçı, Klostrofobik, Jeolog, Kaybolan
Hayvanat bahçesi: Bakıcı, Veteriner, Ziyaretçi çocuk, Rehber, Aslan, Maymun, Fotoğrafçı, Bilet görevlisi
Botanik bahçesi: Bahçıvan, Botanikçi, Ziyaretçi, Arı, Fotoğrafçı, Kaktüs koleksiyoncusu, Sulama görevlisi, Öğrenci
`,
  },
  {
    id: 'dukkan', name: 'Dükkânlar & Hizmetler', emoji: '🛍️', desc: 'Kuyumcu, terzi, dövmeci, oto galeri, hamam…',
    text: `
Mobilya mağazası: Satış danışmanı, Kurulum ekibi, Ev döşeyen çift, Depo görevlisi, Müşteri, Kasiyer, Sadece yemeğe gelen, Kaybolan çocuk
Elektronik mağazası: Satış danışmanı, Teknik servisçi, Müşteri, Kasiyer, Garanti soran, Oyun konsolu deneyen, Güvenlik görevlisi, Kampanya avcısı
Kuyumcu: Kuyumcu, Gelin adayı, Damat adayı, Altın bozduran, Güvenlik görevlisi, Çırak, Pazarlık yapan teyze, Hırsız
Çiçekçi: Çiçekçi, Sevgililer Günü müşterisi, Kurye, Düğün organizatörü, Çırak, Özür dilemeye gelen, Saksı alan, Tedarikçi
Terzi: Terzi, Çırak, Paça kısalttıran, Damatlık provası yapan, Gelinlik provası yapan, Fermuar değiştiren, Kumaşçı, Müşteri
Oyuncakçı: Satıcı, Çocuk, Ebeveyn, Koleksiyoncu, Kasiyer, Oyuncak deneyen, Hediye paketçisi, Ağlayan çocuk
Kitapçı: Kitapçı, İmza günündeki yazar, Okur, Öğrenci, Kafe çalışanı, Kitap kurdu, Kasiyer, Rafları düzenleyen
Hamam: Tellak, Natır, Masör, Müşteri, Turist, Resepsiyonist, Kese yaptıran, Göbek taşında uyuyan
Dövmeci: Dövme sanatçısı, İlk dövmesini yaptıran, Piercing ustası, Asistan, Son anda vazgeçen, Arkadaşına eşlik eden, Tasarımcı, Bayılan müşteri
Fotoğraf stüdyosu: Fotoğrafçı, Vesikalık çektiren, Aile, Bebek, Asistan, Işıkçı, Düğün çifti, Rötuşçu
Oto galeri: Galerici, Müşteri, Ekspertizci, Test sürüşü yapan, Kredi danışmanı, Pazarlıkçı, Çaycı, Araba yıkayıcı
Evcil hayvan dükkânı: Satıcı, Akvaryumcu, Çocuk, Kuş sahibi, Kedi maması alan, Hamster, Papağan, Veteriner
`,
  },
];

export function parseSpyText(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf(':');
    const name = (i >= 0 ? line.slice(0, i) : line).trim();
    const roles = i >= 0 ? line.slice(i + 1).split(',').map((r) => r.trim()).filter(Boolean) : [];
    if (name) out.push({ name, roles: roles.length ? roles : ['Ziyaretçi'] });
  }
  return out;
}
export function spyToText(items) {
  return items.map((l) => `${l.name}: ${l.roles.join(', ')}`).join('\n');
}

export const SPY_PACKS = RAW.map((c) => ({
  id: c.id, name: c.name, emoji: c.emoji, desc: c.desc, builtin: true, type: 'spy',
  items: parseSpyText(c.text),
}));

// KLASİK MOD — sadece gerçek hayattan, herkesin bildiği mekânlar (oyun, film, fantastik yok)
const KLASIK_NAMES = [
  'Hastane', 'Hapishane', 'Karakol', 'Banka', 'Kargo şubesi', 'Eczane', 'Belediye otobüsü', 'Metro', 'Kütüphane', 'Sinema',
  'Alışveriş merkezi', 'Süpermarket', 'Berber', 'Kuaför', 'Kapalı otopark', 'Kebapçı', 'Kafe', 'Pastane', 'Balık restoranı', 'Fırın',
  'Fast food restoranı', 'Semt pazarı', 'Çay bahçesi', 'Dondurmacı', 'Esnaf lokantası', 'Restoran mutfağı', 'Otel', 'Plaj', 'Kamp alanı',
  'Kayak merkezi', 'Havalimanı', 'Uçak', 'Yolcu gemisi', 'Otogar', 'Müze', 'Lunapark', 'Aquapark', 'Her şey dahil tatil köyü', 'Ofis',
  'Fabrika', 'Şantiye', 'Çağrı merkezi', 'TV stüdyosu', 'Radyo', 'Laboratuvar', 'Çiftlik', 'Sanayi sitesi', 'Veteriner kliniği',
  'Diş hekimi', 'Futbol stadyumu', 'Spor salonu', 'Yüzme havuzu', 'Bowling salonu', 'Gece kulübü', 'Sirk', 'Atari salonu',
  'Bilardo salonu', 'Kaçış odası', 'Karaoke bar', 'Halı saha', 'Mahalle bakkalı', 'Mahalle kahvesi', 'Çamaşırhane', 'Muhtarlık',
  'Sınıf', 'Öğretmenler odası', 'Okul kantini', 'Üniversite yurdu', 'Sınav salonu', 'Dershane', 'Adliye', 'Nüfus müdürlüğü',
  'Belediye', 'Askeri kışla', 'Vergi dairesi', 'Noter', 'Vize başvuru merkezi', 'Gümrük kapısı', 'İtfaiye', 'Taksi', 'Dolmuş',
  'Vapur', 'Benzinlik', 'Otoyol mola yeri', 'Feribot', 'Teleferik', 'Hayvanat bahçesi', 'Botanik bahçesi', 'Mobilya mağazası',
  'Elektronik mağazası', 'Kuyumcu', 'Çiçekçi', 'Terzi', 'Oyuncakçı', 'Kitapçı', 'Hamam', 'Dövmeci', 'Fotoğraf stüdyosu', 'Oto galeri',
  'Evcil hayvan dükkânı',
];
const KLASIK_EXTRA = `
Acil servis: Acil doktoru, Hemşire, Yaralı hasta, Ambulans şoförü, Endişeli yakın, Güvenlik görevlisi, Sedye taşıyan, Röntgen teknisyeni
Kreş: Öğretmen, Ağlayan çocuk, Veli, Aşçı, Müdür, Uyuyan bebek, Oyun ablası, Servis şoförü
Huzurevi: Hemşire, Emekli öğretmen, Ziyarete gelen torun, Tavla oynayan dede, Aşçı, Müdür, Fizyoterapist, Gönüllü
Düğün salonu: Gelin, Damat, Organizatör, Garson, DJ, Davetli, Fotoğrafçı, Salon sahibi
Tiyatro: Oyuncu, Yönetmen, Suflör, Seyirci, Işıkçı, Bilet görevlisi, Kostümcü, Eleştirmen
Asansör: Asansör teknisyeni, Kapıcı, Sıkışan yolcu, Kurye, Komşu, Klostrofobik, Telefonla konuşan, Çocuk
Otel resepsiyonu: Resepsiyonist, Bellboy, Turist, Şikâyetçi müşteri, Otel müdürü, Kat görevlisi, Taksi şoförü, Geç kalan konuk
`;
export const KLASIK_SPY = (() => {
  const all = [];
  for (const c of RAW) for (const it of parseSpyText(c.text)) all.push({ ...it, cat: c.id, catName: c.name });
  const pick = KLASIK_NAMES.map((n) => all.find((x) => x.name === n)).filter(Boolean);
  const extra = parseSpyText(KLASIK_EXTRA).map((it) => ({ ...it, cat: 'klasik', catName: 'Gündelik mekân' }));
  return [...pick, ...extra];
})();
