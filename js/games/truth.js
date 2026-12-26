// İKİ DOĞRU BİR YALAN — Herkes kendisi hakkında üç cümle yazar: ikisi doğru, biri yalan. Diğerleri yalanı arar.
import { html, useState } from '../lib.js';
import { shuffle, fold, pick } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, names, zeros, ranked, restart, useAutoSubmit, Podium, DoneList, champion } from './common.js';
import { TRUTH_IDEAS } from '../content/truth.js';

const MAX = 90;
const clean = (a) => (Array.isArray(a) ? a : []).slice(0, 3).map((x) => String(x || '').trim().slice(0, MAX));
const full = (t) => t.length === 3 && t.every(Boolean) && new Set(t.map(fold)).size === 3;

function newRound(st) {
  st.round++;
  st.texts = {}; // pid -> [doğru, doğru, yalan]
  st.drafts = {};
  st.order = [];
  st.idx = -1;
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}
// Yazma bitti: cümlesini tamamlayanlar rastgele sırayla sahneye çıkar
function toStage(st) {
  st.order = shuffle(st.players.filter((p) => st.texts[p]));
  st.idx = -1;
  nextTeller(st);
}
function nextTeller(st) {
  st.idx++;
  while (st.idx < st.order.length && !st.players.includes(st.order[st.idx])) st.idx++;
  st.votes = {};
  st.delta = {};
  if (st.idx >= st.order.length) {
    st.phase = 'scores';
    st.timer = null;
    return;
  }
  // numaralar her kişide yeniden karışır; hangi cümlenin yalan olduğu telefona gitmez
  st.cards = shuffle([0, 1, 2]).map((i) => ({ text: st.texts[st.order[st.idx]][i], lie: i === 2 }));
  st.phase = 'vote';
  st.timer = timerFor(st.s.voteTime);
}
const teller = (st) => st.order[st.idx];
const voters = (st) => st.players.filter((p) => p !== teller(st));
function reveal(st) {
  const lie = st.cards.findIndex((c) => c.lie);
  const add = (p, n) => {
    st.scores[p] = (st.scores[p] || 0) + n;
    st.delta[p] = (st.delta[p] || 0) + n;
  };
  for (const p of voters(st)) {
    if (st.votes[p] == null) continue;
    if (st.votes[p] === lie) add(p, 2);
    else if (st.players.includes(teller(st))) add(teller(st), 1);
  }
  st.phase = 'reveal';
  st.timer = null;
}
const checkVotes = (st) => {
  if (st.phase === 'vote' && voters(st).length && voters(st).every((p) => st.votes[p] != null)) reveal(st);
};

