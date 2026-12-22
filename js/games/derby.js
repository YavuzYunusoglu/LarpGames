// SALLAMA DERBİSİ — Telefonlar kumanda olur; salladıkça (ya da dokundukça) ekrandaki yarışçın koşar.
import { html, useState, useEffect, useRef } from '../lib.js';
import { shuffle, pick, vibrate, clock } from '../core/util.js';
import { Banner, useMotion } from '../ui.js';
import { isAdmin, names, zeros, ranked, Podium, DoneList, champion } from './common.js';

const THEMES = {
  at: { name: 'At yarışı', racers: ['🐎'], flip: true, track: 'çim' },
  robot: { name: 'Robot koşusu', racers: ['🤖'], flip: false, track: 'metal' },
  kaplumbaga: { name: 'Kaplumbağa maratonu', racers: ['🐢'], flip: true, track: 'kum' },
  araba: { name: 'Araba rallisi', racers: ['🏎️'], flip: true, track: 'asfalt' },
  karisik: { name: 'Hayvanat bahçesi', racers: ['🐎', '🐢', '🐌', '🐇', '🦆', '🐖', '🦔', '🐕', '🐈', '🦖'], flip: true, track: 'çim' },
};
const POINTS = [5, 3, 2];
const LEN = { kisa: 60, normal: 100, uzun: 150 };
const MAX_RACE_MS = 75000;
// Telefon en çok 180 ms'de 2 güç gönderir; bunun üstü sayılmaz (hileli istemci anında kazanmasın)
const POWER_PER_MS = 2 / 170;
const POWER_BURST = 6; // ağda biriken birkaç mesaja izin
const EVENTS = [
  { t: '🌪️ Kasırga! Herkes biraz geri savruldu', f: (st) => st.players.filter((p) => !st.finish.includes(p)).forEach((p) => (st.pos[p] = Math.max(0, st.pos[p] - 4))) }, // bitirenler etkilenmez
  { t: '🍀 Şans rüzgârı: en sondaki öne fırladı', f: (st) => { const last = [...st.players].filter((p) => !st.finish.includes(p)).sort((a, b) => st.pos[a] - st.pos[b])[0]; if (last) st.pos[last] += 10; } },
  { t: '🍌 Muz kabuğu: lider kaydı', f: (st) => { const lead = [...st.players].filter((p) => !st.finish.includes(p)).sort((a, b) => st.pos[b] - st.pos[a])[0]; if (lead) st.pos[lead] = Math.max(0, st.pos[lead] - 7); } },
  { t: '⚡ Turbo! 3 saniye boyunca güç iki katı', f: (st) => (st.turboUntil = Date.now() + 3000) },
  { t: '🧲 Mıknatıs: herkes ortalamaya çekildi', f: (st) => { const act = st.players.filter((p) => !st.finish.includes(p)); const avg = act.reduce((a, p) => a + st.pos[p], 0) / (act.length || 1); act.forEach((p) => (st.pos[p] += (avg - st.pos[p]) * 0.35)); } },
];

function newRace(st) {
  st.race++;
  st.pos = Object.fromEntries(st.players.map((p) => [p, 0]));
  st.finish = [];
  st.ready = {};
  st.budget = {};
  st.power = Object.fromEntries(st.players.map((p) => [p, 0]));
  st.event = null;
  st.nextEvent = 0;
  st.turboUntil = 0;
  const th = THEMES[st.s.theme];
  const pool = shuffle(th.racers);
  st.racer = Object.fromEntries(st.players.map((p, i) => [p, pool[i % pool.length]]));
  st.phase = 'ready';
}
function finishRace(st) {
  st.phase = 'result';
  st.lastPts = {};
  const order = [...st.finish, ...st.players.filter((p) => !st.finish.includes(p)).sort((a, b) => st.pos[b] - st.pos[a])];
  order.forEach((p, i) => {
    const pts = st.finish.includes(p) ? POINTS[i] || 1 : 0;
    st.lastPts[p] = pts;
    st.scores[p] += pts;
  });
  st.order = order;
}

