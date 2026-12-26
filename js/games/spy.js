// CASUS KİM? — Herkes aynı mekânda, casus hariç. Sorularla casusu bul; casus da mekânı.
import { html, useState, useEffect } from '../lib.js';
import { shuffle, pick, store, trLower, rid, halfStep } from '../core/util.js';
import { packsFor } from '../content/index.js';
import { KLASIK_SPY } from '../content/spy.js';
import { drawCards } from '../content/fresh.js';
import { Timer, Reveal, PlayerGrid, Scoreboard, Banner, timeLeft } from '../ui.js';

const isAdmin = (actor) => actor === 'host';

function startTimer(st, ms) {
  st.timer = { running: true, deadline: Date.now() + ms, remaining: ms };
}
function pause(st) {
  if (st.timer && st.timer.running) st.timer = { running: false, remaining: Math.max(0, st.timer.deadline - Date.now()) };
}
function resume(st) {
  if (st.timer && !st.timer.running) st.timer = { running: true, deadline: Date.now() + st.timer.remaining, remaining: st.timer.remaining };
}

function buildPool(packIds, mode) {
  if (mode === 'klasik') return KLASIK_SPY.map((it) => ({ name: it.name, roles: it.roles, cat: it.cat, catName: it.catName }));
  const pool = [];
  for (const p of packsFor('spy')) {
    if (!packIds.includes(p.id)) continue;
    for (const it of p.items) pool.push({ name: it.name, roles: it.roles, cat: p.id, catName: p.name });
  }
  return pool;
}

function newRound(st) {
  st.round++;
  const [loc] = drawCards('spy', st.pool);
  const s = st.s;
  let list;
  if (s.listScope === 'cats') list = st.pool.map((l) => l.name);
  else {
    const n = +s.listScope;
    list = shuffle(st.pool.filter((l) => l.name !== loc.name)).slice(0, n - 1).map((l) => l.name).concat(loc.name);
  }
  st.list = [...new Set(list)].sort((a, b) => a.localeCompare(b, 'tr'));
  const n = st.players.length;
  const want = s.spies === 'auto' ? (n >= 9 ? 2 : 1) : +s.spies;
  const spyCount = Math.max(1, Math.min(want, n - 2));
  const order = shuffle(st.players);
  st.spies = order.slice(0, spyCount);
  st.gone = []; // bu turda oyundan çıkan casuslar
  const roles = shuffle(loc.roles);
  st.roles = {};
  let i = 0;
  for (const p of shuffle(st.players)) if (!st.spies.includes(p)) st.roles[p] = roles[i++ % roles.length];
  st.loc = { name: loc.name, catName: loc.catName };
  st.phase = 'reveal';
  st.seen = {};
  st.first = pick(st.players);
  st.timer = { running: false, remaining: s.minutes * 60000 };
  st.accuse = null;
  st.accUsed = {};
  st.votes = {};
  st.guess = null;
  st.result = null;
  st.log = [];
}

function finish(st, winner, reason, pts) {
  pause(st);
  st.phase = 'result';
  st.result = { winner, reason, pts };
  for (const [pid, v] of Object.entries(pts)) st.scores[pid] = (st.scores[pid] || 0) + v;
}
const townPts = (st, bonusPid) => {
  const pts = {};
  for (const p of st.players) if (!st.spies.includes(p)) pts[p] = 1 + (p === bonusPid ? 1 : 0);
  return pts;
};
const spyPts = (st, n) => Object.fromEntries(st.spies.map((p) => [p, n]));

function convict(st, target, by) {
  const N = st.names;
  if (st.spies.includes(target)) {
    if (st.s.lastChance) {
      st.phase = 'spyguess';
      st.guess = { by: target, mode: 'last', accuser: by };
      pause(st);
      st.log.push(`${N[target]} casus olarak yakalandı! Son bir tahmin hakkı var…`);
    } else finish(st, 'town', `${N[target]} casus olarak yakalandı!`, townPts(st, by));
  } else {
    finish(st, 'spy', `${N[target]} masumdu! Yanlış kişi suçlandı.`, spyPts(st, 4));
  }
}

