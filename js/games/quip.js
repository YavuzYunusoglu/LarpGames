// LAFI YAPIŞTIR — İkili eşleşmeler aynı soruya cevap yazar; cevaplar isimsiz karşılaştırılır, diğerleri oylar.
// Her tur eşleşmeler değişir; son turda herkes aynı soruya cevap verir (Son Söz).
import { html } from '../lib.js';
import { shuffle } from '../core/util.js';
import { drawCards } from '../content/fresh.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, names, zeros, ranked, Podium, DoneList } from './common.js';

const SHOW_MS = 6500;

function newRound(st) {
  st.round++;
  st.final = st.s.final && st.round === st.s.rounds + 1;
  const order = shuffle(st.players);
  const n = order.length;
  st.matches = [];
  const prompts = drawCards(st.ctype, st.pool, st.final ? 1 : n);
  if (st.final) {
    st.matches.push({ id: 'F', prompt: prompts[0], players: [...st.players], answers: {}, votes: {} });
  } else {
    // herkes iki eşleşmede yer alır: (0,1) (1,2) ... (n-1,0) — eşleşmeler her tur karışır
    for (let k = 0; k < n; k++) st.matches.push({ id: 'm' + k, prompt: prompts[k], players: [order[k], order[(k + 1) % n]], answers: {}, votes: {}, side: Math.random() < 0.5 });
  }
  st.idx = 0;
  st.delta = {};
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}
const myMatches = (st, pid) => st.matches.filter((m) => m.players.includes(pid));
const allWritten = (st) => st.matches.every((m) => m.players.every((p) => m.answers[p] || !st.players.includes(p)));
const cur = (st) => st.matches[st.idx];
const voters = (st, m) => (st.final ? st.players : st.players.filter((p) => !m.players.includes(p)));

function startVote(st) {
  const m = cur(st);
  st.phase = 'vote';
  st.timer = timerFor(st.s.voteTime);
  // kimse oy veremiyorsa (çok az oyuncu) direkt sonuca geç
  if (!voters(st, m).length) settle(st);
}
function toVote(st) {
  st.idx = 0;
  startVote(st);
}

function settle(st) {
  const m = cur(st);
  const mult = st.final ? 3 : st.round;
  const count = {};
  for (const t of Object.values(m.votes)) count[t] = (count[t] || 0) + 1;
  const total = Object.values(count).reduce((a, b) => a + b, 0);
  m.result = {};
  for (const p of m.players) {
    let pts = (count[p] || 0) * 100 * mult;
    const sweep = !st.final && total >= 2 && count[p] === total;
    if (sweep) pts += 250 * mult;
    if (!m.answers[p]) pts = 0;
    m.result[p] = { votes: count[p] || 0, pts, sweep };
    st.scores[p] += pts;
    st.delta[p] = (st.delta[p] || 0) + pts;
  }
  st.phase = 'show';
  st.showAt = Date.now();
  st.timer = null;
}

function advance(st) {
  if (st.idx < st.matches.length - 1) {
    st.idx++;
    startVote(st);
  } else {
    st.phase = 'scores';
  }
}

