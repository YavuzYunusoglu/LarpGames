// Oyun setleri editörü: kendi kategorilerini, kelime paketlerini ve operasyon dosyalarını oluştur
import { siteBase } from './net/index.js';
import { packSign, isSign } from './icons.js';
import { GameArt } from './art.js';
import { html, useState, useEffect } from './lib.js';
import { squeeze, unsqueeze, toB64, fromB64 } from './core/codec.js';
import { packsFor, savePack, deletePack, importPacks, exportPacks, readPack, PACK_TYPES } from './content/index.js';
import { parseSpyText, spyToText } from './content/spy.js';
import { splitWords } from './content/clue.js';
import { parseScenarios, scenariosToText, splitList } from './content/agents.js';
import { CARDS } from './games/agents.js';
import { parseFib, fibToText } from './content/fib.js';
import { parseLines } from './content/who.js';
import { parseStock, stockToText } from './content/stock.js';
import { parseScales, scalesToText } from './content/party.js';
import { parseTabu, tabuToText } from './content/tabu.js';

// Satır tabanlı set türleri (ekran oyunları)
const LINE_TYPES = {
  fib: { parse: parseFib, toText: fibToText, unit: 'soru', min: 3, help: 'Her satır: <code>Soru (boşluk ___ ile) | doğru cevap (alternatifler / ile) | ev yalanları (virgülle)</code>', ph: 'Ahtapotların tam ___ kalbi vardır. | üç/3 | iki, beş, sekiz' },
  who: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'soru', min: 2, help: 'Her satıra bir soru. <code>{isim}</code> yazarsan oyunda rastgele bir oyuncunun adı gelir.', ph: 'Bu gruptan kim ilk evlenir?\n{isim} bir süper kahraman olsa gücü ne olurdu?' },
  draw: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'cümle', min: 3, help: 'Her satıra çizilecek bir cümle.', ph: 'Bisiklet süren köpek\nPizza yiyen astronot' },
  quip: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'soru', min: 3, help: 'Her satıra bir absürt soru ya da boşluk. Kapışma Arenası ve Lafı Yapıştır birlikte kullanır.', ph: 'Ameliyatta cerrahtan asla duymak istemeyeceğin cümle' },
  herd: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'soru', min: 3, help: 'Her satıra herkesin aynı cevabı vermeye çalışacağı bir soru.', ph: 'Pizzaya asla konmaması gereken malzeme?' },
  scale: { parse: parseScales, toText: scalesToText, unit: 'skala', min: 3, help: 'Her satır: <code>Sol uç | Sağ uç</code>', ph: 'Soğuk | Sıcak' },
  tabu: { parse: parseTabu, toText: tabuToText, unit: 'kart', min: 5, help: 'Her satır: <code>Kelime: yasak1, yasak2, yasak3, yasak4, yasak5</code>', ph: 'Kedi: miyav, tüy, fare, evcil, pati' },
  city: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'kategori', min: 1, help: 'Her satıra bir kategori. Lobide tek tek seçilir.', ph: 'Süper kahraman\nTatlı\nAraba markası' },
  head: { parse: parseLines, toText: (a) => a.join('\n'), unit: 'kart', min: 5, help: 'Her satıra bir kart: kişi, yer, eşya, yiyecek…', ph: 'Bizim sınıf öğretmeni\nMahallenin kedisi\nHalı saha' },
  stock: { parse: parseStock, toText: stockToText, unit: 'oyun/film', min: 3, help: 'Her satır: <code>Oyun adı | Steam uygulama no (ya da görsel URL) | çıkış yılı | fiyat USD (ücretsizse 0) | olumlu inceleme % | Metacritic (yoksa -)</code>. Uygulama no, Steam sayfasının adresindeki sayıdır (store.steampowered.com/app/<b>620</b>/…). Film eklemek için 3 alan yeter: <code>Film adı | vizyon yılı | IMDb puanı</code>; istersen sona afiş görselinin adresini de ekleyebilirsin: <code>… | IMDb puanı | görsel URL</code>.', ph: 'Portal 2 | 620 | 2011 | 9.99 | 99 | 95' },
};
import { download } from './core/util.js';
import { Banner, Modal, TopBar, Icon, QR } from './ui.js';

