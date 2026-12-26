// İSİM ŞEHİR HAYVAN — Harf çıkar, herkes her kategoriye o harfle başlayan bir cevap yazar.
import { packSign } from '../icons.js';
import { html, useState, useEffect, useRef } from '../lib.js';
import { sameWord, trUpper, pick } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, names, zeros, ranked, restart, Podium, DoneList, champion } from './common.js';
import { packsFor } from '../content/index.js';

const EASY = [...'ABCÇDEFGHİKLMNOPRSŞTUYZ'];
const HARD = [...'IJÖÜV'];
const MAX = 28;
const STOP_LEFT = 12; // "Bitirdim" denince kalanlara verilen süre (sn)

// Cevabın harfe uyup uymadığı: Türkçe klavyesi olmayan C yazıp Ç, I yazıp İ kastedebilir
const PLAIN = { 'Ç': 'C', 'Ş': 'S', 'Ö': 'O', 'Ü': 'U', 'İ': 'I', 'I': 'İ' };
export function startsWith(text, letter) {
  const t = String(text || '').trim();
  if (!t) return false;
  const c = trUpper(t)[0];
  return c === letter || (!!PLAIN[letter] && (c === PLAIN[letter] || t[0].toUpperCase() === PLAIN[letter]));
}

export const allCats = () => [...new Set(packsFor('city').flatMap((p) => p.items))];
const chosen = (s) => allCats().filter((c) => (s.cats || []).includes(c));

function newRound(st) {
  const pool = st.letters.filter((l) => !st.used.includes(l));
  if (!pool.length) st.used = [];
  st.letter = pick(pool.length ? pool : st.letters);
  st.used.push(st.letter);
  st.round++;
  st.ans = {}; // pid -> { kategoriNo: metin }
  st.done = {};
  st.stopBy = null;
  st.cat = 0;
  st.bad = {}; // 'kat:pid' -> moderatör kararı (true: geçersiz, false: geçerli)
  st.obj = {}; // 'kat:pid' -> { itirazEden: true }
  st.delta = {};
  st.paperPts = Object.fromEntries(st.players.map((p) => [p, 0]));
  st.phase = 'ready';
  st.timer = null;
}
function begin(st) {
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}
function toReview(st) {
  st.timer = null;
  st.phase = st.paper ? 'paper' : 'review';
  st.cat = 0;
}
const text = (st, c, p) => ((st.ans[p] || {})[c] || '').trim();
const key = (c, p) => c + ':' + p;
// itiraz, cevap sahibi dışındaki oyuncuların yarısından fazlasıysa cevap düşer; moderatör her zaman değiştirebilir
function valid(st, c, p) {
  const t = text(st, c, p);
  if (!t) return false;
  const k = key(c, p);
  if (k in st.bad) return !st.bad[k];
  if (!startsWith(t, st.letter)) return false;
  const n = Object.keys(st.obj[k] || {}).filter((x) => st.players.includes(x) && x !== p).length;
  return n <= (st.players.length - 1) / 2;
}
function catPoints(st, c) {
  const ok = st.players.filter((p) => valid(st, c, p));
  return Object.fromEntries(st.players.map((p) => {
    if (!ok.includes(p)) return [p, 0];
    if (ok.length === 1 && st.players.length > 2 && st.s.solo) return [p, 20];
    return [p, ok.some((q) => q !== p && sameWord(text(st, c, p), text(st, c, q))) ? 5 : 10];
  }));
}
function finish(st) {
  st.delta = Object.fromEntries(st.players.map((p) => [p, 0]));
  if (st.paper) for (const p of st.players) st.delta[p] = st.paperPts[p] || 0;
  else st.cats.forEach((_, c) => { for (const [p, n] of Object.entries(catPoints(st, c))) st.delta[p] += n; });
  for (const p of st.players) st.scores[p] += st.delta[p];
  st.phase = 'result';
}

