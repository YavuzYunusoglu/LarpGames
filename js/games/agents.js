// GÖLGE AJANLAR — Gizli takımlar, operasyon şefinin dağıttığı dosya kartları, devşirme ve son tutuklama.
import { html, useState } from '../lib.js';
import { shuffle, pick, rand, halfStep } from '../core/util.js';
import { packsFor } from '../content/index.js';
import { drawCards } from '../content/fresh.js';
import { Timer, Reveal, PlayerGrid, Scoreboard, Banner } from '../ui.js';

const isAdmin = (a) => a === 'host';

export const CARDS = {
  sorgu: { name: 'Sorgu', icon: '🔍', w: 4, desc: 'Bir oyuncu seç ve takımını gizlice öğren.' },
  itiraf: { name: 'İtiraf', icon: '📨', w: 2, desc: 'Bir oyuncu seç: O kişi senin takımını öğrenir.' },
  ifsa: { name: 'Karşılıklı İfşa', icon: '🤝', w: 2, desc: 'Bir oyuncu seç: İkiniz de birbirinizin takımını öğrenirsiniz.' },
  dinleme: { name: 'Dinleme', icon: '🎧', w: 3, desc: 'İki oyuncu seç: Aynı takımda olup olmadıklarını öğren.' },
  zarf: { name: 'Şifreli Zarf', icon: '✉️', w: 2, desc: 'İçeriği açanın takımına göre değişir. Gölge açarsa birini devşirebilir; Teşkilat açarsa zarf boştur.' },
  rapor: { name: 'Merkez Raporu', icon: '📁', w: 2, desc: 'Merkezden doğru bir istihbarat bilgisi gelir.' },
  kalkan: { name: 'Kalkan', icon: '🛡️', w: 1, desc: 'Bu tur boyunca hakkındaki sorgu ve dinlemeler “gizli” çıkar, devşirilemezsin.' },
  dezen: { name: 'Dezenformasyon', icon: '🗞️', w: 2, desc: 'Bir oyuncuya, başka biri hakkında istediğin bilgiyi isimsiz gönder. Doğru ya da yalan — sen seç.' },
};

const ROLES = {
  ajan: { team: 'T', name: 'Teşkilat Ajanı', icon: '🕶️', desc: 'Gölge sızmalarını ortaya çıkar. Oyun sonunda bir Gölge ajanını tutuklatırsanız kazanırsınız.' },
  analist: { team: 'T', name: 'Analist', icon: '🧠', desc: 'Teşkilat ajanısın. Oyun boyunca BİR kez, tartışma sırasında ek bir sorgu yapabilirsin.' },
  golge: { team: 'G', name: 'Gölge Ajanı', icon: '🌑', desc: 'Teşkilat’ın içine sızdın. Oyun sonunda tutuklanmaktan kurtulun, gerekirse yeni ajanlar devşirin.' },
  lider: { team: 'G', name: 'Gölge Lideri', icon: '👁️', desc: 'Gölge’nin lideri. Tüm sorgu, dinleme ve raporlarda TEŞKİLAT görünürsün.' },
  devsirilen: { team: 'G', name: 'Devşirilmiş Ajan', icon: '🩸', desc: 'Eskiden Teşkilat’taydın; artık Gölge için çalışıyorsun.' },
};
const TEAM = { T: 'TEŞKİLAT', G: 'GÖLGE' };

function packsData(ids) {
  const scenarios = [], flavors = {};
  for (const p of packsFor('agents')) {
    if (!ids.includes(p.id)) continue;
    scenarios.push(...(p.scenarios || []));
    for (const [k, arr] of Object.entries(p.flavors || {})) (flavors[k] = flavors[k] || []).push(...arr);
  }
  return { scenarios, flavors };
}

const apparent = (st, pid) => (st.roles[pid] === 'lider' ? 'T' : st.teams[pid]);
const protectedNow = (st, pid) => !!st.shield[pid];

function addLog(st, pid, text, kind = 'info') {
  (st.logs[pid] = st.logs[pid] || []).push({ r: st.round, text, kind, seen: false });
}

function shadowCount(n) {
  if (n <= 5) return 1;
  if (n <= 8) return 2;
  if (n <= 11) return 3;
  return 4;
}
function cardsPerRound(st) {
  if (st.s.cards !== 'auto') return Math.min(+st.s.cards, st.players.length - 1);
  const n = st.players.length;
  return Math.min(n - 1, n <= 5 ? 2 : n <= 8 ? 3 : 4);
}

function drawHand(st, k) {
  const types = Object.keys(CARDS).filter((t) => st.s.useZarf || t !== 'zarf');
  const bag = [];
  for (const t of types) for (let i = 0; i < CARDS[t].w; i++) bag.push(t);
  const hand = [];
  const count = {};
  while (hand.length < k + 1) {
    const t = pick(bag);
    if ((count[t] || 0) >= 2) continue;
    count[t] = (count[t] || 0) + 1;
    const fl = st.flavors[t] && st.flavors[t].length ? drawCards('agents-' + t, st.flavors[t])[0] : CARDS[t].name;
    hand.push({ id: `c${st.round}_${hand.length}`, type: t, title: fl });
  }
  return hand;
}

function startRound(st) {
  st.round++;
  st.chief = st.chiefOrder[(st.round - 1) % st.chiefOrder.length];
  st.hand = drawHand(st, cardsPerRound(st));
  st.assign = [];
  st.shield = {};
  st.ready = {};
  st.phase = 'assign';
  st.timer = null;
}