const count = (p) => (p.type === 'spy' ? `${p.items.length} mekân` : p.words ? `${p.words.kolay.length + p.words.orta.length + p.words.zor.length} kelime` : LINE_TYPES[p.type] ? `${p.items.length} ${LINE_TYPES[p.type].unit}` : `${(p.scenarios || []).length} senaryo`);
const TAB_NAMES = { spy: 'Casus', clue: 'Tek İpucu', agents: 'Ajanlar', fib: 'Yalancı', who: 'Kim Yazdı', draw: 'Çizgi', stock: 'Borsa', quip: 'Kapışma / Laf', herd: 'Sürü', scale: 'Dalga', mime: 'Sessiz Sinema', tabu: 'Tabu', city: 'İsim Şehir', head: 'Alnımda' };

export function PacksPage() {
  const [type, setType] = useState('spy');
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);
  const [imp, setImp] = useState(false);
  const [share, setShare] = useState(null);
  const [, setTick] = useState(0);
  const refresh = () => setTick((x) => x + 1);
  const packs = packsFor(type, { all: true });

  if (edit) return html`<${Editor} pack=${edit} onDone=${() => { setEdit(null); refresh(); }} />`;

  return html`<div class="screen pack-library">
    <${TopBar} title="Oyun setlerim" />
    <div class="tabs wraptabs">${Object.entries(PACK_TYPES).map(([k, t]) => html`<button aria-pressed=${type === k} class=${type === k ? 'on' : ''} onClick=${() => setType(k)}><${GameArt} id=${k === 'scale' ? 'wave' : k} tab /> ${TAB_NAMES[k]}</button>`)}</div>
    <p class="muted">${PACK_TYPES[type].name}. Kendi setlerin bu cihazda saklanır; dışa aktarıp başka cihaza ya da arkadaşına gönderebilirsin. Oda kuran cihazdaki setler oyunda kullanılır, oyuncuların ayrıca yüklemesi gerekmez.</p>
    <button class="btn primary block" onClick=${() => setEdit(blank(type))}><${Icon} name="plus"/> Yeni set oluştur</button>
    <div class="pack-list mt">
      ${packs.map((p) => html`<div class="pack-row">
        <span class="pe">${packSign(p.emoji)}</span>
        <div class="grow"><b>${p.name}</b><small class="muted">${count(p)}${p.builtin ? ' · hazır' : ' · senin'}${p.adult ? ' · yetişkin' : ''}</small></div>
        ${p.builtin
          ? html`<button class="btn xs ghost" aria-label=${p.name + " setini gör"} onClick=${() => setView(p)}>Gör</button>
                <button class="btn xs ghost" aria-label=${p.name + " setini kopyala"} onClick=${() => setEdit({ ...JSON.parse(JSON.stringify(p)), id: undefined, builtin: false, name: p.name + ' (kopya)' })}>Kopyala</button>`
          : html`<button class="btn xs ghost" aria-label=${p.name + " setini düzenle"} onClick=${() => setEdit(p)}>Düzenle</button>
                <button class="btn xs ghost" aria-label=${p.name + " setini paylaş"} onClick=${() => setShare(p)}><${Icon} name="link" size=${15} /> Paylaş</button>
                <button class="btn xs ghost" aria-label=${p.name + " setini indir"} onClick=${() => download(`${p.name}.larp.json`, JSON.stringify({ app: 'LarpGames', packs: [p] }, null, 2))}>⬇</button>
                <button class="btn xs danger" aria-label=${p.name + " setini sil"} onClick=${() => { if (confirm(`“${p.name}” silinsin mi? Geri alınamaz.`)) { deletePack(p.id); refresh(); } }}><${Icon} name="close" size=${15} /></button>`}
      </div>`)}
    </div>
    <div class="row gap mt wrap">
      <button class="btn ghost" onClick=${() => download('larp-setlerim.json', exportPacks())}>⬇ Tümünü dışa aktar</button>
      <button class="btn ghost" onClick=${() => setImp(true)}>⬆ İçe aktar</button>
    </div>
    ${imp && html`<${ImportModal} onClose=${() => { setImp(false); refresh(); }} />`}
    ${share && html`<${ShareModal} pack=${share} onClose=${() => setShare(null)} />`}
    ${view && html`<${Modal} title=${view.name} onClose=${() => setView(null)}><pre class="pack-preview">${preview(view)}</pre><//>`}
  </div>`;
}

// Set linki: setin kendisi adresin # kısmında taşınır, hiçbir sunucuya yüklenmez
const QR_MAX = 1400; // daha uzunu telefon kamerasının okuyamayacağı kadar sık olur
const LINK_MAX = 12000; // mesajlaşma uygulamaları daha uzun linki kesebilir
export async function packLink(p) {
  const { id, builtin, ...rest } = p;
  return siteBase() + '#/set/' + toB64(await squeeze(rest));
}
function ShareModal({ pack, onClose }) {
  const [url, setUrl] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { packLink(pack).then(setUrl, (e) => setMsg(e.message)); }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setMsg('Link kopyalandı.'); } catch { setMsg('Kopyalanamadı. Dosya olarak indirip gönderebilirsin.'); }
  };
  const long = url && url.length > LINK_MAX;
  return html`<${Modal} title=${pack.name} onClose=${onClose}>
    <div class="stack center">
      ${!url && !msg && html`<div class="spinner"></div>`}
      ${url && !long && html`
        ${url.length <= QR_MAX ? html`<${QR} text=${url} size=${Math.min(320, innerWidth - 80)} level="L" label="Set için QR kodu" /><p class="muted">Arkadaşın kamerasıyla okutsun; set onun telefonuna eklenir.</p>`
          : html`<${Banner}>Bu set QR koda sığmayacak kadar büyük. Linki gönder.<//>`}
        <div class="row gap wrap center"><button class="btn primary" onClick=${copy}><${Icon} name="link" size=${17} /> Linki kopyala</button>
          ${navigator.share && html`<button class="btn" onClick=${() => navigator.share({ title: pack.name, url }).catch(() => {})}>Paylaş</button>`}</div>`}
      ${long && html`<${Banner} kind="warn">Bu set linkle gönderilemeyecek kadar büyük. ⬇ ile dosya olarak indirip gönder; arkadaşın “İçe aktar” ile eklesin.<//>`}
      ${msg && html`<p role="status">${msg}</p>`}
    </div>
  <//>`;
}
// Linki açan kişinin ekranı: önce gösterir, onaylayınca ekler
export function SharedPack({ data }) {
  const [p, setP] = useState(null);
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const c = readPack(await unsqueeze(fromB64(data)));
        c ? setP(c) : setErr('Linkteki set okunamadı.');
      } catch { setErr('Link bozuk ya da eksik kopyalanmış.'); }
    })();
  }, []);
  return html`<div class="screen"><${TopBar} title="Paylaşılan set" />
    ${err && html`<${Banner} kind="bad">${err} Göndereninden yeniden iste.<//>`}
    ${!p && !err && html`<div class="spinner"></div>`}
    ${p && html`<div class="card stack"><h2>${packSign(p.emoji)} ${p.name}</h2><p class="muted">${PACK_TYPES[p.type].name} · ${count(p)}${p.adult ? ' · yetişkin' : ''}</p>
      <pre class="pack-preview">${preview(p)}</pre>
      ${done ? html`<${Banner} kind="good">✓ Setlerine eklendi. Lobide oyun ayarlarından seçebilirsin.<//><a class="btn primary block" href="#/packs">Setlerime git</a>`
        : html`<button class="btn primary block big" onClick=${() => { savePack(p); setDone(true); }}>Setlerime ekle</button><a class="btn ghost block" href="#/">Vazgeç</a>`}</div>`}
  </div>`;
}

