// Moderatör odası: oyunun TEK doğru kaynağı. Her oyuncuya yalnızca kendi görünümünü gönderir.
import { winter, SNOW_WAIT } from './season.js';
import { getGame } from '../games/index.js';
import { hostTransport } from '../net/index.js';
import { store, rid, makeCode, keepAwake, clock, ticker } from './util.js';
import { outcome, addGame, emptyEvening, standings } from './evening.js';
import { okAvatar, randomAvatar } from './avatar.js';
import { canSeal, newKey, seal, unseal } from './codec.js';
import { setFamily } from '../content/index.js';

const NET_KEY = 'larrp.hostRoom';

// Kayıtlı ayarlarda paket seçimi varsa, sonradan eklenen hazır paketleri bir kereliğine seçili hâle getir
const NEW_PACKS = {
  2: { clash: ['oyun'], quip: ['oyun'], herd: ['oyun'], who: ['oyuncu'], fib: ['oyun'], draw: ['oyun'], wave: ['oyun'], clue: ['oyun'], spy: ['oyunlar'], tabu: ['oyun', 'spor'], stock: ['f-efsane', 'f-gise'] },
};
function migrateSettings(s) {
  const ver = (s && s._v) || 1;
  if (ver >= 3) return s;
  const out = { ...s, _v: 3 };
  if (ver < 2) for (const [gid, ids] of Object.entries(NEW_PACKS[2])) {
    const g = out[gid];
    if (g && Array.isArray(g.packs)) out[gid] = { ...g, packs: [...new Set([...g.packs, ...ids])] };
  }
  // Sürü Psikolojisi'nin varsayılan hedefi 8'den 5'e indi; eski varsayılanla kayıtlı kalan cihazlar da geçsin
  if (out.herd && out.herd.target === 8) out.herd = { ...out.herd, target: 5 };
  return out;
}
// Bu cihazın kayıtlı ayarları; güncellenince geri yazılır (başka cihazdan devralınan ayarlar yazılmaz)
function mySettings() {
  const raw = store.get('larrp.settings', {}), s = migrateSettings(raw);
  if (s !== raw) store.set('larrp.settings', s);
  return s;
}
const LOCAL_KEY = 'larrp.localRoom';
// Oyun durumunun biçimi değişince artır: eski sürümden kalan yarım oyun açılmaz, oda ve oyuncular korunur
const STATE_V = 2;
export const INTRO_MS = 32000; // oyun başlamadan önceki kısa anlatım
const BACKUP_MS = 5000;
// oda geneli tercihler ayarlarla birlikte bu cihazda kalır
// Durumdaki bütün zaman damgalarını kaydırır (süre bitişleri, geri sayımlar…)
function shiftTimes(o, by) {
  for (const k of Object.keys(o || {})) {
    if (typeof o[k] === 'number' && o[k] > 1.6e12 && o[k] < 4e12) o[k] += by;
    else if (o[k] && typeof o[k] === 'object') shiftTimes(o[k], by);
  }
}
const ROOM_PREFS = { family: false, intro: 'ilk' };

export class Room {
  constructor(o = {}) {
    this.code = o.code || makeCode();
    this.mode = o.mode || 'net'; // 'net' (çok telefon) | 'local' (tek telefon)
    this.origin = o.origin || this.mode; // odanın kuruluş şekli
    this.hostMode = o.hostMode || 'screen'; // 'screen' (bilgisayar/TV, oyuncu değil) | 'player' (telefon, oynuyor)
    this.net = o.net || 'p2p';
    this.players = o.players || []; // {id, name, connected, key, av}
    for (const p of this.players) p.av = okAvatar(p.av) || this.freeAvatar();
    this.hostPid = o.hostPid || null;
    this.modPid = o.modPid || null; // ekranlı odada yönetim yetkisi verilen oyuncu (ayarlar, başlatma, tur geçme)
    this.epoch = o.epoch || 0; // oda her el değiştirdiğinde artar; eski moderatör cihazı geri dönüp odayı bölemez
    this.evening = o.evening || null; // akşam skoru
    this.intro = null; // { id, until, done } — oyun başlamadan önceki anlatım
    this.sealed = o.sealed || null; // moderatör cihazı kapandı: şifreli yedek, anahtarı oyunculardan bekliyor
    this.gameId = o.gameId || 'spy';
    this.settings = o.settings ? migrateSettings(o.settings) : mySettings();
    this.game = o.game || null; // {id, state}
    this.status = this.origin === 'local' ? 'offline' : 'connecting';
    this.statusDetail = '';
    this.transport = null;
    this.lastSent = {};
    this.listeners = new Set();
    // Sadece canlı bağlantılar. İsabetler ve bekleme süreleri kayda/yedeğe girmez.
    this.snowPlayers = new Set();
    this.snowTimes = new Map();
    this.snowRound = rid(8);
    this.error = null;
    clock.offset = 0; // saatin kaynağı bu cihaz (önce başka odada oyuncu olduysa kayma kalmasın)
    this.stopTick = ticker(() => this.tick(), 500); // sekme arkadayken de yavaşlamaz
    this._onHide = () => this._saveT && this.save();
    window.addEventListener('pagehide', this._onHide);
  }

