// Kim Yazdı? — her satır bir soru. "{isim}" yazarsan oyunda rastgele bir oyuncunun adı gelir.
const RAW = [
  {
    id: 'grup', name: 'Bu Gruptan Kim?', emoji: '👥',
    text: `
Bu gruptan kim zombi kıyametinde ilk ölür? Neden?
Bu gruptan kim gizlice bir YouTube kanalı açmıştır? Kanalın adı ne?
Bu gruptan kim bir realite şovunda en çok olay çıkarır?
Bu gruptan kim bir gün kazara ünlü olur? Ne yaparak?
Bu gruptan kim ıssız adada en uzun hayatta kalır?
Bu gruptan kim en saçma sebeple karakola düşer?
Bu gruptan kim 80 yaşında hâlâ oyun oynuyor olur?
Bu gruptan kim bir sırrı en hızlı ağzından kaçırır?
Bu gruptan kim bir korku filminde "Ben bir bakayım" deyip ölen kişidir?
Bu gruptan kim piyango çıksa 1 haftada parayı bitirir? Neye harcar?
Bu gruptan kim bir tarikat kurabilecek kadar ikna edicidir?
Bu gruptan kimin telefonunun arama geçmişi en utanç verici olur?
Bu gruptan kim bir uzaylıyla karşılaşsa ilk ne söyler?
Bu gruptan kim en kötü düğün konuşmasını yapar? İlk cümlesi ne olur?
Bu gruptan kim GPS'e rağmen kaybolur?
Bu gruptan kim gizli ajan olsa ilk gün yakalanır? Nasıl?
Bu gruptan kim bir yemek yarışmasında mutfağı yakar?
Bu gruptan kim hayvanlarla konuşabilseydi ilk kime dert yanardı?
Bu gruptan kimin ev bitkileri en kısa sürede ölür?
Bu gruptan kim kendi biyografi filmini çekse adı ne olurdu?
Bu gruptan kim bir kaçış odasından en son çıkar?
Bu gruptan kim emekli olunca köye yerleşip keçi besler?
Bu gruptan kim bir tartışmayı en saçma noktaya taşır?
Bu gruptan kim bir gün siyasete girer? Sloganı ne olur?
Bu gruptan kim bir kahin olsaydı en yanlış kehaneti yapardı?
Bu gruptan kimin otobiyografisinin adı ne olurdu?
Bu gruptan kim bir korsan gemisinde hangi görevi alırdı?
Bu gruptan kim 3 gün internetsiz kalsa ilk deliren olur?
Bu gruptan kim ilk buluşmada en tuhaf şeyi yapar? Ne?
Bu gruptan kim bir gün kendi markasını çıkarır? Ne satar?
Bu gruptan kim bir süper kahraman olsa en işe yaramaz gücü olurdu?
Bu gruptan kim bir film setinde figüranken sahneyi çalar?
{isim} bir hayvan olsaydı ne olurdu? Neden?
Sence {isim} telefonunda en çok hangi uygulamayı kullanıyor?
{isim} bir restoran açsa adı ve menüsündeki imza yemek ne olurdu?
{isim} için en uygun meslek hangisi olurdu (şu anki hariç)?
{isim} bir süper kötü olsaydı planı ne olurdu?
Sence {isim} gizlice hangi konuda yeteneklidir?
`,
  },
  {
    id: 'itiraf', name: 'İtiraflar & Fikirler', emoji: '🤫',
    text: `
Hiç kimseye söylemediğin tuhaf bir alışkanlığın ne?
Çocukken inandığın en saçma şey neydi?
Bir gün boyunca görünmez olsan ilk ne yapardın?
Hayatının filminin müziği hangi şarkı olurdu?
En son ne zaman ve neden utançtan yerin dibine girdin?
Asla tekrar yemeyeceğin yemek hangisi ve neden?
Zaman makinen olsa hangi yıla gidip ne yapardın?
Seni en çok sinir eden küçük şey ne?
Bir gün ünlü biriyle yer değiştirsen kim olurdu?
Bir ıssız adaya sadece 3 şey götürebilsen ne götürürdün?
Kendi cenazende çalmasını istediğin şarkı ne?
Hayatında yaptığın en gereksiz satın alma neydi?
En sevdiğin ama itiraf etmekten utandığın dizi/film?
Bir gün kral/kraliçe olsan çıkaracağın ilk saçma kanun ne?
Hayatındaki en büyük "keşke" anın ne?
Evini yangından kurtarabileceğin tek eşyan ne olurdu?
Yapay zekâ dünyayı ele geçirse ona ne rüşvet verirdin?
En kötü randevu/buluşma hikâyenin özeti?
Kendini 3 kelimeyle anlat.
En son ağladığın film ya da dizi hangisiydi?
Bir gün hayvan olarak uyansan hangisi olmak isterdin?
Çocukken büyüyünce ne olmak istiyordun?
Seni anlatan bir emoji seç ve nedenini yaz.
En tuhaf korkun ne?
Yalnız kaldığında yaptığın en garip şey ne?
Hiç izlemediğin ama izlemiş gibi davrandığın film?
En sevdiğin kelime hangisi?
Dünyadaki herkesin bilmesi gereken bir "hayat taktiği" yaz.
Bir zombi kıyametinde silahın ne olurdu?
Yarın piyango çıksa ilk alacağın şey ne?
`,
  },
  {
    id: 'yaratici', name: 'Yaratıcı Saçmalık', emoji: '🎨',
    text: `
Yeni bir bayram icat et. Adı ne ve nasıl kutlanır?
Bir kedinin günlüğünden bir cümle yaz.
Uzaylılara Dünya'yı tek cümleyle tanıt.
Kötü bir tatil yeri reklam sloganı yaz.
Mahalle bakkalının yeni yapay zekâ asistanının adı ne?
Dünyanın en kötü süper kahramanının adı ve gücü?
Yeni bir dondurma aroması uydur.
Bir ilaç kutusunun prospektüsündeki en saçma yan etki ne olurdu?
Bir korku filmi adı uydur.
Annelerin her zaman söylediği bir sözü yeniden yaz.
Bir dizinin final bölümünde olabilecek en saçma olay?
Gelecekte insanların takacağı yeni bir aksesuar?
Bir aşk şarkısının en kötü olabilecek ilk cümlesi?
Yeni bir olimpiyat sporu uydur.
Bir robotun ilk sözü ne olurdu?
Uzayda açılan ilk kebapçının adı?
En kötü kahve dükkânı adı?
Bir hamsiye motivasyon konuşması yap.
Bir parfüm adı uydur ve kokusunu anlat.
Bir buzdolabı konuşabilseydi ne derdi?
Bir oyun konsolunun yeni, tamamen gereksiz özelliği ne?
Bir dinozorun Instagram biyografisi ne olurdu?
Mahallede açılan yeni ve tuhaf bir dükkân?
Bir kaşık neden çataldan daha iyidir? İkna et.
Dünyanın en kötü oyun adı?
`,
  },
  {
    id: 'oyuncu', name: 'Oyuncu Muhabbeti', emoji: '🎮',
    text: `
Bu gruptan kim bir oyunda en çok "rage quit" yapar? Hangi oyunda?
Bu gruptan kim gizlice mobil oyunlara en çok para harcamıştır? Neye?
{isim} bir oyun karakteri olsaydı hangi oyunda olurdu, ne iş yapardı?
Hayatın bir oyun olsaydı yükleme ekranında hangi ipucu yazardı?
Hiç bitiremediğin ama "bitirdim" dediğin oyun hangisi?
Bu gruptan kim en kötü takım arkadaşıdır? Neden?
Bir oyunun dünyasında bir gün yaşayabilseydin hangisini seçerdin?
En utanç verici oyun hatıran ne?
Bu gruptan kim yayıncı (streamer) olsa kanalının adı ne olurdu?
Gizlice sevdiğin ama itiraf edemediğin oyun hangisi?
Bir oyun yapsaydın türü ve adı ne olurdu?
Oyunlarda en çok kullandığın bahane ne?
{isim} ile hangi oyunda asla takım olmak istemezsin? Neden?
Bir oyun karakteriyle bir günlüğüne yer değiştirsen kim olurdun?
"Son maç" deyip sabahladığın en uzun seri hangi oyundaydı?
En abartılı (overrated) bulduğun oyun hangisi?
Kimsenin bilmediği ama herkesin oynaması gereken oyun hangisi?
Hayatın bir boss savaşı olsaydı boss kim (ya da ne) olurdu?
Bu gruptan kimin oyun kullanıcı adı en utanç vericidir? Ne olabilir?
En sinir olduğun oyun mekaniği ne?
En çok saat harcayıp pişman olduğun oyun hangisi?
Gerçek hayatta tek bir hile kodu kullanabilsen ne olurdu?
Bu gruptan kim bir MMO'da lonca lideri olur? Loncanın adı ne?
Çocukken oynadığın ve hâlâ özlediğin oyun hangisi?
Bir oyunun sonunu sana spoiler'layan arkadaşına ne yapardın?
Bu gruptan kim bir korku oyununda kapıyı ilk açan kişidir?
Bir oyunun "Başarım" (achievement) listesine senin hayatından ne eklenirdi?
`,
  },
];

export function parseLines(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
}
export const WHO_PACKS = RAW.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, builtin: true, type: 'who', items: parseLines(p.text) }));
