// Oyuncu istemcisi: moderatöre bağlanır, sadece kendisine gelen görünümü gösterir.
import { clientTransport } from '../net/index.js';
import { store, rid, clock } from './util.js';

const KEY = 'larrp.client';

export class Client {
  constructor({ code, net, name, pid }) {
    this.code = code;
    this.net = net || 'p2p';
    this.name = name;
    this.pid = pid || store.get('larrp.pid') || 'p_' + rid(8);
    store.set('larrp.pid', this.pid);
    this.view = null;
    this.status = 'connecting';
    this.ended = null; // 'kicked' | 'closed' | 'full'
    this.listeners = new Set();
    this.t = null;
    store.set(KEY, { code, net: this.net, name, at: Date.now() });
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
      this.t = await clientTransport(this.net, this.code, this.pid, () => this.name, {
        onMessage: (m) => this.onMessage(m),
        onStatus: (s) => {
          if (this.ended) return;
          this.status = s;
          this.emit();
        },
      });
    } catch (e) {
      this.status = 'error';
      this.error = e.message || String(e);
      this.emit();
    }
  }
  onMessage(m) {
    if (!m || this.ended) return;
    if (m.now) clock.offset = m.now - Date.now();
    if (m.t === 'view') {
      this.view = m.v;
      this.status = 'online';
      this.emit();
    } else if (m.t === 'err') {
      this.modErr = m.msg;
      this.emit();
    } else if (m.t === 'kicked' || m.t === 'closed' || m.t === 'full') {
      this.ended = m.t;
      Client.forget();
      this.emit();
      setTimeout(() => this.t && this.t.close(), 200);
    }
  }
  act(a) {
    this.t && this.t.send({ t: 'act', a });
  }
  // moderatör yetkisi verilmiş oyuncunun komutları (ayar, oyun seçimi, başlatma, masa kontrolleri)
  mod(op, data = {}) {
    if (op === 'start') this.modErr = null;
    this.t && this.t.send({ t: 'mod', op, ...data });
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