function genReport(st, holder) {
  const others = st.players.filter((p) => p !== holder);
  const N = st.names;
  const opts = [];
  if (others.length >= 2) {
    const [a, b] = shuffle(others);
    opts.push(() => (apparent(st, a) === apparent(st, b) ? `${N[a]} ve ${N[b]} AYNI takımda görünüyor.` : `${N[a]} ve ${N[b]} FARKLI takımlarda görünüyor.`));
  }
  if (others.length >= 3) {
    opts.push(() => {
      for (let i = 0; i < 12; i++) {
        const trio = shuffle(others).slice(0, 3);
        if (trio.some((p) => apparent(st, p) === 'G')) return `${trio.map((p) => N[p]).join(', ')} arasında EN AZ BİR Gölge var.`;
      }
      const trio = shuffle(others).slice(0, 3);
      return `${trio.map((p) => N[p]).join(', ')} kayıtlarda TEMİZ görünüyor.`;
    });
  }
  opts.push(() => `Şu an masada toplam ${st.players.filter((p) => st.teams[p] === 'G').length} Gölge ajanı var.`);
  const cleanT = others.filter((p) => apparent(st, p) === 'T');
  if (cleanT.length) opts.push(() => `Merkez kayıtlarına göre ${N[pick(cleanT)]} Teşkilat’tan görünüyor.`);
  return pick(opts)();
}

function resolveCard(st, as, input) {
  const N = st.names;
  const h = as.to;
  const c = as.card;
  // hedefler oyunda olmalı (kart açıkken biri çıkmış olabilir)
  for (const t of [input.t1, input.t2]) if (t && !st.players.includes(t)) return false;
  const lockMsg = (p) => `🔒 ${N[p]} hakkındaki kayıtlar kilitli (Kalkan).`;
  switch (c.type) {
    case 'sorgu': {
      const t = input.t1;
      if (!t || t === h) return false;
      addLog(st, h, protectedNow(st, t) ? lockMsg(t) : `🔍 ${N[t]}: ${TEAM[apparent(st, t)]}`, protectedNow(st, t) ? 'lock' : apparent(st, t));
      as.summary = `${N[t]} sorgulandı`;
      break;
    }
    case 'itiraf': {
      const t = input.t1;
      if (!t || t === h) return false;
      addLog(st, t, `📨 ${N[h]} sana takımını açıkladı: ${TEAM[apparent(st, h)]}`, apparent(st, h));
      addLog(st, h, `📨 ${N[t]} kişisine takımını açıkladın.`);
      as.summary = `${N[t]} kişisine itiraf`;
      break;
    }
    case 'ifsa': {
      const t = input.t1;
      if (!t || t === h) return false;
      addLog(st, h, protectedNow(st, t) ? lockMsg(t) : `🤝 ${N[t]}: ${TEAM[apparent(st, t)]}`, protectedNow(st, t) ? 'lock' : apparent(st, t));
      addLog(st, t, protectedNow(st, h) ? lockMsg(h) : `🤝 ${N[h]} ile ifşa: ${N[h]} ${TEAM[apparent(st, h)]}`, protectedNow(st, h) ? 'lock' : apparent(st, h));
      as.summary = `${N[t]} ile karşılıklı ifşa`;
      break;
    }
    case 'dinleme': {
      const { t1, t2 } = input;
      if (!t1 || !t2 || t1 === t2 || t1 === h || t2 === h) return false;
      if (protectedNow(st, t1) || protectedNow(st, t2)) addLog(st, h, `🎧 ${N[t1]} ve ${N[t2]}: hat kilitli, bir şey duyulamadı.`, 'lock');
      else addLog(st, h, `🎧 ${N[t1]} ve ${N[t2]} ${apparent(st, t1) === apparent(st, t2) ? 'AYNI takımda' : 'FARKLI takımlarda'}.`, 'pair');
      as.summary = `${N[t1]} & ${N[t2]} dinlendi`;
      break;
    }
    case 'zarf': {
      if (st.teams[h] !== 'G') {
        addLog(st, h, '✉️ Zarfı açtın: içi boş. Sadece bir not var: “Kimseye güvenme.”');
        break;
      }
      if (input.skip || st.converted >= st.s.conversions) {
        addLog(st, h, st.converted >= st.s.conversions ? '✉️ Merkez yeni devşirmeye onay vermedi. Zarf boş.' : '✉️ Zarfı kullanmadın.');
        break;
      }
      const t = input.t1;
      if (!t || t === h) return false;
      if (st.teams[t] === 'G') {
        addLog(st, h, `✉️ ${N[t]} zaten Gölge’ydi. Zarf boşa gitti.`, 'G');
      } else if (protectedNow(st, t)) {
        addLog(st, h, `✉️ ${N[t]} kalkan altında — devşirme başarısız.`, 'lock');
      } else {
        st.teams[t] = 'G';
        st.roles[t] = 'devsirilen';
        st.converted++;
        addLog(st, h, `✉️ ${N[t]} başarıyla devşirildi! Artık Gölge’de.`, 'G');
        const crew = st.players.filter((p) => st.teams[p] === 'G' && p !== t).map((p) => N[p]);
        addLog(st, t, `🩸 DEVŞİRİLDİN! Artık GÖLGE takımındasın.${st.s.shadowsKnow ? ` Gölge ekibi: ${crew.join(', ')}` : ''}`, 'G');
      }
      break;
    }
    case 'rapor':
      addLog(st, h, `📁 ${genReport(st, h)}`, 'report');
      break;
    case 'kalkan':
      addLog(st, h, '🛡️ Kalkan aktif: Bu tur hakkındaki sorgu/dinlemeler gizli çıkacak, devşirilemezsin.');
      break;
    case 'dezen': {
      const { t1, t2, claim } = input;
      if (!t1 || !t2 || t1 === h || t1 === t2 || !['T', 'G'].includes(claim)) return false;
      addLog(st, t1, `🗞️ İsimsiz ihbar: “${N[t2]} aslında ${TEAM[claim]}.” (doğrulanmamış)`, 'rumor');
      addLog(st, h, `🗞️ ${N[t1]} kişisine “${N[t2]} ${TEAM[claim]}” ihbarını gönderdin.`);
      as.summary = `${N[t1]} kişisine isimsiz ihbar`;
      break;
    }
  }
  as.done = true;
  return true;
}

