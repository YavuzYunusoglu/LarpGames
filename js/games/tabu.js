// TABU — Anlatıcı kelimeyi yasaklı kelimeleri kullanmadan anlatır. Rakip takım kartı görür ve “TABU!” diye basar.
import { html, useState, useEffect } from '../lib.js';
import { trUpper } from '../core/util.js';
import { sound } from '../core/sound.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, TEAMS, resolveTeams, teamField, teamsForStart, FixList } from './common.js';

const LEVELS = { kolay: ['kolay'], orta: ['orta'], zor: ['zor'], 'kolay+': ['kolay', 'orta'], 'orta+': ['orta', 'zor'], karisik: ['kolay', 'orta', 'zor'] };
// zorluğu olmayan (kendi eklenen) kartlar her seviyede gelir
const buildPool = (s) => {
  const lv = LEVELS[s.level] || LEVELS.karisik;
  return poolFrom('tabu', s.packs).filter((c) => !c.lv || lv.includes(c.lv));
};
// TABU basıldıktan hemen sonra gelen basışlar (aynı ihlale iki kişinin basması) yok sayılır
const TABU_COOLDOWN = 2500;

function nextCard(st) {
  st.card = drawFrom(st, 'pool', 'tabu');
  st.cardId = (st.cardId || 0) + 1;
}
// Anlatıcı oyunda mı ve (takım modunda) tahmin edecek takım arkadaşı var mı?
const canAct = (st, p) => st.players.includes(p) && ( st.players.some((x) => x !== p && st.teamOf[x] === st.teamOf[p]));
const lonely = (st) => TEAMS.filter((t) => st.players.filter((p) => st.teamOf[p] === t.id).length < 2).map((t) => t.name);
function nextTurn(st) {
  st.turnNo++;
  while (st.turnNo < st.order.length && !canAct(st, st.order[st.turnNo])) st.turnNo++;
  if (st.turnNo >= st.order.length) {
    st.phase = 'end';
    st.timer = null;
    return;
  }
  st.actor = st.order[st.turnNo];
  st.passes = 0;
  st.turnLog = [];
  nextCard(st);
  st.phase = 'ready';
  st.timer = null;
}
function endTurn(st) {
  // süre bitince elde kalan kart: son anda bilindiyse moderatör listeden doğru sayabilir
  if (st.phase === 'act') st.turnLog.push({ w: st.card.w, kind: 'last', by: null, d: 0 });
  st.phase = 'turnEnd';
  st.timer = null;
}
const teamOfActor = (st) => st.teamOf[st.actor];
const isRival = (st, p) => st.teamOf[p] && st.teamOf[p] !== teamOfActor(st);

const worth = (st, kind) => (kind === 'ok' ? 1 : kind === 'tabu' ? -st.s.penalty : 0);
function mark(st, kind, by) {
  const team = teamOfActor(st);
  const d = worth(st, kind);
  st.teamScores[team] += d;
  if (kind === 'ok') st.scores[st.actor] += 1;
  st.turnLog.push({ w: st.card.w, kind, by: by ? st.names[by] : null, d });
  if (kind === 'tabu') st.lastTabu = { at: Date.now(), by: by ? st.names[by] : st.names[st.actor], w: st.card.w };
  nextCard(st);
}

