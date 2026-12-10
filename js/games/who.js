// KİM YAZDI? — Ekran bir soru sorar, herkes isimsiz cevap yazar; sonra her cevabın kime ait olduğunu tahmin edersiniz.
import { html } from '../lib.js';
import { shuffle, pick } from '../core/util.js';
import { Timer, PlayerGrid, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, AnswerForm, Podium, DoneList } from './common.js';

const SHOW_MS = 5500;

function newRound(st) {
  st.round++;
  const raw = drawFrom(st);
  st.prompt = raw.replace(/\{isim\}/g, () => st.names[pick(st.players)]);
  st.answers = {};
  st.order = [];
  st.idx = 0;
  st.guesses = {};
  st.likes = {};
  st.delta = {};
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}

function toGuess(st) {
  st.order = shuffle(Object.keys(st.answers));
  st.idx = 0;
  if (!st.order.length) {
    st.phase = 'scores';
    st.timer = null;
    return;
  }
  startGuess(st);
}
function startGuess(st) {
  st.guesses = {};
  st.likes = {};
  st.ack = false;
  st.phase = 'guess';
  st.timer = timerFor(st.s.guessTime);
}
const author = (st) => st.order[st.idx];
const guessers = (st) => st.players.filter((p) => p !== author(st));
// Tek telefonda yazar da telefonu eline alıp onaylar; böylece sıradan atlanınca kimliği belli olmaz
const allGuessed = (st) => guessers(st).every((g) => st.guesses[g]) && (!st.local || st.ack);