function afterResolve(st) {
  if (st.assign.every((a) => a.done)) {
    st.phase = 'discuss';
    st.timer = { running: true, deadline: Date.now() + st.s.discussMin * 60000, remaining: st.s.discussMin * 60000 };
    st.ready = {};
  }
}

function toVoteOrNext(st) {
  if (st.round >= st.s.rounds) {
    st.phase = 'vote';
    st.votes = {};
    st.timer = null;
  } else startRound(st);
}

function finish(st, arrested, reason, forced) {
  const N = st.names;
  st.phase = 'result';
  st.timer = null;
  let townWins;
  if (forced) townWins = forced === 'T';
  else if (!arrested) townWins = false;
  else if (st.s.win === 'lider' && st.s.leader) townWins = st.roles[arrested] === 'lider';
  else townWins = st.teams[arrested] === 'G';
  const winner = townWins ? 'T' : 'G';
  for (const p of st.players) {
    let pts = st.teams[p] === winner ? 2 : 0;
    if (st.teams[p] === 'T' && st.votes[p] && st.teams[st.votes[p]] === 'G') pts += 1;
    st.scores[p] = (st.scores[p] || 0) + pts;
  }
  st.result = {
    winner,
    arrested: arrested ? N[arrested] : null,
    arrestedTeam: arrested ? st.teams[arrested] : null,
    reason: reason || (arrested ? `${N[arrested]} tutuklandı — ${TEAM[st.teams[arrested]]}${st.roles[arrested] === 'lider' ? ' (Lider!)' : ''}.` : 'Kimse tutuklanmadı.'),
  };
}

function tally(st) {
  const counts = {};
  for (const t of Object.values(st.votes)) counts[t] = (counts[t] || 0) + 1;
  const arr = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (!arr.length || (arr[1] && arr[1][1] === arr[0][1])) finish(st, null, 'Oylar eşit çıktı, kimse tutuklanamadı. Gölge karanlıkta kaldı!');
  else finish(st, arr[0][0]);
}

function newGame(st) {
  const n = st.players.length;
  const s = st.s;
  const sc = s.shadows === 'auto' ? shadowCount(n) : Math.min(+s.shadows, Math.floor((n - 1) / 2));
  const order = shuffle(st.players);
  st.teams = {};
  st.roles = {};
  order.forEach((p, i) => {
    st.teams[p] = i < sc ? 'G' : 'T';
    st.roles[p] = i < sc ? 'golge' : 'ajan';
  });
  if (s.leader) st.roles[order[0]] = 'lider';
  if (s.analyst) st.roles[order[sc]] = 'analist';
  st.analystUsed = false;
  st.converted = 0;
  st.logs = {};
  st.publicLog = [];
  st.scenario = st.scenarios.length ? drawCards('agents', st.scenarios)[0] : { title: 'Operasyon', text: 'Aranızda Gölge ajanları var.' };
  st.chiefOrder = shuffle(st.players);
  st.round = 0;
  st.phase = 'reveal';
  st.seen = {};
  st.votes = {};
  st.result = null;
  st.timer = null;
  st.assign = [];
  st.hand = [];
  st.shield = {};
}

