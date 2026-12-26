// node --test tests/rules.mjs — düzeltilmiş oyun mantığı hataları geri gelmesin
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { addEventListener() {}, hidden: false };
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const mem = new Map();
mem.set('larrp.settings', JSON.stringify({ _v: 2, _room: { intro: 'yok' } }));
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { getGame } = await import('../js/games/index.js');
const { sameWord } = await import('../js/core/util.js');
const { Room } = await import('../js/core/room.js');
const { importPacks, customPacks } = await import('../js/content/index.js');

const NAMES = ['Ada', 'Efe', 'Can', 'Naz', 'Su', 'Ela', 'Ege', 'Ece'];
const start = (id, n, s = {}, ctx = { mode: 'net' }) => {
  const g = getGame(id);
  const st = g.setup(NAMES.slice(0, n).map((name, i) => ({ id: 'p' + i, name })), { ...structuredClone(g.defaults), ...s }, ctx);
  return { g, st, act: (who, type, x = {}) => g.act(st, who, { type, ...x }, ctx), leave: (p) => g.removePlayer(st, p, ctx) };
};
const wolfWith = (roles, s = {}) => {
  const w = start('wolf', roles.length, s);
  roles.forEach((r, i) => { w.st.roles['p' + i] = w.st.startRoles['p' + i] = r; });
  w.act('host', 'start');
  return w;
};

test('Kapışma: finalist çıkınca kalan şampiyon olur', () => {
  const { st, act, leave } = start('clash', 4);
  for (let i = 0; i < 60 && !(st.phase === 'bracket' && st.alive.length === 2); i++) act('host', st.phase === 'bracket' ? 'next' : 'skip');
  assert.equal(st.phase, 'bracket');
  const [gone, stays] = st.alive;
  leave(gone);
  assert.equal(st.phase, 'end');
  assert.equal(st.champion, stays);
});

test('Kapışma / Laf: cevapsız eşleşmede boş oylama açılmaz; yazar kimliği telefona gitmez', () => {
  for (const id of ['clash', 'quip']) {
    const a = start(id, 5);
    a.act('host', 'skip');
    assert.equal(a.st.phase, 'show', id);
    const b = start(id, 5);
    for (const m of b.st.matches) for (const p of m.players) b.act(p, 'answer', { match: m.id, text: 'laf ' + p });
    assert.equal(b.st.phase, 'vote', id);
    const m = b.st.matches[0], voter = b.st.players.find((p) => !m.players.includes(p));
    const v = b.g.playerView(b.st, voter);
    for (const c of v.match.cards) assert.ok(!b.st.players.includes(c.key), id);
    b.act(voter, 'vote', { target: v.match.cards[0].key });
    assert.equal(b.g.playerView(b.st, voter).myVote, v.match.cards[0].key);
  }
});

test('Kapışma: boş geçme hakkı sırayla dağılır', () => {
  const { st, act } = start('clash', 7);
  const byes = [];
  for (let i = 0; i < 200 && st.phase !== 'end'; i++) {
    if (st.phase === 'write' && st.bye && !byes.includes(st.stage + st.bye)) byes.push(st.stage + st.bye);
    act('host', st.phase === 'bracket' ? 'next' : 'skip');
  }
  const who = byes.map((x) => x.slice(1));
  assert.equal(new Set(who).size, who.length);
});

test('Kurt Adam: yeniden oyna çıkanı almaz ve eski haberleri siler', () => {
  const { st, act, leave } = wolfWith(['kurt', 'kahin', 'koylu', 'koylu', 'koylu', 'koylu', 'koylu']);
  leave('p6');
  st.hunted = { by: 'p1', target: 'p2' };
  leave('p0');
  assert.equal(st.phase, 'end');
  act('host', 'again');
  assert.deepEqual(st.players, ['p1', 'p2', 'p3', 'p4', 'p5']);
  assert.equal(st.phase, 'reveal');
  assert.equal(st.hunted, undefined);
});

test('Kurt Adam: Kâhin çıkınca Çırak, rol modeli çıkınca Yabani Çocuk devralır', () => {
  const { st, leave } = wolfWith(['kurt', 'kahin', 'cirak', 'vahsi', 'koylu', 'koylu', 'koylu', 'koylu']);
  st.models.p3 = 'p4';
  leave('p1');
  assert.equal(st.roles.p2, 'kahin');
  leave('p4');
  assert.equal(st.roles.p3, 'kurt');
});