const game = {
  id: 'city',
  name: 'İsim Şehir Hayvan',
  emoji: '🏙️',
  color: '#38bdf8',
  min: 2,
  max: 12,
  tagline: 'Harf çıktı, süre başladı! Her kategoriye o harfle başlayan bir cevap bul.',
  rules: [
    ['Harf', 'Her turda yeni bir harf çıkar; aynı oyunda harf tekrar gelmez.'],
    ['Yaz', 'Herkes telefonundan her kategori için o harfle başlayan bir cevap yazar. Yazdıkların anında kaydedilir.'],
    ['Bitirdim', 'Bütün kutuları dolduran ilk kişi “Bitirdim!” diyebilir. O andan sonra diğerlerine 12 saniye kalır.'],
    ['Kontrol', 'Cevaplar kategori kategori açılır. Olmayan bir şey yazıldıysa ona dokunup itiraz edin: diğer oyuncuların yarısından fazlası itiraz ederse cevap düşer. Son söz moderatörde.'],
    ['Puan', 'Kimsenin yazmadığı cevap 10, aynı cevabı yazanlar 5 puan. O kategoride tek geçerli cevap seninkiyse 20 puan.'],
    ['Kâğıtla oyna', 'Tek telefonda (ya da ayardan açınca) cevaplar kâğıda yazılır: uygulama harfi ve süreyi verir, puanları siz girersiniz.'],
  ],
  schema: [
    { key: 'cats', type: 'custom', label: 'Kategoriler', render: (p) => html`<${CatPicker} ...${p} />` },
    { key: 'rounds', type: 'number', label: 'Tur sayısı', min: 1, max: 15 },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[30, '30 sn'], [45, '45 sn'], [60, '60 sn'], [75, '75 sn'], [90, '90 sn'], [120, '2 dk'], [180, '3 dk']] },
    { key: 'stop', type: 'toggle', label: '“Bitirdim!” düğmesi', help: 'İlk bitiren süreyi 12 saniyeye indirebilir', show: (s) => !s.paper },
    { key: 'solo', type: 'toggle', label: 'Tek cevap 20 puan', help: 'O kategoride başka geçerli cevap yoksa', show: (s) => !s.paper },
    { key: 'hard', type: 'toggle', label: 'Zor harfler de gelsin (I, J, Ö, Ü, V)' },
    { key: 'paper', type: 'toggle', label: 'Kâğıda yazarak oyna', help: 'Uygulama harfi ve süreyi verir, puanları siz girersiniz' },
  ],
  defaults: { cats: ['İsim', 'Şehir', 'Hayvan', 'Bitki', 'Eşya', 'Ünlü kişi'], rounds: 5, writeTime: 90, stop: true, solo: true, hard: false, paper: false },
  validate(s) {
    const n = chosen(s).length;
    return n < 2 ? 'En az 2 kategori seç.' : n > 12 ? 'En fazla 12 kategori seçilebilir.' : null;
  },
  setup(players, s, ctx) {
    const st = {
      players: players.map((p) => p.id), names: names(players), s: { ...s }, cats: chosen(s), scores: zeros(players), round: 0, used: [],
      letters: s.hard ? [...EASY, ...HARD] : EASY, paper: !!s.paper || !!(ctx && ctx.mode === 'local'),
    };
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const inGame = st.players.includes(actor);
    switch (a.type) {
      case 'go':
        if (isAdmin(actor) && st.phase === 'ready') begin(st);
        break;
      case 'fill': {
        if (st.phase !== 'write' || !inGame || a.round !== st.round || !a.ans || typeof a.ans !== 'object') break;
        st.ans[actor] = Object.fromEntries(st.cats.map((_, i) => [i, String(a.ans[i] || '').slice(0, MAX)]));
        break;
      }
      case 'done':
        if (st.phase !== 'write' || !inGame || a.round !== st.round) break;
        st.done[actor] = !st.done[actor];
        if (st.players.every((p) => st.done[p])) toReview(st);
        break;
      case 'stop':
        if (st.phase !== 'write' || !inGame || a.round !== st.round || !st.s.stop || st.stopBy || !st.cats.every((_, i) => startsWith(text(st, i, actor), st.letter))) break;
        st.stopBy = actor;
        st.done[actor] = true;
        if (st.players.every((p) => st.done[p])) toReview(st);
        else if (!st.timer || st.timer.deadline - Date.now() > STOP_LEFT * 1000) st.timer = timerFor(STOP_LEFT);
        break;
      case 'skip':
        if (isAdmin(actor) && st.phase === 'write') toReview(st);
        break;
      case 'object': {
        if (st.phase !== 'review' || !inGame || actor === a.pid || a.cat !== st.cat || !text(st, st.cat, a.pid)) break;
        const o = (st.obj[key(st.cat, a.pid)] ||= {});
        if (o[actor]) delete o[actor];
        else o[actor] = true;
        break;
      }
      case 'judge': // moderatör kararı
        if (isAdmin(actor) && st.phase === 'review' && st.players.includes(a.pid) && text(st, st.cat, a.pid)) st.bad[key(st.cat, a.pid)] = valid(st, st.cat, a.pid);
        break;
      case 'paper':
        if (isAdmin(actor) && st.phase === 'paper' && st.players.includes(a.pid)) st.paperPts[a.pid] = Math.max(0, Math.min(400, (st.paperPts[a.pid] || 0) + (+a.d || 0)));
        break;
      case 'prev':
        if (isAdmin(actor) && st.phase === 'review' && st.cat > 0) st.cat--;
        break;
      case 'next':
        if (!isAdmin(actor)) break;
        if (st.phase === 'review') {
          if (st.cat < st.cats.length - 1) st.cat++;
          else finish(st);
        } else if (st.phase === 'paper') finish(st);
        else if (st.phase === 'result') {
          if (st.round >= st.s.rounds) st.phase = 'end';
          else newRound(st);
        }
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') restart(st, game.setup(st.players.map((id) => ({ id, name: st.names[id] })), st.s, { mode: st.paper ? 'local' : 'net' }));
        break;
    }
  },
  tick(st) {
    if (st.phase !== 'write' || !expired(st.timer)) return false;
    toReview(st);
    return true;
  },
  // çok telefonla başlayıp tek telefona geçilirse yazma sırayla sürer
  pending(st) {
    return st.phase === 'write' && !st.paper ? st.players.filter((p) => !st.done[p]).map((pid) => ({ pid, note: 'Gizlice cevaplarını yaz, sonra “Hazırım” de' })) : [];
  },
  localOff: (st) => (st.paper ? null : ['writeTime']),
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if (st.phase === 'write' && !st.paper && st.players.length && st.players.every((p) => st.done[p])) toReview(st);
  },
  common(st) {
    const N = st.names;
    const pts = st.phase === 'review' ? catPoints(st, st.cat) : {};
    return {
      phase: st.phase, round: st.round, rounds: st.s.rounds, letter: st.phase === 'ready' ? null : st.letter, // harf başlamadan sızmasın
      cats: st.cats, timer: st.timer, paper: st.paper,
      players: st.players.map((id) => ({ id, name: N[id] })),
      done: Object.fromEntries(Object.entries(st.done).filter(([, v]) => v)),
      stop: !!st.s.stop, stopBy: st.stopBy ? N[st.stopBy] : null,
      cat: st.cat,
      rows: st.phase === 'review' ? st.players.map((p) => ({
        id: p, name: N[p], text: text(st, st.cat, p), ok: valid(st, st.cat, p), pts: pts[p],
        obj: Object.keys(st.obj[key(st.cat, p)] || {}).map((x) => N[x]),
      })).sort((a, b) => b.pts - a.pts || (b.text ? 1 : 0) - (a.text ? 1 : 0)) : null,
      paperPts: st.phase === 'paper' ? st.paperPts : null,
      delta: st.phase === 'result' ? st.delta : {},
      ranking: ranked(st),
    };
  },
  playerView(st, pid) {
    return {
      ...game.common(st), mine: st.ans[pid] || {}, ready: !!st.done[pid],
      myObj: st.phase === 'review' ? st.players.filter((p) => (st.obj[key(st.cat, p)] || {})[pid]) : [],
      myDelta: st.delta[pid] || 0,
    };
  },
  tableView: (st) => game.common(st),
  PlayerScreen,
  TableScreen,
};
export default game;