const game = {
  id: 'agents',
  name: 'Gölge Ajanlar',
  emoji: '🕶️',
  color: '#9b6bff',
  min: 5,
  max: 16,
  tagline: 'Gizli takımlar, sorgular, devşirmeler. Masadaki Gölge’yi tutuklayın.',
  rules: [
    ['Takımlar', 'Oyuncuların çoğu TEŞKİLAT, birkaçı gizlice GÖLGE takımındadır. Gölgeler (ayara göre) birbirini tanır. Teşkilat kimin kim olduğunu bilmez.'],
    ['Turlar', 'Her tur bir oyuncu Operasyon Şefi olur. Şefe kart dağıtılır; şef kartları istediği oyunculara verir (kendine veremez) ve birini yakar. Kimin hangi kartı aldığı herkese açıktır, sonuçlar gizlidir.'],
    ['Kartlar', '🔍 Sorgu: bir kişinin takımını öğren. 📨 İtiraf: seçtiğin kişi senin takımını öğrenir. 🤝 Karşılıklı İfşa: ikiniz de öğrenirsiniz. 🎧 Dinleme: iki kişi aynı takımda mı? 📁 Merkez Raporu: doğru bir bilgi. 🛡️ Kalkan: bu tur seni korur. 🗞️ Dezenformasyon: birine isimsiz (doğru ya da yalan) ihbar gönder. ✉️ Şifreli Zarf: Gölge açarsa birini DEVŞİREBİLİR; Teşkilat açarsa boştur.'],
    ['Tartışma', 'Kartlar çözülünce herkes konuşur, ikna eder, blöf yapar. Telefonundaki “İstihbarat Dosyası” sadece senin öğrendiklerini gösterir — ne kadarını paylaşacağın sana kalmış.'],
    ['Final', 'Son turdan sonra herkes gizli oy verir; en çok oy alan tutuklanır. Tutuklanan Gölge ise Teşkilat kazanır, değilse Gölge. Eşitlikte kimse tutuklanmaz ve Gölge kazanır.'],
    ['Özel roller', '👁️ Gölge Lideri tüm kontrollerde Teşkilat görünür. 🧠 Analist oyunda bir kez ek sorgu yapabilir. 🩸 Devşirilen ajan artık Gölge’dir ve onlarla kazanır.'],
    ['Puan', 'Kazanan takım +2. Gölge’ye oy veren Teşkilat ajanları ek +1.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'agents', label: 'Operasyon dosyaları' },
    { key: 'shadows', type: 'select', label: 'Gölge sayısı', options: [['auto', 'Otomatik'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], help: 'Otomatik: 5→1, 6-8→2, 9-11→3, 12+→4' },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 2, max: 8 },
    { key: 'discussMin', type: 'number', label: 'Tartışma süresi', min: 0.5, step: halfStep, max: 10, unit: 'dk' },
    { key: 'cards', type: 'select', label: 'Tur başına kart', options: [['auto', 'Otomatik'], [2, '2'], [3, '3'], [4, '4'], [5, '5']] },
    { key: 'useZarf', type: 'toggle', label: 'Şifreli Zarf (devşirme) kartı' },
    { key: 'conversions', type: 'number', label: 'En fazla devşirme', min: 0, max: 3, show: (s) => s.useZarf },
    { key: 'leader', type: 'toggle', label: 'Gölge Lideri rolü' },
    { key: 'win', type: 'select', label: 'Teşkilat nasıl kazanır?', options: [['any', 'Herhangi bir Gölge tutuklanırsa'], ['lider', 'Sadece Lider tutuklanırsa']], show: (s) => s.leader },
    { key: 'analyst', type: 'toggle', label: 'Analist rolü' },
    { key: 'shadowsKnow', type: 'toggle', label: 'Gölgeler birbirini tanısın' },
  ],
  defaults: { packs: ['klasik'], shadows: 'auto', rounds: 3, discussMin: 3, cards: 'auto', useZarf: true, conversions: 1, leader: true, win: 'any', analyst: true, shadowsKnow: true },

  setup(players, s) {
    const { scenarios, flavors } = packsData(s.packs || []);
    const st = {
      players: players.map((p) => p.id),
      names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      s: { ...s },
      scenarios,
      flavors,
      scores: Object.fromEntries(players.map((p) => [p.id, 0])),
      games: 1,
    };
    newGame(st);
    return st;
  },

  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    const N = st.names;
    switch (a.type) {
      case 'seen':
        if (inGame) st.seen[me] = true;
        if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) startRound(st);
        break;
      case 'start':
        if (isAdmin(actor) && st.phase === 'reveal') startRound(st);
        break;
      case 'assign': {
        // a.map: { cardId: pid | 'burn' }
        if (st.phase !== 'assign' || (me !== st.chief && !isAdmin(actor))) break;
        const k = cardsPerRound(st);
        const entries = Object.entries(a.map || {}).filter(([cid, to]) => to && to !== 'burn' && st.hand.find((c) => c.id === cid));
        const tos = entries.map(([, to]) => to);
        if (entries.length !== k || new Set(tos).size !== k || tos.includes(st.chief) || !tos.every((t) => st.players.includes(t))) break;
        st.assign = entries.map(([cid, to]) => ({ card: st.hand.find((c) => c.id === cid), to, done: false }));
        st.publicLog.push({
          r: st.round, chief: N[st.chief],
          items: st.assign.map((x) => `${CARDS[x.card.type].icon} ${CARDS[x.card.type].name} → ${N[x.to]}`),
        });
        // kalkan ve rapor hemen çözülür
        for (const as of st.assign) if (as.card.type === 'kalkan') { st.shield[as.to] = true; resolveCard(st, as, {}); }
        for (const as of st.assign) if (as.card.type === 'rapor') resolveCard(st, as, {});
        st.phase = 'resolve';
        afterResolve(st);
        break;
      }
      case 'autoAssign': {
        // şefin bağlantısı koptuysa kartları rastgele dağıt
        if (!isAdmin(actor) || st.phase !== 'assign') break;
        const k = cardsPerRound(st);
        const tos = shuffle(st.players.filter((p) => p !== st.chief)).slice(0, k);
        const map = {};
        shuffle(st.hand).slice(0, k).forEach((c, i) => (map[c.id] = tos[i]));
        game.act(st, 'host', { type: 'assign', map });
        break;
      }
      case 'use': {
        if (st.phase !== 'resolve') break;
        const as = st.assign.find((x) => x.card.id === a.cardId);
        if (!as || as.done || (as.to !== me && !isAdmin(actor))) break;
        resolveCard(st, as, a.input || {});
        afterResolve(st);
        break;
      }
      case 'analyst': {
        if (st.phase !== 'discuss' || st.roles[me] !== 'analist' || st.analystUsed) break;
        const t = a.t1;
        if (!t || t === me || !st.players.includes(t)) break;
        st.analystUsed = true;
        addLog(st, me, protectedNow(st, t) ? `🧠 ${N[t]} hakkındaki kayıtlar kilitli.` : `🧠 Analiz: ${N[t]} ${TEAM[apparent(st, t)]}`, protectedNow(st, t) ? 'lock' : apparent(st, t));
        break;
      }
      case 'seenLog':
        if (inGame) for (const l of st.logs[me] || []) l.seen = true;
        break;
      case 'ready':
        if (st.phase === 'discuss' && inGame) {
          st.ready[me] = !st.ready[me];
          if (st.players.every((p) => st.ready[p])) toVoteOrNext(st);
        }
        break;
      case 'nextRound':
        if (isAdmin(actor) && st.phase === 'discuss') toVoteOrNext(st);
        break;
      case 'skipResolve':
        // bağlantısı kopan oyuncunun kartını atla
        if (isAdmin(actor) && st.phase === 'resolve') {
          for (const as of st.assign) if (!as.done) { as.done = true; as.summary = 'kullanılmadı'; addLog(st, as.to, `${CARDS[as.card.type].icon} ${as.card.title} kartın kullanılmadan kapandı.`); }
          afterResolve(st);
        }
        break;
      case 'vote':
        if (st.phase !== 'vote' || !inGame || a.target === me || !st.players.includes(a.target)) break;
        st.votes[me] = a.target;
        if (st.players.every((p) => st.votes[p])) tally(st);
        break;
      case 'forceTally':
        if (isAdmin(actor) && st.phase === 'vote') tally(st);
        break;
      case 'decide':
        if (isAdmin(actor) && st.phase === 'vote') finish(st, a.target || null, a.target ? null : 'Kimse tutuklanmadı. Gölge kazandı!');
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'result') {
          st.games++;
          newGame(st);
        }
        break;
    }
  },

  tick() {
    return false;
  },

  // yalnız herkese açık adımlar: kime istihbarat geldiği sesten anlaşılmasın
  waits(st) {
    if (st.phase === 'reveal') return st.players.filter((p) => !st.seen[p]);
    if (st.phase === 'assign') return [st.chief];
    return st.phase === 'vote' ? st.players.filter((p) => !st.votes[p]) : [];
  },
  pending(st) {
    const N = st.names;
    const unseen = (p) => (st.logs[p] || []).some((l) => !l.seen);
    if (st.phase === 'reveal') return st.players.filter((p) => !st.seen[p]).map((pid) => ({ pid }));
    if (st.phase === 'assign') return [{ pid: st.chief, note: 'Operasyon şefi kartları dağıtacak' }];
    if (st.phase === 'resolve') {
      const act = st.assign.filter((a) => !a.done).map((a) => ({ pid: a.to, note: `${CARDS[a.card.type].icon} ${a.card.title} kartını kullanacak` }));
      if (act.length) return act;
    }
    if (st.phase === 'resolve' || st.phase === 'discuss') return st.players.filter(unseen).map((pid) => ({ pid, note: 'Yeni istihbaratın var' }));
    return [];
  },

  common(st) {
    const N = st.names;
    return {
      phase: st.phase,
      round: st.round,
      rounds: st.s.rounds,
      scenario: st.scenario,
      chief: st.chief ? N[st.chief] : null,
      chiefId: st.chief,
      timer: st.timer,
      players: st.players.map((id) => ({ id, name: N[id] })),
      publicLog: st.publicLog,
      seenCount: Object.keys(st.seen).length,
      total: st.players.length,
      shadowTotal: st.players.filter((p) => st.roles[p] !== 'devsirilen' && st.teams[p] === 'G').length,
      pendingUse: st.assign.filter((x) => !x.done).map((x) => `${N[x.to]} (${CARDS[x.card.type].icon})`),
      readyCount: Object.values(st.ready || {}).filter(Boolean).length,
      voted: Object.keys(st.votes).length,
      notVoted: st.players.filter((p) => !st.votes[p]).map((p) => N[p]),
      isLast: st.round >= st.s.rounds,
      result: st.phase === 'result' ? {
        ...st.result,
        reveal: st.players.map((p) => ({ name: N[p], team: st.teams[p], role: ROLES[st.roles[p]].name, icon: ROLES[st.roles[p]].icon })),
        votes: Object.entries(st.votes).map(([a, b]) => `${N[a]} → ${N[b]}`),
        converted: st.converted,
      } : null,
      scores: st.players.map((p) => ({ name: N[p], score: st.scores[p] })).sort((x, y) => y.score - x.score),
    };
  },
  playerView(st, pid) {
    const N = st.names;
    const role = ROLES[st.roles[pid]];
    const team = st.teams[pid];
    const mates = team === 'G' && st.s.shadowsKnow ? st.players.filter((p) => p !== pid && st.teams[p] === 'G').map((p) => N[p] + (st.roles[p] === 'lider' ? ' 👁️' : '')) : [];
    const mine = st.phase === 'resolve' ? st.assign.filter((x) => x.to === pid && !x.done).map((x) => ({ ...x.card, ...CARDS[x.card.type], zarfG: x.card.type === 'zarf' && team === 'G' && st.converted < st.s.conversions })) : [];
    return {
      ...game.common(st),
      me: pid,
      team,
      roleKey: st.roles[pid],
      role: role.name,
      roleIcon: role.icon,
      roleDesc: role.desc,
      mates,
      seen: !!st.seen[pid],
      amChief: st.chief === pid,
      hand: st.phase === 'assign' && st.chief === pid ? st.hand.map((c) => ({ ...c, ...CARDS[c.type] })) : null,
      need: cardsPerRound(st),
      myCards: mine,
      log: (st.logs[pid] || []).slice().reverse(),
      unseen: (st.logs[pid] || []).filter((l) => !l.seen).length,
      canAnalyst: st.roles[pid] === 'analist' && !st.analystUsed && st.phase === 'discuss',
      ready: !!(st.ready && st.ready[pid]),
      myVote: st.votes[pid] || null,
      key: `${st.games}`,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    st.chiefOrder = st.chiefOrder.filter((p) => p !== pid);
    delete st.seen[pid];
    delete st.votes[pid];
    if (st.ready) delete st.ready[pid];
    for (const k of Object.keys(st.votes)) if (st.votes[k] === pid) delete st.votes[k];
    if (st.phase === 'result') return;
    // taraflardan biri tamamen çıktıysa oyun biter; Lider çıktıysa liderlik kalan bir Gölge'ye geçer
    const G = st.players.filter((p) => st.teams[p] === 'G');
    if (!G.length) return finish(st, null, 'Son Gölge ajanı masadan ayrıldı. Teşkilat temizlendi!', 'T');
    if (G.length === st.players.length) return finish(st, null, 'Masada Teşkilat ajanı kalmadı.', 'G');
    if (st.roles[pid] === 'lider') {
      const next = G.find((p) => st.roles[p] === 'golge') || G[0];
      st.roles[next] = 'lider';
      addLog(st, next, '👁️ Gölge Lideri ayrıldı — yeni LİDER sensin. Sorgu ve raporlarda Teşkilat görünürsün.', 'G');
    }
    if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) startRound(st);
    else if (st.phase === 'assign' && st.chief === pid) game.act(st, 'host', { type: 'autoAssign' });
    else if (st.phase === 'resolve') {
      for (const as of st.assign) if (as.to === pid && !as.done) as.done = true;
      afterResolve(st);
    } else if (st.phase === 'discuss' && st.players.every((p) => st.ready[p])) toVoteOrNext(st);
    else if (st.phase === 'vote' && st.players.every((p) => st.votes[p])) tally(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- Ekranlar ----------------

function Scenario({ v, compact }) {
  return html`<div class="card scenario">
    <div class="role-sub">Operasyon</div>
    <h3>🗂️ ${v.scenario.title}</h3>
    ${!compact && html`<p>${v.scenario.text}</p>`}
  </div>`;
}

function PublicLog({ v }) {
  if (!v.publicLog.length) return null;
  return html`<div class="card"><h3>Operasyon kayıtları</h3>
    ${v.publicLog.slice().reverse().map((e) => html`<div class="plog"><b>Tur ${e.r} · Şef ${e.chief}</b>${e.items.map((i) => html`<div>${i}</div>`)}</div>`)}
  </div>`;
}

function IdentityCard({ v }) {
  return html`<${Reveal} cover="Kimliğini görmek için dokun" key=${v.key}>
    <div class=${`role ${v.team === 'G' ? 'spy' : 'town'}`}>
      <div class="role-emoji">${v.roleIcon}</div>
      <div class="role-sub">${TEAM[v.team]}</div>
      <div class="role-title">${v.role}</div>
      <p>${v.roleDesc}</p>
      ${v.mates.length > 0 && html`<div class="pill">Gölge ekibi: <b>${v.mates.join(', ')}</b></div>`}
    </div>
  <//>`;
}

function Dossier({ v, act }) {
  const [open, setOpen] = useState(false);
  if (!v.log.length) return null;
  return html`<div class=${`card dossier ${v.unseen ? 'new' : ''}`}>
    <button class="row between plain full" aria-expanded=${open || v.unseen > 0} onClick=${() => { setOpen(!open); if (v.unseen) act({ type: 'seenLog' }); }}>
      <b>🗃️ İstihbarat dosyan ${v.unseen ? html`<span class="badge">${v.unseen} yeni</span>` : ''}</b>
      <span>${open || v.unseen ? '▲' : '▼'}</span>
    </button>
    ${(open || v.unseen > 0) && html`<div class="intel">
      ${v.log.map((l) => html`<div class=${`intel-item k-${l.kind} ${l.seen ? '' : 'fresh'}`}><small>Tur ${l.r}</small> ${l.text}</div>`)}
      ${v.unseen > 0 && html`<button class="btn xs ghost" onClick=${() => act({ type: 'seenLog' })}>Okudum</button>`}
    </div>`}
  </div>`;
}

function ChiefPanel({ v, act }) {
  const [raw, setMap] = useState({});
  const [sel, setSel] = useState(null);
  // kart verilen kişi bu arada çıktıysa seçimi geçersiz say
  const map = Object.fromEntries(Object.entries(raw).filter(([, to]) => to === 'burn' || v.players.some((p) => p.id === to)));
  const others = v.players.filter((p) => p.id !== v.me);
  const assigned = Object.values(map).filter((x) => x && x !== 'burn');
  const ok = assigned.length === v.need && new Set(assigned).size === v.need;
  return html`<div class="card chief">
    <h3>🎖️ Operasyon şefi sensin</h3>
    <p>${v.need} kartı ${v.need} farklı kişiye ver, kalanı yak. Kendine veremezsin. Kimin neyi aldığı herkese duyurulacak.</p>
    ${v.hand.map((c) => html`<div class=${`opcard ${sel === c.id ? 'sel' : ''} ${map[c.id] === 'burn' ? 'burned' : ''}`}>
      <button class="opcard-head" aria-expanded=${sel === c.id} onClick=${() => setSel(sel === c.id ? null : c.id)}>
        <span class="opicon">${c.icon}</span>
        <span class="op-name"><b>${c.name}</b><small>“${c.title}”</small></span>
        <span class="to">${map[c.id] === 'burn' ? '🔥 yakılacak' : map[c.id] ? '→ ' + v.players.find((p) => p.id === map[c.id]).name : 'seç'}</span>
      </button>
      ${sel === c.id && html`<div class="opcard-body">
        <small>${c.desc}</small>
        <${PlayerGrid} players=${others} selected=${map[c.id]}
          disabled=${(id) => Object.entries(map).some(([cid, to]) => cid !== c.id && to === id)}
          onPick=${(id) => { setMap({ ...map, [c.id]: id }); setSel(null); }} />
        <button class="btn xs ghost" onClick=${() => { setMap({ ...map, [c.id]: 'burn' }); setSel(null); }}>🔥 Bu kartı yak</button>
      </div>`}
    </div>`)}
    <button class="btn primary block" disabled=${!ok} onClick=${() => act({ type: 'assign', map })}>Dağıt (${assigned.length}/${v.need})</button>
  </div>`;
}

function UseCard({ v, c, act }) {
  const [s1, setT1] = useState(null);
  const [s2, setT2] = useState(null);
  const [claim, setClaim] = useState(null);
  const here = (id) => (v.players.some((p) => p.id === id) ? id : null);
  const t1 = here(s1), t2 = here(s2);
  const others = v.players.filter((p) => p.id !== v.me);
  const name = (id) => (v.players.find((p) => p.id === id) || {}).name;
  const use = (input) => act({ type: 'use', cardId: c.id, input });
  return html`<div class="card opcard sel">
    <div class="opcard-head"><span class="opicon">${c.icon}</span><div><b>${c.name}</b><small>“${c.title}”</small></div></div>
    <p>${c.desc}</p>
    ${['sorgu', 'itiraf', 'ifsa'].includes(c.type) && html`
      <${PlayerGrid} players=${others} selected=${t1} onPick=${setT1} />
      <button class="btn primary block" disabled=${!t1} onClick=${() => use({ t1 })}>${t1 ? `${name(t1)} → onayla` : 'Bir oyuncu seç'}</button>`}
    ${c.type === 'dinleme' && html`
      <small>İki kişi seç (${[t1, t2].filter(Boolean).length}/2)</small>
      <${PlayerGrid} players=${others} selected=${t1} note=${(id) => (id === t2 ? '✓' : '')}
        onPick=${(id) => { if (id === t1) setT1(null); else if (id === t2) setT2(null); else if (!t1) setT1(id); else setT2(id); }} />
      <button class="btn primary block" disabled=${!t1 || !t2} onClick=${() => use({ t1, t2 })}>Dinle</button>`}
    ${c.type === 'zarf' && (c.zarfG
      ? html`<${Banner} kind="warn">Gölge olarak zarfı açtın: Birini DEVŞİREBİLİRSİN.<//>
          <${PlayerGrid} players=${others} selected=${t1} onPick=${setT1} />
          <button class="btn danger block" disabled=${!t1} onClick=${() => confirm(`${name(t1)} devşirilsin mi?`) && use({ t1 })}>Devşir</button>
          <button class="btn ghost block" onClick=${() => use({ skip: true })}>Kullanma</button>`
      : html`<button class="btn primary block" onClick=${() => use({})}>Zarfı aç</button>`)}
    ${c.type === 'dezen' && html`
      <small>1) Kime gönderilsin?</small>
      <${PlayerGrid} players=${others} selected=${t1} onPick=${(id) => { setT1(id); if (id === t2) setT2(null); }} />
      <small>2) Kim hakkında?</small>
      <${PlayerGrid} players=${v.players.filter((p) => p.id !== t1)} selected=${t2} onPick=${setT2} />
      <small>3) Ne iddia edilsin?</small>
      <div class="seg"><button class=${claim === 'T' ? 'on' : ''} onClick=${() => setClaim('T')}>TEŞKİLAT</button><button class=${claim === 'G' ? 'on' : ''} onClick=${() => setClaim('G')}>GÖLGE</button></div>
      <button class="btn primary block" disabled=${!t1 || !t2 || !claim} onClick=${() => use({ t1, t2, claim })}>İsimsiz gönder</button>`}
  </div>`;
}

