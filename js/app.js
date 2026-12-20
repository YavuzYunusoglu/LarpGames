import { html, render, useState, useEffect, useReducer } from './lib.js';
import { GAMES, PHONE_GAMES, SCREEN_GAMES, getGame } from './games/index.js';
import { Room } from './core/room.js';
import { Client } from './core/client.js';
import { store, keepAwake } from './core/util.js';
import { getFbConfig, joinUrl } from './net/index.js';
import { Icon, TopBar, QR, NetStatus, SettingsForm, Rules, Modal, Banner } from './ui.js';
import { PacksPage } from './packs.js';
import { SettingsPage } from './settings.js';

// ---------- küresel durum ----------
let room = null; // moderatörün odası (çok telefon) — bu cihaz sunucu
let localRoom = null; // tek telefon odası
let client = null; // oyuncu bağlantısı

function useSub(obj) {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => (obj ? obj.subscribe(force) : undefined), [obj]);
}

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, q: new URLSearchParams(query || '') };
}
const go = (h) => (location.hash = h);

// ---------- uygulama ----------
function App() {
  const [route, setRoute] = useState(parseHash());
  useEffect(() => {
    const f = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const [p0, p1] = route.parts;
  switch (p0) {
    case 'host': return html`<${HostSetup} />`;
    case 'room': return html`<${HostRoomPage} />`;
    case 'j': return html`<${JoinPage} code=${(p1 || '').toUpperCase()} net=${route.q.get('n') || 'p2p'} />`;
    case 'play': return html`<${ClientPage} />`;
    case 'local': return html`<${LocalPage} />`;
    case 'packs': return html`<${PacksPage} />`;
    case 'settings': return html`<${SettingsPage} />`;
    default: return html`<${Home} />`;
  }
}

// ---------- ana sayfa ----------
function Home() {
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [rules, setRules] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const savedHost = Room.saved('net');
  // Ana sayfaya hızlı dönüşte diske yazılmayı bekleyen oda daha güncel.
  const savedLocal = localRoom || Room.saved('local');
  const newLocalGame = () => {
    if (!confirm('Yarım kalan oyun bitsin mi? Oyuncular, ayarlar ve kart geçmişi korunacak.')) return;
    localRoom ||= Room.restore('local');
    localRoom?.endGame();
    go('#/local');
  };
  const savedClient = Client.saved();
  const games = filter === 'screen' ? SCREEN_GAMES : filter === 'phone' ? PHONE_GAMES : GAMES;
  const fold = text => text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i');
  const search = fold(query.trim());
  const visible = games.filter(g => fold(g.name).includes(search));
  return html`<div class="home">
    <header class="mast">
      <div class="home-width">
        <a href="#/" class="brand" aria-label="Larp Games ana sayfa">
          <img src="img/mask.png" width="42" height="42" alt="" />
          <span>LARP <em>GAMES</em></span>
        </a>
        <nav aria-label="Ana menü">
          <a class="nav-current" href="#/" aria-current="page" onClick=${e => {
            e.preventDefault();
            document.getElementById('catalog').focus({ preventScroll: true });
            document.getElementById('catalog').scrollIntoView();
          }}><${Icon} name="game" /> Oyunlar</a>
          <a href="#/packs" aria-label="Oyun setlerim" title="Oyun setlerim"><${Icon} name="layers" /> <span>Oyun setlerim</span></a>
        </nav>
        <a class="nav-settings" href="#/settings" aria-label="Ayarlar" title="Ayarlar"><${Icon} name="settings" /> <span>Ayarlar</span></a>
      </div>
    </header>
    <main class="home-width">
      <section class="hero">
        <img class="night" src="img/night.webp" fetchpriority="high" alt="" />
        <div class="sparks" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => html`<i style=${`left:${(i * 37) % 98}%;bottom:${(i * 23) % 65}%;animation-delay:-${i * .67}s;animation-duration:${4 + i % 5}s`}></i>`)}</div>
        <div class="hero-copy">
          <h1>Oyun gecesi<br/><em>başlasın!</em></h1>
          <p>Gizli roller, kelime oyunları ve bolca blöf.</p>
          <div class="actions">
            <a class="btn primary" href="#/host"><${Icon} name="plus" /> Oda kur</a>
            <button class="btn" onClick=${() => setJoining(true)}><${Icon} name="join" /> Odaya katıl</button>
            <a class="btn" href="#/local"><${Icon} name="phone" /> ${savedLocal?.game ? 'Tek telefonda devam' : 'Tek telefon'}</a>
          </div>
        </div>
      </section>

      ${(savedHost || savedClient || (savedLocal && savedLocal.game)) && html`<div class="stack saved-games">
      ${savedHost && html`<div class="resume"><span>Açık odan var: <b>${savedHost.code}</b></span>
        <div class="row gap-s"><a class="btn xs primary" href="#/room">Devam</a><button class="btn xs ghost" onClick=${() => { Room.clearSaved('net'); go('#/'); location.reload(); }}>Kapat</button></div></div>`}
      ${savedClient && html`<div class="resume"><span><b>${savedClient.code}</b> odasına geri dön (${savedClient.name})</span>
        <div class="row gap-s"><a class="btn xs primary" href=${`#/j/${savedClient.code}?n=${savedClient.net}`}>Bağlan</a><button class="btn xs ghost" onClick=${() => { Client.forget(); location.reload(); }}>Unut</button></div></div>`}
      ${savedLocal?.game && html`<div class="resume">
        <span>Tek telefonda yarım kalan oyun · <b>${getGame(savedLocal.game.id).name}</b></span>
        <div class="row gap-s"><a class="btn xs primary" href="#/local">Devam</a>
          <button class="btn xs ghost" onClick=${newLocalGame}>Yeni oyun</button></div>
      </div>`}
    </div>`}
      <section id="catalog" tabindex="-1" aria-label="Oyun kataloğu">
        <div class="catalog-head">
          <h2>Oyunlar <small aria-live="polite">${visible.length}</small></h2>
          <div class="filters" role="group" aria-label="Oyun türü">
            ${[['all', 'grid', 'Tümü'], ['phone', 'phone', 'Telefon'], ['screen', 'screen', 'Ekran']].map(([k, icon, label]) => html`<button
              aria-pressed=${filter === k} onClick=${() => setFilter(k)}><${Icon} name=${icon} size=${16} />${label}</button>`)}
          </div>
          <label class="game-search"><${Icon} name="search" size=${18} />
            <input type="search" aria-label="Oyun ara" placeholder="Oyun ara" value=${query} onInput=${e => setQuery(e.target.value)} />
          </label>
        </div>
        ${filter === 'screen' && html`<p class="catalog-tip">Bu oyunlarda odayı bir bilgisayar veya TV üzerinden kurmalısın.</p>`}
        ${filter === 'phone' && html`<p class="catalog-tip">Herkes kendi telefonundan katılabilir. Kartında tek telefon simgesi olan oyunlarda bir telefonu sırayla kullanabilirsiniz.</p>`}
        <div class="games" key=${filter}>${visible.map((g, i) => html`<${GameCard} key=${g.id} g=${g} onRules=${setRules} index=${i} />`)}</div>
        ${!visible.length && html`<div class="empty-games" role="status"><p>Bu aramaya uygun oyun bulunamadı.</p>
          <button class="btn ghost" onClick=${() => { setQuery(''); setFilter('all'); }}>Tüm oyunları göster</button></div>`}
      </section>
    </main>
    ${joining && html`<${Modal} title="Odaya katıl" onClose=${() => setJoining(false)}>
      <form class="stack join-form" onSubmit=${e => { e.preventDefault(); if (code.trim().length >= 4) go(`#/j/${code.trim().toUpperCase()}`); }}>
        <label for="code">4 karakterli oda kodunu gir</label>
        <input id="code" class="big-input" placeholder="KOD" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus required pattern="[A-Z0-9]{4}" value=${code} onInput=${e => setCode(e.target.value.toUpperCase())} />
        <button class="btn primary big" type="submit" disabled=${code.trim().length < 4}>Katıl <${Icon} name="arrow" /></button>
      </form>
    <//>`}
    ${rules && html`<${Modal} title=${rules.name} onClose=${() => setRules(null)}><${Rules} game=${rules} /><//>`}
  </div>`;
}

function GameCard({ g, onRules, index }) {
  const mode = g.screen ? 'Ortak ekran' : g.noLocal ? 'Ayrı telefonlar' : 'Tek telefonla da oynanır';
  return html`<button class="game-card" style=${`--order:${index % 5}`} onClick=${() => onRules(g)}
      aria-haspopup="dialog" aria-label=${`${g.name}, ${g.min}–${g.max} oyuncu. ${mode}. Kurallar`}>
    <img src=${`img/${g.id}.webp`} alt="" loading=${index < 5 ? 'eager' : 'lazy'} />
    <span class="device" title=${mode}><${Icon} name=${g.screen ? 'screen' : g.noLocal ? 'users' : 'phone'} size=${16} /></span>
    <span class="game-copy"><b>${g.name}</b><small><${Icon} name="users" size=${15} /> ${g.min}–${g.max} oyuncu</small></span>
    <span class="rule-icon"><${Icon} name="info" size=${19} /></span>
  </button>`;
}

// ---------- oda kurma ----------
function HostSetup() {
  const [device, setDevice] = useState(store.get('larrp.hostDevice', null));
  const [name, setName] = useState(store.get('larrp.name', ''));
  const fb = !!getFbConfig();
  const [net, setNet] = useState(store.get('larrp.net', 'p2p') === 'fb' && fb ? 'fb' : 'p2p');
  const existing = Room.saved('net');

  const create = () => {
    if (device === 'player' && !name.trim()) return alert('Adını yaz.');
    store.set('larrp.hostDevice', device);
    store.set('larrp.net', net);
    if (name.trim()) store.set('larrp.name', name.trim());
    if (room) room.close();
    Room.clearSaved('net');
    room = new Room({ mode: 'net', origin: 'net', hostMode: device === 'player' ? 'player' : 'screen', net });
    if (device === 'player') room.setHostPlayer(name);
    room.save();
    room.goOnline();
    go('#/room');
  };

  return html`<div class="screen host-setup">
    <${TopBar} title="Oda kur" />
    ${existing && html`<${Banner} kind="warn">Zaten açık bir odan var (${existing.code}). <a href="#/room">Ona dön</a> ya da yenisini kur (eskisi kapanır).<//>`}
    <h2>Hangi cihazdan yöneteceksin?</h2>
    <div class="choice">
      <button aria-pressed=${device === 'screen'} class=${`choice-card ${device === 'screen' ? 'on' : ''}`} onClick=${() => setDevice('screen')}>
        <span class="ci"><${Icon} name="screen" size=${26} /></span><b>Bilgisayar / TV</b>
        <small>QR kodu, süre ve oylar ortak ekranda görünür. Bu cihaz oyuncu sayılmaz. Ekran oyunlarını da açabilirsin.</small>
      </button>
      <button aria-pressed=${device === 'player'} class=${`choice-card ${device === 'player' ? 'on' : ''}`} onClick=${() => setDevice('player')}>
        <span class="ci"><${Icon} name="phone" size=${26} /></span><b>Telefon</b>
        <small>Bu telefondan hem oyuna katılır hem de odayı yönetirsin.</small>
      </button>
    </div>
    ${device === 'player' && html`<div class="field"><label for="host-name">Adın</label><input id="host-name" value=${name} maxlength="18" onInput=${(e) => setName(e.target.value)} placeholder="Adın" /></div>`}

    ${device && html`
      <h2>Bağlantı yöntemi</h2>
      <div class="choice">
        <button aria-pressed=${net === 'p2p'} class=${`choice-card ${net === 'p2p' ? 'on' : ''}`} onClick=${() => setNet('p2p')}>
          <span class="ci"><${Icon} name="bolt" size=${26} /></span><b>Doğrudan (P2P)</b>
          <small>Telefonlar doğrudan bu cihaza bağlanır. Aynı Wi-Fi ağında daha iyi çalışır.</small>
        </button>
        <button aria-pressed=${net === 'fb'} class=${`choice-card ${net === 'fb' ? 'on' : ''}`} disabled=${!fb} onClick=${() => setNet('fb')}>
          <span class="ci"><${Icon} name="cloud" size=${26} /></span><b>Bulut (Firebase)</b>
          <small>${fb ? 'Her ağda çalışır (mobil veri dahil).' : 'Ayarlar’dan etkinleştirebilirsin.'}</small>
        </button>
      </div>
      ${!fb && html`<a class="setup-link" href="#/settings">Bulut bağlantısını ayarla</a>`}
      <button class="btn primary block big" onClick=${create}>Odayı aç <${Icon} name="arrow" /></button>
      <p class="muted center">Bağlantıda sorun olursa oyun sırasında tek tuşla “Tek telefon” moduna geçebilirsin.</p>`}
  </div>`;
}

// ---------- moderatör odası ----------
function HostRoomPage() {
  if (!room) {
    room = Room.restore('net');
    if (room) room.goOnline();
  }
  useSub(room);
  const [tab, setTab] = useState(null);
  const playing = !!(room && room.game);
  useEffect(() => setTab(null), [playing]); // oyun başlayınca/bitince varsayılan sekmeye dön
  if (!room) {
    setTimeout(() => go('#/host'), 0);
    return null;
  }
  const r = room;
  const G = r.G;
  const inGame = !!r.game;
  const closeRoom = () => {
    if (!confirm('Oda kapatılsın mı? Herkesin bağlantısı kopar.')) return;
    r.close();
    room = null;
    go('#/');
  };
  const right = html`<${NetStatus} status=${r.status} detail=${r.statusDetail} />`;

  // Tek telefon moduna geçildiyse
  if (inGame && r.mode === 'local') {
    return html`<div class="screen">
      <${TopBar} title=${`${G.emoji} ${G.name} · Tek telefon`} right=${right} />
      <${Banner} kind="warn">Tek telefon modundasın. <button class="btn xs ghost" onClick=${() => { r.mode = 'net'; r.changed(); }}>Çok telefona dön</button><//>
      <${LocalPlay} r=${r} footer=${html`<${GameMenu} r=${r} />`} />
    </div>`;
  }

  if (r.hostMode === 'screen') {
    return html`<div class="screen wide" style=${`--gc:${(inGame ? G : getGame(r.gameId)).color}`}>
      <${TopBar} title=${`Oda ${r.code}`} right=${html`${right}<button class="btn xs ghost" onClick=${closeRoom}>Kapat</button>`} />
      <div class="host-grid">
        <main>
          ${inGame
            ? html`<div class="game-head"><h2>${G.emoji} ${G.name}</h2></div>
                <${G.TableScreen} v=${r.tableView()} act=${(a) => r.act('host', a)} local=${false} />`
            : html`<${LobbyPanel} r=${r} />`}
        </main>
        <aside class="stack">
          <${JoinPanel} r=${r} small=${inGame} />
          <${PlayersPanel} r=${r} />
          ${inGame && html`<${GameMenu} r=${r} />`}
        </aside>
      </div>
    </div>`;
  }

  // telefon moderatör + oyuncu
  const myView = r.viewFor(r.hostPid);
  const tabs = inGame ? [['me', '🎴 Ben'], ['table', '🧭 Masa'], ['room', '👥 Oda']] : [['room', '👥 Oda'], ['me', '🎮 Oyun']];
  const cur = tabs.some(([k]) => k === tab) ? tab : inGame ? 'me' : 'room';
  return html`<div class="screen" style=${`--gc:${(inGame ? G : getGame(r.gameId)).color}`}>
    <${TopBar} title=${`Oda ${r.code}`} right=${html`${right}<button class="btn xs ghost" onClick=${closeRoom}>Kapat</button>`} />
    <div class="tabs">${tabs.map(([k, l]) => html`<button aria-pressed=${cur === k} class=${cur === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>
    ${!inGame && cur === 'room' && html`<${JoinPanel} r=${r} /><${PlayersPanel} r=${r} />`}
    ${!inGame && cur === 'me' && html`<${LobbyPanel} r=${r} />`}
    ${inGame && cur === 'me' && html`
      <${G.PlayerScreen} v=${{ ...myView.g, me: r.hostPid }} act=${(a) => r.act(r.hostPid, a)} />
      <button class="btn ghost block mt" onClick=${() => setTab('table')}>🧭 Moderatör kontrolleri (Masa)</button>`}
    ${inGame && cur === 'table' && html`<${G.TableScreen} v=${r.tableView()} act=${(a) => r.act('host', a)} local=${false} />`}
    ${inGame && cur === 'room' && html`<${JoinPanel} r=${r} small /><${PlayersPanel} r=${r} /><${GameMenu} r=${r} />`}
  </div>`;
}

function GameMenu({ r }) {
  return html`<div class="card">
    <h3>Oyun yönetimi</h3>
    <div class="stack-s">
      ${r.origin === 'net' && r.mode === 'net' && !r.G.noLocal && html`<button class="btn ghost block" onClick=${() => {
        if (confirm('Tek telefon moduna geçilsin mi? Oyun kaldığı yerden bu cihazda elden ele devam eder.')) { r.mode = 'local'; r.changed(); }
      }}>📱 Tek telefona geç (bağlantı sorunu için)</button>`}
      <button class="btn danger block" onClick=${() => confirm('Oyun bitirilip lobiye dönülsün mü?') && r.endGame()}>⏹ Oyunu bitir, lobiye dön</button>
    </div>
  </div>`;
}

function JoinPanel({ r, small }) {
  const url = joinUrl(r.code, r.net);
  const [copied, setCopied] = useState(false);
  const [big, setBig] = useState(false);
  const qrSize = small ? 140 : r.hostMode === 'screen' ? 300 : 220;
  return html`<div class="card join-panel">
    <div class="center">
      <button class="qr-zoom" aria-label="QR kodunu büyüt" onClick=${() => setBig(true)}><${QR} text=${url} size=${qrSize} /></button>
      <div class="room-code">${r.code}</div>
      <small class="muted">Kamerayla QR'ı okut ya da siteye girip kodu yaz</small>
      <div class="row gap-s center mt">
        <button class="btn xs ghost" onClick=${() => { navigator.clipboard && navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><${Icon} name=${copied ? "check" : "link"} size=${16} /> ${copied ? "Kopyalandı" : "Linki kopyala"}</button>
        ${navigator.share && html`<button class="btn xs ghost" onClick=${() => navigator.share({ title: 'Larp Games', text: `Odaya katıl: ${r.code}`, url }).catch(() => {})}>Paylaş</button>`}
      </div>
    </div>
    ${big && html`<${Modal} title=${"Oda " + r.code} onClose=${() => setBig(false)}><div class="qr-full"><${QR} text=${url} size=${Math.max(160, Math.min(innerWidth - 80, innerHeight * 0.9 - 200))} /><div class="room-code">${r.code}</div></div><//>`}
  </div>`;
}

function PlayersPanel({ r, local }) {
  const [name, setName] = useState('');
  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    r.addLocalPlayer(name);
    store.set('larrp.localNames', r.players.map((p) => p.name));
    setName('');
  };
  const count = r.players.length;
  return html`<div class="card">
    <h3><${Icon} name="users" /> Oyuncular <small>(${count})</small></h3>
    ${!count && html`<p class="muted">${local ? 'Oyuncu ekle.' : 'Henüz kimse katılmadı. QR’ı okutsunlar.'}</p>`}
    <div class="plist">
      ${r.players.map((p, i) => html`<div class=${`prow ${p.connected || local ? '' : 'off'}`}>
        ${!local && html`<i class=${`dot ${p.connected ? 'on' : ''}`}></i>`}
        <span class="pname">${p.name}${p.id === r.hostPid ? ' 👑' : ''}${p.id === r.modPid ? html` <small class="tag">⭐ moderatör</small>` : ''}${r.game && !r.inGame(p.id) ? html` <small class="muted">(izleyici)</small>` : ''}</span>
        <span class="pact">
          ${!local && p.id !== r.hostPid && html`<button class="icon-btn" aria-label=${p.name + (r.modPid === p.id ? " için moderatörlüğü kaldır" : " adlı oyuncuyu moderatör yap")} title=${r.modPid === p.id ? 'Moderatörlüğü al' : 'Moderatör yap: ayarları yapar, oyunu başlatır, turları geçer'} onClick=${() => r.setMod(p.id)}>${r.modPid === p.id ? '⭐' : '☆'}</button>`}
          <button class="icon-btn" title="Yukarı" aria-label=${p.name + " adlı oyuncuyu yukarı taşı"} disabled=${i === 0} onClick=${() => r.move(p.id, -1)}>↑</button>
          <button class="icon-btn" title="Yeniden adlandır" aria-label=${p.name + " adını değiştir"} onClick=${() => { const n = prompt('Yeni ad', p.name); if (n) r.rename(p.id, n); }}>✎</button>
          ${p.id !== r.hostPid && html`<button class="icon-btn" title="Çıkar" aria-label=${p.name + " adlı oyuncuyu çıkar"} onClick=${() => confirm(`${p.name} çıkarılsın mı?`) && (r.kick(p.id), local && store.set('larrp.localNames', r.players.map((x) => x.name)))}>✕</button>`}
        </span>
      </div>`)}
    </div>
    ${!local && count > 0 && html`<small class="muted">☆ ile bir oyuncuyu moderatör yapabilirsin: kendi telefonundan ayarları değiştirir, oyunu başlatır ve turları geçer.</small>`}
    ${local && html`<form class="row gap-s mt" onSubmit=${add}><input aria-label="Oyuncu adı" placeholder="Oyuncu adı" maxlength="18" value=${name} onInput=${(e) => setName(e.target.value)} /><button class="btn primary" type="submit"><${Icon} name="plus" size=${17} /> Ekle</button></form>`}
    ${!local && r.status !== 'online' && r.status !== 'connecting' && html`<${Banner} kind="warn">Bağlantı sorunu varsa: aynı Wi-Fi'a bağlanın veya Ayarlar'dan Firebase'i kurun. Tek telefon modu her zaman çalışır.<//>`}
  </div>`;
}

function LobbyPanel({ r, local }) {
  const [err, setErr] = useState(null);
  const start = () => {
    const off = !local ? r.players.filter((p) => !p.connected && p.id !== r.hostPid) : [];
    if (off.length && !confirm(`${off.map((p) => p.name).join(', ')} bağlı değil (düşmüş olabilir). Onlar olmadan başlatılsın mı?`)) return;
    const e = r.start();
    setErr(e);
    if (!e) window.scrollTo(0, 0);
  };
  return html`<${LobbyCore}
    gameId=${r.gameId} settings=${r.settingsFor()} players=${r.activePlayers().map(({ id, name }) => ({ id, name }))}
    local=${local} screenOk=${r.origin !== 'local' && r.hostMode === 'screen'} err=${err}
    onSelect=${(id) => { r.selectGame(id); setErr(null); }} onSettings=${(p) => r.setSettings(p)} onStart=${start}
    offNote=${!local && r.players.some((p) => !p.connected && p.id !== r.hostPid)} />`;
}

// Lobi: oyun seçimi + ayarlar + başlat. Hem moderatör cihazında hem moderatör oyuncunun telefonunda kullanılır.
function LobbyCore({ gameId, settings, players, local, screenOk, err, onSelect, onSettings, onStart, offNote }) {
  const [rules, setRules] = useState(false);
  const G = getGame(gameId);
  const n = players.length;
  const pickBtn = (g, off) => html`<button aria-pressed=${gameId === g.id} class=${`gp ${gameId === g.id ? 'on' : ''} ${off ? 'locked' : ''}`} style=${`--gc:${g.color}`}
    title=${off ? 'Bu oyun için odayı bilgisayar/TV moderatörle kur' : ''}
    onClick=${() => onSelect(g.id)}>
    <img src=${`img/${g.id}.webp`} alt="" /><b>${g.name}</b><small>${off ? '🔒 ekran gerekir' : `${g.min}–${g.max} kişi`}</small>
  </button>`;
  return html`<div class="stack">
    <div class="card">
      <h3><${Icon} name="game" /> Oyun seç</h3>
      <small class="muted">Telefon oyunları</small>
      <div class="game-pick">${PHONE_GAMES.filter((g) => !(local && g.noLocal)).map((g) => pickBtn(g, false))}</div>
      ${!local && html`<small class="muted">Ekran oyunları${screenOk ? '' : ' — sadece bilgisayar/TV moderatörle'}</small>
      <div class="game-pick">${SCREEN_GAMES.map((g) => pickBtn(g, !screenOk))}</div>`}
      <p class="muted">${G.tagline} <button class="btn xs ghost" onClick=${() => setRules(true)}>Kurallar</button></p>
    </div>
    <div class="card">
      <h3><${Icon} name="settings" /> ${G.name} ayarları</h3>
      <${SettingsForm} game=${G} settings=${settings} nPlayers=${n} players=${players} onChange=${onSettings} />
    </div>
    ${err && html`<${Banner} kind="bad">${err}<//>`}
    <button class="btn primary block big" onClick=${onStart}>▶ ${G.name} başlat (${n} oyuncu)</button>
    ${offNote && html`<p class="muted center">Bağlı olmayan oyuncular bu oyuna dahil edilmez.</p>`}
    ${rules && html`<${Modal} title=${G.name} onClose=${() => setRules(false)}><${Rules} game=${G} /><//>`}
  </div>`;
}

// ---------- tek telefon: elden ele oynatma ----------
function LocalPlay({ r, footer }) {
  const [priv, setPriv] = useState(null); // {pid, anon}
  const [hand, setHand] = useState(null); // {pid, anon, label, note}
  const [peek, setPeek] = useState(false);
  const G = r.G;
  const pend = r.pending();
  const N = (id) => (r.players.find((p) => p.id === id) || {}).name || (r.game.state.names || {})[id] || '?';

  if (priv) {
    const v = r.viewFor(priv.pid);
    return html`<div class="private">
      <div class="private-head"><${Icon} name="lock" size=${18} /> ${priv.anon ? 'Gizli ekran' : `${N(priv.pid)} — sadece sen bak`}</div>
      ${v.g ? html`<${G.PlayerScreen} v=${{ ...v.g, me: priv.pid }} act=${(a) => r.act(priv.pid, a)} />` : html`<p>Bu oyuncu oyunda değil.</p>`}
      <button class="btn primary block big sticky-bottom" onClick=${() => setPriv(null)}>✓ Bitti — gizle ve telefonu bırak</button>
    </div>`;
  }
  if (hand) {
    return html`<div class="handoff">
      <div class="handoff-icon"><${Icon} name="phone" size=${55}/></div>
      <h2>${hand.anon ? hand.label || 'Telefonu sıradaki kişiye ver' : html`Telefonu <b>${N(hand.pid)}</b> alsın`}</h2>
      ${hand.label && !hand.anon && html`<p>${hand.label}</p>`}
      ${hand.note && html`<p class="muted">${hand.note}</p>`}
      <button class="btn primary big" onClick=${() => { setPriv({ pid: hand.pid, anon: hand.anon }); setHand(null); }}>${hand.anon ? 'Bendeyim, göster' : `Ben ${N(hand.pid)}, göster`}</button>
      <button class="btn ghost" onClick=${() => setHand(null)}>Geri</button>
    </div>`;
  }
  return html`<div class="stack">
    ${pend.length > 0 && html`<div class="card next-up">
      <div><small class="muted">Sıradaki gizli adım</small>
      <h3>${pend[0].anon ? pend[0].label : pend[0].label || `${N(pend[0].pid)}`}</h3>
      ${pend[0].note && html`<small>${pend[0].note}</small>`}</div>
      <button class="btn primary" onClick=${() => setHand(pend[0])}>Telefonu ver →</button>
    </div>`}
    <${G.TableScreen} v=${r.tableView()} act=${(a) => r.act('host', a)} local=${true} />
    <div class="card">
      <button class="row between full plain" aria-expanded=${peek} onClick=${() => setPeek(!peek)}><b><${Icon} name="eye" size=${18} /> Kendi ekranına tekrar bak</b><span>${peek ? '▲' : '▼'}</span></button>
      ${peek && html`<div class="pgrid mt">${r.game.state.players.map((pid) => html`<button class="pbtn" onClick=${() => setHand({ pid })}>${N(pid)}</button>`)}</div>`}
    </div>
    ${footer}
  </div>`;
}

function LocalPage() {
  if (!localRoom) {
    localRoom = Room.restore('local');
    if (!localRoom) {
      localRoom = new Room({ mode: 'local', origin: 'local', hostMode: 'screen' });
      for (const n of store.get('larrp.localNames', [])) localRoom.players.push({ id: Math.random().toString(36).slice(2, 10), name: n, connected: true });
      localRoom.save();
    }
  }
  const r = localRoom;
  useSub(r);
  useEffect(() => {
    keepAwake.want = true;
    keepAwake(true);
    return () => { keepAwake.want = false; keepAwake(false); };
  }, []);
  const G = r.G;
  return html`<div class=${r.game ? 'screen' : 'screen local-setup'} style=${`--gc:${G.color}`}>
    <${TopBar} title=${r.game ? G.name : 'Tek telefon'} />
    ${r.game
      ? html`<${LocalPlay} r=${r} footer=${html`<div class="card"><button class="btn danger block" onClick=${() => confirm('Oyun bitirilip lobiye dönülsün mü?') && r.endGame()}>⏹ Oyunu bitir</button></div>`} />`
      : html`<div class="local-grid"><${PlayersPanel} r=${r} local /><${LobbyPanel} r=${r} local /></div>`}
  </div>`;
}

// ---------- oyuncu tarafı ----------
function JoinPage({ code, net }) {
  const saved = Client.saved();
  const [name, setName] = useState(store.get('larrp.name', ''));
  const valid = /^[A-Z0-9]{4}$/.test(code);
  const connect = (nm) => {
    if (client && client.t) client.t.close();
    store.set('larrp.name', nm);
    client = new Client({ code, net, name: nm });
    client.connect();
    go('#/play');
  };
  useEffect(() => {
    // aynı odaya daha önce katıldıysa ad sormadan bağlan
    if (valid && saved && saved.code === code && saved.name) {
      if (client && client.code === code && !client.ended) go('#/play');
      else connect(saved.name);
    }
  }, []);
  if (!valid) return html`<div class="screen"><${TopBar} title="Katıl" /><${Banner} kind="bad">Geçersiz oda kodu.<//></div>`;
  return html`<div class="screen">
    <${TopBar} title=${`Oda ${code}`} />
    <form class="card stack" onSubmit=${(e) => { e.preventDefault(); if (name.trim()) connect(name.trim().slice(0, 18)); }}>
      <h2>Odaya katıl</h2>
      <label for="join-name">Adın</label>
      <input id="join-name" class="big-input" value=${name} maxlength="18" autofocus onInput=${(e) => setName(e.target.value)} placeholder="Adın" />
      <button class="btn primary block big" type="submit" disabled=${!name.trim()}>Katıl →</button>
      <small class="muted">${net === 'fb' ? 'Bulut bağlantısı kullanılıyor.' : 'Moderatörün cihazına doğrudan bağlanılacak. Aynı Wi-Fi ağında olmak bağlantıyı kolaylaştırır.'}</small>
    </form>
  </div>`;
}

function ClientPage() {
  if (!client) {
    const s = Client.saved();
    if (s) {
      client = new Client(s);
      client.connect();
    }
  }
  useSub(client);
  // odadayken oyuncu telefonunun ekranı kararmasın (kararınca tarayıcı bağlantıyı koparıyor)
  const awake = !!client && !client.ended;
  useEffect(() => {
    keepAwake.want = awake;
    keepAwake(awake);
    return () => { keepAwake.want = false; keepAwake(false); };
  }, [awake]);
  if (!client) {
    setTimeout(() => go('#/'), 0);
    return null;
  }
  const c = client;
  const v = c.view;
  const leave = () => {
    if (!confirm('Odadan çıkmak istiyor musun?')) return;
    c.leave();
    client = null;
    go('#/');
  };
  const right = html`<${NetStatus} status=${c.status} /><button class="btn xs ghost" onClick=${leave}>Çık</button>`;
  if (c.ended) {
    const msg = { kicked: 'Moderatör seni odadan çıkardı.', closed: 'Moderatör odayı kapattı.', full: 'Oda dolu.' }[c.ended];
    return html`<div class="screen"><${TopBar} title=${`Oda ${c.code}`} />
      <div class="card center"><div class="result-emoji">👋</div><h2>${msg}</h2><a class="btn primary" href="#/" onClick=${() => (client = null)}>Ana sayfa</a></div></div>`;
  }
  if (!v) {
    return html`<div class="screen"><${TopBar} title=${`Oda ${c.code}`} right=${right} />
      <div class="card center">
        <div class="spinner"></div>
        <h2>${c.status === 'nohost' ? 'Moderatör bulunamadı' : 'Bağlanıyor…'}</h2>
        ${c.status === 'nohost'
          ? html`<p>Oda kodu doğru mu? Moderatörün sayfası açık mı? Bağlantı her birkaç saniyede bir yeniden deneniyor.</p>`
          : html`<p class="muted">Birkaç saniye sürebilir.</p>`}
        ${c.error && html`<${Banner} kind="bad">${c.error}<//>`}
        <button class="btn ghost" onClick=${() => c.retry()}>Tekrar dene</button>
        <p class="muted small">Olmuyorsa: aynı Wi-Fi ağına bağlanın ya da moderatör “Tek telefon” moduna geçsin.</p>
      </div></div>`;
  }
  const G = getGame(v.gameId);
  const me = v.players.find((p) => p.id === v.me);
  return html`<div class="screen" style=${`--gc:${G.color}`}>
    <${TopBar} title=${`${G.emoji} ${me ? me.name : ''}`} right=${right} />
    ${c.status !== 'online' && html`<${Banner} kind="warn">Bağlantı koptu, yeniden bağlanılıyor… Ekrandaki bilgiler güncel olmayabilir.<//>`}
    ${v.stage === 'lobby' && (v.isMod ? html`<${ModLobby} v=${v} c=${c} />` : html`<${ClientLobby} v=${v} />`)}
    ${v.stage === 'game' && v.isMod && html`<${ModGame} v=${v} c=${c} G=${G} />`}
    ${v.stage === 'game' && !v.isMod && (v.spectator
      ? html`<${Banner}>Oyun sen katılmadan önce başladı — izleyicisin. Sonraki oyunda dahil olacaksın.<//>
          <${G.TableScreen} v=${v.g} act=${() => {}} local=${false} readonly />`
      : html`<${G.PlayerScreen} v=${{ ...v.g, me: v.me }} act=${(a) => c.act(a)} />`)}
  </div>`;
}

// Moderatör yetkisi verilmiş oyuncu: lobide ayarları yönetir ve oyunu başlatır
function ModLobby({ v, c }) {
  return html`<div class="stack">
    <${Banner} kind="info">⭐ Moderatörsün: oyunu seçebilir, ayarları değiştirebilir ve başlatabilirsin.<//>
    <${LobbyCore}
      gameId=${v.gameId} settings=${v.settings} players=${v.active || v.players.filter((p) => p.connected)}
      local=${false} screenOk=${v.origin !== 'local' && v.hostMode === 'screen'}
      err=${c.modErr || null}
      onSelect=${(id) => c.mod('select', { id })} onSettings=${(patch) => c.mod('settings', { patch })} onStart=${() => {
        const off = v.players.filter((p) => !p.connected && !p.host);
        if (off.length && !confirm(`${off.map((p) => p.name).join(', ')} bağlı değil (düşmüş olabilir). Onlar olmadan başlatılsın mı?`)) return;
        c.mod('start');
      }}
      offNote=${v.players.some((p) => !p.connected && !p.host)} />
  </div>`;
}

// Moderatör oyuncu oyunda: kendi kartı (Ben) + moderatör ekranındaki kontroller (Masa)
function ModGame({ v, c, G }) {
  const [tab, setTab] = useState(v.spectator ? 'table' : 'me');
  const cur = v.spectator ? 'table' : tab;
  const hostAct = (a) => c.mod('act', { a });
  return html`<div class="stack">
    ${!v.spectator && html`<div class="tabs"><button aria-pressed=${cur === 'me'} class=${cur === 'me' ? 'on' : ''} onClick=${() => setTab('me')}>🎴 Ben</button><button aria-pressed=${cur === 'table'} class=${cur === 'table' ? 'on' : ''} onClick=${() => setTab('table')}>🧭 Masa (moderatör)</button></div>`}
    ${cur === 'me' && html`<${G.PlayerScreen} v=${{ ...v.g, me: v.me }} act=${(a) => c.act(a)} />
      <button class="btn ghost block mt" onClick=${() => setTab('table')}>🧭 Moderatör kontrolleri (Masa)</button>`}
    ${cur === 'table' && v.table && html`<${G.TableScreen} v=${v.table} act=${hostAct} local=${false} />
      <div class="card"><button class="btn danger block" onClick=${() => confirm('Oyun bitirilip lobiye dönülsün mü?') && c.mod('end')}>⏹ Oyunu bitir, lobiye dön</button></div>`}
  </div>`;
}

function ClientLobby({ v }) {
  const G = getGame(v.gameId);
  const [rules, setRules] = useState(false);
  return html`<div class="stack">
    <div class="card center">
      <div class="result-emoji">✅</div>
      <h2>Odadasın!</h2>
      <p>Moderatör oyunu başlatınca ekranın kendiliğinden değişecek.</p>
    </div>
    <div class="card selected-game" style=${`--gc:${G.color}`}>
      <img class="tab-art" alt="" src=${`img/${G.id}.webp`} />
      <div class="gc-body"><b>Seçili oyun: ${G.name}</b><small>${G.tagline}</small></div>
      <button class="btn xs ghost" onClick=${() => setRules(true)}>Kurallar</button>
    </div>
    <div class="card"><h3>Oyuncular (${v.players.length})</h3>
      <div class="chips">${v.players.map((p) => html`<span class=${`chip static ${p.id === v.me ? 'on' : ''} ${p.connected ? '' : 'off'}`}>${p.name}${p.host ? ' 👑' : ''}${p.mod ? ' ⭐' : ''}</span>`)}</div>
    </div>
    ${rules && html`<${Modal} title=${G.name} onClose=${() => setRules(false)}><${Rules} game=${G} /><//>`}
  </div>`;
}

render(html`<${App} />`, document.getElementById('app'));

// iOS: iki parmakla sayfa yakınlaştırmayı kapat (oyunlarda yanlışlıkla tetikleniyor)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