const game = {
  id: 'quip',
  name: 'Lafı Yapıştır',
  emoji: '💬',
  color: '#38bdf8',
  noLocal: true,
  min: 4,
  max: 12,
  tagline: 'İkili eşleşmeler, aynı soru, isimsiz cevaplar. Oda en iyi lafı seçer.',
  rules: [
    ['Eşleşmeler', 'Her turda oyuncular ikişerli eşleşir ve her ikiliye aynı soru gider. Herkes her turda İKİ farklı soruya cevap yazar (iki farklı rakiple). Eşleşmeler her tur değişir.'],
    ['Oylama', 'Cevaplar isimler gizli şekilde ekranda yan yana gelir. O ikilide olmayan herkes beğendiği cevaba oy verir. Kendi cevabının olduğu eşleşmede oy kullanamazsın.'],
    ['Puan', 'Her oy 100 puan (2. turda 200). Tüm oyları süpüren “LAF ÇAKTI!” bonusu alır (+250 × tur).'],
    ['Son Söz', 'Ayar açıksa son turda herkes AYNI soruya cevap verir, herkes beğendiğine oy verir (kendine veremez). Her oy 300 puan.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'quip', label: 'Soru paketleri' },
    { key: 'rounds', type: 'number', label: 'Eşleşmeli tur', min: 1, max: 4 },
    { key: 'final', type: 'toggle', label: 'Son Söz finali (herkes aynı soruya)' },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [60, '60 sn'], [90, '90 sn'], [120, '120 sn']] },
    { key: 'voteTime', type: 'select', label: 'Oylama süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn']] },
  ],
  defaults: { packs: ['absurt', 'bizden', 'oyun'], rounds: 2, final: true, writeTime: 90, voteTime: 20 },
  validate(s, n) {
    return poolFrom('quip', s.packs).length < (n || 4) * 2 + 1 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },
  setup(players, s) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('quip', s.packs), ctype: 'quip', scores: zeros(players), round: 0 };
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'answer': {
        if (st.phase !== 'write' || !inGame) break;
        const m = st.matches.find((x) => x.id === a.match);
        if (!m || !m.players.includes(me)) break;
        const t = String(a.text || '').trim().slice(0, 90);
        if (t) m.answers[me] = t;
        else delete m.answers[me];
        if (allWritten(st)) toVote(st);
        break;
      }
      case 'vote': {
        if (st.phase !== 'vote' || !inGame) break;
        const m = cur(st);
        if (!voters(st, m).includes(me) || a.target === me || !m.players.includes(a.target) || !m.answers[a.target]) break;
        m.votes[me] = a.target;
        if (voters(st, m).every((p) => m.votes[p])) settle(st);
        break;
      }
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') toVote(st);
        else if (st.phase === 'vote') settle(st);
        else if (st.phase === 'show') advance(st);
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'scores') break;
        if (st.round >= st.s.rounds + (st.s.final ? 1 : 0)) st.phase = 'end';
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
    if (expired(st.timer)) {
      if (st.phase === 'write') toVote(st);
      else if (st.phase === 'vote') settle(st);
      return true;
    }
    if (st.phase === 'show' && Date.now() - st.showAt > SHOW_MS + (st.final ? 4000 : 0)) {
      advance(st);
      return true;
    }
    return false;
  },
  // ekrana/telefona giden eşleşme: oylama bitene kadar isimler gizli
  matchView(st) {
    const m = cur(st);
    if (!m || !['vote', 'show'].includes(st.phase)) return null;
    const N = st.names;
    const shown = st.phase === 'show';
    let ps = m.players.filter((p) => m.answers[p]);
    if (!st.final && m.side) ps = ps.slice().reverse();
    if (st.final) ps = shuffle(ps).sort((a, b) => (m.answers[a] < m.answers[b] ? -1 : 1)); // sabit ama isimden bağımsız sıra
    return {
      prompt: m.prompt, step: st.idx + 1, steps: st.matches.length, final: st.final,
      cards: ps.map((p, i) => ({
        key: p, label: st.final ? String(i + 1) : i === 0 ? 'A' : 'B', text: m.answers[p],
        name: shown ? N[p] : null,
        votes: shown ? m.result[p].votes : null, pts: shown ? m.result[p].pts : null, sweep: shown && m.result[p].sweep,
        voters: shown ? Object.entries(m.votes).filter(([, t]) => t === p).map(([v]) => N[v]) : null,
      })),
      missing: m.players.filter((p) => !m.answers[p]).map((p) => (shown ? N[p] : '?')),
      voted: Object.keys(m.votes).length, needed: voters(st, m).length,
      waiting: voters(st, m).filter((p) => !m.votes[p]).map((p) => N[p]),
    };
  },
  common(st) {
    return {
      phase: st.phase, round: st.round, rounds: st.s.rounds + (st.s.final ? 1 : 0), final: st.final, timer: st.timer,
      players: st.players.map((id) => ({ id, name: st.names[id] })),
      done: Object.fromEntries(st.players.map((p) => [p, myMatches(st, p).every((m) => m.answers[p])])),
      match: game.matchView(st),
      ranking: ranked(st), delta: st.delta,
    };
  },
  playerView(st, pid) {
    const m = cur(st);
    return {
      ...game.common(st),
      mine: st.phase === 'write' ? myMatches(st, pid).map((x) => ({ id: x.id, prompt: x.prompt, answer: x.answers[pid] || null })) : [],
      canVote: st.phase === 'vote' && m && voters(st, m).includes(pid),
      myVote: st.phase === 'vote' && m ? m.votes[pid] || null : null,
      inMatch: m ? m.players.includes(pid) : false,
      myDelta: st.delta[pid] || 0,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    for (const m of st.matches || []) delete m.votes[pid];
    if (st.phase === 'write' && allWritten(st)) toVote(st);
    else if (st.phase === 'vote') {
      const m = cur(st);
      if (voters(st, m).every((p) => m.votes[p])) settle(st);
    }
  },
  PlayerScreen,
  TableScreen,
};
export default game;