test('Kurt Adam: bozuk rol dağılımı reddedilir, hazır setler geçerlidir', () => {
  const g = getGame('wolf');
  const v = (counts, n) => g.validate({ ...g.defaults, counts }, n);
  assert.match(v({ kurt: 4, koylu: 1 }, 5), /kurt/);
  assert.match(v({ kurt: 1, cadi: 2, koylu: 4 }, 7), /Cadı/);
  assert.match(v({ kurt: 1, copcatan: 2, koylu: 4 }, 7), /Çöpçatan/);
  assert.equal(v({ kurt: 1, kahin: 1, koylu: 4 }, 6), null);
});
test('Kurt Adam: her hazır set her oyuncu sayısında kabul edilir', async () => {
  const { suggest } = await import('../js/games/wolf.js');
  const g = getGame('wolf');
  for (const kind of ['klasik', 'dengeli', 'kaos', 'yeni']) for (let n = 5; n <= 24; n++) assert.equal(g.validate({ ...g.defaults, counts: suggest(n, kind) }, n), null, kind + n);
});

test('Kurt Adam: süre bitince son oylar, sonra oylama kapanır; bekleneni atlama çalışır', () => {
  const { g, st, act } = wolfWith(['kurt', 'kahin', 'koylu', 'koylu', 'koylu', 'koylu', 'koylu'], { mayor: false });
  act('host', 'skipWait');
  assert.equal(st.phase, 'dawn');
  act('host', 'toDay');
  st.timer.deadline = 0;
  g.tick(st, Date.now(), {});
  assert.equal(st.phase, 'day');
  assert.ok(st.timeUp);
  st.timer.deadline = 0;
  g.tick(st, Date.now(), {});
  assert.equal(st.phase, 'lynched');
});

test('Borsa: en yakın tahmin her zaman ödül alır', () => {
  for (const [kind, val, a, b] of [['imdb', 8.7, 8.4, 7.1], ['price', 39.99, 42, 10], ['price', 0, 0.01, 5], ['year', 2015, 2010, 2001]]) {
    const { st, act } = start('stock', 2);
    st.kind = kind;
    st.item = { ...st.item, film: kind === 'imdb', [kind]: val };
    act('p0', 'guess', { val: a, stake: 100 });
    act('p1', 'guess', { val: b, stake: 100 });
    assert.deepEqual(st.result.rows.filter((r) => r.best).map((r) => r.id), ['p0'], kind);
  }
});

test('Kelime denetimi: ek farkı aynı, başka kelimeler farklı', () => {
  for (const x of 'kale/kalem masa/masal para/paraşüt kart/kartal alt/altın tel/telsiz deniz/denizaltı biber/biberon çadır/cadı köy/koyun kek/keklik dede/dedektif'.split(' ')) assert.ok(!sameWord(...x.split('/')), x);
  for (const x of 'kedi/kediler kitap/kitabı çiçek/çiçeği KEDİ/kedi ağaç/ağacı kale/kaleyi okul/okulda ev/evler'.split(' ')) assert.ok(sameWord(...x.split('/')), x);
});

test('Tek İpucu: çift "Bildi" bir kez sayılır; sonuçta çıkan tahmincinin puanı kalır', () => {
  const a = start('clue', 4, { mode: 'sozlu' });
  const [g1, g2] = a.st.players.filter((p) => p !== a.st.guesser);
  const cardNo = a.st.cardNo;
  a.act(g1, 'oral', { res: 'ok', cardNo });
  a.act(g2, 'oral', { res: 'ok', cardNo });
  assert.equal(a.st.score, 1);
  const b = start('clue', 4);
  for (const p of b.st.players) if (p !== b.st.guesser) b.act(p, 'clue', { text: 'ipucu' + p });
  b.act('host', 'confirmReview');
  b.act(b.st.guesser, 'guess', { text: b.st.word.w });
  b.leave(b.st.guesser);
  assert.equal(b.st.score, 1);
  assert.equal(b.st.history.length, 1);
});

test('Sessiz Sinema: çift dokunma tek kelime; tek kişilik takım atlanır', () => {
  const { st, act, leave, g } = start('mime', 5, { mode: 'takim', perTurn: 'coklu' });
  act(st.actor, 'go');
  const n = st.wordNo;
  act(st.actor, 'got', { n });
  act(st.actor, 'got', { n });
  assert.equal(st.turnLog.length, 1);
  const team = ['A', 'B'].find((t) => st.players.filter((p) => st.teamOf[p] === t).length === 2);
  leave(st.players.find((p) => st.teamOf[p] === team));
  assert.match(g.warn(st), /Takım/);
  for (let i = 0; i < 40 && st.phase !== 'end'; i++) {
    if (st.phase === 'ready') assert.notEqual(st.teamOf[st.actor], team);
    act('host', st.phase === 'ready' ? 'go' : st.phase === 'act' ? 'giveUp' : 'next');
  }
  assert.equal(st.phase, 'end');
});

test('Gölge Ajanlar: son Gölge çıkarsa Teşkilat kazanır, Lider çıkarsa liderlik geçer', () => {
  const a = start('agents', 8, { shadows: 2 });
  a.act('host', 'start');
  const lider = a.st.players.find((p) => a.st.roles[p] === 'lider');
  const other = a.st.players.find((p) => a.st.roles[p] === 'golge');
  a.leave(lider);
  assert.equal(a.st.roles[other], 'lider');
  a.leave(other);
  assert.equal(a.st.phase, 'result');
  assert.equal(a.st.result.winner, 'T');
});

