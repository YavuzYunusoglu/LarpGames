// SESSİZ SİNEMA — Anlatıcı kelimeyi sadece kendi telefonunda görür, konuşmadan anlatır. Takımlı ya da herkes tek.
import { packSign } from '../icons.js';
import { html, useState } from '../lib.js';
import { shuffle, trUpper } from '../core/util.js';
import { sound } from '../core/sound.js';
import { Timer, Banner, PlayerGrid } from '../ui.js';
import { packsFor } from '../content/index.js';
import { drawCards, uniqueCards } from '../content/fresh.js';
import { isAdmin, timerFor, expired, names, zeros, ranked, Podium, TEAMS, teamsForStart, teamField, restart, champion, FixList } from './common.js';

const PTS = { kolay: 1, orta: 2, zor: 3 };

function buildDeck(s) {
  const lv = s.level === 'karisik' ? ['kolay', 'orta', 'zor'] : s.level === 'kolay+' ? ['kolay', 'orta'] : [s.level];
  const out = [];
  for (const p of packsFor('mime')) {
    if (!s.packs.includes(p.id)) continue;
    for (const l of lv) for (const w of p.words[l] || []) {
      out.push({ w, lv: l, cat: p.name, emoji: packSign(p.emoji || '🎭') });
    }
  }
  return uniqueCards('mime', out);
}
const wordCount = (w) => w.trim().split(/\s+/).length;

function nextWord(st) {
  st.pool ||= buildDeck(st.s);
  st.word = drawCards('mime', st.pool)[0];
  st.wordNo = (st.wordNo || 0) + 1;
}
// Anlatıcı oyunda mı ve (takım modunda) tahmin edecek takım arkadaşı var mı?
const canAct = (st, p) => st.players.includes(p) && (st.s.mode !== 'takim' || st.players.some((x) => x !== p && st.teamOf[x] === st.teamOf[p]));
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
  nextWord(st);
  st.phase = 'ready';
  st.timer = null;
}
function endTurn(st) {
  st.phase = 'turnEnd';
  st.timer = null;
  st.lastTurn = { actor: st.actor, log: st.turnLog };
}
// bilinmeyen kelime de puanıyla yazılır: moderatör tur sonunda doğru sayabilir
const miss = (st, last) => st.turnLog.push({ w: st.word.w, ok: false, pts: PTS[st.word.lv] || 1, last });
function award(st, guesser) {
  const pts = PTS[st.word.lv] || 1;
  const team = st.teamOf[st.actor];
  if (st.s.mode === 'takim') st.teamScores[team] += pts;
  else {
    st.scores[st.actor] += pts;
    if (guesser) st.scores[guesser] += pts;
  }
  st.turnLog.push({ w: st.word.w, ok: true, pts, gid: guesser || null, by: guesser ? st.names[guesser] : null });
  if (st.s.perTurn === 'tek') endTurn(st);
  else nextWord(st);
}