const game = {
  id: 'tabu',
  name: 'Tabu',
  emoji: '🚫',
  color: '#a855f7',
  min: 4,
  max: 20,
  tagline: 'Kelimeyi yasaklı kelimeleri söylemeden anlat. Rakip takım her an “TABU!” diye basmaya hazır.',
  rules: [
    ['Takımlar', 'İki takım. Takımları oyun başlamadan lobide kurarsınız; “Yeniden oyna”da aynı takımlar hazır gelir.'],
    ['Anlatıcı', 'Sırası gelen oyuncu telefonunda kelimeyi ve 5 yasaklı kelimeyi görür. Yasaklı kelimeleri (ve kelimenin kendisini) söylemeden takımına anlatır. Süre boyunca bilinen her kelimeden sonra yenisi gelir.'],
    ['Düğmeler', 'Anlatıcıda: ✅ Doğru (+1), ⏭ Pas (sınırlı), 🚫 Tabu (ceza). Rakip takımın telefonunda kart ve yasaklı kelimeler görünür; kural ihlali olursa 🚫 TABU! düğmesine basarlar.'],
    ['Gizleme', 'Rakipler isterse kartı kendi telefonlarında gizleyebilir (yanlarındaki tahminciler görmesin diye); TABU! düğmesi yine çalışır.'],
    ['Aynı anda basma', 'İki rakip aynı ihlale aynı anda basarsa sadece ilki sayılır: bir TABU’dan sonraki 2,5 saniye içinde gelen basışlar yok sayılır.'],
    ['Zorluk', 'Kolay: gündelik kelimeler. Orta: biraz daha düşündüren. Zor: soyut kavramlar, niş oyunlar, az bilinen şeyler.'],
    ['Yasaklar', 'Kelimenin ya da yasaklı kelimelerin bir parçasını söylemek, ses taklidi, harf söylemek, “benzer ses” ipucu vermek tabudur.'],
    ['Düzeltme', 'Yanlış basılan bir şey varsa moderatör tur sonunda listeden düzeltir; puan hemen değişir.'],
  ],
  schema: [
    teamField,
    { key: 'packs', type: 'packs', content: 'tabu', label: 'Kart paketleri' },
    { key: 'level', type: 'select', label: 'Zorluk', options: [['kolay', 'Kolay'], ['kolay+', 'Kolay+Orta'], ['orta', 'Orta'], ['orta+', 'Orta+Zor'], ['zor', 'Zor'], ['karisik', 'Karışık']] },
    { key: 'turnTime', type: 'select', label: 'Tur süresi', options: [[30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [75, '75 sn'], [90, '90 sn'], [120, '2 dk']] },
    { key: 'turns', type: 'number', label: 'Herkes kaç kez anlatsın', min: 1, max: 5 },
    { key: 'passLimit', type: 'select', label: 'Tur başına pas', options: [[0, 'Yok'], [3, '3'], [5, '5'], [99, 'Sınırsız']] },
    { key: 'penalty', type: 'select', label: 'Tabu cezası', options: [[0, '0 (kart gider)'], [1, '−1 puan'], [2, '−2 puan']] },
    { key: 'rivalsSee', type: 'toggle', label: 'Rakipler kartı telefonda görsün' },
  ],
  warn: (st) => lonely(st).length
      ? `${lonely(st).join(' ve ')} tarafında tahmin edecek kimse kalmadı; o takımın turları atlanıyor. Oyunu bitirip takımları yeniden kurabilirsin.` : null,
  defaults: { teamMap: {}, randomTeams: false, packs: ['esya', 'yemek', 'hayvan', 'meslek', 'yer', 'eglence', 'oyun', 'spor', 'bizden'], level: 'kolay+', turnTime: 60, turns: 1, passLimit: 3, penalty: 1, rivalsSee: true },
  validate(s) {
    return buildPool(s).length < 10 ? 'Seçili paket ve zorlukta yeterli kart yok.' : null;
  },
  setup(players, s) {
    const ids = players.map((p) => p.id);
    const teamOf = teamsForStart(ids, s);
    const A = ids.filter((p) => teamOf[p] === 'A'), B = ids.filter((p) => teamOf[p] === 'B');
    if (A.length < 2 || B.length < 2) throw new Error('Tabu için her takımda en az 2 kişi olmalı. Ayarlardan takımları düzenle.');
    const order = [];
    const len = Math.max(A.length, B.length);
    for (let t = 0; t < s.turns; t++) for (let i = 0; i < len; i++) order.push(A[i % A.length], B[i % B.length]);
    const st = {
      players: ids, names: names(players), s: { ...s, penalty: +s.penalty, passLimit: +s.passLimit }, teamOf, order, turnNo: -1,
      pool: buildPool(s), teamScores: { A: 0, B: 0 }, scores: zeros(players), history: [],
    };
    nextTurn(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const isActor = me === st.actor || isAdmin(actor);
    switch (a.type) {
      case 'go':
        if (st.phase === 'ready' && isActor) {
          st.phase = 'act';
          st.timer = timerFor(st.s.turnTime);
        }
        break;
      case 'ok':
        if (st.phase === 'act' && isActor && a.cardId === st.cardId) mark(st, 'ok');
        break;
      case 'pass':
        if (st.phase === 'act' && isActor && a.cardId === st.cardId && (st.s.passLimit >= 99 || st.passes < st.s.passLimit)) {
          st.passes++;
          mark(st, 'pass');
        }
        break;
      case 'tabu':
        // anlatıcı kendisi ya da rakip takımdan biri basabilir; aynı karta iki kez ceza yazılmaz,
        // bir TABU'nun hemen ardından gelen ikinci basış (aynı ihlal, yeni kart) da sayılmaz
        if (st.phase !== 'act' || !(isActor || isRival(st, me)) || a.cardId !== st.cardId) break;
        if (st.lastTabu && Date.now() - st.lastTabu.at < TABU_COOLDOWN) break;
        mark(st, 'tabu', isRival(st, me) ? me : null);
        break;
      case 'fix': {
        // moderatör düzeltmesi: yalnız biten turun kendi listesinde
        const l = (st.turnLog || [])[a.i];
        if (!isAdmin(actor) || st.phase !== 'turnEnd' || a.turn !== st.turnNo + 1 || !l || !['ok', 'pass', 'tabu'].includes(a.kind) || l.kind === a.kind) break;
        const d = worth(st, a.kind);
        st.teamScores[teamOfActor(st)] += d - l.d;
        st.scores[st.actor] += (a.kind === 'ok') - (l.kind === 'ok');
        Object.assign(l, { kind: a.kind, d, by: null });
        break;
      }
      case 'next':
        if (isAdmin(actor) && st.phase === 'turnEnd') {
          st.history.push({ actor: st.actor, log: st.turnLog });
          nextTurn(st);
        }
        break;
      case 'skipActor':
        if (isAdmin(actor) && st.phase === 'ready') nextTurn(st);
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'act') {
      endTurn(st);
      return true;
    }
    // TABU bildirimi süresi dolunca görünümden kalksın
    if (st.lastTabu && !st.lastTabu.cleared && Date.now() - st.lastTabu.at >= TABU_COOLDOWN) {
      st.lastTabu.cleared = true;
      return true;
    }
    return false;
  },
  pending(st) {
    if (st.phase === 'ready' || st.phase === 'act') return [{ pid: st.actor, label: `Anlatıcı: ${st.names[st.actor]}`, note: 'Telefonu anlatıcı alsın; rakipler omzunun üstünden yasaklara baksın' }];
    return [];
  },
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if ((st.phase === 'ready' || st.phase === 'act') && !canAct(st, st.actor)) endTurn(st);
  },
  common(st) {
    const N = st.names;
    const team = TEAMS.find((t) => t.id === teamOfActor(st));
    const tl = st.turnLog || [];
    return {
      phase: st.phase, timer: st.timer, turn: st.turnNo + 1, turns: st.order.length,
      actor: N[st.actor], actorId: st.actor, team,
      teams: TEAMS.map((t) => ({ ...t, score: st.teamScores[t.id], members: st.players.filter((p) => st.teamOf[p] === t.id).map((p) => N[p]) })),
      turnLog: tl, okCount: tl.filter((l) => l.kind === 'ok').length, tabuCount: tl.filter((l) => l.kind === 'tabu').length,
      passesLeft: st.s.passLimit >= 99 ? '∞' : st.s.passLimit - (st.passes || 0),
      // son TABU'yu kimin bastığı kısa süre gösterilir (herkes görsün, tekrar basmasın)
      flash: st.phase === 'act' && st.lastTabu && Date.now() - st.lastTabu.at < TABU_COOLDOWN ? st.lastTabu : null,
      nextUp: (() => { for (let i = st.turnNo + 1; i < st.order.length; i++) if (canAct(st, st.order[i])) return N[st.order[i]]; return null; })(),
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    const role = pid === st.actor ? 'actor' : isRival(st, pid) ? 'rival' : 'guesser';
    const see = st.phase === 'act' && (role === 'actor' || (role === 'rival' && st.s.rivalsSee));
    return {
      ...game.common(st), role,
      myTeam: TEAMS.find((t) => t.id === st.teamOf[pid]),
      card: see ? st.card : null, cardId: st.cardId,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

function TabuCard({ card, hidden }) {
  return html`<div class=${`tabu-card ${hidden ? 'hid' : ''}`}>
    <div class="tabu-word">${hidden ? '••••••' : trUpper(card.w)}</div>
    <div class="tabu-ban">${card.ban.map((b) => html`<div>${hidden ? '•••' : b}</div>`)}</div>
  </div>`;
}

function Scores({ v }) {
  return html`<div class="team-scores">${v.teams.map((t) => html`<div class=${`team-score ${v.team && v.team.id === t.id && v.phase !== 'end' ? 'active' : ''}`} style=${`--tc:${t.color}`}><b>${t.score}</b><span>${t.name}</span><small>${t.members.join(', ')}</small></div>`)}</div>`;
}

function TurnLog({ v }) {
  if (!v.turnLog.length) return null;
  const ic = { ok: '✅', pass: '⏭️', tabu: '🚫', last: '⏰' };
  return html`<div class="card"><h3>Bu tur: ✅ ${v.okCount} · 🚫 ${v.tabuCount}</h3>${v.turnLog.slice().reverse().map((l) => html`<div class="kv"><span>${ic[l.kind]} ${[l.w]}</span><small class="muted">${l.kind === 'tabu' && l.by ? `${l.by} bastı` : ''}</small><b>${l.d > 0 ? '+' : ''}${l.d || ''}</b></div>`)}</div>`;
}

function PlayerScreen({ v, act }) {
  const [hide, setHide] = useState(false);
  // TABU'ya basılınca basan dahil herkes duysun
  useEffect(() => { if (v.flash) sound('bad'); }, [v.flash && v.flash.at]);
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Scores} v=${v} /><${Podium2} v=${v} /></div>`;
  return html`<div class="stack">
    <div class="row between"><span class="tag" style=${`background:${v.myTeam.color}`}>${v.myTeam.name}</span><span class="tag">Tur ${v.turn}/${v.turns}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'ready' && (v.role === 'actor'
      ? html`<div class="card center"><div class="result-emoji">🚫</div><h2>Anlatıcı sensin!</h2><p>Takımın: ${v.team.name}. Hazır olunca başla, süre işlemeye başlar.</p>
          <button class="btn primary block big" onClick=${() => act({ type: 'go' })}>▶ Başla</button></div>`
      : html`<div class="card center"><h2>Anlatıcı: ${v.actor}</h2><p style=${`color:${v.team.color}`}>${v.team.name}</p><p class="muted">${v.role === 'rival' ? 'Rakip takım: kural ihlallerini yakala!' : 'Takımın anlatacak — tahmine hazırlan!'}</p></div>`)}
    ${ph === 'act' && v.role === 'actor' && html`
      <${TabuCard} card=${v.card} />
      <button class="btn good block big" onClick=${() => { sound('good'); act({ type: 'ok', cardId: v.cardId }); }}>✅ Doğru</button>
      <div class="row gap">
        <button class="btn ghost grow" disabled=${v.passesLeft === 0} onClick=${() => { sound('pass'); act({ type: 'pass', cardId: v.cardId }); }}>⏭ Pas (${v.passesLeft})</button>
        <button class="btn danger grow" onClick=${() => act({ type: 'tabu', cardId: v.cardId })}>🚫 Tabu</button>
      </div>
      <small class="muted center">Bu tur ✅ ${v.okCount} · 🚫 ${v.tabuCount}</small>`}
    ${ph === 'act' && v.flash && html`<div class="tabu-flash">🚫 TABU! <small>${v.flash.by} bastı · ${[v.flash.w]}</small></div>`}
    ${ph === 'act' && v.role === 'rival' && html`
      ${v.card
        ? html`<${TabuCard} card=${v.card} hidden=${hide} />
            <button class="btn ghost block" onClick=${() => setHide(!hide)}>${hide ? '👁️ Kartı göster' : '🙈 Kartı gizle (yanımdakiler görmesin)'}</button>`
        : html`<${Banner}>Anlatıcıyı dikkatle dinle!<//>`}
      <button class="btn danger block tabu-btn" disabled=${!!v.flash} onClick=${() => act({ type: 'tabu', cardId: v.cardId })}>🚫 TABU!</button>
      <small class="muted center">${v.actor} anlatıyor · ✅ ${v.okCount} · 🚫 ${v.tabuCount}</small>`}
    ${ph === 'act' && v.role === 'guesser' && html`<div class="card center"><div class="result-emoji">🗣️</div><h2>Tahmin et!</h2><p>${v.actor} anlatıyor</p><div class="big-txt">✅ ${v.okCount}</div></div>`}
    ${ph === 'turnEnd' && html`<${TurnLog} v=${v} /><${Scores} v=${v} />${v.nextUp && html`<p class="muted center">Sıradaki: ${v.nextUp}</p>`}`}
  </div>`;
}

const Podium2 = ({ v }) => {
  const [a, b] = v.teams;
  return html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${a.score === b.score ? 'Berabere!' : `${(a.score > b.score ? a : b).name} kazandı!`}</h2></div>`;
};

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><${Podium2} v=${v} /><${Scores} v=${v} />
      <button class="btn primary block big" onClick=${() => act({ type: '__lobby' })}>Yeniden oyna (takımları düzenle)</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span><span class="tag" style=${`background:${v.team.color}`}>${v.team.name} anlatıyor</span></div>
    <${Scores} v=${v} />
    ${ph === 'ready' && html`<div class="card center"><h2>🚫 Anlatıcı: ${v.actor}</h2>
      <p class="muted">${local ? 'Telefonu anlatıcı alsın; rakip takım yanından yasaklı kelimelere baksın.' : 'Anlatıcı telefonundan “Başla”ya bassın.'}</p>
      <div class="row gap center"><button class="btn primary" onClick=${() => act({ type: 'go' })}>▶ Başlat</button><button class="btn ghost" onClick=${() => act({ type: 'skipActor' })}>Bu kişiyi atla</button></div></div>`}
    ${ph === 'act' && v.flash && html`<div class="tabu-flash big">🚫 TABU! <small>${v.flash.by} bastı · ${[v.flash.w]}</small></div>`}
    ${ph === 'act' && html`<${Timer} t=${v.timer} big />
      <div class="center"><h2>${v.actor} anlatıyor — ✅ ${v.okCount} · 🚫 ${v.tabuCount}</h2></div>
      <${TurnLog} v=${v} />`}
    ${ph === 'turnEnd' && html`<${FixList} title=${`Bu tur: ✅ ${v.okCount} · 🚫 ${v.tabuCount}`} rows=${v.turnLog.map((l) => ({ w: l.w, kind: l.kind, note: l.kind === 'last' ? '⏰ Süre doldu' : l.kind === 'tabu' && l.by ? `${l.by} bastı` : null }))}
        kinds=${[['ok', '✅', 'Doğru'], ['pass', '⏭️', 'Pas'], ['tabu', '🚫', 'Tabu']]} onFix=${(i, kind) => act({ type: 'fix', i, kind, turn: v.turn })} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.nextUp ? `Sıradaki: ${v.nextUp} →` : 'Sonuçlar 🏁'}</button>`}
  </div>`;
}