  // ---------- kalıcılık ----------
  toJSON() {
    const { code, mode, origin, hostMode, net, players, hostPid, modPid, gameId, settings, game, epoch, evening } = this;
    return { v: STATE_V, code, mode, origin, hostMode, net, players, hostPid, modPid, gameId, settings, game, epoch, evening };
  }
  save() {
    if (this.sealed) return;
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
    if (d.v !== STATE_V) {
      d.game = null;
      if (d.origin) d.mode = d.origin;
    }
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
    if (this.closed) return; // kapanırken kopan bağlantılar odayı yeniden kaydetmesin
    this.recordEvening();
    this.dirty = true;
    // sık güncellenen oyunlarda (derbi) diske yazmayı seyrelt
    if (!this._saveT) this._saveT = setTimeout(() => { this._saveT = null; this.save(); }, 400);
    this.listeners.forEach((f) => f());
    // art arda gelen değişiklikleri birleştirip tek seferde gönder (derbi gibi hızlı oyunlarda ağ yükünü azaltır)
    // sekme arkadayken tarayıcı zamanlayıcıyı geciktirir: o zaman hemen gönder
    if (document.hidden) {
      clearTimeout(this._bcT);
      this._bcT = null;
      this.broadcast();
    } else if (!this._bcT) this._bcT = setTimeout(() => { this._bcT = null; this.broadcast(); }, 50);
  }