const game = {
  id: 'derby',
  name: 'Sallama Derbisi',
  emoji: '🏇',
  color: '#3ddc84',
  screen: true, // sallarken telefona bakılmaz; yarış ortak ekranda izlenir
  noLocal: true,
  min: 2,
  max: 12,
  tagline: 'Telefonunu salla, yarışçın koşsun! Kısa, gürültülü bir ara oyun.',
  rules: [
    ['Kumanda', 'Telefonun kumanda olur. Ne kadar hızlı sallarsan ekrandaki yarışçın o kadar hızlı koşar. Sensörü olmayan ya da izin vermeyen telefonlarda ekrana hızlı hızlı dokunarak oynanır.'],
    ['Hazırlık', 'Herkes “Hazırım” der (iPhone’larda hareket izni burada istenir). Geri sayımdan sonra yarış başlar.'],
    ['Olaylar', 'Ayar açıksa yarışta kasırga, muz kabuğu, turbo gibi sürpriz olaylar çıkar.'],
    ['Puan', 'Her yarışta 1. 5 puan, 2. 3 puan, 3. 2 puan, bitiren diğer herkes 1 puan alır.'],
    ['Güvenlik', 'Telefonu sıkı tut, bileğini bilekliğe tak ya da iki elle salla. Etrafında kimse olmasın! 😅'],
  ],
  schema: [
    { key: 'theme', type: 'select', label: 'Tema', options: Object.entries(THEMES).map(([k, t]) => [k, t.name]) },
    { key: 'races', type: 'number', label: 'Yarış sayısı', min: 1, max: 10 },
    { key: 'length', type: 'select', label: 'Pist uzunluğu', options: [['kisa', 'Kısa'], ['normal', 'Normal'], ['uzun', 'Uzun']] },
    { key: 'input', type: 'select', label: 'Kumanda', options: [['shake', 'Sallama (yoksa dokunma)'], ['tap', 'Herkes dokunarak']] },
    { key: 'events', type: 'toggle', label: 'Sürpriz olaylar' },
  ],
  defaults: { theme: 'at', races: 3, length: 'normal', input: 'shake', events: true },
  setup(players, s) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, scores: zeros(players), race: 0 };
    newRace(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'ready':
        if (st.phase === 'ready' && inGame) {
          st.ready[me] = true;
          if (st.players.every((p) => st.ready[p])) game.go(st);
        }
        break;
      case 'start':
        if (isAdmin(actor) && st.phase === 'ready') game.go(st);
        break;
      case 'power': {
        if (st.phase !== 'race' || !inGame || st.finish.includes(me)) break;
        const now = Date.now();
        const b = st.budget[me] || { left: POWER_BURST, at: now };
        b.left = Math.min(POWER_BURST, b.left + (now - b.at) * POWER_PER_MS);
        b.at = now;
        let v = Math.max(0, Math.min(2, b.left, +a.v || 0));
        b.left -= v;
        st.budget[me] = b;
        if (Date.now() < st.turboUntil) v *= 2;
        st.power[me] += v;
        st.pos[me] += v * (100 / LEN[st.s.length]);
        if (st.pos[me] >= 100) {
          st.pos[me] = 100;
          st.finish.push(me);
          if (st.finish.length === st.players.length) finishRace(st);
        }
        break;
      }
      case 'stop':
        if (isAdmin(actor) && st.phase === 'race') finishRace(st);
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'result') break;
        if (st.race >= st.s.races) st.phase = 'end';
        else newRace(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          st.scores = Object.fromEntries(st.players.map((p) => [p, 0]));
          st.race = 0;
          newRace(st);
        }
        break;
    }
  },
  go(st) {
    st.phase = 'countdown';
    st.startAt = Date.now() + 3600;
  },
  tick(st) {
    const now = Date.now();
    if (st.phase === 'countdown' && now >= st.startAt) {
      st.phase = 'race';
      st.raceStart = now;
      st.nextEvent = now + 5000 + Math.random() * 3000;
      return true;
    }
    if (st.phase === 'race') {
      if (now - st.raceStart > MAX_RACE_MS) {
        finishRace(st);
        return true;
      }
      if (st.s.events && now >= st.nextEvent) {
        const e = pick(EVENTS);
        e.f(st);
        st.players.forEach((p) => {
          if (!st.finish.includes(p) && st.pos[p] >= 100) st.pos[p] = 99.5;
        });
        st.event = { t: e.t, at: now };
        st.nextEvent = now + 6000 + Math.random() * 4000;
        return true;
      }
      if (st.event && now - st.event.at > 2500) {
        st.event = null;
        return true;
      }
    }
    return false;
  },
  common(st) {
    const th = THEMES[st.s.theme];
    return {
      phase: st.phase, race: st.race, races: st.s.races, startAt: st.startAt, input: st.s.input,
      flip: th.flip, themeName: th.name,
      lanes: st.players.map((p) => ({ id: p, name: st.names[p], pos: Math.round(st.pos[p] * 10) / 10, racer: st.racer[p], place: st.finish.indexOf(p) + 1 })),
      ready: st.ready,
      players: st.players.map((id) => ({ id, name: st.names[id] })),
      event: st.event && st.event.t,
      turbo: Date.now() < st.turboUntil,
      result: st.phase === 'result' || st.phase === 'end' ? (st.order || []).map((p, i) => ({ name: st.names[p], pts: st.lastPts[p], racer: st.racer[p], i })) : null,
      ranking: ranked(st),
      delta: st.lastPts || {},
    };
  },
  playerView(st, pid) {
    return {
      phase: st.phase, race: st.race, races: st.s.races, startAt: st.startAt, input: st.s.input,
      racer: st.racer[pid], ready: !!st.ready[pid], readyCount: Object.keys(st.ready).length, total: st.players.length,
      pos: Math.floor(st.pos[pid]), place: st.finish.indexOf(pid) + 1,
      me: pid,
      flip: THEMES[st.s.theme].flip,
      // telefonda da küçük pist: konumlar tam sayıya yuvarlanır ki gereksiz güncelleme gitmesin
      result: st.phase === 'result' ? (st.order || []).map((p, i) => ({ name: st.names[p], pts: st.lastPts[p], racer: st.racer[p], i })) : null,
      ranking: ['result', 'end'].includes(st.phase) ? ranked(st) : null,
      delta: st.lastPts || {},
      myPts: st.lastPts ? st.lastPts[pid] : 0,
    };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    st.finish = st.finish.filter((p) => p !== pid);
    if (st.phase === 'ready' && st.players.length && st.players.every((p) => st.ready[p])) game.go(st);
    else if (st.phase === 'race' && st.players.every((p) => st.finish.includes(p))) finishRace(st);
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// Pist: konumlar sunucudan geldikçe ekranda 60 fps ile yumuşakça kayar
function Track({ lanes, flip, racing, compact, me }) {
  const motion = useMotion();
  const ref = useRef();
  const target = useRef({});
  const cur = useRef({});
  for (const l of lanes) target.current[l.id] = l.pos;
  useEffect(() => {
    if (!motion) return;
    let raf;
    const loop = () => {
      const root = ref.current;
      if (root) {
        for (const el of root.querySelectorAll('[data-rid]')) {
          const id = el.dataset.rid;
          const t = target.current[id] || 0;
          const c = cur.current[id] == null ? t : cur.current[id];
          const n = Math.abs(t - c) < 0.05 ? t : c + (t - c) * 0.18;
          cur.current[id] = n;
          el.style.setProperty('--p', n);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [motion]);
  return html`<div class=${`track ${compact ? 'compact' : ''}`} ref=${ref}>
    ${lanes.map((l) => html`<div class=${`lane ${l.id === me ? 'me' : ''}`} key=${l.id}>
      <span class="lane-name">${l.name}</span>
      <div class="lane-run">
        <div class="runner" data-rid=${l.id} style=${motion ? undefined : `--p:${l.pos || 0}`}><span class=${racing && !l.place ? 'bob' : ''}><span class=${`racer ${flip ? 'flip' : ''}`}>${l.racer}</span></span></div>
        ${l.place > 0 && html`<span class="place">${l.place}.</span>`}
      </div>
    </div>`)}
    <div class="finish-line"></div>
  </div>`;
}

function RaceResult({ v }) {
  return html`<div class="card"><h3>🏁 Yarış sonucu</h3>
    ${v.result.map((r) => html`<div class="kv"><span>${['🥇', '🥈', '🥉'][r.i] || r.i + 1 + '.'} ${r.racer} ${r.name}</span><b>+${r.pts}</b></div>`)}</div>`;
}

function Countdown({ at }) {
  const [, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((x) => x + 1), 100);
    return () => clearInterval(t);
  }, []);
  const left = Math.ceil((at - clock.now()) / 1000); // moderatörün saatine göre
  return html`<div class="countdown">${left > 0 ? left : 'KOŞ!'}</div>`;
}

// Telefon sensörü → güç
// listen: sensörü önceden dinle (yarış başlamadan var mı yok mu bilinsin), active: gücü say
function useShake(listen, active, onPower, tapOnly) {
  const acc = useRef(0);
  const prev = useRef(null);
  const [sensor, setSensor] = useState(null); // null: bilinmiyor, true/false
  useEffect(() => {
    if (!listen || tapOnly) return;
    const onMotion = (e) => {
      const g = e.accelerationIncludingGravity || e.acceleration;
      if (!g || g.x == null) return;
      setSensor(true);
      const p = prev.current;
      prev.current = { x: g.x, y: g.y, z: g.z };
      if (!p) return;
      const d = Math.abs(g.x - p.x) + Math.abs(g.y - p.y) + Math.abs(g.z - p.z);
      if (d > 4) acc.current += (d - 4) / 220;
    };
    window.addEventListener('devicemotion', onMotion);
    const t = setTimeout(() => setSensor((s) => (s === null ? false : s)), 2500);
    return () => {
      window.removeEventListener('devicemotion', onMotion);
      clearTimeout(t);
    };
  }, [listen, tapOnly]);
  useEffect(() => {
    if (!active) return;
    acc.current = 0; // geri sayımdaki sallama sayılmaz
    const t = setInterval(() => {
      if (acc.current > 0.02) {
        onPower(Math.min(2, acc.current));
        acc.current = 0;
      }
    }, 180);
    return () => clearInterval(t);
  }, [active]);
  return { sensor, deny: () => setSensor(false), tap: () => (acc.current += 0.75) };
}

async function askMotion() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const r = await DeviceMotionEvent.requestPermission();
      return r === 'granted';
    }
  } catch { return false; }
  return true;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  const tapOnly = v.input === 'tap';
  const running = ph === 'race' && !v.place;
  const listen = running || ph === 'countdown' || (ph === 'ready' && v.ready);
  const { sensor, tap, deny } = useShake(listen, running, (p) => act({ type: 'power', v: p }), tapOnly);
  const useTap = tapOnly || sensor === false;

  if (ph === 'end') return html`<${Podium} list=${v.ranking} title="🏆 Derbi şampiyonası" />`;
  return html`<div class="stack derby-phone">
    <div class="row between"><span class="tag">Yarış ${v.race}/${v.races}</span><span class="racer-big">${v.racer}</span></div>
    ${ph === 'ready' && (v.ready
      ? html`<div class="card center"><h2>Hazırsın ✓</h2><p>Diğerleri bekleniyor (${v.readyCount}/${v.total})</p><p class="muted">${useTap ? 'Yarışta ekrana hızlı hızlı dokun!' : 'Yarışta telefonu sıkıca tutup salla!'}</p></div>`
      : html`<button class="btn primary block big" onClick=${async () => { if (!tapOnly && !(await askMotion())) deny(); act({ type: 'ready' }); }}>Hazırım ✋</button>
          <p class="muted center">${tapOnly ? 'Bu yarışta herkes dokunarak oynuyor.' : 'Telefonun hareket izni isterse izin ver.'}</p>`)}
    ${ph === 'countdown' && html`<${Countdown} at=${v.startAt} />`}
    ${ph === 'race' && (v.place
      ? html`<div class="card center"><div class="result-emoji">🏁</div><h2>${v.place}. oldun!</h2><p>Diğerleri bitiriyor — ekrana bak!</p></div>`
      : html`${useTap
            ? html`<button class="tap-pad" onPointerDown=${(e) => { e.preventDefault(); tap(); vibrate(8); }}>BAS! BAS! BAS!</button>`
            : html`<div class="shake-pad"><span class="shake-ico">📳</span><b>SALLA!</b><small>${sensor === null ? 'Sensör bekleniyor…' : 'Atını ekrandan izle 📺'}</small></div>`}`)}
    ${ph === 'result' && html`<div class="card center"><p>Bu yarış</p><div class="big-txt">+${v.myPts || 0} puan</div></div>
      <${RaceResult} v=${v} /><${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} derbinin şampiyonu!`)}</h2></div>
      <${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">${v.themeName} · Yarış ${v.race}/${v.races}</span>${v.turbo && html`<span class="tag hot">⚡ TURBO</span>`}</div>
    ${ph === 'ready' && html`<${Banner}>Herkes telefonundan “Hazırım” desin. ${v.input === 'tap' ? 'Bu yarış dokunmalı!' : 'Telefonlarınızı sıkı tutun!'}<//>
      <${DoneList} players=${v.players} done=${v.ready} />
      <button class="btn primary" onClick=${() => act({ type: 'start' })}>Beklemeden başlat ▶</button>`}
    ${ph === 'countdown' && html`<${Countdown} at=${v.startAt} />`}
    ${v.event && html`<div class="event-banner">${v.event}</div>`}
    <${Track} lanes=${v.lanes} flip=${v.flip} racing=${ph === 'race'} />
    ${ph === 'race' && html`<button class="btn xs ghost" onClick=${() => act({ type: 'stop' })}>Yarışı bitir</button>`}
    ${ph === 'result' && html`<${RaceResult} v=${v} />
      <${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.race >= v.races ? 'Şampiyonluk 🏆' : 'Sonraki yarış →'}</button>`}
  </div>`;
}
