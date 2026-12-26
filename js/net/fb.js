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
  if (!cfg) throw new Error('Bulut ayarı bulunamadı. Moderatörden davet linkini yeniden iste.');
  // ayar değişirse eski uygulamayı kullanma: her veritabanı için ayrı uygulama
  const name = 'larrp ' + cfg.databaseURL + ' ' + cfg.apiKey;
  const app = appMod.getApps().find((a) => a.name === name) || appMod.initializeApp(cfg, name);
  return { db: dbMod.getDatabase(app), ...dbMod };
}

const ROOT = 'larrp';

export async function hostFB(code, cfg, h) {
  const f = await load(cfg);
  const { db, ref, set, get, remove, onChildAdded, onValue, onDisconnect } = f;
  const base = `${ROOT}/${code}`;
  h.onStatus('connecting');
  // oda başka cihaza taşındıysa eski moderatör geri gelip onu ezmesin
  let epoch = (h.epoch && h.epoch()) || 0;
  const was = (await get(ref(db, `${base}/meta`))).val();
  if (was && (was.epoch || 0) > epoch && was.hostOnline) {
    h.onStatus('taken', 'Oda başka bir cihaza taşındı.');
    return { kind: 'fb', send() {}, online: () => false, close() {} };
  }
  epoch = Math.max(epoch, (was && was.epoch) || 0);
  await set(ref(db, `${base}/meta`), { created: Date.now(), epoch, hostOnline: false });
  let live = true;

  const known = new Map(); // pid -> { key, sid }
  const offIn = onChildAdded(ref(db, `${base}/in`), (snap) => {
    const m = snap.val();
    if (!live) return;
    remove(snap.ref).catch(() => {});
    if (!m || !m.pid) return;
    let msg;
    try { msg = JSON.parse(m.s); } catch { return; }
    const deny = () => set(ref(db, `${base}/out/${m.k || m.pid}`), { s: JSON.stringify({ t: 'denied', sid: m.sid }) }).catch(() => {});
    if (msg.t === 'hello') {
      if (!h.auth(m.pid, m.k)) return deny();
      const old = known.get(m.pid);
      if (old && old.sid && old.sid !== m.sid) set(ref(db, `${base}/out/${old.key}`), { s: JSON.stringify({ t: 'replaced', sid: old.sid }) }).catch(() => {});
      known.set(m.pid, { key: m.k || m.pid, sid: m.sid });
      h.onMessage(m.pid, { t: 'join', name: msg.name, av: msg.av, snow: msg.snow, bk: msg.bk, ep: msg.ep });
    } else {
      const who = known.get(m.pid);
      if (who && who.key === (m.k || m.pid) && who.sid === m.sid) h.onMessage(m.pid, msg);
    }
  });
  const offP = onValue(ref(db, `${base}/presence`), (snap) => {
    const v = snap.val() || {};
    for (const pid of [...known.keys()]) if (!v[pid]) { known.delete(pid); h.onPresence(pid, false); }
  });
  const offE = onValue(ref(db, `${base}/meta/epoch`), (s) => {
    if (live && (s.val() || 0) > epoch) {
      live = false;
      onDisconnect(ref(db, `${base}/meta/hostOnline`)).cancel?.();
      h.onStatus('taken', 'Oda başka bir cihaza taşındı.');
    }
  });
  const offC = onValue(ref(db, '.info/connected'), (s) => {
    if (!live) return;
    if (s.val()) {
      // onDisconnect bir kez çalışır; her bağlantıda yeniden kur
      onDisconnect(ref(db, `${base}/meta/hostOnline`)).set(false);
      set(ref(db, `${base}/meta/hostOnline`), true).catch(() => {});
      h.onStatus('online');
    } else h.onStatus('reconnecting');
  });

  return {
    kind: 'fb',
    send(pid, msg) {
      if (msg.t === 'ping') return;
      const who = known.get(pid);
      set(ref(db, `${base}/out/${who ? who.key : pid}`), { s: JSON.stringify(msg) }).catch((e) => console.warn(e));
    },
    online: (pid) => known.has(pid),
    close(wipe = false) {
      offIn(); offP(); offC(); offE();
      if (live) set(ref(db, `${base}/meta/hostOnline`), false).catch(() => {});
      if (wipe && live) remove(ref(db, base)).catch(() => {});
    },
  };
}

export async function joinFB(code, cfg, { pid, key, sid }, getHello, h) {
  const f = await load(cfg);
  const { db, ref, set, push, onValue, onDisconnect } = f;
  const base = `${ROOT}/${code}`;
  const pres = ref(db, `${base}/presence/${pid}/${sid}`); // sekme başına: biri kapanınca diğeri düşmesin
  const post = (msg) => push(ref(db, `${base}/in`), { pid, k: key, sid, s: JSON.stringify(msg) });
  const hello = () => Promise.resolve(post({ ...getHello(), t: 'hello' })).catch(() => {});
  h.onStatus('connecting');

  const offC = onValue(ref(db, '.info/connected'), (s) => {
    if (s.val()) {
      onDisconnect(pres).remove();
      set(pres, true);
      hello();
      h.onStatus('online');
    } else h.onStatus('offline');
  });
  const offOut = onValue(ref(db, `${base}/out/${key}`), (s) => {
    const v = s.val();
    if (!v) return;
    let m;
    try { m = JSON.parse(v.s); } catch { return; }
    if (m.sid && m.sid !== sid) return; // başka sekmeye yazılmış
    h.onMessage(m);
  });
  let hostGone = false;
  const offMeta = onValue(ref(db, `${base}/meta/hostOnline`), (s) => {
    if (!s.val()) {
      hostGone = true;
      h.onStatus('nohost');
    } else if (hostGone) {
      // moderatör sayfası geri geldi: bizi tanıması için yeniden selam ver
      hostGone = false;
      hello();
    }
  });

  return {
    send(msg) {
      Promise.resolve(post(msg)).catch(() => {});
    },
    reconnect: hello,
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
