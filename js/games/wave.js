// DALGA BOYU — İki uçlu bir skala, gizli bir hedef. İpucu Veren hedefe uyan bir şey söyler,
// diğerleri iğnelerini telefondan ayarlar. Eğlence tartışmadan gelir.
import { html, useState, useRef, useEffect } from '../lib.js';
import { shuffle } from '../core/util.js';
import { drawCards } from '../content/fresh.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, names, zeros, ranked, Podium, TEAMS, teamsForStart, teamField, restart } from './common.js';

const COLORS = ['#ff4d5a', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#eab308', '#f97316', '#06b6d4', '#84cc16', '#e11d48'];
// hedefe uzaklığa göre puan (skala 0–100)
const ZONES = [
  [4, 4],
  [9, 3],
  [15, 2],
];
const ptsFor = (d) => (ZONES.find(([r]) => d <= r) || [0, 0])[1];

// Hedef: skala 7 dilime bölünür, dilimler karışık sırayla sırayla kullanılır. Böylece uçlar (0–14, 86–100)
// diğer bölgeler kadar sık gelir ve art arda aynı bölge tekrar etmez.
const BINS = 7;
function drawTarget(st) {
  if (!st.tbins || !st.tbins.length) {
    let b = shuffle([...Array(BINS).keys()]);
    if (st.lastBin != null && b[b.length - 1] === st.lastBin) b = [b[b.length - 1], ...b.slice(0, -1)];
    st.tbins = b;
  }
  const bin = st.tbins.pop();
  st.lastBin = bin;
  const w = 100 / BINS;
  return Math.max(0, Math.min(100, Math.round(bin * w + Math.random() * w)));
}

function newTurn(st) {
  st.turnNo++;
  // odadan çıkanı ve tahmin edecek kimsesi kalmayanı atla
  while (st.turnNo < st.givers.length && (!st.players.includes(st.givers[st.turnNo]) || !guessers(st, st.givers[st.turnNo]).length)) st.turnNo++;
  if (st.turnNo >= st.givers.length) {
    st.phase = 'end';
    st.timer = null;
    return;
  }
  st.giver = st.givers[st.turnNo];
  st.cards = drawCards('scale', st.pool, 2);
  st.scale = null;
  st.target = drawTarget(st);
  st.clue = null;
  st.needles = {};
  st.locked = {};
  st.lr = {};
  st.res = null;
  st.phase = 'pick';
  st.timer = null;
}
// tahmin edenler: kooperatifte herkes; takım modunda ipucu verenin takımı
function guessers(st, giver = st.giver) {
  return st.players.filter((p) => p !== giver && (st.s.mode !== 'takim' || st.teamOf[p] === st.teamOf[giver]));
}
function average(st, ids) {
  return ids.length ? ids.reduce((sum, id) => sum + (st.needles[id] ?? 50), 0) / ids.length : 50;
}
function rivals(st) {
  return st.s.mode === 'takim' ? st.players.filter((p) => st.teamOf[p] !== st.teamOf[st.giver]) : [];
}

function toGuess(st) {
  st.phase = 'guess';
  for (const p of guessers(st)) st.needles[p] = 50;
  st.timer = timerFor(st.s.guessTime);
}

function afterGuess(st) {
  if (st.s.mode === 'takim' && rivals(st).length) {
    st.phase = 'lr';
    st.timer = null;
  } else reveal(st);
}

function reveal(st) {
  const gs = guessers(st);
  const res = { per: {}, giver: 0, avg: average(st, gs) };
  for (const p of gs) {
    const d = Math.abs((st.needles[p] ?? 50) - st.target);
    res.per[p] = { d: Math.round(d), pts: ptsFor(d) };
  }
  const avgPts = gs.length ? gs.reduce((a, p) => a + res.per[p].pts, 0) / gs.length : 0;
  if (st.s.mode === 'takim') {
    const avg = res.avg;
    res.teamPts = ptsFor(Math.abs(avg - st.target));
    const team = st.teamOf[st.giver];
    st.teamScores[team] += res.teamPts;
    // rakip takım: hedef takım iğnesinin solunda mı sağında mı?
    const side = st.target < avg ? 'sol' : 'sag';
    const votes = Object.values(st.lr);
    const cnt = { sol: votes.filter((x) => x === 'sol').length, sag: votes.filter((x) => x === 'sag').length };
    res.lrPick = cnt.sol === cnt.sag ? null : cnt.sol > cnt.sag ? 'sol' : 'sag';
    res.lrOk = res.teamPts < 4 && res.lrPick === side;
    res.side = side;
    if (res.lrOk) st.teamScores[team === 'A' ? 'B' : 'A'] += 1;
  } else {
    st.coop += gs.reduce((a, p) => a + res.per[p].pts, 0);
    st.coopMax += gs.length * 4;
  }
  for (const p of gs) st.scores[p] += res.per[p].pts;
  res.giver = Math.round(avgPts);
  st.scores[st.giver] += res.giver;
  st.res = res;
  st.phase = 'reveal';
  st.timer = null;
}

const game = {
  id: 'wave',
  name: 'Dalga Boyu',
  emoji: '📡',
  color: '#22d3ee',
  noLocal: true,
  min: 3,
  max: 12,
  tagline: '“Soğuk ↔ Sıcak” gibi bir skala, gizli bir hedef ve tek bir ipucu. Tartıştırması çok yüksek!',
  rules: [
    ['Skala', 'Ekranda (ya da telefonlarda) iki zıt uçlu bir skala çıkar (Soğuk ↔ Sıcak). Üzerinde dar, gizli bir hedef bölge vardır; onu sadece o turun İpucu Vereni görür. Hedef skalanın her yerine eşit sıklıkla düşer — uçlar dahil.'],
    ['İpucu', 'İpucu Veren iki skala kartından birini seçer ve hedefin konumuna uyan TEK bir şey söyler. Hedef sıcağa yakın ama uçta değilse “çay” diyebilir.'],
    ['Tahmin', 'Diğerleri telefonlarından kendi iğnelerini kaydırır; ekranda herkesin renkli iğnesi canlı hareket eder. Tartışın! Hazır olunca “Kilitle”.'],
    ['Sadece telefonla', 'Bilgisayar/TV şart değil: moderatör telefon olarak oda kurarsa skala ve sonuçlar herkesin telefonunda görünür; turu moderatör “Masa” sekmesinden ilerletir.'],
    ['Puan', 'Hedefin tam ortası 4, yakını 3, biraz uzağı 2 puan. İpucu Veren, tahmin edenlerin ortalama puanını alır.'],
    ['Takım modu', 'İpucu Verenin takımındaki herkes kendi iğnesini ayarlar; takımın tahmini bu iğnelerin ORTALAMASIDIR ve ekranda beyaz kesikli “takım iğnesi” olarak anlık görünür. Takım puanı sadece bu ortalamaya göre verilir. Rakip takım, hedefin takım iğnesinin SOLUNDA mı SAĞINDA mı kaldığını tahmin eder; bilirse +1 (takım tam isabet yaptıysa bu hak yanar).'],
    ['Kişisel puan', 'Kim daha iyi okuduğunu görsün diye her iğne ayrıca kişisel olarak da puanlanır; bu sadece oyuncu sıralamasına yazılır, takım skorunu etkilemez.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'scale', label: 'Skala paketleri' },
    { key: 'mode', type: 'select', label: 'Oyun şekli', options: [['coop', '🤝 Kooperatif'], ['takim', '👥 İki takım']] },
    { ...teamField, show: (s) => s.mode === 'takim' },
    { key: 'clueMode', type: 'select', label: 'İpucu', options: [['sozlu', '🗣️ Sesli söylenir'], ['yazili', '✍️ Telefona yazılır']] },
    { key: 'perPlayer', type: 'number', label: 'Herkes kaç kez ipucu versin', min: 1, max: 3 },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk']] },
  ],
  warn: (st) => {
    if (st.s.mode !== 'takim') return null;
    const few = TEAMS.filter((t) => st.players.filter((p) => st.teamOf[p] === t.id).length < 2).map((t) => t.name);
    return few.length ? `${few.join(' ve ')} tarafında tahmin edecek kimse kalmadı; o takımın turları atlanıyor.` : null;
  },
  defaults: { packs: ['genel', 'oyun'], randomTeams: false, mode: 'coop', clueMode: 'sozlu', perPlayer: 1, guessTime: 90 },
  validate(s, n) {
    if (s.mode === 'takim' && n < 4) return 'Takım modu için en az 4 oyuncu gerekli.';
    return poolFrom('scale', s.packs).length < 4 ? 'Seçili paketlerde yeterli skala yok.' : null;
  },
  setup(players, s) {
    const ids = shuffle(players.map((p) => p.id));
    const teamOf = s.mode === 'takim' ? teamsForStart(players.map((p) => p.id), s) : Object.fromEntries(ids.map((p) => [p, null]));
    if (s.mode === 'takim') {
      const a = ids.filter((p) => teamOf[p] === 'A').length, b = ids.length - a;
      if (a < 2 || b < 2) throw new Error('Takım modunda her takımda en az 2 kişi olmalı. Ayarlardan takımları düzenle.');
    }
    let givers = [];
    if (s.mode === 'takim') {
      // ipucu verme sırası takımlar arasında dönüşümlü
      const A = ids.filter((p) => teamOf[p] === 'A'), B = ids.filter((p) => teamOf[p] === 'B');
      const len = Math.max(A.length, B.length);
      for (let k = 0; k < s.perPlayer; k++) for (let i = 0; i < len; i++) givers.push(A[i % A.length], B[i % B.length]);
    } else for (let k = 0; k < s.perPlayer; k++) givers.push(...ids);
    const st = {
      players: ids, names: names(players), s: { ...s }, teamOf, givers, turnNo: -1,
      pool: poolFrom('scale', s.packs), scores: zeros(players), teamScores: { A: 0, B: 0 }, coop: 0, coopMax: 0,
      colors: Object.fromEntries(ids.map((p, i) => [p, COLORS[i % COLORS.length]])),
    };
    newTurn(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const giverOrAdmin = me === st.giver || isAdmin(actor);
    switch (a.type) {
      case 'pick':
        if (st.phase !== 'pick' || !giverOrAdmin || ![0, 1].includes(a.i)) break;
        st.scale = st.cards[a.i];
        st.phase = 'clue';
        break;
      case 'clue':
        if (st.phase !== 'clue' || !giverOrAdmin) break;
        st.clue = String(a.text || '').trim().slice(0, 60) || null;
        toGuess(st);
        break;
      case 'needle':
        if (st.phase !== 'guess' || !guessers(st).includes(me) || st.locked[me]) break;
        st.needles[me] = Math.max(0, Math.min(100, Math.round(+a.v || 0)));
        break;
      case 'lock':
        if (st.phase !== 'guess' || !guessers(st).includes(me)) break;
        if (!st.locked[me] && Number.isFinite(a.v)) st.needles[me] = Math.max(0, Math.min(100, Math.round(a.v)));
        st.locked[me] = !st.locked[me];
        if (guessers(st).every((p) => st.locked[p])) afterGuess(st);
        break;
      case 'lr':
        if (st.phase !== 'lr' || !rivals(st).includes(me) || !['sol', 'sag'].includes(a.side)) break;
        st.lr[me] = a.side;
        if (rivals(st).every((p) => st.lr[p])) reveal(st);
        break;
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'guess') afterGuess(st);
        else if (st.phase === 'lr') reveal(st);
        else if (['pick', 'clue'].includes(st.phase) && (a.turn === undefined || a.turn === st.turnNo + 1)) newTurn(st);
        break;
      case 'next':
        if (isAdmin(actor) && st.phase === 'reveal') newTurn(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') restart(st, game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s));
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'guess') {
      afterGuess(st);
      return true;
    }
    return false;
  },
  waits(st) {
    if (st.phase === 'pick' || st.phase === 'clue') return [st.giver];
    if (st.phase === 'guess') return guessers(st).filter((p) => !st.locked[p]);
    return st.phase === 'lr' ? rivals(st).filter((p) => !st.lr[p]) : [];
  },
  common(st) {
    const N = st.names;
    const gs = guessers(st);
    const team = st.teamOf[st.giver];
    return {
      phase: st.phase, timer: st.timer, mode: st.s.mode, clueMode: st.s.clueMode,
      turn: st.turnNo + 1, turns: st.givers.length,
      giver: N[st.giver], giverId: st.giver, giverColor: st.colors[st.giver],
      team: team ? TEAMS.find((t) => t.id === team) : null,
      scale: st.scale, clue: st.clue,
      needles: ['guess', 'lr', 'reveal'].includes(st.phase) ? gs.map((p) => ({ id: p, name: N[p], v: st.needles[p] ?? 50, color: st.colors[p], locked: !!st.locked[p] })) : [],
      lockedCount: gs.filter((p) => st.locked[p]).length, guesserCount: gs.length,
      rivalsNames: rivals(st).map((p) => N[p]), lrCount: Object.keys(st.lr || {}).length,
      target: st.phase === 'reveal' ? st.target : null,
      // takım modunda takımın tahmini = iğnelerin ortalaması (anlık)
      teamAvg: st.s.mode === 'takim' && ['guess', 'lr', 'reveal'].includes(st.phase) && gs.length
        ? average(st, gs)
        : null,
      res: st.res && {
        ...st.res,
        per: Object.entries(st.res.per).map(([p, r]) => ({ name: N[p], color: st.colors[p], ...r })).sort((a, b) => b.pts - a.pts),
      },
      teams: TEAMS.map((t) => ({ ...t, score: st.teamScores[t.id], members: st.players.filter((p) => st.teamOf[p] === t.id).map((p) => N[p]) })),
      coop: st.coop, coopMax: st.coopMax,
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    const amGiver = pid === st.giver;
    return {
      ...c,
      amGiver,
      giverAvg: amGiver && c.needles.length ? c.teamAvg ?? average(st, guessers(st)) : null,
      cards: amGiver && st.phase === 'pick' ? st.cards : null,
      secret: amGiver && ['clue', 'guess', 'lr'].includes(st.phase) ? st.target : null,
      canGuess: st.phase === 'guess' && guessers(st).includes(pid),
      myNeedle: st.needles ? st.needles[pid] ?? 50 : 50,
      myLocked: !!(st.locked && st.locked[pid]),
      myColor: st.colors[pid],
      canLR: st.phase === 'lr' && rivals(st).includes(pid),
      myLR: st.lr ? st.lr[pid] || null : null,
      myPts: st.res ? (amGiver ? st.res.giver : st.res.per[pid] ? st.res.per[pid].pts : null) : null,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    st.givers = [...st.givers.slice(0, st.turnNo + 1), ...st.givers.slice(st.turnNo + 1).filter((p) => p !== pid)];
    if (st.locked) delete st.locked[pid];
    if (st.needles) delete st.needles[pid];
    if (st.lr) delete st.lr[pid];
    // ipucu veren gitti ya da tahmin edecek kimse kalmadı: tur puansız geçer
    if (['pick', 'clue', 'guess', 'lr'].includes(st.phase) && (st.giver === pid || !guessers(st).length)) return newTurn(st);
    if (st.phase === 'guess' && guessers(st).every((p) => st.locked[p])) afterGuess(st);
    else if (st.phase === 'lr' && rivals(st).every((p) => st.lr[p])) reveal(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- kadran ----------------
const R = 100;
const pos = (v, r = R) => {
  const ang = Math.PI * (1 - v / 100); // 0 → sol, 100 → sağ
  return [110 + r * Math.cos(ang), 110 - r * Math.sin(ang)];
};
function wedge(from, to, r = R) {
  const a = pos(Math.max(0, from), r), b = pos(Math.min(100, to), r);
  return `M110,110 L${a[0]},${a[1]} A${r},${r} 0 0,1 ${b[0]},${b[1]} Z`;
}

export function Dial({ scale, target, showTarget, needles = [], small, curtain, teamNeedle }) {
  const tip = teamNeedle == null ? null : pos(teamNeedle, 105);
  const zone = target != null ? [[15, '#facc15'], [9, '#fb923c'], [4, '#ef4444']] : [];
  return html`<div class=${`dial ${small ? 'small' : ''}`}>
    <svg viewBox="0 0 220 125">
      <path d=${wedge(0, 100)} fill="#2a1a1e" stroke="rgba(255,255,255,.15)" />
      ${showTarget && zone.map(([w, c]) => html`<path d=${wedge(target - w, target + w)} fill=${c} />`)}
      ${curtain && html`<path class=${`curtain ${curtain}`} d=${wedge(0, 100)} fill="#3a2a30" />`}
      ${needles.map((n) => html`<g class="needle">
        <line x1="110" y1="110" x2=${pos(n.v, 98)[0]} y2=${pos(n.v, 98)[1]} stroke=${n.color} stroke-width=${n.locked ? 3.5 : 2.5} stroke-linecap="round" opacity=${n.faint ? 0.45 : n.locked ? 1 : 0.8} />
        <circle cx=${pos(n.v, 98)[0]} cy=${pos(n.v, 98)[1]} r="4" fill=${n.color} />
      </g>`)}
      ${teamNeedle != null && html`<g class="average-needle" stroke-dasharray="5 3">
        <line x1="110" y1="110" x2=${tip[0]} y2=${tip[1]} stroke="#160f16" stroke-width="4" />
        <line x1="110" y1="110" x2=${tip[0]} y2=${tip[1]} stroke="white" stroke-width="2.2" />
      </g>`}
      <circle cx="110" cy="110" r="7" fill="#fff" />
    </svg>
    ${teamNeedle != null && html`<small class="dial-average">Ortalama tahmin · ${teamNeedle.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} / 100</small>`}
    ${showTarget && target != null && html`<small class="dial-target">Hedef · ${target} / 100</small>`}
    ${scale && html`<div class="dial-ends"><span>⬅ ${[scale.a]}</span><span>${[scale.b]} ➡</span></div>`}
  </div>`;
}

function NeedleControl({ v, act }) {
  const [val, setVal] = useState(v.myNeedle);
  const last = useRef(0);
  const send = (x) => {
    setVal(x);
    const now = Date.now();
    if (now - last.current > 120) {
      last.current = now;
      act({ type: 'needle', v: x });
    }
  };
  useEffect(() => {
    if (v.myLocked) return;
    // bırakınca son değeri kesin gönder
    const t = setTimeout(() => act({ type: 'needle', v: val }), 200);
    return () => clearTimeout(t);
  }, [val, v.myLocked]);
  return html`<div class="stack">
    <${Dial} scale=${v.scale} needles=${[...(v.mode === 'takim' ? v.needles.filter((n) => n.id !== v.me).map((n) => ({ ...n, locked: false, faint: true })) : []), { v: val, color: v.myColor, locked: v.myLocked }]} teamNeedle=${v.teamAvg} />
    ${v.mode === 'takim' && html`<small class="muted center">Beyaz kesikli çizgi = takımın ortalama tahmini (puan buna göre)</small>`}
    <label class="center" for="wave-range">Tahminin · ${val} / 100</label>
    <input id="wave-range" aria-label="Tahmin ibresi" type="range" min="0" max="100" value=${val} disabled=${v.myLocked} onInput=${(e) => send(+e.target.value)} class="needle-range" style=${`accent-color:${v.myColor}`} />
    <div class="row gap center"><button class="btn" aria-label="Tahmini azalt" disabled=${v.myLocked || val === 0} onClick=${() => send(Math.max(0, val - 1))}>◀</button><button class="btn" aria-label="Tahmini artır" disabled=${v.myLocked || val === 100} onClick=${() => send(Math.min(100, val + 1))}>▶</button></div>
    <button class=${`btn block big ${v.myLocked ? 'good' : 'primary'}`} onClick=${() => act({ type: 'lock', v: val })}>${v.myLocked ? '🔒 Kilitli (açmak için dokun)' : '🔒 Kilitle'}</button>
    <small class="muted center">Kilitleyen: ${v.lockedCount}/${v.guesserCount}</small>
  </div>`;
}

function ClueForm({ act }) {
  const [t, setT] = useState('');
  return html`<form class="card stack" onSubmit=${(e) => { e.preventDefault(); if (t.trim()) act({ type: 'clue', text: t }); }}>
    <label for="wave-hint">İpucun</label><input id="wave-hint" class="big-input" maxlength="60" value=${t} onInput=${(e) => setT(e.target.value)} placeholder="ör. çay" />
    <button class="btn primary block" type="submit" disabled=${!t.trim()}>Gönder</button></form>`;
}

function Reveal({ v }) {
  return html`<div class="stack">
    ${v.mode === 'takim'
      ? html`<div class="card center"><h3>${v.team.name}: +${v.res.teamPts}</h3>${v.res.lrPick && html`<p>Rakip “${v.res.lrPick === 'sol' ? 'solda' : 'sağda'}” dedi — ${v.res.teamPts === 4 ? 'tam isabette rakibe puan yok.' : v.res.lrOk ? 'bildi, +1!' : 'bilemedi.'}</p>`}</div>`
      : html`<div class="card center"><p>İpucu veren ${v.giver}: <b>+${v.res.giver}</b></p></div>`}
    <div class="card">${v.res.per.map((r) => html`<div class="kv"><span><i class="swatch" style=${`--c:${r.color}`}></i>${r.name}</span><small class="muted">${r.d} uzak</small><b>+${r.pts}</b></div>`)}</div>
  </div>`;
}

function Scores({ v }) {
  if (v.mode === 'takim') return html`<div class="team-scores">${v.teams.map((t) => html`<div class="team-score" style=${`--tc:${t.color}`}><b>${t.score}</b><span>${t.name}</span><small>${t.members.join(', ')}</small></div>`)}</div>`;
  return html`<div class="card center"><small class="muted">Ortak skor</small><div class="big-txt">${v.coop}${v.coopMax ? ` / ${v.coopMax}` : ''}</div></div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Scores} v=${v} /><${Podium} list=${v.ranking} /></div>`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span>${v.team && html`<span class="tag" style=${`background:${v.team.color}`}>Sıra: ${v.team.name}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'pick' && (v.amGiver
      ? html`<${Banner}>📡 İpucu Veren sensin! Bir skala seç.<//>${v.cards.map((c, i) => html`<button class="scale-card" onClick=${() => act({ type: 'pick', i })}><span>⬅ ${[c.a]}</span><b>↔</b><span>${[c.b]} ➡</span></button>`)}`
      : html`<div class="card center"><h3>${v.giver} kart seçiyor…</h3></div>`)}
    ${ph === 'clue' && (v.amGiver
      ? html`<${Banner} kind="warn">🎯 Hedef burada — sadece sen görüyorsun!<//><${Dial} scale=${v.scale} target=${v.secret} showTarget />
          ${v.clueMode === 'yazili'
            ? html`<${ClueForm} act=${act} />`
            : html`<p class="center">İpucunu yüksek sesle söyle, sonra butona bas.</p><button class="btn primary block big" onClick=${() => act({ type: 'clue', text: '' })}>🗣️ İpucumu söyledim</button>`}`
      : html`<div class="card center"><h3>İpucu bekleniyor…</h3><p class="muted">${v.giver} düşünüyor</p></div><${Dial} scale=${v.scale} small />`)}
    ${ph === 'guess' && html`${v.clue && html`<div class="card center clue-box">💬 “${v.clue}”</div>`}
      ${v.canGuess ? html`<${NeedleControl} v=${v} act=${act} key=${v.turn} />`
        : v.amGiver ? html`<${Banner}>Hedefi yalnız sen görüyorsun. Kesikli çizgi tahminlerin ortalaması.<//><${Dial} scale=${v.scale} target=${v.secret} showTarget needles=${v.needles} teamNeedle=${v.giverAvg} />`
        : html`<${Banner}>${v.team ? `${v.team.name} tahmin ediyor — dinle, sonra sağ/sol seçeceksin.` : 'İzle'}<//>
          ${v.teamAvg != null && html`<${Dial} scale=${v.scale} needles=${v.needles} teamNeedle=${v.teamAvg} small />`}`}`}
    ${ph === 'lr' && (v.canLR
      ? html`<${Dial} scale=${v.scale} needles=${v.needles} teamNeedle=${v.teamAvg} />
          <div class="card center"><h3>Hedef, ${v.team.name} iğnesinin (beyaz kesikli çizgi) neresinde?</h3><div class="row gap">
          <button class=${`btn grow big ${v.myLR === 'sol' ? 'accent' : 'ghost'}`} onClick=${() => act({ type: 'lr', side: 'sol' })}>⬅ Solunda</button>
          <button class=${`btn grow big ${v.myLR === 'sag' ? 'accent' : 'ghost'}`} onClick=${() => act({ type: 'lr', side: 'sag' })}>Sağında ➡</button></div></div>`
      : html`<${Banner}>Rakip takım sağ/sol tahmini yapıyor…<//><${Dial} scale=${v.scale} target=${v.secret} showTarget=${v.amGiver} needles=${v.needles} teamNeedle=${v.teamAvg} />`)}
    ${ph === 'reveal' && html`${v.myPts != null && html`<div class="card center"><small class="muted">Bu tur · Kişisel puanın</small><div class="big-txt">+${v.myPts}</div></div>`}
      <${Dial} scale=${v.scale} target=${v.target} showTarget needles=${v.needles} teamNeedle=${v.res.avg ?? v.res.teamNeedle} small /><${Reveal} v=${v} /><${Scores} v=${v} />`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    const win = v.mode === 'takim' ? [...v.teams].sort((a, b) => b.score - a.score) : null;
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">📡</div>
      <h2>${win ? (win[0].score === win[1].score ? 'Berabere!' : `${win[0].name} kazandı!`) : `Ortak skor: ${v.coop} / ${v.coopMax}`}</h2>
      ${!win && html`<p>${v.coop / (v.coopMax || 1) > 0.7 ? 'Aynı frekanstasınız! 🔥' : v.coop / (v.coopMax || 1) > 0.45 ? 'Fena değil, sinyal geliyor.' : 'Parazit çok… bir daha!'}</p>`}</div>
      <${Podium} list=${v.ranking} /><button class="btn primary block" onClick=${() => act({ type: v.mode === 'takim' ? '__lobby' : 'again' })}>${v.mode === 'takim' ? 'Yeniden oyna (takımları düzenle)' : 'Yeniden oyna'}</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span><span class="tag" style=${`background:${v.giverColor}`}>📡 İpucu Veren: ${v.giver}</span></div>
    ${ph === 'pick' && html`<div class="card center question big"><div class="qtext">${v.giver} kart seçiyor…</div></div>`}
    ${ph !== 'pick' && html`
      ${v.clue && html`<div class="card center clue-box big">💬 “${v.clue}”</div>`}
      ${ph === 'clue' && html`<div class="center"><h2>${v.clueMode === 'yazili' ? 'İpucu yazılıyor…' : 'İpucunu dinleyin! 👂'}</h2></div>`}
      <${Dial} scale=${v.scale} target=${v.target} showTarget=${ph === 'reveal'} needles=${v.needles} teamNeedle=${ph === 'reveal' ? v.res.avg ?? v.res.teamNeedle : v.teamAvg} curtain=${ph === 'reveal' ? 'open' : 'closed'} />`}
    ${ph === 'guess' && html`${v.timer && html`<${Timer} t=${v.timer} />`}
      <div class="chips center">${v.needles.map((n) => html`<span class=${`chip static ${n.locked ? 'on' : ''}`}><i class="swatch" style=${`--c:${n.color}`}></i>${n.name}${n.locked ? ' 🔒' : ''}</span>`)}</div>
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Kilitleri bekleme</button>`}
    ${v.teamAvg != null && (ph === 'guess' || ph === 'lr') && html`<div class="center muted">⚪ Beyaz kesikli çizgi: ${v.team.name}’ın ortalama tahmini — takım puanı buna göre</div>`}
    ${ph === 'lr' && html`<${Banner}>${v.rivalsNames.join(', ')}: hedef takım iğnesinin solunda mı sağında mı? (${v.lrCount}/${v.rivalsNames.length})<//>`}
    ${ph === 'reveal' && html`<${Reveal} v=${v} /><${Scores} v=${v} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.turn >= v.turns ? 'Sonuçlar 🏁' : 'Sonraki tur →'}</button>`}
    ${(ph === 'pick' || ph === 'clue') && html`<button class="btn xs ghost" onClick=${() => confirm(`${v.giver} atlansın mı? Bu tur puansız geçer.`) && act({ type: 'skip', turn: v.turn })}>Bu kişiyi atla</button>`}
    ${(ph === 'pick' || ph === 'clue' || ph === 'guess') && html`<${Scores} v=${v} />`}
  </div>`;
}
