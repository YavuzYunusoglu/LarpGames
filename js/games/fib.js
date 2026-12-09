// YALANCI ANSİKLOPEDİ — Gerçek ama tuhaf bir bilgide boşluk var. Herkes inandırıcı bir yalan yazar,
// sonra doğruyu bulmaya çalışır. Senin yalanına kanan her kişi sana puan kazandırır.
import { html } from '../lib.js';
import { shuffle, sameWord, fold } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, AnswerForm, LookUp, Podium, DoneList } from './common.js';

const REVEAL_MS = 5200;

function isTruth(q, text) {
  return [q.a, ...(q.alt || [])].some((a) => sameWord(text, a) || fold(text) === fold(a));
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
  st.options = shuffle(opts);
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
    if (o && o.kind === 'lie') o.authors.forEach((a) => add(a, 100));
  }
  const voted = (o) => Object.values(st.votes).filter((v) => v === o.id).length;
  st.revealList = [
    ...st.options.filter((o) => o.kind !== 'truth' && voted(o) > 0).sort((a, b) => voted(a) - voted(b)).map((o) => o.id),
    'T',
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
  screen: true,
  min: 3,
  max: 12,
  tagline: 'Tuhaf bir bilginin boşluğunu inandırıcı bir yalanla doldur, arkadaşlarını kandır.',
  rules: [
    ['Soru', 'Ekranda gerçek ama tuhaf bir bilgi çıkar; bir kısmı boştur. Örn: “Ahtapotların tam ___ kalbi vardır.”'],
    ['Yalan yaz', 'Herkes telefonundan boşluğa uyan, İNANDIRICI ama YANLIŞ bir cevap yazar. Yanlışlıkla doğru cevabı yazarsan sistem uyarır, başka bir şey yazarsın.'],
    ['Oyla', 'Tüm yalanlar ve doğru cevap karışık şekilde ekrana gelir. Herkes doğru olduğunu düşündüğü cevabı telefonundan seçer (kendi yalanını seçemezsin).'],
    ['Puan', 'Doğruyu bulursan +1000. Senin yalanına kanan her kişi için +500. Beğeni (❤) alan yalanlar +100. Ayarlıysa son tur puanlar ikiye katlanır.'],
    ['Ev yalanları', 'Az kişiyle oynarken sistem kendi yalanlarını da ekler; onlara kanmak kimseye puan kazandırmaz.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'fib', label: 'Soru paketleri' },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 3, max: 20 },
    { key: 'writeTime', type: 'select', label: 'Yalan yazma süresi', options: [[0, 'Sınırsız'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn']] },
    { key: 'voteTime', type: 'select', label: 'Oylama süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn']] },
    { key: 'doubleLast', type: 'toggle', label: 'Son tur çift puan' },
  ],
  defaults: { packs: ['doga', 'bilim', 'tarih', 'bizden'], rounds: 7, writeTime: 60, voteTime: 30, doubleLast: true },
  validate(s) {
    return poolFrom('fib', s.packs).length < 3 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },

  setup(players, s) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('fib', s.packs), scores: zeros(players), round: 0 };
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

  common(st) {
    const N = st.names;
    const voters = (oid) => Object.entries(st.votes).filter(([, v]) => v === oid).map(([p]) => N[p]);
    const cur = st.phase === 'reveal' ? st.options.find((o) => o.id === st.revealList[st.revealIdx]) : null;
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
      reveal: cur && {
        text: cur.text,
        kind: cur.kind,
        voters: voters(cur.id),
        authors: cur.authors.map((p) => N[p]),
        pts: cur.kind === 'truth' ? 1000 * (st.mult || 1) : 500 * (st.mult || 1),
        step: st.revealIdx + 1,
        steps: st.revealList.length,
      },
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
  PlayerScreen,
  TableScreen,
};
export default game;

const Q = ({ v, big }) => html`<div class=${`card question ${big ? 'big' : ''}`}>
  <div class="row between"><span class="tag">Soru ${v.round}/${v.rounds}</span>${v.double && html`<span class="tag hot">2× PUAN</span>`}</div>
  <div class="qtext">${v.q.split('___').map((part, i, arr) => html`${part}${i < arr.length - 1 ? html`<span class="blank">${v.answer || '_____'}</span>` : ''}`)}</div>
</div>`;

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Podium} list=${v.ranking} title="🏆 Final" /></div>`;
  return html`<div class="stack">
    ${v.timer && html`<div class="row center"><${Timer} t=${v.timer} /></div>`}
    ${ph === 'write' && html`<${Q} v=${v} />
      ${v.myLie
        ? html`<div class="card center"><p>Yalanın:</p><div class="big-txt">“${v.myLie}”</div>
            <button class="btn xs ghost mt" onClick=${() => act({ type: 'unlie' })}>Değiştir</button>
            <p class="muted">Diğerleri bekleniyor…</p></div>`
        : html`${v.bad && html`<${Banner} kind="bad">${v.bad}<//>`}
            <${AnswerForm} label="Boşluğa inandırıcı bir YALAN yaz" placeholder="ör. yedi" max=${50} onSubmit=${(t) => act({ type: 'lie', text: t })} />`}`}
    ${ph === 'vote' && html`<${Q} v=${v} />
      <div class="card"><h3>${v.myVote ? 'Oyun kaydedildi ✓' : 'Hangisi DOĞRU?'}</h3>
        <div class="optlist">
          ${v.options.map((o) => {
            const own = v.mine.includes(o.id);
            return html`<div class=${`opt ${v.myVote === o.id ? 'sel' : ''} ${own ? 'own' : ''}`}>
              <button class="opt-main" disabled=${own} onClick=${() => act({ type: 'vote', id: o.id })}>${o.text}${own ? ' (senin)' : ''}</button>
              ${!own && html`<button class=${`opt-like ${v.myLike === o.id ? 'on' : ''}`} title="Bu yalanı beğen" onClick=${() => act({ type: 'like', id: o.id })}>❤</button>`}
            </div>`;
          })}
        </div>
        <small class="muted">❤ ile en komik yalanı beğenebilirsin (+100 yazarına).</small>
      </div>`}
    ${(ph === 'reveal' || ph === 'scores') && html`<${LookUp}>Ekrana bak!<//>
      ${ph === 'scores' && html`<div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div>`}`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  return html`<div class="stack tv">
    ${ph !== 'end' && ph !== 'scores' && html`<${Q} v=${v} big />`}
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>Telefonlarınıza boşluğa uyan inandırıcı bir YALAN yazın.<//>
      <${DoneList} players=${v.players} done=${v.wrote} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}
    ${ph === 'vote' && html`<div class="tv-options">${v.options.map((o, i) => html`<div class="tv-opt"><span>${i + 1}</span>${o.text}</div>`)}</div>
      <${Banner}>Telefonunuzdan DOĞRU olduğunu düşündüğünüz cevabı seçin.<//>
      <${DoneList} players=${v.players} done=${v.voted} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Oylamayı bitir</button>`}
    ${ph === 'reveal' && v.reveal && html`<div class=${`reveal-card kind-${v.reveal.kind}`} key=${v.reveal.step}>
      <small class="muted">${v.reveal.step}/${v.reveal.steps}</small>
      <div class="rv-text">“${v.reveal.text}”</div>
      <div class="rv-voters">${v.reveal.voters.length ? `Seçenler: ${v.reveal.voters.join(', ')}` : 'Kimse seçmedi'}</div>
      <div class="rv-verdict">
        ${v.reveal.kind === 'truth' ? html`✅ DOĞRU CEVAP${v.reveal.voters.length ? html` <small>(+${v.reveal.pts} bulanlara)</small>` : ''}`
          : v.reveal.kind === 'house' ? '🏠 Ev yalanı — kimseye puan yok'
          : html`🤥 YALAN! Yazan: <b>${v.reveal.authors.join(' & ')}</b> <small>(+${v.reveal.pts} × ${v.reveal.voters.length})</small>`}
      </div>
    </div>
    <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Puanlara geç</button>`}
    ${ph === 'scores' && html`<${Q} v=${v} />
      <${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki soru →'}</button>`}
    ${ph === 'end' && html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.ranking[0].name} kazandı!</h2><p>Ansiklopedinin en büyük yalancısı.</p></div>
      <${Podium} list=${v.ranking} title="Final" />
      <button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button>`}
  </div>`;
}
