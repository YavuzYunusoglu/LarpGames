// Moderatör odası: oyunun TEK doğru kaynağı. Her oyuncuya yalnızca kendi görünümünü gönderir.
import { getGame } from '../games/index.js';
import { hostTransport } from '../net/index.js';
import { store, rid, makeCode, keepAwake } from './util.js';

const NET_KEY = 'larrp.hostRoom';

// Kayıtlı ayarlarda paket seçimi varsa, sonradan eklenen hazır paketleri bir kereliğine seçili hâle getir
const NEW_PACKS = {
  2: { clash: ['oyun'], quip: ['oyun'], herd: ['oyun'], who: ['oyuncu'], fib: ['oyun'], draw: ['oyun'], wave: ['oyun'], clue: ['oyun'], spy: ['oyunlar'], tabu: ['oyun', 'spor'], stock: ['f-efsane', 'f-gise'] },
};
function migrateSettings(s) {
  const ver = (s && s._v) || 1;
  if (ver >= 2) return s;
  const out = { ...s, _v: 2 };
  for (const [gid, ids] of Object.entries(NEW_PACKS[2])) {
    const g = out[gid];
    if (g && Array.isArray(g.packs)) out[gid] = { ...g, packs: [...new Set([...g.packs, ...ids])] };
  }
  store.set('larrp.settings', out);
  return out;
}
const LOCAL_KEY = 'larrp.localRoom';

export class Room {
  constructor(o = {}) {
    this.code = o.code || makeCode();
    this.mode = o.mode || 'net'; // 'net' (çok telefon) | 'local' (tek telefon)
    this.origin = o.origin || this.mode; // odanın kuruluş şekli
    this.hostMode = o.hostMode || 'screen'; // 'screen' (bilgisayar/TV, oyuncu değil) | 'player' (telefon, oynuyor)
    this.net = o.net || 'p2p';
    this.players = o.players || []; // {id, name, connected}
    this.hostPid = o.hostPid || null;
    this.modPid = o.modPid || null; // ekranlı odada yönetim yetkisi verilen oyuncu (ayarlar, başlatma, tur geçme)
    this.gameId = o.gameId || 'spy';
    this.settings = migrateSettings(o.settings || store.get('larrp.settings', {}));
    this.game = o.game || null; // {id, state}
    this.status = this.origin === 'local' ? 'offline' : 'connecting';
    this.statusDetail = '';
    this.transport = null;
    this.lastSent = {};
    this.listeners = new Set();
    this.error = null;
    this.timer = setInterval(() => this.tick(), 500);
    this._onHide = () => this._saveT && this.save();
    window.addEventListener('pagehide', this._onHide);
  }

  // ---------- kalıcılık ----------
  toJSON() {
    const { code, mode, origin, hostMode, net, players, hostPid, modPid, gameId, settings, game } = this;
    return { code, mode, origin, hostMode, net, players, hostPid, modPid, gameId, settings, game };
  }
  save() {
    store.set(this.origin === 'local' ? LOCAL_KEY : NET_KEY, this.toJSON());
  }
  static saved(kind = 'net') {
    return store.get(kind === 'local' ? LOCAL_KEY : NET_KEY);
  }
  static clearSaved(kind = 'net') {
    store.del(kind === 'local' ? LOCAL_KEY : NET_KEY);
  }
  static restore(kind = 'net') {
    const d = Room.saved(kind);
    if (!d) return null;
    const r = new Room(d);
    r.players.forEach((p) => (p.connected = r.mode === 'local' || p.id === r.hostPid));
    return r;
  }

  // ---------- olay sistemi ----------
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  changed() {
    // sık güncellenen oyunlarda (derbi) diske yazmayı seyrelt
    if (!this._saveT) this._saveT = setTimeout(() => { this._saveT = null; this.save(); }, 400);
    this.listeners.forEach((f) => f());
    // art arda gelen değişiklikleri birleştirip tek seferde gönder (derbi gibi hızlı oyunlarda ağ yükünü azaltır)
    if (!this._bcT) this._bcT = setTimeout(() => { this._bcT = null; this.broadcast(); }, 50);
  }

  // ---------- ağ ----------
  async goOnline() {
    if (this.origin === 'local' || this.transport) return;
    keepAwake.want = true;
    keepAwake(true);
    try {
      this.transport = await hostTransport(this.net, this.code, {
        onMessage: (pid, msg) => this.onMessage(pid, msg),
        onPresence: (pid, on) => this.setConnected(pid, on),
        onStatus: (s, d) => {
          this.status = s;
          this.statusDetail = d || '';
          this.listeners.forEach((f) => f());
        },
      });
    } catch (e) {
      this.status = 'error';
      this.statusDetail = e.message || String(e);
      this.listeners.forEach((f) => f());
    }
  }
  close(forget = true) {
    clearInterval(this.timer);
    clearTimeout(this._saveT);
    clearTimeout(this._bcT);
    this._saveT = null;
    window.removeEventListener('pagehide', this._onHide);
    keepAwake.want = false;
    keepAwake(false);
    if (this.transport) {
      for (const p of this.players) if (p.id !== this.hostPid) this.transport.send(p.id, { t: 'closed' });
      setTimeout(() => this.transport && this.transport.close(true), 300);
    }
    if (forget) Room.clearSaved(this.origin);
    this.listeners.clear();
  }

