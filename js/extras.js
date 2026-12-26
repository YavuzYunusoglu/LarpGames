// Oyunlardan bağımsız özellikler: anlatım, oyun önerici, akşam skoru, bağlantı yardımı, moderatör devri
import { winter } from './core/season.js';
import { GameArt, GameIcon } from './art.js';
import { html, useState, useEffect } from './lib.js';
import { GAMES, getGame } from './games/index.js';
import { demoOf, suggest } from './content/demo.js';
import { clock, download, pick } from './core/util.js';
import { Icon, Modal, Banner, Face, useTick } from './ui.js';
import { faceOf } from './core/avatar.js';
import { drawBadge } from './core/badges.js';
import { t as tr } from './i18n.js';

// ---------- 30 saniyelik anlatım ----------
const STEP_MS = 7500;
// from: anlatımın başladığı an (odada herkes aynı kartı görsün). Dokununca ileri/geri gidilir.
export function Demo({ id, from }) {
  const { steps } = demoOf(id);
  const [base] = useState(() => from || clock.now());
  const [hand, setHand] = useState(null); // elle gezilince otomatik geçiş durur
  useTick(250);
  const auto = Math.min(steps.length - 1, Math.max(0, Math.floor((clock.now() - base) / STEP_MS)));
  const i = hand == null ? auto : hand;
  const [e, h, d] = steps[i] || ['🎲', getGame(id).name, getGame(id).tagline];
  return html`<div class="demo">
    <div class="demo-card" key=${i} aria-live="polite"><div class="demo-emoji">${e}</div><h2>${h}</h2><p>${d}</p></div>
    <div class="demo-dots">
      <button class="icon-btn" aria-label="Önceki" disabled=${i === 0} onClick=${() => setHand(i - 1)}>‹</button>
      ${steps.map((_, k) => html`<button class=${`demo-dot ${k === i ? 'on' : ''}`} aria-label=${`${k + 1}. adım`} aria-current=${k === i} onClick=${() => setHand(k)}><i></i></button>`)}
      <button class="icon-btn" aria-label="Sonraki" disabled=${i === steps.length - 1} onClick=${() => setHand(i + 1)}>›</button>
    </div>
  </div>`;
}
// Oyun başlamadan önce: v = { id, until, me, done, total }
export function IntroScreen({ v, length, onReady, onStart }) {
  useTick(500);
  const G = getGame(v.id);
  const left = Math.max(0, Math.ceil((v.until - clock.now()) / 1000));
  return html`<div class="stack intro">
    <div class="card stack" style=${`--gc:${G.color}`}>
      <div class="row between"><span class="tag">${winter ? html`<${GameIcon} id=${G.id} />` : G.emoji} ${G.name}</span><span class="tag">${left} sn</span></div>
      <${Demo} id=${v.id} from=${v.until - length} />
      ${onReady && (v.me
        ? html`<p class="center muted">Hazırsın ✓ Diğerleri bekleniyor (${v.done}/${v.total})</p>`
        : html`<button class="btn primary block big" onClick=${onReady}>Anladım, atla</button>`)}
      ${!onReady && v.total > 0 && html`<p class="center muted">Hazır olanlar: ${v.done}/${v.total}</p>`}
      ${onStart && html`<button class=${`btn block ${onReady ? 'ghost' : 'primary big'}`} onClick=${onStart}>Beklemeden başlat ▶</button>`}
    </div>
  </div>`;
}

