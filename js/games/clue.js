// TEK İPUCU — İşbirlikçi kelime oyunu. Herkes tek kelimelik ipucu yazar, aynı ipuçları silinir.
import { html, useState, useEffect } from '../lib.js';
import { shuffle, sameWord, similarWord, rightGuess, normWord, trUpper, fold } from '../core/util.js';
import { restart, useAutoSubmit } from './common.js';
import { packsFor } from '../content/index.js';
import { drawCards, uniqueCards } from '../content/fresh.js';
import { Timer, Banner } from '../ui.js';

const isAdmin = (a) => a === 'host';

function buildDeck(s) {
  const levels = s.level === 'karisik' ? ['kolay', 'orta', 'zor'] : s.level === 'kolay+' ? ['kolay', 'orta'] : [s.level];
  const words = [];
  for (const p of packsFor('clue')) {
    if (!s.packs.includes(p.id)) continue;
    for (const lv of levels) for (const w of p.words[lv] || []) words.push({ w, lv, pack: p.name });
  }
  return uniqueCards('clue', words);
}

function clueValidity(clue, target) {
  const c = normWord(clue.replace(/\s+/g, ''));
  if (!c) return 'boş';
  if (/\s/.test(clue.trim())) return 'tek kelime olmalı';
  const t = fold(target.replace(/\s+/g, ''));
  const fc = fold(clue);
  const kin = { derive: true };
  if (sameWord(clue, target, kin) || (fc.length >= 3 && t.includes(fc)) || (t.length >= 3 && fc.includes(t))) return 'gizli kelimeye çok benziyor';
  for (const part of target.split(/\s+/)) if (part.length >= 3 && sameWord(clue, part, kin)) return 'gizli kelimeye çok benziyor';
  return null;
}

function autoReview(st) {
  const ids = Object.keys(st.clues);
  for (const id of ids) {
    const c = st.clues[id];
    c.status = 'ok';
    c.why = '';
    c.similar = [];
    const bad = clueValidity(c.text, st.word.w);
    if (bad) {
      c.status = 'out';
      c.why = bad;
    }
  }
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = st.clues[ids[i]], b = st.clues[ids[j]];
      if (!a.text || !b.text) continue;
      if (sameWord(a.text, b.text, { derive: true })) {
        a.status = b.status = 'out';
        a.why = b.why = 'aynı ipucu';
      } else if (st.s.strict && similarWord(a.text, b.text)) {
        a.similar.push(st.names[ids[j]]);
        b.similar.push(st.names[ids[i]]);
      }
    }
  }
}

function nextCard(st) {
  st.cardNo++;
  if (st.cardNo > st.total - st.lost) {
    st.phase = 'end';
    return;
  }
  st.turn = (st.turn + 1) % st.players.length;
  st.guesser = st.players[st.turn];
  st.word = drawCards('clue', st.pool ||= buildDeck(st.s))[0];
  st.clues = {};
  st.guess = null;
  st.swaps = 0;
  // sözlü modda uygulama sadece kelimeyi verir; ipuçları sesli söylenir
  st.phase = st.s.mode === 'sozlu' ? 'oral' : 'clues';
  st.timer = st.s.clueTime ? { running: true, deadline: Date.now() + st.s.clueTime * 1000, remaining: st.s.clueTime * 1000 } : null;
}

function toGuess(st) {
  st.phase = 'guess';
  st.timer = st.s.guessTime ? { running: true, deadline: Date.now() + st.s.guessTime * 1000, remaining: st.s.guessTime * 1000 } : null;
}

function judge(st, text) {
  const ok = !!text && rightGuess(text, st.word.w);
  st.guess = { text, ok, pass: !text, override: null };
  st.phase = 'result';
  st.timer = null;
}

