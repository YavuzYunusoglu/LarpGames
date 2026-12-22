// 30 saniyelik anlatımlar + oyun önericinin bilgisi.
// steps: [simge, başlık, örnekli açıklama] — her oyun için 4 kart. time: ortalama süre (dk). mood: ortam.
export const DEMO = {
  spy: { time: 12, mood: ['konuşma', 'gizli rol'], steps: [
    ['📍', 'Herkes aynı yeri görür', 'Telefonunda “Hastane · Doktor” yazar. Casusun telefonunda ise yalnız “CASUSSUN” yazar.'],
    ['💬', 'Sırayla soru sorun', '“Buraya gelirken ne giyersin?” — “Beyaz bir şey.” Yeri bildiğini göster ama ele verme.'],
    ['🕵️', 'Casus ne yapar?', 'Yeri bilmiyormuş gibi görünmeden dinler, uydurur ve nerede olduğunuzu tahmin eder.'],
    ['🗳️', 'Suçla ve oyla', 'Şüphelini suçla. Casus yakalanırsa herkes, yakalanmazsa casus kazanır.']] },
  wolf: { time: 25, mood: ['konuşma', 'gizli rol'], steps: [
    ['🎴', 'Gizli rolünü al', 'Köylü, Kâhin, Kurt… Rolünü yalnız sen görürsün.'],
    ['🌙', 'Gece', 'Herkes telefonuna bakar. Kurtlar kurban seçer, Kâhin birinin kim olduğunu öğrenir.'],
    ['☀️', 'Gündüz', '“Ada gece hiç konuşmadı, şüpheli!” Tartışın ve birini oylayarak köyden gönderin.'],
    ['🏆', 'Kim kazanır?', 'Bütün kurtlar gidince köy kazanır. Kurtlar köylülere sayıca yetişirse kurtlar kazanır.']] },
  clue: { time: 15, mood: ['birlikte', 'kelime'], steps: [
    ['🙈', 'Bir kişi kelimeyi görmez', 'Kelime “ARI”. Tahminci hariç herkesin telefonunda görünür.'],
    ['✍️', 'Tek kelime ipucu yaz', 'Ada “bal”, Efe “iğne”, Can “bal” yazdı.'],
    ['✂️', 'Aynılar silinir', 'İki kişi “bal” yazdığı için ikisi de silinir. Geriye “iğne” kalır.'],
    ['💡', 'Tahmin et', 'Tahminci kalan ipuçlarına bakıp bulur. Hep birlikte kazanır ya da kaybedersiniz.']] },
  head: { time: 10, mood: ['hareketli', 'kelime'], steps: [
    ['🤔', 'Bir tek sen bilmiyorsun', 'Kelime “KARPUZ”. Diğer herkes görür, tahminci göremez.'],
    ['🗣️', 'Anlatın', '“Yazın yenir, içi kırmızı, çekirdekli!” Kelimenin kendisini söylemek yasak.'],
    ['🤳', 'İki türü var', 'Telefonu alnına koy ya da kelime diğerlerinin telefonunda çıksın.'],
    ['⏱️', 'Süre bitmeden', 'Bilince sıradaki kelime gelir. Alnındayken başını eğ: bildim, kaldır: pas.']] },
  tabu: { time: 15, mood: ['takım', 'kelime'], steps: [
    ['🚫', 'Kelimeyi anlat', 'Kelime “PİZZA”. Yasaklar: İtalyan, hamur, peynir, dilim, sipariş.'],
    ['🗣️', 'Yasakları söylemeden', '“Yuvarlak, fırından çıkar, üstüne sucuk konur…” Takım arkadaşların bulmaya çalışır.'],
    ['👀', 'Rakip gözetler', 'Yasak kelimeyi söylersen rakip takım telefonundan TABU! düğmesine basar.'],
    ['⏱️', 'Süre bitene kadar', 'Her doğru 1 puan. Süre bitince sıra öbür takıma geçer.']] },
  city: { time: 15, mood: ['yazma', 'kelime'], steps: [
    ['🔤', 'Harf çıkar', 'Harf “K”. Süre başlar.'],
    ['✍️', 'Kutuları doldur', 'İsim: Kerem · Şehir: Konya · Hayvan: Kedi · Eşya: Kalem'],
    ['✋', 'Bitirdim!', 'İlk bitiren düğmeye basar, diğerlerine 12 saniye kalır.'],
    ['🔎', 'Kontrol', 'Olmayan cevaba itiraz edin. Kimsenin yazmadığı cevap 10, aynı cevap 5 puan.']] },
  agents: { time: 20, mood: ['konuşma', 'gizli rol'], steps: [
    ['🕶️', 'Gizli takımın', 'Teşkilat ya da Gölge ajanısın. Teşkilat kimin Gölge olduğunu bilmez.'],
    ['🃏', 'Şef kart dağıtır', 'Operasyon şefi her kartı istediği kişiye verir. “Sorgu” kartı birinin takımını öğretir.'],
    ['🗣️', 'Bilgiyi paylaş ya da uydur', '“Efe’yi sorguladım, Gölge çıktı!” Doğru mu söylüyorsun?'],
    ['🚔', 'Son tutuklama', 'Final oylamasında bir Gölge tutuklanırsa Teşkilat kazanır.']] },
  mime: { time: 15, mood: ['hareketli', 'takım'], steps: [
    ['🎭', 'Kelime yalnız sende', 'Telefonunda “Titanik” yazar.'],
    ['🤫', 'Konuşmak yok', 'Kollarını aç, gemi yap, batır! Ses çıkarmak ve harf göstermek yasak.'],
    ['🙋', 'Arkadaşların bulsun', 'Takım arkadaşların bağırarak tahmin eder. Bilince “Bildiler”e bas.'],
    ['⭐', 'Puan', 'Kolay 1, orta 2, zor 3 puan. Takılırsan pas hakkın var.']] },
  truth: { time: 12, mood: ['konuşma', 'yazma'], steps: [
    ['✍️', 'Üç cümle yaz', '“Asansörde kaldım.” “Hiç uçağa binmedim.” “Reklamda oynadım.” İkisi doğru, biri yalan.'],
    ['🎤', 'Sahneye çık', 'Cümlelerin karışık görünür. Arkadaşların seni soru yağmuruna tutar.'],
    ['🗳️', 'Yalanı seçin', 'Herkes gizlice oy verir.'],
    ['🏆', 'Puan', 'Yalanı bulan 2 puan. Kandırdığın her kişi sana 1 puan.']] },
  fake: { time: 15, mood: ['çizim', 'gizli rol'], steps: [
    ['🖼️', 'Kelimeyi biri bilmez', 'Herkeste “FİL” yazar, sahte ressamda yalnız “Hayvanlar”.'],
    ['✏️', 'Tek çizgi', 'Sırayla aynı resme birer çizgi eklersiniz. Bildiğini göster ama fazla belli etme.'],
    ['🗳️', 'Sahteyi bulun', '“O çizgi hiçbir şeye benzemiyor!” Herkes şüphelisini oylar.'],
    ['🎯', 'Son şans', 'Yakalanan sahte ressam kelimeyi tahmin ederse yine kazanır.']] },
  herd: { time: 12, mood: ['yazma', 'kalabalık'], steps: [
    ['❓', 'Soru gelir', '“Pizzaya asla konmaması gereken malzeme?”'],
    ['🐑', 'Çoğunluğu tahmin et', 'En yaratıcı cevabı değil, herkesin yazacağını yaz: “ananas”.'],
    ['➕', 'Sürüdeysen puan', 'En kalabalık gruptakiler 1 puan alır.'],
    ['🐑‍⬛', 'Kara koyun', 'Tek başına kalan kara koyunu alır; onu taşırken kazanamazsın.']] },
  fib: { time: 15, mood: ['yazma', 'blöf'], steps: [
    ['📚', 'Eksik bilgi', '“Ahtapotların tam ___ kalbi vardır.”'],
    ['🤥', 'Yalan uydur', 'İnandırıcı bir yalan yaz: “beş”.'],
    ['👆', 'Doğruyu seç', 'Yalanlar ve gerçek cevap karışık gelir. Sence hangisi doğru?'],
    ['🏆', 'Puan', 'Doğruyu bulmak 1000, yalanına kanan her kişi 500 puan.']] },
  who: { time: 12, mood: ['yazma', 'konuşma'], steps: [
    ['✍️', 'İsimsiz cevapla', '“En tuhaf korkun ne?” — “Dolaptaki askılar.”'],
    ['🕵️', 'Kim yazdı?', 'Cevaplar tek tek açılır, sahibini tahmin edersin.'],
    ['😶', 'Kendini belli etme', 'Kendi cevabın okunurken yüzünü koru.'],
    ['🏆', 'Puan', 'Doğru tahmin puan kazandırır.']] },
  stock: { time: 12, mood: ['bilgi', 'yazma'], steps: [
    ['📈', 'Bir oyun ya da film', '“Portal 2 kaç yılında çıktı?”'],
    ['🎚️', 'Tahmin et', 'Kaydırıcıyı 2011’e getir.'],
    ['🪙', 'Jeton yatır', 'Ne kadar eminsen o kadar çok yatır.'],
    ['💰', 'Kazan ya da kaybet', 'Ne kadar yakınsan o kadar kazanırsın.']] },
  draw: { time: 15, mood: ['çizim', 'yazma'], steps: [
    ['✍️', 'Cümle yaz', '“Bisiklet süren köpek”'],
    ['🖍️', 'Yanındaki çizer', 'Cümlen başkasına gider, onu çizer.'],
    ['🤔', 'Sonraki tahmin eder', 'Çizimi gören “At binen kedi mi?” yazar. Sonra o cümle çizilir…'],
    ['🎬', 'Zinciri izleyin', 'Sonunda her zincir baştan oynatılır. En komiğini beğenin.']] },
  quip: { time: 12, mood: ['yazma', 'komik'], steps: [
    ['💬', 'Komik cevap yaz', '“Pilotun anonsla söyleyebileceği en korkutucu cümle?”'],
    ['⚔️', 'İkili eşleşme', 'Aynı soruya iki kişi cevap yazar: “Burada fren hangisiydi?”'],
    ['👆', 'Diğerleri oylar', 'Cevapların kime ait olduğu görünmez.'],
    ['🎤', 'Son Söz', 'Finalde herkes aynı soruya cevap verir.']] },
  clash: { time: 12, mood: ['yazma', 'komik'], steps: [
    ['🥊', 'Bire bir düello', 'Rakibinle aynı soruya cevap yazarsın.'],
    ['👆', 'Seyirci oylar', 'Beğenilen cevap turu geçer.'],
    ['👻', 'Elenen seyirci olur', 'Elensen de oy vermeye devam edersin.'],
    ['🏆', 'Tek şampiyon', 'Finali kazanan arenanın şampiyonudur.']] },
  wave: { time: 15, mood: ['konuşma', 'birlikte'], steps: [
    ['📡', 'Gizli hedef', 'Skala “Soğuk ↔ Sıcak”. Hedefi yalnız ipucu veren görür.'],
    ['💡', 'Tek ipucu', 'Hedef sıcağa yakınsa “Çorba” dersin.'],
    ['🎚️', 'İğneyi ayarla', 'Diğerleri telefonlarından iğneyi çevirir.'],
    ['🎯', 'Yakınlık puandır', 'Hedefe ne kadar yakınsanız o kadar puan.']] },
  bomb: { time: 10, mood: ['birlikte', 'heyecan'], steps: [
    ['💣', 'Bomba ekranda', 'Ekranda kablolar ve düğmeler var, süre işliyor.'],
    ['📄', 'Kılavuz telefonlarda', 'Her telefonda farklı sayfa var: “Üç kablo varsa kırmızıyı kes.”'],
    ['🗣️', 'Konuşun', '“Kaç kablo görüyorsun?” Kimse tek başına çözemez.'],
    ['✂️', 'Süre bitmeden', 'Bütün modülleri çözün. Üç hatada patlar.']] },
  derby: { time: 6, mood: ['hareketli', 'heyecan'], steps: [
    ['🏇', 'Telefonun atın', 'Atın büyük ekranda koşar.'],
    ['📳', 'Salla!', 'Telefonu ne kadar hızlı sallarsan at o kadar hızlı koşar.'],
    ['⚡', 'Sürprizler', 'Turbo, kasırga, muz kabuğu… Yarış her an değişir.'],
    ['🏁', 'İlk geçen kazanır', 'Birkaç yarışın toplam puanı şampiyonu belirler.']] },
};
export const demoOf = (id) => DEMO[id] || { time: 15, mood: [], steps: [] };

// Oyun önerici: kişi sayısı, süre ve ekran durumuna uyan oyunlar, en uygunu başta (biraz şanslı)
export function suggest(games, { n, minutes, tv, one, played = [] }) {
  return games
    .filter((g) => n >= g.min && n <= g.max && (tv || !g.screen) && (!one || (!g.screen && !g.noLocal)))
    .map((g) => {
      const t = demoOf(g.id).time;
      let s = Math.random() * 3;
      s -= t > minutes ? (t - minutes) * 0.7 : (minutes - t) * 0.08; // süreyi aşan oyun geri düşer
      s -= played.filter((x) => x === g.id).length * 4; // bu akşam oynanan geri düşer
      if (tv && g.screen) s += 2;
      if (n - g.min < 1 && g.min > 3) s -= 1.5; // tam sınırda kalabalık oyunu sönük geçer
      return { g, s };
    })
    .sort((a, b) => b.s - a.s).map((x) => x.g);
}
