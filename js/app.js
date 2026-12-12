import { html, render, useState, useEffect, useReducer } from './lib.js';
import { GAMES, PHONE_GAMES, SCREEN_GAMES, getGame } from './games/index.js';
import { Room } from './core/room.js';
import { Client } from './core/client.js';
import { store, keepAwake } from './core/util.js';
import { getFbConfig, joinUrl } from './net/index.js';
import { QR, NetStatus, SettingsForm, Rules, Modal, Banner } from './ui.js';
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

function TopBar({ title, back = '#/', right }) {
  return html`<header class="topbar">
    <a class="icon-btn" href=${back}>←</a>
    <div class="topbar-title">${title}</div>
    <div class="topbar-right">${right}</div>
  </header>`;
}

// ---------- ana sayfa ----------
function Home() {
  const [code, setCode] = useState('');
  const [rules, setRules] = useState(null);
  const savedHost = Room.saved('net');
  const savedLocal = Room.saved('local');
  const savedClient = Client.saved();
  return html`<div class="screen home">
    <div class="hero">
      <h1 class="logo"><img src="img/logo.svg" alt="Larp Games" width="800" height="315" /></h1>
      <p>Arkadaşlarla yüz yüze oynanan gizli rol ve kelime oyunları. Uygulama yok, üyelik yok.</p>
    </div>

    ${(savedHost || savedClient || (savedLocal && savedLocal.game)) && html`<div class="stack">
      ${savedHost && html`<div class="resume"><span>🛰️ Açık odan var: <b>${savedHost.code}</b></span>
        <div class="row gap-s"><a class="btn xs primary" href="#/room">Devam</a><button class="btn xs ghost" onClick=${() => { Room.clearSaved('net'); go('#/'); location.reload(); }}>Kapat</button></div></div>`}
      ${savedClient && html`<div class="resume"><span>🔗 <b>${savedClient.code}</b> odasına geri dön (${savedClient.name})</span>
        <div class="row gap-s"><a class="btn xs primary" href=${`#/j/${savedClient.code}?n=${savedClient.net}`}>Bağlan</a><button class="btn xs ghost" onClick=${() => { Client.forget(); location.reload(); }}>Unut</button></div></div>`}
      ${savedLocal && savedLocal.game && html`<div class="resume"><span>📱 Tek telefon oyunu yarıda kaldı</span><a class="btn xs primary" href="#/local">Devam</a></div>`}
    </div>`}

    <div class="menu">
      <a class="menu-btn primary" href="#/host">
        <span class="mi">🛰️</span><span><b>Oda kur</b><small>Herkes kendi telefonundan katılır (QR ile)</small></span></a>
      <div class="menu-btn join">
        <span class="mi">🔗</span>
        <form class="join-form" onSubmit=${(e) => { e.preventDefault(); if (code.trim().length >= 4) go(`#/j/${code.trim().toUpperCase()}`); }}>
          <b>Odaya katıl</b>
          <div class="row gap-s"><input placeholder="KOD" maxlength="4" value=${code} onInput=${(e) => setCode(e.target.value.toUpperCase())} />
          <button class="btn primary" type="submit">Katıl</button></div>
        </form>
      </div>
      <a class="menu-btn" href="#/local">
        <span class="mi">📱</span><span><b>Tek telefon</b><small>Telefon elden ele dolaşır — internet gerekmez</small></span></a>
    </div>

    <h2 class="section-title">📱 Telefon oyunları</h2>
    <p class="muted section-sub">Herkes kendi telefonundan oynar; bilgisayar/TV moderatör varsa ekranda da her şey büyük görünür. Çoğu tek telefonla da oynanır.</p>
    <div class="games">${PHONE_GAMES.map((g) => html`<${GameCard} g=${g} onRules=${setRules} />`)}</div>
    <h2 class="section-title">📺 Ekran oyunları</h2>
    <p class="muted section-sub">Moderatörün odayı <b>bilgisayar/TV</b> olarak açması gerekir; oyunun bir parçası ortak ekranda durur.</p>
    <div class="games">${SCREEN_GAMES.map((g) => html`<${GameCard} g=${g} onRules=${setRules} />`)}</div>

    <div class="row gap center foot-links">
      <a class="btn ghost" href="#/packs">🧩 Oyun setlerim</a>
      <a class="btn ghost" href="#/settings">⚙️ Ayarlar</a>
    </div>
    ${rules && html`<${Modal} title=${`${rules.emoji} ${rules.name}`} onClose=${() => setRules(null)}><${Rules} game=${rules} /><//>`}
  </div>`;
}

function GameCard({ g, onRules }) {
  return html`<div class="game-card" style=${`--gc:${g.color}`}>
    <div class="gc-emoji">${g.emoji}</div>
    <div class="gc-body"><b>${g.name}</b><small>${g.tagline}</small><span class="muted">${g.min}–${g.max} oyuncu${g.noLocal && !g.screen ? ' · tek telefonda yok' : ''}</span></div>
    <button class="btn xs ghost" onClick=${() => onRules(g)}>Kurallar</button>
  </div>`;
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

  return html`<div class="screen">
    <${TopBar} title="Oda kur" />
    ${existing && html`<${Banner} kind="warn">Zaten açık bir odan var (${existing.code}). <a href="#/room">Ona dön</a> ya da yenisini kur (eskisi kapanır).<//>`}
    <h2>Moderatör hangi cihaz?</h2>
    <div class="choice">
      <button class=${`choice-card ${device === 'screen' ? 'on' : ''}`} onClick=${() => setDevice('screen')}>
        <span class="ci">💻</span><b>Bilgisayar / TV</b>
        <small>Ortak ekran olur: QR, süre, oylama durumu büyük görünür. <u>Oyuncu sayılmaz.</u> 📺 Ekran oyunları sadece bu modda açılır.</small>
      </button>
      <button class=${`choice-card ${device === 'player' ? 'on' : ''}`} onClick=${() => setDevice('player')}>
        <span class="ci">📱</span><b>Telefon</b>
        <small>Bu telefon hem odayı yönetir hem de <u>oyuncu olarak oynar</u>.</small>
      </button>
    </div>
    ${device === 'player' && html`<div class="field"><label>Adın</label><input value=${name} maxlength="18" onInput=${(e) => setName(e.target.value)} placeholder="Adın" /></div>`}

    ${device && html`
      <h2>Bağlantı yöntemi</h2>
      <div class="choice">
        <button class=${`choice-card ${net === 'p2p' ? 'on' : ''}`} onClick=${() => setNet('p2p')}>
          <span class="ci">⚡</span><b>Doğrudan (P2P)</b>
          <small>Kurulum yok. Telefonlar bu cihaza doğrudan bağlanır. Aynı Wi-Fi'da en sağlamı.</small>
        </button>
        <button class=${`choice-card ${net === 'fb' ? 'on' : ''}`} disabled=${!fb} onClick=${() => setNet('fb')}>
          <span class="ci">☁️</span><b>Bulut (Firebase)</b>
          <small>${fb ? 'Her ağda çalışır (mobil veri dahil).' : html`Kurulmamış. <a href="#/settings">Ayarlar</a>'dan bir kez kurulur.`}</small>
        </button>
      </div>
      <button class="btn primary block big" onClick=${create}>Odayı aç →</button>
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
    <div class="tabs">${tabs.map(([k, l]) => html`<button class=${cur === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>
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
      <div onClick=${() => setBig(true)} style="cursor:zoom-in;display:inline-block"><${QR} text=${url} size=${qrSize} /></div>
      <div class="room-code">${r.code}</div>
      <small class="muted">Kamerayla QR'ı okut ya da siteye girip kodu yaz</small>
      <div class="row gap-s center mt">
        <button class="btn xs ghost" onClick=${() => { navigator.clipboard && navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>${copied ? '✓ Kopyalandı' : '🔗 Linki kopyala'}</button>
        ${navigator.share && html`<button class="btn xs ghost" onClick=${() => navigator.share({ title: 'Larp Games', text: `Odaya katıl: ${r.code}`, url }).catch(() => {})}>Paylaş</button>`}
      </div>
    </div>
    ${big && html`<div class="qr-full" onClick=${() => setBig(false)}><${QR} text=${url} size=${Math.min(innerWidth, innerHeight) - 60} /><div class="room-code">${r.code}</div></div>`}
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
    <h3>Oyuncular <small>(${count})</small></h3>
    ${!count && html`<p class="muted">${local ? 'Oyuncu ekle.' : 'Henüz kimse katılmadı. QR’ı okutsunlar.'}</p>`}
    <div class="plist">
      ${r.players.map((p, i) => html`<div class=${`prow ${p.connected || local ? '' : 'off'}`}>
        ${!local && html`<i class=${`dot ${p.connected ? 'on' : ''}`}></i>`}
        <span class="pname">${p.name}${p.id === r.hostPid ? ' 👑' : ''}${p.id === r.modPid ? html` <small class="tag">⭐ moderatör</small>` : ''}${r.game && !r.inGame(p.id) ? html` <small class="muted">(izleyici)</small>` : ''}</span>
        <span class="pact">
          ${!local && p.id !== r.hostPid && html`<button class="icon-btn" title=${r.modPid === p.id ? 'Moderatörlüğü al' : 'Moderatör yap: ayarları yapar, oyunu başlatır, turları geçer'} onClick=${() => r.setMod(p.id)}>${r.modPid === p.id ? '⭐' : '☆'}</button>`}
          <button class="icon-btn" title="Yukarı" disabled=${i === 0} onClick=${() => r.move(p.id, -1)}>↑</button>
          <button class="icon-btn" title="Yeniden adlandır" onClick=${() => { const n = prompt('Yeni ad', p.name); if (n) r.rename(p.id, n); }}>✎</button>
          ${p.id !== r.hostPid && html`<button class="icon-btn" title="Çıkar" onClick=${() => confirm(`${p.name} çıkarılsın mı?`) && (r.kick(p.id), local && store.set('larrp.localNames', r.players.map((x) => x.name)))}>✕</button>`}
        </span>
      </div>`)}
    </div>
    ${!local && count > 0 && html`<small class="muted">☆ ile bir oyuncuyu moderatör yapabilirsin: kendi telefonundan ayarları değiştirir, oyunu başlatır ve turları geçer.</small>`}
    ${local && html`<form class="row gap-s mt" onSubmit=${add}><input placeholder="Oyuncu adı" maxlength="18" value=${name} onInput=${(e) => setName(e.target.value)} /><button class="btn primary" type="submit">Ekle</button></form>`}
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
  const pickBtn = (g, off) => html`<button class=${`gp ${gameId === g.id ? 'on' : ''} ${off ? 'locked' : ''}`} style=${`--gc:${g.color}`}
    title=${off ? 'Bu oyun için odayı bilgisayar/TV moderatörle kur' : ''}
    onClick=${() => onSelect(g.id)}>
    <span>${g.emoji}</span><b>${g.name}</b><small>${off ? '🔒 ekran gerekir' : `${g.min}–${g.max} kişi`}</small>
  </button>`;
  return html`<div class="stack">
    <div class="card">
      <h3>Oyun seç</h3>
      <small class="muted">📱 Telefon oyunları</small>
      <div class="game-pick">${PHONE_GAMES.filter((g) => !(local && g.noLocal)).map((g) => pickBtn(g, false))}</div>
      ${!local && html`<small class="muted">📺 Ekran oyunları${screenOk ? '' : ' — sadece bilgisayar/TV moderatörle'}</small>
      <div class="game-pick">${SCREEN_GAMES.map((g) => pickBtn(g, !screenOk))}</div>`}
      <p class="muted">${G.tagline} <button class="btn xs ghost" onClick=${() => setRules(true)}>Kurallar</button></p>
    </div>
    <div class="card">
      <h3>${G.emoji} Ayarlar</h3>
      <${SettingsForm} game=${G} settings=${settings} nPlayers=${n} players=${players} onChange=${onSettings} />
    </div>
    ${err && html`<${Banner} kind="bad">${err}<//>`}
    <button class="btn primary block big" onClick=${onStart}>▶ ${G.name} başlat (${n} oyuncu)</button>
    ${offNote && html`<p class="muted center">Bağlı olmayan oyuncular bu oyuna dahil edilmez.</p>`}
    ${rules && html`<${Modal} title=${`${G.emoji} ${G.name}`} onClose=${() => setRules(false)}><${Rules} game=${G} /><//>`}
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
      <div class="private-head">🔒 ${priv.anon ? 'Gizli ekran' : `${N(priv.pid)} — sadece sen bak`}</div>
      ${v.g ? html`<${G.PlayerScreen} v=${{ ...v.g, me: priv.pid }} act=${(a) => r.act(priv.pid, a)} />` : html`<p>Bu oyuncu oyunda değil.</p>`}
      <button class="btn primary block big sticky-bottom" onClick=${() => setPriv(null)}>✓ Bitti — gizle ve telefonu bırak</button>
    </div>`;
  }
  if (hand) {
    return html`<div class="handoff">
      <div class="handoff-icon">🤲</div>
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
      <button class="row between full plain" onClick=${() => setPeek(!peek)}><b>👁️ Kendi ekranına tekrar bak</b><span>${peek ? '▲' : '▼'}</span></button>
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
  return html`<div class="screen" style=${`--gc:${G.color}`}>
    <${TopBar} title=${r.game ? `${G.emoji} ${G.name}` : '📱 Tek telefon'} />
    ${r.game
      ? html`<${LocalPlay} r=${r} footer=${html`<div class="card"><button class="btn danger block" onClick=${() => confirm('Oyun bitirilip lobiye dönülsün mü?') && r.endGame()}>⏹ Oyunu bitir</button></div>`} />`
      : html`<${PlayersPanel} r=${r} local /><${LobbyPanel} r=${r} local />`}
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
      <label>Adın</label>
      <input class="big-input" value=${name} maxlength="18" autofocus onInput=${(e) => setName(e.target.value)} placeholder="Adın" />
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
      onSelect=${(id) => c.mod('select', { id })} onSettings=${(patch) => c.mod('settings', { patch })} onStart=${() => c.mod('start')}
      offNote=${v.players.some((p) => !p.connected && !p.host)} />
  </div>`;
}

// Moderatör oyuncu oyunda: kendi kartı (Ben) + moderatör ekranındaki kontroller (Masa)
function ModGame({ v, c, G }) {
  const [tab, setTab] = useState(v.spectator ? 'table' : 'me');
  const cur = v.spectator ? 'table' : tab;
  const hostAct = (a) => c.mod('act', { a });
  return html`<div class="stack">
    ${!v.spectator && html`<div class="tabs"><button class=${cur === 'me' ? 'on' : ''} onClick=${() => setTab('me')}>🎴 Ben</button><button class=${cur === 'table' ? 'on' : ''} onClick=${() => setTab('table')}>🧭 Masa (moderatör)</button></div>`}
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
    <div class="game-card" style=${`--gc:${G.color}`}>
      <div class="gc-emoji">${G.emoji}</div>
      <div class="gc-body"><b>Seçili oyun: ${G.name}</b><small>${G.tagline}</small></div>
      <button class="btn xs ghost" onClick=${() => setRules(true)}>Kurallar</button>
    </div>
    <div class="card"><h3>Oyuncular (${v.players.length})</h3>
      <div class="chips">${v.players.map((p) => html`<span class=${`chip static ${p.id === v.me ? 'on' : ''} ${p.connected ? '' : 'off'}`}>${p.name}${p.host ? ' 👑' : ''}${p.mod ? ' ⭐' : ''}</span>`)}</div>
    </div>
    ${rules && html`<${Modal} title=${`${G.emoji} ${G.name}`} onClose=${() => setRules(false)}><${Rules} game=${G} /><//>`}
  </div>`;
}

// iOS: iki parmakla sayfa yakınlaştırmayı kapat (oyunlarda yanlışlıkla tetikleniyor)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

render(html`<${App} />`, document.getElementById('app'));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
