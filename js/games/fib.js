// YALANCI ANSİKLOPEDİ — Gerçek ama tuhaf bir bilgide boşluk var. Herkes inandırıcı bir yalan yazar,
// sonra doğruyu bulmaya çalışır. Senin yalanına kanan her kişi sana puan kazandırır.
import { html } from '../lib.js';
import { shuffle, sameWord, fold, trUpper } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, AnswerForm, Podium, DoneList, champion } from './common.js';

const REVEAL_MS = 5200;

function isTruth(q, text) {
  return [q.a, ...(q.alt || [])].some((a) => sameWord(text, a));
}

function newRound(st) {
  st.round++;
  st.q = drawFrom(st);
  st.lies = {};
  st.bad = {};
  st.options = [];
  st.votes = {};
  st.likes = {};
  st.delta = {};
  st.revealList = [];
  st.revealIdx = -1;
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}

function buildOptions(st) {
  const groups = new Map();
  for (const [pid, text] of Object.entries(st.lies)) {
    const k = fold(text);
    if (!groups.has(k)) groups.set(k, { text, authors: [] });
    groups.get(k).authors.push(pid);
  }
  const opts = [...groups.values()].map((g, i) => ({ id: 'l' + i, text: g.text, kind: 'lie', authors: g.authors }));
  const want = Math.max(4, opts.length + 1);
  for (const d of shuffle(st.q.decoys || [])) {
    if (opts.length + 1 >= want) break;
    if (opts.some((o) => fold(o.text) === fold(d)) || isTruth(st.q, d)) continue;
    opts.push({ id: 'h' + opts.length, text: d, kind: 'house', authors: [] });
  }
  opts.push({ id: 'T', text: st.q.a, kind: 'truth', authors: [] });
  // numaralar karıştıktan sonra verilir: hangi şıkkın doğru olduğu telefona giden veriden anlaşılmaz
  st.options = shuffle(opts).map((o, i) => ({ ...o, id: `o${st.round}_${i}` }));
  st.phase = 'vote';
  st.timer = timerFor(st.s.voteTime);
}

function score(st) {
  const mult = st.s.doubleLast && st.round === st.s.rounds ? 2 : 1;
  st.mult = mult;
  const add = (p, n) => {
    st.scores[p] = (st.scores[p] || 0) + n;
    st.delta[p] = (st.delta[p] || 0) + n;
  };
  for (const [voter, oid] of Object.entries(st.votes)) {
    const o = st.options.find((x) => x.id === oid);
    if (!o) continue;
    if (o.kind === 'truth') add(voter, 1000 * mult);
    else if (o.kind === 'lie') o.authors.forEach((a) => add(a, 500 * mult));
  }
  for (const oid of Object.values(st.likes)) {
    const o = st.options.find((x) => x.id === oid);
    if (o && o.kind === 'lie') o.authors.forEach((a) => add(a, 100 * mult));
  }
  const voted = (o) => Object.values(st.votes).filter((v) => v === o.id).length;
  st.revealList = [
    ...st.options.filter((o) => o.kind !== 'truth' && voted(o) > 0).sort((a, b) => voted(a) - voted(b)).map((o) => o.id),
    st.options.find((o) => o.kind === 'truth').id,
  ];
  st.revealIdx = 0;
  st.revealAt = Date.now();
  st.phase = 'reveal';
  st.timer = null;
}