  // ---------- ağ ----------
  async goOnline() {
    if (this.origin === 'local' || this.transport || this.closed) return;
    keepAwake.want = true;
    keepAwake(true);
    try {
      this.transport = await hostTransport(this.net, this.code, {
        epoch: () => this.epoch,
        patient: () => !!this.sealed, // yedekle açılırken eski cihazın kimliği düşene kadar bekle
        auth: (pid, key) => this.auth(pid, key),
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
    this.closed = true;
    this.stopTick();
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

  // Kimlik denetimi: ilk katılan anahtarını bırakır, aynı kimlikle sonradan gelen aynı anahtarı göstermeli.
  // 'host' gibi özel adlar ve moderatörün kendi oyuncusu dışarıdan kullanılamaz.
  auth(pid, key) {
    if (typeof pid !== 'string' || !/^[ph]_[a-z0-9]{4,24}$/.test(pid) || pid === this.hostPid) return false;
    if (typeof key !== 'string' || key.length < 8 || key.length > 64) return false;
    const p = this.players.find((p) => p.id === pid);
    if (p && p.key && p.key !== key) return false;
    // 'h_' eski moderatörün oyuncusudur: yalnız anahtarıyla geri dönebilir, yeni oyuncu olarak açılamaz
    if (pid[0] === 'h' && !(p && p.key) && !this.sealed) return false;
    this.keys = { ...this.keys, [pid]: key };
    return true;
  }
  onMessage(pid, msg) {
    if (this.sealed) return msg.t === 'join' ? this.tryUnseal(pid, msg) : undefined;
    if (msg.t === 'join') return this.onJoin(pid, msg.name, msg.av, msg.snow);
    if (msg.t === 'snow') {
      if (msg.round === this.snowRound && this.snowPlayers.has(pid) && !this.game && !this.intro &&
          !this.throwSnow(pid, msg.to)) {
        this.transport?.send(pid, { t: 'snowMiss', round: this.snowRound, to: msg.to });
      }
      return;
    }
    if (msg.t === 'me') return this.setAvatar(pid, msg.av);
    if (msg.t === 'intro') return this.introDone(pid);
    if (msg.t === 'took') return this.handedOver(pid);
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
      this.snowPlayers.delete(pid);
      if (this.modPid === pid) this.modPid = null;
      this.changed();
    }
  }

  // Moderatör oyuncunun komutları: moderatör cihazında yapılabilen her şey
  onMod(pid, m) {
    if (!pid || pid !== this.modPid || !this.players.find((p) => p.id === pid)) return;
    const reply = (err) => err && this.transport && this.transport.send(pid, { t: 'err', msg: err });
    switch (m.op) {
      case 'pref':
        if (m.patch && typeof m.patch === 'object') this.setPref(m.patch);
        break;
      case 'introGo':
        this.launch();
        break;
      case 'evening':
        this.resetEvening();
        break;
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

  snowTargets(pid) {
    if (!winter || this.mode !== 'net' || this.intro || this.game || this.closed || this.sealed || this.handed) return [];
    return this.players.filter(p => p.connected && this.snowPlayers.has(p.id) &&
      p.id !== pid && p.id !== this.hostPid && p.id !== this.modPid);
  }
  throwSnow(pid, to) {
    const from = this.players.find(p => p.id === pid && p.connected);
    if (!this.transport || (pid !== this.hostPid && (!from || !this.snowPlayers.has(pid))) || !this.snowTargets(pid).some(p => p.id === to)) return false;
    const now = Date.now();
    // Birden çok oyuncu aynı ekranı art arda beyaza boyamasın.
    for (const [key, until] of this.snowTimes) if (until <= now) this.snowTimes.delete(key);
    const sender = 'from:' + pid, target = 'to:' + to;
    if (this.snowTimes.get(sender) > now || this.snowTimes.get(target) > now) return false;
    this.snowTimes.set(sender, now + SNOW_WAIT);
    this.snowTimes.set(target, now + SNOW_WAIT);
    this.transport.send(to, { t: 'snow', round: this.snowRound, from: from?.name || null, now });
    return true;
  }

  onJoin(pid, name, av, snow) {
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
    if (this.keys && this.keys[pid]) p.key = this.keys[pid];
    p.av = okAvatar(av) || p.av || this.freeAvatar();
    if (snow === true) this.snowPlayers.add(pid);
    else this.snowPlayers.delete(pid);
    this.lastSent[pid] = null;
    this.changed();
  }
  freeAvatar() {
    let a;
    for (let i = 0; i < 12; i++) { a = randomAvatar(); if (!this.players.some((p) => p.av && p.av.e === a.e)) break; }
    return a;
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
    this.players.push({ id, name: this.uniqueName(name.trim().slice(0, 18) || 'Oyuncu', id), connected: true, av: this.freeAvatar() });
    this.changed();
    return id;
  }
  setHostPlayer(name, av, key) {
    const id = 'h_' + rid(6);
    this.hostPid = id;
    this.players.unshift({ id, name: name.trim().slice(0, 18) || 'Moderatör', connected: true, av: okAvatar(av) || randomAvatar(), key });
  }
  setAvatar(pid, value) {
    const p = this.players.find(x => x.id === pid), av = okAvatar(value);
    if (p && av) { p.av = av; this.changed(); }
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
    this.snowPlayers.delete(pid);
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
    this.introErr = null;
    this.changed();
  }
  selectGame(id) {
    if (this.game) return;
    this.introErr = null;
    this.gameId = id;
    this.changed();
  }
  // oda geneli tercih: aile filtresi, oyun öncesi anlatım
  get prefs() {
    return { ...ROOM_PREFS, ...(this.settings._room || {}) };
  }
  setPref(patch) {
    const next = { ...this.prefs };
    if (typeof patch.family === 'boolean') next.family = patch.family;
    if (['ilk', 'hep', 'yok'].includes(patch.intro)) next.intro = patch.intro;
    this.settings = { ...this.settings, _room: next };
    store.set('larrp.settings', this.settings);
    this.changed();
  }
  activePlayers() {
    return this.players.filter((p) => this.mode === 'local' || this.origin === 'local' || p.connected || p.id === this.hostPid);
  }
  startError() {
    setFamily(this.prefs.family);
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
  // Başlat: gerekiyorsa önce kısa anlatım, sonra oyun
  start() {
    this.introErr = null;
    const err = this.startError();
    if (err) return err;
    const seen = store.get('larrp.played', []);
    const how = this.prefs.intro;
    if (how === 'hep' || (how === 'ilk' && !seen.includes(this.gameId))) {
      this.intro = { id: this.gameId, until: Date.now() + INTRO_MS, done: {} };
      this.lastSent = {};
      this.changed();
      return null;
    }
    return this.launch();
  }
  introDone(pid) {
    if (!this.intro || !this.players.some((p) => p.id === pid)) return;
    this.intro.done[pid] = true;
    if (this.activePlayers().every((p) => this.intro.done[p.id])) this.launch();
    else this.changed();
  }
  cancelIntro() {
    this.intro = null;
    this.snowRound = rid(8);
    this.changed();
  }
  launch() {
    this.intro = null;
    this.snowRound = rid(8);
    const err = this.startError();
    if (err) {
      this.introErr = err;
      this.changed();
      return err;
    }
    this.introErr = null;
    const G = getGame(this.gameId);
    const seen = store.get('larrp.played', []);
    if (!seen.includes(G.id)) store.set('larrp.played', [...seen, G.id]);
    try {
      const players = this.activePlayers().map((p) => ({ id: p.id, name: p.name }));
      const state = G.setup(players, this.settingsFor(), this.ctx());
      this.game = { id: G.id, state };
      this.fitTimers();
      this.lastSent = {};
      this.changed();
      return null;
    } catch (e) {
      console.error(e);
      return e.message || 'Oyun başlatılamadı';
    }
  }
  endGame() {
    this.intro = null;
    this.game = null;
    this.snowRound = rid(8);
    // çok telefonlu oda oyun ortasında tek telefona geçtiyse lobide eski hâline döner
    if (this.origin === 'net') this.mode = 'net';
    this.changed();
  }
  // Çok telefon ↔ tek telefon geçişi (oyun sürerken)
  setMode(mode) {
    this.mode = mode;
    if (this.game && 'local' in this.game.state) this.game.state.local = mode === 'local';
    this.fitTimers();
    this.lastSent = {};
    this.changed();
  }
  // Tek telefonda telefon elden ele dolaşır: gizli yazma/oylama adımlarının süresi işlemez.
  // Hangi sürelerin kapanacağını oyun söyler (localOff); çok telefona dönünce ayarlar geri gelir.
  fitTimers() {
    if (!this.game) return;
    const st = this.game.state;
    const off = typeof this.G.localOff === 'function' ? this.G.localOff(st) : this.G.localOff;
    if (!off) return;
    if (this.mode === 'local' || this.origin === 'local') {
      if (!st._netTimes) st._netTimes = Object.fromEntries(off.map((k) => [k, st.s[k]]));
      for (const k of off) st.s[k] = 0;
      st.timer = null;
    } else if (st._netTimes) {
      Object.assign(st.s, st._netTimes);
      delete st._netTimes;
    }
  }
  // Oyun sürerken biri çıktı ve oyun artık doğru oynanamıyorsa moderatöre söylenecek uyarı
  warning() {
    if (!this.game || (this.game.state.phase === 'end')) return null;
    const G = this.G;
    const n = this.players.filter((p) => this.inGame(p.id)).length;
    if (n < G.min) return `${G.name} en az ${G.min} kişiyle oynanır, oyunda ${n} kişi kaldı. Oyunu bitirip lobiye dönebilirsin.`;
    return (G.warn && G.warn(this.game.state)) || null;
  }
  ctx() {
    return { mode: this.mode, hostMode: this.hostMode, hostPid: this.hostPid, now: Date.now() };
  }
  act(actor, a) {
    if (!this.game || !a) return;
    // "Yeniden oyna" takım oyunlarında lobiye döner; kayıtlı takımlar hazır gelir
    if (a.type === '__lobby' && actor === 'host') return this.endGame();
    setFamily(this.prefs.family);
    try {
      this.G.act(this.game.state, actor, a, this.ctx());
    } catch (e) {
      console.error('act error', e);
    }
    this.changed();
  }
  tick() {
    if (this.intro && Date.now() >= this.intro.until) this.launch();
    this.backup();
    if (!this.game || !this.G.tick) return;
    setFamily(this.prefs.family);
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
      ep: this.epoch,
      players: this.players.map(({ id, name, connected, av }) => ({ id, name, connected, av, host: id === this.hostPid, mod: id === this.modPid })),
      gameId: this.game ? this.game.id : this.gameId,
      settings: this.settingsFor(this.game ? this.game.id : this.gameId),
      prefs: this.prefs,
      evening: this.game || !this.evening ? undefined : { rows: standings(this.evening), games: this.evening.log.length, log: this.evening.log.slice(-12) },
    };
  }
  viewFor(pid) {
    const v = this.baseView(pid);
    if (this.intro) return { ...v, stage: 'intro', intro: this.introView(pid) };
    if (!this.game) {
      if (winter && this.snowPlayers.has(pid)) {
        v.snow = { round: this.snowRound, targets: this.snowTargets(pid).map(p => p.id) };
      }
      if (v.isMod) return { ...v, stage: 'lobby', startErr: this.introErr || this.startError(), active: this.activePlayers().map(({ id, name }) => ({ id, name })), origin: this.origin };
      return { ...v, stage: 'lobby' };
    }
    const inGame = this.inGame(pid);
    const out = {
      ...v,
      stage: 'game',
      spectator: !inGame,
      turn: inGame && this.turnOf(pid),
      g: inGame ? this.G.playerView(this.game.state, pid, this.ctx()) : this.G.tableView(this.game.state, this.ctx()),
    };
    // moderatör oyuncu, moderatör ekranındaki kontrolleri (herkese açık masa görünümü) de alır
    if (v.isMod) out.warn = this.warning();
    if (v.isMod) out.table = inGame ? this.G.tableView(this.game.state, this.ctx()) : out.g;
    return out;
  }
  introView(pid) {
    const all = this.origin === 'local' ? [] : this.activePlayers();
    return { id: this.intro.id, until: this.intro.until, me: !!this.intro.done[pid], done: all.filter((p) => this.intro.done[p.id]).length, total: all.length };
  }
  // Bu oyuncudan bir hamle bekleniyor mu (ses/titreşim uyarısı için)
  turnOf(pid) {
    const st = this.game.state;
    try {
      if (this.G.waits) return this.G.waits(st).includes(pid);
      // anon adımlar gizlidir (ör. Cadı): telefonu ötmesin, kim olduğu anlaşılır
      return this.pending().some((x) => x.pid === pid && !x.anon);
    } catch { return false; }
  }

  // ---------- akşam skoru ----------
  recordEvening() {
    const g = this.game;
    if (!g) return;
    let r = null;
    try { r = outcome(g.id, g.state); } catch (e) { console.error('evening', e); }
    if (!r) { delete g.counted; return; }
    if (g.counted) return;
    g.counted = true;
    this.evening ||= emptyEvening();
    addGame(this.evening, g.id, g.state, r);
  }
  resetEvening() {
    this.evening = null;
    this.changed();
  }

  // ---------- moderatör yedeği ve devri ----------
  // Moderatör cihazı kapanırsa oda ölmesin: şifreli yedek bir-iki telefona, anahtarı DİĞER telefonlara gider.
  // Böylece hiç kimse tek başına yedeği açıp gizli rollere bakamaz.
  async backup() {
    if (this.origin !== 'net' || !this.transport || this.sealed || this.closed || this._bkBusy || !canSeal()) return;
    const now = Date.now();
    if (now - (this._bkAt || 0) < BACKUP_MS) return;
    const on = this.players.filter((p) => p.connected && p.id !== this.hostPid);
    if (on.length < 2) return;
    // önce moderatör oyuncu, sonra katılma sırası; en az bir kişi anahtar için kalır
    const order = [...on].sort((a, b) => (b.id === this.modPid) - (a.id === this.modPid));
    const deps = order.slice(0, on.length >= 4 ? 2 : 1).map((p) => p.id);
    const sig = deps.join() + '|' + on.map((p) => p.id).sort().join();
    if (!this.dirty && sig === this._bkSig) return;
    this._bkAt = now;
    this._bkBusy = true;
    this.dirty = false;
    this.ownKey();
    try {
      if (deps.join() !== this._bkDeps) {
        this._bkDeps = deps.join();
        this._bkKey = newKey(); // yedek sahibi değişince eski anahtarı bilen yeni yedeği açamasın
      }
      const s = await seal(this._bkKey, { ...this.toJSON(), at: Date.now() });
      if (this.closed) return;
      for (const p of on) this.transport.send(p.id, deps.includes(p.id) ? { t: 'bk', s } : { t: 'bkkey', k: this._bkKey });
      this._bkSig = sig;
    } catch (e) {
      console.warn('backup', e);
    } finally {
      this._bkBusy = false;
    }
  }
  // Yedekle açılan yeni moderatör: anahtarı getiren ilk oyuncuyla kilit açılır
  async tryUnseal(pid, msg) {
    this._wait ||= new Map();
    this._wait.set(pid, msg);
    let d = null;
    if (typeof msg.bk === 'string') try { d = await unseal(msg.bk, this.sealed); } catch {}
    if (!this.sealed || !d || d.code !== this.code) return;
    this.sealed = null;
    this.adopt(d);
    // yedek açılırken gelenler de şimdi içeri alınır; kimliğini kanıtlayamayan giremez
    for (const [p, m] of this._wait) {
      if (this.auth(p, (this.keys || {})[p])) this.onMessage(p, m);
      else this.transport && this.transport.send(p, { t: 'denied' });
    }
    this._wait = null;
  }
  // Başka cihazdan gelen oda durumunu bu cihazda sürdür
  adopt(d) {
    for (const k of ['players', 'modPid', 'gameId', 'game', 'evening']) this[k] = d[k] || (k === 'players' ? [] : null);
    this.settings = migrateSettings(d.settings || {});
    if (this.modPid === this.hostPid) this.modPid = null;
    for (const p of this.players) {
      p.connected = p.id === this.hostPid;
      p.av = okAvatar(p.av) || this.freeAvatar();
    }
    // saatler farklı olabilir ve arada zaman geçti: süreler yedeğin alındığı andan devam etsin
    if (this.game && d.at) shiftTimes(this.game.state, Date.now() - d.at);
    if (this.game && d.mode && d.mode !== this.mode) this.setMode(this.mode);
    this.lastSent = {};
    this.changed();
  }
  static takeOver({ code, net, sealed, pid, epoch }) {
    return new Room({ code, net, sealed, epoch, hostMode: 'player', hostPid: pid });
  }
  static handedTo(d) {
    const r = new Room({ code: d.code, net: d.net, epoch: d.epoch, hostMode: 'player', hostPid: d.hostPid, gameId: d.gameId });
    r.adopt(d);
    return r;
  }
  // Devirden/çökmeden sonra eski moderatör aynı oyuncu olarak dönebilsin diye anahtarı da taşınır
  ownKey() {
    const me = this.players.find((p) => p.id === this.hostPid);
    if (!me || me.key) return;
    me.key = store.get('larrp.key') || rid(24);
    store.set('larrp.key', me.key);
  }
  // İsteyerek devir: durum doğrudan yeni telefona gider, o "aldım" deyince bu cihaz çekilir
  handOver(pid) {
    const p = this.players.find((x) => x.id === pid);
    if (!p || !p.connected || !this.transport) return false;
    this.ownKey();
    this._handTo = pid;
    this.transport.send(pid, { t: 'handover', room: { ...this.toJSON(), epoch: this.epoch + 1, hostPid: pid, at: Date.now() } });
    return true;
  }
  handedOver(pid) {
    if (pid !== this._handTo) return;
    this.handed = (this.players.find((p) => p.id === pid) || {}).name || '?';
    this.lost();
  }
  // 'Kod başka cihazda açık' ekranından yeniden dene
  retryOnline() {
    if (this.transport) this.transport.close(false);
    this.transport = null;
    this.status = 'connecting';
    this.goOnline();
  }
  // Oda artık başka cihazda: herkese "kapandı" demeden çekil
  lost() {
    if (this.closed) return;
    const t = this.transport, subs = [...this.listeners];
    this.transport = null;
    this.close(true);
    this.status = 'taken';
    if (t) t.close(false);
    subs.forEach((f) => f());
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
