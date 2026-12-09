// Firebase Realtime Database bağlantısı (isteğe bağlı, ücretsiz Spark planı yeterli)
// Tüm mesajlar JSON metni olarak saklanır; Firebase'in dizi/boş değer tuhaflıklarından etkilenmez.
const V = '10.12.2';
let sdkP = null;

async function load(cfg) {
  if (!sdkP) {
    sdkP = Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`),
    ]);
  }
  const [appMod, dbMod] = await sdkP;
  const app = appMod.getApps().find((a) => a.name === 'larrp') || appMod.initializeApp(cfg, 'larrp');
  return { db: dbMod.getDatabase(app), ...dbMod };
}

const ROOT = 'larrp';

export async function hostFB(code, cfg, h) {
  const f = await load(cfg);
  const { db, ref, set, remove, onChildAdded, onValue, onDisconnect } = f;
  const base = `${ROOT}/${code}`;
  h.onStatus('connecting');
  await set(ref(db, `${base}/meta`), { created: Date.now(), hostOnline: true });
  onDisconnect(ref(db, `${base}/meta/hostOnline`)).set(false);

  const known = new Set();
  const offIn = onChildAdded(ref(db, `${base}/in`), (snap) => {
    const m = snap.val();
    remove(snap.ref).catch(() => {});
    if (!m || !m.pid) return;
    let msg;
    try { msg = JSON.parse(m.s); } catch { return; }
    if (msg.t === 'hello') {
      known.add(m.pid);
      h.onMessage(m.pid, { t: 'join', name: msg.name });
    } else h.onMessage(m.pid, msg);
  });
  const offP = onValue(ref(db, `${base}/presence`), (snap) => {
    const v = snap.val() || {};
    for (const pid of known) if (!v[pid]) { known.delete(pid); h.onPresence(pid, false); }
  });
  const offC = onValue(ref(db, '.info/connected'), (s) => {
    if (s.val()) {
      set(ref(db, `${base}/meta/hostOnline`), true).catch(() => {});
      h.onStatus('online');
    } else h.onStatus('reconnecting');
  });

  return {
    kind: 'fb',
    send(pid, msg) {
      if (msg.t === 'ping') return;
      set(ref(db, `${base}/out/${pid}`), { s: JSON.stringify(msg) }).catch((e) => console.warn(e));
    },
    online: (pid) => known.has(pid),
    close(wipe = false) {
      offIn(); offP(); offC();
      if (wipe) remove(ref(db, base)).catch(() => {});
    },
  };
}

export async function joinFB(code, cfg, pid, getName, h) {
  const f = await load(cfg);
  const { db, ref, set, push, onValue, onDisconnect } = f;
  const base = `${ROOT}/${code}`;
  const pres = ref(db, `${base}/presence/${pid}`);
  h.onStatus('connecting');

  const offC = onValue(ref(db, '.info/connected'), (s) => {
    if (s.val()) {
      onDisconnect(pres).remove();
      set(pres, true);
      push(ref(db, `${base}/in`), { pid, s: JSON.stringify({ t: 'hello', name: getName() }) });
      h.onStatus('online');
    } else h.onStatus('offline');
  });
  const offOut = onValue(ref(db, `${base}/out/${pid}`), (s) => {
    const v = s.val();
    if (!v) return;
    try { h.onMessage(JSON.parse(v.s)); } catch {}
  });
  const offMeta = onValue(ref(db, `${base}/meta/hostOnline`), (s) => {
    if (s.val() === false) h.onStatus('nohost');
    if (s.val() === null) h.onStatus('nohost');
  });

  return {
    send(msg) {
      push(ref(db, `${base}/in`), { pid, s: JSON.stringify(msg) }).catch(() => {});
    },
    reconnect() {
      push(ref(db, `${base}/in`), { pid, s: JSON.stringify({ t: 'hello', name: getName() }) });
    },
    close() {
      offC(); offOut(); offMeta();
      set(pres, null).catch(() => {});
    },
  };
}

export async function testFB(cfg) {
  const f = await load(cfg);
  const { db, ref, set, get, remove } = f;
  const r = ref(db, `${ROOT}/_test_${Date.now()}`);
  await Promise.race([
    set(r, { ok: true }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('Zaman aşımı — veritabanı adresi veya kurallar hatalı olabilir')), 8000)),
  ]);
  const v = await get(r);
  await remove(r);
  return !!(v.val() && v.val().ok);
}