test('Dalga Boyu: tahminci kalmayınca tur puansız geçer', () => {
  const { st, act, leave } = start('wave', 4, { mode: 'takim' });
  act('host', 'pick', { i: 0 });
  const team = st.teamOf[st.giver];
  leave(st.players.find((p) => p !== st.giver && st.teamOf[p] === team));
  assert.deepEqual(st.teamScores, { A: 0, B: 0 });
  assert.ok(st.phase === 'end' || st.teamOf[st.giver] !== team);
});

test('Yalancı: doğru şık numarasından anlaşılmaz; beğeni son turda ikiye katlanır', () => {
  const pos = new Set();
  for (let k = 0; k < 60; k++) {
    const { st, act, g } = start('fib', 3, { rounds: 1, packs: ['doga'] });
    st.round = 1;
    ['zırva', 'hurma', 'kepçe'].forEach((t, i) => act('p' + i, 'lie', { text: t }));
    const v = g.playerView(st, 'p0');
    const ti = st.options.findIndex((o) => o.kind === 'truth');
    assert.match(v.options[ti].id, /^o\d+_\d+$/);
    pos.add(ti);
    const lie = st.options.find((o) => o.authors.includes('p1'));
    act('p0', 'like', { id: lie.id });
    act('host', 'skip');
    assert.equal(st.scores.p1, 200);
    assert.equal(st.phase, 'reveal');
  }
  assert.ok(pos.size > 2);
});

test('Derbi: kasırga bitireni itmez, güç mesajı sınırlıdır', () => {
  const { st, act, g } = start('derby', 3, { events: true });
  act('host', 'start');
  st.startAt = 0;
  g.tick(st);
  for (let i = 0; i < 200; i++) act('p0', 'power', { v: 2 });
  assert.ok(st.pos.p0 < 20, String(st.pos.p0));
  st.pos.p1 = 100;
  st.finish = ['p1'];
  for (let i = 0; i < 80; i++) { st.nextEvent = 0; g.tick(st); assert.equal(st.pos.p1, 100); }
});

test('Bomba: kablo tablolarında aynı koşul iki kez yazmaz', () => {
  for (let k = 0; k < 400; k++) {
    const { st } = start('bomb', 4);
    for (const r of Object.values(st.manual.wires)) assert.equal(new Set(r.rules.map((x) => x.cond.t)).size, 3);
  }
});

test('Sürü: −1 yalnız gerçekten düşen puanı gösterir', () => {
  const { st, act } = start('herd', 4, { penalty: 'eksi' });
  ['kedi', 'kedi', 'kedi', 'uçak'].forEach((t, i) => act('p' + i, 'answer', { text: t }));
  act('host', 'confirm');
  assert.equal(st.scores.p3, 0);
  assert.equal(st.res.delta.p3, 0);
});

test('Çıkan casus ve sahte ressamın adı sonuçta görünür', () => {
  const a = start('spy', 5, { spies: 1 });
  const spy = a.st.spies[0];
  a.leave(spy);
  assert.match(a.g.tableView(a.st).result.spies.join(), new RegExp(a.st.names[spy]));
  const b = start('fake', 5, { fakes: 1 });
  const fake = b.st.fakes[0];
  b.leave(fake);
  assert.match(b.g.tableView(b.st).result.fakes.join(), new RegExp(b.st.names[fake]));
});

test('Çizgi Zinciri: tek telefonda yazma süresi yok; çıkan yeni zincire girmez', () => {
  assert.equal(start('draw', 4, {}, { mode: 'local' }).st.timer, null);
  const { st, act, leave } = start('draw', 4);
  assert.ok(st.timer);
  leave('p1');
  for (let i = 0; i < 80 && st.phase !== 'end'; i++) act('host', st.phase === 'replay' ? 'rp' : 'skip', { dir: 1 });
  act('host', 'again');
  assert.deepEqual([...st.players].sort(), ['p0', 'p2', 'p3']);
});

test('Oda: kimlik koruması, tek telefona geçiş ve lobiye dönüş', () => {
  const r = new Room({ mode: 'net', origin: 'net', hostMode: 'player' });
  r.stopTick();
  r.setHostPlayer('Mod');
  const join = (pid, key, name) => r.auth(pid, key) && (r.onJoin(pid, name), true);
  assert.ok(join('p_aaaa1111', 'anahtar-1', 'Ada'));
  assert.ok(join('p_bbbb2222', 'anahtar-2', 'Efe'));
  assert.ok(!r.auth('p_aaaa1111', 'baska-anahtar'), 'başkasının yerine geçilemez');
  assert.ok(r.auth('p_aaaa1111', 'anahtar-1'), 'aynı cihaz geri dönebilir');
  for (const pid of ['host', r.hostPid, '__proto__', '', null, 7]) assert.ok(!r.auth(pid, 'anahtar-9'), String(pid));
  assert.ok(!JSON.stringify(r.viewFor('p_bbbb2222')).includes('anahtar'), 'anahtar kimseye gönderilmez');
  r.selectGame('fib');
  assert.equal(r.start(), null);
  assert.ok(r.game.state.timer);
  r.setMode('local');
  assert.equal(r.game.state.timer, null);
  assert.equal(r.game.state.s.voteTime, 0);
  r.setMode('net');
  assert.equal(r.game.state.s.voteTime, 30);
  r.setMode('local');
  r.kick('p_bbbb2222');
  assert.match(r.warning(), /en az 3/);
  r.endGame();
  assert.equal(r.mode, 'net');
  clearTimeout(r._saveT);
});

