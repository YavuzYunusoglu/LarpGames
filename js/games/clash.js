// KAPIŞMA ARENASI — Eleme turnuvası: iki oyuncu aynı absürt soruya en komik cevabı yazar, oda oylar,
// kaybeden elenir (ama seyirci olarak oy vermeye devam eder). Sonunda tek şampiyon kalır.
import { html, useState } from '../lib.js';
import { shuffle, pick } from '../core/util.js';
import { drawCards } from '../content/fresh.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, names, zeros, ranked, Podium, useAutoSubmit } from './common.js';
import { Versus, hideAuthors, authorOf } from './quip.js';

const SHOW_MS = 6500;

// tek yarışmacı kaldıysa (ya da hiç kalmadıysa) turnuva biter
function crown(st) {
  st.champion = st.alive[0] || null;
  if (st.champion) st.scores[st.champion] += 500;
  st.phase = 'end';
  st.timer = null;
}
function newStage(st) {
  if (st.alive.length < 2) return crown(st);
  st.stage++;
  const alive = st.alive;
  st.matches = [];
  st.bye = null;
  const list = [...alive];
  if (list.length % 2 === 1) {
    // tek kalan bu turu boş geçer; hep aynı kişiye denk gelmesin
    st.byes ||= {};
    const least = Math.min(...list.map((p) => st.byes[p] || 0));
    st.bye = pick(list.filter((p) => (st.byes[p] || 0) === least));
    st.byes[st.bye] = least + 1;
    list.splice(list.indexOf(st.bye), 1);
  }
  const prompts = drawCards(st.ctype, st.pool, list.length / 2);
  for (let i = 0; i < list.length; i += 2) {
    st.matches.push(hideAuthors({ id: `s${st.stage}m${i / 2}`, prompt: prompts[i / 2], players: [list[i], list[i + 1]], answers: {}, at: {}, votes: {}, side: Math.random() < 0.5 }));
  }
  st.idx = 0;
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}
const cur = (st) => st.matches[st.idx];
const fighters = (st) => st.matches.flatMap((m) => m.players);
const voters = (st, m) => st.players.filter((p) => !m.players.includes(p));
const allWritten = (st) => st.matches.every((m) => m.players.every((p) => m.answers[p] || !st.players.includes(p)));

function startVote(st) {
  st.phase = 'vote';
  st.timer = timerFor(st.s.voteTime);
  const m = cur(st);
  // kimse cevap yazmadıysa boş oylama açma
  if (!m.players.some((p) => m.answers[p]) || !voters(st, m).length) settle(st);
}
function settle(st) {
  const m = cur(st);
  const count = {};
  for (const t of Object.values(m.votes)) count[t] = (count[t] || 0) + 1;
  const [a, b] = m.players;
  const ca = m.answers[a] ? count[a] || 0 : -1;
  const cb = m.answers[b] ? count[b] || 0 : -1;
  let winner, how;
  const here = m.players.filter((p) => st.players.includes(p));
  if (here.length === 1) {
    winner = here[0];
    how = 'Rakip oyundan ayrıldı';
  } else if (ca < 0 && cb < 0) {
    winner = pick(m.players);
    how = 'İkisi de cevap yazmadı — kura çekildi';
  } else if (ca !== cb) {
    winner = ca > cb ? a : b;
    how = ca < 0 || cb < 0 ? 'Rakip cevap yazmadı' : 'Oylarla';
  } else {
    // eşitlikte cevabını önce gönderen kazanır
    winner = (m.at[a] || Infinity) <= (m.at[b] || Infinity) ? a : b;
    how = 'Oylar eşit — cevabı daha hızlı gönderen kazandı';
  }
  m.winner = winner;
  m.how = how;
  m.result = {};
  for (const p of m.players) {
    const pts = Math.max(0, count[p] || 0) * 100 + (p === winner ? 200 : 0);
    m.result[p] = { votes: count[p] || 0, pts, sweep: (count[p] || 0) >= 2 && (count[p] || 0) === Object.keys(m.votes).length };
    st.scores[p] += pts;
  }
  st.history.push({ stage: st.stage, a, b, winner, prompt: m.prompt });
  st.phase = 'show';
  st.showAt = Date.now();
  st.timer = null;
}
function advance(st) {
  if (st.idx < st.matches.length - 1) {
    st.idx++;
    startVote(st);
    return;
  }
  st.alive = [...st.matches.map((m) => m.winner), ...(st.bye ? [st.bye] : [])];
  st.alive = shuffle(st.alive).filter((p) => st.players.includes(p));
  if (st.alive.length <= 1) crown(st);
  else st.phase = 'bracket';
}