// ---------- oyun önerici ----------
export function SuggestModal({ onClose, onPick, count, screenOk, one, played, pickLabel = 'Kuralları gör' }) {
  const [n, setN] = useState(count || 5);
  const [minutes, setMinutes] = useState(15);
  const [tv, setTv] = useState(!!screenOk);
  const [single, setSingle] = useState(!!one);
  const [, again] = useState(0);
  const list = suggest(GAMES, { n, minutes, tv, one: single, played }).slice(0, 3);
  const seg = (label, val, opts, set) => html`<div class="field"><label>${label}</label><div class="seg" role="group" aria-label=${label}>
    ${opts.map(([v, l]) => html`<button aria-pressed=${v === val} class=${v === val ? 'on' : ''} onClick=${() => set(v)}>${l}</button>`)}</div></div>`;
  return html`<${Modal} title="Ne oynasak?" onClose=${onClose}>
    <div class="field"><label>Kaç kişisiniz?</label><div class="stepper"><button aria-label="Kişi azalt" onClick=${() => setN(Math.max(2, n - 1))}>−</button><b>${n}</b><button aria-label="Kişi artır" onClick=${() => setN(Math.min(24, n + 1))}>+</button></div></div>
    ${seg('Ne kadar vaktiniz var?', minutes, [[10, '10 dk'], [15, '15 dk'], [30, '30 dk ve üstü']], setMinutes)}
    ${screenOk == null && seg('Ortak ekran (bilgisayar/TV) var mı?', tv, [[true, 'Var'], [false, 'Yok']], (x) => { setTv(x); if (x) setSingle(false); })}
    ${one == null && !tv && seg('Kaç telefonla?', single, [[false, 'Herkesin telefonu var'], [true, 'Tek telefon']], setSingle)}
    <div class="suggest-list" role="status">
      ${list.map((g, i) => html`<button class="suggest" key=${g.id} style=${`--gc:${g.color}`} onClick=${() => onPick(g)}>
        <${GameArt} id=${g.id} small /><span><b>${g.name}</b><small>${g.tagline}</small><small class="muted">${g.min}–${g.max} kişi · yaklaşık ${demoOf(g.id).time} dk</small></span>
        ${i === 0 && html`<span class="tag">En uygun</span>`}</button>`)}
      ${!list.length && html`<${Banner} kind="warn">Bu seçimlere uyan oyun yok. Kişi sayısını ya da süreyi değiştir.<//>`}
    </div>
    <div class="row gap wrap mt"><button class="btn ghost grow" onClick=${() => again((x) => x + 1)}>🔄 Başka öner</button>
      <button class="btn primary grow" disabled=${!list.length} onClick=${() => onPick(pick(suggest(GAMES, { n, minutes: 99, tv, one: single })))}>🎲 Rastgele seç</button></div>
    <small class="muted">Bir oyuna dokun: ${pickLabel}.</small>
  <//>`;
}