test('Set içe aktarma: bozuk içerik ayıklanır, eski bozuk kayıt sayfayı bozmaz', () => {
  mem.delete('larrp.packs');
  assert.equal(importPacks({ type: 'clue', name: 'Bozuk', words: { kolay: 'x' } }), 0);
  assert.equal(importPacks({ type: 'stock', name: 'Bozuk', items: [1, null, {}] }), 0);
  assert.equal(importPacks({ type: 'constructor', name: 'x', items: ['a'] }), 0);
  assert.equal(importPacks({ packs: [{ type: 'clue', name: 'Yarım', words: { kolay: ['a', 3, null] } }, null] }), 1);
  assert.deepEqual(customPacks()[0].words, { kolay: ['a'], orta: [], zor: [] });
  mem.set('larrp.packs', JSON.stringify([{ id: 'c_1', type: 'clue', name: 'Eski', words: { kolay: ['a'] } }, { id: 'c_2', type: 'fib', name: 'Kötü' }]));
  assert.deepEqual(customPacks().map((p) => p.id), ['c_1']);
  mem.delete('larrp.packs');
});

// ---------- yeni oyunlar ve özellikler ----------
test('İki Doğru Bir Yalan: yalan hangisi telefona gitmez, puanlar doğru', () => {
  const { g, st, act } = start('truth', 3);
  for (const p of st.players) act(p, 'write', { texts: ['doğru1' + p, 'doğru2' + p, 'YALAN' + p] });
  assert.equal(st.phase, 'vote');
  const teller = st.order[0], [a, b] = st.players.filter((p) => p !== teller), lie = st.cards.findIndex((c) => c.lie);
  assert.ok(g.playerView(st, a).cards.every((c) => c.lie === null));
  act(teller, 'vote', { i: lie, idx: 0 });
  assert.equal(st.votes[teller], undefined);
  act(a, 'vote', { i: lie, idx: 0 });
  act(b, 'vote', { i: (lie + 1) % 3, idx: 0 });
  assert.deepEqual([st.phase, st.scores[a], st.scores[b], st.scores[teller]], ['reveal', 2, 0, 1]);
});
test('İki Doğru Bir Yalan: sahnedeki kişi çıkınca sıra ilerler', () => {
  const { st, act, leave } = start('truth', 4);
  for (const p of st.players) act(p, 'write', { texts: ['a', 'b', 'c' + p] });
  const gone = st.order[0];
  leave(gone);
  assert.equal(st.phase, 'vote');
  assert.notEqual(st.order[st.idx], gone);
});
test('İsim Şehir: harf başlamadan sızmaz; ortak 5, tek 10, yalnız 20; itiraz ve moderatör kararı', () => {
  const { g, st, act } = start('city', 4, { cats: ['İsim', 'Şehir'] });
  assert.equal(g.tableView(st).letter, null);
  act('host', 'go');
  st.letter = 'K';
  const fill = (p, a, b) => act(p, 'fill', { round: 1, ans: { 0: a, 1: b } });
  fill('p0', 'Kerem', 'Konya'); fill('p1', 'kerem', ''); fill('p2', 'Kaan', 'Ankara'); fill('p3', 'Kemal', '');
  act('host', 'skip');
  const pts = () => Object.fromEntries(g.tableView(st).rows.map((r) => [r.id, r.pts]));
  assert.deepEqual(pts(), { p0: 5, p1: 5, p2: 10, p3: 10 });
  act('p0', 'object', { pid: 'p3', cat: 0 }); act('p1', 'object', { pid: 'p3', cat: 0 });
  assert.equal(pts().p3, 0);
  act('host', 'judge', { pid: 'p3' });
  assert.equal(pts().p3, 10);
  act('host', 'next');
  assert.deepEqual(pts(), { p0: 20, p1: 0, p2: 0, p3: 0 });
});
test('İsim Şehir: Türkçe klavyesi olmayanın yazdığı da harfe uyar', async () => {
  const { startsWith } = await import('../js/games/city.js');
  for (const [t, l, ok] of [['istanbul', 'İ', true], ['Istanbul', 'İ', true], ['Cinar', 'Ç', true], ['Çınar', 'C', false], ['Şeker', 'S', false], ['sakarya', 'S', true], ['', 'A', false]]) assert.equal(startsWith(t, l), ok, t + l);
});
test('Alnımda Ne Var: kelime yalnız doğru telefonlarda; çift basış tek sayılır', () => {
  for (const style of ['alin', 'telefon']) {
    const { g, st, act } = start('head', 4, { style });
    act(st.actor, 'go');
    const other = st.players.find((p) => p !== st.actor);
    assert.equal(!!g.playerView(st, st.actor).word, style === 'alin');
    assert.equal(!!g.playerView(st, other).word, style === 'telefon');
    assert.ok(!JSON.stringify(g.tableView(st)).includes(st.word));
    const id = st.cardId, who = style === 'alin' ? st.actor : other;
    act(who, 'ok', { cardId: id }); act(who, 'ok', { cardId: id });
    act(style === 'alin' ? other : st.actor, 'ok', { cardId: st.cardId });
    assert.equal(st.scores[st.actor], 1, style);
  }
});
test('Alnımda Ne Var: eğme sensörü iki yönde de bir kez sayar', async () => {
  const { tiltReader } = await import('../js/games/head.js');
  const got = [];
  const read = tiltReader((t) => got.push(t));
  const at = (beta, gamma) => read({ beta, gamma });
  at(0, 0); at(0, 88); at(170, 20); at(180, 5); at(0, -88); at(5, 10); at(0, 2);
  assert.deepEqual(got, ['ok', 'pass']); // ilk düz duruş sayılmaz
});
test('Akşam skoru: bir kez yazılır, yeniden oynanınca eklenir, yeni kimlikle dönen adından tanınır', async () => {
  const { outcome, standings } = await import('../js/core/evening.js');
  const r = new Room({ mode: 'local', origin: 'local' });
  ['Ada', 'Efe', 'Can'].forEach((n) => r.addLocalPlayer(n));
  r.gameId = 'stock';
  assert.equal(r.start(), null);
  const [a, b, c] = r.game.state.players;
  Object.assign(r.game.state, { phase: 'end', coins: { [a]: 90, [b]: 90, [c]: 0 } });
  r.changed(); r.changed();
  assert.deepEqual(standings(r.evening).map((x) => [x.name, x.pts, x.wins]), [['Ada', 5, 1], ['Efe', 5, 1], ['Can', 1, 0]]);
  r.act('host', { type: 'again' });
  assert.notEqual(r.game.state.phase, 'end');
  Object.assign(r.game.state, { phase: 'end', coins: { [a]: 0, [b]: 0, [c]: 7 } });
  r.changed();
  assert.equal(r.evening.log.length, 2);
  r.endGame();
  r.kick(c); const c2 = r.addLocalPlayer('Can');
  r.start(); r.game.state.phase = 'end'; r.changed();
  assert.equal(r.evening.total[c2].pts, 11); // 1 + 5 + herkes eşit: 5
  r.close();
  const P = ['x', 'y', 'z'];
  assert.deepEqual(outcome('wolf', { players: P, phase: 'end', winner: 'kurt', roles: { x: 'kurt', y: 'koylu', z: 'hain' } }).winners, ['x', 'z']);
  assert.deepEqual(outcome('tabu', { players: P, phase: 'end', teamOf: { x: 'A', y: 'B', z: 'A' }, teamScores: { A: 1, B: 4 } }).pts, { x: 1, y: 3, z: 1 });
  // her oyun bitince akşama puan yazabilmeli
  const { GAMES } = await import('../js/games/index.js');
  for (const G of GAMES) {
    const { st } = start(G.id, Math.max(6, G.min));
    if (G.id === 'agents') Object.assign(st, { phase: 'result', result: { winner: 'T' } });
    else st.phase = G.id === 'spy' ? 'over' : G.id === 'bomb' ? 'won' : 'end';
    if (G.id === 'wolf') st.winner = 'koy';
    const o = outcome(G.id, st);
    assert.ok(o && st.players.every((p) => o.pts[p] >= 1), G.id);
  }
  assert.equal(outcome('bomb', { players: P, phase: 'play' }), null);
});
test('Anlatım: ilk oynayışta çıkar, herkes atlayınca oyun başlar', () => {
  mem.delete('larrp.played');
  const r = new Room({ mode: 'net', origin: 'net', settings: { _v: 2, _room: { intro: 'ilk' } } });
  for (const [i, n] of ['Ada', 'Efe', 'Can', 'Naz'].entries()) r.onJoin('p_aaaa' + i, n);
  r.gameId = 'herd';
  assert.equal(r.start(), null);
  assert.equal(r.game, null);
  assert.equal(r.viewFor('p_aaaa0').stage, 'intro');
  for (let i = 0; i < 4; i++) r.introDone('p_aaaa' + i);
  assert.equal(r.game.id, 'herd');
  r.endGame();
  r.start();
  assert.ok(r.game && !r.intro, 'ikinci kez anlatım çıkmaz');
  r.close();
});
test('Aile modu: alkol/kumar kartı çıkmaz, yetişkin seti gizlenir, kapatınca geri gelir', async () => {
  const { setFamily, packsFor, savePack } = await import('../js/content/index.js');
  savePack({ type: 'who', name: 'ÖzelSetim', emoji: 'x', items: ['soru'], adult: true });
  const has = (t, w) => packsFor(t).some((p) => JSON.stringify(p).includes(w));
  assert.ok(has('tabu', 'Tirbuşon') && has('who', 'ÖzelSetim'));
  setFamily(true);
  assert.ok(!has('tabu', 'Tirbuşon') && !has('who', 'ÖzelSetim') && has('tabu', 'Pizza') && !has('spy', 'Rakı'));
  setFamily(false);
  assert.ok(has('tabu', 'Tirbuşon'));
});
test('Set linki: gidip gelen set aynı; bozuk ve şişirilmiş link reddedilir', async () => {
  const { squeeze, unsqueeze, toB64, fromB64 } = await import('../js/core/codec.js');
  const p = { type: 'who', name: 'Şöförün “çay”ı 🫖', items: ['ığüşöç?'] };
  assert.deepEqual(await unsqueeze(fromB64(toB64(await squeeze(p)))), p);
  await assert.rejects(unsqueeze(fromB64(toB64(await squeeze(p)).slice(0, -9))));
  await assert.rejects(unsqueeze(await squeeze('a'.repeat(3e6))));
});
test('Moderatör yedeği: anahtar ve yedek ayrı telefonlarda; yeni moderatör kaldığı yerden sürdürür', async () => {
  const key = (i) => 'anahtar_' + i + '_uzun', pid = (i) => 'p_aaaa' + i;
  const sent = {};
  const r = new Room({ code: 'ABCD', mode: 'net', origin: 'net', hostMode: 'player' });
  r.setHostPlayer('Mod', null, 'moderator_anahtari');
  r.transport = { send: (p, m) => (sent[p] ||= []).push(m), close() {} };
  for (let i = 0; i < 3; i++) { assert.ok(r.auth(pid(i), key(i))); r.onMessage(pid(i), { t: 'join', name: 'O' + i }); }
  r.gameId = 'fib'; r.start();
  r.act(pid(0), { type: 'lie', text: 'uydurma' });
  await r.backup();
  const kinds = (p) => sent[p].map((m) => m.t).filter((t) => t.startsWith('bk'));
  assert.deepEqual([kinds(pid(0)), kinds(pid(1)), kinds(pid(2))], [['bk'], ['bkkey'], ['bkkey']]);
  const sealed = sent[pid(0)].find((m) => m.t === 'bk').s, bk = sent[pid(1)].find((m) => m.t === 'bkkey').k;
  assert.ok(!sealed.includes('uydurma'));
  const left = r.game.state.timer.deadline - Date.now(), hostPid = r.hostPid;
  r.close();
  await new Promise((ok) => setTimeout(ok, 60));
  const n = Room.takeOver({ code: 'ABCD', net: 'p2p', sealed, pid: pid(0), epoch: 1 });
  n.transport = { send: (p, m) => (sent[p] ||= []).push(m), close() {} };
  n.auth(pid(2), 'baskasinin_anahtari'); await n.tryUnseal(pid(2), { t: 'join', name: 'sahte' });
  assert.ok(n.sealed);
  n.auth(pid(1), key(1)); await n.tryUnseal(pid(1), { t: 'join', name: 'O1', bk });
  assert.equal(n.sealed, null);
  assert.equal(n.game.state.lies[pid(0)], 'uydurma');
  assert.ok(Math.abs(n.game.state.timer.deadline - Date.now() - left) < 40, 'süre yedekteki yerden sürer');
  assert.equal(sent[pid(2)].at(-1).t, 'denied');
  assert.deepEqual(n.players.filter((p) => p.connected).map((p) => p.id).sort(), [pid(0), pid(1)]);
  assert.equal(n.auth(hostPid, 'yanlis_anahtar'), false);
  assert.equal(n.auth(hostPid, 'moderator_anahtari'), true);
  n.close();
});

