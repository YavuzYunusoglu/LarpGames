// BOMBA MASASI — Bomba ekranda. Kılavuz sayfaları, kontroller ve bomba bilgileri farklı telefonlarda.
// Kimse tek başına çözemez: konuşun, bağırın, kablo kesin!
import { html, useState, useEffect } from '../lib.js';
import { shuffle, pick, rand, fmtTime, vibrate, clock, halfStep } from '../core/util.js';
import { Banner, useTick } from '../ui.js';
import { sound } from '../core/sound.js';
import { isAdmin, names } from './common.js';

// ---------- sabitler ----------
const WIRE_COLORS = ['kırmızı', 'mavi', 'sarı', 'beyaz', 'siyah'];
const BTN_COLORS = ['kırmızı', 'mavi', 'sarı', 'beyaz'];
const BTN_LABELS = ['BAS', 'TUT', 'DURDUR', 'PATLAT'];
const STRIP_COLORS = ['mavi', 'beyaz', 'sarı', 'kırmızı'];
const SIMON = ['kırmızı', 'mavi', 'yeşil', 'sarı'];
const CSS = { kırmızı: '#e5484d', mavi: '#3b82f6', sarı: '#f5c518', beyaz: '#f2f2f2', siyah: '#1b1b1b', yeşil: '#22c55e' };
const SYMS = ['Ω', 'Ψ', 'Ϙ', 'Ѫ', 'Ж', 'Ѭ', 'ƛ', 'Ϟ', 'Ѳ', '§', '¶', '©', '★', '☆', '♠', '♣', '♥', '♦', '☂', '☯', '♫', '⚑', '✿', '☀', '☾', '⌘', '∞', '∆', 'Ξ', 'Ѧ', 'Ӭ', 'Ҩ'];
const WORDS = ['KALEM', 'MASAL', 'BALIK', 'ELMAS', 'KAPAK', 'SEPET', 'TAVUK', 'KAVUN', 'ROKET', 'BARUT', 'DOLAP', 'HAVUZ', 'YATAK', 'ORMAN', 'ZAMAN', 'NOKTA', 'RADAR', 'SAHNE', 'TABAK', 'PERDE', 'MOTOR', 'KABLO', 'SAKAL', 'BULUT', 'MERAK', 'DUMAN', 'KAZAN', 'SALON', 'VAGON', 'ROBOT', 'LAZER', 'TUZAK', 'KANAT', 'BORAN', 'MANTO', 'KOLAY', 'SOKAK', 'FENER'];
const INDICATORS = ['KRM', 'ALF', 'DLT', 'ZNT', 'BTR'];
const POS4 = ['Sol üst', 'Sağ üst', 'Sol alt', 'Sağ alt'];
const ORD = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı'];
const MOD_INFO = {
  wires: { name: 'Kablolar', icon: '🔌' },
  button: { name: 'Büyük Düğme', icon: '🔴' },
  symbols: { name: 'Semboller', icon: '🔣' },
  password: { name: 'Şifre Çarkı', icon: '🔤' },
  simon: { name: 'Işık Dizisi', icon: '🚦' },
};

// ---------- bomba bilgisi (kenar bilgisi) ----------
function makeEdge() {
  const L = 'ABCDEFGHJKLMNPRSTUVYZ';
  const serial = `${pick(L)}${pick(L)}${rand(10)}${pick(L)}${pick(L)}${rand(10)}`;
  const inds = shuffle(INDICATORS).slice(0, rand(3)).map((n) => ({ n, lit: Math.random() < 0.5 }));
  return { serial, batteries: rand(5), inds };
}
const lastOdd = (e) => +e.serial[5] % 2 === 1;
const hasVowel = (e) => /[AEIOU]/.test(e.serial);
const litInd = (e, n) => e.inds.some((i) => i.n === n && i.lit);

