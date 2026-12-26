// SAHTE RESSAM — Herkes aynı resme sırayla birer çizgi ekler; biri ne çizildiğini bilmez.
// Ressamlar sahteyi bulmaya, sahte ressam kelimeyi tahmin etmeye çalışır.
import { packSign } from '../icons.js';
import { html, useState, useEffect, useRef } from '../lib.js';
import { shuffle, sameWord, fold, lockTouch, trUpper } from '../core/util.js';
import { Timer, Reveal, PlayerGrid, Banner } from '../ui.js';
import { packsFor } from '../content/index.js';
import { drawCards, uniqueCards } from '../content/fresh.js';
import { isAdmin, timerFor, expired, names, zeros, ranked, AnswerForm, Podium, champion, useAutoSubmit } from './common.js';
import { paint, StrokeView, fitCanvas } from './draw.js';

const W = 1000, H = 750;
const CNAMES = ['kırmızı', 'mavi', 'yeşil', 'turuncu', 'mor', 'pembe', 'turkuaz', 'siyah', 'kahve', 'gri'];
const cname = (c) => CNAMES[PCOLORS.indexOf(c)] || '';
const PCOLORS = ['#e5484d', '#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#111111', '#8b5a2b', '#64748b'];

function buildDeck(s) {
  const lv = s.level === 'karisik' ? ['kolay', 'orta', 'zor'] : s.level === 'kolay+' ? ['kolay', 'orta'] : [s.level];
  const out = [];
  for (const p of packsFor('clue')) {
    if (!s.packs.includes(p.id)) continue;
    for (const l of lv) for (const w of p.words[l] || []) out.push({ w, cat: p.name, emoji: packSign(p.emoji) });
  }
  return uniqueCards('clue', out);
}

function newRound(st) {
  st.round++;
  st.pool ||= buildDeck(st.s);
  st.word = drawCards('clue', st.pool)[0];
  const n = st.players.length;
  const fakeN = st.s.fakes === 'auto' ? (n >= 8 ? 2 : 1) : Math.min(+st.s.fakes, n - 2);
  st.fakes = shuffle(st.players).slice(0, fakeN);
  st.gone = []; // bu turda oyundan çıkan sahte ressamlar
  st.order = shuffle(st.players);
  st.turn = 0;
  st.strokes = [];
  st.seen = {};
  st.votes = {};
  st.caught = null;
  st.guess = null;
  st.result = null;
  st.phase = 'reveal';
  st.timer = null;
}
const totalTurns = (st) => st.order.length * st.s.laps;
const drawer = (st) => st.order[st.turn % st.order.length];