test('İngilizce: sözlükte değer yerleri eksiksiz; şablon, kalıp ve birleşik metin çevrilir', async () => {
  const { EN } = await import('../js/en.js');
  const ph = (s) => [...new Set(s.match(/\{\d+\}/g) || [])].sort().join();
  for (const [k, v] of Object.entries(EN)) assert.equal(ph(k), ph(v), k);
  const { use, t, template } = await import('../js/i18n.js');
  for (const f of ['alert', 'confirm', 'prompt']) globalThis.window[f] = (x) => x;
  assert.equal(t('Oda kur'), 'Oda kur');
  use(EN);
  assert.equal(t('Kurt Adam için en az 5 oyuncu gerekli (şu an 3).'), 'Werewolf needs at least 5 players (now 3).');
  assert.equal(t('🐺 Kurt Adam'), '🐺 Werewolf');
  assert.equal(t('Ünlü kişi'), 'Famous person');
  assert.equal(t('60 sn'), '60 s');
  assert.equal(window.confirm('Ada çıkarılsın mı?'), 'Remove Ada?');
  // değerlerin sırası çeviride değişse de doğru yere gider; içerik (dizi) hiç çevrilmez
  const got = template.on((s, ...v) => ({ s, v }), ['<p>', ' kişide ', ' kurt çok fazla: oyun başlamadan kurtlar kazanır. Kurt sayısını azalt.</p>'], [5, 4]);
  assert.deepEqual(got.v, [4, 5]);
  const raw = template.on((s, ...v) => v, ['<b>', '</b>'], [['Telefon']]);
  assert.deepEqual(raw, [['Telefon']]);
  use({});
  template.on = null;
});

