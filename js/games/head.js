// ALNIMDA NE VAR? — Tahminci kelimeyi göremez, diğerleri anlatır. İki türü var:
//  alin    → kelime yalnız tahmincinin alnındaki telefonda (eğ: bildi, kaldır: pas)
//  telefon → kimse alnına telefon koymaz; kelime tahminci DIŞINDAKİ herkesin telefonunda
import { html, useState, useEffect, useRef } from '../lib.js';
import { shuffle, trUpper, vibrate, clock, fmtTime } from '../core/util.js';
import { Timer, Banner, Icon, useTick, timeLeft } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, restart, champion, Podium, FixList, TEAMS, teamField, teamsForStart } from './common.js';
import { sound } from '../core/sound.js';

function nextCard(st) {
  st.word = drawFrom(st, 'pool', 'head');
  st.cardId = (st.cardId || 0) + 1;
}
const teamed = (st) => st.s.mode === 'takim';
const canAct = (st, p) => st.players.includes(p) && st.players.some((x) => x !== p && (!teamed(st) || st.teamOf[x] === st.teamOf[p]));
const lonely = (st) => TEAMS.filter((t) => st.players.filter((p) => st.teamOf[p] === t.id).length < 2).map((t) => t.name);
// kelimeyi kim anlatır: takım oyununda takım arkadaşları, değilse herkes
const helps = (st, p) => p !== st.actor && (!teamed(st) || st.teamOf[p] === st.teamOf[st.actor]);

function nextTurn(st) {
  st.turnNo++;
  while (st.turnNo < st.order.length && !canAct(st, st.order[st.turnNo])) st.turnNo++;
  st.timer = null;
  st.word = null;
  if (st.turnNo >= st.order.length) {
    st.phase = 'end';
    return;
  }
  st.actor = st.order[st.turnNo];
  st.passes = 0;
  st.log = [];
  st.phase = 'ready';
}
function endTurn(st) {
  if (st.word) st.log.push({ w: st.word, ok: false, last: true });
  st.word = null;
  st.phase = 'turnEnd';
  st.timer = null;
}

