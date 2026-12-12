// P2P bağlantı: moderatör cihazı sunucu gibi davranır (WebRTC, PeerJS ücretsiz eşleştirme sunucusu)
import { loadScript } from '../core/util.js';

const PEER_URL = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX = 'larrpgames-v1-';

// PeerJS'in JSON kanalı ~16 KB'tan büyük mesajı göndermez ve bağlantıyı hata ile düşürür
// (Sahte Ressam / Çizgi Zinciri gibi çizim içeren görünümler bu sınırı aşar). Büyük mesajı parçalara bölüp
// karşı tarafta birleştiriyoruz.
const CHUNK = 4000; // karakter; UTF-8'de en kötü durumda ~12 KB
let chunkSeq = 0;
function sendBig(conn, msg) {
  const s = JSON.stringify(msg);
  if (s.length <= CHUNK) return conn.send(msg);
  const id = ++chunkSeq + '.' + Math.random().toString(36).slice(2, 6);
  const n = Math.ceil(s.length / CHUNK);
  for (let i = 0; i < n; i++) conn.send({ t: '__c', id, i, n, d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
}
// parça geldiyse biriktirir; tamamlanınca asıl mesajı döndürür (tamamlanmadıysa null)
function joinChunk(store, msg) {
  if (!msg || msg.t !== '__c') return msg;
  let e = store.get(msg.id);
  if (!e) {
    // yarım kalmış eski parçaları temizle
    if (store.size > 20) store.clear();
    e = { parts: new Array(msg.n), got: 0 };
    store.set(msg.id, e);
  }
  if (e.parts[msg.i] == null) {
    e.parts[msg.i] = msg.d;
    e.got++;
  }
  if (e.got < msg.n) return null;
  store.delete(msg.id);
  try {
    return JSON.parse(e.parts.join(''));
  } catch {
    return null;
  }
}

const ICE = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  },
};

/**
 * Moderatör tarafı.
 * h: { onMessage(pid, msg), onPresence(pid, online), onStatus(status, detail) }
 */
export async function hostP2P(code, h) {
  await loadScript(PEER_URL);
  const conns = new Map(); // pid -> DataConnection
  let peer = null;
  let destroyed = false;
  let attempt = 0;

  function open() {
    if (destroyed) return;
    h.onStatus('connecting');
    peer = new window.Peer(PREFIX + code, { debug: 1, ...ICE });
    peer.on('open', () => {
      attempt = 0;
      h.onStatus('online');
    });
    peer.on('connection', (conn) => {
      const parts = new Map();
      conn.on('data', (raw) => {
        const msg = joinChunk(parts, raw);
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'hello' && msg.pid) {
          const old = conns.get(msg.pid);
          if (old && old !== conn) {
            try { old.close(); } catch {}
          }
          conn.pid = msg.pid;
          conns.set(msg.pid, conn);
          h.onMessage(msg.pid, { t: 'join', name: msg.name });
          return;
        }
        if (conn.pid) h.onMessage(conn.pid, msg);
      });
      const gone = () => {
        if (conn.pid && conns.get(conn.pid) === conn) {
          conns.delete(conn.pid);
          h.onPresence(conn.pid, false);
        }
      };
      conn.on('close', gone);
      conn.on('error', gone);
    });
    peer.on('disconnected', () => {
      // eşleştirme sunucusundan koptu; mevcut bağlantılar sürer, yeni katılım için yeniden bağlan
      if (destroyed) return;
      h.onStatus('reconnecting');
      setTimeout(() => {
        try { if (!destroyed && peer && !peer.destroyed) peer.reconnect(); } catch {}
      }, 1500);
    });
    peer.on('error', (err) => {
      if (destroyed) return;
      const t = err && err.type;
      if (t === 'peer-unavailable') return;
      if (t === 'unavailable-id') {
        // sayfa yenilendiyse eski kimlik birkaç saniye meşgul kalabilir
        h.onStatus('reconnecting', 'Oda kimliği serbest kalması bekleniyor…');
        try { peer.destroy(); } catch {}
        if (++attempt > 40) return h.onStatus('error', 'Bu oda kodu başka bir cihazda açık.');
        setTimeout(open, 1000);
        return;
      }
      if (['network', 'server-error', 'socket-error', 'socket-closed', 'browser-incompatible'].includes(t)) {
        h.onStatus('reconnecting', 'Bağlantı yeniden kuruluyor…');
        try { peer.destroy(); } catch {}
        attempt++;
        setTimeout(open, Math.min(10000, 1500 * attempt));
        return;
      }
      console.warn('peer error', err);
    });
  }
  open();

  // sayfa yenilenirken/kapanırken oda kimliğini hemen bırak ki yeniden açılınca beklemesin
  const onHide = () => {
    try { peer && peer.destroy(); } catch {}
  };
  const onShow = (e) => {
    if (e.persisted && !destroyed) open();
  };
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);

  const hb = setInterval(() => {
    const now = Date.now();
    for (const c of conns.values()) {
      if (c.open) {
        try { c.send({ t: 'ping', now }); } catch {}
      }
    }
  }, 4000);

  return {
    kind: 'p2p',
    send(pid, msg) {
      const c = conns.get(pid);
      if (c && c.open) {
        try { sendBig(c, msg); } catch {}
      }
    },
    online(pid) {
      const c = conns.get(pid);
      return !!(c && c.open);
    },
    close() {
      destroyed = true;
      clearInterval(hb);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
      try { peer && peer.destroy(); } catch {}
    },
  };
}