function AnalystPanel({ v, act }) {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState(null);
  if (!v.canAnalyst) return null;
  if (!open) return html`<button class="btn accent block" onClick=${() => setOpen(true)}>🧠 Analist sorgusu (1 hak)</button>`;
  return html`<div class="card"><h3>🧠 Analist sorgusu</h3>
    <${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} selected=${t} onPick=${setT} />
    <button class="btn primary block" disabled=${!t} onClick=${() => act({ type: 'analyst', t1: t })}>Sorgula</button>
    <button class="btn ghost block" onClick=${() => setOpen(false)}>Vazgeç</button></div>`;
}

function ResultView({ v }) {
  const r = v.result;
  return html`<div class=${`result ${r.winner === 'G' ? 'spywin' : 'townwin'}`}>
    <div class="result-emoji">${r.winner === 'G' ? '🌑' : '🕶️'}</div>
    <h2>${r.winner === 'G' ? 'GÖLGE kazandı!' : 'TEŞKİLAT kazandı!'}</h2>
    <p>${r.reason}</p>
  </div>
  <div class="card"><h3>Kimlikler</h3>
    ${r.reveal.map((x) => html`<div class=${`kv team-${x.team}`}><span>${x.name}</span><b>${x.icon} ${x.role}</b></div>`)}
    ${r.converted > 0 && html`<p class="muted">Bu oyunda ${r.converted} kişi devşirildi.</p>`}
    ${r.votes.length > 0 && html`<details><summary>Oylar</summary>${r.votes.map((x) => html`<div class="muted">${x}</div>`)}</details>`}
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  return html`<div class="stack">
    <div class="row between"><span class="tag">${ph === 'reveal' ? 'Hazırlık' : ph === 'vote' || ph === 'result' ? 'Final' : `Tur ${v.round}/${v.rounds}`}</span>
      ${v.chief && ph !== 'result' && ph !== 'vote' && html`<span class="tag">Şef: ${v.chief}</span>`}
      ${ph === 'discuss' && html`<${Timer} t=${v.timer} />`}</div>
    ${ph !== 'result' && html`<${IdentityCard} v=${v} />`}
    ${ph === 'reveal' && html`<${Scenario} v=${v} />
      ${v.seen ? html`<${Banner}>Diğerleri bekleniyor… (${v.seenCount}/${v.total})<//>` : html`<button class="btn primary block" onClick=${() => act({ type: 'seen' })}>Kimliğimi gördüm ✓</button>`}`}

    ${ph === 'assign' && (v.amChief ? html`<${ChiefPanel} v=${v} act=${act} key=${v.round} />` : html`<${Banner}>Operasyon şefi <b>${v.chief}</b> kartları dağıtıyor…<//>`)}

    ${ph === 'resolve' && (v.myCards.length
      ? v.myCards.map((c) => html`<${UseCard} v=${v} c=${c} act=${act} key=${c.id} />`)
      : html`<${Banner}>Kartlar kullanılıyor: ${v.pendingUse.join(', ')}<//>`)}

    ${ph === 'result' && html`<${ResultView} v=${v} /><${Scoreboard} scores=${v.scores} />`}
    <${Dossier} v=${v} act=${act} />

    ${ph === 'discuss' && html`
      <${Banner}>Tartışma zamanı! Kimden şüpheleniyorsun? ${v.isLast ? 'Sonra final oylaması var.' : ''}<//>
      <${AnalystPanel} v=${v} act=${act} />
      <button class=${`btn block ${v.ready ? 'good' : 'ghost'}`} onClick=${() => act({ type: 'ready' })}>${v.ready ? '✓ Hazırım (geri al)' : 'Tartışma bitti, hazırım'} (${v.readyCount}/${v.total})</button>`}

    ${ph === 'vote' && html`<div class="card alert">
      <h3>⚖️ Kim tutuklansın?</h3>
      ${v.myVote ? html`<p>Oyun: <b>${v.players.find((p) => p.id === v.myVote).name}</b> · Bekleniyor: ${v.notVoted.join(', ')}</p>`
        : html`<${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} onPick=${(id) => confirm('Oyun bu kişiye mi?') && act({ type: 'vote', target: id })} />`}
    </div>`}

    ${ph !== 'reveal' && ph !== 'result' && html`<${Scenario} v=${v} compact />`}
    <${PublicLog} v=${v} />
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  return html`<div class="stack">
    <div class="row between"><span class="tag">${ph === 'reveal' ? 'Hazırlık' : ph === 'vote' || ph === 'result' ? 'Final' : `Tur ${v.round}/${v.rounds}`}</span>
      <span class="tag">${v.total} ajan · ${v.shadowTotal} Gölge sızdı</span></div>
    <${Scenario} v=${v} />
    ${ph === 'reveal' && html`<div class="card center"><p>${v.seenCount}/${v.total} kimlik görüldü.</p>
      <button class="btn primary" onClick=${() => act({ type: 'start' })}>Beklemeden başlat ▶</button></div>`}
    ${ph === 'assign' && html`<${Banner}>🎖️ Operasyon şefi <b>${v.chief}</b> kartları dağıtıyor…<//>
      ${!local && html`<button class="btn xs ghost" onClick=${() => confirm('Şef yerine kartlar rastgele dağıtılsın mı?') && act({ type: 'autoAssign' })}>Şefi bekleme, rastgele dağıt</button>`}`}
    ${ph === 'resolve' && html`<div class="card"><p>Kartlarını kullananlar bekleniyor: ${v.pendingUse.join(', ')}</p>
      ${!local && html`<button class="btn xs ghost" onClick=${() => confirm('Kullanılmayan kartlar kapatılsın mı?') && act({ type: 'skipResolve' })}>Bekleme, kalanları kapat</button>`}</div>`}
    ${ph === 'discuss' && html`<${Timer} t=${v.timer} big label="Tartışma" />
      <div class="row gap center"><span class="muted">Hazır: ${v.readyCount}/${v.total}</span>
      <button class="btn primary" onClick=${() => act({ type: 'nextRound' })}>${v.isLast ? 'Final oylamasına geç ⚖️' : 'Sonraki tur →'}</button></div>`}
    ${ph === 'vote' && html`<div class="card alert"><h2>⚖️ Final oylaması</h2>
      ${local
        ? html`<p>Hep birlikte 3'ten geri sayıp aynı anda parmakla gösterin. En çok oyu alanı seçin:</p>
            <${PlayerGrid} players=${v.players} onPick=${(id) => confirm('Bu kişi tutuklansın mı?') && act({ type: 'decide', target: id })} />
            <button class="btn ghost block" onClick=${() => act({ type: 'decide', target: null })}>Oylar eşit (Gölge kazanır)</button>`
        : html`<p>${v.voted}/${v.total} oy · Bekleniyor: ${v.notVoted.join(', ')}</p>
            <button class="btn ghost" onClick=${() => confirm('Mevcut oylarla sonuçlansın mı?') && act({ type: 'forceTally' })}>Mevcut oylarla bitir</button>`}
    </div>`}
    ${ph === 'result' && html`<${ResultView} v=${v} /><${Scoreboard} scores=${v.scores} />
      <button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeni operasyon (aynı ekip)</button>`}
    <${PublicLog} v=${v} />
  </div>`;
}