  onMessage(pid, msg) {
    if (msg.t === 'join') return this.onJoin(pid, msg.name);
    if (msg.t === 'act') {
      if (!this.players.find((p) => p.id === pid)) return;
      return this.act(pid, msg.a);
    }
    if (msg.t === 'mod') return this.onMod(pid, msg);
    if (msg.t === 'leave') {
      // kendi isteğiyle çıkan oyuncu oyundan da tamamen silinir; artık beklenmez
      const p = this.players.find((p) => p.id === pid);
      if (!p) return;
      this.dropFromGame(pid);
      this.players = this.players.filter((x) => x.id !== pid);
      if (this.modPid === pid) this.modPid = null;
      this.changed();
    }
  }

  // Moderatör oyuncunun komutları: moderatör cihazında yapılabilen her şey
  onMod(pid, m) {
    if (!pid || pid !== this.modPid || !this.players.find((p) => p.id === pid)) return;
    const reply = (err) => err && this.transport && this.transport.send(pid, { t: 'err', msg: err });
    switch (m.op) {
      case 'settings':
        if (!this.game && m.patch && typeof m.patch === 'object' && !Array.isArray(m.patch)) this.setSettings(m.patch);
        break;
      case 'select':
        if (!this.game && getGame(m.id).id === m.id) this.selectGame(m.id);
        break;
      case 'start':
        if (!this.game) reply(this.start());
        break;
      case 'act':
        this.act('host', m.a);
        break;
      case 'end':
        this.endGame();
        break;
    }
  }
  setMod(pid) {
    if (pid === this.hostPid) return;
    this.modPid = this.modPid === pid ? null : pid;
    this.lastSent = {};
    this.changed();
  }

