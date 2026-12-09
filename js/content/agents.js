// Gölge Ajanlar — hazır operasyon senaryoları ve dosya kartı isimleri
// Senaryo satırı: "Başlık | Açıklama"
// Dosya isimleri her kart türü için virgülle ayrılır; oyun her kartı rastgele bir isimle sunar.

const SCENARIOS = `
Gece Treni | İstanbul–Ankara ekspresinde gizli bir disk taşınıyor. Kompartımanlardan birinde Gölge'nin adamları var.
Elçilik Resepsiyonu | Kristal avizelerin altında kadeh tokuşturuluyor; listedeki misafirlerden bazıları sahte kimlik taşıyor.
Kapalıçarşı Takası | Bir halı dükkânında şifreli bir mikrofilm el değiştirecek. Kim satıcı, kim alıcı?
Boğaz Vapuru | Son vapurda buluşma ayarlandı. Martılar dışında herkes şüpheli.
Kayak Oteli | Kar fırtınası yolları kapattı. Oteldeki herkes en az bir gece daha birlikte.
Uydu Üssü | Uydu şifreleri değişmeden önce Gölge içeri sızmış olabilir. Sinyal kesildi.
Film Festivali | Kırmızı halıda flaşlar patlıyor; bir yapımcının çantasında ajan listesi var.
Moda Haftası | Podyumdaki mankenlerden birinin kıyafetinde mikroçip dikili.
Satranç Turnuvası | Her hamle bir mesaj olabilir. Turnuva bitmeden çifte ajanı bul.
Kumarhane Gecesi | Ruletin dönüşüyle şifre değişiyor. Masada blöf yapan tek kişi sen değilsin.
Eski Şato | Kale duvarlarının içinde gizli geçitler var; Teşkilat'ın arşivi burada saklanıyor.
Arktik Araştırma İstasyonu | Buzulların ortasında altı aydır birlikte yaşıyorsunuz. Biri raporları değiştiriyor.
Bilim Kongresi | Bir profesörün sunumu yarıda kesildi; slaytlardan biri kayboldu.
Teknoloji Fuarı | Yeni bir yapay zekâ çipi tanıtılacak. Gölge onu tanıtımdan önce çalmak istiyor.
Lüks Yat | Akdeniz'de demirli bir yatta özel parti. Kaptan bile kime güveneceğini bilmiyor.
Konser Arkası | Kulis koridorlarında ses kayıtları dolaşıyor; bir şarkının sözleri şifre olabilir.
Müze Gecesi | Gece kapanıştan sonra müzede tadilat var. Bir tablo sahte ile değiştirilecek.
Dağ Köyü | Haberleşme yalnızca köy kahvesindeki telsizden. Köye yeni gelen herkes şüpheli.
Liman Deposu | Konteynerlerden birinde Teşkilat'ın kayıp dosyaları duruyor. Gece vardiyası başlıyor.
Havalimanı Bekleme Salonu | Uçuş iptal edildi; herkes salonda mahsur. Bavullardan biri boş değil.
Masquerade Balosu | Herkes maskeli. Maskelerin altında kimin kim olduğunu ancak sorularla çözebilirsin.
Futbol Derbisi | Tribünde 50 bin kişi var; şifreli pankart açılmadan önce iletişim kurulmalı.
Uzay Mekiği | Fırlatmaya 12 saat kala mürettebattan biri sistemde yetkisiz işlem yaptı.
Antika Mezat | Sultan'ın mührü açık artırmada. Teklif verenlerin yarısı aslında aynı kişi için çalışıyor.
Çöl Kazısı | Arkeologlar bir tablet buldu; tabletin üzerindeki harita Gölge'nin işine yarayacak.
Kış Sarayı | Eski bir saray otel oldu; odalardan birinde 40 yıllık bir sır saklanıyor.
Okul Gezisi (!) | Teşkilat, emekli ajanları bir müze gezisi kılığında topladı. Ama otobüste fazladan biri var.
Düğün Salonu | Takı merasimi sırasında bir zarf el değiştirecek. Halay başı her şeyi görüyor.
Hastane Koridoru | Önemli bir tanık yoğun bakımda. Ziyaret saatinde herkes içeri girebiliyor.
Haber Merkezi | Canlı yayında bir ajanın adı açıklanmak üzere. Yayına beş dakika var.
Eski Fabrika | Terk edilmiş tekstil fabrikası buluşma noktası. Makineler hâlâ çalışıyor.
Ada Feneri | Fırtınalı bir gecede fener bekçisi ışıkla mors kodu gönderiyor. Kime?
Yeraltı Metrosu | Kullanılmayan eski bir hat Teşkilat'ın gizli tüneli. Haritası sadece birkaç kişide var.
Robot Fabrikası | Üretim bandındaki robotlardan birine casus yazılım yüklenmiş.
Bayram Sofrası | Koca bir aile toplantısı… ama Teşkilat'ın bütün aile üyeleri aslında ajan.
Kütüphane Arşivi | Bir kitabın sayfa kenarlarında görünmez mürekkep var. Ödünç kayıtları her şeyi anlatıyor.
`;

