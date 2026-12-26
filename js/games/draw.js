// ÇİZGİ ZİNCİRİ — Yaz → çiz → tahmin et → çiz… Sonunda her zincir ekranda baştan sona oynatılır.
import { html, useState, useEffect, useRef } from '../lib.js';
import { shuffle, pick, lockTouch } from '../core/util.js';
import { Timer, Banner, useMotion } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, names, AnswerForm, LookUp, DoneList, useAutoSubmit } from './common.js';
import { drawCards } from '../content/fresh.js';

const W = 1000, H = 750;
export const COLORS = ['#111111', '#e5484d', '#f97316', '#f5c518', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#8b5a2b', '#ffffff'];
const SIZES = [5, 12, 28];
const AUTO_MS = { draw: 6500, text: 3500 };

const typeOf = (s) => (s === 0 ? 'write' : s % 2 === 1 ? 'draw' : 'guess');

function startGame(st) {
  const n = st.players.length;
  const maxLen = st.s.length === 'all' ? n : Math.min(n, +st.s.length);
  st.random = st.s.start === 'random';
  st.steps = st.random ? maxLen + 1 : maxLen;
  st.chains = st.players.map((p) => ({ owner: p, items: [] }));
  st.likes = {};
  st.step = 0;
  const prompts = drawCards('draw', st.pool, n);
  if (st.random) {
    st.chains.forEach((c, j) => (c.items[0] = { t: 'text', by: null, v: prompts[j] || 'Bir kedi' }));
    st.step = 1;
  } else {
    st.suggest = Object.fromEntries(st.players.map((p, i) => [p, prompts[i] || '']));
  }
  beginStep(st);
}
function beginStep(st) {
  st.subs = {};
  st.phase = typeOf(st.step);
  const sec = st.phase === 'draw' ? st.s.drawTime : st.phase === 'guess' ? st.s.guessTime : st.s.writeTime;
  st.timer = timerFor(sec);
  fillGone(st);
}
// oyundan ayrılanların sırası otomatik boş geçilir
function fillGone(st) {
  if (!st.gone || !['write', 'draw', 'guess'].includes(st.phase)) return;
  const t = st.phase === 'draw' ? 'draw' : 'text';
  for (const p of st.players) {
    if (!st.gone[p] || st.subs[p]) continue;
    const c = st.chains[chainOf(st, p)];
    if (!c.items[st.step]) c.items[st.step] = { t, by: p, v: t === 'draw' ? [] : '', skipped: true };
    st.subs[p] = true;
  }
  if (st.players.every((p) => st.subs[p])) finishStep(st);
}
const chainOf = (st, pid, step = st.step) => {
  const n = st.players.length;
  const i = st.players.indexOf(pid);
  return (((i - step) % n) + n) % n;
};
function finishStep(st) {
  const t = st.phase === 'draw' ? 'draw' : 'text';
  for (const p of st.players) {
    const c = st.chains[chainOf(st, p)];
    if (!c.items[st.step]) c.items[st.step] = { t, by: p, v: t === 'draw' ? [] : '', skipped: true };
  }
  if (st.step + 1 >= st.steps) {
    st.phase = 'replay';
    st.timer = null;
    st.rp = { c: 0, i: 0, at: Date.now() };
  } else {
    st.step++;
    beginStep(st);
  }
}
function advanceReplay(st, dir = 1) {
  const c = st.chains[st.rp.c];
  if (dir > 0) {
    if (st.rp.i < c.items.length - 1) st.rp.i++;
    else if (st.rp.c < st.chains.length - 1) st.rp = { c: st.rp.c + 1, i: 0 };
    else st.phase = 'end';
  } else {
    if (st.rp.i > 0) st.rp.i--;
    else if (st.rp.c > 0) st.rp = { c: st.rp.c - 1, i: st.chains[st.rp.c - 1].items.length - 1 };
  }
  st.rp.at = Date.now();
}
function cleanStrokes(v) {
  if (!Array.isArray(v)) return [];
  let pts = 0;
  const out = [];
  for (const s of v.slice(0, 400)) {
    if (!s || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 2000).map((x) => Math.max(0, Math.min(1000, Math.round(+x) || 0)));
    pts += p.length;
    if (pts > 16000) break;
    out.push({ c: COLORS.includes(s.c) ? s.c : '#111111', w: SIZES.includes(s.w) ? s.w : 5, p });
  }
  return out;
}

const game = {
  id: 'draw',
  name: 'Çizgi Zinciri',
  emoji: '🖍️',
  color: '#c084fc',
  min: 3,
  max: 12,
  tagline: 'Yaz, çiz, tahmin et, tekrar çiz… Sonunda zincirin nereye vardığını hep beraber izleyin.',
  rules: [
    ['Başlangıç', 'Herkes bir cümle yazar (ya da sistem rastgele bir cümle verir).'],
    ['Zincir', 'Cümlen bir sonraki kişiye gider ve o kişi telefonunda bunu ÇİZER. Çizim bir sonrakine gider; o kişi sadece çizimi görüp ne olduğunu TAHMİN eder. Tahmin bir sonrakine gider ve yeniden çizilir…'],
    ['Gösteri', 'Tüm turlar bitince her zincir ekranda baştan sona oynatılır: ilk cümleden son tahmine kadar. Asıl eğlence burada!'],
    ['Beğeni', 'Gösteri sırasında telefonundan en sevdiğin çizim ve tahminlere ❤ ver. Sonunda en çok beğenilenler ilan edilir.'],
    ['İpucu', 'Çizime yazı yazmak yasak! Çizim ve tahmin sürelerini ayarlardan değiştirebilirsin.'],
  ],
  schema: [
    { key: 'start', type: 'select', label: 'Başlangıç cümleleri', options: [['own', 'Herkes kendi yazsın'], ['random', 'Rastgele verilsin']] },
    { key: 'writeTime', type: 'select', label: 'Cümle yazma süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn']], show: (s) => s.start === 'own' },
    { key: 'packs', type: 'packs', content: 'draw', label: 'Rastgele cümle paketleri' },
    { key: 'length', type: 'select', label: 'Zincir uzunluğu', options: [['all', 'Herkes bir kez'], [4, '4 adım'], [6, '6 adım'], [8, '8 adım']] },
    { key: 'drawTime', type: 'select', label: 'Çizim süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk']] },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn']] },
    { key: 'auto', type: 'toggle', label: 'Gösteri kendiliğinden ilerlesin' },
  ],
  localOff: ['drawTime', 'guessTime', 'writeTime', 'auto'],
  defaults: { start: 'own', packs: ['komik', 'kelime', 'deyim', 'oyun'], length: 'all', writeTime: 60, drawTime: 90, guessTime: 45, auto: true },
  validate(s) {
    return s.start === 'random' && poolFrom('draw', s.packs).length < 3 ? 'Rastgele başlangıç için en az bir cümle paketi seç.' : null;
  },
  setup(players, s, ctx) {
    const st = { players: shuffle(players.map((p) => p.id)), names: names(players), s: { ...s }, pool: poolFrom('draw', s.packs), games: 1 };
    if (ctx && ctx.mode === 'local') {
      st.s.drawTime = st.s.guessTime = st.s.writeTime = 0; // telefon elden ele dolaşırken süre işlemez
      st.s.auto = false; // tek telefonda gösteri elle ilerler
    }
    startGame(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'submit': {
        if (!inGame || !['write', 'draw', 'guess'].includes(st.phase)) break;
        const c = st.chains[chainOf(st, me)];
        if (st.phase === 'draw') c.items[st.step] = { t: 'draw', by: me, v: cleanStrokes(a.v) };
        else {
          const t = String(a.v || '').trim().slice(0, 80);
          if (!t) break;
          c.items[st.step] = { t: 'text', by: me, v: t };
        }
        st.subs[me] = true;
        if (st.players.every((p) => st.subs[p])) finishStep(st);
        break;
      }
      case 'undo':
        if (inGame && ['write', 'draw', 'guess'].includes(st.phase) && st.subs[me]) {
          delete st.subs[me];
          delete st.chains[chainOf(st, me)].items[st.step];
        }
        break;
      case 'skip':
        if (isAdmin(actor) && ['write', 'draw', 'guess'].includes(st.phase)) finishStep(st);
        break;
      case 'rp':
        if (isAdmin(actor) && st.phase === 'replay') advanceReplay(st, a.dir);
        break;
      case 'like': {
        if (st.phase !== 'replay' || !inGame) break;
        const item = st.chains[st.rp.c].items[st.rp.i];
        if (!item || item.by === me || !item.by) break;
        const k = `${st.rp.c}-${st.rp.i}`;
        if (a.k !== undefined && a.k !== k) break; // gösteri ilerledi: dokunuş önceki kareye aitti
        st.likes[k] = st.likes[k] || {};
        st.likes[k][me] = !st.likes[k][me];
        break;
      }
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          st.games++;
          // odadan çıkanlar yeni zincire alınmaz
          st.players = shuffle(st.players.filter((p) => !(st.gone || {})[p]));
          st.gone = {};
          startGame(st);
        }
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && ['write', 'draw', 'guess'].includes(st.phase)) {
      finishStep(st);
      return true;
    }
    if (st.phase === 'replay' && st.s.auto) {
      const item = st.chains[st.rp.c].items[st.rp.i];
      const wait = item && item.t === 'draw' ? AUTO_MS.draw : AUTO_MS.text;
      if (Date.now() - st.rp.at > wait) {
        advanceReplay(st, 1);
        return true;
      }
    }
    return false;
  },
  pending(st) {
    if (!['write', 'draw', 'guess'].includes(st.phase)) return [];
    const note = { write: 'Gizlice bir cümle yaz', draw: 'Sana gelen cümleyi çiz', guess: 'Sana gelen çizimi tahmin et' }[st.phase];
    return st.players.filter((p) => !st.subs[p]).map((pid) => ({ pid, note }));
  },
  likeTally(st) {
    const items = [];
    for (const [k, v] of Object.entries(st.likes)) {
      const n = Object.values(v).filter(Boolean).length;
      if (!n) continue;
      const [c, i] = k.split('-').map(Number);
      const it = st.chains[c].items[i];
      items.push({ n, by: st.names[it.by], t: it.t, v: it.v });
    }
    items.sort((a, b) => b.n - a.n);
    const per = {};
    for (const it of items) per[it.by] = (per[it.by] || 0) + it.n;
    return { top: items.slice(0, 3), per: Object.entries(per).map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score) };
  },
  tableView(st) {
    const base = {
      phase: st.phase, step: st.step, steps: st.steps, random: st.random, timer: st.timer,
      players: st.players.map((id) => ({ id, name: st.names[id] })), done: st.subs || {},
    };
    if (st.phase === 'replay') {
      const c = st.chains[st.rp.c];
      base.rp = {
        c: st.rp.c, i: st.rp.i, chains: st.chains.length, owner: st.names[c.owner],
        items: c.items.slice(0, st.rp.i + 1).map((it, i) => ({ t: it.t, v: it.v, by: it.by ? st.names[it.by] : null, skipped: it.skipped, likes: Object.values(st.likes[`${st.rp.c}-${i}`] || {}).filter(Boolean).length })),
      };
    }
    if (st.phase === 'end') base.tally = game.likeTally(st);
    return base;
  },
  playerView(st, pid) {
    const v = { phase: st.phase, step: st.step, steps: st.steps, timer: st.timer, submitted: !!(st.subs && st.subs[pid]), key: `${st.games}-${st.step}` };
    if (['draw', 'guess'].includes(st.phase)) {
      const prev = st.chains[chainOf(st, pid)].items[st.step - 1];
      v.prev = prev ? { t: prev.t, v: prev.v, skipped: prev.skipped } : null;
    }
    if (st.phase === 'write') v.suggest = st.suggest && st.suggest[pid];
    v.doneCount = Object.keys(st.subs || {}).length;
    v.total = st.players.length;
    if (st.phase === 'replay') {
      const it = st.chains[st.rp.c].items[st.rp.i];
      v.canLike = !!(it && it.by && it.by !== pid);
      v.cur = it ? { t: it.t, v: it.v, by: it.by ? st.names[it.by] : null, first: st.rp.i === 0 } : null;
      v.rpPos = `Zincir ${st.rp.c + 1}/${st.chains.length} · ${st.rp.i + 1}/${st.chains[st.rp.c].items.length}`;
      v.liked = !!(st.likes[`${st.rp.c}-${st.rp.i}`] || {})[pid];
      v.rpKey = `${st.rp.c}-${st.rp.i}`;
    }
    if (st.phase === 'end') v.tally = game.likeTally(st);
    return v;
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.gone = st.gone || {};
    st.gone[pid] = true;
    fillGone(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- çizim ----------------

export function paint(ctx, strokes, upto = Infinity) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let budget = upto;
  for (const s of strokes) {
    if (budget <= 0) break;
    const p = s.p;
    ctx.strokeStyle = s.c;
    ctx.lineWidth = (s.w * cw) / W;
    ctx.beginPath();
    ctx.moveTo((p[0] * cw) / W, (p[1] * ch) / H);
    if (p.length === 2) ctx.lineTo((p[0] * cw) / W + 0.1, (p[1] * ch) / H);
    for (let i = 2; i < p.length && budget > 0; i += 2, budget--) ctx.lineTo((p[i] * cw) / W, (p[i + 1] * ch) / H);
    ctx.stroke();
  }
}

// Tuvali ekrandaki boyutuna uydurur; telefon çevrilince ya da pencere değişince yeniden çizer
export function fitCanvas(cv, draw) {
  let last = 0;
  const fit = () => {
    const w = cv.getBoundingClientRect().width;
    if (!w || Math.abs(w - last) < 1) return;
    last = w;
    cv.width = Math.max(300, Math.round(w * (window.devicePixelRatio || 1)));
    cv.height = Math.round((cv.width * H) / W);
    draw();
  };
  fit();
  if (typeof ResizeObserver === 'undefined') return () => {};
  const ro = new ResizeObserver(fit);
  ro.observe(cv);
  return () => ro.disconnect();
}

export function StrokeView({ strokes, animate }) {
  const motion = useMotion();
  const ref = useRef();
  const sig = (strokes || []).map((s) => s.p.length).join(',');
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let shown = animate && motion ? 0 : Infinity;
    const unfit = fitCanvas(cv, () => paint(ctx, strokes || [], shown));
    if (shown) {
      paint(ctx, strokes || []);
      return unfit;
    }
    const total = (strokes || []).reduce((a, s) => a + Math.max(1, s.p.length / 2), 0);
    const dur = 2600;
    const t0 = performance.now();
    let raf;
    const frame = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      shown = k < 1 ? Math.ceil(total * k) : Infinity;
      paint(ctx, strokes || [], shown);
      if (k < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); unfit(); };
  }, [sig, animate, motion]);
  return html`<canvas class="drawing" aria-label="Oyuncu çizimi" ref=${ref}></canvas>`;
}