function WriteBox({ q, act }) {
  return html`<form class="card stack" onSubmit=${(e) => { e.preventDefault(); const t = e.target.elements.a.value.trim(); if (t) act({ type: 'answer', match: q.id, text: t }); }}>
    <div class="qtext">${q.prompt}</div>
    ${q.answer
      ? html`<div class="center"><div class="big-txt">“${q.answer}”</div><button type="button" class="btn xs ghost" onClick=${() => act({ type: 'answer', match: q.id, text: '' })}>Değiştir</button></div>`
      : html`<textarea name="a" rows="2" maxlength="90" placeholder="En komik cevabın…"></textarea><button class="btn primary block" type="submit">Gönder</button>`}
  </form>`;
}

export function Versus({ m, big, onVote, myVote, me }) {
  return html`<div class="stack">
    <div class=${`card question ${big ? 'big' : ''}`}><div class="row between"><span class="tag">${m.final ? 'SON SÖZ' : `Eşleşme ${m.step}/${m.steps}`}</span></div><div class="qtext">${m.prompt}</div></div>
    <div class=${`versus ${m.cards.length > 2 ? 'many' : ''} ${big ? 'big' : ''}`}>
      ${m.cards.map((c, i) => html`${i === 1 && m.cards.length === 2 && html`<div class="vs">VS</div>`}
        <div class=${`vcard ${c.name ? 'shown' : ''} ${c.sweep ? 'sweep' : ''} ${myVote === c.key ? 'sel' : ''}`}>
          <div class="vlabel">${c.label}</div>
          <div class="vtext">“${c.text}”</div>
          ${c.name && html`<div class="vname">✍️ ${c.name}</div><div class="vpts">${c.votes} oy · +${c.pts}${c.sweep ? ' · 💥 LAF ÇAKTI!' : ''}</div>
            ${c.voters.length > 0 && html`<small class="muted">${c.voters.join(', ')}</small>`}`}
          ${onVote && c.key !== me && html`<button class=${`btn block ${myVote === c.key ? 'accent' : 'primary'}`} onClick=${() => onVote(c.key)}>${myVote === c.key ? '✓ Oyun' : 'Bu daha iyi'}</button>`}
        </div>`)}
    </div>
    ${m.missing.length > 0 && html`<small class="muted center">Cevap vermeyen: ${m.missing.join(', ')}</small>`}
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<${Podium} list=${v.ranking} title="🏆 Final" />`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">${v.final ? 'Son Söz' : `Tur ${v.round}/${v.rounds}`}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'write' && html`<${Banner}>${v.final ? 'Herkes aynı soruya cevap veriyor!' : 'Sana iki soru düştü, ikisine de cevap yaz.'}<//>
      ${v.mine.map((q) => html`<${WriteBox} q=${q} act=${act} key=${q.id} />`)}`}
    ${ph === 'vote' && v.match && (v.canVote
      ? html`<${Versus} m=${v.match} me=${v.me} myVote=${v.myVote} onVote=${(t) => act({ type: 'vote', target: t })} />`
      : html`<${Banner} kind="warn">Bu eşleşmede senin cevabın var — oylar bekleniyor 🤞<//><${Versus} m=${v.match} />`)}
    ${ph === 'show' && v.match && html`<${Versus} m=${v.match} />`}
    ${ph === 'scores' && html`<div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div><${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.ranking[0].name} lafı yapıştırdı!</h2></div>
      <${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">${v.final ? '🔥 SON SÖZ' : `Tur ${v.round}/${v.rounds}`}</span></div>
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<div class="card center question big"><div class="qtext">${v.final ? 'Herkes aynı soruya cevap yazıyor…' : 'Herkes iki soruya cevap yazıyor…'}</div></div>
      <${DoneList} players=${v.players} done=${v.done} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}
    ${(ph === 'vote' || ph === 'show') && v.match && html`<${Versus} m=${v.match} big />`}
    ${ph === 'vote' && v.match && html`<div class="center muted">Oylar: ${v.match.voted}/${v.match.needed}${v.match.waiting.length ? ` · bekleniyor: ${v.match.waiting.join(', ')}` : ''}</div>
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Oylamayı bitir</button>`}
    ${ph === 'show' && html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Devam</button>`}
    ${ph === 'scores' && html`<${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki tur →'}</button>`}
  </div>`;
}