  onJoin(pid, name) {
    name = String(name || 'Oyuncu').trim().slice(0, 18) || 'Oyuncu';
    let p = this.players.find((p) => p.id === pid);
    if (p) {
      p.connected = true;
      if (name && !this.inGame(pid)) p.name = this.uniqueName(name, pid);
    } else {
      if (this.players.length >= 24) {
        this.transport && this.transport.send(pid, { t: 'full' });
        return;
      }
      p = { id: pid, name: this.uniqueName(name, pid), connected: true };
      this.players.push(p);
    }
    this.lastSent[pid] = null;
    this.changed();
  }
  uniqueName(name, pid) {
    let n = name, i = 2;
    while (this.players.some((p) => p.id !== pid && p.name.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'))) n = `${name} ${i++}`;
    return n;
  }
  setConnected(pid, on) {
    const p = this.players.find((p) => p.id === pid);
    if (p && p.connected !== on) {
      p.connected = on;
      if (!on) this.lastSent[pid] = null;
      this.changed();
    }
  }

  // ---------- oyuncu yönetimi ----------
  addLocalPlayer(name) {
    const id = rid(8);
    this.players.push({ id, name: this.uniqueName(name.trim().slice(0, 18) || 'Oyuncu', id), connected: true });
    this.changed();
    return id;
  }
  setHostPlayer(name) {
    const id = 'h_' + rid(6);
    this.hostPid = id;
    this.players.unshift({ id, name: name.trim().slice(0, 18) || 'Moderatör', connected: true });
  }
  rename(pid, name) {
    const p = this.players.find((p) => p.id === pid);
    if (p && name.trim()) {
      p.name = this.uniqueName(name.trim().slice(0, 18), pid);
      if (this.game && this.game.state.names && this.game.state.names[pid]) this.game.state.names[pid] = p.name;
      this.changed();
    }
  }
  kick(pid) {
    if (pid === this.hostPid) return;
    this.transport && this.transport.send(pid, { t: 'kicked' });
    this.dropFromGame(pid);
    this.players = this.players.filter((p) => p.id !== pid);
    if (this.modPid === pid) this.modPid = null;
    this.changed();
  }
  // Oyun sürerken atılan/çıkan oyuncu: oyun durumundan çıkarılır, oylamalarda/sırada beklenmez
  dropFromGame(pid) {
    if (!this.game || !this.inGame(pid)) return;
    const st = this.game.state;
    try {
      if (this.G.removePlayer) this.G.removePlayer(st, pid, this.ctx());
      else st.players = st.players.filter((p) => p !== pid);
    } catch (e) {
      console.error('removePlayer', e);
    }
  }
  move(pid, dir) {
    const i = this.players.findIndex((p) => p.id === pid);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= this.players.length) return;
    [this.players[i], this.players[j]] = [this.players[j], this.players[i]];
    this.changed();
  }
  inGame(pid) {
    return !!(this.game && this.game.state.players.includes(pid));
  }

  // ---------- oyun ----------
  get G() {
    return getGame(this.game ? this.game.id : this.gameId);
  }
  settingsFor(id = this.gameId) {
    const G = getGame(id);
    return { ...G.defaults, ...(this.settings[id] || {}) };
  }
  setSettings(patch, id = this.gameId) {
    this.settings = { ...this.settings, [id]: { ...this.settingsFor(id), ...patch } };
    store.set('larrp.settings', this.settings);
    this.changed();
  }
  selectGame(id) {
    if (this.game) return;
    this.gameId = id;
    this.changed();
  }
  activePlayers() {
    return this.players.filter((p) => this.mode === 'local' || this.origin === 'local' || p.connected || p.id === this.hostPid);
  }
  startError() {
    const G = getGame(this.gameId);
    const n = this.activePlayers().length;
    const local = this.mode === 'local' || this.origin === 'local';
    if (G.noLocal && local) return `${G.name} tek telefonla oynanamaz; herkesin kendi telefonu gerekir.`;
    if (G.screen && this.hostMode !== 'screen')
      return `${G.name} bir ekran oyunu: moderatörün bilgisayar/TV olarak açtığı bir odada oynanır.`;
    if (n < G.min) return `${G.name} için en az ${G.min} oyuncu gerekli (şu an ${n}).`;
    if (n > G.max) return `${G.name} en fazla ${G.max} oyuncuyla oynanır.`;
    if (G.validate) return G.validate(this.settingsFor(), n);
    return null;
  }
  start() {
    const err = this.startError();
    if (err) return err;
    const G = getGame(this.gameId);
    try {
      const players = this.activePlayers().map((p) => ({ id: p.id, name: p.name }));
      const state = G.setup(players, this.settingsFor(), this.ctx());
      this.game = { id: G.id, state };
      this.lastSent = {};
      this.changed();
      return null;
    } catch (e) {
      console.error(e);
      return e.message || 'Oyun başlatılamadı';
    }
  }
  endGame() {
    this.game = null;
    this.changed();
  }
  ctx() {
    return { mode: this.mode, hostMode: this.hostMode, hostPid: this.hostPid, now: Date.now() };
  }
  act(actor, a) {
    if (!this.game || !a) return;
    // "Yeniden oyna" takım oyunlarında lobiye döner; kayıtlı takımlar hazır gelir
    if (a.type === '__lobby' && actor === 'host') return this.endGame();
    try {
      this.G.act(this.game.state, actor, a, this.ctx());
    } catch (e) {
      console.error('act error', e);
    }
    this.changed();
  }
  tick() {
    if (!this.game || !this.G.tick) return;
    let ch = false;
    try {
      ch = this.G.tick(this.game.state, Date.now(), this.ctx());
    } catch (e) {
      console.error(e);
    }
    if (ch) this.changed();
  }
  pending() {
    if (!this.game || !this.G.pending) return [];
    return this.G.pending(this.game.state, this.ctx()) || [];
  }

  // ---------- görünümler ----------
  baseView(pid) {
    return {
      code: this.code,
      net: this.net,
      hostMode: this.hostMode,
      me: pid,
      isHost: pid === this.hostPid,
      isMod: !!pid && pid === this.modPid,
      players: this.players.map(({ id, name, connected }) => ({ id, name, connected, host: id === this.hostPid, mod: id === this.modPid })),
      gameId: this.game ? this.game.id : this.gameId,
      settings: this.settingsFor(this.game ? this.game.id : this.gameId),
    };
  }
  viewFor(pid) {
    const v = this.baseView(pid);
    if (!this.game) {
      if (v.isMod) return { ...v, stage: 'lobby', startErr: this.startError(), active: this.activePlayers().map(({ id, name }) => ({ id, name })), origin: this.origin };
      return { ...v, stage: 'lobby' };
    }
    const inGame = this.inGame(pid);
    const out = {
      ...v,
      stage: 'game',
      spectator: !inGame,
      g: inGame ? this.G.playerView(this.game.state, pid, this.ctx()) : this.G.tableView(this.game.state, this.ctx()),
    };
    // moderatör oyuncu, moderatör ekranındaki kontrolleri (herkese açık masa görünümü) de alır
    if (v.isMod) out.table = inGame ? this.G.tableView(this.game.state, this.ctx()) : out.g;
    return out;
  }
  tableView() {
    if (!this.game) return null;
    return this.G.tableView(this.game.state, this.ctx());
  }
  broadcast() {
    if (!this.transport) return;
    const now = Date.now();
    for (const p of this.players) {
      if (p.id === this.hostPid || !p.connected) continue;
      const v = this.viewFor(p.id);
      const s = JSON.stringify(v);
      if (s !== this.lastSent[p.id]) {
        this.lastSent[p.id] = s;
        this.transport.send(p.id, { t: 'view', v, now });
      }
    }
  }
}