// ---------- KABLOLAR ----------
function wireConds() {
  const c = () => pick(WIRE_COLORS);
  const k = 1 + rand(3);
  return pick([
    () => { const x = c(); return { t: `Hiç ${x} kablo yoksa`, f: (w) => !w.includes(x) }; },
    () => { const x = c(); return { t: `Tam olarak bir ${x} kablo varsa`, f: (w) => w.filter((y) => y === x).length === 1, has: x }; },
    () => { const x = c(); return { t: `Birden fazla ${x} kablo varsa`, f: (w) => w.filter((y) => y === x).length > 1, has: x }; },
    () => { const x = c(); return { t: `Son kablo ${x} ise`, f: (w) => w[w.length - 1] === x, has: x }; },
    () => { const x = c(); return { t: `İlk kablo ${x} ise`, f: (w) => w[0] === x, has: x }; },
    () => ({ t: 'Seri numarasının son rakamı TEK ise', f: (w, e) => lastOdd(e) }),
    () => ({ t: 'Seri numarasında sesli harf (A, E, I, O, U) varsa', f: (w, e) => hasVowel(e) }),
    () => ({ t: `Bombada ${k} taneden fazla pil varsa`, f: (w, e) => e.batteries > k }),
  ])();
}
function wireAction(n, has) {
  const opts = [];
  for (let i = 0; i < n; i++) opts.push({ t: `${ORD[i]} kabloyu kes`, f: () => i });
  opts.push({ t: 'son kabloyu kes', f: (w) => w.length - 1 });
  if (has) {
    opts.push({ t: `son ${has} kabloyu kes`, f: (w) => w.lastIndexOf(has) });
    opts.push({ t: `ilk ${has} kabloyu kes`, f: (w) => w.indexOf(has) });
  }
  return pick(opts);
}
function wireRules() {
  const out = {};
  for (let n = 3; n <= 6; n++) {
    const rules = [];
    const used = new Set();
    while (rules.length < 3) {
      const c = wireConds();
      // aynı koşul (ya da ikinci bir pil koşulu) hiç uygulanamayacak bir kural olur
      const id = c.t.includes('pil') ? 'pil' : c.t;
      if (used.has(id)) continue;
      used.add(id);
      rules.push({ cond: c, act: wireAction(n, c.has) });
    }
    out[n] = { rules, def: wireAction(n, null) };
  }
  return out;
}
function wireAnswer(rs, wires, edge) {
  const r = rs[wires.length];
  for (const x of r.rules) if (x.cond.f(wires, edge)) return x.act.f(wires);
  return r.def.f(wires);
}

// ---------- BÜYÜK DÜĞME ----------
function buttonRules() {
  const rules = [];
  const used = new Set();
  while (rules.length < 4) {
    const kind = rand(4);
    let r;
    if (kind === 0) { const c = pick(BTN_COLORS); r = { t: `Düğme ${c} ise`, f: (m) => m.color === c }; }
    else if (kind === 1) { const l = pick(BTN_LABELS); r = { t: `Düğmede “${l}” yazıyorsa`, f: (m) => m.label === l }; }
    else if (kind === 2) { const c = pick(BTN_COLORS), l = pick(BTN_LABELS); r = { t: `${c[0].toLocaleUpperCase('tr') + c.slice(1)} düğmede “${l}” yazıyorsa`, f: (m) => m.color === c && m.label === l, under: [`Düğme ${c} ise`, `Düğmede “${l}” yazıyorsa`] }; }
    else { const k = 1 + rand(3); r = { t: `Bombada ${k} taneden fazla pil varsa`, f: (m, e) => e.batteries > k }; }
    // tekrar eden ya da daha genel bir kuralın gölgesinde kalan kuralı koyma
    const id = kind === 3 ? 'pil' : r.t;
    if (used.has(id) || (r.under || []).some((x) => used.has(x))) continue;
    used.add(id);
    r.a = Math.random() < 0.5 ? 'tap' : 'hold';
    rules.push(r);
  }
  const ind = pick(INDICATORS);
  rules.splice(2, 0, { t: `Yanan bir ${ind} göstergesi varsa`, f: (m, e) => litInd(e, ind), a: Math.random() < 0.5 ? 'tap' : 'hold' });
  const digits = shuffle([1, 2, 3, 4, 5]);
  const strip = Object.fromEntries(STRIP_COLORS.map((c, i) => [c, digits[i]]));
  return { rules, def: 'hold', strip };
}
function buttonAnswer(R, m, e) {
  for (const r of R.rules) if (r.f(m, e)) return r.a;
  return R.def;
}

// ---------- SEMBOLLER ----------
function symbolColumns() {
  return Array.from({ length: 6 }, () => shuffle(SYMS).slice(0, 7));
}
function symbolInstance(cols) {
  for (let tries = 0; tries < 50; tries++) {
    const ci = rand(cols.length);
    const four = shuffle(cols[ci]).slice(0, 4);
    const others = cols.filter((c, i) => i !== ci && four.every((s) => c.includes(s)));
    if (others.length) continue;
    const order = [...four].sort((a, b) => cols[ci].indexOf(a) - cols[ci].indexOf(b));
    return { syms: shuffle(four), order, pressed: [] };
  }
  return null;
}

// ---------- ŞİFRE ÇARKI ----------
function passwordInstance() {
  const L = 'ABCDEFGHIKLMNOPRSTUVYZ';
  for (let tries = 0; tries < 100; tries++) {
    const target = pick(WORDS);
    const cols = [...target].map((ch) => shuffle([ch, ...shuffle([...L].filter((x) => x !== ch)).slice(0, 4)]));
    const fits = WORDS.filter((w) => [...w].every((ch, i) => cols[i].includes(ch)));
    if (fits.length === 1) return { target, cols, idx: cols.map(() => rand(5)) };
  }
  return null;
}

