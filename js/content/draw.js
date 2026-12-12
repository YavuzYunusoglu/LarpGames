// Çizgi Zinciri — "Rastgele başlangıç" modunda kullanılan cümleler
import { parseLines } from './who.js';

const RAW = [
  {
    id: 'komik', name: 'Komik Sahneler', emoji: '😂',
    text: `
Pizza yiyen astronot
Bisiklet süren köpek
Yağmurda dans eden kardan adam
Ağaca sıkışmış itfaiyeci
Dişçiden korkan timsah
Tatile çıkan bir buzdolabı
Uçmayı öğrenmeye çalışan penguen
Kaykay yapan dede
Kendi gölgesinden korkan kedi
Telefonuyla selfie çeken dinozor
Spor salonunda ağırlık kaldıran hamster
Çay demleyen robot
Kahvaltı hazırlayan ahtapot
Trafikte sıkışmış at arabası
Plajda güneşlenen kutup ayısı
Sahnede şarkı söyleyen inek
Ders anlatan baykuş
Balonla uçan ev
Karpuz taşıyan karınca
Kaçan bir simit
Uyuyan güneş
Kravat takmış balık
Market arabasıyla yarışan nine
Gözlük takan kaplumbağa
Ayakkabı satan yılan
Halı saha maçında kaleci olan fil
Pasta yerken yakalanan hırsız
Bulutların üstünde piknik
Dev bir hamburgerden kaçan adam
Banyo yapan zürafa
Şemsiyeyle paraşütten atlayan kedi
Mikrofona hapşıran şarkıcı
Uzaylıya yol tarif eden polis
Yanlış otobüse binen kardan adam
Pijamayla ofise giden patron
Kendi kuyruğunu kovalayan köpek
Sakız balonu patlayan çocuk
Dondurması eriyen kutup ayısı
Ejderhayla çay içen prenses
Evcil hayvanı bir taş olan çocuk
`,
  },
  {
    id: 'kelime', name: 'Tek Kelime', emoji: '✏️',
    text: `
deniz feneri
volkan
merdiven
gökkuşağı
deniz kızı
korsan
şato
kum saati
yel değirmeni
uzay gemisi
ahtapot
lunapark
sirk
yılan
hamak
kaktüs
balon
kaplan
robot
şemsiye
dalgıç
tren
kale
sörf
ninja
vampir
mumya
çadır
kamp ateşi
kuyruklu yıldız
`,
  },
  {
    id: 'deyim', name: 'Deyim & Atasözü', emoji: '📜',
    text: `
Etekleri zil çalmak
Kulağına kar suyu kaçmak
Ağzı kulaklarına varmak
Pireyi deve yapmak
Ateş pahası
Dut yemiş bülbül
Burnundan kıl aldırmamak
Gözden düşmek
Eli ayağı buz kesmek
Damdan düşer gibi
İki ayağını bir pabuca sokmak
Kaş yapayım derken göz çıkarmak
Sütten ağzı yanan yoğurdu üfleyerek yer
Ayağını yorganına göre uzat
Bir taşla iki kuş vurmak
Kırk yılda bir
Atı alan Üsküdar'ı geçti
Tavşan dağa küsmüş dağın haberi olmamış
Balık baştan kokar
Dereyi görmeden paçaları sıvamak
Armut piş ağzıma düş
Kediye ciğer emanet etmek
Kaz gelecek yerden tavuk esirgenmez
Kurt kocayınca köpeklerin maskarası olur
Yalancının mumu yatsıya kadar yanar
`,
  },
  {
    id: 'oyun', name: 'Oyun Sahneleri', emoji: '🎮',
    text: `
Creeper'dan kaçan şövalye
Uzay gemisinde sahtekâr arayan astronotlar
Tetris bloğu taşıyan karınca
Pac-Man'i kovalayan hayalet polis
Kumandayı ekrana fırlatan oyuncu
Kılıcı taştan çeken kahraman
Ejderhaya ok atan elf
Paraşütle adaya inen tavuk
Şeker patlatan büyükanne
Sanal gerçeklik gözlüğüyle duvara çarpan adam
Boss savaşından kaçan şövalye
Zombiden dolaba saklanan köylü
Muz kabuğuna basan yarış arabası
Ping yüzünden donup kalan savaşçı
Seviye atlayınca dans eden ork
Hazine sandığı açan korsan
Gece yarısı oyun oynayan baykuş
Piksel piksel dağılan kahraman
Online maçı kaybedip ağlayan dev
Kaleyi savunan kedi ordusu
Yükleme ekranında uyuyakalan oyuncu
Ejderha yumurtasından çıkan ördek
Kart destesiyle büyü yapan kurbağa
Tır sürerken kahve döken şoför
Bir yüzük için kavga eden iki goblin
`,
  },
];

export const DRAW_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'draw', items: parseLines(p.text) }));