function tally(st) {
  const counts = {};
  for (const t of Object.values(st.votes)) counts[t] = (counts[t] || 0) + 1;
  const arr = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (!arr.length || (arr[1] && arr[1][1] === arr[0][1])) {
    finish(st, 'spy', 'Oylar bölündü, kimse suçlanamadı. Casus sıyrıldı!', spyPts(st, 2));
  } else convict(st, arr[0][0], null);
}

const game = {
  id: 'spy',
  name: 'Casus Kim?',
  emoji: '🕵️',
  color: '#ff6b4a',
  min: 3,
  max: 20,
  tagline: 'Herkes aynı mekânda — biri hariç. Sorularla casusu yakala.',
  rules: [
    ['Amaç', 'Bir oyuncu hariç herkes aynı gizli mekânı (ve orada bir rolü) görür. O oyuncu casustur ve mekânı bilmez. Masadakiler casusu bulmaya, casus ise mekânı tahmin etmeye çalışır.'],
    ['Akış', 'İlk soruyu sistemin seçtiği kişi sorar: bir oyuncuya mekânla ilgili bir soru yöneltir. Cevaplayan sıradaki soruyu sorar (soran kişiye geri soru sorulamaz). Sorular casusa mekânı ele vermeyecek kadar belirsiz, ama casusu açığa çıkaracak kadar net olmalı.'],
    ['Suçlama', 'Süre içinde herkes bir kez “Suçla” diyebilir. Suçlanan hariç herkes EVET derse oylama tamamlanır ve suçlunun kimliği açılır. Bir HAYIR bile suçlamayı düşürür ve oyun devam eder.'],
    ['Casusun hamlesi', 'Casus istediği an oyunu durdurup mekânı tahmin edebilir. Bilirse kazanır, bilemezse kaybeder.'],
    ['Süre biterse', 'Herkes gizli oy verir. En çok oyu alan kişi suçlanır; eşitlik olursa casus kazanır. Ayar açıksa yakalanan casusun son bir tahmin hakkı olur.'],
    ['Puanlar', 'Casus: süre biterken sıyrılırsa +2, masum biri suçlanırsa +4, mekânı kendisi doğru tahmin ederse +4, son şansta bilirse +2. Masadakiler: casus yakalanırsa herkes +1, suçlamayı başlatan ek +1.'],
    ['İpucu', 'Mekân listesinde mekânların üzerine dokunarak eleyebilirsin; bu sadece senin ekranında görünür.'],
    ['Gizlilik', 'Kart kapalıyken herkesin telefonu aynı görünür. Casusun “Mekânı tahmin et” düğmesi kartın içindedir; kart 10 saniye sonra kendiliğinden kapanır.'],
  ],
  schema: [
    { key: 'mode', type: 'select', label: 'Mod', options: [['klasik', '🏙️ Klasik'], ['ozel', '🎛️ Kategori seç']], help: 'Klasik: sadece gerçek hayattan, herkesin bildiği 107 gündelik mekân (oyun/film/fantastik yok). Kategori seç: istediğin kategorileri karıştır.' },
    { key: 'packs', type: 'packs', content: 'spy', label: 'Kategoriler', help: 'Oyun başlamadan hangi mekân türlerinin geleceğini seç', show: (s) => s.mode === 'ozel' },
    { key: 'spies', type: 'select', label: 'Casus sayısı', options: [['auto', 'Otomatik'], [1, '1'], [2, '2'], [3, '3']], help: 'Otomatik: 9+ oyuncuda 2 casus' },
    { key: 'minutes', type: 'number', label: 'Tur süresi', min: 1, step: halfStep, max: 20, unit: 'dk' },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 1, max: 20 },
    { key: 'listScope', type: 'select', label: 'Mekân listesi', options: [['cats', 'Seçilen tüm mekânlar'], ['30', 'Rastgele 30'], ['20', 'Rastgele 20']], help: 'Liste küçüldükçe casusun işi kolaylaşır' },
    { key: 'showRoles', type: 'toggle', label: 'Oyunculara rol ver', help: 'Kapalıysa sadece mekân gösterilir' },
    { key: 'spyHint', type: 'toggle', label: 'Casus kategoriyi bilsin', help: 'Örn. “Yeme & İçme” — acemi casuslar için' },
    { key: 'spiesKnow', type: 'toggle', label: 'Casuslar birbirini tanısın', show: (s) => s.spies === 'auto' || +s.spies > 1 },
    { key: 'lastChance', type: 'toggle', label: 'Yakalanan casusa son tahmin hakkı' },
  ],
  defaults: { mode: 'klasik', packs: ['sehir', 'yemek', 'tatil', 'oyunlar'], spies: 'auto', minutes: 8, rounds: 5, listScope: 'cats', showRoles: true, spyHint: false, spiesKnow: true, lastChance: true },
  validate(s) {
    const pool = buildPool(s.packs || [], s.mode);
    if (pool.length < 2) return 'En az bir kategori seç (en az 2 mekân gerekli).';
    return null;
  },

  setup(players, s) {
    const st = {
      players: players.map((p) => p.id),
      names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      s: { ...s },
      pool: buildPool(s.packs || [], s.mode),
      scores: Object.fromEntries(players.map((p) => [p.id, 0])),
      round: 0,
      gid: rid(6), // üstü çizilen mekânlar başka oyuna taşınmasın
    };
    newRound(st);
    return st;
  },

  act(st, actor, a, ctx) {
    const me = actor;
    const inGame = st.players.includes(me);
    const N = st.names;
    switch (a.type) {
      case 'seen':
        if (inGame) st.seen[me] = true;
        if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) {
          st.phase = 'play';
          startTimer(st, st.timer.remaining);
        }
        break;
      case 'start':
        if (isAdmin(actor) && st.phase === 'reveal') {
          st.phase = 'play';
          startTimer(st, st.timer.remaining);
        }
        break;
      case 'pause':
        if (isAdmin(actor) && st.phase === 'play') pause(st);
        break;
      case 'resume':
        if (isAdmin(actor) && st.phase === 'play') resume(st);
        break;
      case 'addTime':
        if (isAdmin(actor) && st.timer) {
          if (st.timer.running) st.timer.deadline += 60000;
          else st.timer.remaining += 60000;
        }
        break;
      case 'endTime':
        if (isAdmin(actor) && st.phase === 'play') {
          pause(st);
          st.timer.remaining = 0;
          st.phase = 'final';
          st.votes = {};
        }
        break;
      case 'accuse':
        if (st.phase !== 'play' || !inGame || st.accUsed[me] || a.target === me || !st.players.includes(a.target)) break;
        st.accuse = { by: me, target: a.target, votes: { [me]: true } };
        st.phase = 'accuse';
        pause(st);
        break;
      case 'vote': {
        if (st.phase !== 'accuse' || !inGame || me === st.accuse.target) break;
        st.accuse.votes[me] = !!a.yes;
        if (!a.yes) {
          st.log.push(`${N[st.accuse.by]} → ${N[st.accuse.target]} suçlaması reddedildi (${N[me]} hayır dedi).`);
          st.accUsed[st.accuse.by] = true;
          st.accuse = null;
          st.phase = 'play';
          resume(st);
          break;
        }
        const voters = st.players.filter((p) => p !== st.accuse.target);
        if (voters.every((p) => st.accuse.votes[p])) {
          const { target, by } = st.accuse;
          st.accUsed[by] = true;
          st.accuse = null;
          convict(st, target, by);
        }
        break;
      }
      case 'cancelAccuse':
        if (isAdmin(actor) && st.phase === 'accuse') {
          st.accUsed[st.accuse.by] = true;
          st.accuse = null;
          st.phase = 'play';
          resume(st);
        }
        break;
      case 'spyGuess':
        // casus kendi tahminini başlatır
        if (st.phase === 'play' && st.spies.includes(me)) {
          pause(st);
          st.phase = 'spyguess';
          st.guess = { by: me, mode: 'self' };
        }
        break;
      case 'localSpyGuess':
        // tek telefon modunda: telefon casusa verilir
        if (isAdmin(actor) && st.phase === 'play') {
          pause(st);
          st.phase = 'spyguess';
          st.guess = { by: st.spies[0], mode: 'self' };
        }
        break;
      case 'cancelGuess':
        if ((me === (st.guess && st.guess.by) || isAdmin(actor)) && st.phase === 'spyguess' && st.guess.mode === 'self') {
          st.guess = null;
          st.phase = 'play';
          resume(st);
        }
        break;
      case 'guessLoc': {
        if (st.phase !== 'spyguess' || (me !== st.guess.by && !st.spies.includes(me))) break;
        const ok = trLower(a.name) === trLower(st.loc.name);
        st.guess.answer = a.name;
        if (st.guess.mode === 'self') {
          if (ok) finish(st, 'spy', `${N[me]} mekânı doğru tahmin etti: ${st.loc.name}!`, spyPts(st, 4));
          else finish(st, 'town', `${N[me]} “${a.name}” dedi ama mekân ${st.loc.name} idi.`, townPts(st));
        } else {
          if (ok) finish(st, 'spy', `${N[me]} yakalandı ama son anda mekânı bildi: ${st.loc.name}!`, spyPts(st, 2));
          else finish(st, 'town', `${N[me]} yakalandı ve “${a.name}” dedi — yanlış!`, townPts(st, st.guess.accuser));
        }
        break;
      }
      case 'skipGuess':
        // casusun bağlantısı koptuysa: tahmin yanlış sayılır
        if (isAdmin(actor) && st.phase === 'spyguess') {
          st.guess.answer = '— (tahmin yapılmadı)';
          finish(st, 'town', `${N[st.guess.by]} tahmin yapamadı.`, townPts(st, st.guess.accuser));
        }
        break;
      case 'finalVote':
        if (st.phase !== 'final' || !inGame || a.target === me || !st.players.includes(a.target)) break;
        st.votes[me] = a.target;
        if (st.players.every((p) => st.votes[p])) tally(st);
        break;
      case 'forceTally':
        if (isAdmin(actor) && st.phase === 'final') tally(st);
        break;
      case 'decide':
        // grup kararı (tek telefon / moderatör): hedef null => kimse suçlanmadı
        if (!isAdmin(actor) || !['play', 'final', 'accuse'].includes(st.phase)) break;
        st.accuse = null;
        if (!a.target) finish(st, 'spy', 'Kimse suçlanamadı. Casus sıyrıldı!', spyPts(st, 2));
        else convict(st, a.target, a.by || null);
        break;
      case 'next':
        if (isAdmin(actor) && st.phase === 'result') {
          if (st.round >= st.s.rounds) st.phase = 'over';
          else newRound(st);
        }
        break;
      case 'more':
        if (isAdmin(actor) && (st.phase === 'over' || st.phase === 'result')) {
          st.s.rounds = Math.max(st.s.rounds, st.round) + 1;
          newRound(st);
        }
        break;
    }
  },

  tick(st) {
    if (st.phase === 'play' && st.timer.running && st.timer.deadline <= Date.now()) {
      pause(st);
      st.timer.remaining = 0;
      st.phase = 'final';
      st.votes = {};
      return true;
    }
    return false;
  },

  pending(st) {
    if (st.phase === 'reveal') return st.players.filter((p) => !st.seen[p]).map((pid) => ({ pid }));
    if (st.phase === 'spyguess') return [{ pid: st.guess.by, anon: st.guess.mode === 'self', label: st.guess.mode === 'self' ? 'Telefonu CASUSA ver 🤫' : null }];
    return [];
  },

  common(st) {
    const N = st.names;
    return {
      phase: st.phase,
      round: st.round,
      rounds: st.s.rounds,
      timer: st.timer,
      first: N[st.first],
      list: st.list,
      gid: st.gid,
      players: st.players.map((id) => ({ id, name: N[id] })),
      seenCount: Object.keys(st.seen).length,
      total: st.players.length,
      spyCount: st.spies.length,
      accuse: st.accuse && {
        by: N[st.accuse.by], target: N[st.accuse.target], targetId: st.accuse.target,
        yes: Object.values(st.accuse.votes).filter(Boolean).length,
        need: st.players.length - 1,
        waiting: st.players.filter((p) => p !== st.accuse.target && st.accuse.votes[p] === undefined).map((p) => N[p]),
      },
      voted: Object.keys(st.votes).length,
      notVoted: st.players.filter((p) => !st.votes[p]).map((p) => N[p]),
      guessBy: st.guess && (st.guess.mode === 'last' ? N[st.guess.by] : null),
      guessMode: st.guess && st.guess.mode,
      log: st.log.slice(-4),
      result: ['result', 'over'].includes(st.phase) && st.result ? {
        ...st.result,
        loc: st.loc.name,
        cat: st.loc.catName,
        spies: [...st.spies.map((p) => N[p]), ...(st.gone || []).map((p) => `${N[p]} (ayrıldı)`)],
        roles: st.players.map((p) => ({ name: N[p], role: st.spies.includes(p) ? '🕵️ Casus' : st.roles[p] })),
        votes: Object.entries(st.votes).map(([a, b]) => `${N[a]} → ${N[b]}`),
        answer: st.guess && st.guess.answer,
      } : null,
      scores: st.players.map((p) => ({ name: N[p], score: st.scores[p] })).sort((a, b) => b.score - a.score),
      local: undefined,
    };
  },
  playerView(st, pid) {
    const isSpy = st.spies.includes(pid);
    return {
      ...game.common(st),
      isSpy,
      loc: isSpy ? null : st.loc.name,
      role: isSpy ? null : st.s.showRoles ? st.roles[pid] : null,
      hint: isSpy && st.s.spyHint ? st.loc.catName : null,
      partners: isSpy && st.s.spiesKnow ? st.spies.filter((p) => p !== pid).map((p) => st.names[p]) : [],
      seen: !!st.seen[pid],
      canAccuse: st.phase === 'play' && !st.accUsed[pid],
      myVote: st.accuse ? st.accuse.votes[pid] : undefined,
      amTarget: st.accuse && st.accuse.targetId === pid,
      myFinal: st.votes[pid] || null,
      guessing: st.phase === 'spyguess' && (st.guess.by === pid || (st.guess.mode === 'self' && isSpy && st.guess.by === pid)),
      key: `${st.round}`,
    };
  },
  tableView(st) {
    return game.common(st);
  },

  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    delete st.seen[pid];
    delete st.votes[pid];
    for (const k of Object.keys(st.votes)) if (st.votes[k] === pid) delete st.votes[k];
    if (st.first === pid && st.players.length) st.first = pick(st.players);
    if (st.spies.includes(pid)) {
      st.spies = st.spies.filter((p) => p !== pid);
      (st.gone ||= []).push(pid);
      if (!st.spies.length && !['result', 'over'].includes(st.phase)) return finish(st, 'town', `${st.names[pid]} (casus) oyundan ayrıldı.`, {});
    }
    if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) {
      st.phase = 'play';
      startTimer(st, st.timer.remaining);
    } else if (st.phase === 'accuse' && st.accuse) {
      if (st.accuse.target === pid || st.accuse.by === pid) {
        st.accuse = null;
        st.phase = 'play';
        resume(st);
      } else {
        delete st.accuse.votes[pid];
        if (st.players.filter((p) => p !== st.accuse.target).every((p) => st.accuse.votes[p])) {
          const { target, by } = st.accuse;
          st.accUsed[by] = true;
          st.accuse = null;
          convict(st, target, by);
        }
      }
    } else if (st.phase === 'spyguess' && st.guess && st.guess.by === pid) finish(st, 'town', `${st.names[pid]} oyundan ayrıldı.`, {});
    else if (st.phase === 'final' && st.players.every((p) => st.votes[p])) tally(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- Ekranlar ----------------

function LocationList({ v, pickMode, onPick }) {
  const key = `larrp.spyX.${v.gid}.${v.me}.${v.round}`;
  const [crossed, setCrossed] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(key) || '{}'); } catch { return {}; }
  });
  const [q, setQ] = useState('');
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(crossed)); } catch {}
  }, [crossed]);
  const items = v.list.filter((n) => !q || trLower(n).includes(trLower(q)));
  return html`<div class="card">
    <div class="row between"><h3>${pickMode ? 'Mekânı seç' : 'Olası mekânlar'} <small>(${v.list.length})</small></h3>
      ${!pickMode && Object.keys(crossed).length > 0 && html`<button class="btn xs ghost" onClick=${() => setCrossed({})}>Temizle</button>`}</div>
    ${v.list.length > 12 && html`<input class="search" placeholder="Ara…" value=${q} onInput=${(e) => setQ(e.target.value)} />`}
    <div class="loclist">
      ${items.map((n) => html`<button class=${`loc ${crossed[n] ? 'x' : ''}`} onClick=${() => {
          if (pickMode) onPick(n);
          else setCrossed({ ...crossed, [n]: !crossed[n] });
        }}>${n}</button>`)}
    </div>
    ${!pickMode && html`<small class="muted">Dokunarak üstünü çiz — sadece sen görürsün.</small>`}
  </div>`;
}