function score(st) {
  // sonuç onaylandığında puanı işle
  const g = st.guess;
  const ok = g.override != null ? g.override : g.ok;
  const entry = {
    word: st.word.w, lv: st.word.lv, guesser: st.names[st.guesser],
    clues: Object.entries(st.clues).map(([pid, c]) => ({ by: st.names[pid], text: c.text, out: c.status === 'out' })),
    guess: g.text, ok, pass: g.pass,
  };
  if (ok) st.score++;
  else if (!g.pass) {
    // yanlış tahmin: bu kart + desteden bir kart daha kaybedilir
    st.lost++;
    entry.penalty = true;
  }
  st.history.push(entry);
}

const RATING = [
  [13, '🏆 Mükemmel! Daha iyisi yok.'],
  [12, '🌟 Harika — neredeyse kusursuz!'],
  [11, '✨ Müthiş! Ortak akıl iş başında.'],
  [9, '👏 Çok iyi, gurur duyabilirsiniz.'],
  [7, '🙂 Ortalama. Bir daha deneyin!'],
  [4, '😅 Fena değil… bir dahakine.'],
  [0, '🙈 Bunu kimse görmesin, tekrar oynayalım!'],
];
const rating = (score, total) => {
  const norm = Math.round((score / total) * 13);
  return RATING.find(([n]) => norm >= n)[1];
};