function DrawPad({ onSubmit, timer }) {
  const ref = useRef();
  const strokes = useRef([]);
  const cur = useRef(null);
  const colorNames = ['Siyah', 'Kırmızı', 'Turuncu', 'Sarı', 'Yeşil', 'Mavi', 'Mor', 'Pembe', 'Kahverengi', 'Silgi'];
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[0]);
  const [, force] = useState(0);
  const redraw = () => {
    const cv = ref.current;
    if (cv) paint(cv.getContext('2d'), strokes.current);
  };
  useEffect(() => {
    const cv = ref.current;
    const unfit = fitCanvas(cv, redraw);
    // tuval: iPhone'da çizerken yakınlaşma/kayma olmasın (çizim pointer olaylarıyla çalışır, etkilenmez)
    const unlock = lockTouch(cv);
    return () => { unfit(); unlock(); };
  }, []);
  // süre biterken yarım çizim de gönderilsin
  useAutoSubmit(timer, () => strokes.current.length && onSubmit(strokes.current));
  const pt = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  const down = (e) => {
    e.preventDefault();
    ref.current.setPointerCapture(e.pointerId);
    const [x, y] = pt(e);
    cur.current = { c: color, w: size, p: [x, y] };
    strokes.current.push(cur.current);
    redraw();
  };
  const move = (e) => {
    if (!cur.current) return;
    const [x, y] = pt(e);
    const p = cur.current.p;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 5) return;
    p.push(x, y);
    redraw();
  };
  const up = () => {
    if (cur.current) force((x) => x + 1);
    cur.current = null;
  };
  return html`<div class="drawpad">
    <canvas ref=${ref} class="drawing live" aria-label="Çizim alanı" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} onPointerLeave=${up}></canvas>
    <div class="palette">${COLORS.map((c, i) => html`<button aria-pressed=${color === c} aria-label=${colorNames[i]} class=${`sw ${color === c ? 'on' : ''}`} style=${`--c:${c}`} title=${colorNames[i]} onClick=${() => setColor(c)}>${c === '#ffffff' ? '🧽' : ''}</button>`)}</div>
    <div class="row gap-s between">
      <div class="seg">${SIZES.map((s) => html`<button aria-pressed=${size === s} aria-label=${"Çizgi kalınlığı " + s} class=${size === s ? 'on' : ''} onClick=${() => setSize(s)}><i class="dot-size" style=${`width:${s / 2 + 4}px;height:${s / 2 + 4}px`}></i></button>`)}</div>
      <button class="btn xs ghost" onClick=${() => { strokes.current.pop(); redraw(); force((x) => x + 1); }}>↶ Geri al</button>
      <button aria-label="Çizimi sil" class="btn xs ghost" onClick=${() => { if (confirm('Çizim silinsin mi?')) { strokes.current = []; redraw(); force((x) => x + 1); } }}>🗑</button>
    </div>
    <button class="btn primary block big" disabled=${!strokes.current.length} onClick=${() => onSubmit(strokes.current)}>Çizimi gönder ✓</button>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  const send = (val) => act({ type: 'submit', v: val });
  if (ph === 'end') {
    return html`<div class="stack"><div class="result townwin"><div class="result-emoji">🎬</div><h2>Gösteri bitti!</h2></div>
      ${v.tally.top.length > 0 && html`<div class="card"><h3>❤ En beğenilenler</h3><div class="top-likes">${v.tally.top.map((t) => html`<div class="top-like">${t.t === 'draw' ? html`<${StrokeView} strokes=${t.v} />` : html`<div class="bubble">${[t.v]}</div>`}<small>${t.by} · ❤ ${t.n}</small></div>`)}</div></div>`}
      ${v.tally.per.length > 0 && html`<div class="card"><h3>❤ En çok beğeni alanlar</h3>${v.tally.per.map((p) => html`<div class="kv"><span>${p.name}</span><b>❤ ${p.score}</b></div>`)}</div>`}</div>`;
  }
  if (ph === 'replay') {
    const it = v.cur;
    return html`<div class="stack">
      <div class="row between"><span class="tag">${v.rpPos}</span></div>
      ${it && html`<div class="card"><div class="chain-by">${it.by ? (it.t === 'draw' ? `🖍️ ${it.by} çizdi` : it.first ? `✍️ ${it.by} yazdı` : `🤔 ${it.by} tahmin etti`) : '🎲 Başlangıç'}</div>
        ${it.t === 'draw' ? (it.v.length ? html`<${StrokeView} strokes=${it.v} animate key=${v.rpKey} />` : html`<p class="muted">(boş çizim)</p>`) : html`<div class="bubble">${it.v || '(boş)'}</div>`}</div>`}
      ${v.canLike && html`<button class=${`btn block big ${v.liked ? 'accent' : 'ghost'}`} key=${v.rpKey} onClick=${() => act({ type: 'like', k: v.rpKey })}>${v.liked ? '❤ Beğendin' : '♡ Bunu beğen'}</button>`}</div>`;
  }
  return html`<div class="stack">
    <div class="row between"><span class="tag">Adım ${v.step + 1}/${v.steps}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${v.submitted
      ? html`<div class="card center"><div class="result-emoji">✅</div><h3>Gönderildi</h3><p class="muted">Diğerleri bekleniyor (${v.doneCount}/${v.total})</p>
          <button class="btn xs ghost" onClick=${() => act({ type: 'undo' })}>Geri al, düzelt</button></div>`
      : html`
        ${ph === 'write' && html`<${AnswerForm} key=${v.key} label="Çizilecek bir cümle yaz" max=${70} timer=${v.timer} placeholder="ör. Ay'da halay çeken penguenler" initial=${''} onSubmit=${send} />
          ${v.suggest && html`<button class="btn ghost block" onClick=${() => send(v.suggest)}>💡 Fikrim yok, öneriyi kullan: “${v.suggest}”</button>`}`}
        ${ph === 'draw' && html`<div class="card center prompt-card"><small class="muted">Bunu çiz:</small><div class="qtext">${v.prev && v.prev.v ? v.prev.v : '(boş kaldı — ne istersen çiz!)'}</div></div>
          <${DrawPad} key=${v.key} timer=${v.timer} onSubmit=${send} />`}
        ${ph === 'guess' && html`<div class="card"><small class="muted">Bu çizim ne olabilir?</small>
            ${v.prev && v.prev.v && v.prev.v.length ? html`<${StrokeView} strokes=${v.prev.v} />` : html`<p class="muted">(Çizim boş kaldı — bir şey uydur!)</p>`}</div>
          <${AnswerForm} key=${v.key} label="Tahminin" max=${70} timer=${v.timer} placeholder="Bence bu…" onSubmit=${send} />`}`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  const title = { write: '✍️ Herkes bir cümle yazıyor', draw: '🖍️ Çizim zamanı!', guess: '🤔 Tahmin zamanı!' }[ph];
  if (['write', 'draw', 'guess'].includes(ph)) {
    return html`<div class="stack tv">
      <div class="card center question big"><span class="tag">Adım ${v.step + 1}/${v.steps}</span><div class="qtext">${title}</div></div>
      ${v.timer && html`<${Timer} t=${v.timer} big />`}
      <${DoneList} players=${v.players} done=${v.done} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>
    </div>`;
  }
  if (ph === 'replay') {
    const r = v.rp;
    return html`<div class="stack tv">
      <div class="row between"><span class="tag">Zincir ${r.c + 1}/${r.chains}</span><b>${v.random ? 'Rastgele cümle' : `Zincirin sahibi: ${r.owner}`}</b></div>
      <div class="chain">
        ${r.items.map((it, i) => html`<div class=${`chain-item ${it.t} ${i === r.items.length - 1 ? 'latest' : 'old'}`} key=${`${r.c}-${i}`}>
          <div class="chain-by">${it.by ? (it.t === 'draw' ? `🖍️ ${it.by} çizdi` : i === 0 ? `✍️ ${it.by} yazdı` : `🤔 ${it.by} tahmin etti`) : '🎲 Başlangıç'}${it.likes ? html` <span class="likes">❤ ${it.likes}</span>` : ''}</div>
          ${it.t === 'draw'
            ? it.v.length ? html`<${StrokeView} strokes=${it.v} animate=${i === r.items.length - 1} />` : html`<div class="muted">(boş çizim)</div>`
            : html`<div class="bubble">${it.v || '(boş)'}</div>`}
        </div>`)}
      </div>
      <div class="row gap center"><button class="btn ghost" onClick=${() => act({ type: 'rp', dir: -1 })}>‹ Geri</button><button class="btn primary" onClick=${() => act({ type: 'rp', dir: 1 })}>İleri ›</button></div>
    </div>`;
  }
  return html`<div class="stack tv">
    <div class="result townwin"><div class="result-emoji">🎬</div><h2>Gösteri bitti!</h2></div>
    ${v.tally.top.length > 0 && html`<div class="card"><h3>❤ En beğenilenler</h3><div class="top-likes">
      ${v.tally.top.map((t) => html`<div class="top-like">${t.t === 'draw' ? html`<${StrokeView} strokes=${t.v} />` : html`<div class="bubble">${[t.v]}</div>`}<small>${t.by} · ❤ ${t.n}</small></div>`)}</div></div>`}
    <button class="btn primary big block" onClick=${() => act({ type: 'again' })}>Yeni zincir</button>
  </div>`;
}