function preview(p) {
  if (LINE_TYPES[p.type]) return LINE_TYPES[p.type].toText(p.items);
  if (p.type === 'spy') return spyToText(p.items);
  if (p.words) return `KOLAY:\n${p.words.kolay.join(', ')}\n\nORTA:\n${p.words.orta.join(', ')}\n\nZOR:\n${p.words.zor.join(', ')}`;
  return scenariosToText(p.scenarios || []) + '\n\n' + Object.entries(p.flavors || {}).map(([k, v]) => `${CARDS[k] ? CARDS[k].name : k}: ${v.join(', ')}`).join('\n');
}

function blank(type) {
  if (LINE_TYPES[type]) return { type, name: '', emoji: PACK_TYPES[type].emoji, items: [] };
  if (type === 'spy') return { type, name: '', emoji: '📍', desc: '', items: [] };
  if (type === 'clue' || type === 'mime') return { type, name: '', emoji: type === 'mime' ? '🎭' : '💡', words: { kolay: [], orta: [], zor: [] } };
  return { type, name: '', emoji: '🗂️', scenarios: [], flavors: {} };
}

const packMarks = [
  ['📦', 'Kutu'], ['🎲', 'Zar'], ['🎮', 'Oyun kumandası'], ['💡', 'Ampul'],
  ['🧿', 'Nazar boncuğu'], ['🎬','Klaket'], ['🏆','Kupa'], ['🎭','Maske'],
  ['📍','Konum'], ['🌲','Çam ağacı'], ['🗺','Harita'], ['📚','Kitap'],
  ['⚽','Futbol topu'], ['🎨','Palet'], ['💬','Sohbet'], ['🐾','Pati'],
  ['🧙','Büyücü'], ['🕶','Gözlük'], ['🌙','Ay'], ['✨','Parıltı']
];