const game = {
  id: 'truth',
  name: 'İki Doğru Bir Yalan',
  emoji: '🤞',
  color: '#fb7185',
  min: 3,
  max: 12,
  tagline: 'Kendin hakkında iki doğru, bir yalan yaz. Arkadaşların yalanı bulabilecek mi?',
  rules: [
    ['Yaz', 'Herkes telefonundan kendisi hakkında üç cümle yazar: ikisi DOĞRU, biri YALAN. Aklına bir şey gelmezse “Fikir ver” düğmesine bas.'],
    ['Sahne', 'Sırası gelen kişinin üç cümlesi karışık olarak herkese görünür. İstediğiniz kadar soru sorup onu sıkıştırabilirsiniz.'],
    ['Oyla', 'Diğer herkes hangisinin yalan olduğunu telefonundan seçer. Süre bitene kadar oy değiştirilebilir.'],
    ['Puan', 'Yalanı bulan 2 puan alır. Cümlelerin sahibi, kandırdığı her kişi için 1 puan alır.'],
    ['İpucu', 'En iyi yalan sıkıcı görünen, en iyi doğru ise inanılmaz olandır.'],
  ],
  schema: [
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 1, max: 5, help: 'Her turda herkes bir kez sahneye çıkar' },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk'], [180, '3 dk']], help: 'Tek telefonda süre kullanılmaz' },
    { key: 'voteTime', type: 'select', label: 'Sorgu ve oylama süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk']] },
  ],
  localOff: ['writeTime', 'voteTime'],
  defaults: { rounds: 1, writeTime: 180, voteTime: 60 },

  setup(players, s, ctx) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, scores: zeros(players), round: 0, votes: {}, delta: {}, cards: [] };
    if (ctx && ctx.mode === 'local') st.s.writeTime = st.s.voteTime = 0;
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const inGame = st.players.includes(actor);
    switch (a.type) {
      case 'write': {
        if (st.phase !== 'write' || !inGame) break;
        const t = clean(a.texts);
        if (!full(t)) break;
        st.texts[actor] = t;
        if (st.players.every((p) => st.texts[p])) toStage(st);
        break;
      }
      case 'edit':
        if (st.phase === 'write' && inGame && st.texts[actor]) {
          (st.drafts ||= {})[actor] = st.texts[actor];
          delete st.texts[actor];
        }
        break;
      case 'vote': {
        const i = +a.i;
        if (st.phase !== 'vote' || !inGame || actor === teller(st) || a.idx !== st.idx || ![0, 1, 2].includes(i)) break;
        st.votes[actor] = i;
        checkVotes(st);
        break;
      }
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') toStage(st);
        else if (st.phase === 'vote') reveal(st);
        break;
      case 'next':
        if (!isAdmin(actor)) break;
        if (st.phase === 'reveal') nextTeller(st);
        else if (st.phase === 'scores') {
          if (st.round >= st.s.rounds) st.phase = 'end';
          else newRound(st);
        }
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') restart(st, game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s));
        break;
    }
  },
  tick(st) {
    if (!expired(st.timer)) return false;
    if (st.phase === 'write') toStage(st);
    else if (st.phase === 'vote') reveal(st);
    else return false;
    return true;
  },
  pending(st) {
    if (st.phase === 'write') return st.players.filter((p) => !st.texts[p]).map((pid) => ({ pid, note: 'Gizlice iki doğru, bir yalan yaz' }));
    if (st.phase === 'vote') return voters(st).filter((p) => st.votes[p] == null).map((pid) => ({ pid, note: 'Gizlice yalanı seç' }));
    return [];
  },
  removePlayer(st, pid) {
    const was = teller(st);
    st.players = st.players.filter((p) => p !== pid);
    delete st.texts[pid];
    if (st.votes) delete st.votes[pid];
    if (st.phase === 'write') {
      if (st.players.length && st.players.every((p) => st.texts[p])) toStage(st);
    } else if (st.phase === 'vote') {
      if (was === pid) nextTeller(st);
      else checkVotes(st);
    }
  },
  common(st) {
    const N = st.names;
    const open = st.phase === 'reveal';
    const on = st.phase === 'vote' || open;
    return {
      phase: st.phase, round: st.round, rounds: st.s.rounds, timer: st.timer, idx: st.idx,
      no: st.order.filter((p, i) => i <= st.idx).length, total: st.order.length,
      players: st.players.map((id) => ({ id, name: N[id] })),
      done: Object.fromEntries(Object.keys(st.texts).map((p) => [p, true])),
      teller: on ? N[teller(st)] : null, tellerId: on ? teller(st) : null,
      cards: on ? st.cards.map((c, i) => ({
        text: c.text, lie: open ? c.lie : null,
        voters: open ? Object.entries(st.votes).filter(([, v]) => v === i).map(([p]) => N[p]) : [],
      })) : null,
      voters: on ? voters(st).map((id) => ({ id, name: N[id] })) : [],
      voted: on ? Object.fromEntries(Object.keys(st.votes).map((p) => [p, true])) : {},
      delta: open ? st.delta : {},
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    return {
      ...game.common(st), mine: st.texts[pid] || null, draft: (st.drafts || {})[pid] || null,
      amTeller: st.phase !== 'write' && teller(st) === pid, myVote: st.votes[pid] == null ? null : st.votes[pid], myDelta: st.delta[pid] || 0,
    };
  },
  tableView: (st) => game.common(st),
  PlayerScreen,
  TableScreen,
};
export default game;

function WriteForm({ v, act }) {
  const [t, setT] = useState(v.draft || ['', '', '']);
  const [idea, setIdea] = useState(null);
  const ok = full(clean(t));
  const same = clean(t).every(Boolean) && !ok;
  const send = () => ok && act({ type: 'write', texts: clean(t) });
  useAutoSubmit(v.timer, send);
  const field = (i, label, ph) => html`<label for=${'tr' + i}>${label}</label>
    <textarea id=${'tr' + i} rows="2" maxlength=${MAX} value=${t[i]} placeholder=${ph} onInput=${(e) => { const n = [...t]; n[i] = e.target.value; setT(n); }}></textarea>`;
  return html`<form class="card stack truth-form" onSubmit=${(e) => { e.preventDefault(); send(); }}>
    ${field(0, '✅ Doğru', 'ör. Bir kere asansörde 3 saat kaldım')}
    ${field(1, '✅ Doğru', 'ör. Hiç uçağa binmedim')}
    ${field(2, '🤥 Yalan', 'ör. Çocukken bir reklam filminde oynadım')}
    ${idea && html`<p class="banner">💡 ${idea}</p>`}
    ${same && html`<small class="err">Üç cümle birbirinden farklı olmalı.</small>`}
    <button class="btn ghost" type="button" onClick=${() => setIdea(pick(TRUTH_IDEAS.filter((x) => x !== idea)))}>💡 Fikir ver</button>
    <button class="btn primary block big" type="submit" disabled=${!ok}>Gönder</button>
    <small class="muted">Cümleler karışık gösterilir; hangisinin yalan olduğunu kimse görmez.</small>
  </form>`;
}

