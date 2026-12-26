// SÜRÜ PSİKOLOJİSİ — En yaratıcı cevabı değil, ÇOĞUNLUĞUN yazacağı cevabı bul. Yalnız kalan "kara koyun" olur.
import { html, useState } from '../lib.js';
import { sameWord, trUpper } from '../core/util.js';
import { Timer, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, poolFrom, drawFrom, names, zeros, ranked, AnswerForm, Podium, DoneList } from './common.js';

function newRound(st) {
  st.round++;
  st.prompt = drawFrom(st);
  st.answers = {};
  st.groups = [];
  st.res = null;
  st.phase = 'write';
  st.timer = timerFor(st.s.writeTime);
}

// Aynı/benzer cevapları otomatik grupla (ek, büyük-küçük harf ve Türkçe karakter farkı gözetmez)
function autoGroup(st) {
  const groups = [];
  for (const p of st.players) {
    const t = st.answers[p];
    if (!t) continue;
    const g = groups.find((x) => sameWord(x.text, t));
    if (g) g.members.push(p);
    else groups.push({ id: 'g' + groups.length, text: t, members: [p] });
  }
  st.groups = groups;
  st.phase = 'review';
  st.timer = null;
  st.sel = null;
}

function score(st) {
  const sizes = st.groups.map((g) => g.members.length);
  const max = Math.max(0, ...sizes);
  const top = st.groups.filter((g) => g.members.length === max);
  const herd = max >= 2 && top.length === 1 ? top[0] : null;
  const delta = {};
  if (herd) herd.members.forEach((p) => (delta[p] = 1));
  const lonely = st.groups.filter((g) => g.members.length === 1).map((g) => g.members[0]);
  const noAnswer = st.players.filter((p) => !st.answers[p]);
  let newSheep = null;
  if (st.s.penalty === 'koyun') {
    // tek başına kalan TEK kişi kara koyunu alır; birden fazla yalnız varsa koyun yerinde kalır
    const alone = [...lonely, ...noAnswer];
    if (alone.length === 1) {
      newSheep = alone[0];
      st.sheep = newSheep;
    }
  } else {
    for (const p of [...lonely, ...noAnswer]) delta[p] = (delta[p] || 0) - 1;
  }
  for (const [p, d] of Object.entries(delta)) {
    const was = st.scores[p] || 0;
    st.scores[p] = Math.max(0, was + d);
    delta[p] = st.scores[p] - was; // puan 0'ın altına inmez: ekranda gerçek değişim görünsün
  }
  st.res = { herd: herd && herd.id, tie: max >= 2 && top.length > 1, delta, newSheep, lonely: [...lonely, ...noAnswer] };
  st.phase = 'result';
  // kazanan: hedefe ulaşan ve kara koyunu taşımayan
  const winners = st.players.filter((p) => st.scores[p] >= st.s.target && p !== st.sheep);
  if (winners.length) {
    const best = Math.max(...winners.map((p) => st.scores[p]));
    st.winners = winners.filter((p) => st.scores[p] === best);
  }
}

