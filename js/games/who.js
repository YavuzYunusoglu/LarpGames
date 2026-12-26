// KİM YAZDI? — Ekran bir soru sorar, herkes isimsiz cevap yazar; sonra her cevabın kime ait olduğunu tahmin edersiniz.
// Yazarlar her cevaptan sonra değil, TÜM tahminler bitince topluca açıklanır — sona kalanı eleyerek bulmak mümkün olmaz.
import { html } from '../lib.js';
import { shuffle, pick, fold, sameWord } from '../core/util.js';
import { Timer, PlayerGrid, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, AnswerForm, Podium, DoneList, champion } from './common.js';

const REVEAL_MS = 5500;

function newRound(st) {
  st.round++;
  const raw = drawFrom(st);
  st.prompt = raw.replace(/\{isim\}/g, () => st.names[pick(st.players)]);
  st.answers = {};
  st.bad = {};
  st.order = [];
  st.idx = 0;
  st.g = []; // her cevap için {tahminEden: hedef}
  st.ack = []; // her cevap için yazar onayı
  st.likes = []; // her cevap için {beğenen: true}
  st.delta = {};
  st.rv = -1;
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}

// aynı/çok benzer cevap: ilk yazan kabul edilir
function taken(st, me, text) {
  const n = fold(text.replace(/\s+/g, ''));
  return Object.entries(st.answers).some(([p, t]) => {
    if (p === me) return false;
    if (fold(t.replace(/\s+/g, '')) === n) return true;
    const single = !/\s/.test(t.trim()) && !/\s/.test(text.trim());
    return single && sameWord(t, text);
  });
}

function toGuess(st) {
  st.order = shuffle(Object.keys(st.answers));
  st.idx = 0;
  if (!st.order.length) {
    st.phase = 'scores';
    st.timer = null;
    return;
  }
  st.g = st.order.map(() => ({}));
  st.ack = st.order.map(() => false);
  st.likes = st.order.map(() => ({}));
  startGuess(st);
}
function startGuess(st) {
  st.phase = 'guess';
  st.timer = timerFor(st.s.guessTime);
}
const author = (st, i = st.idx) => st.order[i];
const guessers = (st, i = st.idx) => st.players.filter((p) => p !== author(st, i));
// yazar da "Tamam"a basar: bekleme listesinde herkes görünür, kimin cevabı olduğu anlaşılmaz
const allDone = (st) => guessers(st).every((g) => st.g[st.idx][g]) && st.ack[st.idx];

function nextAnswer(st) {
  if (st.idx < st.order.length - 1) {
    st.idx++;
    startGuess(st);
  } else toReveal(st);
}

function toReveal(st) {
  const add = (p, n) => {
    st.scores[p] = (st.scores[p] || 0) + n;
    st.delta[p] = (st.delta[p] || 0) + n;
  };
  st.res = st.order.map((a, i) => {
    let fooled = 0;
    const right = [];
    for (const g of guessers(st, i)) {
      const t = st.g[i][g];
      if (!t) continue;
      if (t === a) {
        add(g, 100);
        right.push(g);
      } else fooled++;
    }
    const likes = Object.values(st.likes[i]).filter(Boolean).length;
    if (fooled) add(a, 50 * fooled);
    if (likes) add(a, 50 * likes);
    return { author: a, right, fooled, likes };
  });
  st.rv = 0;
  st.rvAt = Date.now();
  st.phase = 'reveal';
  st.timer = null;
}