const game = {
  id: 'fib',
  name: 'Yalancı Ansiklopedi',
  emoji: '📚',
  color: '#f5a524',
  min: 3,
  max: 12,
  tagline: 'Tuhaf bir bilginin boşluğunu inandırıcı bir yalanla doldur, arkadaşlarını kandır.',
  rules: [
    ['Soru', 'Gerçek ama tuhaf bir bilgi çıkar; bir kısmı boştur. Örn: “Ahtapotların tam ___ kalbi vardır.” Çizginin uzunluğu cevabın uzunluğunu göstermez.'],
    ['Yalan yaz', 'Herkes telefonundan boşluğa uyan, İNANDIRICI ama YANLIŞ bir cevap yazar. Yanlışlıkla doğru cevabı yazarsan sistem uyarır, başka bir şey yazarsın.'],
    ['Oyla', 'Tüm yalanlar ve doğru cevap karışık şekilde gelir. Herkes doğru olduğunu düşündüğü cevabı seçer (kendi yalanını seçemezsin).'],
    ['Puan', 'Doğruyu bulursan +1000. Senin yalanına kanan her kişi için +500. Beğeni (❤) alan yalanlar +100. Ayarlıysa son tur puanlar ikiye katlanır.'],
    ['Ev yalanları', 'Az kişiyle oynarken sistem kendi yalanlarını da ekler; onlara kanmak kimseye puan kazandırmaz.'],
    ['Tek telefon', 'Telefon sırayla dolaşır: herkes gizlice yalanını yazar, sonra yine sırayla gizlice oy verir. Sonuçlar herkese birlikte gösterilir.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'fib', label: 'Soru paketleri' },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 3, max: 20 },
    { key: 'writeTime', type: 'select', label: 'Yalan yazma süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn']], help: 'Tek telefonda süre kullanılmaz' },
    { key: 'voteTime', type: 'select', label: 'Oylama süresi', options: [[0, 'Sınırsız'], [10, '10 sn'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn']] },
    { key: 'doubleLast', type: 'toggle', label: 'Son tur çift puan' },
  ],
  localOff: ['writeTime', 'voteTime'],
  defaults: { packs: ['doga', 'bilim', 'tarih', 'bizden', 'oyun'], rounds: 7, writeTime: 60, voteTime: 30, doubleLast: true },
  validate(s) {
    return poolFrom('fib', s.packs).length < 3 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },

  setup(players, s, ctx) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('fib', s.packs), ctype: 'fib', scores: zeros(players), round: 0 };
    if (ctx && ctx.mode === 'local') st.s.writeTime = st.s.voteTime = 0;
    newRound(st);
    return st;
  },

  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'lie': {
        if (st.phase !== 'write' || !inGame) break;
        const t = String(a.text || '').trim().slice(0, 50);
        if (!t) break;
        if (isTruth(st.q, t)) {
          st.bad[me] = 'Bu doğru cevap! 😅 Bunu yazarsan herkes bulur — başka bir yalan uydur.';
          break;
        }
        delete st.bad[me];
        st.lies[me] = t;
        if (st.players.every((p) => st.lies[p])) buildOptions(st);
        break;
      }
      case 'unlie':
        if (st.phase === 'write' && inGame) delete st.lies[me];
        break;
      case 'vote': {
        if (st.phase !== 'vote' || !inGame) break;
        const o = st.options.find((x) => x.id === a.id);
        if (!o || o.authors.includes(me)) break;
        st.votes[me] = o.id;
        if (st.players.every((p) => st.votes[p])) score(st);
        break;
      }
      case 'like': {
        if (st.phase !== 'vote' || !inGame) break;
        const o = st.options.find((x) => x.id === a.id);
        if (!o || o.authors.includes(me)) break;
        st.likes[me] = st.likes[me] === a.id ? undefined : a.id;
        break;
      }
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') buildOptions(st);
        else if (st.phase === 'vote') score(st);
        else if (st.phase === 'reveal') st.phase = 'scores';
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'scores') break;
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
    if (expired(st.timer)) {
      if (st.phase === 'write') buildOptions(st);
      else if (st.phase === 'vote') score(st);
      return true;
    }
    if (st.phase === 'reveal' && Date.now() - st.revealAt > REVEAL_MS) {
      st.revealAt = Date.now();
      if (st.revealIdx < st.revealList.length - 1) st.revealIdx++;
      else st.phase = 'scores';
      return true;
    }
    return false;
  },

  pending(st) {
    if (st.phase === 'write') return st.players.filter((p) => !st.lies[p]).map((pid) => ({ pid, note: 'Gizlice bir yalan yaz' }));
    if (st.phase === 'vote') return st.players.filter((p) => !st.votes[p]).map((pid) => ({ pid, note: 'Gizlice doğru cevabı seç' }));
    return [];
  },

  // Herkese açık sonuç tahtası: açıklanan seçenekler kutularda bilgileriyle görünür
  board(st) {
    const N = st.names;
    const all = st.phase === 'scores' || st.phase === 'end';
    const shown = new Set(all ? st.options.map((o) => o.id) : st.revealList.slice(0, st.revealIdx + 1));
    const cur = st.phase === 'reveal' ? st.revealList[st.revealIdx] : null;
    return st.options.map((o) => {
      const voters = Object.entries(st.votes).filter(([, v]) => v === o.id).map(([p]) => N[p]);
      const open = shown.has(o.id);
      return {
        id: o.id, text: o.text, current: o.id === cur, open,
        kind: open ? o.kind : 'hidden',
        voters: open ? voters : [],
        authors: open ? o.authors.map((p) => N[p]) : [],
        likes: open ? Object.values(st.likes).filter((v) => v === o.id).length : 0,
      };
    });
  },

  common(st) {
    const N = st.names;
    return {
      phase: st.phase,
      round: st.round,
      rounds: st.s.rounds,
      double: st.s.doubleLast && st.round === st.s.rounds,
      q: st.q.q,
      timer: st.timer,
      players: st.players.map((id) => ({ id, name: N[id] })),
      wrote: Object.fromEntries(Object.keys(st.lies).map((p) => [p, true])),
      voted: Object.fromEntries(Object.keys(st.votes).map((p) => [p, true])),
      options: st.phase === 'vote' ? st.options.map((o) => ({ id: o.id, text: o.text })) : null,
      board: ['reveal', 'scores', 'end'].includes(st.phase) ? game.board(st) : null,
      mult: st.mult || 1,
      answer: ['scores', 'end'].includes(st.phase) ? st.q.a : null,
      ranking: ranked(st),
      delta: st.delta,
    };
  },
  playerView(st, pid) {
    return {
      ...game.common(st),
      myLie: st.lies[pid] || null,
      bad: st.bad[pid] || null,
      myVote: st.votes[pid] || null,
      myLike: st.likes[pid] || null,
      mine: st.options.filter((o) => o.authors.includes(pid)).map((o) => o.id),
      myDelta: st.delta[pid] || 0,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    delete st.votes[pid];
    delete st.likes[pid];
    if (st.phase === 'write') {
      delete st.lies[pid];
      if (st.players.every((p) => st.lies[p])) buildOptions(st);
    } else if (st.phase === 'vote' && st.players.every((p) => st.votes[p])) score(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// Boşluk: düz bir çizgi (uzunluğu cevabın uzunluğunu ele vermez)
const Q = ({ v, big }) => html`<div class=${`card question ${big ? 'big' : ''}`}>
  <div class="row between"><span class="tag">Soru ${v.round}/${v.rounds}</span>${v.double && html`<span class="tag hot">2× PUAN</span>`}</div>
  <div class="qtext">${v.q.split(/_{2,}/).map((part, i, arr) => html`${part}${i < arr.length - 1 ? html`<span class=${`blank ${v.answer ? 'filled' : ''}`}>${v.answer || ' '}</span>` : ''}`)}</div>
</div>`;

// Tek İpucu'daki gibi kutu kutu sonuç tahtası
function Board({ v, big, mine = [] }) {
  const cur = v.board.find((b) => b.current);
  return html`<div class="stack">
    ${cur && html`<div class=${`fib-spot kind-${cur.kind}`} key=${cur.id}>
      <div class="fib-spot-text">${[trUpper(cur.text)]}</div>
      <div class="fib-spot-verdict">${cur.kind === 'truth' ? '✅ DOĞRU CEVAP' : cur.kind === 'house' ? '🏠 Ev yalanı' : `🤥 YALAN — ${cur.authors.join(' & ')} uydurdu`}</div>
      <div class="muted">${cur.voters.length ? `Seçenler: ${cur.voters.join(', ')}` : 'Kimse seçmedi'}
        ${cur.voters.length > 0 && cur.kind !== 'house' && html` · <b>+${(cur.kind === 'truth' ? 1000 : 500) * v.mult}${cur.kind === 'lie' ? ` × ${cur.voters.length}` : ''}</b>`}</div>
    </div>`}
    <div class=${`clueboard fib-board ${big ? 'big' : ''}`}>
      ${v.board.map((b) => html`<div class=${`cluecard fib-card k-${b.kind} ${b.current ? 'cur' : ''} ${mine.includes(b.id) ? 'mine' : ''}`}>
        <div class="fc-text">${[trUpper(b.text)]}</div>
        ${b.open && html`<div class="fc-info">
          <span>${b.kind === 'truth' ? '✅ doğru' : b.kind === 'house' ? '🏠 ev yalanı' : `🤥 ${b.authors.join(' & ')}`}</span>
          ${b.voters.length > 0 && html`<span>👆 ${b.voters.join(', ')}</span>`}
          ${b.likes > 0 && html`<span>❤ ${b.likes}</span>`}
        </div>`}
      </div>`)}
    </div>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Podium} list=${v.ranking} title="🏆 Final" /></div>`;
  return html`<div class="stack">
    ${v.timer && html`<div class="row center"><${Timer} t=${v.timer} /></div>`}
    <${Q} v=${v} />
    ${ph === 'write' && (v.myLie
      ? html`<div class="card center"><p>Yalanın:</p><div class="big-txt">“${[v.myLie]}”</div>
          <button class="btn xs ghost mt" onClick=${() => act({ type: 'unlie' })}>Değiştir</button>
          <p class="muted">Diğerleri bekleniyor…</p></div>`
      : html`${v.bad && html`<${Banner} kind="bad">${v.bad}<//>`}
          <${AnswerForm} label="Boşluğa inandırıcı bir YALAN yaz" placeholder="ör. yedi" max=${50} timer=${v.timer} onSubmit=${(t) => act({ type: 'lie', text: t })} />`)}
    ${ph === 'vote' && html`<div class="card"><h3>${v.myVote ? 'Oyun kaydedildi ✓ (değiştirebilirsin)' : 'Hangisi DOĞRU?'}</h3>
        <div class="optlist">
          ${v.options.map((o) => {
            const own = v.mine.includes(o.id);
            return html`<div class=${`opt ${v.myVote === o.id ? 'sel' : ''} ${own ? 'own' : ''}`}>
              <button class="opt-main" disabled=${own} onClick=${() => act({ type: 'vote', id: o.id })}>${v.myVote === o.id ? '✓ ' : ''}${o.text}${own ? ' (senin)' : ''}</button>
              ${!own && html`<button class=${`opt-like ${v.myLike === o.id ? 'on' : ''}`} title="Bu yalanı beğen" onClick=${() => act({ type: 'like', id: o.id })}>❤</button>`}
            </div>`;
          })}
        </div>
        <small class="muted">❤ ile en komik yalanı beğenebilirsin (+${v.double ? 200 : 100} yazarına).</small>
      </div>`}
    ${(ph === 'reveal' || ph === 'scores') && html`<${Board} v=${v} mine=${v.mine} />`}
    ${ph === 'scores' && html`<div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div><${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  return html`<div class="stack tv">
    ${ph !== 'end' && html`<${Q} v=${v} big />`}
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>${local ? 'Telefon sırayla dolaşsın: herkes gizlice' : 'Telefonlarınıza'} boşluğa uyan inandırıcı bir YALAN yazın.<//>
      <${DoneList} players=${v.players} done=${v.wrote} />
      ${!local && html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}`}
    ${ph === 'vote' && html`<div class="clueboard fib-board big">${v.options.map((o) => html`<div class="cluecard fib-card"><div class="fc-text">${[trUpper(o.text)]}</div></div>`)}</div>
      <${Banner}>Hangisi DOĞRU? ${local ? 'Telefon sırayla dolaşsın, herkes gizlice seçsin.' : 'Telefonunuzdan seçin.'}<//>
      <${DoneList} players=${v.players} done=${v.voted} />
      ${!local && html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Oylamayı bitir</button>`}`}
    ${ph === 'reveal' && html`<${Board} v=${v} big />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Puanlara geç</button>`}
    ${ph === 'scores' && html`<${Board} v=${v} big />
      <${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki soru →'}</button>`}
    ${ph === 'end' && html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} kazandı!`)}</h2>${v.ranking[0].score > 0 && html`<p>Ansiklopedinin en büyük yalancısı.</p>`}</div>
      <${Podium} list=${v.ranking} title="Final" />
      <button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button>`}
  </div>`;
}