/**
 * Oyuncu tarafı. Kopunca kendiliğinden yeniden bağlanır.
 * h: { onMessage(msg), onStatus(status) }
 */
export async function joinP2P(code, pid, getName, h) {
  await loadScript(PEER_URL);
  let peer = null;
  let conn = null;
  let closed = false;
  let connecting = false;
  let lastSeen = 0;
  const queue = [];

  function newPeer() {
    return new Promise((res, rej) => {
      try { peer && peer.destroy(); } catch {}
      const p = new window.Peer({ debug: 1, ...ICE });
      peer = p;
      const to = setTimeout(() => rej(new Error('timeout')), 12000);
      p.on('open', () => {
        clearTimeout(to);
        res();
      });
      p.on('error', (e) => {
        if (e && e.type === 'peer-unavailable') {
          // moderatör henüz hazır değil: bekleyen denemeyi bırak, kısa süre sonra yeniden dene
          if (conn && !conn.open) {
            try { conn.close(); } catch {}
            conn = null;
          }
          connecting = false;
          h.onStatus('nohost');
          setTimeout(() => { if (!closed && !alive()) connect(); }, 1500);
        } else if (!p.open) {
          clearTimeout(to);
          rej(e);
        }
      });
      p.on('disconnected', () => {
        try { if (!closed && !p.destroyed) p.reconnect(); } catch {}
      });
    });
  }

  async function connect() {
    if (closed || connecting) return;
    connecting = true;
    if (!conn || !conn.open) h.onStatus('connecting');
    try {
      if (!peer || peer.destroyed || !peer.open) await newPeer();
    } catch {
      connecting = false;
      h.onStatus('offline');
      return;
    }
    const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    conn = c;
    const to = setTimeout(() => {
      if (!c.open) {
        try { c.close(); } catch {}
        if (conn === c) conn = null;
        connecting = false;
      }
    }, 6000);
    c.on('open', () => {
      clearTimeout(to);
      connecting = false;
      lastSeen = Date.now();
      c.send({ t: 'hello', pid, name: getName() });
      while (queue.length) sendBig(c, queue.shift());
      h.onStatus('online');
    });
    const parts = new Map();
    c.on('data', (raw) => {
      lastSeen = Date.now();
      const msg = joinChunk(parts, raw);
      if (msg) h.onMessage(msg);
    });
    const gone = () => {
      clearTimeout(to);
      if (conn === c) {
        conn = null;
        if (!closed) h.onStatus('offline');
      }
      connecting = false;
    };
    c.on('close', gone);
    c.on('error', gone);
  }

  const alive = () => conn && conn.open && Date.now() - lastSeen < 13000;
  const loop = setInterval(() => {
    if (closed) return;
    if (!alive() && !connecting) {
      if (conn) {
        try { conn.close(); } catch {}
        conn = null;
      }
      connect();
    }
  }, 2000);
  const onVis = () => {
    if (document.visibilityState === 'visible' && !alive() && !connecting) connect();
  };
  document.addEventListener('visibilitychange', onVis);
  connect();

  return {
    send(msg) {
      if (conn && conn.open) {
        try { sendBig(conn, msg); return; } catch {}
      }
      queue.push(msg);
      if (queue.length > 20) queue.shift();
    },
    reconnect() {
      if (conn) try { conn.close(); } catch {}
      conn = null;
      connecting = false;
      connect();
    },
    close() {
      closed = true;
      clearInterval(loop);
      document.removeEventListener('visibilitychange', onVis);
      try { conn && conn.close(); } catch {}
      try { peer && peer.destroy(); } catch {}
    },
  };
}