function CatPicker({ settings, onChange }) {
  const on = settings.cats || [];
  const flip = (c) => onChange({ cats: on.includes(c) ? on.filter((x) => x !== c) : [...on, c] });
  return html`<div class="stack-s">
    ${packsFor('city').map((p) => html`<div><small class="muted">${packSign(p.emoji)} ${p.name}</small>
      <div class="chips">${p.items.map((c) => html`<button class=${`chip ${on.includes(c) ? 'on' : ''}`} aria-pressed=${on.includes(c)} onClick=${() => flip(c)}>${c}</button>`)}</div></div>`)}
    <a class="btn xs ghost" href="#/packs">+ Kendi kategorilerini ekle</a>
  </div>`;
}

const Letter = ({ v, big }) => html`<div class=${`city-letter ${big ? 'big' : ''}`} key=${v.round + v.letter}><small>Harf</small><b>${v.letter}</b></div>`;
const Head = ({ v }) => html`<div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${v.phase !== 'ready' && html`<span class="tag hot">Harf: ${v.letter}</span>`}${v.timer && html`<${Timer} t=${v.timer} />`}</div>`;

function WriteForm({ v, act }) {
  const [a, setA] = useState(() => ({ ...v.mine }));
  const last = useRef(a);
  const t = useRef(null);
  const push = () => {
    clearTimeout(t.current);
    t.current = null;
    act({ type: 'fill', ans: last.current, round: v.round });
  };
  // yazdıkça kaydet: süre bitince ya da biri "Bitirdim" deyince hiçbir şey kaybolmaz
  const set = (i, x) => {
    last.current = { ...last.current, [i]: x };
    setA(last.current);
    if (!t.current) t.current = setTimeout(push, 350);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  const good = v.cats.map((_, i) => startsWith(a[i], v.letter));
  const all = good.every(Boolean);
  return html`<form class="card stack-s city-form" onSubmit=${(e) => { e.preventDefault(); }}>
    ${v.cats.map((c, i) => html`<div class="city-row"><label for=${'c' + i}>${c}</label>
      <input id=${'c' + i} maxlength=${MAX} autocomplete="off" autocapitalize="words" enterkeyhint="next" placeholder=${v.letter + '…'} value=${a[i] || ''}
        class=${(a[i] || '').trim() ? (good[i] ? 'ok' : 'bad') : ''} aria-invalid=${!!(a[i] || '').trim() && !good[i]}
        onInput=${(e) => set(i, e.target.value)}
        onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); const n = document.getElementById('c' + (i + 1)); n ? n.focus() : e.target.blur(); } }} />
      ${(a[i] || '').trim() && !good[i] ? html`<small class="err">“${v.letter}” ile başlamıyor</small>` : ''}</div>`)}
    ${v.stop && !v.stopBy && html`<button class="btn primary block big" type="button" disabled=${!all} onClick=${() => { push(); act({ type: 'stop', round: v.round }); }}>✋ Bitirdim!</button>`}
    <button class=${`btn block ${v.stop && !v.stopBy ? 'ghost' : 'primary big'}`} type="button" onClick=${() => { push(); act({ type: 'done', round: v.round }); }}>Hazırım, diğerlerini bekle</button>
  </form>`;
}