// ---------- IŞIK DİZİSİ ----------
function simonTable() {
  // [sesli harf var/yok][hata sayısı 0/1/2] → eşleme
  const t = {};
  for (const v of ['var', 'yok']) for (const s of [0, 1, 2]) {
    const perm = shuffle(SIMON);
    t[`${v}${s}`] = Object.fromEntries(SIMON.map((c, i) => [c, perm[i]]));
  }
  return t;
}

// ---------- oyun kurulumu ----------
const DIFF = {
  kolay: ['wires', 'button', 'symbols'],
  orta: ['wires', 'button', 'symbols', 'password'],
  zor: ['wires', 'button', 'symbols', 'password', 'simon'],
};

function newBomb(st) {
  const edge = makeEdge();
  const manual = { wires: wireRules(), button: buttonRules(), cols: symbolColumns(), simon: simonTable() };
  let kinds = DIFF[st.s.difficulty] || DIFF.orta;
  if (st.s.difficulty === 'rastgele') kinds = shuffle(Object.keys(MOD_INFO)).slice(0, 4);
  const mods = kinds.map((k, i) => {
    const m = { id: i, kind: k, solved: false };
    if (k === 'wires') {
      const n = 3 + rand(4);
      m.wires = Array.from({ length: n }, () => pick(WIRE_COLORS));
      m.cut = [];
      m.answer = wireAnswer(manual.wires, m.wires, edge);
    } else if (k === 'button') {
      m.color = pick(BTN_COLORS);
      m.label = pick(BTN_LABELS);
      m.answer = buttonAnswer(manual.button, m, edge);
      m.hold = null;
    } else if (k === 'symbols') Object.assign(m, symbolInstance(manual.cols));
    else if (k === 'password') Object.assign(m, passwordInstance());
    else if (k === 'simon') {
      m.seq = Array.from({ length: 3 + rand(3) }, () => pick(SIMON));
      m.stage = 1;
      m.input = 0;
    }
    return m;
  });
  // görev dağıtımı: kılavuz ≠ kontrol
  const P = shuffle(st.players);
  const n = P.length;
  const shift = n > 1 ? Math.max(1, Math.floor(n / 2)) : 0;
  const jobs = Object.fromEntries(P.map((p) => [p, { manuals: [], ctrls: [], edge: false }]));
  mods.forEach((m, i) => {
    m.manualBy = P[i % n];
    m.ctrlBy = P[(i + shift) % n];
    jobs[m.manualBy].manuals.push(i);
    jobs[m.ctrlBy].ctrls.push(i);
  });
  const load = (p) => jobs[p].manuals.length + jobs[p].ctrls.length;
  const edgeHolder = [...P].sort((a, b) => load(a) - load(b))[0];
  jobs[edgeHolder].edge = true;
  for (const p of P) if (load(p) === 0) jobs[p].edge = true;

  const ms = st.s.minutes * 60000;
  Object.assign(st, {
    edge, manual, mods, jobs, strikes: 0, phase: 'ready', timer: { running: false, remaining: ms }, flash: null, result: null,
  });
}

function strike(st, why) {
  st.strikes++;
  st.flash = { at: Date.now(), text: `💥 HATA: ${why}` };
  if (st.strikes >= st.s.maxStrikes) boom(st, 'Çok fazla hata yapıldı!');
}
function boom(st, why) {
  st.phase = 'boom';
  st.timer = { running: false, remaining: Math.max(0, st.timer.running ? st.timer.deadline - Date.now() : st.timer.remaining) };
  st.result = { win: false, why };
}
function checkWin(st) {
  if (st.mods.every((m) => m.solved)) {
    const left = st.timer.deadline - Date.now();
    st.phase = 'won';
    st.timer = { running: false, remaining: left };
    st.result = { win: true, left };
    st.best = Math.max(st.best || 0, left);
    st.wins = (st.wins || 0) + 1;
  }
}
const remaining = (st) => (st.timer.running ? st.timer.deadline - Date.now() : st.timer.remaining);

