// TAHMİN BORSASI — Ekrandaki oyunun/filmin çıkış yılını, fiyatını, Steam/Metacritic ya da IMDb puanını tahmin et; emin olduğun kadar yatır.
import { html, useState, useEffect, useRef } from '../lib.js';
import { pick } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, DoneList, LookUp, champion, useAutoSubmit } from './common.js';
import { stockImage } from '../content/stock.js';

const KINDS = {
  year: { q: 'Bu oyun Steam’de hangi YIL çıktı?', unit: '', fmt: (v) => String(v), tiers: [0, 1, 3] },
  price: { q: 'Steam’deki normal FİYATI kaç dolar? (indirimsiz)', unit: '$', fmt: (v) => (v === 0 ? 'Ücretsiz' : `$${(+v).toFixed(2)}`), tiers: [0.5, 3, 8] },
  score: { q: 'Steam’deki OLUMLU İNCELEME oranı yüzde kaç?', unit: '%', fmt: (v) => `%${v}`, tiers: [1, 4, 10] },
  meta: { q: 'METACRITIC eleştirmen puanı kaç? (100 üzerinden)', unit: '', fmt: (v) => `${v}/100`, tiers: [1, 3, 8] },
  imdb: { q: 'Bu filmin IMDb puanı kaç? (10 üzerinden)', unit: '', fmt: (v) => (+v).toFixed(1), tiers: [0.05, 0.3, 0.7] },
};
const GAME_KINDS = ['year', 'price', 'score', 'meta'];
const FILM_KINDS = ['year', 'imdb'];
// seçilen soru türüne uyan öğeler (film/oyun)
// IMDb seçiliyken oyun listeleri, oyuna özel sorularda (fiyat/Steam %/Metacritic) film listeleri kapanır
const packFits = (kind, p) => !p.items?.length || p.items.some(fitsKind(kind));
const fitsKind = (kind) => (it) => (kind === 'imdb' ? it.film : ['price', 'score', 'meta'].includes(kind) ? !it.film && (kind !== 'meta' || it.meta) : true);
const questionOf = (st) => (st.kind === 'year' && st.item.film ? 'Bu film hangi YIL vizyona girdi?' : KINDS[st.kind].q);
const TIER = [
  { name: 'Tam isabet!', icon: '🎯', mult: 2 },
  { name: 'Çok yakın', icon: '📈', mult: 1 },
  { name: 'Fena değil', icon: '➖', mult: 0 },
  { name: 'Battın', icon: '📉', mult: -1 },
];
const tierOf = (kind, diff) => {
  const t = KINDS[kind].tiers;
  return diff <= t[0] ? 0 : diff <= t[1] ? 1 : diff <= t[2] ? 2 : 3;
};

function newRound(st) {
  st.round++;
  st.item = drawFrom(st);
  const base = st.item.film ? FILM_KINDS : GAME_KINDS;
  const kinds = st.s.kind === 'mix' ? base : base.filter((k) => k === st.s.kind);
  // Metacritic puanı olmayan oyunda başka bir soru sorulur
  const ok = kinds.filter((k) => k !== 'meta' || st.item.meta);
  st.kind = ok.length ? pick(ok) : st.item.film ? pick(FILM_KINDS) : pick(['year', 'price', 'score']);
  st.guesses = {};
  st.result = null;
  st.bailout = [];
  for (const p of st.players) if (st.coins[p] < 100) {
    st.coins[p] = Math.max(st.coins[p], 0) + 200;
    st.bailout.push(p);
  }
  st.phase = 'guess';
  st.timer = timerFor(st.s.guessTime);
}