const game = {
  id: 'herd',
  name: 'Sürü Psikolojisi',
  emoji: '🐑',
  color: '#a3e635',
  min: 4,
  max: 20,
  tagline: 'En yaratıcı cevabı değil, çoğunluğun yazacağını bul. Yalnız kalan kara koyun olur!',
  rules: [
    ['Soru', '“Pizzaya asla konmaması gereken malzeme?” gibi ucu açık bir soru gelir.'],
    ['Cevap', 'Herkes gizlice tek bir cevap yazar. Amaç orijinal olmak DEĞİL; sürünün geri kalanının ne yazacağını tahmin etmek.'],
    ['Gruplama', 'Aynı cevaplar otomatik gruplanır (“kedi” ve “Kediler” aynı sayılır). Moderatör “ananas” ile “ananas dilimi” gibi aynı sayılması gerekenleri birleştirebilir.'],
    ['Puan', 'En kalabalık grup TEK ise o gruptakiler +1 puan alır. En kalabalık gruplar eşitse kimse puan almaz.'],
    ['Kara koyun 🐑‍⬛', 'Turda tek başına kalan (ya da cevap vermeyen) TEK kişi kara koyunu alır. Kara koyun başka biri yalnız kalana kadar onda kalır ve onu taşıyan kişi oyunu KAZANAMAZ. (Ayarlardan “yalnız kalan −1 puan” seçilebilir.)'],
    ['Bitiş', 'Hedef puana ulaşan ve kara koyunu taşımayan oyuncu kazanır.'],
  ],
  schema: [
    { key: 'packs', type: 'packs', content: 'herd', label: 'Soru paketleri' },
    { key: 'target', type: 'number', label: 'Kazanmak için puan', min: 3, max: 15 },
    { key: 'penalty', type: 'select', label: 'Yalnız kalana ceza', options: [['koyun', '🐑‍⬛ Kara koyun'], ['eksi', '−1 puan']] },
    { key: 'writeTime', type: 'select', label: 'Yazma süresi', options: [[0, 'Sınırsız'], [15, '15 sn'], [20, '20 sn'], [30, '30 sn'], [45, '45 sn'], [60, '60 sn']], help: 'Tek telefonda süre kullanılmaz' },
  ],
  localOff: ['writeTime'],
  defaults: { packs: ['genel', 'bizden', 'oyun'], target: 5, penalty: 'koyun', writeTime: 45 },
  validate(s) {
    return poolFrom('herd', s.packs).length < 3 ? 'Seçili paketlerde yeterli soru yok.' : null;
  },
  setup(players, s, ctx) {
    const st = { players: players.map((p) => p.id), names: names(players), s: { ...s }, pool: poolFrom('herd', s.packs), ctype: 'herd', scores: zeros(players), round: 0, sheep: null, winners: null };
    if (ctx && ctx.mode === 'local') st.s.writeTime = 0;
    newRound(st);
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const inGame = st.players.includes(me);
    switch (a.type) {
      case 'answer': {
        if (st.phase !== 'write' || !inGame) break;
        const t = String(a.text || '').trim().slice(0, 30);
        if (!t) break;
        st.answers[me] = t;
        if (st.players.every((p) => st.answers[p])) autoGroup(st);
        break;
      }
      case 'unanswer':
        if (st.phase === 'write' && inGame) delete st.answers[me];
        break;
      case 'skip':
        if (isAdmin(actor) && st.phase === 'write') autoGroup(st);
        break;
      case 'merge': {
        // moderatör: bir grubu diğerine kat
        if (!isAdmin(actor) || st.phase !== 'review') break;
        const from = st.groups.find((g) => g.id === a.from);
        const to = st.groups.find((g) => g.id === a.to);
        if (!from || !to || from === to) break;
        to.members.push(...from.members);
        st.groups = st.groups.filter((g) => g !== from);
        break;
      }
      case 'split': {
        if (!isAdmin(actor) || st.phase !== 'review') break;
        const g = st.groups.find((x) => x.members.includes(a.pid));
        if (!g || g.members.length < 2) break;
        g.members = g.members.filter((p) => p !== a.pid);
        st.groups.push({ id: 'g' + Date.now().toString(36), text: st.answers[a.pid], members: [a.pid] });
        break;
      }
      case 'confirm':
        if (isAdmin(actor) && st.phase === 'review') score(st);
        break;
      case 'next':
        if (!isAdmin(actor) || st.phase !== 'result') break;
        if (st.winners) st.phase = 'end';
        else newRound(st);
        break;
      case 'again':
        if (isAdmin(actor) && st.phase === 'end') {
          st.scores = Object.fromEntries(st.players.map((p) => [p, 0]));
          st.sheep = null;
          st.winners = null;
          st.round = 0;
          newRound(st);
        }
        break;
    }
  },
  tick(st) {
    if (expired(st.timer) && st.phase === 'write') {
      autoGroup(st);
      return true;
    }
    return false;
  },
  pending(st) {
    return st.phase === 'write' ? st.players.filter((p) => !st.answers[p]).map((pid) => ({ pid, note: 'Gizlice cevabını yaz' })) : [];
  },
  common(st) {
    const N = st.names;
    const groups = ['review', 'result', 'end'].includes(st.phase)
      ? [...st.groups].sort((a, b) => b.members.length - a.members.length).map((g) => ({
          id: g.id, text: g.text, members: g.members.map((p) => ({ id: p, name: N[p], text: st.answers[p] })),
          herd: st.res && st.res.herd === g.id,
        }))
      : null;
    return {
      phase: st.phase, round: st.round, prompt: st.prompt, timer: st.timer, target: st.s.target, penalty: st.s.penalty,
      players: st.players.map((id) => ({ id, name: N[id] })),
      done: Object.fromEntries(Object.keys(st.answers).map((p) => [p, true])),
      groups,
      res: st.res && { tie: st.res.tie, newSheep: st.res.newSheep && N[st.res.newSheep], lonely: st.res.lonely.map((p) => N[p]), delta: st.res.delta },
      sheep: st.sheep ? N[st.sheep] : null,
      sheepId: st.sheep,
      winners: st.winners ? st.winners.map((p) => N[p]) : null,
      ranking: ranked(st).map((r) => ({ ...r, name: r.id === st.sheep ? `${r.name} 🐑‍⬛` : r.name })),
    };
  },
  playerView(st, pid) {
    return { ...game.common(st), myAnswer: st.answers[pid] || null, mySheep: st.sheep === pid, myDelta: st.res ? st.res.delta[pid] || 0 : 0 };
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.players = st.players.filter((p) => p !== pid);
    if (st.sheep === pid) st.sheep = null;
    if (st.phase === 'write') {
      delete st.answers[pid];
      if (st.players.every((p) => st.answers[p])) autoGroup(st);
    } else if (st.phase === 'review') {
      for (const g of st.groups) g.members = g.members.filter((p) => p !== pid);
      st.groups = st.groups.filter((g) => g.members.length);
    }
  },
  PlayerScreen,
  TableScreen,
};
export default game;