// Kart kapalıyken herkesin telefonu birebir aynı görünür; casusun tahmin düğmesi kartın İÇİNDE.
function RoleCard({ v, act }) {
  return html`<${Reveal} cover="Kartını görmek için dokun" key=${v.key} autoHide=${v.phase === 'reveal' ? 0 : 10}>
    ${v.isSpy
      ? html`<div class="role spy"><div class="role-emoji">🕵️</div><div class="role-title">CASUSSUN</div>
          <p>Mekânı bilmiyorsun. Soruları dinle, çaktırma, mekânı tahmin et.</p>
          ${v.hint && html`<div class="pill">Kategori ipucu: <b>${v.hint}</b></div>`}
          ${v.partners.length > 0 && html`<div class="pill">Diğer casus: <b>${v.partners.join(', ')}</b></div>`}
          ${v.phase === 'play' && act && html`<button class="btn accent block mt" onClick=${(e) => {
            e.stopPropagation();
            if (confirm('Oyunu durdurup mekânı tahmin etmek istiyor musun? Yanlışsa kaybedersin!')) act({ type: 'spyGuess' });
          }}>🎯 Mekânı tahmin et</button>`}
        </div>`
      : html`<div class="role"><div class="role-emoji">📍</div><div class="role-sub">Mekân</div><div class="role-title">${[v.loc]}</div>
          ${v.role && html`<div class="role-sub">Rolün</div><div class="role-role">${v.role}</div>`}
          <p class="muted">Aranızda ${v.spyCount > 1 ? `${v.spyCount} casus` : 'bir casus'} var.</p>
        </div>`}
  <//>`;
}

