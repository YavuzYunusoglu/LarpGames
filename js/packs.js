// Oyun setleri editörü: kendi kategorilerini, kelime paketlerini ve operasyon dosyalarını oluştur
import { html, useState } from './lib.js';
import { packsFor, savePack, deletePack, importPacks, exportPacks, PACK_TYPES } from './content/index.js';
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
  stock: { parse: parseStock, toText: stockToText, unit: 'oyun/film', min: 3, help: 'Her satır: <code>Oyun adı | Steam uygulama no (ya da görsel URL) | çıkış yılı | fiyat USD (ücretsizse 0) | olumlu inceleme % | Metacritic (yoksa -)</code>. Uygulama no, Steam sayfasının adresindeki sayıdır (store.steampowered.com/app/<b>620</b>/…). Film eklemek için 3 alan yeter: <code>Film adı | vizyon yılı | IMDb puanı</code>; istersen sona afiş görselinin adresini de ekleyebilirsin: <code>… | IMDb puanı | görsel URL</code>.', ph: 'Portal 2 | 620 | 2011 | 9.99 | 99 | 95' },
};
import { download } from './core/util.js';
import { Banner, Modal, TopBar, Icon } from './ui.js';

const count = (p) => (p.type === 'spy' ? `${p.items.length} mekân` : p.words ? `${p.words.kolay.length + p.words.orta.length + p.words.zor.length} kelime` : LINE_TYPES[p.type] ? `${p.items.length} ${LINE_TYPES[p.type].unit}` : `${(p.scenarios || []).length} senaryo`);
const TAB_NAMES = { spy: 'Casus', clue: 'Tek İpucu', agents: 'Ajanlar', fib: 'Yalancı', who: 'Kim Yazdı', draw: 'Çizgi', stock: 'Borsa', quip: 'Kapışma / Laf', herd: 'Sürü', scale: 'Dalga', mime: 'Sessiz Sinema', tabu: 'Tabu' };

export function PacksPage() {
  const [type, setType] = useState('spy');
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);
  const [imp, setImp] = useState(false);
  const [, setTick] = useState(0);
  const refresh = () => setTick((x) => x + 1);
  const packs = packsFor(type);

  if (edit) return html`<${Editor} pack=${edit} onDone=${() => { setEdit(null); refresh(); }} />`;

  return html`<div class="screen pack-library">
    <${TopBar} title="Oyun setlerim" />
    <div class="tabs wraptabs">${Object.entries(PACK_TYPES).map(([k, t]) => html`<button aria-pressed=${type === k} class=${type === k ? 'on' : ''} onClick=${() => setType(k)}><img class="tab-art" alt="" src=${`img/${k === 'scale' ? 'wave' : k}.webp`}/> ${TAB_NAMES[k]}</button>`)}</div>
    <p class="muted">${PACK_TYPES[type].name}. Kendi setlerin bu cihazda saklanır; dışa aktarıp başka cihaza ya da arkadaşına gönderebilirsin. Oda kuran cihazdaki setler oyunda kullanılır, oyuncuların ayrıca yüklemesi gerekmez.</p>
    <button class="btn primary block" onClick=${() => setEdit(blank(type))}><${Icon} name="plus"/> Yeni set oluştur</button>
    <div class="pack-list mt">
      ${packs.map((p) => html`<div class="pack-row">
        <span class="pe">${p.emoji || '📦'}</span>
        <div class="grow"><b>${p.name}</b><small class="muted">${count(p)}${p.builtin ? ' · hazır' : ' · senin'}</small></div>
        ${p.builtin
          ? html`<button class="btn xs ghost" aria-label=${p.name + " setini gör"} onClick=${() => setView(p)}>Gör</button>
                <button class="btn xs ghost" aria-label=${p.name + " setini kopyala"} onClick=${() => setEdit({ ...JSON.parse(JSON.stringify(p)), id: undefined, builtin: false, name: p.name + ' (kopya)' })}>Kopyala</button>`
          : html`<button class="btn xs ghost" aria-label=${p.name + " setini düzenle"} onClick=${() => setEdit(p)}>Düzenle</button>
                <button class="btn xs ghost" aria-label=${p.name + " setini indir"} onClick=${() => download(`${p.name}.larp.json`, JSON.stringify({ app: 'LarpGames', packs: [p] }, null, 2))}>⬇</button>
                <button class="btn xs danger" aria-label=${p.name + " setini sil"} onClick=${() => { if (confirm(`“${p.name}” silinsin mi? Geri alınamaz.`)) { deletePack(p.id); refresh(); } }}><${Icon} name="close" size=${15} /></button>`}
      </div>`)}
    </div>
    <div class="row gap mt wrap">
      <button class="btn ghost" onClick=${() => download('larp-setlerim.json', exportPacks())}>⬇ Tümünü dışa aktar</button>
      <button class="btn ghost" onClick=${() => setImp(true)}>⬆ İçe aktar</button>
    </div>
    ${imp && html`<${ImportModal} onClose=${() => { setImp(false); refresh(); }} />`}
    ${view && html`<${Modal} title=${`${view.emoji} ${view.name}`} onClose=${() => setView(null)}><pre class="pack-preview">${preview(view)}</pre><//>`}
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
        <input class="emoji-input" aria-label="Set simgesi" value=${p.emoji} maxlength="4" onInput=${(e) => setP({ ...p, emoji: e.target.value })} />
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
      setMsg(n ? `✓ ${n} set eklendi.` : 'Geçerli set bulunamadı.');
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