const FLAVORS = {
  sorgu: 'Sorgu Odası, Yalan Makinesi, Gece Yarısı Sorgusu, Kimlik Taraması, Parmak İzi Analizi, Kara Dosya, Arşiv Kaydı, Retina Taraması, Telefon Dökümü, Banka Hareketleri, Gizli Fotoğraf, Eski Bir Dost',
  itiraf: 'İtiraf Mektubu, Kırmızı Zarf, Açık Kart, Yeminli İfade, Gönüllü Beyan, Kendi Ağzından, Son Dakika İtirafı, Mühürlü Not, Güven Tazeleme, Kartlar Masada',
  ifsa: 'Karşılıklı İfşa, Ortak Görev, Çapraz Kontrol, El Sıkışma, Kod Değişimi, Gizli Buluşma, Takas Noktası, Ayna Testi, İki Taraflı Anlaşma, Paralel Kimlik',
  dinleme: 'Telefon Dinlemesi, Böcek Yerleştirme, Uzun Menzil Mikrofon, Sinyal Kesişimi, Gizli Kamera, Kafe Sohbeti, Duvarın Ardında, Kulaktan Kulağa, Radyo Frekansı, Şifreli Kanal',
  zarf: 'Şifreli Zarf, Mühürlü Paket, Gece Postası, Bilinmeyen Gönderici, Siyah Çanta, Kasa Anahtarı, Ölü Posta Kutusu, Bavul Takası, Kod Adı Kuzgun, Sessiz Teslimat',
  rapor: 'Merkez Raporu, Uydu Görüntüsü, İstihbarat Özeti, Gizli Brifing, Analiz Dosyası, Saha Notu, Muhbir İhbarı, Arşivden Çıkan, Sızdırılmış Belge, Gizli Kayıt',
  kalkan: 'Diplomatik Dokunulmazlık, Sahte Pasaport, Kalkan Protokolü, Avukat Koruması, Tanık Koruma, Yeni Kimlik, Kurşun Geçirmez Alibi, Güvenli Ev, Kayıp Kayıtlar, Temiz Sicil',
  dezen: 'Dezenformasyon, Sahte Haber, Yanıltıcı İz, İsimsiz Mektup, Dedikodu Kampanyası, Çarpıtılmış Rapor, Duman Perdesi, Kırmızı Ringa, Sahte Tanık, Fısıltı Ağı',
};

const split = (s) => String(s || '').split(/[,\n]/).map((w) => w.trim()).filter(Boolean);

export function parseScenarios(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [title, ...rest] = l.split('|');
    return { title: title.trim(), text: rest.join('|').trim() };
  }).filter((s) => s.title);
}
export const scenariosToText = (arr) => arr.map((s) => `${s.title} | ${s.text}`).join('\n');

export const AGENT_PACKS = [
  {
    id: 'klasik', name: 'Klasik Operasyonlar', emoji: '🕶️', builtin: true, type: 'agents',
    scenarios: parseScenarios(SCENARIOS),
    flavors: Object.fromEntries(Object.entries(FLAVORS).map(([k, v]) => [k, split(v)])),
  },
];
export const splitList = split;
