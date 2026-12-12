// Yalancı Ansiklopedi — gerçek ama tuhaf bilgiler.
// Satır: "Soru (boşluk ___ ile) | doğru cevap (alternatifler / ile) | ev yalanları (virgülle)"
const RAW = [
  {
    id: 'doga', name: 'Tuhaf Doğa', emoji: '🦑',
    text: `
Ahtapotların tam ___ kalbi vardır. | üç/3 | iki, beş, sekiz
Köpeklerin ___ izi, insan parmak izi gibi her köpekte farklıdır. | burun | pati, dil, kuyruk
Flamingolar pembe rengini yedikleri ___ ve alglerden alır. | karides | çilek, pancar, mercan
Kutup ayılarının kürkünün altındaki derisi ___ renktedir. | siyah/kara | pembe, mavi, sarı
Wombatların dışkısı ___ şeklindedir. | küp | yıldız, kalp, üçgen
Kelebekler tadı ___ ile alır. | ayakları/ayak | kanatları, antenleri, gözleri
Deniz samurları uyurken sürüklenmemek için birbirlerinin ___ tutar. | elini/ellerini/patisini | kuyruğunu, kulağını, bıyığını
Zürafaların dili ___ renklidir. | mor/lacivert | yeşil, turuncu, pembe
Deniz atlarında yavruları ___ doğurur. | erkekler/erkek | dişiler, büyükanneler, sürü lideri
Penguenler eşlerine kur yaparken hediye olarak ___ verir. | çakıl taşı/taş | balık, tüy, deniz kabuğu
Yunuslar uyurken beyinlerinin sadece ___ dinlendirir. | yarısını | dörtte birini, sol gözünü, kuyruğunu
Kangurular ___ yürüyemez. | geri geri/geriye | yan yan, yokuş aşağı, tek ayakla
Atlar fizyolojik olarak ___ yapamaz. | kusmak/kusamaz | hapşırmak, esnemek, ıslık
Kediler ___ tadını alamaz. | tatlı/şeker | ekşi, tuzlu, acı
Deniz yıldızlarının ___ yoktur. | beyni/beyin | iskeleti, kalbi, gözü
Baykuşlar başlarını ___ dereceye kadar çevirebilir. | 270 | 180, 360, 90
Hamamböcekleri başları kesildikten sonra bile ___ yaşayabilir. | haftalarca/birkaç hafta | saatlerce, yıllarca, aylarca
Kurbağalar yemeklerini yutarken ___ yardımıyla iterler. | gözleri/göz | kulakları, burnu, dilinin ucu
Bazı boynuzlu kertenkeleler tehlikede ___ kan fışkırtır. | gözlerinden/göz | burnundan, kuyruğundan, kulaklarından
Pandalar günlerinin yaklaşık yarısını ___ geçirir. | yemek yiyerek/yemek | uyuyarak, ağaçta, yıkanarak
Kaktüslerin dikenleri aslında başkalaşmış ___. | yaprak/yapraklar | kök, tohum, çiçek
Koalalar günde ___ saate kadar uyuyabilir. | 22 | 10, 14, 18
Arıların bazı türleri insan ___ tanıyabilir. | yüzlerini/yüz | seslerini, kokularını, isimlerini
Bir bal arısı ömrü boyunca bir çay kaşığının yaklaşık ___ kadar bal üretir. | on ikide biri/12'de biri | yarısı, iki katı, tamamı
Fillerin büyük çoğunluğu ___ yapamaz. | zıplamak/zıplayamaz | yüzmek, uzanmak, geri yürümek
Sümüklü böceklerin ___ tane burnu vardır. | dört/4 | iki, altı, sıfır
Bir çita, saatte 0'dan 100 km hıza yaklaşık ___ saniyede çıkabilir. | üç/3 | yedi, on, bir
Çikolata, içindeki teobromin yüzünden ___ için zehirlidir. | köpekler/köpek | kuşlar, atlar, balıklar
`,
  },
  {
    id: 'bilim', name: 'Bilim & Dünya', emoji: '🔭',
    text: `
Arkeologlar Mısır mezarlarında binlerce yıllık ama hâlâ yenebilir ___ buldu. | bal | zeytin, peynir, hurma
Eiffel Kulesi yaz sıcağında yaklaşık ___ santim uzar. | 15/on beş | 2, 50, 100
Venüs'te bir gün, bir ___ daha uzundur. | yıldan/yıl | aydan, haftadan, asırdan
İnsan vücudundaki en küçük kemik ___ bulunur. | kulakta/kulak | burunda, ayak parmağında, dişte
Bir yetişkin insanın vücudunda ___ kemik bulunur. | 206 | 180, 250, 312
Bebekler ___ olmadan doğar; bunlar sonradan kemikleşir. | diz kapağı/diz kapakları | dişler, kaş, köprücük kemiği
Mars'ta gün batımı ___ renkte görünür. | mavi | yeşil, mor, kırmızı
Dünyanın en büyük çölü ___. | Antarktika | Sahra, Gobi, Arabistan
Ay her yıl Dünya'dan yaklaşık ___ santim uzaklaşır. | 3,8/4/dört | 1, 12, 40
Gökkuşağı aslında tam bir ___ şeklindedir; yerden yarısını görürüz. | daire/çember | elips, spiral, kare
Muzlar içerdikleri potasyum yüzünden çok hafif ___. | radyoaktiftir/radyoaktif | manyetiktir, elektriklidir, zehirlidir
Elmas ve kurşun kalem ucundaki ___ aynı elementten oluşur. | grafit | kömür tozu, kil, silikon
Uzayda ses yayılmaz çünkü ortamda ___ yoktur. | hava | ışık, yerçekimi, nem
Ilık su bazen soğuk sudan daha hızlı donabilir; buna ___ etkisi denir. | Mpemba | Newton, Kelvin, Doppler
Uzayda yetiştirilen ilk sebze ___. | patates | marul, havuç, domates
Domates botanik olarak bir ___ sayılır. | meyve | kök, yaprak, tohum
Yer fıstığı aslında bir ___ türüdür. | baklagil | ceviz, tahıl, mantar
Bir insan hayatının yaklaşık ___ uyuyarak geçirir. | üçte birini/üçte bir | yarısını, onda birini, dörtte üçünü
Bir köpeğin koku alma duyusu insanınkinden en az ___ kat güçlüdür. | on bin/10.000/10000 | iki, yüz, bir milyon
Dünyada ana dil olarak en çok konuşulan dil ___. | Çince/Mandarin | İngilizce, İspanyolca, Hintçe
Tarihte bilinen en uzun hıçkırık nöbeti ___ yıl sürdü. | 68 | 3, 12, 40
Kâğıdı elle ___ kereden fazla ikiye katlamak neredeyse imkânsızdır. | yedi/7 | üç, on, yirmi
T-Rex'in bugün yaşayan en yakın akrabalarından biri ___. | tavuk/kuşlar | kertenkele, köpekbalığı, kaplumbağa
`,
  },
  {
    id: 'tarih', name: 'Tarih & Markalar', emoji: '🏛️',
    text: `
Tarihteki en kısa savaş yaklaşık ___ dakika sürdü. | 38 | 5, 90, 120
Kleopatra, Giza piramitlerinin yapımından çok ___ zamanına daha yakın yaşadı. | Ay'a iniş/aya iniş | Kolomb, Osmanlı'nın kuruluşu, Rönesans
Nintendo kurulduğunda ___ üretiyordu. | oyun kartı/kart | oyuncak araba, şemsiye, pirinç keki
Nokia kurulduğunda ___ üretiyordu. | kâğıt/kağıt | telefon kablosu, ayakkabı, sabun
Samsung işe ilk olarak ___ satarak başladı. | kuru balık/balık | pirinç, radyo, ipek
Amazon'un sattığı ilk ürün ___. | kitap | ayakkabı, CD, kahve makinesi
Google'ın ilk adı ___. | BackRub | SearchBox, Googol, PageRank
YouTube'a yüklenen ilk video ___ çekildi. | hayvanat bahçesinde/hayvanat bahçesi | mutfakta, bir düğünde, sahilde
Twitter'ın mavi kuşunun adı ___. | Larry | Tweety, Bob, Blue
Mario oyunlarda ilk göründüğünde adı ___ idi. | Jumpman | Pipeman, Mr. Video, Luigi
Tetris ilk olarak ___ geliştirildi. | Sovyetler Birliği/SSCB/Rusya | Japonya, ABD, Finlandiya
Pac-Man'in tasarımı, bir dilimi eksik ___ esinlendi. | pizza | pasta, portakal, peynir
Ketçap 1830'larda ___ olarak satılıyordu. | ilaç | parfüm, boya, tutkal
Snickers çikolatası adını kurucu ailenin sevdiği bir ___ alır. | at/attan | köpek, kedi, papağan
Pizza Margherita adını bir ___ alır. | kraliçeden/kraliçe | aşçıdan, çiçekten, kasabadan
LEGO, dünyanın en büyük ___ üreticilerinden biridir. | lastik/tekerlek | plastik kova, kalem, düğme
İlk bilgisayar "bug"ı gerçekten bir ___ idi. | güve | sinek, karınca, örümcek
Antik Roma'da tuvalet kâğıdı yerine çubuğa takılı ___ kullanılırdı. | sünger | yaprak, kumaş, saman
Antik Roma'da bazı insanlar dişlerini ___ ile beyazlatırdı. | idrar/çiş | süt, kül, tuz
Vikinglerin ___ miğfer taktığı aslında bir efsanedir. | boynuzlu | tüylü, altın, kafatası
Mona Lisa tablosundaki kadının ___ yoktur. | kaşları/kaş | kirpikleri, küpesi, gülümsemesi
Ay'a çıkan bir astronot orada ___ oynadı. | golf | tenis, futbol, frizbi
İskoçya'nın ulusal hayvanı ___. | tek boynuzlu at | ejderha, geyik, kartal
İsveç'in Gävle kentinde her yıl dikilen dev saman ___ sık sık yakılmaya çalışılır. | keçi | geyik, domuz, horoz
Dünyanın en eski üniversitelerinden biri ___ şehrindeki Karaviyyin'dir. | Fes | Kahire, Bağdat, Şam
Rivayete göre kahveyi ilk fark eden kişi bir ___ idi. | keçi çobanı/çoban | aşçı, derviş, tüccar
`,
  },
  {
    id: 'bizden', name: 'Bizden', emoji: '🧿',
    text: `
Türkiye'deki ilk demiryolu hattı İzmir ile ___ arasında kuruldu. | Aydın | Manisa, Bursa, İstanbul
Türkiye'nin en yüksek dağı ___. | Ağrı | Erciyes, Uludağ, Kaçkar
Isparta'nın simgesi olan çiçek ___. | gül | lale, lavanta, papatya
Lale aslen ___ kökenli bir çiçektir. | Orta Asya | Hollanda, Japonya, Mısır
Maraş dondurmasına esnekliğini veren madde ___. | salep | sakız, nişasta, jelatin
İzmir'de simide ___ denir. | gevrek | halka, kumru, çörek
Van kedilerinin en bilinen tuhaf özelliği ___. | suyu sevmesi/yüzmeyi sevmesi | havlaması, kuyruksuz olması, ıslık çalması
Türkiye'nin ilk kadın savaş pilotu ___. | Sabiha Gökçen | Halide Edip, Bedia Muvahhit, Afet İnan
Türk kahvesi UNESCO'nun Somut Olmayan ___ listesindedir. | Kültürel Miras | Dünya Harikaları, Lezzet Atlası, Gastronomi Mirası
İstanbul'daki Kız Kulesi'nin yabancılar arasındaki bir diğer adı ___. | Leander | Galata, Bosphorus, Byzantion
`,
  },
  {
    id: 'oyun', name: 'Oyun Dünyası', emoji: '🎮',
    text: `
Mario ilk çıktığı oyunda (Donkey Kong, 1981) ___ adıyla anılıyordu. | Jumpman | Bıyıklı Adam, Tamirci Tom, Kırmızı Şapka
Mario'nun ilk mesleği tesisatçı değil, ___ idi. | marangoz | itfaiyeci, aşçı, boyacı
Mario'ya bıyık, pikselle ___ çizmek zor olduğu için eklendi. | ağız/ağzını | burun, kulak, kaş
Pac-Man'in Japonya'daki ilk adı ___ idi. | Puck-Man/Puckman | Pakkun, Munch-Man, Yellow-Man
Pac-Man'in şekli, dilimi alınmış bir ___ görüntüsünden ilham aldı. | pizza | pasta, peynir tekerleği, karpuz
Tetris'i 1984'te ___ bir bilgisayar mühendisi yarattı. | Sovyet/Rus | Japon, Amerikalı, Macar
Minecraft'taki Creeper, ___ modeli yapılırken yanlışlıkla ortaya çıktı. | domuz | inek, ağaç, zombi
Nintendo 1889'da ___ üreten bir şirket olarak kuruldu. | oyun kartı/kart/hanafuda | oyuncak tren, duvar saati, şemsiye
PlayStation aslında Nintendo için bir ___ eklentisi olarak tasarlanmıştı. | CD/CD-ROM/CD sürücüsü | kamera, internet modemi, direksiyon
Counter-Strike, ___ oyununun bir modu olarak başladı. | Half-Life | Quake, Doom, Unreal
Dota ilk olarak ___ III için yapılmış bir harita (mod) olarak doğdu. | Warcraft | StarCraft, Age of Empires, Diablo
Fortnite'ın ilk modu battle royale değil, zombilere karşı ___ adlı kooperatif moddu. | Save the World/Dünyayı Kurtar | Zombie Siege, Horde Rush, Last Stand
Among Us 2018'de çıktı ama ___ yılında yayıncılar sayesinde patladı. | 2020 | 2019, 2021, 2022
GTA V satışa çıktıktan sonraki ilk ___ günde 1 milyar dolar hasılata ulaştı. | 3/üç | 7, 10, 30
Portal'da sürekli vaat edilen ama "yalan" olan ödül bir ___. | kek/pasta | dondurma, madalya, kurabiye
The Sims karakterlerinin konuştuğu uydurma dilin adı ___. | Simlish | Simglish, Plumbo, Simça
Sims karakterlerinin başının üstündeki yeşil elmasın adı ___. | Plumbob | Simgem, Mood Kristali, Yeşil Taş
Half-Life'ın kahramanı Gordon Freeman'ın mesleği ___. | fizikçi/teorik fizikçi | kimyager, mühendis, doktor
Lara Croft'un ilk tasarımında adı ___ idi. | Laura Cruz | Linda Croft, Lara Cruise, Laura Crawford
Angry Birds'ü yapan Rovio ___ şirketidir. | Fin/Finlandiya/Finlandiyalı | İsveç, Norveç, Danimarka
League of Legends'ı yapan Riot Games'in sahibi ___ şirketidir. | Tencent | Sony, Microsoft, Valve
Euro Truck Simulator 2'yi geliştiren SCS Software ___ merkezlidir. | Çek/Çekya/Prag | Polonya, Almanya, Hollanda
The Witcher oyunları ___ yazar Andrzej Sapkowski'nin kitaplarına dayanır. | Polonyalı/Polonya | Rus, Çek, Ukraynalı
Pokémon'un yaratıcısı Satoshi Tajiri çocukken ___ toplamaya meraklıydı. | böcek | pul, taş, kart
Sonic'in mavi rengi, ___ firmasının logosundan alındı. | Sega | Pepsi, Nintendo, Intel
Kirby'nin ABD'deki ilk kutu kapağında rengi ___ basılmıştı. | beyaz | sarı, mavi, yeşil
`,
  },
];

export function parseFib(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l && l.includes('|')).map((l) => {
    const [q, a, d] = l.split('|').map((x) => (x || '').trim());
    const answers = a.split('/').map((x) => x.trim()).filter(Boolean);
    return { q, a: answers[0], alt: answers.slice(1), decoys: (d || '').split(',').map((x) => x.trim()).filter(Boolean) };
  }).filter((x) => x.q && x.a);
}
export const fibToText = (items) => items.map((x) => `${x.q} | ${[x.a, ...(x.alt || [])].join('/')} | ${(x.decoys || []).join(', ')}`).join('\n');

export const FIB_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'fib', items: parseFib(p.text) }));