const game = {
  id: 'head',
  name: 'Alnımda Ne Var?',
  emoji: '🤔',
  color: '#f59e0b',
  min: 2,
  max: 20,
  tagline: 'Kelimeyi herkes biliyor, bir tek sen bilmiyorsun. Süre bitmeden kaç tanesini bulacaksın?',
  rules: [
    ['İki türü var', '“Alnımda”: telefonu alnına koyarsın, kelime yalnız o telefonda görünür. “Telefonlarda”: alna koymak yok, kelime tahminci dışındaki herkesin kendi telefonunda çıkar.'],
    ['Anlat', 'Diğerleri kelimeyi anlatır, taklit yapar, ipucu verir. Kelimenin kendisini ya da bir parçasını söylemek yasak.'],
    ['Alnımda türü', 'Telefonu yatay tutup ekranı dışarı bakacak şekilde alnına koy. Bilince başını öne EĞ, geçmek için yukarı KALDIR. Sensör çalışmazsa ekranın iki yanına dokunulur.'],
    ['Telefonlarda türü', 'Tahminci doğru bilince anlatanlardan biri “Bildi” düğmesine basar. İki kişi aynı anda basarsa tek sayılır.'],
    ['Puan', 'Süre bitene kadar bilinen her kelime 1 puan. Takım oyununda puan takıma yazılır.'],
    ['Tek telefon', 'Tek telefonda her zaman “Alnımda” türü oynanır; telefon sırayla dolaşır.'],
    ['Düzeltme', 'Yanlış basılan bir şey varsa moderatör tur sonunda listeden düzeltir; puan hemen değişir.'],
  ],
  schema: [
    { key: 'style', type: 'select', label: 'Tür', options: [['alin', '🤳 Alnımda'], ['telefon', '📱 Telefonlarda']], help: 'Alnımda: kelime sadece alındaki telefonda. Telefonlarda: tahminci dışında herkes görür. Tek telefonda hep “Alnımda” oynanır.' },
    { key: 'mode', type: 'select', label: 'Oyun şekli', options: [['bireysel', '🙋 Herkes tek'], ['takim', '👥 İki takım']] },
    { ...teamField, show: (s) => s.mode === 'takim' },
    { key: 'packs', type: 'packs', content: 'head', label: 'Kart paketleri' },
    { key: 'turnTime', type: 'select', label: 'Tur süresi', options: [[20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [75, '75 sn'], [90, '90 sn'], [120, '2 dk']] },
    { key: 'turns', type: 'number', label: 'Herkes kaç kez tahmin etsin', min: 1, max: 5 },
    { key: 'passLimit', type: 'select', label: 'Tur başına pas', options: [[3, '3'], [5, '5'], [99, 'Sınırsız']] },
  ],
  warn: (st) => teamed(st) && lonely(st).length
    ? `${lonely(st).join(' ve ')} tarafında anlatacak kimse kalmadı; o takımın turları atlanıyor. Oyunu bitirip takımları yeniden kurabilirsin.` : null,
  defaults: { style: 'telefon', mode: 'bireysel', teamMap: {}, randomTeams: false, packs: ['yiyecek', 'esya', 'yer', 'hayvan', 'meslek', 'karakter'], turnTime: 60, turns: 1, passLimit: 99 },
  validate(s, n) {
    if (s.mode === 'takim' && n < 4) return 'Takım modu için en az 4 oyuncu gerekli (ya da “Herkes tek” seç).';
    return poolFrom('head', s.packs).length < 10 ? 'Seçili paketlerde yeterli kart yok.' : null;
  },
  setup(players, s, ctx) {
    const ids = players.map((p) => p.id);
    const teamOf = s.mode === 'takim' ? teamsForStart(ids, s) : {};
    let order = [];
    if (s.mode === 'takim') {
      const A = ids.filter((p) => teamOf[p] === 'A'), B = ids.filter((p) => teamOf[p] === 'B');
      if (A.length < 2 || B.length < 2) throw new Error('Takım modunda her takımda en az 2 kişi olmalı. Ayarlardan takımları düzenle.');
      const len = Math.max(A.length, B.length);
      for (let t = 0; t < s.turns; t++) for (let i = 0; i < len; i++) order.push(A[i % A.length], B[i % B.length]);
    } else {
      const mix = shuffle(ids);
      for (let t = 0; t < s.turns; t++) order.push(...mix);
    }
    const st = {
      players: ids, names: names(players), s: { ...s, turnTime: +s.turnTime, passLimit: +s.passLimit }, teamOf, order, turnNo: -1, pool: poolFrom('head', s.packs),
      scores: zeros(players), teamScores: { A: 0, B: 0 }, log: [], local: !!(ctx && ctx.mode === 'local'),
    };
    nextTurn(st);
    return st;
  },
  act(st, actor, a) {
    const isActor = actor === st.actor || isAdmin(actor);
    const forehead = st.local || st.s.style === 'alin';
    // alnında: tahmincinin telefonu sayar; telefonlarda: anlatanlar sayar (tahminci yalnız pas diyebilir)
    const canMark = isAdmin(actor) || (forehead ? actor === st.actor : st.players.includes(actor) && helps(st, actor));
    switch (a.type) {
      case 'go':
        if (st.phase !== 'ready' || !(isActor || (!forehead && canMark))) break;
        nextCard(st);
        st.phase = 'act';
        st.timer = timerFor(st.s.turnTime);
        break;
      case 'ok':
        if (st.phase !== 'act' || a.cardId !== st.cardId || !canMark) break;
        if (teamed(st)) st.teamScores[st.teamOf[st.actor]]++;
        st.scores[st.actor]++;
        st.log.push({ w: st.word, ok: true });
        nextCard(st);
        break;
      case 'pass':
        if (st.phase !== 'act' || a.cardId !== st.cardId || !(canMark || actor === st.actor) || (st.s.passLimit < 99 && st.passes >= st.s.passLimit)) break;
        st.passes++;
        st.log.push({ w: st.word, ok: false });
        nextCard(st);
        break;
      case 'fix': {
        // moderatör düzeltmesi: yalnız biten turun kendi listesinde
        const l = st.log[a.i], ok = a.kind === 'ok';
        if (!isAdmin(actor) || st.phase !== 'turnEnd' || a.turn !== st.turnNo + 1 || !l || !['ok', 'pass'].includes(a.kind) || l.ok === ok) break;
        const d = ok ? 1 : -1;
        if (teamed(st)) st.teamScores[st.teamOf[st.actor]] += d;
        st.scores[st.actor] += d;
        Object.assign(l, { ok, last: false });
        break;
      }
      case 'stop':
        if (isAdmin(actor) && st.phase === 'act') endTurn(st);
        break;
      case 'skipActor':
        if (isAdmin(actor) && st.phase === 'ready') nextTurn(st);
        break;
      case 'next':
        if (isAdmin(actor) && st.phase === 'turnEnd') nextTurn(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') restart(st, game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s, { mode: st.local ? 'local' : 'net' }));
        break;
    }
  },
  tick(st) {
    if (st.phase !== 'act' || !expired(st.timer)) return false;
    endTurn(st);
    return true;
  },
  pending(st) {
    return st.phase === 'ready' || st.phase === 'act' ? [{ pid: st.actor, label: `Tahminci: ${st.names[st.actor]}`, note: 'Telefonu al; kelimeyi görmeden alnına koy' }] : [];
  },
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if ((st.phase === 'ready' || st.phase === 'act') && !canAct(st, st.actor)) endTurn(st);
  },
  common(st) {
    const N = st.names;
    const live = st.phase === 'ready' || st.phase === 'act';
    const forehead = st.local || st.s.style === 'alin';
    let nextUp = null;
    for (let i = st.turnNo + 1; i < st.order.length && !nextUp; i++) if (canAct(st, st.order[i])) nextUp = N[st.order[i]];
    return {
      phase: st.phase, forehead, teamed: teamed(st), timer: st.timer, turn: Math.min(st.turnNo + 1, st.order.length), turns: st.order.length, turnTime: st.s.turnTime,
      actor: N[st.actor], actorId: st.actor, team: live && teamed(st) ? TEAMS.find((t) => t.id === st.teamOf[st.actor]) : null,
      teams: teamed(st) ? TEAMS.map((t) => ({ ...t, score: st.teamScores[t.id], members: st.players.filter((p) => st.teamOf[p] === t.id).map((p) => N[p]) })) : null,
      cardId: st.cardId || 0, ok: st.log.filter((l) => l.ok).length,
      // açık kelime ne masaya ne tahminciye gider; bitince tur dökümü herkese açılır
      log: st.phase === 'turnEnd' ? st.log : null,
      passesLeft: st.s.passLimit >= 99 ? '∞' : st.s.passLimit - (st.passes || 0),
      nextUp, ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    const c = game.common(st);
    const actor = pid === st.actor;
    return {
      ...c, role: actor ? 'actor' : helps(st, pid) ? 'helper' : 'rival',
      word: st.phase === 'act' && (c.forehead ? actor : !actor) ? st.word : null,
    };
  },
  tableView: (st) => game.common(st),
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------- alındaki telefon ----------
// Ekran yukarı mı aşağı mı bakıyor: 1 tavan, 0 karşı, -1 yer (telefon hangi yöne çevrilirse çevrilsin aynı)
const facing = (e) => Math.cos((e.beta * Math.PI) / 180) * Math.cos((e.gamma * Math.PI) / 180);
export async function askTilt() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') return (await DeviceOrientationEvent.requestPermission()) === 'granted';
  } catch { return false; }
  return true;
}
// onTilt('ok' | 'pass'): baş eğilince/kalkınca bir kez; yeniden saymak için telefon dik konuma dönmeli
export function tiltReader(onTilt) {
  let armed = false;
  return (e) => {
    if (e.beta == null || e.gamma == null) return null;
    const z = facing(e);
    if (Math.abs(z) < 0.4) armed = true;
    else if (armed && Math.abs(z) > 0.72) {
      armed = false;
      onTilt(z < 0 ? 'ok' : 'pass');
    }
    return armed;
  };
}

function Forehead({ v, act }) {
  useTick(250);
  const [sensor, setSensor] = useState(null);
  const [flash, setFlash] = useState(null);
  const cur = useRef();
  const busy = useRef(0);
  const mark = (type) => {
    if (cur.current.busy()) return;
    busy.current = Date.now() + 700; // geçiş ekranı bitmeden ikinci sayım olmasın
    if (type === 'pass' && cur.current.v.passesLeft === 0) return;
    setFlash(type);
    setTimeout(() => setFlash(null), 700);
    sound(type === 'ok' ? 'good' : 'pass');
    vibrate(type === 'ok' ? [60, 40, 60] : 40);
    act({ type, cardId: cur.current.v.cardId });
  };
  cur.current = { v, mark, busy: () => Date.now() < busy.current };
  useEffect(() => {
    const read = tiltReader((t) => cur.current.mark(t));
    const f = (e) => { if (read(e) !== null) setSensor(true); };
    window.addEventListener('deviceorientation', f);
    const t = setTimeout(() => setSensor((s) => s || false), 1500);
    document.body.classList.add('no-scroll');
    return () => { window.removeEventListener('deviceorientation', f); clearTimeout(t); document.body.classList.remove('no-scroll'); };
  }, []);
  const left = timeLeft(v.timer);
  const len = (v.word || '').length;
  return html`<div class=${`forehead ${flash || ''}`} role="application" aria-label="Alındaki ekran">
    <div class="fh-turn">
      <button class="fh-side pass" aria-label="Pas" disabled=${v.passesLeft === 0} onClick=${() => mark('pass')}><span>⏭ Pas</span></button>
      <div class="fh-mid"><span class=${`fh-time ${left < 10500 ? 'crit' : ''}`}>${fmtTime(left)}</span>
        <div class=${`fh-word ${len > 22 ? 'xs' : len > 11 ? 's' : ''}`}>${flash === 'ok' ? 'DOĞRU!' : flash === 'pass' ? 'PAS' : trUpper(v.word)}</div>
        <small>✅ ${v.ok}${sensor === false ? ' · Sensör yok: yanlara dokunun' : ' · Eğ: bildi · Kaldır: pas'}</small></div>
      <button class="fh-side ok" aria-label="Bildi" onClick=${() => mark('ok')}><span>✅ Bildi</span></button>
    </div>
  </div>`;
}

// Alna koymak için geri sayım: kelime ancak ondan sonra gelir
function PutOn({ onGo }) {
  const [at] = useState(() => clock.now() + 4000);
  useTick(100);
  const left = Math.ceil((at - clock.now()) / 1000);
  const go = useRef(onGo);
  useEffect(() => {
    const t = setTimeout(() => go.current(), 4000);
    return () => clearTimeout(t);
  }, []);
  return html`<div class="forehead"><div class="fh-turn"><div class="fh-mid"><div class="fh-word s">Alnına koy!</div><div class="fh-word">${Math.max(1, left)}</div></div></div></div>`;
}

function Log({ v }) {
  if (!v.log) return null;
  return html`<div class="card"><h3>${v.actor}: ✅ ${v.ok}</h3>
    ${v.log.map((l) => html`<div class="kv"><span>${l.ok ? '✅' : l.last ? '⏰' : '⏭️'} ${[l.w]}</span></div>`)}</div>`;
}
function Scores({ v }) {
  if (!v.teams) return html`<${Podium} list=${v.ranking} />`;
  return html`<div class="team-scores">${v.teams.map((t) => html`<div class=${`team-score ${v.team && v.team.id === t.id ? 'active' : ''}`} style=${`--tc:${t.color}`}><b>${t.score}</b><span>${t.name}</span><small>${t.members.join(', ')}</small></div>`)}</div>`;
}
function Final({ v }) {
  const [a, b] = v.teams || [];
  return html`<div class="result townwin"><div class="result-emoji">🏆</div><h2>${a ? (a.score === b.score ? 'Berabere!' : `${(a.score > b.score ? a : b).name} kazandı!`) : champion(v.ranking, (n) => `${n} kazandı!`)}</h2></div>`;
}

function PlayerScreen({ v, act }) {
  const [putting, setPutting] = useState(false);
  const ph = v.phase;
  useEffect(() => { if (ph !== 'ready') setPutting(false); }, [ph]);
  if (ph === 'end') return html`<div class="stack"><${Final} v=${v} /><${Scores} v=${v} /></div>`;
  const actor = v.role === 'actor';
  if (ph === 'ready' && putting) return html`<${PutOn} onGo=${() => act({ type: 'go' })} />`;
  if (ph === 'act' && v.forehead && actor) return html`<${Forehead} v=${v} act=${act} />`;
  return html`<div class="stack">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span>${v.team && html`<span class="tag" style=${`background:${v.team.color}`}>${v.team.name}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    ${ph === 'ready' && (actor
      ? html`<div class="card center"><div class="result-emoji">🤔</div><h2>Tahminci sensin!</h2>
          ${v.forehead
            ? html`<p>Başlayınca telefonu yatay çevir, ekranı arkadaşlarına bakacak şekilde alnına koy.</p>
                <div class="tilt-help"><span>⬇️ Başını eğ<b>Bildim</b></span><span>⬆️ Başını kaldır<b>Pas</b></span></div>`
            : html`<p>Kelime diğerlerinin telefonunda çıkacak. Onların ekranına bakma!</p>`}
          <button class="btn primary block big" onClick=${async () => { if (!v.forehead) return act({ type: 'go' }); await askTilt(); setPutting(true); }}>▶ Başla (${v.turnTime} sn)</button></div>`
      : html`<div class="card center"><h2>Tahminci: ${v.actor}</h2><p class="muted">${v.role === 'rival' ? 'Rakip takım oynuyor; kural ihlallerini yakala.' : v.forehead ? 'Kelime onun alnındaki telefonda çıkacak. Anlatmaya hazır ol!' : 'Kelime senin telefonunda çıkacak. Anlatmaya hazır ol!'}</p></div>`)}
    ${ph === 'act' && !v.forehead && actor && html`<div class="card center head-guess"><div class="result-emoji">🤔</div><h2>Tahmin et!</h2><p>Bildiğini söyleyince anlatanlar düğmeye basar.</p><div class="big-txt">✅ ${v.ok}</div>
      <button class="btn ghost block" disabled=${v.passesLeft === 0} onClick=${() => act({ type: 'pass', cardId: v.cardId })}>⏭ Pas geç (${v.passesLeft})</button></div>`}
    ${ph === 'act' && !v.forehead && !actor && html`<div class="tabu-card head-card" key=${v.cardId}><small>${v.actor} bunu bilmiyor</small><div class="tabu-word">${[trUpper(v.word)]}</div></div>
      ${v.role === 'helper'
        ? html`<button class="btn good block big head-ok" onClick=${() => { vibrate(25); act({ type: 'ok', cardId: v.cardId }); }}>✅ Bildi!</button>
            <button class="btn ghost block" disabled=${v.passesLeft === 0} onClick=${() => act({ type: 'pass', cardId: v.cardId })}>⏭ Pas (${v.passesLeft})</button>`
        : html`<${Banner}>Rakip takım tahmin ediyor. Kelimeyi söylerlerse uyar!<//>`}
      <p class="muted center">✅ ${v.ok}</p>`}
    ${ph === 'act' && v.forehead && !actor && html`<div class="card center"><div class="result-emoji">🗣️</div><h2>${v.role === 'rival' ? 'Rakip takım oynuyor' : 'Anlat!'}</h2><p>${v.actor} adlı oyuncunun alnındaki ekrana bak.</p><div class="big-txt">✅ ${v.ok}</div></div>`}
    ${ph === 'turnEnd' && html`<${Log} v=${v} /><${Scores} v=${v} />${v.nextUp && html`<p class="muted center">Sıradaki: ${v.nextUp}</p>`}`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><${Final} v=${v} /><${Scores} v=${v} />
      <button class="btn primary block big" onClick=${() => act({ type: v.teamed ? '__lobby' : 'again' })}>Yeniden oyna${v.teamed ? ' (takımları düzenle)' : ''}</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.turn}/${v.turns}</span>${v.team && html`<span class="tag" style=${`background:${v.team.color}`}>${v.team.name}</span>`}</div>
    ${ph === 'ready' && html`<div class="card center"><h2>🤔 Tahminci: ${v.actor}</h2>
      <p class="muted">${local ? 'Telefonu tahminci alsın ve alnına koysun; kelimeyi siz göreceksiniz.' : v.forehead ? 'Tahminci telefonundan “Başla”ya basıp alnına koysun.' : 'Tahminci ya da anlatanlardan biri başlatsın. Kelime tahminci dışındaki telefonlarda görünür.'}</p>
      <div class="row gap center wrap">${!v.forehead && html`<button class="btn primary" onClick=${() => act({ type: 'go' })}>▶ Başlat</button>`}<button class="btn ghost" onClick=${() => act({ type: 'skipActor' })}>Bu kişiyi atla</button></div></div>`}
    ${ph === 'act' && html`<${Timer} t=${v.timer} big /><div class="center"><h2>${v.actor} — ✅ ${v.ok}</h2></div>
      <button class="btn xs ghost" onClick=${() => act({ type: 'stop' })}>Turu bitir</button>`}
    ${ph === 'turnEnd' && html`<${FixList} title=${`${v.actor}: ✅ ${v.ok}`} rows=${v.log.map((l) => ({ w: l.w, kind: l.ok ? 'ok' : 'pass', note: l.last ? '⏰ Süre doldu' : null }))}
        kinds=${[['ok', '✅', 'Bildi'], ['pass', '✕', 'Bilinmedi']]} onFix=${(i, kind) => act({ type: 'fix', i, kind, turn: v.turn })} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.nextUp ? `Sıradaki: ${v.nextUp} →` : 'Sonuçlar 🏁'}</button><${Scores} v=${v} />`}
  </div>`;
}