test('Oyuncu rozetleri: oyun çizimleri seçimden ayrı, karakterler tüm renklerde ve iki dilde', async () => {
  const { GAMES } = await import('../js/games/index.js');
  const { BADGES, GAME_BADGES, badgeLayers } = await import('../js/core/badges.js');
  const { FACES, HUES, HUE_NAMES, okAvatar } = await import('../js/core/avatar.js');
  const { EN } = await import('../js/en.js');
  for (const g of GAMES) {
    assert.equal(GAME_BADGES[g.id]?.name, g.name);
    assert.ok(!FACES.includes(g.id));
    assert.ok(!Object.hasOwn(BADGES, g.id));
  }
  assert.equal(new Set(FACES.map(id => JSON.stringify(badgeLayers(id)))).size, FACES.length);
  assert.equal(HUE_NAMES.length, HUES.length);
  for (const name of HUE_NAMES) assert.ok(EN[name], name);
  for (const e of FACES) {
    assert.ok(EN[BADGES[e].name], e);
    assert.match(e, /^[a-z]+$/);
    for (const c of HUES) assert.deepEqual(okAvatar({ e, c }), { e, c });
  }
  for (const e of ['constructor', '__proto__', 'unknown', null, ['spy']]) assert.equal(okAvatar({ e, c: HUES[0] }), null);
  assert.equal(okAvatar({ e: 'spy', c: 'red' }), null);
});