function Rows({ v, act, admin }) {
  return html`<div class="card city-review">
    <div class="row between"><h3>${v.cats[v.cat]}</h3><span class="tag">${v.cat + 1}/${v.cats.length}</span></div>
    ${v.rows.map((r) => {
      const body = html`<span class="cr-name">${r.name}</span><b class=${r.text && !r.ok ? 'cr-out' : ''}>${[r.text || '—']}</b><span class="cr-pts">${r.ok ? '+' + r.pts : r.text ? '✕' : '0'}</span>
        ${r.obj.length > 0 && html`<small>✋ İtiraz: ${r.obj.join(', ')}</small>`}`;
      const can = r.text && (admin || r.id !== v.me);
      const mine = !admin && v.myObj && v.myObj.includes(r.id);
      return can
        ? html`<button class=${`city-ans ${r.ok ? 'ok' : 'no'} ${mine ? 'sel' : ''}`} key=${r.id} aria-label=${admin ? `${r.name}: ${r.text}. ${r.ok ? 'Geçersiz say' : 'Geçerli say'}` : `${r.name}: ${r.text}. İtiraz et`}
            onClick=${() => act(admin ? { type: 'judge', pid: r.id } : { type: 'object', pid: r.id, cat: v.cat })}>${body}</button>`
        : html`<div class=${`city-ans ${r.ok ? 'ok' : 'no'}`} key=${r.id}>${body}</div>`;
    })}
    <small class="muted">${admin ? 'Bir cevaba dokunarak geçerli ya da geçersiz say.' : 'Olmayan bir cevaba dokunup itiraz edebilirsin.'}</small>
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${Podium} list=${v.ranking} title="🏆 Final" /></div>`;
  return html`<div class="stack">
    <${Head} v=${v} />
    ${ph === 'ready' && html`<div class="card center"><div class="result-emoji">🏙️</div><h2>Hazırlan!</h2><p>Moderatör başlatınca harf görünecek.</p><p class="muted">${v.cats.join(' · ')}</p></div>`}
    ${v.stopBy && ph === 'write' && html`<${Banner} kind="warn">✋ ${v.stopBy} bitirdi! Son saniyeler…<//>`}
    ${ph === 'write' && (v.paper
      ? html`<${Letter} v=${v} big /><div class="card center"><p>Cevaplarını kâğıda yaz.</p><p class="muted">${v.cats.join(' · ')}</p></div>`
      : html`<${Letter} v=${v} />${v.ready
        ? html`<div class="card center"><h2>Hazırsın ✓</h2><p class="muted">Diğerleri yazıyor…</p><button class="btn ghost" onClick=${() => act({ type: 'done', round: v.round })}>Cevaplarımı değiştir</button></div>`
        : html`<${WriteForm} v=${v} act=${act} key=${v.round} />`}`)}
    ${ph === 'review' && html`<${Rows} v=${v} act=${act} />`}
    ${ph === 'paper' && html`<${Banner}>Cevapları okuyun; puanları moderatör giriyor.<//>`}
    ${ph === 'result' && html`<div class="card center"><p>Bu tur</p><div class="big-txt">+${v.myDelta}</div></div><${Podium} list=${v.ranking} delta=${v.delta} />`}
  </div>`;
}

function TableScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${champion(v.ranking, (n) => `${n} kazandı!`)}</h2></div>
      <${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">Tur ${v.round}/${v.rounds}</span>${v.stopBy && ph === 'write' && html`<span class="tag hot">✋ ${v.stopBy} bitirdi</span>`}</div>
    ${ph === 'ready' && html`<div class="card center"><div class="result-emoji">🏙️</div><h2>${v.round}. tur</h2><p>${v.paper ? 'Kâğıtlarınıza şu kategorileri yazın:' : 'Kategoriler:'} <b>${v.cats.join(' · ')}</b></p>
      <button class="btn primary big" onClick=${() => act({ type: 'go' })}>Harfi göster ve başla ▶</button></div>`}
    ${ph === 'write' && html`<${Letter} v=${v} big /><${Timer} t=${v.timer} big />
      <p class="center muted">${v.cats.join(' · ')}</p>
      ${!v.paper && html`<${DoneList} players=${v.players} done=${v.done} />`}
      <button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Süreyi bitir</button>`}
    ${ph === 'review' && html`<${Letter} v=${v} /><${Rows} v=${v} act=${act} admin />
      <div class="row gap"><button class="btn ghost" disabled=${v.cat === 0} onClick=${() => act({ type: 'prev' })}>← Geri</button>
        <button class="btn primary big grow" onClick=${() => act({ type: 'next' })}>${v.cat < v.cats.length - 1 ? `Sıradaki: ${v.cats[v.cat + 1]} →` : 'Puanları topla'}</button></div>`}
    ${ph === 'paper' && html`<div class="card"><h3>“${v.letter}” turunun puanları</h3><p class="muted">Tek başına yazılan cevap 10, aynı cevap 5, kategoride tek cevap 20.</p>
      ${v.players.map((p) => html`<div class="kv city-paper"><span>${p.name}</span><div class="stepper"><button aria-label=${p.name + ' 5 puan azalt'} onClick=${() => act({ type: 'paper', pid: p.id, d: -5 })}>−</button><b>${v.paperPts[p.id] || 0}</b><button aria-label=${p.name + ' 5 puan artır'} onClick=${() => act({ type: 'paper', pid: p.id, d: 5 })}>+</button><button aria-label=${p.name + ' 10 puan artır'} onClick=${() => act({ type: 'paper', pid: p.id, d: 10 })}>+10</button></div></div>`)}</div>
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>Puanları kaydet</button>`}
    ${ph === 'result' && html`<${Podium} list=${v.ranking} delta=${v.delta} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.round >= v.rounds ? 'Sonuçlar 🏁' : 'Sonraki harf →'}</button>`}
  </div>`;
}