const game = {
  id: 'who',
  name: 'Kim Yazdı?',
  emoji: '✍️',
  color: '#ff7eb6',
  min: 3,
  max: 12,
  tagline: 'İsimsiz cevaplar, tanıdık yazım tarzları. Arkadaşını ne kadar tanıyorsun?',
  rules: [
    ['Soru', 'Ekranda “Bu gruptan kim zombi kıyametinde ilk ölür?” gibi bir soru çıkar.'],
    ['Cevap', 'Herkes telefonundan İSİMSİZ bir cevap yazar. Aynı cevabı iki kişi yazamaz — ilk yazan kabul edilir, sonra gelen başka bir şey yazmalı.'],
    ['Tahmin', 'Cevaplar tek tek gösterilir; yazarı dışındaki herkes “Bunu kim yazdı?” diye tahmin eder. Cevabın sahibi de sadece “Tamam”a basar, böylece kimin cevabı olduğu anlaşılmaz.'],
    ['Açılış', 'Yazarlar her cevaptan sonra değil, TÜM cevaplar tahmin edildikten sonra topluca açıklanır. Böylece “geriye bir kişi kaldı” diye eleme yapılamaz.'],
    ['Puan', 'Doğru tahmin +100. Yazar, onu bulamayan her kişi için +50 alır. Beğeni (❤) alan cevaplar yazarına +50 kazandırır.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'who', label: 'Soru paketleri' },
    { key: 'rounds', type: 'number', label: 'Soru sayısı', min: 2, max: 12 },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn'], [120, '2 dk']] },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [10, '10 sn'], [15, '15 sn'], [20, '20 sn'], [25, '25 sn'], [40, '40 sn']] },
  ],
  localOff: ['writeTime', 'guessTime'],
  defaults: { packs: ['grup', 'itiraf', 'yaratici', 'oyuncu'], rounds: 4, writeTime: 90, guessTime: 25 },
  validate(s) {
    return poolFrom('who', s.packs).length < 2 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },
  setup(players, s, ctx) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('who', s.packs), ctype: 'who', scores: zeros(players), round: 0 };
    st.local = !!(ctx && ctx.mode === 'local');
    if (st.local) st.s.writeTime = st.s.guessTime = 0;
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'answer': {
        if (st.phase !== 'write' || !inGame) break;
        const t = String(a.text || '').trim().slice(0, 100);
        if (!t) break;
        if (taken(st, me, t)) {
          st.bad[me] = 'Bu cevabı başka biri senden önce yazdı (ilk yazan kabul edilir). Başka bir şey yaz!';
          break;
        }
        delete st.bad[me];
        st.answers[me] = t;
        if (st.players.every((p) => st.answers[p])) toGuess(st);
        break;
      }
      case 'unanswer':
        if (st.phase === 'write' && inGame) delete st.answers[me];
        break;
      case 'guess':
        if (a.i !== undefined && a.i !== st.idx) break; // önceki cevap için geç gelen dokunuş
        if (st.phase !== 'guess' || !inGame || me === author(st) || a.target === me || !st.players.includes(a.target)) break;
        st.g[st.idx][me] = a.target;
        if (allDone(st)) nextAnswer(st);
        break;
      case 'ack':
        if (st.phase === 'guess' && me === author(st)) {
          st.ack[st.idx] = true;
          if (allDone(st)) nextAnswer(st);
        }
        break;
      case 'like':
        if (st.phase === 'guess' && inGame && me !== author(st) && (a.i === undefined || a.i === st.idx)) st.likes[st.idx][me] = !st.likes[st.idx][me];
        break;
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') toGuess(st);
        else if (st.phase === 'guess') nextAnswer(st);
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
  pending(st) {
    if (st.phase === 'write') return st.players.filter((p) => !st.answers[p]).map((pid) => ({ pid, note: 'Gizlice cevabını yaz' }));
    if (st.phase === 'guess')
      return st.players.filter((p) => (p === author(st) ? !st.ack[st.idx] : !st.g[st.idx][p])).map((pid) => ({ pid, note: 'Gizlice tahmin et' }));
    return [];
  },
  tick(st) {
    if (expired(st.timer)) {
      if (st.phase === 'write') toGuess(st);
      else if (st.phase === 'guess') nextAnswer(st);
      return true;
    }
    if (st.phase === 'reveal' && Date.now() - st.rvAt > REVEAL_MS) {
      if (st.rv < st.order.length - 1) {
        st.rv++;
        st.rvAt = Date.now();
      } else st.phase = 'scores';
      return true;
    }
    return false;
  },
  // açılış tahtası: o ana kadar açıklanan cevaplar yazarlarıyla
  board(st) {
    const N = st.names;
    const upto = st.phase === 'reveal' ? st.rv : st.order.length - 1;
    return st.order.map((a, i) => {
      const open = i <= upto && st.res;
      return {
        i, text: st.answers[a], current: st.phase === 'reveal' && i === st.rv, open: !!open,
        author: open ? N[a] : null,
        right: open ? st.res[i].right.map((p) => N[p]) : [],
        fooled: open ? st.res[i].fooled : 0,
        likes: open ? st.res[i].likes : 0,
      };
    });
  },
  common(st) {
    const N = st.names;
    const cur = st.phase === 'guess' ? author(st) : null;
    const done = st.phase === 'guess' ? Object.fromEntries(st.players.map((p) => [p, p === cur ? st.ack[st.idx] : !!st.g[st.idx][p]])) : {};
    return {
      phase: st.phase,
      round: st.round,
      rounds: st.s.rounds,
      prompt: st.prompt,
      timer: st.timer,
      players: st.players.map((id) => ({ id, name: N[id] })),
      wrote: Object.fromEntries(Object.keys(st.answers).map((p) => [p, true])),
      answer: cur ? st.answers[cur] : null,
      step: st.idx + 1,
      steps: st.order.length,
      done,
      board: ['reveal', 'scores', 'end'].includes(st.phase) && st.res ? game.board(st) : null,
      ranking: ranked(st),
      delta: st.delta,
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    const myGuesses = st.phase === 'reveal' || st.phase === 'scores'
      ? Object.fromEntries((st.order || []).map((a, i) => [i, st.g[i] && st.g[i][pid] ? { name: st.names[st.g[i][pid]], ok: st.g[i][pid] === a } : null]))
      : null;
    return {
      ...c,
      myAnswer: st.answers[pid] || null,
      bad: st.bad[pid] || null,
      isAuthor: st.phase === 'guess' && author(st) === pid,
      myGuess: st.phase === 'guess' ? st.g[st.idx][pid] || null : null,
      myGuessName: st.phase === 'guess' && st.g[st.idx][pid] ? st.names[st.g[st.idx][pid]] : null,
      acked: st.phase === 'guess' ? !!st.ack[st.idx] : false,
      liked: st.phase === 'guess' ? !!st.likes[st.idx][pid] : false,
      myGuesses,
      myIdx: st.order ? st.order.indexOf(pid) : -1,
      myDelta: st.delta[pid] || 0,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if (st.phase === 'write') {
      delete st.answers[pid];
      if (st.players.length && st.players.every((p) => st.answers[p])) toGuess(st);
      return;
    }
    if (st.phase !== 'guess') return;
    const i = st.order.indexOf(pid);
    if (i >= st.idx) {
      // henüz sırası gelmemiş ya da şu an gösterilen cevabı çıkar
      st.order.splice(i, 1);
      st.g.splice(i, 1);
      st.ack.splice(i, 1);
      st.likes.splice(i, 1);
      delete st.answers[pid];
      if (st.idx >= st.order.length) return toReveal(st);
      if (i === st.idx) return startGuess(st);
    }
    st.g.forEach((g) => delete g[pid]);
    if (allDone(st)) nextAnswer(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

const Prompt = ({ v, big }) => html`<div class=${`card question ${big ? 'big' : ''}`}>
  <span class="tag">Soru ${v.round}/${v.rounds}</span>
  <div class="qtext">${[v.prompt]}</div>
</div>`;

// tüm cevaplar ve yazarları — sırayla açılır
function Board({ v, big, mine }) {
  const cur = v.board.find((b) => b.current);
  return html`<div class="stack">
    ${cur && html`<div class="reveal-card kind-lie" key=${cur.i}>
      <div class="qtext">“${[cur.text]}”</div>
      <small class="muted">Yazan</small>
      <div class="rv-text">✍️ ${cur.author}</div>
      <div class="rv-voters">${cur.right.length ? `Bilenler: ${cur.right.join(', ')}` : 'Kimse bilemedi! 😎'}</div>
      <div class="rv-verdict">${cur.fooled ? `${cur.fooled} kişiyi kandırdı (+${cur.fooled * 50})` : ''}${cur.likes ? ` · ❤ ${cur.likes}` : ''}</div>
      ${mine && mine[cur.i] !== undefined && html`<div class=${`my-res ${mine[cur.i] ? (mine[cur.i].ok ? 'r-right' : 'r-wrong') : ''}`}>${v.myIdx === cur.i ? 'Bu senin cevabındı 😎' : mine[cur.i] ? (mine[cur.i].ok ? '✅ Bildin! (+100)' : `❌ Sen ${mine[cur.i].name} demiştin`) : 'Tahmin yapmadın'}</div>`}
    </div>`}
    <div class=${`who-board ${big ? 'big' : ''}`}>
      ${v.board.map((b) => html`<div class=${`who-item ${b.open ? 'open' : ''} ${b.current ? 'cur' : ''}`}>
        <div class="wi-text">“${[b.text]}”</div>
        <div class="wi-author">${b.open ? `✍️ ${b.author}` : '✍️ ?'}</div>
        ${b.open && html`<small class="muted">${b.right.length ? `✅ ${b.right.join(', ')}` : 'kimse bilemedi'}</small>`}
      </div>`)}
    </div>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<${Podium} list=${v.ranking} title="🏆 Final" />`;
  return html`<div class="stack">
    ${v.timer && html`<div class="row center"><${Timer} t=${v.timer} /></div>`}
    ${ph === 'write' && html`<${Prompt} v=${v} />
      ${v.myAnswer
        ? html`<div class="card center"><p>Cevabın:</p><div class="big-txt">“${[v.myAnswer]}”</div>
            <button class="btn xs ghost mt" onClick=${() => act({ type: 'unanswer' })}>Değiştir</button></div>`
        : html`${v.bad && html`<${Banner} kind="bad">${v.bad}<//>`}
            <${AnswerForm} label="İsimsiz cevabını yaz" multiline max=${100} timer=${v.timer} placeholder="Kimse bilmeyecek… belki 😏" onSubmit=${(t) => act({ type: 'answer', text: t })} />`}`}
    ${ph === 'guess' && html`<${Prompt} v=${v} /><div class="card answer-card"><small class="muted">Cevap ${v.step}/${v.steps}</small><div class="qtext">“${[v.answer]}”</div></div>
      ${v.isAuthor
        ? html`<${Banner} kind="warn">Bu SENİN cevabın 🤫 Poker yüzünü koru!<//>
            ${v.acked ? html`<p class="muted center">Diğerleri tahmin ediyor…</p>` : html`<button class="btn primary block big" onClick=${() => act({ type: 'ack' })}>Tamam</button>`}`
        : html`<div class="card"><h3>${v.myGuess ? html`Tahminin: <span class="hl">${v.myGuessName}</span> ✓` : 'Bunu kim yazdı?'}</h3>
            <small class="muted">${v.myGuess ? 'Diğerleri bekleniyor — fikrini değiştirebilirsin.' : 'Bir kişiye dokun. Yazarlar en sonda topluca açıklanacak.'}</small>
            <${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} selected=${v.myGuess} onPick=${(id) => act({ type: 'guess', target: id, i: v.step - 1 })} />
            <button class=${`btn block ${v.liked ? 'accent' : 'ghost'}`} onClick=${() => act({ type: 'like', i: v.step - 1 })}>${v.liked ? '❤ Beğendin' : '♡ Bu cevabı beğen'}</button>
          </div>`}`}
    ${ph === 'reveal' && v.board && html`<${Prompt} v=${v} /><${Board} v=${v} mine=${v.myGuesses} />`}
    ${ph === 'scores' && html`<${Prompt} v=${v} /><div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div>
      ${v.board && html`<${Board} v=${v} mine=${v.myGuesses} />`}<${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  return html`<div class="stack tv">
    ${ph !== 'end' && html`<${Prompt} v=${v} big />`}
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>${local ? 'Telefon sırayla dolaşsın, herkes gizlice cevabını yazsın.' : 'Telefonlarınıza isimsiz cevabınızı yazın. Aynı cevabı ilk yazan alır!'}<//>
      <${DoneList} players=${v.players} done=${v.wrote} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}
    ${ph === 'guess' && html`<div class="card answer-card big"><small class="muted">Cevap ${v.step}/${v.steps}</small><div class="qtext">“${[v.answer]}”</div></div>
      <${Banner}>Bunu kim yazdı? ${local ? 'Telefon sırayla dolaşsın, herkes gizlice tahmin etsin.' : 'Telefonunuzdan tahmin edin.'} Yazarlar en sonda açıklanacak.<//>
      ${!local && html`<${DoneList} players=${v.players} done=${v.done} />`}
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Tahminleri bitir</button>`}
    ${ph === 'reveal' && v.board && html`<${Board} v=${v} big /><button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Puanlara geç</button>`}
    ${ph === 'scores' && html`${v.board && html`<${Board} v=${v} big />`}<${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki soru →'}</button>`}
    ${ph === 'end' && html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} herkesi çözdü!`)}</h2></div>
      <${Podium} list=${v.ranking} title="Final" />
      <button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button>`}
  </div>`;
}
