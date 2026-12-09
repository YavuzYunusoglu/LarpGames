// STEAM BORSASI — Ekrandaki oyunun çıkış yılını, fiyatını ya da inceleme puanını tahmin et; emin olduğun kadar yatır.
import { html, useState } from '../lib.js';
import { pick } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, DoneList, LookUp } from './common.js';
import { stockImage } from '../content/stock.js';

const KINDS = {
  year: { q: 'Bu oyun Steam’de hangi YIL çıktı?', unit: '', fmt: (v) => String(v), tiers: [0, 1, 3] },
  price: { q: 'Steam’deki normal FİYATI kaç dolar? (indirimsiz)', unit: '$', fmt: (v) => (v === 0 ? 'Ücretsiz' : `$${(+v).toFixed(2)}`), tiers: [0.5, 3, 8] },
  score: { q: 'Steam’deki OLUMLU İNCELEME oranı yüzde kaç?', unit: '%', fmt: (v) => `%${v}`, tiers: [1, 4, 10] },
};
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
  st.kind = st.s.kind === 'mix' ? pick(['year', 'price', 'score']) : st.s.kind;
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
  let best = Infinity;
  for (const [p, g] of Object.entries(st.guesses)) best = Math.min(best, Math.abs(g.val - actual));
  for (const p of st.players) {
    const g = st.guesses[p];
    if (!g) {
      rows.push({ id: p, name: st.names[p], val: null, diff: null, tier: null, stake: 0, gain: 0 });
      continue;
    }
    const diff = Math.round(Math.abs(g.val - actual) * 100) / 100;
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
  name: 'Steam Borsası',
  emoji: '📈',
  color: '#66c0f4',
  screen: true,
  min: 2,
  max: 16,
  tagline: 'Oyunun yılını, fiyatını ya da puanını tahmin et — emin olduğun turda büyük oyna.',
  rules: [
    ['Tur', 'Ekranda bir Steam oyunu çıkar. Soru: çıkış yılı, normal fiyatı ya da olumlu inceleme yüzdesi.'],
    ['Tahmin + yatırım', 'Herkes telefonundan tahminini girer ve ne kadar emin olduğuna göre jeton yatırır: 100, 250, 500 ya da hepsi.'],
    ['Ödeme', '🎯 Tam isabet: yatırdığının 2 katını kazanırsın. 📈 Çok yakın: 1 katı. ➖ Fena değil: paran geri. 📉 Uzak: yatırdığını kaybedersin. Tura en yakın tahmin yapan(lar) ek +100 alır.'],
    ['Yakınlık', 'Yıl: tam / ±1 / ±3 · Fiyat: ±0,5$ / ±3$ / ±8$ · Puan: ±1 / ±4 / ±10'],
    ['İflas', 'Jetonu 100’ün altına düşen oyuncuya tur başında 200 jetonluk “kurtarma paketi” verilir. Oyun sonunda en zengin yatırımcı kazanır.'],
    ['Not', 'Fiyat ve inceleme oranları zamanla değişir; hazır listedeki değerler yaklaşıktır. Kendi listelerini “Oyun setlerim”den ekleyebilirsin.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'stock', label: 'Oyun listeleri' },
    { key: 'kind', type: 'select', label: 'Soru türü', options: [['mix', 'Karışık'], ['year', 'Çıkış yılı'], ['price', 'Fiyat'], ['score', 'İnceleme %']] },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 3, max: 25 },
    { key: 'guessTime', type: 'select', label: 'Tahmin süresi', options: [[0, 'Sınırsız'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn']] },
    { key: 'startCoins', type: 'select', label: 'Başlangıç jetonu', options: [[500, '500'], [1000, '1000'], [2000, '2000']] },
  ],
  defaults: { packs: ['populer', 'indie', 'kum', 'parti'], kind: 'mix', rounds: 8, guessTime: 45, startCoins: 1000 },
  validate(s) {
    return poolFrom('stock', s.packs).length < 3 ? 'Seçili listelerde yeterli oyun yok.' : null;
  },
  setup(players, s) {
    const st = {
      players: players.map((p) => p.id), names: names(players), s: { ...s },
      pool: poolFrom('stock', s.packs), coins: Object.fromEntries(players.map((p) => [p.id, +s.startCoins])), round: 0,
    };
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'guess': {
        if (st.phase !== 'guess' || !inGame) break;
        let val = +a.val;
        if (isNaN(val)) break;
        if (st.kind === 'year') val = Math.round(Math.max(1980, Math.min(2030, val)));
        if (st.kind === 'score') val = Math.round(Math.max(0, Math.min(100, val)));
        if (st.kind === 'price') val = Math.round(Math.max(0, Math.min(200, val)) * 100) / 100;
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
      game: { name: st.item.name, img: stockImage(st.item.img) },
      kind: st.kind, q: K.q,
      players: st.players.map((id) => ({ id, name: st.names[id] })),
      done: Object.fromEntries(Object.keys(st.guesses).map((p) => [p, true])),
      result: st.result && {
        actual: K.fmt(st.result.actual),
        avg: st.result.avg == null ? null : K.fmt(st.kind === 'price' ? Math.round(st.result.avg * 100) / 100 : Math.round(st.result.avg)),
        rows: st.result.rows.map((r) => ({ ...r, valT: r.val == null ? '—' : K.fmt(r.val), tierT: r.tier == null ? 'tahmin yok' : `${TIER[r.tier].icon} ${TIER[r.tier].name}` })),
      },
      wallet: st.players.map((p) => ({ id: p, name: st.names[p], score: st.coins[p] })).sort((a, b) => b.score - a.score),
      bailout: (st.bailout || []).map((p) => st.names[p]),
    };
  },
  playerView(st, pid) {
    return { ...game.common(st), coins: st.coins[pid], my: st.guesses[pid] || null, myRow: st.result ? st.result.rows.find((r) => r.id === pid) : null };
  },
  tableView(st) {
    return game.common(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

function GameCard({ v, big }) {
  const [err, setErr] = useState(false);
  return html`<div class=${`card stock-card ${big ? 'big' : ''}`}>
    ${!err && v.game.img ? html`<img src=${v.game.img} alt="" onError=${() => setErr(true)} />` : html`<div class="stock-noimg">🎮</div>`}
    <div class="stock-name">${v.game.name}</div>
  </div>`;
}

function GuessInput({ v, act }) {
  const def = v.kind === 'year' ? 2015 : v.kind === 'score' ? 80 : 19.99;
  const [val, setVal] = useState(def);
  const [stake, setStake] = useState(Math.min(250, v.coins));
  const fmt = v.kind === 'price' ? (val == 0 ? 'Ücretsiz' : `$${(+val).toFixed(2)}`) : v.kind === 'score' ? `%${val}` : val;
  const step = (d) => setVal((x) => Math.round((+x + d) * 100) / 100);
  return html`<div class="card stack">
    <div class="guess-val">${fmt}</div>
    ${v.kind === 'year' && html`<div class="row gap center">
      <button class="btn" onClick=${() => step(-10)}>−10</button><button class="btn" onClick=${() => step(-1)}>−1</button>
      <button class="btn" onClick=${() => step(1)}>+1</button><button class="btn" onClick=${() => step(10)}>+10</button></div>`}
    ${v.kind === 'score' && html`<input type="range" min="0" max="100" value=${val} onInput=${(e) => setVal(+e.target.value)} />
      <div class="row gap center"><button class="btn" onClick=${() => step(-1)}>−1</button><button class="btn" onClick=${() => step(1)}>+1</button></div>`}
    ${v.kind === 'price' && html`<input type="range" min="0" max="70" step="0.5" value=${val} onInput=${(e) => setVal(+e.target.value)} />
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
      ? html`<div class="card center"><p>Tahminin kaydedildi</p><div class="guess-val">${v.kind === 'price' ? (v.my.val ? '$' + v.my.val : 'Ücretsiz') : v.kind === 'score' ? '%' + v.my.val : v.my.val}</div>
          <p>Yatırım: 🪙 ${v.my.stake}${v.my.all ? ' (hepsi!)' : ''}</p>
          <button class="btn xs ghost" onClick=${() => act({ type: 'unguess' })}>Değiştir</button></div>`
      : html`<${GuessInput} v=${v} act=${act} key=${v.round} />`)}
    ${ph === 'reveal' && v.myRow && html`<div class=${`card center ${v.myRow.gain >= 0 ? 'gain' : 'loss'}`}>
      <p>Doğru: <b>${v.result.actual}</b> · Senin: <b>${v.myRow.valT}</b></p>
      <div class="guess-val">${v.myRow.gain >= 0 ? '+' : ''}${v.myRow.gain}</div><p>${v.myRow.tierT}${v.myRow.best ? ' · 👑 en yakın' : ''}</p></div>`}
  </div>`;
}

function Wallet({ v, title = '💼 Portföyler' }) {
  return html`<div class="card podium"><h3>${title}</h3>
    ${v.wallet.map((p, i) => html`<div class=${`pod-row ${i === 0 ? 'lead' : ''}`}><span class="rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="sname">${p.name}</span><b>🪙 ${p.score}</b></div>`)}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">💰</div><h2>${v.wallet[0].name} borsanın kurdu!</h2><p>🪙 ${v.wallet[0].score} jeton</p></div>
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
          <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Piyasayı kapat</button>`}
        ${ph === 'reveal' && html`<div class="card center"><small class="muted">Doğru cevap</small><div class="guess-val huge">${v.result.actual}</div>
          ${v.result.avg != null && html`<small class="muted">Piyasa ortalaması: ${v.result.avg}</small>`}</div>`}
      </div>
    </div>
    ${ph === 'reveal' && html`<div class="card"><h3>📊 Seans sonucu</h3>
      <div class="stock-rows">${v.result.rows.map((r) => html`<div class=${`stock-row ${r.gain > 0 ? 'gain' : r.gain < 0 ? 'loss' : ''}`}>
        <span class="sname">${r.best ? '👑 ' : ''}${r.name}</span><span>${r.valT}</span><span>${r.tierT}</span><span class="muted">🪙${r.stake}</span><b>${r.gain >= 0 ? '+' : ''}${r.gain}</b>
      </div>`)}</div></div>
      <${Wallet} v=${v} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki oyun →'}</button>`}
  </div>`;
}