function startDraw(st) {
  while (st.turn < totalTurns(st) && !st.players.includes(drawer(st))) st.turn++;
  st.phase = 'draw';
  st.timer = timerFor(st.s.drawTime);
}
function nextTurn(st) {
  st.turn++;
  while (st.turn < totalTurns(st) && !st.players.includes(drawer(st))) st.turn++;
  if (st.turn >= totalTurns(st)) {
    st.phase = 'vote';
    st.timer = null;
  } else st.timer = timerFor(st.s.drawTime);
}
function tally(st) {
  const cnt = {};
  for (const t of Object.values(st.votes)) cnt[t] = (cnt[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(cnt));
  const top = Object.keys(cnt).filter((k) => cnt[k] === max);
  const accused = top.length === 1 ? top[0] : null;
  st.accused = accused;
  st.voteCnt = cnt;
  if (accused && st.fakes.includes(accused)) {
    st.caught = accused;
    st.phase = 'fakeguess';
  } else finish(st, 'fake', accused ? 'Yanlış kişi suçlandı!' : 'Oylar bölündü, kimse suçlanamadı.');
}
function finish(st, winner, reason) {
  const pts = {};
  if (winner === 'fake') st.fakes.forEach((p) => (pts[p] = 2));
  else st.players.filter((p) => !st.fakes.includes(p)).forEach((p) => (pts[p] = 1));
  for (const [p, n] of Object.entries(pts)) st.scores[p] += n;
  st.result = { winner, reason, pts };
  st.phase = 'result';
}

const game = {
  id: 'fake',
  name: 'Sahte Ressam',
  emoji: '🖼️',
  color: '#ec4899',
  min: 4,
  max: 10,
  tagline: 'Herkes aynı resme birer çizgi ekler — biri neyin çizildiğini bilmiyor. Casus Kim? ile çizim oyununun karışımı.',
  rules: [
    ['Roller', 'Herkes kategoriyi ve gizli kelimeyi görür; SAHTE RESSAM sadece kategoriyi görür.'],
    ['Çizim', 'Sırayla herkes ortak resme TEK BİR ÇİZGİ ekler (kalemi kaldırmadan). Ayara göre iki tur döner. Her oyuncunun çizgisi kendi renginde.'],
    ['İkilem', 'Ressamlar kelimeyi bildiğini göstermek ister ama çok belli ederse sahte ressam kelimeyi kapar. Sahte ressam ise çaktırmadan uyum sağlamaya çalışır.'],
    ['Oylama', 'Çizimler bitince herkes sahte olduğunu düşündüğü kişiye oy verir. Oylar bölünürse sahte ressam kazanır.'],
    ['Son şans', 'Yakalanan sahte ressam kelimeyi tahmin eder. Bilirse yine kazanır!'],
    ['Puan', 'Sahte ressam kazanırsa +2. Ressamlar kazanırsa her ressam +1.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'clue', label: 'Kategoriler (Tek İpucu paketleri)' },
    { key: 'level', type: 'select', label: 'Kelime zorluğu', options: [['kolay', 'Kolay'], ['kolay+', 'Kolay+Orta'], ['karisik', 'Karışık']] },
    { key: 'laps', type: 'select', label: 'Herkes kaç çizgi', options: [[1, '1'], [2, '2'], [3, '3']] },
    { key: 'fakes', type: 'select', label: 'Sahte ressam sayısı', options: [['auto', 'Otomatik'], [1, '1'], [2, '2']], help: 'Otomatik: 8+ oyuncuda 2' },
    { key: 'drawTime', type: 'select', label: 'Çizgi başına süre', options: [[0, 'Sınırsız'], [10, '10 sn'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn']] },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 1, max: 10 },
  ],
  localOff: ['drawTime'],
  defaults: { packs: ['hayvan', 'esya', 'yemek', 'yer', 'masal', 'spor'], level: 'kolay', laps: 2, fakes: 'auto', drawTime: 30, rounds: 3 },
  validate(s) {
    return buildDeck(s).length < 3 ? 'Seçili kategorilerde yeterli kelime yok.' : null;
  },
  setup(players, s, ctx) {
    const st = {
      players: players.map((p) => p.id), names: names(players), s: { ...s, laps: +s.laps }, pool: buildDeck(s),
      scores: zeros(players), round: 0,
      colors: Object.fromEntries(players.map((p, i) => [p.id, PCOLORS[i % PCOLORS.length]])),
    };
    if (ctx && ctx.mode === 'local') st.s.drawTime = 0;
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'seen':
        if (st.phase !== 'reveal' || !inGame) break;
        st.seen[me] = true;
        if (st.players.every((p) => st.seen[p])) startDraw(st);
        break;
      case 'start':
        if (isAdmin(actor) && st.phase === 'reveal') startDraw(st);
        break;
      case 'stroke': {
        if (st.phase !== 'draw' || (me !== drawer(st) && !isAdmin(actor))) break;
        if (a.turn !== undefined && a.turn !== st.turn + 1) break; // sıra bu arada geçti
        const p = Array.isArray(a.p) ? a.p.slice(0, 1200).map((x) => Math.max(0, Math.min(1000, Math.round(+x) || 0))) : [];
        if (p.length >= 2) st.strokes.push({ c: st.colors[drawer(st)], w: 8, p, by: drawer(st) });
        nextTurn(st);
        break;
      }
      case 'vote':
        if (st.phase !== 'vote' || !inGame || a.target === me || !st.players.includes(a.target)) break;
        st.votes[me] = a.target;
        if (st.players.every((p) => st.votes[p])) tally(st);
        break;
      case 'closeVote':
        if (isAdmin(actor) && st.phase === 'vote') {
          if (a.decide !== undefined) {
            st.votes = a.decide ? { _grup: a.decide } : {};
          }
          tally(st);
        }
        break;
      case 'fakeGuess': {
        if (st.phase !== 'fakeguess' || (me !== st.caught && !isAdmin(actor))) break;
        const t = String(a.text || '').trim().slice(0, 40);
        const ok = t && (sameWord(t, st.word.w) || fold(t) === fold(st.word.w));
        st.guess = { text: t, ok };
        if (ok) finish(st, 'fake', `${st.names[st.caught]} yakalandı ama kelimeyi bildi: “${t}”!`);
        else finish(st, 'artists', `${st.names[st.caught]} yakalandı ve “${t || '—'}” dedi. Yanlış!`);
        break;
      }
      case 'override':
        // tahmin eş anlamlıysa ressamlar/moderatör doğru sayabilir
        if (isAdmin(actor) && st.phase === 'result' && st.guess && !st.guess.ok) {
          for (const p of Object.keys(st.result.pts)) st.scores[p] -= st.result.pts[p];
          st.guess.ok = true;
          finish(st, 'fake', `${st.names[st.caught]} yakalandı ama tahmini doğru sayıldı: “${st.guess.text}”.`);
        }
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'result') break;
        if (st.round >= st.s.rounds) st.phase = 'end';
        else newRound(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          st.scores = Object.fromEntries(st.players.map((p) => [p, 0]));
          st.round = 0;
          newRound(st);
        }
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'draw') {
      nextTurn(st); // süre biterse çizgisiz geçer
      return true;
    }
    return false;
  },
  pending(st) {
    if (st.phase === 'reveal') return st.players.filter((p) => !st.seen[p]).map((pid) => ({ pid, note: 'Kelimene gizlice bak' }));
    if (st.phase === 'draw') return [{ pid: drawer(st), note: 'Resme tek bir çizgi ekle' }];
    if (st.phase === 'fakeguess') return [{ pid: st.caught, note: 'Kelimeyi tahmin et' }];
    return [];
  },
  common(st) {
    const N = st.names;
    const done = ['result', 'end'].includes(st.phase);
    return {
      phase: st.phase, round: st.round, rounds: st.s.rounds, timer: st.timer,
      cat: `${st.word.emoji} ${st.word.cat}`,
      strokes: st.strokes.map(({ c, w, p }) => ({ c, w, p })),
      drawer: st.phase === 'draw' ? N[drawer(st)] : null, drawerId: st.phase === 'draw' ? drawer(st) : null,
      turn: st.turn + 1, turns: totalTurns(st),
      order: st.order.map((p) => ({ id: p, name: N[p], color: st.colors[p] })),
      players: st.players.map((id) => ({ id, name: N[id] })),
      seenCount: Object.keys(st.seen).length, total: st.players.length, fakeCount: st.fakes.length,
      voted: Object.keys(st.votes).length, notVoted: st.players.filter((p) => !st.votes[p]).map((p) => N[p]),
      caught: st.caught ? N[st.caught] : null,
      result: done && st.result ? {
        ...st.result, word: st.word.w, fakes: [...st.fakes.map((p) => N[p]), ...(st.gone || []).map((p) => `${N[p]} (ayrıldı)`)], guess: st.guess,
        votes: Object.entries(st.voteCnt || {}).filter(([k]) => k !== '_grup').map(([p, c]) => `${N[p] || p}: ${c}`),
      } : null,
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    const fake = st.fakes.includes(pid);
    return {
      ...game.common(st),
      isFake: fake, word: fake ? null : st.word.w, seen: !!st.seen[pid], myTurn: st.phase === 'draw' && drawer(st) === pid,
      myColor: st.colors[pid], myVote: st.votes[pid] || null, amCaught: st.caught === pid, key: `${st.round}`,
      partners: fake ? st.fakes.filter((p) => p !== pid).map((p) => st.names[p]) : [],
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    delete st.seen[pid];
    delete st.votes[pid];
    for (const k of Object.keys(st.votes)) if (st.votes[k] === pid) delete st.votes[k];
    if (st.fakes.includes(pid)) {
      st.fakes = st.fakes.filter((p) => p !== pid);
      (st.gone ||= []).push(pid);
      if (!st.fakes.length && !['result', 'end'].includes(st.phase)) return finish(st, 'artists', `${st.names[pid]} (sahte ressam) oyundan ayrıldı.`);
    }
    if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) startDraw(st);
    else if (st.phase === 'draw' && drawer(st) === pid) nextTurn(st);
    else if (st.phase === 'vote' && st.players.every((p) => st.votes[p])) tally(st);
    else if (st.phase === 'fakeguess' && st.caught === pid) finish(st, 'artists', `${st.names[pid]} oyundan ayrıldı.`);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// Tek çizgi ekleme tuvali: önceki çizgiler arka planda, kendi çizgin kendi renginde
function StrokePad({ strokes, color, onSubmit, timer }) {
  const ref = useRef();
  const line = useRef(null);
  const [, force] = useState(0);
  const redraw = () => {
    const cv = ref.current;
    if (!cv) return;
    paint(cv.getContext('2d'), line.current ? [...strokes, { c: color, w: 8, p: line.current }] : strokes);
  };
  const latest = useRef(redraw);
  latest.current = redraw;
  useEffect(() => {
    const cv = ref.current;
    const unfit = fitCanvas(cv, () => latest.current());
    const unlock = lockTouch(cv);
    return () => { unfit(); unlock(); };
  }, []);
  useEffect(redraw, [strokes.length]);
  // süre bitiyorsa çizilmiş ama eklenmemiş çizgi kaybolmasın
  useAutoSubmit(timer, () => { if (line.current && line.current.length > 2) onSubmit(line.current); });
  const pt = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  const drawing = useRef(false);
  const down = (e) => {
    e.preventDefault();
    if (line.current && line.current.length > 2) return; // tek çizgi: önce geri al
    ref.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    line.current = pt(e);
    redraw();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const [x, y] = pt(e);
    const p = line.current;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 5) return;
    p.push(x, y);
    redraw();
  };
  const up = () => {
    if (drawing.current) force((x) => x + 1);
    drawing.current = false;
  };
  const has = line.current && line.current.length >= 2;
  return html`<div class="drawpad">
    <canvas ref=${ref} class="drawing live" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} onPointerLeave=${up}></canvas>
    <div class="row gap">
      <button class="btn ghost grow" disabled=${!has} onClick=${() => { line.current = null; redraw(); force((x) => x + 1); }}>↶ Sil, yeniden çiz</button>
      <button class="btn primary grow" disabled=${!has} onClick=${() => onSubmit(line.current)}>Çizgiyi ekle ✓</button>
    </div>
    <small class="muted center">Kalemi kaldırmadan TEK bir çizgi çiz. Rengin: <i class="swatch" style=${`--c:${color}`}></i> ${cname(color)}</small>
  </div>`;
}

function Legend({ v }) {
  return html`<div class="chips center">${v.order.map((o) => html`<span class=${`chip static ${v.drawerId === o.id ? 'on' : ''}`}><i class="swatch" style=${`--c:${o.color}`}></i>${o.name}<small class="mark-only">${cname(o.color)}</small></span>`)}</div>`;
}

function RoleCard({ v }) {
  return html`<${Reveal} cover="Kelimeni görmek için dokun" key=${v.key}>
    ${v.isFake
      ? html`<div class="role spy"><div class="role-emoji">🎭</div><div class="role-title">SAHTE RESSAMSIN</div><p>Kelimeyi bilmiyorsun. Kategori: <b>${v.cat}</b>. Çaktırmadan uyum sağla!</p>
          ${v.partners.length > 0 && html`<div class="pill">Diğer sahte: <b>${v.partners.join(', ')}</b></div>`}</div>`
      : html`<div class="role"><div class="role-sub">${v.cat}</div><div class="role-title">${[trUpper(v.word)]}</div><p class="muted">Aranızda ${v.fakeCount > 1 ? `${v.fakeCount} sahte ressam` : 'bir sahte ressam'} var.</p></div>`}
  <//>`;
}

function ResultBox({ v, act, admin }) {
  const r = v.result;
  return html`<div class=${`result ${r.winner === 'fake' ? 'spywin' : 'townwin'}`}><div class="result-emoji">${r.winner === 'fake' ? '🎭' : '🎨'}</div>
    <h2>${r.winner === 'fake' ? 'Sahte ressam kazandı!' : 'Ressamlar kazandı!'}</h2><p>${r.reason}</p>
    <p>Kelime: <b>${trUpper(r.word)}</b> · Sahte: <b>${r.fakes.join(', ')}</b></p>
    ${r.votes.length > 0 && html`<small class="muted">${r.votes.join(' · ')}</small>`}</div>
    ${admin && r.guess && !r.guess.ok && html`<button class="btn ghost block" onClick=${() => act({ type: 'override' })}>Tahmini doğru say (eş anlamlı)</button>`}`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<${Podium} list=${v.ranking} title="🏆 Final" />`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${ph === 'draw' && html`<span class="tag">Çizgi ${v.turn}/${v.turns}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph !== 'result' && html`<${RoleCard} v=${v} />`}
    ${ph === 'reveal' && (v.seen ? html`<${Banner}>Diğerleri bekleniyor… (${v.seenCount}/${v.total})<//>` : html`<button class="btn primary block big" onClick=${() => act({ type: 'seen' })}>Gördüm ✓</button>`)}
    ${ph === 'draw' && (v.myTurn
      ? html`<${Banner} kind="warn">✏️ Sıra sende! Resme tek bir çizgi ekle.<//><${StrokePad} strokes=${v.strokes} color=${v.myColor} timer=${v.timer} onSubmit=${(p) => act({ type: 'stroke', p, turn: v.turn })} key=${v.turn} />`
      : html`<${Banner}>✏️ ${v.drawer} çiziyor…<//><div class="card"><${StrokeView} strokes=${v.strokes} /></div><${Legend} v=${v} />`)}
    ${ph === 'vote' && html`<div class="card"><${StrokeView} strokes=${v.strokes} /></div>
      <div class="card"><h3>${v.myVote ? 'Oyun kaydedildi ✓ (değiştirebilirsin)' : '🕵️ Sahte ressam kim?'}</h3>
        <${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} selected=${v.myVote} onPick=${(id) => act({ type: 'vote', target: id })} /></div>`}
    ${ph === 'fakeguess' && (v.amCaught
      ? html`<${Banner} kind="warn">Yakalandın! Son şans: kelime neydi? (Kategori: ${v.cat})<//><${AnswerForm} label="Tahminin" max=${40} onSubmit=${(t) => act({ type: 'fakeGuess', text: t })} />`
      : html`<${Banner} kind="warn">🎭 ${v.caught} yakalandı ve kelimeyi tahmin ediyor…<//>`)}
    ${ph === 'result' && html`<${ResultBox} v=${v} /><div class="card"><${StrokeView} strokes=${v.strokes} /></div><${Podium} list=${v.ranking} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} kazandı!`)}</h2></div><${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span><span class="tag">Kategori: ${v.cat}</span>${ph === 'draw' && html`<span class="tag">Çizgi ${v.turn}/${v.turns}</span>`}</div>
    ${ph === 'reveal' && html`<div class="card center"><h2>Herkes kelimesine baksın</h2><p>${v.seenCount}/${v.total}</p><button class="btn primary" onClick=${() => act({ type: 'start' })}>Çizime başla ✏️</button></div>`}
    ${ph !== 'reveal' && html`<div class="card fake-canvas"><${StrokeView} strokes=${v.strokes} /></div><${Legend} v=${v} />`}
    ${ph === 'draw' && html`<div class="center"><h2>✏️ ${v.drawer} çiziyor</h2></div>${v.timer && html`<${Timer} t=${v.timer} big />`}
      <button class="btn xs ghost" onClick=${() => confirm(`${v.drawer} çizmeden sıra geçsin mi?`) && act({ type: 'stroke', p: [], turn: v.turn })}>Sırayı geç</button>`}
    ${ph === 'vote' && (local
      ? html`<div class="card"><h3>Herkes aynı anda parmakla göstersin — en çok kimi gösterdiniz?</h3>
          <${PlayerGrid} players=${v.players} onPick=${(id) => confirm('Bu kişi suçlansın mı?') && act({ type: 'closeVote', decide: id })} />
          <button class="btn ghost block" onClick=${() => act({ type: 'closeVote', decide: null })}>Oylar bölündü</button></div>`
      : html`<div class="card center"><h2>🕵️ Sahte ressam kim? Telefonlardan oylayın</h2><p>${v.voted}/${v.total} · bekleniyor: ${v.notVoted.join(', ')}</p>
          <button class="btn ghost" onClick=${() => act({ type: 'closeVote' })}>Oylamayı bitir</button></div>`)}
    ${ph === 'fakeguess' && html`<${Banner} kind="warn">🎭 ${v.caught} yakalandı! Son şans: kelimeyi tahmin ediyor…<//>
      ${!local && html`<button class="btn xs ghost" onClick=${() => confirm('Tahmin beklenmesin mi? Yanlış sayılır.') && act({ type: 'fakeGuess', text: '' })}>Tahmini atla (yanlış say)</button>`}`}
    ${ph === 'result' && html`<${ResultBox} v=${v} act=${act} admin /><${Podium} list=${v.ranking} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki tur →'}</button>`}
  </div>`;
}