function PackMark({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [initials, setInitials] = useState(!isSign(value) && packSign(value) === value ? value : '');
  const choose = mark => { onChange(mark); setOpen(false); };
  return html`<button type="button" class="icon-btn pack-mark" title="Set simgesi" aria-label="Set simgesi" aria-haspopup="dialog" onClick=${() => setOpen(true)}>${packSign(value)}</button>
    ${open && html`<${Modal} title="Set simgesi" onClose=${() => setOpen(false)}>
      <div class="pack-marks">${packMarks.map(([mark, label]) => html`<button type="button" title=${label} aria-label=${label} class="icon-btn pack-mark"
        aria-pressed=${mark === value} onClick=${() => choose(mark)}>${mark}</button>`)}</div>
      <div class="row gap mt"><input class="grow" aria-label="Kısa metin" placeholder="Kısa metin" maxlength="4" value=${initials}
        onInput=${e => setInitials(e.target.value)} />
        <button class="btn primary" disabled=${!initials.trim() || packSign(initials.trim()) !== initials.trim()} onClick=${() => choose(initials.trim())}>Tamam</button></div>
    <//>`}`;
}

function Editor({ pack, onDone }) {
  const [p, setP] = useState(pack);
  const [spyText, setSpyText] = useState(pack.type === 'spy' ? spyToText(pack.items) : '');
  const [words, setWords] = useState(pack.words ? { kolay: pack.words.kolay.join(', '), orta: pack.words.orta.join(', '), zor: pack.words.zor.join(', ') } : null);
  const [scen, setScen] = useState(pack.type === 'agents' ? scenariosToText(pack.scenarios || []) : '');
  const [fl, setFl] = useState(pack.type === 'agents' ? Object.fromEntries(Object.keys(CARDS).map((k) => [k, ((pack.flavors || {})[k] || []).join(', ')])) : null);
  const [err, setErr] = useState(null);
  const LT = LINE_TYPES[pack.type];
  const [lines, setLines] = useState(LT ? LT.toText(pack.items) : '');

  const save = () => {
    if (!p.name.trim()) return setErr('Sete bir ad ver.');
    let out = { ...p, name: p.name.trim() };
    if (LT) {
      out.items = LT.parse(lines);
      if (out.items.length < LT.min) return setErr(`En az ${LT.min} geçerli ${LT.unit} gerekli. Biçimi kontrol et.`);
    } else if (p.type === 'spy') {
      out.items = parseSpyText(spyText);
      if (out.items.length < 2) return setErr('En az 2 mekân yaz. Her satır: “Mekân: rol, rol, rol”');
    } else if (p.words) {
      out.words = { kolay: splitWords(words.kolay), orta: splitWords(words.orta), zor: splitWords(words.zor) };
      const n = out.words.kolay.length + out.words.orta.length + out.words.zor.length;
      if (n < 5) return setErr('En az 5 kelime ekle.');
    } else {
      out.scenarios = parseScenarios(scen);
      out.flavors = Object.fromEntries(Object.entries(fl).map(([k, v]) => [k, splitList(v)]).filter(([, v]) => v.length));
      if (!out.scenarios.length && !Object.keys(out.flavors).length) return setErr('En az bir senaryo ya da kart ismi ekle.');
    }
    savePack(out);
    onDone();
  };

  const n = p.type === 'spy' ? parseSpyText(spyText).length : null;
  return html`<div class="screen">
    <${TopBar} onBack=${onDone} title=${pack.id ? 'Seti düzenle' : 'Yeni set'} />
    <div class="card stack">
      <div class="row gap-s">
        <${PackMark} value=${p.emoji} onChange=${emoji => setP({ ...p, emoji })} />
        <input class="grow" aria-label="Set adı" placeholder="Set adı (ör. Bizim Ofis)" value=${p.name} onInput=${(e) => setP({ ...p, name: e.target.value })} />
      </div>
      ${LT && html`
        <label>İçerik <small>${LT.parse(lines).length} geçerli ${LT.unit}</small></label>
        <small class="muted" dangerouslySetInnerHTML=${{ __html: LT.help }}></small>
        <textarea aria-label="İçerik" rows="14" placeholder=${LT.ph} value=${lines} onInput=${(e) => setLines(e.target.value)}></textarea>`}
      ${p.type === 'spy' && html`
        <input aria-label="Kısa açıklama" placeholder="Kısa açıklama (isteğe bağlı)" value=${p.desc || ''} onInput=${(e) => setP({ ...p, desc: e.target.value })} />
        <label>Mekânlar ve roller <small>${n} mekân</small></label>
        <small class="muted">Her satıra bir mekân: <code>Mekân: rol, rol, rol</code> — 6-8 rol idealdir. Rol yazmazsan herkes “Ziyaretçi” olur.</small>
        <textarea aria-label="Mekânlar ve roller" rows="14" placeholder=${'Bizim ofis: Patron, Stajyer, Muhasebeci, Çaycı, IT’ci, Satışçı\nDedemin bahçesi: Dede, Torun, Komşu, Kedi, Bahçıvan, Misafir'} value=${spyText} onInput=${(e) => setSpyText(e.target.value)}></textarea>`}
      ${p.words && html`
        <small class="muted">Kelimeleri virgülle ya da satır satır yaz. Zorluk seviyeleri oyunda seçilebilir.</small>
        ${['kolay', 'orta', 'zor'].map((lv) => html`<label>${lv[0].toUpperCase() + lv.slice(1)} <small>${splitWords(words[lv]).length} kelime</small></label>
          <textarea aria-label=${lv} rows="5" value=${words[lv]} onInput=${(e) => setWords({ ...words, [lv]: e.target.value })}></textarea>`)}`}
      ${p.type === 'agents' && html`
        <label>Senaryolar <small>${parseScenarios(scen).length}</small></label>
        <small class="muted">Her satıra: <code>Başlık | Açıklama</code></small>
        <textarea aria-label="Senaryolar" rows="8" value=${scen} onInput=${(e) => setScen(e.target.value)} placeholder="Bizim Ev | Ev partisinde buzdolabındaki son pastayı kim yiyecek?"></textarea>
        <label>Kart isimleri <small>(isteğe bağlı, virgülle)</small></label>
        ${Object.entries(CARDS).map(([k, c]) => html`<div class="field-inline"><span>${c.icon} ${c.name}</span>
          <input aria-label=${c.name} value=${fl[k]} onInput=${(e) => setFl({ ...fl, [k]: e.target.value })} placeholder="ör. Mutfak Sorgusu, Buzdolabı Kamerası" /></div>`)}`}
      <label class="check"><input type="checkbox" checked=${!!p.adult} onChange=${(e) => setP({ ...p, adult: e.target.checked || undefined })} /> <span>Yetişkinlere özel <small>Aile modunda bu set hiç çıkmaz</small></span></label>
      ${err && html`<${Banner} kind="bad">${err}<//>`}
      <button class="btn primary block big" onClick=${save}>Kaydet</button>
    </div>
  </div>`;
}

function ImportModal({ onClose }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState(null);
  const run = (t) => {
    try {
      const n = importPacks(t);
      setMsg(n ? `✓ ${n} set eklendi.` : 'Geçerli set bulunamadı: içerik boş ya da biçimi hatalı.');
    } catch (e) {
      setMsg('Dosya okunamadı: ' + e.message);
    }
  };
  return html`<${Modal} title="Set içe aktar" onClose=${onClose}>
    <div class="stack">
      <input aria-label="Set dosyası" type="file" accept=".json,application/json" onChange=${(e) => { const f = e.target.files[0]; if (f) f.text().then(run); }} />
      <small class="muted">ya da JSON metnini yapıştır:</small>
      <textarea aria-label="JSON metni" rows="6" value=${text} onInput=${(e) => setText(e.target.value)}></textarea>
      <button class="btn primary" onClick=${() => run(text)}>İçe aktar</button>
      ${msg && html`<${Banner}>${msg}<//>`}
    </div>
  <//>`;
}