function Result({ v }) {
  const r = v.result;
  return html`<div class=${`result ${r.winner === 'spy' ? 'spywin' : 'townwin'}`}>
    <div class="result-emoji">${r.winner === 'spy' ? '🕵️' : '🎉'}</div>
    <h2>${r.winner === 'spy' ? 'Casus kazandı!' : 'Casus yakalandı!'}</h2>
    <p>${r.reason}</p>
  </div>
  <div class="card">
    <div class="kv"><span>Mekân</span><b>${[r.loc]}</b></div>
    <div class="kv"><span>Kategori</span><b>${r.cat}</b></div>
    <div class="kv"><span>Casus</span><b>${r.spies.join(', ')}</b></div>
    ${r.answer && html`<div class="kv"><span>Casusun tahmini</span><b>${[r.answer]}</b></div>`}
    <details><summary>Herkesin rolü</summary>
      ${r.roles.map((x) => html`<div class="kv"><span>${x.name}</span><b>${x.role}</b></div>`)}
      ${r.votes.length > 0 && html`<h4>Oylar</h4>${r.votes.map((x) => html`<div class="muted">${x}</div>`)}`}
    </details>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const [mode, setMode] = useState(null); // 'accuse'
  const ph = v.phase;
  if (ph === 'result' || ph === 'over') {
    return html`<div class="stack">
      <${Result} v=${v} />
      <${Scoreboard} scores=${v.scores} title=${ph === 'over' ? 'Final puanları' : `Tur ${v.round}/${v.rounds} sonrası`} />
      <p class="muted center">Sonraki tur için moderatörü bekle.</p>
    </div>`;
  }
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${ph !== 'reveal' && html`<${Timer} t=${v.timer} />`}</div>
    <${RoleCard} v=${v} act=${act} />
    ${ph === 'reveal' && (v.seen
      ? html`<${Banner}>Diğerleri bekleniyor… (${v.seenCount}/${v.total})<//>`
      : html`<button class="btn primary block" onClick=${() => act({ type: 'seen' })}>Kartımı gördüm ✓</button>`)}

    ${ph === 'play' && html`
      <${Banner}>İlk soruyu <b>${v.first}</b> soruyor.<//>
      ${v.log.length > 0 && html`<div class="log">${v.log.map((l) => html`<div>${l}</div>`)}</div>`}
      ${mode === 'accuse'
        ? html`<div class="card"><h3>Kimi suçluyorsun?</h3>
            <${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} onPick=${(id) => { if (confirm(`${v.players.find((p) => p.id === id).name} casus diye suçlansın mı? (Tur başına bir hakkın var)`)) { act({ type: 'accuse', target: id }); setMode(null); } }} />
            <button class="btn ghost block" onClick=${() => setMode(null)}>Vazgeç</button></div>`
        : html`<div class="row gap">
            <button class="btn danger grow" disabled=${!v.canAccuse} onClick=${() => setMode('accuse')}>🚨 ${v.canAccuse ? 'Suçla' : 'Suçlama hakkın bitti'}</button>
          </div>`}
      <${LocationList} v=${v} />`}

    ${ph === 'accuse' && v.accuse && html`<div class="card alert">
      <h3>🚨 ${v.accuse.by}, ${v.accuse.target} kişisini suçladı!</h3>
      ${v.amTarget
        ? html`<p>Seni suçluyorlar! Kendini savun. Oylama sürüyor (${v.accuse.yes}/${v.accuse.need} evet).</p>`
        : v.myVote === undefined
          ? html`<p>${v.accuse.target} casus mu? Herkes EVET derse kimliği açılır. Tek HAYIR suçlamayı düşürür.</p>
              <div class="row gap"><button class="btn good grow" onClick=${() => act({ type: 'vote', yes: true })}>EVET, casus</button>
              <button class="btn danger grow" onClick=${() => act({ type: 'vote', yes: false })}>HAYIR</button></div>`
          : html`<p>Oyun kaydedildi. Bekleniyor: ${v.accuse.waiting.join(', ') || '—'}</p>`}
    </div>`}

    ${ph === 'final' && html`<div class="card alert">
      <h3>⏰ Süre doldu! Casus kim?</h3>
      ${v.myFinal
        ? html`<p>Oyun: <b>${v.players.find((p) => p.id === v.myFinal).name}</b>. Bekleniyor: ${v.notVoted.join(', ')}</p>`
        : html`<${PlayerGrid} players=${v.players.filter((p) => p.id !== v.me)} onPick=${(id) => act({ type: 'finalVote', target: id })} />`}
    </div>`}

    ${ph === 'spyguess' && (v.guessing
      ? html`<div class="stack">
          <${Banner} kind="warn">${v.guessMode === 'last' ? 'Yakalandın! Son şans: mekân neydi?' : 'Mekânı seç. Yanlışsa kaybedersin!'}<//>
          ${v.guessMode === 'self' && html`<button class="btn ghost block" onClick=${() => act({ type: 'cancelGuess' })}>Vazgeç, oyuna dön</button>`}
          <${LocationList} v=${v} pickMode onPick=${(n) => confirm(`“${n}” son kararın mı?`) && act({ type: 'guessLoc', name: n })} />
        </div>`
      : html`<${Banner} kind="warn">${v.guessBy ? `${v.guessBy} son tahminini yapıyor…` : 'Casus kendini açık etti ve mekânı tahmin ediyor!'}<//>`)}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const [picker, setPicker] = useState(null); // 'decide'
  const ph = v.phase;
  const host = (a) => act(a);

  if (ph === 'result' || ph === 'over') {
    return html`<div class="stack">
      <${Result} v=${v} />
      <${Scoreboard} scores=${v.scores} title=${ph === 'over' ? '🏆 Final puanları' : `Tur ${v.round}/${v.rounds} sonrası`} />
      <div class="row gap">
        ${ph === 'result' && html`<button class="btn primary grow" onClick=${() => host({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçları gör' : 'Sonraki tur →'}</button>`}
        ${ph === 'over' && html`<button class="btn primary grow" onClick=${() => host({ type: 'more' })}>Bir tur daha</button>`}
      </div>
    </div>`;
  }
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span><span class="tag">${v.total} oyuncu · ${v.spyCount} casus</span></div>
    ${ph === 'reveal' && html`<div class="card center">
      <h2>Kartlara bakın</h2>
      <p>${v.seenCount}/${v.total} oyuncu kartını gördü.</p>
      <button class="btn primary" onClick=${() => host({ type: 'start' })}>Beklemeden başlat ▶</button>
    </div>`}
    ${ph !== 'reveal' && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'play' && html`
      <${Banner}>İlk soruyu <b>${v.first}</b> soruyor.<//>
      ${v.log.length > 0 && html`<div class="log">${v.log.map((l) => html`<div>${l}</div>`)}</div>`}
      <div class="row gap wrap">
        ${v.timer.running
          ? html`<button class="btn ghost" onClick=${() => host({ type: 'pause' })}>⏸ Duraklat</button>`
          : html`<button class="btn ghost" onClick=${() => host({ type: 'resume' })}>▶ Devam</button>`}
        <button class="btn ghost" onClick=${() => host({ type: 'addTime' })}>+1 dk</button>
        <button class="btn ghost" onClick=${() => confirm('Süre bitirilip oylamaya geçilsin mi?') && host({ type: 'endTime' })}>⏭ Süreyi bitir</button>
        ${local && html`<button class="btn danger" onClick=${() => setPicker('decide')}>🚨 Suçlama (grup kararı)</button>
          <button class="btn accent" onClick=${() => confirm('Casus mekânı tahmin etmek istiyor mu? Telefonu casusa vereceksiniz.') && host({ type: 'localSpyGuess' })}>🎯 Casus tahmin edecek</button>`}
      </div>`}
    ${ph === 'accuse' && v.accuse && html`<div class="card alert">
      <h2>🚨 ${v.accuse.by} → ${v.accuse.target}</h2>
      <p>Oylama: ${v.accuse.yes}/${v.accuse.need} evet. Bekleniyor: ${v.accuse.waiting.join(', ')}</p>
      <button class="btn ghost" onClick=${() => host({ type: 'cancelAccuse' })}>Suçlamayı iptal et</button>
    </div>`}
    ${ph === 'final' && html`<div class="card alert">
      <h2>⏰ Süre doldu — oylama</h2>
      ${local
        ? html`<p>Hep birlikte tartışın ve aynı anda parmakla gösterin. En çok oy alanı seçin:</p>
            <${PlayerGrid} players=${v.players} onPick=${(id) => confirm('Bu kişi suçlansın mı?') && host({ type: 'decide', target: id })} />
            <button class="btn ghost block" onClick=${() => host({ type: 'decide', target: null })}>Oylar bölündü (casus kazanır)</button>`
        : html`<p>${v.voted}/${v.total} oy verildi. Bekleniyor: ${v.notVoted.join(', ')}</p>
            <button class="btn ghost" onClick=${() => confirm('Gelen oylarla sonuçlandırılsın mı?') && host({ type: 'forceTally' })}>Mevcut oylarla bitir</button>`}
    </div>`}
    ${ph === 'spyguess' && html`<${Banner} kind="warn">${v.guessBy ? `${v.guessBy} son tahminini yapıyor…` : 'Casus mekânı tahmin ediyor…'}<//>
      ${!local && html`<button class="btn xs ghost" onClick=${() => confirm('Casus tahmin yapamıyorsa (bağlantı koptu vb.) tahmin yanlış sayılsın mı?') && host({ type: 'skipGuess' })}>Tahmini atla (yanlış say)</button>`}`}
    ${picker === 'decide' && html`<div class="card alert"><h3>Grup kimi suçladı? (herkes hemfikir olmalı)</h3>
      <${PlayerGrid} players=${v.players} onPick=${(id) => { if (confirm('Bu kişinin kimliği açılsın mı?')) { host({ type: 'decide', target: id }); setPicker(null); } }} />
      <button class="btn ghost block" onClick=${() => setPicker(null)}>Vazgeç</button></div>`}
    ${ph !== 'reveal' && html`<div class="card"><h3>Olası mekânlar <small>(${v.list.length})</small></h3>
      <div class="loclist big">${v.list.map((n) => html`<span class="loc static">${n}</span>`)}</div></div>`}
    <${Scoreboard} scores=${v.scores} />
  </div>`;
}