test('Eski oyun simgeleri her cihazda aynı karaktere taşınır, renk ve süs korunur', async () => {
  const { GAMES } = await import('../js/games/index.js');
  const { availableFaces, myAvatar, okAvatar, setFaces, faceOf } = await import('../js/core/avatar.js');
  const old = GAMES.map(({id}) => ({e:id, c:'#14b8a6', trim:'bow'}));
  const avatars = old.map(okAvatar);
  assert.equal(new Set(avatars.map(a => a.e)).size, old.length);
  const r = new Room({ players:old.map((av,i) => ({id:'p'+i, name:'P'+i, av, connected:true})) });
  try {
    setFaces(r.viewFor('p0').players);
    for (const [i, a] of avatars.entries()) {
      assert.ok(availableFaces().includes(a.e));
      assert.deepEqual(a, { ...old[i], e:a.e });
      assert.deepEqual(okAvatar(a), a);
      assert.deepEqual(faceOf('p'+i), a);
      assert.deepEqual(r.toJSON().players[i].av, a);
      mem.set('larrp.avatar', JSON.stringify(old[i]));
      assert.deepEqual(myAvatar(), a);
      assert.deepEqual(JSON.parse(mem.get('larrp.avatar')), a);
    }
    assert.equal(okAvatar({ ...old[0], e:String.fromCodePoint(0x1f921) }).e, 'palyacos');
  } finally {
    r.close();
    setFaces([]);
    mem.delete('larrp.avatar');
  }
});

test('Oyuncu rozeti: eski cihaz, eski oda, seçim değişikliği ve oyunlar arası aktarım', async () => {
  const { GAMES } = await import('../js/games/index.js');
  const { myAvatar, setFaces, faceOf, okAvatar } = await import('../js/core/avatar.js');
  const old = { e: String.fromCodePoint(0x1f98a), c: '#14b8a6' }, fox = { e: 'fox', c: old.c };
  const selected = { e: 'palyacos', c: '#a855f7' };
  mem.set('larrp.avatar', JSON.stringify(old));
  assert.deepEqual(myAvatar(), fox);
  assert.deepEqual(JSON.parse(mem.get('larrp.avatar')), fox);
  const r = new Room({ players: [{ id: 'p1', name: 'Ada', av: old, connected: true }] });
  try {
    assert.deepEqual(r.players[0].av, fox);
    r.onJoin('p2', 'Mert', old);
    assert.deepEqual(r.players[1].av, fox);
    r.onMessage('p2', { t: 'me', av: selected });
    r.onMessage('p2', { t: 'me', av: { ...selected, e: 'unknown' } });
    for (const g of GAMES) {
      r.selectGame(g.id);
      const v = r.viewFor('p1');
      assert.deepEqual(v.players[1].av, selected);
      setFaces(v.players);
      assert.deepEqual(faceOf('p2'), selected);
      assert.deepEqual(faceOf(null, 'Mert'), selected);
    }
    assert.deepEqual(okAvatar(r.toJSON().players[0].av), fox);
  } finally {
    r.close();
    setFaces([]);
    mem.delete('larrp.avatar');
  }
});

