// Oyuncu istemcisi: moderatöre bağlanır, sadece kendisine gelen görünümü gösterir.
import { winter, SNOW_DURATION } from './season.js';
import { clientTransport } from '../net/index.js';
import { store, rid, clock } from './util.js';
import { myAvatar, setMyAvatar } from './avatar.js';

const KEY = 'larrp.client';

// Ekrandaki adımın imzası: bağlantı koptuğunda yapılan hamle, yalnız aynı adıma dönülürse gönderilir
const stepOf = (v) => {
  const g = (v && v.g) || {};
  return v ? JSON.stringify([v.stage, v.gameId, g.phase, g.round, g.turn, g.cardNo, g.cardId, g.wordNo, g.step, g.day, g.race, g.key, g.rpKey, g.stage, g.match && g.match.step]) : '';
};

export class Client {
  constructor({ code, net, name, pid, fb }) {
    this.code = code;
    this.net = net || 'p2p';
    this.name = name;
    this.pid = pid || store.get('larrp.pid') || 'p_' + rid(8);
    store.set('larrp.pid', this.pid);
    // kimliğin gizli anahtarı: diğer oyuncular kimliği görse de yerimize giremez
    this.key = store.get('larrp.key') || rid(24);
    store.set('larrp.key', this.key);
    this.sid = rid(8);
    this.fb = fb || null; // davet linkinden gelen Firebase ayarı
    this.fresh = false; // son bağlantıdan beri güncel görünüm geldi mi
    this.backup = null; // moderatörün şifreli yedeği (yalnız yedek sahibi telefonlarda)
    this.bkKey = null; // yedeğin anahtarı (diğer telefonlarda)
    this.lostAt = 0; // moderatörle bağlantı ne zaman koptu
    this.onRoom = null; // oda bu telefona devredilince çağrılır
    this.queue = [];
    this.view = null;
    this.status = 'connecting';
    this.ended = null; // 'kicked' | 'closed' | 'full' | 'replaced' | 'denied'
    this.listeners = new Set();
    this.t = null;
    store.set(KEY, { code, net: this.net, name, fb: this.fb || undefined, at: Date.now() });
  }
  static saved() {
    const s = store.get(KEY);
    if (s && Date.now() - (s.at || 0) < 1000 * 60 * 60 * 6) return s;
    return null;
  }
  static forget() {
    store.del(KEY);
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit() {
    this.listeners.forEach((f) => f());
  }
  async connect() {
    try {
      this.t = await clientTransport(this.net, this.code, { pid: this.pid, key: this.key, sid: this.sid }, () => ({ name: this.name, av: myAvatar(), snow: winter, bk: this.bkKey || undefined }), {
        onMessage: (m) => this.onMessage(m),
        onStatus: (s) => {
          if (this.ended) return;
          if (s !== 'online') {
            this.fresh = false;
            this.lostAt ||= Date.now();
          }
          this.status = s;
          this.emit();
        },
      }, this.fb);
      if (this.ended) this.t.close();
    } catch (e) {
      this.status = 'error';
      this.error = e.message || String(e);
      this.emit();
    }
  }
  onMessage(m) {
    if (!m || this.ended) return;
    if (m.t === 'snowMiss') {
      if (this.fresh && this.view?.snow?.round === m.round) {
        this.snowMiss = m.to;
        this.emit();
      }
      return;
    }
    if (m.t === 'snow') {
      const v = this.view;
      if (winter && this.fresh && v?.stage === 'lobby' && v.snow && m.round === v.snow.round &&
          !v.isMod && !v.isHost && Math.abs(clock.now() - m.now) < 2500) {
        this.hit = { from: m.from, until: Date.now() + SNOW_DURATION };
        this.emit();
      }
      return;
    }
    if (m.now) clock.offset = m.now - Date.now();
    if (m.t === 'bk') {
      this.backup = typeof m.s === 'string' ? m.s : null;
      this.bkKey = null;
      return;
    }
    if (m.t === 'bkkey') {
      this.bkKey = m.k;
      this.backup = null;
      return;
    }
    if (m.t === 'handover' && m.room && m.room.hostPid === this.pid) {
      this.t.send({ t: 'took' });
      this.ended = 'moved';
      Client.forget();
      setTimeout(() => { this.t.close(); this.onRoom && this.onRoom(m.room); }, 350);
      return;
    }
    if (m.t === 'view') {
      this.lostAt = 0;
      this.view = m.v;
      if (m.v.stage !== 'lobby' || m.v.isMod || m.v.isHost) this.hit = null;
      this.status = 'online';
      this.fresh = true;
      const step = stepOf(m.v);
      for (const q of this.queue.splice(0)) if (q.step === step) this.t.send(q.msg);
      this.emit();
    } else if (m.t === 'err') {
      this.modErr = m.msg;
      this.emit();
    } else if (['kicked', 'closed', 'full', 'replaced', 'denied'].includes(m.t)) {
      this.ended = m.t;
      // 'replaced': kayıt artık diğer sekmenin, silme
      if (m.t !== 'replaced') Client.forget();
      this.emit();
      setTimeout(() => this.t && this.t.close(), 200);
    }
  }
  send(msg) {
    if (!this.t) return;
    if (this.fresh) return this.t.send(msg);
    this.queue.push({ step: stepOf(this.view), msg });
    if (this.queue.length > 20) this.queue.shift();
  }
  act(a) {
    this.send({ t: 'act', a });
  }
  // moderatör yetkisi verilmiş oyuncunun komutları (ayar, oyun seçimi, başlatma, masa kontrolleri)
  mod(op, data = {}) {
    if (op === 'start') this.modErr = null;
    this.send({ t: 'mod', op, ...data });
  }
  throwSnow(to) {
    // Bağlantı koptuğunda kartopu sıraya alınmaz.
    const v = this.view;
    if (!winter || !this.t || !this.fresh || v?.stage !== 'lobby' || !v.snow?.targets.includes(to)) return false;
    this.snowMiss = null;
    this.t.send({ t: 'snow', round: v.snow.round, to });
    return true;
  }
  setAvatar(a) {
    setMyAvatar(a);
    this.send({ t: 'me', av: a });
  }
  leave() {
    this.t && this.t.send({ t: 'leave' });
    Client.forget();
    setTimeout(() => this.t && this.t.close(), 200);
  }
  retry() {
    this.t && this.t.reconnect && this.t.reconnect();
  }
}