// ---------- akşam skoru ----------
const winnersText = (l) => (l.winners.length ? l.winners.join(', ') : 'Kazanan yok') + (l.note ? ` (${l.note})` : '');
export function EveningCard({ ev, onReset }) {
  const [open, setOpen] = useState(false);
  if (!ev || !ev.rows.length) return null;
  const best = ev.rows.filter((r) => r.pts === ev.rows[0].pts);
  return html`<div class="card evening">
    <div class="row between wrap gap-s"><h3>🏆 Akşam skoru <small>(${ev.games} oyun)</small></h3><button class="btn xs ghost" onClick=${() => setOpen(true)}>Tablo ve paylaş</button></div>
    <p><b>${best.map((r) => r.name).join(' & ')}</b> ${ev.rows[0].pts} puanla önde.</p>
    ${open && html`<${EveningModal} ev=${ev} onReset=${onReset} onClose=${() => setOpen(false)} />`}
  </div>`;
}
function EveningModal({ ev, onReset, onClose }) {
  const [msg, setMsg] = useState(null);
  const share = async () => {
    try {
      const blob = await scoreCard(ev);
      const file = new File([blob], 'oyun-gecesi.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Larp Games' });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        setMsg('Resim indirildi.');
      }
    } catch (e) {
      if (e.name !== 'AbortError') setMsg('Resim hazırlanamadı: ' + e.message);
    }
  };
  return html`<${Modal} title="Akşam skoru" onClose=${onClose}>
    <div class="podium">${ev.rows.map((r, i) => html`<div class=${`pod-row ${i === 0 ? 'lead' : ''}`} key=${r.id}>
      <span class="rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span><${Face} id=${r.id} name=${r.name} /><span class="sname">${r.name} <small class="muted">${r.wins} galibiyet</small></span><b>${r.pts}</b></div>`)}</div>
    <h3 class="mt">Oynananlar</h3>
    ${ev.log.slice().reverse().map((l) => html`<div class="kv"><span>${winter ? html`<${GameIcon} id=${l.id} />` : getGame(l.id).emoji} ${getGame(l.id).name}</span><b>${winnersText(l)}</b></div>`)}
    <p class="muted small">Birinci 5, ikinci 3, üçüncü 2 puan alır; oynayan herkese en az 1 puan. Takım ve rol oyunlarında kazanan 3, birlikte kazanılan oyunlarda herkes 2 puan.</p>
    <div class="row gap wrap"><button class="btn primary grow" onClick=${share}>📤 Sonuç kartını paylaş</button>
      ${onReset && html`<button class="btn ghost" onClick=${() => { if (confirm(tr('Akşam skoru sıfırlansın mı?'))) { onReset(); onClose(); } }}>Sıfırla</button>`}</div>
    ${msg && html`<${Banner}>${msg}<//>`}
  <//>`;
}
// Paylaşılabilir görsel: 1080×1350
export async function scoreCard(ev) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  try { await document.fonts.load('90px Anton'); await document.fonts.load('700 40px Rubik'); } catch {}
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, winter ? '#146064' : '#4a1c12');
  bg.addColorStop(0.45, winter ? '#0a2935' : '#17131a');
  bg.addColorStop(1, winter ? '#061821' : '#100f12');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.fillStyle = winter ? '#4defd315' : '#ff6a3214';
  for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(W / 2, 330); x.arc(W / 2, 330, 1500, (i * Math.PI) / 6, (i * Math.PI) / 6 + 0.26); x.fill(); }
  const fit = (t, max, size, font) => { do { x.font = font.replace('$', size); size -= 2; } while (x.measureText(t).width > max && size > 16); };
  x.textAlign = 'center'; x.fillStyle = '#fffaf0';
  const title = tr(winter ? 'YILBAŞI GECESİ' : 'OYUN GECESİ');
  fit(title, W - 160, 130, '$px Anton, Impact, sans-serif'); x.fillText(title, W / 2, 190);
  x.fillStyle = winter ? '#ffda86' : '#ffb08c'; x.font = '600 36px Rubik, sans-serif';
  x.fillText(new Date().toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + tr(`${ev.games} oyun`), W / 2, 250);
  const rows = ev.rows.slice(0, 8), rh = Math.min(118, 940 / rows.length);
  rows.forEach((r, i) => {
    const y = 310 + i * rh, h = rh - 14;
    x.fillStyle = winter ? (i === 0 ? '#ffce71' : '#143e49') : (i === 0 ? '#ff7a3c' : '#2a2730');
    x.beginPath(); x.roundRect(70, y, W - 140, h, 26); x.fill();
    x.fillStyle = i === 0 ? '#1d0d05' : '#fffaf6'; x.textAlign = 'left';
    x.font = '800 44px Rubik, sans-serif'; x.fillText(String(i + 1), 104, y + h / 2 + 15);
    const f = faceOf(r.id, r.name);
    if (f) drawBadge(x, f, 205, y + h / 2, Math.min(76, h - 12), winter);
    fit(r.name, 560, 48, '700 $px Rubik, sans-serif'); x.fillText(r.name, 268, y + h / 2 + 16);
    x.textAlign = 'right'; x.font = '800 50px Rubik, sans-serif'; x.fillText(String(r.pts), W - 110, y + h / 2 + 17);
  });
  x.textAlign = 'center'; x.fillStyle = '#ffffff90'; x.font = '600 32px Rubik, sans-serif'; x.fillText('LARP GAMES', W / 2, H - 48);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG'))), 'image/png'));
}