const Prompt = ({ v, big }) => html`<div class=${`card question ${big ? 'big' : ''}`}>
  <div class="row between"><span class="tag">Tur ${v.round}</span><span class="tag">Hedef: ${v.target} puan</span></div>
  <div class="qtext">${[v.prompt]}</div>
</div>`;

function Groups({ v, admin, act }) {
  const [sel, setSel] = useState(null);
  const click = (g) => {
    if (!admin) return;
    if (!sel) return setSel(g.id);
    if (sel === g.id) return setSel(null);
    act({ type: 'merge', from: sel, to: g.id });
    setSel(null);
  };
  return html`<div class="herd-groups">
    ${v.groups.map((g) => html`<div class=${`herd-group ${g.herd ? 'herd' : ''} ${g.members.length === 1 ? 'alone' : ''} ${sel === g.id ? 'sel' : ''}`} onClick=${() => click(g)}>
      <div class="hg-count">${g.members.length === 1 ? '🐑‍⬛' : '🐑'.repeat(Math.min(g.members.length, 6))}${g.members.length > 6 ? ` ×${g.members.length}` : ''}</div>
      ${admin ? html`<button class="plain hg-text" aria-pressed=${sel === g.id}>${[trUpper(g.text)]}</button>` : html`<div class="hg-text">${[trUpper(g.text)]}</div>`}
      <div class="hg-members">${g.members.map((m) => html`<span class="chip static">${m.name}${m.text !== g.text ? html` <small>(${[m.text]})</small>` : ''}
        ${admin && g.members.length > 1 && html`<button class="mini-x" aria-label=${m.name + " adlı oyuncuyu gruptan ayır"} title="Gruptan ayır" onClick=${(e) => { e.stopPropagation(); act({ type: 'split', pid: m.id }); }}>✕</button>`}</span>`)}</div>
    </div>`)}
  </div>
  ${admin && html`<small class="muted">${sel ? 'Şimdi birleştirilecek grubu seç (iptal için aynı gruba dokun).' : 'Aynı sayılması gereken grupları birleştirmek için önce birine, sonra diğerine dokun.'}</small>`}`;
}

