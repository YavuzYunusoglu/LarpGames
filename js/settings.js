// Ayarlar: isteğe bağlı Firebase kurulumu
import { html, useState } from './lib.js';
import { NEW_YEAR } from '../config.js';
import { setWinter, winter } from './core/season.js';
import { store } from './core/util.js';
import { parseFbConfig, fbFromRepo } from './net/index.js';
import { Banner, Icon, TopBar } from './ui.js';
import { access, setAccess, SIZES, lang } from './core/prefs.js';
import { soundPrefs, setSoundPrefs, sound, canVibrate } from './core/sound.js';

export function SettingsPage() {
  const [motion, setMotion] = useState(document.documentElement.dataset.motion || 'system');
  const changeMotion = mode => {
    if (mode === 'system') delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = mode;
    store.set('larrp.motion', mode);
    setMotion(mode);
  };
  const [, redraw] = useState(0);
  const a = access(), sp = soundPrefs();
  const upd = (fn) => { fn(); redraw((x) => x + 1); };
  const sw = (label, help, on, flip) => html`<div class="field"><label>${label}<small>${help}</small></label>
    <button role="switch" aria-checked=${!!on} aria-label=${label} class=${`toggle ${on ? 'on' : ''}`} onClick=${flip}><i></i></button></div>`;
  const saved = store.get('larrp.fbConfig');
  const [text, setText] = useState(saved ? JSON.stringify(saved, null, 2) : '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const cfg = parseFbConfig(text);
    if (!cfg) return setMsg(['bad', 'Yapılandırma okunamadı. En azından apiKey ve databaseURL olmalı.']);
    setBusy(true);
    setMsg(['info', 'Bağlantı test ediliyor…']);
    try {
      const { testFB } = await import('./net/fb.js');
      if (!(await testFB(cfg))) throw new Error('Yazılan veri geri okunamadı');
      store.set('larrp.fbConfig', cfg); // yalnız çalışan ayarı kaydet
      setMsg(['good', '✓ Firebase çalışıyor! Oda kurarken “Bulut” seçeneğini kullanabilirsin.']);
    } catch (e) {
      setMsg(['bad', 'Test başarısız: ' + (e.message || e) + ' — Ayar kaydedilmedi. Veritabanı kurallarını README’deki gibi ayarladın mı?']);
    }
    setBusy(false);
  };

  return html`<div class="screen preferences">
    <${TopBar} title="Ayarlar" />
    ${NEW_YEAR && html`<section class="card stack motion-choice">
      <h2><${Icon} name="snow" /> Tema</h2>
      <div class="seg" role="group" aria-label="Tema">
        ${[[true, 'Yılbaşı'], [false, 'Klasik']].map(([on, label]) => html`<button class=${winter === on ? 'on' : ''}
          aria-pressed=${winter === on} onClick=${() => upd(() => setWinter(on))}>${label}</button>`)}
      </div>
      <small class="muted">Tema bu cihaza kaydedilir. Kartopu için hem oda sahibi hem de oyuncular Yılbaşı temasını kullanmalı.</small>
    </section>`}
    <section class="card stack">
      <h2>🌐 Dil / Language</h2>
      <div class="seg" role="group" aria-label="Dil / Language">${[['tr', 'Türkçe'], ['en', 'English']].map(([k, l]) => html`<button class=${lang() === k ? 'on' : ''} aria-pressed=${lang() === k} onClick=${() => { if (lang() === k) return; store.set('larrp.lang', k); location.reload(); }}>${l}</button>`)}</div>
      <small class="muted">Yalnız bu telefonun menüleri değişir. Kelimeler ve sorular setlerin dilinde kalır.</small>
    </section>
    <section class="card settings">
      <h2>🔊 Ses ve titreşim</h2>
      ${sw('Sesler', 'Sıra sana gelince, yeni aşamada, son 10 saniyede ve oyun bitince', sp.sound, () => upd(() => { setSoundPrefs({ sound: !sp.sound }); if (!sp.sound) sound('good'); }))}
      ${sw('Titreşim', canVibrate() ? 'Telefon sessizdeyken ya da pil tasarrufundayken çalışmayabilir' : 'Bu tarayıcı titreşimi desteklemiyor (iPhone’da hiç yok)', sp.vibrate, () => upd(() => { setSoundPrefs({ vibrate: !sp.vibrate }); if (!sp.vibrate) sound('turn'); }))}
      <button class="btn ghost block" onClick=${() => sound('end')}>🔊 Sesi ve titreşimi dene</button>
      <small class="muted">Ses gelmiyorsa medya sesini aç. iPhone’da sessiz mod da kapalı olmalı.</small>
    </section>
    <section class="card settings">
      <h2><${Icon} name="eye" /> Erişilebilirlik</h2>
      <div class="field"><label>Yazı boyutu</label><div class="seg" role="group" aria-label="Yazı boyutu">${SIZES.map(([k, l]) => html`<button class=${a.size === k ? 'on' : ''} aria-pressed=${a.size === k} onClick=${() => upd(() => setAccess({ size: k }))}>${l}</button>`)}</div></div>
      ${sw('Renk körü işaretleri', 'Renkle ayrılan her şeye ayrıca şekil ya da yazı eklenir', a.marks, () => upd(() => setAccess({ marks: !a.marks })))}
      ${sw('Yüksek kontrast', 'Daha koyu zemin, daha belirgin kenarlar', a.contrast, () => upd(() => setAccess({ contrast: !a.contrast })))}
      ${sw('Yakınlaştırmaya izin ver', 'İki parmakla sayfa büyütülür. Çizim oyunlarında yanlışlıkla tetiklenebilir', a.zoom, () => upd(() => setAccess({ zoom: !a.zoom })))}
    </section>
    <section class="card stack motion-choice">
      <h2><${Icon} name="motion" /> Animasyonlar</h2>
      <div class="seg" role="group" aria-label="Animasyonlar">
        ${[['system', 'Sistem'], ['on', 'Açık'], ['off', 'Kapalı']].map(([key, label]) =>
          html`<button class=${motion === key ? 'on' : ''} aria-pressed=${motion === key} onClick=${() => changeMotion(key)}>${label}</button>`)}
      </div>
      <small class="muted" role="status">${motion === 'system' ? 'Cihazının hareketi azaltma ayarı kullanılır.' : motion === 'off' ? 'Geçişler ve görsel efektler kapalı. Oyun süreleri aynı kalır.' : 'Sayfa geçişleri ve oyun efektleri açık.'}</small>
    </section>

    <div class="card stack">
      <h2><${Icon} name="cloud" /> Bulut bağlantısı <small>İsteğe bağlı</small></h2>
      <p>Doğrudan (P2P) bağlantı çoğu durumda yeterli. Bazı mobil operatörlerde telefonlar birbirine doğrudan bağlanamaz; o zaman ücretsiz bir Firebase veritabanı kullanılabilir.</p>
      ${fbFromRepo() && html`<${Banner} kind="good">Sitenin config.js dosyasında Firebase zaten tanımlı — herkes için açık.<//>`}
      <details>
        <summary><b>Kurulum (5–10 dakika, bir kez)</b></summary>
        <ol class="steps">
          <li><a href="https://console.firebase.google.com" target="_blank" rel="noopener">console.firebase.google.com</a> → <b>Proje ekle</b> (Analytics gerekmez).</li>
          <li>Sol menü <b>Build → Realtime Database → Create database</b>. Konum: Avrupa. <b>Test mode</b> ile başlat.</li>
          <li><b>Rules</b> sekmesine şunu yapıştır ve Publish:
            <pre>{"rules": {"larrp": {".read": true, ".write": true}}}</pre></li>
          <li>Proje ayarları (⚙️) → <b>Your apps → Web (&lt;/&gt;)</b> → uygulama ekle → çıkan <code>firebaseConfig</code> bloğunu kopyala.</li>
          <li>Aşağıya yapıştır ve kaydet. Herkes için kalıcı olsun istersen aynı bloğu sitedeki <code>config.js</code> dosyasına yaz.</li>
        </ol>
        <small class="muted">Ücretsiz Spark planı bu oyunlar için fazlasıyla yeterli. Odalar oyun bitince silinir.</small>
      </details>
      <textarea aria-label="Firebase yapılandırması" rows="6" placeholder=${'const firebaseConfig = {\n  apiKey: "...",\n  databaseURL: "https://...firebasedatabase.app",\n  ...\n};'} value=${text} onInput=${(e) => setText(e.target.value)}></textarea>
      <div class="row gap">
        <button class="btn primary grow" disabled=${busy} onClick=${save}>Kaydet ve test et</button>
        ${saved && html`<button class="btn ghost" onClick=${() => { store.del('larrp.fbConfig'); setText(''); setMsg(['info', 'Kaldırıldı.']); }}>Kaldır</button>`}
      </div>
      ${msg && html`<${Banner} kind=${msg[0]}>${msg[1]}<//>`}
    </div>

    <div class="card stack">
      <h2><${Icon} name="data" /> Veriler</h2>
      <p class="muted">Kendi setlerin, oyuncu listesi ve ayarlar bu tarayıcıda saklanır.</p>
      <button class="btn ghost" onClick=${() => { if (confirm('Kayıtlı odalar ve oyun ayarları silinsin mi? Açık odan varsa kapanır. (Setlerin kalır)')) { window.dispatchEvent(new Event('larrp:clear')); ['larrp.hostRoom', 'larrp.localRoom', 'larrp.client', 'larrp.settings'].forEach((k) => store.del(k)); setMsg(['good', 'Temizlendi.']); } }}>Oda ve ayar kayıtlarını temizle</button>
    </div>
    <p class="muted center small">Larp Games</p>
  </div>`;
}