const game = {
  id: 'clash',
  name: 'Kapışma Arenası',
  emoji: '🥊',
  color: '#f97316',
  noLocal: true,
  min: 3,
  max: 12,
  tagline: 'Bire bir laf düellosu. Oda oylar, kaybeden elenir, sonunda tek şampiyon kalır.',
  rules: [
    ['Düello', 'İki oyuncuya aynı absürt soru gider: “Ameliyatta cerrahtan asla duymak istemeyeceğin cümle”. İkisi de en komik cevabı yazar.'],
    ['Oylama', 'Cevaplar isimsiz şekilde ekranda bire bir karşılaşır. Düelloda olmayan herkes (elenenler dahil) telefonundan oy verir.'],
    ['Eleme', 'Kaybeden turnuvadan elenir ama seyirci olarak oy vermeye devam eder. Tek sayıda oyuncu kaldığında biri o turu boş geçer. Oylar eşitse cevabını daha hızlı gönderen kazanır.'],
    ['Şampiyon', 'Finali kazanan Arena Şampiyonu olur (+500). Aldığın her oy +100, kazandığın her düello +200 puan — elenseler bile herkesin puanı sıralamaya yazılır.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'quip', label: 'Soru paketleri' },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn']] },
    { key: 'voteTime', type: 'select', label: 'Oylama süresi', options: [[0, 'Sınırsız'], [10, '10 sn'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn']] },
  ],
  defaults: { packs: ['absurt', 'bizden', 'oyun'], writeTime: 60, voteTime: 20 },
  validate(s) {
    return poolFrom('quip', s.packs).length < 12 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },
  setup(players, s) {
    const st = {
      players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('quip', s.packs), ctype: 'quip',
      scores: zeros(players), alive: shuffle(players.map((p) => p.id)), stage: 0, history: [], champion: null,
    };
    newStage(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'answer': {
        if (st.phase !== 'write' || !inGame) break;
        const m = st.matches.find((x) => x.players.includes(me));
        if (!m) break;
        const t = String(a.text || '').trim().slice(0, 90);
        if (t) {
          m.answers[me] = t;
          m.at[me] = Date.now();
        } else delete m.answers[me];
        if (allWritten(st)) startVote(st);
        break;
      }
      case 'vote': {
        if (st.phase !== 'vote' || !inGame) break;
        const m = cur(st);
        const target = authorOf(m, a.target);
        if (!voters(st, m).includes(me) || !target || !m.answers[target]) break;
        m.votes[me] = target;
        if (voters(st, m).every((p) => m.votes[p])) settle(st);
        break;
      }
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') startVote(st);
        else if (st.phase === 'vote') settle(st);
        else if (st.phase === 'show') advance(st);
        break;
      case 'next':
        if (isAdmin(actor) && st.phase === 'bracket') newStage(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          Object.assign(st, { scores: Object.fromEntries(st.players.map((p) => [p, 0])), alive: shuffle(st.players), stage: 0, history: [], champion: null, byes: {} });
          newStage(st);
        }
        break;
    }
  },
  waits(st) {
    const m = cur(st);
    if (st.phase === 'write') return st.players.filter((p) => st.matches.some((x) => x.players.includes(p) && !x.answers[p]));
    return st.phase === 'vote' && m ? voters(st, m).filter((p) => !m.votes[p]) : [];
  },
  tick(st) {
    if (expired(st.timer)) {
      if (st.phase === 'write') startVote(st);
      else if (st.phase === 'vote') settle(st);
      return true;
    }
    if (st.phase === 'show' && Date.now() - st.showAt > SHOW_MS) {
      advance(st);
      return true;
    }
    return false;
  },
  common(st) {
    const N = st.names;
    const m = cur(st);
    let match = null;
    if (m && ['vote', 'show'].includes(st.phase)) {
      const shown = st.phase === 'show';
      let ps = m.players.filter((p) => m.answers[p]);
      if (m.side) ps = ps.slice().reverse();
      match = {
        prompt: m.prompt, step: st.idx + 1, steps: st.matches.length, final: false,
        cards: ps.map((p, i) => ({
          key: m.cid[p], label: i === 0 ? 'A' : 'B', text: m.answers[p], name: shown ? N[p] + (p === m.winner ? ' 🏆' : '') : null,
          votes: shown ? m.result[p].votes : null, pts: shown ? m.result[p].pts : null, sweep: shown && m.result[p].sweep,
          voters: shown ? Object.entries(m.votes).filter(([, t]) => t === p).map(([x]) => N[x]) : null,
        })),
        missing: m.players.filter((p) => !m.answers[p]).map((p) => (shown ? N[p] : '?')),
        voted: Object.keys(m.votes).length, needed: voters(st, m).length,
        waiting: voters(st, m).filter((p) => !m.votes[p]).map((p) => N[p]),
        how: shown ? m.how : null,
      };
    }
    return {
      phase: st.phase, stage: st.stage, timer: st.timer,
      stageName: st.alive.length <= 2 && st.phase !== 'bracket' ? 'FİNAL' : st.alive.length <= 4 && st.phase !== 'bracket' ? 'Yarı final' : `${st.stage}. tur`,
      players: st.players.map((id) => ({ id, name: N[id] })),
      pairs: st.matches.map((x) => ({ a: N[x.players[0]], b: N[x.players[1]], winner: x.winner ? N[x.winner] : null, done: x.players.every((p) => x.answers[p]) })),
      bye: st.bye ? N[st.bye] : null,
      alive: st.alive.map((p) => N[p]),
      history: st.history.map((h) => ({ stage: h.stage, a: N[h.a], b: N[h.b], winner: N[h.winner] })),
      match,
      champion: st.champion ? N[st.champion] : null,
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    const m = cur(st);
    const mine = st.matches.find((x) => x.players.includes(pid));
    return {
      ...game.common(st),
      fighting: st.phase === 'write' && !!mine,
      myPrompt: mine ? mine.prompt : null,
      myAnswer: mine ? mine.answers[pid] || null : null,
      rival: mine ? st.names[mine.players.find((p) => p !== pid)] : null,
      isBye: st.bye === pid,
      out: !st.alive.includes(pid) && !fighters(st).includes(pid) && st.bye !== pid,
      canVote: st.phase === 'vote' && m && voters(st, m).includes(pid),
      myVote: st.phase === 'vote' && m ? m.cid[m.votes[pid]] || null : null,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    st.alive = st.alive.filter((p) => p !== pid);
    if (st.bye === pid) st.bye = null;
    for (const m of st.matches || []) {
      delete m.votes[pid];
      if (m.players.includes(pid)) delete m.answers[pid]; // rakibi hükmen kazanır
    }
    if (st.phase === 'bracket' && st.alive.length < 2) crown(st);
    else if (st.phase === 'write' && allWritten(st)) startVote(st);
    else if (st.phase === 'vote') {
      const m = cur(st);
      if (voters(st, m).every((p) => m.votes[p])) settle(st);
    }
  },
  PlayerScreen,
  TableScreen,
};
export default game;

function Bracket({ v }) {
  return html`<div class="card"><h3>🥊 ${v.stageName} eşleşmeleri</h3>
    ${v.pairs.map((p) => html`<div class="kv"><span class=${p.winner === p.a ? 'win' : ''}>${p.a}</span><b>vs</b><span class=${p.winner === p.b ? 'win' : ''}>${p.b}</span>${p.winner ? html`<small>🏆 ${p.winner}</small>` : p.done ? html`<small>✓ yazdılar</small>` : html`<small class="muted">yazıyor…</small>`}</div>`)}
    ${v.bye && html`<p class="muted">😴 ${v.bye} bu turu boş geçiyor.</p>`}
  </div>`;
}

function FightForm({ v, act }) {
  const [t, setT] = useState('');
  const send = () => { if (!v.myAnswer && t.trim()) act({ type: 'answer', text: t.trim() }); };
  useAutoSubmit(v.timer, send);
  return html`<form class="card stack" onSubmit=${(e) => { e.preventDefault(); send(); }}>
    <div class="qtext">${v.myPrompt}</div>
    ${v.myAnswer
      ? html`<div class="center"><div class="big-txt">“${v.myAnswer}”</div><button type="button" class="btn xs ghost" onClick=${() => act({ type: 'answer', text: '' })}>Değiştir</button></div>`
      : html`<textarea rows="2" maxlength="90" aria-label="Cevabın" placeholder="En sert lafın…" value=${t} onInput=${(e) => setT(e.target.value)}></textarea><button class="btn primary block" type="submit">Gönder</button>`}
  </form>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.champion ? `Şampiyon: ${v.champion}` : 'Şampiyon çıkmadı'}</h2></div><${Podium} list=${v.ranking} /></div>`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">${v.stageName}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'write' && (v.fighting
      ? html`<${Banner} kind="warn">🥊 Rakibin: <b>${v.rival}</b><//>
          <${FightForm} v=${v} act=${act} key=${v.stage} />`
      : html`<${Banner}>${v.isBye ? '😴 Bu turu boş geçiyorsun, bir sonraki tura direkt çıktın.' : '🍿 Bu turda seyircisin — düellolar yazılıyor, birazdan oy vereceksin.'}<//><${Bracket} v=${v} />`)}
    ${ph === 'vote' && v.match && (v.canVote
      ? html`<${Versus} m=${v.match} myVote=${v.myVote} onVote=${(t) => act({ type: 'vote', target: t })} />`
      : html`<${Banner} kind="warn">Bu senin düellon — oylar bekleniyor 🤞<//><${Versus} m=${v.match} />`)}
    ${ph === 'show' && v.match && html`<${Versus} m=${v.match} /><div class="center muted">${v.match.how}</div>`}
    ${ph === 'bracket' && html`<div class="card center"><h3>Tura kalanlar</h3><p>${v.alive.join(' · ')}</p></div><${Podium} list=${v.ranking} />`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.champion ? `ARENA ŞAMPİYONU: ${v.champion}` : 'Şampiyon çıkmadı'}</h2></div>
      <div class="card"><h3>Turnuva geçmişi</h3>${v.history.map((h) => html`<div class="kv"><span>${h.stage}. tur: ${h.a} vs ${h.b}</span><b>🏆 ${h.winner}</b></div>`)}</div>
      <${Podium} list=${v.ranking} /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeni turnuva</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag hot">🥊 ${v.stageName}</span><span class="tag">Kalan: ${v.alive.length}</span></div>
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Bracket} v=${v} /><button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}
    ${(ph === 'vote' || ph === 'show') && v.match && html`<${Versus} m=${v.match} big />`}
    ${ph === 'vote' && v.match && html`<div class="center muted">Oylar: ${v.match.voted}/${v.match.needed}${v.match.waiting.length ? ` · bekleniyor: ${v.match.waiting.join(', ')}` : ''}</div>
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Oylamayı bitir</button>`}
    ${ph === 'show' && v.match && html`<div class="center"><b>${v.match.how}</b></div><button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Devam</button>`}
    ${ph === 'bracket' && html`<div class="card center"><h2>Tura kalanlar</h2><p class="big-txt">${v.alive.join(' · ')}</p></div>
      <${Podium} list=${v.ranking} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.alive.length === 2 ? 'FİNALE GEÇ 🔥' : 'Sonraki tur →'}</button>`}
  </div>`;
}