const game = {
  id: 'bomb',
  name: 'Bomba Masası',
  emoji: '💣',
  color: '#ff4d4d',
  screen: true, // bomba ortak ekranda durur
  noLocal: true,
  min: 2,
  max: 8,
  tagline: 'Bomba ekranda, kurallar telefonlara dağılmış. Konuşmadan çözemezsiniz!',
  rules: [
    ['Amaç', 'Süre bitmeden bombadaki tüm modülleri etkisiz hale getirin. Hepiniz aynı takımdasınız.'],
    ['Bilgi dağınık', 'Bomba sadece ekranda görünür. Her modülün KILAVUZ sayfası bir telefonda, KONTROLLERİ başka bir telefonda. Seri numarası, pil sayısı ve göstergeler (bomba bilgisi) ise bir başka kişide. Kimse tek başına çözemez.'],
    ['Nasıl oynanır', 'Kılavuzu tutan kişi ekrana bakan arkadaşlarına sorular sorar (“Kaç kablo var? Son kablo ne renk?”), kuralı okur; kontrolleri tutan kişi doğru hamleyi yapar.'],
    ['Hata', 'Yanlış hamle hata sayılır. Ayardaki hata sınırına ulaşılırsa ya da süre biterse bomba patlar.'],
    ['Modüller', '🔌 Kablolar: doğru kabloyu kes. 🔴 Büyük Düğme: bas-bırak ya da basılı tut ve doğru anda bırak. 🔣 Semboller: dört sembole doğru sırayla bas. 🔤 Şifre Çarkı: harfleri çevirip doğru kelimeyi bul. 🚦 Işık Dizisi: yanan ışıklara karşılık gelen renklere bas.'],
    ['Tekrar oynanabilirlik', 'Kurallar her bombada yeniden üretilir — bir önceki bombanın kılavuzunu ezberlemek işe yaramaz!'],
  ],
  schema: [
    { key: 'difficulty', type: 'select', label: 'Zorluk', options: [['kolay', 'Kolay (3 modül)'], ['orta', 'Orta (4)'], ['zor', 'Zor (5)'], ['rastgele', 'Rastgele 4']] },
    { key: 'minutes', type: 'number', label: 'Süre', min: 1, step: halfStep, max: 10, unit: 'dk' },
    { key: 'maxStrikes', type: 'number', label: 'Hata hakkı', min: 1, max: 5 },
  ],
  defaults: { difficulty: 'orta', minutes: 5, maxStrikes: 3 },
  setup(players, s) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, bombs: 0 };
    newBomb(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    if (a.type === 'start') {
      if (isAdmin(actor) && st.phase === 'ready') {
        st.phase = 'play';
        st.bombs++;
        st.timer = { running: true, deadline: Date.now() + st.timer.remaining, remaining: st.timer.remaining };
      }
      return;
    }
    if (a.type === 'again') {
      if (isAdmin(actor) && (st.phase === 'won' || st.phase === 'boom')) newBomb(st);
      return;
    }
    if (st.phase !== 'play') return;
    const m = st.mods[a.mod];
    if (!m || m.solved || (m.ctrlBy !== me && !isAdmin(actor))) return;
    switch (a.type) {
      case 'cut':
        if (m.kind !== 'wires' || m.cut.includes(a.i) || a.i < 0 || a.i >= m.wires.length) break;
        m.cut.push(a.i);
        if (a.i === m.answer) m.solved = true;
        else strike(st, `${ORD[a.i]} kablo yanlıştı`);
        break;
      case 'btnDown':
        if (m.kind !== 'button' || m.hold) break;
        m.hold = { since: Date.now(), strip: pick(STRIP_COLORS) };
        break;
      case 'btnUp': {
        if (m.kind !== 'button' || !m.hold) break;
        const dur = Date.now() - m.hold.since;
        const strip = m.hold.strip;
        m.hold = null;
        if (m.answer === 'tap') {
          if (dur < 1000) m.solved = true;
          else strike(st, 'Düğme basılı tutulmamalıydı');
        } else {
          if (dur < 700) { strike(st, 'Düğme basılı tutulmalıydı'); break; }
          const d = String(st.manual.button.strip[strip]);
          const now = remaining(st);
          const shown = [fmtTime(now), fmtTime(now + 700)];
          if (shown.some((x) => x.includes(d))) m.solved = true;
          else strike(st, 'Düğme yanlış anda bırakıldı');
        }
        break;
      }
      case 'sym': {
        if (m.kind !== 'symbols') break;
        const s = m.syms[a.i];
        if (!s || m.pressed.includes(s)) break;
        if (s === m.order[m.pressed.length]) {
          m.pressed.push(s);
          if (m.pressed.length === 4) m.solved = true;
        } else strike(st, 'Yanlış sembol');
        break;
      }
      case 'spin':
        if (m.kind !== 'password') break;
        m.idx[a.col] = (m.idx[a.col] + (a.dir > 0 ? 1 : 4)) % 5;
        break;
      case 'submit': {
        if (m.kind !== 'password') break;
        const word = m.cols.map((c, i) => c[m.idx[i]]).join('');
        if (word === m.target) m.solved = true;
        else strike(st, `“${word}” şifre değil`);
        break;
      }
      case 'simon': {
        if (m.kind !== 'simon') break;
        const key = `${hasVowel(st.edge) ? 'var' : 'yok'}${Math.min(2, st.strikes)}`;
        const expect = st.manual.simon[key][m.seq[m.input]];
        if (a.color === expect) {
          m.input++;
          if (m.input >= m.stage) {
            m.stage++;
            m.input = 0;
            if (m.stage > m.seq.length) m.solved = true;
          }
        } else {
          m.input = 0;
          strike(st, 'Yanlış renk');
        }
        break;
      }
    }
    if (st.phase === 'play') checkWin(st);
  },
  tick(st) {
    if (st.phase === 'play' && st.timer.running && st.timer.deadline <= Date.now()) {
      boom(st, 'Süre doldu!');
      return true;
    }
    if (st.flash && Date.now() - st.flash.at > 2500) {
      st.flash = null;
      return true;
    }
    return false;
  },

  tableView(st) {
    return {
      phase: st.phase, timer: st.timer, strikes: st.strikes, maxStrikes: st.s.maxStrikes, flash: st.flash && st.flash.text,
      bombs: st.bombs, wins: st.wins || 0, best: st.best || 0, result: st.result,
      players: st.players.map((id) => ({ id, name: st.names[id] })),
      jobs: st.players.map((p) => ({ name: st.names[p], ...st.jobs[p] })),
      mods: st.mods.map((m) => ({
        id: m.id, kind: m.kind, solved: m.solved,
        ...(m.kind === 'wires' && { wires: m.wires, cut: m.cut }),
        ...(m.kind === 'button' && { color: m.color, label: m.label, strip: m.hold && m.hold.strip }),
        ...(m.kind === 'symbols' && { syms: m.syms, pressed: m.pressed }),
        ...(m.kind === 'password' && { letters: m.cols.map((c, i) => c[m.idx[i]]) }),
        ...(m.kind === 'simon' && { flashes: m.seq.slice(0, Math.min(m.stage, m.seq.length)), stage: m.stage, len: m.seq.length }),
      })),
    };
  },
  playerView(st, pid) {
    const j = st.jobs[pid];
    const M = st.manual;
    const pages = j.manuals.map((i) => {
      const m = st.mods[i];
      const p = { mod: i, kind: m.kind };
      if (m.kind === 'wires') p.tables = Object.entries(M.wires).map(([n, r]) => ({ n, rules: r.rules.map((x) => `${x.cond.t} → ${x.act.t}.`), def: `Hiçbiri değilse → ${r.def.t}.` }));
      if (m.kind === 'button') p.btn = { rules: M.button.rules.map((r) => `${r.t} → ${r.a === 'tap' ? 'BAS ve hemen BIRAK' : 'BASILI TUT'}.`), def: 'Hiçbiri değilse → BASILI TUT.', strip: Object.entries(M.button.strip) };
      if (m.kind === 'symbols') p.cols = M.cols;
      if (m.kind === 'password') p.words = WORDS;
      if (m.kind === 'simon') p.simon = M.simon;
      return p;
    });
    return {
      phase: st.phase, timer: st.timer, strikes: st.strikes, maxStrikes: st.s.maxStrikes, flashAt: st.flash && st.flash.at,
      result: st.result,
      solved: st.mods.filter((m) => m.solved).length,
      modCount: st.mods.length,
      modStatus: st.mods.map((m) => ({ kind: m.kind, solved: m.solved })),
      pages,
      edge: j.edge ? st.edge : null,
      ctrls: j.ctrls.map((i) => {
        const m = st.mods[i];
        return {
          mod: i, kind: m.kind, solved: m.solved,
          ...(m.kind === 'wires' && { n: m.wires.length, cut: m.cut }),
          ...(m.kind === 'symbols' && { pressedCount: m.pressed.length, pressedIdx: m.syms.map((s, k) => (m.pressed.includes(s) ? k : -1)).filter((k) => k >= 0) }),
          ...(m.kind === 'password' && { letters: m.cols.map((c, k) => c[m.idx[k]]) }),
          ...(m.kind === 'button' && { holding: !!m.hold }),
        };
      }),
      who: Object.fromEntries(st.mods.map((m) => [m.id, { manual: st.names[m.manualBy], ctrl: st.names[m.ctrlBy] }])),
      edgeBy: st.players.filter((p) => st.jobs[p].edge).map((p) => st.names[p]),
    };
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    const j = st.jobs[pid];
    st.players = st.players.filter((p) => p !== pid);
    if (!j || !st.players.length) return;
    // görevlerini kalanlara devret
    const load = (p) => st.jobs[p].manuals.length + st.jobs[p].ctrls.length;
    const least = () => [...st.players].sort((a, b) => load(a) - load(b))[0];
    for (const i of j.manuals) {
      const t = least();
      st.jobs[t].manuals.push(i);
      st.mods[i].manualBy = t;
    }
    for (const i of j.ctrls) {
      const t = [...st.players].sort((a, b) => load(a) - load(b)).find((p) => p !== st.mods[i].manualBy) || least();
      st.jobs[t].ctrls.push(i);
      st.mods[i].ctrlBy = t;
    }
    if (j.edge) st.jobs[least()].edge = true;
    delete st.jobs[pid];
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- ekranlar ----------------

function BombTimer({ t, big }) {
  useTick(200);
  const left = t.running ? t.deadline - clock.now() : t.remaining;
  return html`<div class=${`bomb-timer ${big ? 'big' : ''} ${left < 30000 ? 'crit' : ''}`}>${fmtTime(left)}</div>`;
}
const Strikes = ({ n, max }) => html`<span class="strikes">${Array.from({ length: max }, (_, i) => html`<i class=${i < n ? 'on' : ''}>✖</i>`)}</span>`;
const ModTitle = ({ kind, i }) => html`<span>${MOD_INFO[kind].icon} ${MOD_INFO[kind].name} <small class="muted">#${i + 1}</small></span>`;

function SimonPads({ flashes }) {
  const [lit, setLit] = useState(-1);
  useEffect(() => {
    let k = 0, on = false, stop = false;
    const step = () => {
      if (stop) return;
      if (!on) {
        setLit(k);
        on = true;
        setTimeout(step, 550);
      } else {
        setLit(-1);
        on = false;
        k++;
        if (k >= flashes.length) { k = 0; setTimeout(step, 1800); }
        else setTimeout(step, 300);
      }
    };
    const t = setTimeout(step, 600);
    return () => { stop = true; clearTimeout(t); };
  }, [flashes.join(',')]);
  const litColor = lit >= 0 ? flashes[lit] : null;
  return html`<div class="simon">${SIMON.map((c) => html`<div class=${`pad ${litColor === c ? 'lit' : ''}`} style=${`--c:${CSS[c]}`}><small>${c}</small></div>`)}</div>`;
}

function ModuleView({ m }) {
  return html`<div class=${`bmod ${m.solved ? 'solved' : ''}`}>
    <div class="bmod-head"><${ModTitle} kind=${m.kind} i=${m.id} /><i class="led"></i></div>
    ${m.kind === 'wires' && html`<div class="wires">${m.wires.map((c, i) => html`<div class=${`wire ${m.cut.includes(i) ? 'cut' : ''}`}><span>${i + 1}</span><b style=${`--c:${CSS[c]}`}></b><small>${c}</small></div>`)}</div>`}
    ${m.kind === 'button' && html`<div class="bigbtn-wrap"><div class="bigbtn" style=${`--c:${CSS[m.color]}`}><span>${m.label}</span></div>
      <div class="strip" style=${m.strip ? `--c:${CSS[m.strip]}` : ''}></div>
      <small>Düğme: ${m.color}${m.strip ? html`<br/>Şerit: ${m.strip}` : ''}</small></div>`}
    ${m.kind === 'symbols' && html`<div class="symgrid">${m.syms.map((s) => html`<div class=${`sym ${m.pressed.includes(s) ? 'on' : ''}`}>${s}</div>`)}</div>`}
    ${m.kind === 'password' && html`<div class="pw">${m.letters.map((l) => html`<div class="pwl">${l}</div>`)}</div>`}
    ${m.kind === 'simon' && html`${m.solved ? html`<div class="simon done"></div>` : html`<${SimonPads} flashes=${m.flashes} />`}<small class="muted">Aşama ${Math.min(m.stage, m.len)}/${m.len}</small>`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  return html`<div class="stack tv">
    <div class="bomb-head">
      <${BombTimer} t=${v.timer} big />
      <${Strikes} n=${v.strikes} max=${v.maxStrikes} />
    </div>
    ${v.flash && html`<div class="event-banner bad">${v.flash}</div>`}
    ${ph === 'ready' && html`<div class="card"><h3>📋 Görev dağılımı</h3>
        ${v.jobs.map((j) => html`<div class="kv"><span>${j.name}</span><small>${[
          ...j.manuals.map((i) => `📖 ${MOD_INFO[v.mods[i].kind].name} kılavuzu`),
          ...j.ctrls.map((i) => `🎛️ ${MOD_INFO[v.mods[i].kind].name} kontrolü`),
          j.edge ? '🏷️ Bomba bilgisi' : null,
        ].filter(Boolean).join(' · ')}</small></div>`)}
        <p class="muted">Herkes telefonunda kendi sayfalarını görsün. Hazır olunca başlatın — süre başlar!</p>
        <button class="btn danger big block" onClick=${() => act({ type: 'start' })}>💣 Bombayı kur ve başlat</button>
      </div>`}
    ${ph !== 'ready' && html`<div class="bomb">${v.mods.map((m) => html`<${ModuleView} m=${m} key=${m.id} />`)}</div>`}
    ${(ph === 'won' || ph === 'boom') && html`<div class=${`result ${ph === 'won' ? 'townwin' : 'spywin'}`}>
      <div class="result-emoji">${ph === 'won' ? '😮‍💨' : '💥'}</div>
      <h2>${ph === 'won' ? 'Bomba etkisiz!' : 'BOOM!'}</h2>
      <p>${ph === 'won' ? `Kalan süre: ${fmtTime(v.result.left)}` : v.result.why}</p>
      <small class="muted">Bu oturum: ${v.wins}/${v.bombs} bomba çözüldü${v.best ? ` · rekor kalan süre ${fmtTime(v.best)}` : ''}</small>
    </div>
    <button class="btn primary big block" onClick=${() => act({ type: 'again' })}>Yeni bomba (yeni kurallar)</button>`}
  </div>`;
}

// ----- telefon: kılavuz sayfaları -----
function ManualPage({ p, who }) {
  return html`<div class="card manual">
    <h3>📖 <${ModTitle} kind=${p.kind} i=${p.mod} /></h3>
    <small class="muted">Kontroller: ${who.ctrl}. Ona ne yapacağını söyle!</small>
    ${p.kind === 'wires' && html`<p>Kablolar yukarıdan aşağı sayılır. Bombadaki kablo SAYISINA göre doğru tabloyu kullan; kuralları sırayla oku, ilk uyan kural geçerli.</p>
      ${p.tables.map((t) => html`<div class="mtable"><b>${t.n} kablo varsa:</b><ol>${t.rules.map((r) => html`<li>${r}</li>`)}</ol><div class="muted">${t.def}</div></div>`)}`}
    ${p.kind === 'button' && html`<p>Kuralları sırayla oku; ilk uyan kural geçerli.</p><ol>${p.btn.rules.map((r) => html`<li>${r}</li>`)}</ol><p class="muted">${p.btn.def}</p>
      <div class="mtable"><b>Basılı tutarken düğmenin yanında renkli bir şerit yanar.</b> Şeridin rengine göre, sayaçta aşağıdaki rakam GÖRÜNDÜĞÜ anda bırak:
        ${p.btn.strip.map(([c, d]) => html`<div class="kv"><span><i class="swatch" style=${`--c:${CSS[c]}`}></i>${c}</span><b>${d}</b></div>`)}
        <small class="muted">Rakam sayacın herhangi bir hanesinde olabilir.</small></div>`}
    ${p.kind === 'symbols' && html`<p>Ekrandaki 4 sembolün HEPSİNİN bulunduğu tek bir sütun var. O sütunda yukarıdan aşağı hangi sırayla geçiyorlarsa o sırayla basılmalı.</p>
      <div class="symcols">${p.cols.map((c, i) => html`<div class="symcol"><small>${i + 1}</small>${c.map((s) => html`<span>${s}</span>`)}</div>`)}</div>`}
    ${p.kind === 'password' && html`<p>Çarktaki her harf sütunu çevrilebilir. Aşağıdaki kelimelerden sadece BİRİ çarkta oluşturulabilir. Hangi harflerin olduğunu sor, kelimeyi bul.</p>
      <div class="wordlist">${p.words.map((w) => html`<span>${w}</span>`)}</div>`}
    ${p.kind === 'simon' && html`<p>Modül renkli ışıklar yakar. Yanan HER ışık için tablodaki karşılığına basılmalı (dizinin başından itibaren). Doğru giderse dizi uzar. Tablo, seri numarasında sesli harf olup olmamasına ve şu ana kadarki HATA sayısına göre değişir.</p>
      ${['var', 'yok'].map((vv) => html`<div class="mtable"><b>Seri numarasında sesli harf ${vv === 'var' ? 'VARSA' : 'YOKSA'}</b>
        <table class="simon-t"><tr><th>Yanan</th><th>0 hata</th><th>1 hata</th><th>2+ hata</th></tr>
          ${SIMON.map((c) => html`<tr><td><i class="swatch" style=${`--c:${CSS[c]}`}></i>${c}</td>${[0, 1, 2].map((s) => html`<td><i class="swatch" style=${`--c:${CSS[p.simon[vv + s][c]]}`}></i>${p.simon[vv + s][c]}</td>`)}</tr>`)}
        </table></div>`)}`}
  </div>`;
}

function EdgeCard({ e }) {
  return html`<div class="card edge">
    <h3>🏷️ Bomba bilgisi</h3>
    <small class="muted">Bunlar ekranda görünmüyor — sorulduğunda söyle!</small>
    <div class="kv"><span>Seri numarası</span><b class="mono">${e.serial}</b></div>
    <div class="kv"><span>Pil sayısı</span><b>${'🔋'.repeat(e.batteries) || '0'} (${e.batteries})</b></div>
    <div class="kv"><span>Göstergeler</span><b>${e.inds.length ? e.inds.map((i, k) => html`${k ? ', ' : ''}${[i.n]} ${i.lit ? '💡yanıyor' : '⚫sönük'}`) : 'yok'}</b></div>
  </div>`;
}

function HoldButton({ c, act }) {
  const [down, setDown] = useState(false);
  const press = (e) => { e.preventDefault(); if (down) return; setDown(true); vibrate(15); act({ type: 'btnDown', mod: c.mod }); };
  const release = (e) => { e && e.preventDefault(); if (!down) return; setDown(false); act({ type: 'btnUp', mod: c.mod }); };
  return html`<button class=${`hold-btn ${down ? 'down' : ''}`} onPointerDown=${press} onPointerUp=${release} onPointerLeave=${release} onPointerCancel=${release} onContextMenu=${(e) => e.preventDefault()}>
    ${down ? 'BASILI… (bırakmak için kaldır)' : 'BAS / BASILI TUT'}
  </button>`;
}

function Control({ c, act, who }) {
  const send = (a) => act({ ...a, mod: c.mod });
  return html`<div class=${`card control ${c.solved ? 'solved' : ''}`}>
    <h3>🎛️ <${ModTitle} kind=${c.kind} i=${c.mod} /> ${c.solved && '✅'}</h3>
    ${!c.solved && html`<small class="muted">Kılavuz: ${who.manual}. Ekrana bak, ona sor!</small>`}
    ${!c.solved && c.kind === 'wires' && html`<div class="cut-list">${Array.from({ length: c.n }, (_, i) => html`<button class="btn danger" disabled=${c.cut.includes(i)} onClick=${() => confirm(`${i + 1}. kablo kesilsin mi?`) && send({ type: 'cut', i })}>✂️ ${i + 1}. kablo</button>`)}</div>`}
    ${!c.solved && c.kind === 'button' && html`<${HoldButton} c=${c} act=${act} />`}
    ${!c.solved && c.kind === 'symbols' && html`<div class="pgrid">${POS4.map((p, i) => html`<button class=${`pbtn ${c.pressedIdx.includes(i) ? 'sel' : ''}`} disabled=${c.pressedIdx.includes(i)} onClick=${() => send({ type: 'sym', i })}>${p}</button>`)}</div>`}
    ${!c.solved && c.kind === 'password' && html`<div class="pw-ctrl">${c.letters.map((l, i) => html`<div class="pw-col">
        <button class="btn" onClick=${() => send({ type: 'spin', col: i, dir: 1 })}>▲</button><b>${l}</b><button class="btn" onClick=${() => send({ type: 'spin', col: i, dir: -1 })}>▼</button></div>`)}</div>
      <button class="btn primary block" onClick=${() => send({ type: 'submit' })}>Şifreyi gönder</button>`}
    ${!c.solved && c.kind === 'simon' && html`<div class="simon-ctrl">${SIMON.map((col) => html`<button style=${`--c:${CSS[col]}`} onClick=${() => { vibrate(10); send({ type: 'simon', color: col }); }}>${col}</button>`)}</div>`}
  </div>`;
}

function PlayerScreen({ v, act }) {
  const [tab, setTab] = useState(null);
  useEffect(() => {
    if (v.flashAt) sound('bad');
  }, [v.flashAt]);
  const hasPages = v.pages.length > 0 || v.edge;
  const cur = tab || (v.ctrls.length ? 'ctrl' : 'manual');
  if (v.phase === 'won' || v.phase === 'boom') {
    return html`<div class="stack"><div class=${`result ${v.phase === 'won' ? 'townwin' : 'spywin'}`}><div class="result-emoji">${v.phase === 'won' ? '😮‍💨' : '💥'}</div><h2>${v.phase === 'won' ? 'Bomba etkisiz!' : 'BOOM!'}</h2>
      <p>${v.phase === 'won' ? `Kalan süre: ${fmtTime(v.result.left)}` : v.result.why}</p><p class="muted">${v.solved}/${v.modCount} modül çözüldü · ${v.strikes} hata</p></div>
      <div class="card">${v.modStatus.map((m, i) => html`<div class="kv"><span>${MOD_INFO[m.kind].icon} ${MOD_INFO[m.kind].name} #${i + 1}</span><b>${m.solved ? '✅' : '❌'}</b></div>`)}</div></div>`;
  }
  return html`<div class="stack">
    <div class="row between"><${BombTimer} t=${v.timer} /><span class="tag">✅ ${v.solved}/${v.modCount}</span><${Strikes} n=${v.strikes} max=${v.maxStrikes} /></div>
    ${v.phase === 'ready' && html`<${Banner}>Bomba kurulmadan önce sayfalarını incele. Moderatör başlatınca süre işler.<//>`}
    <div class="tabs">
      ${v.ctrls.length > 0 && html`<button class=${cur === 'ctrl' ? 'on' : ''} onClick=${() => setTab('ctrl')}>🎛️ Kontroller (${v.ctrls.length})</button>`}
      ${hasPages && html`<button class=${cur === 'manual' ? 'on' : ''} onClick=${() => setTab('manual')}>📖 Kılavuz (${v.pages.length + (v.edge ? 1 : 0)})</button>`}
    </div>
    ${cur === 'ctrl' && v.ctrls.map((c) => html`<${Control} c=${c} act=${act} who=${v.who[c.mod]} key=${c.mod} />`)}
    ${cur === 'manual' && html`${v.edge && html`<${EdgeCard} e=${v.edge} />`}${v.pages.map((p) => html`<${ManualPage} p=${p} who=${v.who[p.mod]} key=${p.mod} />`)}`}
    ${!v.edge && html`<small class="muted center">Bomba bilgisi (seri no, pil): ${v.edgeBy.join(', ')}</small>`}
  </div>`;
}