// ---------- moderatör düzeltmesi, süreler ----------
test('Tabu: moderatör tur sonunda düzeltir; puan bir kez değişir, oyuncu ve eski tur düzeltemez', () => {
  const { st, act } = start('tabu', 4, { penalty: 1, passLimit: 99 });
  act('host', 'go');
  const team = st.teamOf[st.actor], who = st.actor;
  for (const k of ['ok', 'tabu', 'pass']) act(who, k, { cardId: st.cardId });
  assert.equal(st.teamScores[team], 0);
  act('host', 'fix', { i: 1, kind: 'ok', turn: 1 });
  assert.equal(st.turnLog[1].kind, 'tabu', 'tur sürerken düzeltilmez');
  st.timer.deadline = 0; getGame('tabu').tick(st);
  assert.deepEqual([st.phase, st.turnLog.at(-1).kind], ['turnEnd', 'last']);
  act(who, 'fix', { i: 1, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 1, kind: 'ok', turn: 7 });
  assert.equal(st.teamScores[team], 0);
  act('host', 'fix', { i: 1, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 1, kind: 'ok', turn: 1 });
  assert.deepEqual([st.teamScores[team], st.scores[who]], [2, 2]);
  act('host', 'fix', { i: 3, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 0, kind: 'tabu', turn: 1 }); act('host', 'fix', { i: 9, kind: 'ok', turn: 1 });
  assert.deepEqual([st.teamScores[team], st.scores[who]], [1, 2]);
});
test('Sessiz Sinema: düzeltme takımda ve bireyselde doğru kişiye yazılır', () => {
  const t = start('mime', 4, { mode: 'takim' });
  t.act('host', 'go'); t.act('host', 'giveUp', { n: t.st.wordNo });
  const pts = t.st.turnLog[0].pts, team = t.st.teamOf[t.st.actor];
  t.act('host', 'fix', { i: 0, kind: 'ok', turn: 1 });
  assert.equal(t.st.teamScores[team], pts);
  t.act('host', 'fix', { i: 0, kind: 'pass', turn: 1 });
  assert.equal(t.st.teamScores[team], 0);
  const { st, act } = start('mime', 4, { mode: 'bireysel' });
  act('host', 'go');
  const [a, b] = st.players.filter((p) => p !== st.actor), me = st.actor;
  act(me, 'got', { guesser: a, n: st.wordNo });
  const p = st.turnLog[0].pts;
  act('host', 'fix', { i: 0, kind: 'ok', guesser: b, turn: 1 });
  assert.deepEqual([st.scores[me], st.scores[a], st.scores[b]], [p, 0, p]);
  act('host', 'fix', { i: 0, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 0, kind: 'ok', guesser: me, turn: 1 });
  assert.equal(st.scores[b], p, 'bilen kişi seçilmeden değişmez');
  act('host', 'fix', { i: 0, kind: 'pass', turn: 1 });
  assert.deepEqual([st.scores[me], st.scores[b]], [0, 0]);
});
test('Alnımda Ne Var: düzeltme bir puan ekler ya da siler', () => {
  const { g, st, act } = start('head', 4, { mode: 'takim' });
  act('host', 'go'); act('host', 'ok', { cardId: st.cardId }); act('host', 'pass', { cardId: st.cardId }); act('host', 'stop');
  const team = st.teamOf[st.actor];
  act('host', 'fix', { i: 1, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 2, kind: 'ok', turn: 1 }); act('host', 'fix', { i: 0, kind: 'pass', turn: 1 });
  assert.deepEqual([st.teamScores[team], st.scores[st.actor], g.tableView(st).ok], [2, 2, 2]);
});
test('Süreler: her süreli oyunda 60 saniyenin altı var; varsayılanlar listede; Sürü hedefi 5', async () => {
  const { GAMES } = await import('../js/games/index.js');
  for (const G of GAMES) for (const f of G.schema.filter((x) => x.type === 'select' && /Time$/.test(x.key))) {
    const v = f.options.map(([x]) => x);
    assert.ok(v.some((x) => x > 0 && x < 60), G.id + ' ' + f.key);
    assert.ok(v.includes(G.defaults[f.key]), G.id + ' varsayılan ' + f.key);
    assert.deepEqual(v, [...v].sort((a, b) => a - b), G.id);
  }
  assert.equal(getGame('herd').defaults.target, 5);
  const target = (t) => { const r = new Room({ mode: 'local', origin: 'local', settings: { _v: 2, herd: { target: t } } }); const x = r.settingsFor('herd').target; r.close(); return x; };
  assert.deepEqual([target(8), target(10)], [5, 10]);
});