function Cards({ v, act, big }) {
  const canVote = act && v.phase === 'vote' && !v.amTeller;
  return html`<div class=${`truth-cards ${big ? 'big' : ''}`}>
    ${v.cards.map((c, i) => {
      const cls = `truth-card ${c.lie === true ? 'lie' : c.lie === false ? 'true' : ''} ${v.myVote === i ? 'sel' : ''}`;
      const body = html`<span class="tc-no">${i + 1}</span><span class="tc-text">${[c.text]}</span>
        ${c.lie != null && html`<b class="tc-verdict">${c.lie ? '🤥 YALAN' : '✅ Doğru'}</b>`}
        ${c.voters.length > 0 && html`<small>👆 ${c.voters.join(', ')}</small>`}`;
      return canVote
        ? html`<button class=${cls} key=${v.idx + '-' + i} aria-pressed=${v.myVote === i} onClick=${() => act({ type: 'vote', i, idx: v.idx })}>${body}</button>`
        : html`<div class=${cls} key=${v.idx + '-' + i}>${body}</div>`;
    })}
  </div>`;
}

const Head = ({ v }) => html`<div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${v.teller && html`<span class="tag">${v.no}/${v.total}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>`;

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Podium} list=${v.ranking} title="🏆 Final" /></div>`;
  return html`<div class="stack">
    <${Head} v=${v} />
    ${ph === 'write' && (v.mine
      ? html`<div class="card"><h3>Cümlelerin hazır ✓</h3>${v.mine.map((t, i) => html`<div class="kv"><span>${i === 2 ? '🤥' : '✅'} ${[t]}</span></div>`)}
          <button class="btn xs ghost mt" onClick=${() => act({ type: 'edit' })}>Değiştir</button><p class="muted">Diğerleri bekleniyor…</p></div>`
      : html`<${WriteForm} v=${v} act=${act} />`)}
    ${ph === 'vote' && html`
      <h2 class="center">${v.amTeller ? 'Sahne senin!' : html`${v.teller} hakkında hangisi YALAN?`}</h2>
      <${Cards} v=${v} act=${act} />
      ${v.amTeller
        ? html`<${Banner}>Soruları cevapla, yüzünü belli etme. Oy verenler: ${Object.keys(v.voted).length}/${v.voters.length}<//>`
        : v.myVote != null && html`<p class="muted center">Oyun kaydedildi ✓ Süre bitene kadar değiştirebilirsin.</p>`}`}
    ${ph === 'reveal' && html`<h2 class="center">${v.teller}</h2><${Cards} v=${v} />
      <div class="card center"><p>Bu el</p><div class="big-txt">+${v.myDelta}</div></div>`}
    ${ph === 'scores' && html`<${Podium} list=${v.ranking} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} kazandı!`)}</h2></div>
      <${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${v.teller && html`<span class="tag">${v.no}/${v.total}</span>`}</div>
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>${local ? 'Telefon sırayla dolaşsın: herkes kendisi hakkında iki doğru, bir yalan yazsın.' : 'Telefonlarınıza kendiniz hakkında iki doğru, bir yalan yazın.'}<//>
      <${DoneList} players=${v.players} done=${v.done} />
      ${!local && html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir (yazmayanlar bu turu izler)</button>`}`}
    ${ph === 'vote' && html`<h2 class="center">🤞 ${v.teller} hakkında hangisi YALAN?</h2>
      <${Cards} v=${v} big />
      <${Banner}>${local ? 'Önce sorularınızı sorun, sonra telefon sırayla dolaşsın ve herkes gizlice seçsin.' : 'Sorularınızı sorun, sonra telefonunuzdan yalanı seçin.'}<//>
      <${DoneList} players=${v.voters} done=${v.voted} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Oylamayı bitir</button>`}
    ${ph === 'reveal' && html`<h2 class="center">${v.teller}</h2><${Cards} v=${v} big />
      <${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.no >= v.total ? 'Puan durumu →' : 'Sıradaki kişi →'}</button>`}
    ${ph === 'scores' && html`${!v.total && html`<${Banner} kind="warn">Bu tur kimse üç cümlesini tamamlamadı.<//>`}
      <${Podium} list=${v.ranking} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki tur →'}</button>`}
  </div>`;
}