// ---------- bağlantı yardımı ----------
const HELP = {
  nohost: ['Moderatör bulunamadı', 'Odanın sahibi cihaza ulaşılamıyor.', [
    ['Kodu kontrol et', 'Moderatörün ekranındaki 4 karakterle aynı mı?'],
    ['Moderatörün sayfası açık mı?', 'Telefonu kilitlendiyse ya da başka uygulamaya geçtiyse oda durur. Sayfayı öne alsın.'],
    ['Aynı Wi-Fi’a geçin', 'Olmuyorsa ikiniz de Wi-Fi’ı kapatıp mobil veriyi deneyin.']]],
  noserver: ['Eşleştirme sunucusu yanıt vermiyor', 'Telefonları buluşturan ücretsiz sunucuya bu ağdan ulaşılamıyor.', [
    ['Ağ değiştir', 'Okul, iş yeri ve yurt ağları bu sunucuyu engelleyebilir. Mobil veriyi dene.'],
    ['Biraz bekle', 'Deneme kendiliğinden sürüyor; ulaşınca bağlanırsın.'],
    ['Tek telefonla oynayın', '“Tek telefon” türü internetsiz de çalışır.']]],
  error: ['Bağlanılamadı', 'Bağlantı kurulurken bir sorun çıktı.', [
    ['Sayfayı yenile', 'Çoğu geçici sorun böyle düzelir.'],
    ['İnterneti kontrol et', 'Başka bir site açılıyor mu?'],
    ['Yeni link iste', 'Moderatörden QR kodunu ya da linki yeniden al.']]],
  full: ['Oda dolu', 'Bir odaya en fazla 24 kişi girebilir.', [
    ['Yer açılsın', 'Moderatör oyuncu listesinden ayrılan birini ✕ ile çıkarırsa girebilirsin.'],
    ['İkinci oda', 'Kalabalıksanız ikinci bir oda kurup iki grup oynayın.']]],
};
export function ConnectHelp({ kind, detail, children }) {
  const [title, why, steps] = HELP[kind] || HELP.error;
  return html`<div class="card connect-help">
    <h2>${title}</h2><p class="muted">${why}</p>
    ${detail && html`<${Banner} kind="bad">${detail}<//>`}
    <ol>${steps.map(([h, d]) => html`<li><b>${h}</b><span>${d}</span></li>`)}</ol>
    <div class="row gap wrap">${children}</div>
  </div>`;
}

// ---------- moderatör devri ----------
export function HandOverModal({ r, onClose }) {
  const [sent, setSent] = useState(null);
  const list = r.players.filter((p) => p.connected && p.id !== r.hostPid);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent('fail'), 9000);
    return () => clearTimeout(t);
  }, [sent]);
  return html`<${Modal} title="Odayı devret" onClose=${onClose}>
    <p>Oda, seçtiğin kişinin telefonuna taşınır. Oyun ve akşam skoru kaldığı yerden sürer; diğerleri birkaç saniyede kendiliğinden bağlanır.</p>
    ${r.hostPid ? html`<p class="muted">Sen de oyuncu olarak odada kalırsın.</p>` : html`<p class="muted">Bu ekran odadan ayrılır. Ekran oyunları devirden sonra oynanamaz.</p>`}
    ${sent === 'fail' && html`<${Banner} kind="bad">Telefon yanıt vermedi. Ekranı açık mı? Yeniden dene ya da başkasını seç.<//>`}
    ${sent && sent !== 'fail' ? html`<div class="center"><div class="spinner"></div><p>Devrediliyor…</p></div>`
      : list.length ? html`<div class="pgrid">${list.map((p) => html`<button class="pbtn" onClick=${() => confirm(tr(`Oda ${p.name} adlı oyuncunun telefonuna taşınsın mı?`)) && setSent(r.handOver(p.id) ? p.id : 'fail')}><${Face} id=${p.id} name=${p.name} /><span class="pname">${p.name}</span></button>`)}</div>`
        : html`<${Banner} kind="warn">Devredilecek bağlı oyuncu yok.<//>`}
  <//>`;
}