function show(st) {
  const a = author(st);
  const add = (p, n) => {
    st.scores[p] = (st.scores[p] || 0) + n;
    st.delta[p] = (st.delta[p] || 0) + n;
  };
  let fooled = 0;
  for (const g of guessers(st)) {
    if (!st.guesses[g]) continue;
    if (st.guesses[g] === a) add(g, 100);
    else fooled++;
  }
  if (fooled) add(a, 50 * fooled);
  const likes = Object.values(st.likes).filter(Boolean).length;
  if (likes) add(a, 50 * likes);
  st.last = { author: a, fooled, likes, right: guessers(st).filter((g) => st.guesses[g] === a) };
  st.phase = 'show';
  st.showAt = Date.now();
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
    ['Cevap', 'Herkes telefonundan İSİMSİZ bir cevap yazar. İstersen kendi tarzını gizle, istersen başkasını taklit et!'],
    ['Tahmin', 'Cevaplar ekranda tek tek gösterilir. Her cevap için yazarı dışındaki herkes “Bunu kim yazdı?” diye tahmin eder.'],
    ['Puan', 'Doğru tahmin +100. Yazar, onu bulamayan her kişi için +50 alır. Beğeni (❤) alan cevaplar yazarına +50 kazandırır.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'who', label: 'Soru paketleri' },
    { key: 'rounds', type: 'number', label: 'Soru sayısı', min: 2, max: 12 },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [60, '60 sn'], [90, '90 sn'], [120, '120 sn']] },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [25, '25 sn'], [40, '40 sn']] },
  ],
  defaults: { packs: ['grup', 'itiraf', 'yaratici'], rounds: 4, writeTime: 90, guessTime: 25 },
  validate(s) {
    return poolFrom('who', s.packs).length < 2 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },
  setup(players, s, ctx) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('who', s.packs), scores: zeros(players), round: 0 };
    st.local = !!(ctx && ctx.mode === 'local');
    if (st.local) st.s.writeTime = st.s.guessTime = 0;
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'answer':
        if (st.phase !== 'write' || !inGame) break;
        st.answers[me] = String(a.text || '').trim().slice(0, 100);
        if (!st.answers[me]) delete st.answers[me];
        if (st.players.every((p) => st.answers[p])) toGuess(st);
        break;
      case 'unanswer':
        if (st.phase === 'write' && inGame) delete st.answers[me];
        break;
      case 'guess':
        if (st.phase !== 'guess' || !inGame || me === author(st) || a.target === me || !st.players.includes(a.target)) break;
        st.guesses[me] = a.target;
        if (allGuessed(st)) show(st);
        break;
      case 'ack':
        if (st.phase === 'guess' && me === author(st)) {
          st.ack = true;
          if (allGuessed(st)) show(st);
        }
        break;
      case 'like':
        if (st.phase === 'guess' && inGame && me !== author(st)) st.likes[me] = !st.likes[me];
        break;
      case 'skip':
        if (!isAdmin(actor)) break;
        if (st.phase === 'write') toGuess(st);
        else if (st.phase === 'guess') show(st);
        else if (st.phase === 'show') game.advance(st);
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
      return st.players.filter((p) => (p === author(st) ? !st.ack : !st.guesses[p])).map((pid) => ({ pid, note: 'Gizlice tahmin et' }));
    return [];
  },
  advance(st) {
    if (st.idx < st.order.length - 1) {
      st.idx++;
      startGuess(st);
    } else {
      st.phase = 'scores';
      st.timer = null;
    }
  },
  tick(st) {
    if (expired(st.timer)) {
      if (st.phase === 'write') toGuess(st);
      else if (st.phase === 'guess') show(st);
      return true;
    }
    if (st.phase === 'show' && Date.now() - st.showAt > SHOW_MS) {
      game.advance(st);
      return true;
    }
    return false;
  },
  common(st) {
    const N = st.names;
    const cur = ['guess', 'show'].includes(st.phase) ? author(st) : null;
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
      guessed: Object.fromEntries(Object.keys(st.guesses).map((p) => [p, true])),
      guessersList: cur ? guessers(st).map((id) => ({ id, name: N[id] })) : [],
      shown: st.phase === 'show' ? { author: N[st.last.author], right: st.last.right.map((p) => N[p]), fooled: st.last.fooled, likes: st.last.likes } : null,
      ranking: ranked(st),
      delta: st.delta,
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    return {
      ...c,
      myAnswer: st.answers[pid] || null,
      isAuthor: ['guess', 'show'].includes(st.phase) && author(st) === pid,
      myGuess: st.guesses[pid] || null,
      acked: !!st.ack,
      myResult: st.phase === 'show' ? (st.last.author === pid ? 'author' : !st.guesses[pid] ? 'none' : st.guesses[pid] === st.last.author ? 'right' : 'wrong') : null,
      myGuessName: st.guesses[pid] ? st.names[st.guesses[pid]] : null,
      liked: !!st.likes[pid],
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

const Shown = ({ v, big }) => html`<div class=${`reveal-card kind-lie ${big ? '' : 'small'}`}>
  <small class="muted">Yazan</small>
  <div class="rv-text">✍️ ${v.shown.author}</div>
  <div class="rv-voters">${v.shown.right.length ? `Bilenler: ${v.shown.right.join(', ')}` : 'Kimse bilemedi! 😎'}</div>
  <div class="rv-verdict">${v.shown.fooled ? `${v.shown.fooled} kişiyi kandırdı (+${v.shown.fooled * 50})` : ''}${v.shown.likes ? ` · ❤ ${v.shown.likes}` : ''}</div>
</div>`;

const Prompt = ({ v, big }) => html`<div class=${`card question ${big ? 'big' : ''}`}>
  <span class="tag">Soru ${v.round}/${v.rounds}</span>
  <div class="qtext">${v.prompt}</div>
</div>`;

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<${Podium} list=${v.ranking} title="🏆 Final" />`;
  return html`<div class="stack">
    ${v.timer && html`<div class="row center"><${Timer} t=${v.timer} /></div>`}
    ${ph === 'write' && html`<${Prompt} v=${v} />
      ${v.myAnswer
        ? html`<div class="card center"><p>Cevabın:</p><div class="big-txt">“${v.myAnswer}”</div>
            <button class="btn xs ghost mt" onClick=${() => act({ type: 'unanswer' })}>Değiştir</button></div>`
        : html`<${AnswerForm} label="İsimsiz cevabını yaz" multiline max=${100} placeholder="Kimse bilmeyecek… belki 😏" onSubmit=${(t) => act({ type: 'answer', text: t })} />`}`}
    ${ph === 'guess' && html`<div class="card answer-card"><small class="muted">Cevap ${v.step}/${v.steps}</small><div class="qtext">“${v.answer}”</div></div>
      ${v.isAuthor
        ? html`<${Banner} kind="warn">Bu SENİN cevabın 🤫 Poker yüzünü koru!<//>
            ${!v.acked && html`<button class="btn primary block" onClick=${() => act({ type: 'ack' })}>Tamam, anladım</button>`}`
        : html`<div class="card"><h3>${v.myGuess ? html`Tahminin: <span class="hl">${v.myGuessName}</span> ✓` : 'Bunu kim yazdı?'}</h3>
            <small class="muted">${v.myGuess ? 'Diğerleri bekleniyor — fikrini değiştirebilirsin.' : 'Bir kişiye dokun.'}</small>
            <${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} selected=${v.myGuess} onPick=${(id) => act({ type: 'guess', target: id })} />
            <button class=${`btn block ${v.liked ? 'accent' : 'ghost'}`} onClick=${() => act({ type: 'like' })}>${v.liked ? '❤ Beğendin' : '♡ Bu cevabı beğen'}</button>
          </div>`}`}
    ${ph === 'show' && v.shown && html`<div class="card answer-card"><small class="muted">Cevap ${v.step}/${v.steps}</small><div class="qtext">“${v.answer}”</div></div>
      <${Shown} v=${v} />
      <div class=${`card center my-res r-${v.myResult}`}>${{
        author: 'Bu senin cevabındı 😎',
        right: `✅ Bildin! (+100)`,
        wrong: `❌ Sen ${v.myGuessName} demiştin`,
        none: 'Tahmin yapmadın',
      }[v.myResult]}</div>`}
    ${ph === 'scores' && html`<${Prompt} v=${v} /><div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div><${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  return html`<div class="stack tv">
    ${ph !== 'end' && html`<${Prompt} v=${v} big />`}
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>${local ? 'Telefon sırayla dolaşsın, herkes gizlice cevabını yazsın.' : 'Telefonlarınıza isimsiz cevabınızı yazın.'}<//>
      <${DoneList} players=${v.players} done=${v.wrote} />
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}
    ${(ph === 'guess' || ph === 'show') && html`<div class="card answer-card big"><small class="muted">Cevap ${v.step}/${v.steps}</small><div class="qtext">“${v.answer}”</div></div>`}
    ${ph === 'guess' && html`<${Banner}>Bunu kim yazdı? ${local ? 'Telefon sırayla dolaşsın, herkes gizlice tahmin etsin.' : 'Telefonunuzdan tahmin edin.'}<//>
      ${!local && html`<${DoneList} players=${v.guessersList} done=${v.guessed} />`}
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Tahminleri bitir</button>`}
    ${ph === 'show' && v.shown && html`<${Shown} v=${v} big /><button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Devam</button>`}
    ${ph === 'scores' && html`<${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki soru →'}</button>`}
    ${ph === 'end' && html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.ranking[0].name} herkesi çözdü!</h2></div>
      <${Podium} list=${v.ranking} title="Final" />
      <button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button>`}
  </div>`;
}