const game = {
  id: 'clue',
  name: 'Tek İpucu',
  emoji: '💡',
  color: '#2ec4b6',
  min: 3,
  max: 16,
  tagline: 'Herkes tek kelimelik ipucu yazar — aynı olanlar silinir. Birlikte kazanın.',
  rules: [
    ['Amaç', 'İşbirlikçi bir oyun: birlikte olabildiğince çok kelimeyi bilmeye çalışırsınız. Her turda biri tahminci olur, diğerleri gizli kelimeyi görür.'],
    ['İpucu yazma', 'Tahminci hariç herkes kendi telefonuna TEK KELİMELİK bir ipucu yazar. Birbirinize göstermeden yazın!'],
    ['Eleme', 'Aynı ya da aynı kökten ipuçları (kedi / kediler) otomatik silinir. Gizli kelimeyi içeren ipuçları da geçersizdir. Tahminci hariç herkes listeyi kontrol eder, gerekirse elle düzeltir.'],
    ['Tahmin', 'Tahminci kalan ipuçlarını görür ve tek bir tahmin yapar ya da pas geçer.'],
    ['Puan', 'Doğru: +1 puan. Pas: sadece o kart gider. Yanlış: o kart ve desteden bir kart daha gider. Destedeki kart sayısı bitince oyun biter.'],
    ['İpucu', 'Eş anlamlı ya da yazım hatalı tahminlerde ipucu verenler “Doğru say” diyebilir.'],
    ['Sözlü mod', 'Uygulama sadece gizli kelimeyi tahminci dışındakilere gösterir. İpuçlarını kâğıda yazıp ya da sesli söyleyip kendi kurallarınızla oynarsınız; sonucu (Bildi / Pas / Yanlış) bir dokunuşla işaretlersiniz, puan ve kart takibi otomatik yapılır.'],
  ],
  schema: [
    { key: 'mode', type: 'select', label: 'Mod', options: [['uygulama', '📱 İpuçları telefona yazılır'], ['sozlu', '🗣️ Tamamen sözlü (sadece kelime)']], help: 'Sözlü: uygulama sadece kelimeyi verir; ipuçlarını kendiniz söylersiniz, sonucu işaretlersiniz' },
    { key: 'packs', type: 'packs', content: 'clue', label: 'Kelime paketleri' },
    { key: 'level', type: 'select', label: 'Zorluk', options: [['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor'], ['kolay+', 'Kolay+Orta'], ['karisik', 'Karışık']] },
    { key: 'cards', type: 'number', label: 'Kart sayısı', min: 5, max: 30 },
    { key: 'clueTime', type: 'select', label: 'İpucu süresi (sözlüde tur süresi)', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [90, '90 sn']] },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn']], show: (s) => s.mode !== 'sozlu' },
    { key: 'strict', type: 'toggle', label: 'Benzer ipuçlarını işaretle', help: 'Tek harf farklı ipuçlarını “benzer” diye gösterir', show: (s) => s.mode !== 'sozlu' },
    { key: 'swaps', type: 'number', label: 'Kelime değiştirme hakkı', min: 0, max: 5, help: 'Tur başına, ipucu verenler bilmediği kelimeyi değiştirebilir' },
  ],
  // tek telefonda ipucu yazma süresi işlemez; sözlü modda süre turun kendisidir
  localOff: (st) => (st.s.mode === 'sozlu' ? null : ['clueTime']),
  defaults: { mode: 'uygulama', packs: ['esya', 'hayvan', 'yemek', 'yer', 'meslek', 'oyun'], level: 'kolay+', cards: 13, clueTime: 0, guessTime: 0, strict: true, swaps: 1 },
  validate(s) {
    const d = buildDeck(s);
    if (d.length < 5) return 'Seçilen paketlerde yeterli kelime yok.';
    return null;
  },

  setup(players, s) {
    const pool = buildDeck(s);
    const st = {
      players: shuffle(players.map((p) => p.id)),
      names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      s: { ...s },
      pool,
      total: Math.min(s.cards, pool.length),
      cardNo: 0,
      lost: 0,
      score: 0,
      turn: -1,
      history: [],
    };
    nextCard(st);
    return st;
  },

  act(st, actor, a) {
    const me = actor;
    const giver = st.players.includes(me) && me !== st.guesser;
    switch (a.type) {
      case 'clue': {
        if (st.phase !== 'clues' || !giver) break;
        const text = String(a.text || '').trim().slice(0, 30);
        if (!text) break;
        st.clues[me] = { text };
        if (st.players.every((p) => p === st.guesser || st.clues[p])) {
          autoReview(st);
          st.phase = 'review';
          st.timer = null;
        }
        break;
      }
      case 'unclue':
        if (st.phase === 'clues' && giver) delete st.clues[me];
        break;
      case 'oral':
        // sözlü mod: ipucu verenler ya da moderatör sonucu işaretler
        if (st.phase !== 'oral' || !(giver || isAdmin(actor)) || !['ok', 'pass', 'wrong'].includes(a.res)) break;
        if (a.cardNo !== undefined && a.cardNo !== st.cardNo) break; // iki kişi aynı anda bastı: ikincisi sayılmaz
        st.guess = { text: '', ok: a.res === 'ok', pass: a.res === 'pass', override: null };
        score(st);
        st.lastOral = { word: st.word.w, res: a.res, guesser: st.names[st.guesser] };
        nextCard(st);
        break;
      case 'swap':
        if ((st.phase === 'clues' || st.phase === 'oral') && (giver || isAdmin(actor)) && st.swaps < st.s.swaps && (a.n === undefined || a.n === st.swaps)) {
          st.swaps++;
          st.word = drawCards('clue', st.pool ||= buildDeck(st.s))[0];
          st.clues = {};
        }
        break;
      case 'forceReview':
        if (isAdmin(actor) && st.phase === 'clues' && Object.keys(st.clues).length) {
          autoReview(st);
          st.phase = 'review';
          st.timer = null;
        }
        break;
      case 'toggle':
        if (st.phase === 'review' && (giver || isAdmin(actor)) && st.clues[a.pid]) {
          const c = st.clues[a.pid];
          c.status = c.status === 'out' ? 'ok' : 'out';
          c.why = c.status === 'out' ? 'elle elendi' : '';
        }
        break;
      case 'confirmReview':
        if (st.phase === 'review' && (giver || isAdmin(actor))) toGuess(st);
        break;
      case 'guess':
        if (st.phase === 'guess' && (me === st.guesser || isAdmin(actor))) judge(st, String(a.text || '').trim().slice(0, 40));
        break;
      case 'pass':
        if (st.phase === 'guess' && (me === st.guesser || isAdmin(actor))) judge(st, '');
        break;
      case 'override':
        if (st.phase === 'result' && (giver || isAdmin(actor)) && !st.guess.pass) st.guess.override = a.ok;
        break;
      case 'next':
        if (st.phase === 'result' && (st.players.includes(me) || isAdmin(actor))) {
          score(st);
          nextCard(st);
        }
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          const fresh = game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s);
          restart(st, fresh);
        }
        break;
    }
  },

  tick(st) {
    if (!st.timer || !st.timer.running || st.timer.deadline > Date.now()) return false;
    if (st.phase === 'clues') {
      autoReview(st);
      st.phase = 'review';
      st.timer = null;
      return true;
    }
    if (st.phase === 'guess') {
      judge(st, '');
      return true;
    }
    if (st.phase === 'oral') {
      // süre doldu: pas sayılır
      st.guess = { text: '', ok: false, pass: true, override: null };
      score(st);
      st.lastOral = { word: st.word.w, res: 'time', guesser: st.names[st.guesser] };
      nextCard(st);
      return true;
    }
    return false;
  },

  pending(st) {
    const N = st.names;
    if (st.phase === 'clues') return st.players.filter((p) => p !== st.guesser && !st.clues[p]).map((pid) => ({ pid, note: `${N[st.guesser]} bakmasın!` }));
    if (st.phase === 'review') {
      const r = st.players.find((p) => p !== st.guesser);
      return [{ pid: r, label: `${N[st.guesser]} HARİÇ herkes baksın`, note: 'İpuçlarını birlikte kontrol edin' }];
    }
    if (st.phase === 'guess') return [{ pid: st.guesser }];
    if (st.phase === 'oral') {
      const r = st.players.find((p) => p !== st.guesser);
      return [{ pid: r, label: `${N[st.guesser]} HARİÇ herkes baksın`, note: 'Kelimeyi görün, sonra sesli ipucu verin' }];
    }
    return [];
  },

  common(st) {
    const N = st.names;
    const remaining = Math.max(0, st.total - st.lost - st.cardNo);
    return {
      phase: st.phase,
      guesser: N[st.guesser],
      guesserId: st.guesser,
      cardNo: st.cardNo,
      total: st.total,
      remaining,
      score: st.score,
      lost: st.lost,
      timer: st.timer,
      submitted: Object.keys(st.clues).length,
      givers: st.players.length - 1,
      waiting: st.players.filter((p) => p !== st.guesser && !st.clues[p]).map((p) => N[p]),
      swapsLeft: st.s.swaps - (st.swaps || 0),
      swapsUsed: st.swaps || 0,
      mode: st.s.mode,
      lastOral: st.lastOral || null,
      // tahmin aşamasında ipuçları herkese açık
      visibleClues: ['guess', 'result'].includes(st.phase)
        ? Object.values(st.clues).filter((c) => c.status !== 'out').map((c) => c.text)
        : null,
      outCount: Object.values(st.clues).filter((c) => c.status === 'out').length,
      result: st.phase === 'result' ? {
        word: st.word.w, guess: st.guess.text, pass: st.guess.pass,
        ok: st.guess.override != null ? st.guess.override : st.guess.ok,
        overridden: st.guess.override != null,
        all: Object.entries(st.clues).map(([pid, c]) => ({ by: N[pid], text: c.text, out: c.status === 'out', why: c.why })),
      } : null,
      history: st.phase === 'end' ? st.history : null,
      rating: st.phase === 'end' ? rating(st.score, st.total) : null,
      players: st.players.map((id) => ({ id, name: N[id] })),
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    const amGuesser = pid === st.guesser;
    return {
      ...c,
      amGuesser,
      word: !amGuesser && st.phase !== 'end' ? st.word.w : null,
      level: !amGuesser ? st.word.lv : null,
      pack: !amGuesser ? st.word.pack : null,
      myClue: st.clues[pid] ? st.clues[pid].text : null,
      review: st.phase === 'review' && !amGuesser
        ? Object.entries(st.clues).map(([id, x]) => ({ pid: id, by: st.names[id], text: x.text, status: x.status, why: x.why, similar: x.similar || [] }))
        : null,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    const idx = st.players.indexOf(pid);
    st.players = st.players.filter((p) => p !== pid);
    if (idx >= 0 && idx <= st.turn) st.turn--;
    delete st.clues[pid];
    if (st.phase === 'end') return;
    if (st.guesser === pid) {
      if (st.phase === 'result') score(st); // cevap verilmişti: puanı kaybolmasın
      return nextCard(st);
    } // tahminci gitti: kart cezasız geçilir
    if (st.phase === 'clues' && Object.keys(st.clues).length && st.players.every((p) => p === st.guesser || st.clues[p])) {
      autoReview(st);
      st.phase = 'review';
      st.timer = null;
    }
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- Ekranlar ----------------

const ORAL_RES = { ok: '✅ Bildi', pass: '⏭️ Pas', wrong: '❌ Yanlış', time: '⏰ Süre doldu' };
function OralButtons({ v, act }) {
  const mark = (res) => act({ type: 'oral', res, cardNo: v.cardNo });
  return html`<div class="card stack">
    <button class="btn good block big" onClick=${() => mark('ok')}>✅ Bildi</button>
    <div class="row gap">
      <button class="btn ghost grow" onClick=${() => mark('pass')}>⏭️ Pas (sadece bu kart)</button>
      <button class="btn danger grow" onClick=${() => confirm('Yanlış tahmin: bu kart ve bir kart daha gidecek. Emin misin?') && mark('wrong')}>❌ Yanlış</button>
    </div>
  </div>`;
}
const LastOral = ({ v }) => (v.lastOral ? html`<small class="muted center">Önceki: “${v.lastOral.word}” — ${v.lastOral.guesser}: ${ORAL_RES[v.lastOral.res]}</small>` : null);

function Header({ v }) {
  return html`<div class="row between">
    <span class="tag">Kart ${Math.min(v.cardNo, v.total)}/${v.total}</span>
    <span class="tag good">✓ ${v.score}</span>
    <span class="tag">Kalan ${v.remaining}</span>
    ${v.timer && html`<${Timer} t=${v.timer} />`}
  </div>`;
}

function CluesBoard({ clues, big }) {
  if (!clues) return null;
  return html`<div class=${`clueboard ${big ? 'big' : ''}`}>
    ${clues.length ? clues.map((c) => html`<div class="cluecard">${trUpper(c)}</div>`) : html`<div class="muted">Geçerli ipucu kalmadı 😬</div>`}
  </div>`;
}

function ResultBox({ v, act, canJudge }) {
  const r = v.result;
  return html`<div class=${`result ${r.ok ? 'townwin' : 'spywin'}`}>
    <div class="result-emoji">${r.ok ? '🎉' : r.pass ? '🤷' : '❌'}</div>
    <h2>${r.ok ? 'Doğru!' : r.pass ? 'Pas geçildi' : 'Yanlış'}</h2>
    <p>Kelime: <b>${[trUpper(r.word)]}</b>${!r.pass && html` · Tahmin: <b>${[r.guess]}</b>`}</p>
    ${!r.ok && !r.pass && html`<p class="muted">Yanlış tahmin: desteden bir kart daha gidecek.</p>`}
  </div>
  <div class="card"><h3>Tüm ipuçları</h3>
    ${r.all.map((c) => html`<div class=${`kv ${c.out ? 'struck' : ''}`}><span>${c.by}</span><b>${[c.text]}</b>${c.out && html`<small class="muted">${c.why}</small>`}</div>`)}
  </div>
  ${canJudge && !r.pass && html`<div class="row gap">
    ${r.ok
      ? html`<button class="btn ghost grow" onClick=${() => act({ type: 'override', ok: false })}>Aslında yanlış say</button>`
      : html`<button class="btn ghost grow" onClick=${() => act({ type: 'override', ok: true })}>✓ Doğru say (eş anlamlı / yazım)</button>`}
  </div>`}
  <button class="btn primary block" onClick=${() => act({ type: 'next' })}>Sonraki kart →</button>`;
}

function EndBox({ v, act, admin }) {
  return html`<div class="result townwin">
    <div class="result-emoji">🏁</div>
    <h2>${v.score} / ${v.total}</h2>
    <p>${v.rating}</p>
  </div>
  <div class="card"><h3>Kartlar</h3>
    ${v.history.map((h) => html`<div class="kv"><span>${h.ok ? '✅' : h.pass ? '⏭️' : '❌'} ${[h.word]}</span><small class="muted">${h.guesser}${h.guess ? ` → ${h.guess}` : ''}</small></div>`)}
  </div>
  ${admin && html`<button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button>`}`;
}

function PlayerScreen({ v, act }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const ph = v.phase;
  // süre bitiyorsa yazılmış ipucu/tahmin kaybolmasın
  useAutoSubmit(v.timer, () => {
    const t = text.trim();
    if (ph === 'clues' && !v.amGuesser && !v.myClue && t && !/\s/.test(t)) act({ type: 'clue', text: t });
    if (ph === 'guess' && v.amGuesser && t) act({ type: 'guess', text: t });
  });
  // yeni aşamada önceki yarım metin kalmasın
  useEffect(() => { setText(''); setErr(''); }, [ph, v.cardNo]);
  if (ph === 'end') return html`<div class="stack"><${EndBox} v=${v} act=${act} /></div>`;

  const submit = (e) => {
    e && e.preventDefault();
    const t = text.trim();
    if (!t) return;
    if (/\s/.test(t)) return setErr('Sadece TEK kelime yazabilirsin.');
    act({ type: ph === 'guess' ? 'guess' : 'clue', text: t });
    setText('');
    setErr('');
  };

  return html`<div class="stack">
    <${Header} v=${v} />
    ${v.amGuesser
      ? html`<div class="card center guesser">
          <div class="role-emoji">🤔</div>
          <h2>Bu tur tahminci SENSİN</h2>
          ${ph === 'clues' && html`<p>Diğerleri ipucu yazıyor… (${v.submitted}/${v.givers})</p><p class="muted">Ekranlara bakma!</p>`}
          ${ph === 'review' && html`<p>İpuçları kontrol ediliyor…</p>`}
          ${ph === 'oral' && html`<p>Arkadaşların sesli ipucu veriyor — dinle ve tahmin et! 🗣️</p>`}
        </div>`
      : ph !== 'result' && html`<div class="card center secret">
          <div class="role-sub">Gizli kelime · ${v.guesser} tahmin edecek</div>
          <div class="word">${trUpper(v.word)}</div>
          <small class="muted">${v.pack} · ${v.level}</small>
        </div>`}

    ${ph === 'clues' && !v.amGuesser && (v.myClue
      ? html`<div class="card center"><p>İpucun: <b class="big-txt">${v.myClue}</b></p>
          <button class="btn xs ghost" onClick=${() => act({ type: 'unclue' })}>Değiştir</button>
          <p class="muted">Bekleniyor: ${v.waiting.join(', ') || '—'}</p></div>`
      : html`<form class="card" onSubmit=${submit}>
          <label>Tek kelimelik ipucun</label>
          <input class="big-input" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30" value=${text} onInput=${(e) => { setText(e.target.value); setErr(''); }} placeholder="ör. miyav" />
          ${err && html`<div class="err">${err}</div>`}
          <button class="btn primary block" type="submit">Gönder</button>
          ${v.swapsLeft > 0 && html`<button type="button" class="btn ghost block" onClick=${() => confirm('Bu kelimeyi değiştirmek istiyor musun? Yazılan ipuçları silinir.') && act({ type: 'swap', n: v.swapsUsed })}>🔄 Kelimeyi değiştir (${v.swapsLeft} hak)</button>`}
        </form>`)}

    ${ph === 'review' && v.review && html`<div class="card">
      <h3>İpuçlarını kontrol edin</h3>
      <p class="muted">Kırmızılar elenecek. Dokunarak değiştirebilirsiniz.</p>
      ${v.review.map((c) => html`<button class=${`review-item ${c.status}`} onClick=${() => act({ type: 'toggle', pid: c.pid })}>
          <b>${[c.text]}</b><span>${c.by}</span>
          ${c.why && html`<small>${c.why}</small>`}
          ${c.similar.length > 0 && c.status !== 'out' && html`<small class="warn">⚠ benzer: ${c.similar.join(', ')}</small>`}
        </button>`)}
      <button class="btn primary block" onClick=${() => act({ type: 'confirmReview' })}>Onayla → tahminciye göster</button>
    </div>`}

    ${ph === 'guess' && html`
      <${CluesBoard} clues=${v.visibleClues} />
      ${v.amGuesser
        ? html`<form class="card" onSubmit=${submit}>
            <label>Tahminin</label>
            <input class="big-input" autocomplete="off" maxlength="40" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="tahminini yaz" />
            <button class="btn primary block" type="submit">Tahmin et</button>
            <button type="button" class="btn ghost block" onClick=${() => confirm('Pas geçilsin mi? (Sadece bu kart gider)') && act({ type: 'pass' })}>Pas geç</button>
          </form>`
        : html`<${Banner}>${v.guesser} tahmin ediyor… Sessiz olun 🤫<//>`}`}

    ${ph === 'oral' && !v.amGuesser && html`<${OralButtons} v=${v} act=${act} />
      ${v.swapsLeft > 0 && html`<button class="btn ghost block" onClick=${() => act({ type: 'swap', n: v.swapsUsed })}>🔄 Kelimeyi değiştir (${v.swapsLeft} hak)</button>`}`}
    ${ph === 'oral' && html`<${LastOral} v=${v} />`}
    ${ph === 'result' && html`<${ResultBox} v=${v} act=${act} canJudge=${!v.amGuesser} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${EndBox} v=${v} act=${act} admin /></div>`;
  return html`<div class="stack">
    <${Header} v=${v} />
    <div class="card center">
      <div class="role-sub">Tahminci</div>
      <h2>🤔 ${v.guesser}</h2>
      ${ph === 'clues' && html`<p>İpuçları yazılıyor: <b>${v.submitted}/${v.givers}</b></p>
        ${v.waiting.length > 0 && html`<p class="muted">Bekleniyor: ${v.waiting.join(', ')}</p>`}
        ${!local && v.submitted > 0 && html`<button class="btn xs ghost" onClick=${() => confirm('Yazanlarla devam edilsin mi?') && act({ type: 'forceReview' })}>Yazmayanları bekleme</button>`}`}
      ${ph === 'review' && html`<p>İpucu verenler listeyi kontrol ediyor…</p>
        ${!local && html`<button class="btn xs ghost" onClick=${() => act({ type: 'confirmReview' })}>Kontrolü bekleme, onayla</button>`}`}
      ${ph === 'oral' && html`<p>🗣️ Sesli ipucu verin! ${local ? 'Kelimeyi görmek için telefonu tahminci dışındakiler alsın.' : 'Kelime tahminci dışındakilerin telefonunda.'}</p>
        ${!local && html`<div class="row gap center wrap">
          <button class="btn good" onClick=${() => act({ type: 'oral', res: 'ok', cardNo: v.cardNo })}>✅ Bildi</button>
          <button class="btn ghost" onClick=${() => act({ type: 'oral', res: 'pass', cardNo: v.cardNo })}>⏭️ Pas</button>
          <button class="btn danger" onClick=${() => confirm('Yanlış sayılsın mı?') && act({ type: 'oral', res: 'wrong', cardNo: v.cardNo })}>❌ Yanlış</button></div>`}
        <${LastOral} v=${v} />`}
      ${ph === 'guess' && html`<p>${v.outCount > 0 ? `${v.outCount} ipucu elendi. ` : ''}Tahmin bekleniyor…</p>
        ${!local && html`<button class="btn xs ghost" onClick=${() => confirm('Tahminci yerine pas geçilsin mi?') && act({ type: 'pass' })}>Tahminci adına pas geç</button>`}`}
    </div>
    ${ph === 'guess' && html`<${CluesBoard} clues=${v.visibleClues} big />`}
    ${ph === 'result' && html`<${ResultBox} v=${v} act=${act} canJudge />`}
  </div>`;
}