const game = {
  id: 'mime',
  name: 'Sessiz Sinema',
  emoji: '🎭',
  color: '#facc15',
  min: 3,
  max: 20,
  tagline: 'Konuşmak yasak! Filmler, diziler, oyunlar, deyimler… Kelime sadece anlatıcının telefonunda.',
  rules: [
    ['Anlatıcı', 'Sırası gelen oyuncu kelimeyi sadece kendi telefonunda görür ve KONUŞMADAN, ses çıkarmadan, harf göstermeden anlatır.'],
    ['Tahmin', 'Takım modunda anlatıcının takım arkadaşları tahmin eder. Bireysel modda herkes tahmin edebilir; bilen ve anlatan puanı paylaşır.'],
    ['Kelime sayısı', 'Ayar açıksa ekranda/telefonlarda kaç kelimeden oluştuğu görünür (parmakla gösterme klasiği).'],
    ['Mod', 'Klasik: her turda tek kelime, süre içinde bilinmeli. Çoklu: süre bitene kadar bilinen her kelime için yenisi gelir.'],
    ['Puan', 'Kolay 1, orta 2, zor 3 puan. Pas hakkı turda sınırlıdır.'],
    ['Zor mod', 'Zor kelimeler çok kelimeli film/oyun adları, atasözleri, soyut kavramlar (Enflasyon, Déjà vu…) ve uzun eylemlerdir. Daha da zorlaştırmak için “Kategoriyi göster”i kapatın.'],
    ['Telefon masada', 'Anlatıcı telefonu masaya bırakıp hareket ederken kelimeyi “🙈 Gizle” ile kapatabilir; “👁️ Göster” ile tekrar bakar.'],
    ['Bilinen hareketler', 'Film: kamera çevirme · Dizi: kutu çizme · Oyun: kumanda tutma · Kelime sayısı: parmaklar · “Kaçıncı kelime”: o kadar parmak, sonra anlatma.'],
    ['Düzeltme', 'Yanlış basılan bir şey varsa moderatör tur sonunda listeden düzeltir; puan hemen değişir.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'mime', label: 'Kategoriler' },
    { key: 'mode', type: 'select', label: 'Oyun şekli', options: [['takim', '👥 İki takım'], ['bireysel', '🙋 Herkes tek']] },
    { ...teamField, show: (s) => s.mode === 'takim' },
    { key: 'perTurn', type: 'select', label: 'Tur başına', options: [['tek', 'Klasik (tek kelime)'], ['coklu', 'Süre bitene kadar']] },
    { key: 'turnTime', type: 'select', label: 'Anlatma süresi', options: [[30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [75, '75 sn'], [90, '90 sn'], [120, '2 dk'], [180, '3 dk']] },
    { key: 'level', type: 'select', label: 'Zorluk', options: [['kolay', 'Kolay'], ['kolay+', 'Kolay+Orta'], ['karisik', 'Karışık'], ['zor', 'Zor']] },
    { key: 'turns', type: 'number', label: 'Herkes kaç kez anlatsın', min: 1, max: 5 },
    { key: 'passes', type: 'number', label: 'Tur başına pas hakkı', min: 0, max: 5 },
    { key: 'showCount', type: 'toggle', label: 'Kelime sayısını göster' },
    { key: 'showCat', type: 'toggle', label: 'Kategoriyi göster', help: 'Kapalıysa tahminciler kategoriyi bilmez — daha zor' },
  ],
  warn: (st) => {
    if (st.s.mode !== 'takim') return null;
    return lonely(st).length
      ? `${lonely(st).join(' ve ')} tarafında tahmin edecek kimse kalmadı; o takımın turları atlanıyor. Oyunu bitirip takımları yeniden kurabilirsin.` : null;
  },
  defaults: { packs: ['film', 'yerli', 'dizi', 'oyun', 'hayvan', 'eylem'], mode: 'takim', randomTeams: false, perTurn: 'tek', turnTime: 90, level: 'kolay+', turns: 2, passes: 2, showCount: true, showCat: true },
  validate(s, n) {
    if (s.mode === 'takim' && n < 4) return 'Takım modu için en az 4 oyuncu gerekli (ya da “Herkes tek” seç).';
    return buildDeck(s).length < 5 ? 'Seçili kategorilerde yeterli kelime yok.' : null;
  },
  setup(players, s) {
    const ids = shuffle(players.map((p) => p.id));
    const teamOf = {};
    const tm = teamsForStart(players.map((p) => p.id), s);
    ids.forEach((p) => (teamOf[p] = s.mode === 'takim' ? tm[p] : null));
    if (s.mode === 'takim' && (ids.filter((p) => tm[p] === 'A').length < 2 || ids.filter((p) => tm[p] === 'B').length < 2))
      throw new Error('Takım modunda her takımda en az 2 kişi olmalı. Ayarlardan takımları düzenle.');
    // anlatma sırası: takımlar dönüşümlü
    let order = [];
    if (s.mode === 'takim') {
      const A = ids.filter((p) => teamOf[p] === 'A'), B = ids.filter((p) => teamOf[p] === 'B');
      const len = Math.max(A.length, B.length);
      for (let t = 0; t < s.turns; t++) for (let i = 0; i < len; i++) order.push(A[i % A.length], B[i % B.length]);
    } else for (let t = 0; t < s.turns; t++) order.push(...ids);
    const st = {
      players: ids, names: names(players), s: { ...s }, teamOf, order, turnNo: -1,
      pool: buildDeck(s), scores: zeros(players), teamScores: { A: 0, B: 0 }, history: [],
    };
    nextTurn(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const isActor = me === st.actor || isAdmin(actor);
    // çift dokunma / geç gelen basış: önceki kelimeye aitse sayılmaz
    if (['got', 'pass', 'giveUp'].includes(a.type) && a.n !== undefined && a.n !== st.wordNo) return;
    switch (a.type) {
      case 'go':
        if (st.phase === 'ready' && isActor) {
          st.phase = 'act';
          st.timer = timerFor(st.s.turnTime);
        }
        break;
      case 'got':
        if (st.phase !== 'act' || !isActor) break;
        if (st.s.mode === 'bireysel' && (!a.guesser || a.guesser === st.actor || !st.players.includes(a.guesser))) break;
        award(st, a.guesser);
        break;
      case 'pass':
        if (st.phase !== 'act' || !isActor || st.passes >= st.s.passes) break;
        st.passes++;
        miss(st);
        nextWord(st);
        break;
      case 'giveUp':
        if (st.phase === 'act' && isActor) {
          miss(st);
          endTurn(st);
        }
        break;
      case 'fix': {
        // moderatör düzeltmesi: eski puan geri alınır, yenisi yazılır
        const l = (st.turnLog || [])[a.i], solo = st.s.mode === 'bireysel', ok = a.kind === 'ok';
        if (!isAdmin(actor) || st.phase !== 'turnEnd' || a.turn !== st.turnNo + 1 || !l || !['ok', 'pass'].includes(a.kind)) break;
        if (ok && solo && (a.guesser === st.actor || !st.players.includes(a.guesser))) break;
        const give = (sign) => {
          if (!l.ok) return;
          if (!solo) st.teamScores[st.teamOf[st.actor]] += sign * l.pts;
          else for (const p of [st.actor, l.gid]) if (p) st.scores[p] += sign * l.pts;
        };
        give(-1);
        const gid = ok && solo ? a.guesser : null;
        Object.assign(l, { ok, gid, by: gid ? st.names[gid] : null, last: false });
        give(1);
        break;
      }
      case 'next':
        if (isAdmin(actor) && st.phase === 'turnEnd') {
          st.history.push(st.lastTurn);
          nextTurn(st);
        }
        break;
      case 'skipActor':
        if (isAdmin(actor) && st.phase === 'ready') nextTurn(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          restart(st, game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s));
        }
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'act') {
      miss(st, true);
      endTurn(st);
      return true;
    }
    return false;
  },
  pending(st) {
    if (st.phase === 'ready' || st.phase === 'act') return [{ pid: st.actor, label: `Anlatıcı: ${st.names[st.actor]}`, note: 'Telefonu al, kelimeye sadece sen bak' }];
    return [];
  },
  common(st) {
    const N = st.names;
    const team = st.teamOf[st.actor];
    return {
      phase: st.phase, mode: st.s.mode, perTurn: st.s.perTurn, timer: st.timer,
      turn: st.turnNo + 1, turns: st.order.length,
      actor: N[st.actor], actorId: st.actor,
      team: team ? TEAMS.find((t) => t.id === team) : null,
      cat: st.word ? (st.s.showCat === false ? '❓ Kategori gizli' : `${st.word.emoji} ${st.word.cat}`) : null,
      count: st.word && st.s.showCount ? wordCount(st.word.w) : null,
      lvl: st.word ? st.word.lv : null,
      passesLeft: st.s.passes - (st.passes || 0),
      turnLog: (st.phase === 'turnEnd' || st.phase === 'act') ? st.turnLog : [],
      teams: TEAMS.map((t) => ({ ...t, score: st.teamScores[t.id], members: st.players.filter((p) => st.teamOf[p] === t.id).map((p) => N[p]) })),
      players: st.players.map((id) => ({ id, name: N[id] })),
      ranking: ranked(st),
      wordNo: st.wordNo,
      nextUp: N[st.order.slice(st.turnNo + 1).find((p) => canAct(st, p))] || null,
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    const amActor = pid === st.actor;
    return {
      ...c,
      amActor,
      word: amActor && st.phase === 'act' ? st.word.w : null,
      myCat: amActor && st.word ? `${st.word.emoji} ${st.word.cat}` : null,
      myTeam: st.teamOf[pid] ? TEAMS.find((t) => t.id === st.teamOf[pid]) : null,
      guessing: st.s.mode === 'takim' ? st.teamOf[pid] === st.teamOf[st.actor] && !amActor : !amActor,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if ((st.phase === 'ready' || st.phase === 'act') && !canAct(st, st.actor)) endTurn(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

function Scores({ v }) {
  if (v.mode === 'takim') {
    return html`<div class="team-scores">${v.teams.map((t) => html`<div class="team-score" style=${`--tc:${t.color}`}><b>${t.score}</b><span>${t.name}</span><small>${t.members.join(', ')}</small></div>`)}</div>`;
  }
  return html`<${Podium} list=${v.ranking} />`;
}

function TurnLog({ v }) {
  if (!v.turnLog.length) return null;
  return html`<div class="card"><h3>Bu tur</h3>${v.turnLog.map((l) => html`<div class="kv"><span>${l.ok ? '✅' : l.last ? '⏰' : '⏭️'} ${[l.w]}</span>${l.ok ? html`<b>+${l.pts}${l.by ? ` (${l.by})` : ''}</b>` : html`<small class="muted">bilinmedi</small>`}</div>`)}</div>`;
}

function Hint({ v, big }) {
  return html`<div class=${`card center mime-hint ${big ? 'big' : ''}`}>
    <div class="mime-cat">${v.cat}</div>
    ${v.count && html`<div class="mime-count">${'▮ '.repeat(v.count).trim()} <small>${v.count} kelime</small></div>`}
  </div>`;
}

function ActorPanel({ v, act }) {
  const [pick, setPick] = useState(false);
  const [hide, setHide] = useState(false);
  return html`<div class="stack">
    <div class=${`card center mime-word ${hide ? 'hid' : ''}`} onClick=${() => setHide(!hide)}>
      <small class="muted">${v.myCat} · ${v.lvl}</small>
      <div class="word">${hide ? '• • • • •' : trUpper(v.word)}</div>
    </div>
    <button class="btn ghost block" onClick=${() => setHide(!hide)}>${hide ? '👁️ Kelimeyi göster' : '🙈 Kelimeyi gizle (telefonu masaya bırakırken)'}</button>
    ${pick
      ? html`<div class="card"><h3>Kim bildi?</h3><${PlayerGrid} players=${v.players.filter((p) => p.id !== v.actorId)} onPick=${(id) => { act({ type: 'got', guesser: id, n: v.wordNo }); setPick(false); }} />
          <button class="btn ghost block" onClick=${() => setPick(false)}>Vazgeç</button></div>`
      : html`<button class="btn good block big" onClick=${() => { sound('good'); v.mode === 'bireysel' ? setPick(true) : act({ type: 'got', n: v.wordNo }); }}>✅ Bildiler!</button>
          <div class="row gap">
            <button class="btn ghost grow" disabled=${v.passesLeft <= 0} onClick=${() => { sound('pass'); act({ type: 'pass', n: v.wordNo }); }}>⏭ Pas (${v.passesLeft})</button>
            <button class="btn ghost grow" onClick=${() => confirm('Tur bitirilsin mi?') && act({ type: 'giveUp', n: v.wordNo })}>🏳️ Bitir</button>
          </div>`}
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><div class="result townwin"><div class="result-emoji">🎬</div><h2>Perde!</h2></div><${Scores} v=${v} /></div>`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span>${v.myTeam && html`<span class="tag" style=${`background:${v.myTeam.color}`}>${v.myTeam.name}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'ready' && (v.amActor
      ? html`<div class="card center"><div class="result-emoji">🎭</div><h2>Sıra sende!</h2><p>Kelimeyi kimseye göstermeden anlatacaksın. Hazır olunca başla — süre işlemeye başlar.</p>
          <button class="btn primary block big" onClick=${() => act({ type: 'go' })}>▶ Başla</button></div>`
      : html`<div class="card center"><h2>Anlatıcı: ${v.actor}</h2>${v.team && html`<p>${v.team.name}</p>`}<p class="muted">Başlamasını bekle…</p></div>`)}
    ${ph === 'act' && (v.amActor
      ? html`<${ActorPanel} v=${v} act=${act} />`
      : html`<${Hint} v=${v} /><${Banner}>${v.guessing ? `🗣️ Tahmin et! ${v.actor} anlatıyor.` : `🤐 Karşı takımın turu — ${v.actor} anlatıyor, sen izle.`}<//>`)}
    ${ph === 'turnEnd' && html`<${TurnLog} v=${v} /><${Scores} v=${v} />${v.nextUp && html`<p class="muted center">Sıradaki: ${v.nextUp}</p>`}`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    const win = v.mode === 'takim' ? [...v.teams].sort((a, b) => b.score - a.score) : null;
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🎬</div>
      <h2>${win ? (win[0].score === win[1].score ? 'Berabere!' : `${win[0].name} kazandı!`) : champion(v.ranking, (n) => `${n} kazandı!`)}</h2></div>
      <${Scores} v=${v} /><button class="btn primary block" onClick=${() => act({ type: v.mode === 'takim' ? '__lobby' : 'again' })}>${v.mode === 'takim' ? 'Yeniden oyna (takımları düzenle)' : 'Yeniden oyna'}</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span><span class="tag">${v.perTurn === 'tek' ? 'Klasik' : 'Çoklu'}</span></div>
    <${Scores} v=${v} />
    ${ph === 'ready' && html`<div class="card center"><h2>🎭 Anlatıcı: ${v.actor}</h2>${v.team && html`<p style=${`color:${v.team.color}`}>${v.team.name}</p>`}
      <p class="muted">${local ? 'Telefonu anlatıcı alsın, kelimeye sadece o baksın.' : 'Anlatıcı telefonundan “Başla”ya bassın.'}</p>
      <div class="row gap center"><button class="btn primary" onClick=${() => act({ type: 'go' })}>▶ Başlat</button><button class="btn ghost" onClick=${() => act({ type: 'skipActor' })}>Bu kişiyi atla</button></div></div>`}
    ${ph === 'act' && html`<${Timer} t=${v.timer} big /><${Hint} v=${v} big />
      <div class="center muted">${v.team ? `${v.team.name} tahmin ediyor` : 'Herkes tahmin edebilir'} · anlatıcı: ${v.actor}</div>
      <${TurnLog} v=${v} />`}
    ${ph === 'turnEnd' && html`<${FixList} title="Bu tur" rows=${v.turnLog.map((l) => ({ w: l.w, kind: l.ok ? 'ok' : 'pass', gid: l.gid, note: l.ok ? `+${l.pts}${l.by ? ` (${l.by})` : ''}` : l.last ? '⏰ Süre doldu' : null }))}
        kinds=${[['ok', '✅', 'Bildiler'], ['pass', '✕', 'Bilinmedi']]} players=${v.mode === 'bireysel' ? v.players.filter((p) => p.id !== v.actorId) : null}
        onFix=${(i, kind, guesser) => act({ type: 'fix', i, kind, guesser, turn: v.turn })} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.nextUp ? `Sıradaki: ${v.nextUp} →` : 'Sonuçlar 🏁'}</button>`}
  </div>`;
}
