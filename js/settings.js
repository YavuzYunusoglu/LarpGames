// Ayarlar: isteğe bağlı Firebase kurulumu
import { html, useState } from './lib.js';
import { store } from './core/util.js';
import { parseFbConfig, fbFromRepo } from './net/index.js';
import { Banner } from './ui.js';

export function SettingsPage() {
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
      store.set('larrp.fbConfig', cfg);
      await testFB(cfg);
      setMsg(['good', '✓ Firebase çalışıyor! Oda kurarken “Bulut” seçeneğini kullanabilirsin.']);
    } catch (e) {
      setMsg(['bad', 'Test başarısız: ' + (e.message || e) + ' — Veritabanı kurallarını README’deki gibi ayarladın mı?']);
    }
    setBusy(false);
  };

  return html`<div class="screen">
    <header class="topbar"><a class="icon-btn" href="#/">←</a><div class="topbar-title">⚙️ Ayarlar</div><div></div></header>

    <div class="card stack">
      <h3>☁️ Bulut bağlantısı (Firebase) — isteğe bağlı</h3>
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
      <textarea rows="8" placeholder=${'const firebaseConfig = {\n  apiKey: "...",\n  databaseURL: "https://...firebasedatabase.app",\n  ...\n};'} value=${text} onInput=${(e) => setText(e.target.value)}></textarea>
      <div class="row gap">
        <button class="btn primary grow" disabled=${busy} onClick=${save}>Kaydet ve test et</button>
        ${saved && html`<button class="btn ghost" onClick=${() => { store.del('larrp.fbConfig'); setText(''); setMsg(['info', 'Kaldırıldı.']); }}>Kaldır</button>`}
      </div>
      ${msg && html`<${Banner} kind=${msg[0]}>${msg[1]}<//>`}
    </div>

    <div class="card stack">
      <h3>🧹 Veriler</h3>
      <p class="muted">Kendi setlerin, oyuncu listesi ve ayarlar bu tarayıcıda saklanır.</p>
      <button class="btn ghost" onClick=${() => { if (confirm('Kayıtlı odalar ve oyun ayarları silinsin mi? (Setlerin kalır)')) { ['larrp.hostRoom', 'larrp.localRoom', 'larrp.client', 'larrp.settings'].forEach((k) => store.del(k)); setMsg(['good', 'Temizlendi.']); } }}>Oda ve ayar kayıtlarını temizle</button>
    </div>
    <p class="muted center small">Larrp Games · build yok, sunucu yok, ücretsiz.</p>
  </div>`;
}