function ResultBanner({ v }) {
  if (!v.res) return null;
  return html`<div class="card center">
    ${v.res.tie ? html`<h3>⚖️ Sürü bölündü — en kalabalık gruplar eşit, kimse puan almadı.</h3>` : v.groups.find((g) => g.herd) ? html`<h3>🐑 Sürü: “${v.groups.find((g) => g.herd).text}” — gruptakiler +1</h3>` : html`<h3>Çoğunluk oluşmadı.</h3>`}
    ${v.penalty === 'koyun'
      ? v.res.newSheep ? html`<p>🐑‍⬛ Kara koyun artık <b>${v.res.newSheep}</b>’de!</p>` : v.sheep ? html`<p class="muted">Kara koyun hâlâ ${v.sheep}’de.</p>` : ''
      : v.res.lonely.length ? html`<p>Yalnız kalanlar −1 (puan 0’ın altına inmez): ${v.res.lonely.join(', ')}</p>` : ''}
  </div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.winners.join(' & ')} kazandı!</h2></div><${Podium} list=${v.ranking} title="Final" /></div>`;
  return html`<div class="stack">
    ${v.mySheep && html`<${Banner} kind="warn">🐑‍⬛ Kara koyun sende! Başkası yalnız kalana kadar kazanamazsın.<//>`}
    ${v.timer && html`<div class="row center"><${Timer} t=${v.timer} /></div>`}
    <${Prompt} v=${v} />
    ${ph === 'write' && (v.myAnswer
      ? html`<div class="card center"><p>Cevabın:</p><div class="big-txt">“${[v.myAnswer]}”</div><button class="btn xs ghost mt" onClick=${() => act({ type: 'unanswer' })}>Değiştir</button><p class="muted">Sürü bekleniyor…</p></div>`
      : html`<${AnswerForm} label="Çoğunluk ne yazar?" max=${30} timer=${v.timer} placeholder="Herkesin yazacağı şey…" onSubmit=${(t) => act({ type: 'answer', text: t })} />`)}
    ${ph === 'review' && html`<${Banner}>Moderatör cevapları kontrol ediyor…<//><${Groups} v=${v} />`}
    ${ph === 'result' && html`<div class="card center"><p>Bu tur</p><div class="big-txt">${v.myDelta > 0 ? '+' : ''}${v.myDelta}</div></div>
      <${ResultBanner} v=${v} /><${Groups} v=${v} /><${Podium} list=${v.ranking} />`}
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  if (ph === 'end') {
    return html`<div class="stack tv"><div class="result townwin"><div class="result-emoji">🏆</div><h2>${v.winners.join(' & ')} sürünün lideri!</h2></div>
      <${Podium} list=${v.ranking} title="Final" /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeniden oyna</button></div>`;
  }
  return html`<div class="stack tv">
    <${Prompt} v=${v} big />
    ${v.sheep && html`<div class="center muted">🐑‍⬛ Kara koyun: <b>${v.sheep}</b></div>`}
    ${v.timer && html`<${Timer} t=${v.timer} big />`}
    ${ph === 'write' && html`<${Banner}>${local ? 'Telefon sırayla dolaşsın, herkes gizlice yazsın.' : 'Telefonlarınıza çoğunluğun yazacağını düşündüğünüz cevabı yazın.'}<//>
      <${DoneList} players=${v.players} done=${v.done} />
      ${!local && html`<button class="btn xs ghost" onClick=${() => act({ type: 'skip' })}>Beklemeyi bitir</button>`}`}
    ${ph === 'review' && html`<${Groups} v=${v} admin act=${act} />
      <button class="btn primary big block" onClick=${() => act({ type: 'confirm' })}>Gruplar doğru — puanla</button>`}
    ${ph === 'result' && html`<${ResultBanner} v=${v} /><${Groups} v=${v} /><${Podium} list=${v.ranking} />
      <button class="btn primary big block" onClick=${() => act({ type: 'next' })}>${v.winners ? 'Sonuçlar 🏁' : 'Sonraki soru →'}</button>`}
  </div>`;
}