function settle(st) {
  const actual = st.item[st.kind];
  const rows = [];
  // iki fark da aynı yuvarlamayla hesaplanmalı, yoksa en yakın tahmin bulunamaz
  const off = (g) => Math.round(Math.abs(g.val - actual) * 100) / 100;
  const best = Math.min(Infinity, ...Object.values(st.guesses).map(off));
  for (const p of st.players) {
    const g = st.guesses[p];
    if (!g) {
      rows.push({ id: p, name: st.names[p], val: null, diff: null, tier: null, stake: 0, gain: 0 });
      continue;
    }
    const diff = off(g);
    const tier = tierOf(st.kind, diff);
    let gain = g.stake * TIER[tier].mult;
    if (diff === best) gain += 100;
    st.coins[p] = Math.max(0, st.coins[p] + gain);
    rows.push({ id: p, name: st.names[p], val: g.val, diff, tier, stake: g.stake, gain, best: diff === best });
  }
  rows.sort((a, b) => (a.diff == null) - (b.diff == null) || a.diff - b.diff);
  const vals = Object.values(st.guesses).map((g) => g.val);
  st.result = { actual, rows, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  st.phase = 'reveal';
  st.timer = null;
}

const game = {
  id: 'stock',
  name: 'Tahmin Borsası',
  emoji: '📈',
  color: '#66c0f4',
  min: 2,
  max: 16,
  tagline: 'Oyunun ya da filmin yılını, fiyatını, Steam/IMDb puanını tahmin et — emin olduğun turda büyük oyna.',
  rules: [
    ['Tur', 'Ekranda bir Steam oyunu ya da film çıkar. Oyunlarda soru: çıkış yılı, normal fiyatı, olumlu inceleme yüzdesi ya da Metacritic puanı. Filmlerde: vizyon yılı ya da IMDb puanı.'],
    ['Tahmin + yatırım', 'Herkes telefonundan tahminini girer ve ne kadar emin olduğuna göre jeton yatırır: 100, 250, 500 ya da hepsi.'],
    ['Ödeme', '🎯 Tam isabet: yatırdığının 2 katını kazanırsın. 📈 Çok yakın: 1 katı. ➖ Fena değil: paran geri. 📉 Uzak: yatırdığını kaybedersin. Tura en yakın tahmin yapan(lar) ek +100 alır.'],
    ['Yakınlık', 'Yıl: tam / ±1 / ±3 · Fiyat: ±0,5$ / ±3$ / ±8$ · Steam %: ±1 / ±4 / ±10 · Metacritic: ±1 / ±3 / ±8 · IMDb: tam / ±0,3 / ±0,7'],
    ['Metacritic', 'Eleştirmenlerin verdiği puan (100 üzerinden). Metacritic puanı olmayan oyunlarda bu soru sorulmaz.'],
    ['İflas', 'Jetonu 100’ün altına düşen oyuncuya tur başında 200 jetonluk “kurtarma paketi” verilir. Oyun sonunda en zengin yatırımcı kazanır.'],
    ['Not', 'Fiyat, inceleme oranı ve IMDb puanları zamanla değişir; hazır listedeki değerler yaklaşıktır. Kendi listelerini “Oyun setlerim”den ekleyebilirsin.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'stock', label: 'Oyun & film listeleri', disabled: (s) => (p) => !packFits(s.kind, p) },
    { key: 'kind', type: 'select', label: 'Soru türü', options: [['mix', 'Karışık'], ['year', 'Çıkış yılı'], ['price', 'Fiyat'], ['score', 'Steam inceleme %'], ['meta', 'Metacritic'], ['imdb', 'IMDb puanı']] },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 3, max: 25 },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn']] },
    { key: 'startCoins', type: 'select', label: 'Başlangıç jetonu', options: [[500, '500'], [1000, '1000'], [2000, '2000']] },
  ],
  localOff: ['guessTime'],
  defaults: { packs: ['populer', 'indie', 'kum', 'parti', 'f-efsane', 'f-gise'], kind: 'mix', rounds: 8, guessTime: 45, startCoins: 1000 },
  validate(s) {
    const pool = poolFrom('stock', s.packs).filter(fitsKind(s.kind));
    return pool.length < 3 ? (s.kind === 'imdb' ? 'IMDb sorusu için en az bir film listesi seç.' : 'Seçili listelerde bu soru türüne uygun yeterli oyun/film yok.') : null;
  },
  setup(players, s, ctx) {
    const st = {
      players: players.map((p) => p.id), names: names(players), s: { ...s },
      pool: poolFrom('stock', s.packs).filter(fitsKind(s.kind)), ctype: 'stock', coins: Object.fromEntries(players.map((p) => [p.id, +s.startCoins])), round: 0,
    };
    if (ctx && ctx.mode === 'local') st.s.guessTime = 0;
    newRound(st);
    return st;
  },
  pending(st) {
    return st.phase === 'guess' ? st.players.filter((p) => !st.guesses[p]).map((pid) => ({ pid, note: 'Gizlice tahmin et ve yatır' })) : [];
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'guess': {
        if (st.phase !== 'guess' || !inGame) break;
        let val = +a.val;
        if (isNaN(val)) break;
        if (st.kind === 'year') val = Math.round(Math.max(st.item.film ? 1900 : 1970, Math.min(2030, val)));
        if (st.kind === 'score' || st.kind === 'meta') val = Math.round(Math.max(0, Math.min(100, val)));
        if (st.kind === 'price') val = Math.round(Math.max(0, Math.min(200, val)) * 100) / 100;
        if (st.kind === 'imdb') val = Math.round(Math.max(1, Math.min(10, val)) * 10) / 10;
        const stake = a.stake === 'all' ? st.coins[me] : Math.min(st.coins[me], Math.max(0, +a.stake || 0));
        st.guesses[me] = { val, stake, all: a.stake === 'all' };
        if (st.players.every((p) => st.guesses[p])) settle(st);
        break;
      }
      case 'unguess':
        if (st.phase === 'guess' && inGame) delete st.guesses[me];
        break;
      case 'skip':
        if (isAdmin(actor) && st.phase === 'guess') settle(st);
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'reveal') break;
        if (st.round >= st.s.rounds) st.phase = 'end';
        else newRound(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          st.coins = Object.fromEntries(st.players.map((p) => [p, +st.s.startCoins]));
          st.round = 0;
          newRound(st);
        }
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'guess') {
      settle(st);
      return true;
    }
    return false;
  },
  common(st) {
    const K = KINDS[st.kind];
    return {
      phase: st.phase, round: st.round, rounds: st.s.rounds, timer: st.timer,
      game: { name: st.item.name, img: stockImage(st.item.img), film: !!st.item.film },
      kind: st.kind, q: questionOf(st),
      players: st.players.map((id) => ({ id, name: st.names[id] })),
      done: Object.fromEntries(Object.keys(st.guesses).map((p) => [p, true])),
      result: st.result && {
        actual: K.fmt(st.result.actual),
        avg: st.result.avg == null ? null : K.fmt(st.kind === 'price' ? Math.round(st.result.avg * 100) / 100 : st.kind === 'imdb' ? Math.round(st.result.avg * 10) / 10 : Math.round(st.result.avg)),
        rows: st.result.rows.map((r) => ({ ...r, valT: r.val == null ? '—' : K.fmt(r.val), tierT: r.tier == null ? 'tahmin yok' : `${TIER[r.tier].icon} ${TIER[r.tier].name}` })),
      },
      wallet: st.players.map((p) => ({ id: p, name: st.names[p], score: st.coins[p] })).sort((a, b) => b.score - a.score),
      bailout: (st.bailout || []).map((p) => st.names[p]),
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    // biçimlendirilmiş satır (tahmin metni + isabet etiketi) kullanılmalı
    return { ...c, me: pid, coins: st.coins[pid], my: st.guesses[pid] || null, myRow: c.result ? c.result.rows.find((r) => r.id === pid) : null };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    delete st.guesses[pid];
    if (st.phase === 'guess' && st.players.every((p) => st.guesses[p])) settle(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

const fmtVal = (kind, val) => (kind === 'price' ? (+val === 0 ? 'Ücretsiz' : `$${(+val).toFixed(2)}`) : kind === 'score' ? `%${val}` : kind === 'meta' ? `${val}/100` : kind === 'imdb' ? `⭐ ${(+val).toFixed(1)}` : val);

function Session({ v }) {
  return html`<div class="card"><h3>📊 Seans sonucu</h3>
    <div class="stock-rows">${v.result.rows.map((r) => html`<div class=${`stock-row ${r.gain > 0 ? 'gain' : r.gain < 0 ? 'loss' : ''} ${r.id === v.me ? 'me' : ''}`}>
      <span class="sname">${r.best ? '👑 ' : ''}${r.name}</span><span>${r.valT}</span><span>${r.tierT}</span><span class="muted">🪙${r.stake}</span><b>${r.gain >= 0 ? '+' : ''}${r.gain}</b>
    </div>`)}</div></div>`;
}

function GameCard({ v, big }) {
  const [err, setErr] = useState(false);
  useEffect(() => setErr(false), [v.game.img]); // yeni turda görsel yeniden denensin
  const img = !err && v.game.img;
  return html`<div class=${`card stock-card ${big ? 'big' : ''}`}>
    ${img && v.game.film
      ? html`<div class="stock-poster" style=${`--poster:url("${img}")`}><img src=${img} alt="" onError=${() => setErr(true)} /></div>`
      : img ? html`<img src=${img} alt="" onError=${() => setErr(true)} />`
      : html`<div class="stock-noimg">${v.game.film ? '🎬' : '🎮'}</div>`}
    <div class="stock-name">${v.game.name}</div>
  </div>`;
}

// girilebilecek en küçük/en büyük değer (oyun kurallarıyla aynı)
const LIMIT = { year: [1970, 2030], score: [0, 100], meta: [0, 100], imdb: [1, 10], price: [0, 200] };
function GuessInput({ v, act }) {
  const def = v.kind === 'year' ? (v.game.film ? 2005 : 2015) : v.kind === 'score' ? 80 : v.kind === 'meta' ? 75 : v.kind === 'imdb' ? 7 : 19.99;
  const [val, setRaw] = useState(def);
  const touched = useRef(false);
  const setVal = (x) => { touched.current = true; setRaw(x); };
  const [stake, setStake] = useState(v.coins >= 250 ? 250 : v.coins >= 100 ? 100 : 'all');
  // süre biterken dokunulmuş tahmin kaybolmasın (hiç dokunulmadıysa yatırım yapılmaz)
  useAutoSubmit(v.timer, () => touched.current && act({ type: 'guess', val, stake }));
  const fmt = fmtVal(v.kind, val);
  const [lo, hi] = v.kind === 'year' && v.game.film ? [1900, 2030] : LIMIT[v.kind];
  const step = (d) => setVal(Math.max(lo, Math.min(hi, Math.round((+val + d) * 100) / 100)));
  return html`<div class="card stack">
    <div class="guess-val">${fmt}</div>
    ${v.kind === 'year' && html`<div class="row gap center">
      <button class="btn" onClick=${() => step(-10)}>−10</button><button class="btn" onClick=${() => step(-1)}>−1</button>
      <button class="btn" onClick=${() => step(1)}>+1</button><button class="btn" onClick=${() => step(10)}>+10</button></div>`}
    ${(v.kind === 'score' || v.kind === 'meta') && html`<input type="range" aria-label="Tahminin" aria-valuetext=${fmt} min="0" max="100" value=${val} onInput=${(e) => setVal(+e.target.value)} />
      <div class="row gap center"><button class="btn" onClick=${() => step(-1)}>−1</button><button class="btn" onClick=${() => step(1)}>+1</button></div>`}
    ${v.kind === 'imdb' && html`<input type="range" aria-label="Tahminin" aria-valuetext=${fmt} min="1" max="10" step="0.1" value=${val} onInput=${(e) => setVal(+e.target.value)} />
      <div class="row gap center"><button class="btn" onClick=${() => step(-0.5)}>−0,5</button><button class="btn" onClick=${() => step(-0.1)}>−0,1</button><button class="btn" onClick=${() => step(0.1)}>+0,1</button><button class="btn" onClick=${() => step(0.5)}>+0,5</button></div>`}
    ${v.kind === 'price' && html`<input type="range" aria-label="Tahminin" aria-valuetext=${fmt} min="0" max=${Math.max(70, val)} step="0.5" value=${val} onInput=${(e) => setVal(+e.target.value)} />
      <div class="row gap center"><button class="btn" onClick=${() => step(-5)}>−5</button><button class="btn" onClick=${() => step(-1)}>−1</button><button class="btn" onClick=${() => step(1)}>+1</button><button class="btn" onClick=${() => step(5)}>+5</button></div>
      <div class="row gap center wrap">${[0, 4.99, 9.99, 14.99, 19.99, 29.99, 39.99, 59.99, 69.99].map((p) => html`<button class=${`chip ${val == p ? 'on' : ''}`} onClick=${() => setVal(p)}>${p ? '$' + p : 'Ücretsiz'}</button>`)}</div>`}
    <label>Ne kadar eminsin? (Jetonun: ${v.coins})</label>
    <div class="seg">
      ${[100, 250, 500].map((n) => html`<button class=${stake === n ? 'on' : ''} disabled=${n > v.coins} onClick=${() => setStake(n)}>${n}</button>`)}
      <button class=${stake === 'all' ? 'on' : ''} onClick=${() => setStake('all')}>Hepsi 🔥</button>
    </div>
    <button class="btn primary block big" onClick=${() => act({ type: 'guess', val, stake })}>Yatır: ${fmt}</button>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><div class="card center"><p>Final portföyün</p><div class="guess-val">🪙 ${v.coins}</div></div><${Wallet} v=${v} /></div>`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span><span class="tag">🪙 ${v.coins}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    <${GameCard} v=${v} />
    <div class="card center"><b>${v.q}</b></div>
    ${ph === 'guess' && (v.my
      ? html`<div class="card center"><p>Tahminin kaydedildi ✓</p><div class="guess-val">${fmtVal(v.kind, v.my.val)}</div>
          <p>Yatırım: 🪙 ${v.my.stake}${v.my.all ? ' (hepsi!)' : ''}</p>
          <button class="btn xs ghost" onClick=${() => act({ type: 'unguess' })}>Değiştir</button></div>`
      : html`<${GuessInput} v=${v} act=${act} key=${v.round} />`)}
    ${ph === 'reveal' && v.myRow && html`<div class=${`card center ${v.myRow.gain >= 0 ? 'gain' : 'loss'}`}>
      <p>Doğru: <b>${v.result.actual}</b> · Senin: <b>${v.myRow.valT}</b></p>
      <div class="guess-val">${v.myRow.gain >= 0 ? '+' : ''}${v.myRow.gain}</div><p>${v.myRow.tierT}${v.myRow.best ? ' · 👑 en yakın' : ''}</p></div>`}
    ${ph === 'reveal' && html`<${Session} v=${v} /><${Wallet} v=${v} />`}
  </div>`;
}

function Wallet({ v, title = '💼 Portföyler' }) {
  return html`<div class="card podium"><h3>${title}</h3>
    ${v.wallet.map((p, i) => html`<div class=${`pod-row ${i === 0 ? 'lead' : ''}`}><span class="rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="sname">${p.name}</span><b>🪙 ${p.score}</b></div>`)}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">💰</div><h2>${champion(v.wallet, (n) => `${n} borsanın kurdu!`)}</h2><p>🪙 ${v.wallet[0].score} jeton</p></div>
      <${Wallet} v=${v} title="Final portföyler" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${v.bailout.length > 0 && ph === 'guess' && html`<span class="tag hot">💸 Kurtarma paketi: ${v.bailout.join(', ')}</span>`}</div>
    <div class="stock-layout">
      <${GameCard} v=${v} big />
      <div class="stack">
        <div class="card question big"><div class="qtext">${v.q}</div></div>
        ${ph === 'guess' && html`${v.timer && html`<${Timer} t=${v.timer} big />`}
          <${DoneList} players=${v.players} done=${v.done} />
          ${local ? html`<${Banner}>Telefon sırayla dolaşsın, herkes gizlice tahmin etsin.<//>` : html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Piyasayı kapat</button>`}`}
        ${ph === 'reveal' && html`<div class="card center"><small class="muted">Doğru cevap</small><div class="guess-val huge">${v.result.actual}</div>
          ${v.result.avg != null && html`<small class="muted">Piyasa ortalaması: ${v.result.avg}</small>`}</div>`}
      </div>
    </div>
    ${ph === 'reveal' && html`<${Session} v=${v} />
      <${Wallet} v=${v} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki oyun →'}</button>`}
  </div>`;
}
