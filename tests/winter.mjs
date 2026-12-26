// node --test tests/winter.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_YEAR } from '../config.js';
import { html } from '../js/lib.js';
import { isSign, packSign, Sign } from '../js/icons.js';


globalThis.window = { addEventListener() {}, removeEventListener() {} };
globalThis.document = {
  hidden:false, addEventListener() {}, documentElement:{ toggleAttribute() {} }, querySelector:() => ({}),
};
const store = new Map();
globalThis.localStorage = {
  getItem:k => store.get(k) ?? null, setItem:(k,v) => store.set(k,v), removeItem:k => store.delete(k)
};

const { Room } = await import('../js/core/room.js');
const { Client } = await import('../js/core/client.js');
const { setWinter } = await import('../js/core/season.js');
const { availableFaces, okAvatar, myAvatar, setMyAvatar, setFaces, faceOf } = await import('../js/core/avatar.js');
const { TRIMS, badgeLayers } = await import('../js/core/badges.js');
const { GameIcon, GameArt } = await import('../js/art.js');
const { Face } = await import('../js/ui.js');
const { GAMES } = await import('../js/games/index.js');
const { EN } = await import('../js/en.js');

function lobby(t, player = true) {
  const room = new Room({ hostMode:player ? 'player' : 'screen' });
  t.after(() => { room.transport = null; room.close(); });
  if (player) room.setHostPlayer('Deniz');
  for (const name of ['Ada','Can','Ece','Mod','Classic']) {
    room.onMessage(name, { t:'join', name, snow:name !== 'Classic' });
  }
  room.setMod('Mod');
  const sent = [];
  room.transport = { send:(to,msg) => sent.push({to, ...msg}) };
  return { room, sent, hit:(pid,to) => room.onMessage(pid, { t:'snow', round:room.snowRound, to }) };
}

test('Kartopu yalnız bağlı, katılmış, korumasız diğer oyunculara gider', { skip:!NEW_YEAR }, t => {
  const { room:r, sent, hit } = lobby(t);
  assert.deepEqual(r.viewFor('Ada').snow.targets, ['Can','Ece']);
  r.setConnected('Can', false);
  for (const to of ['Can','Ada','Mod','Classic',r.hostPid,'Yok']) hit('Ada', to);
  for (const pid of ['Can','Classic','Yok']) hit(pid,'Ece');
  assert.ok(!sent.some(m => m.t === 'snow'));
  hit('Mod','Ada');
  hit('Mod','Ece');
  hit('Ada','Ece');
  assert.deepEqual(sent.filter(m => m.t === 'snow').map(m => [m.to,m.from]), [['Ada','Mod'],['Ece','Ada']]);
  assert.equal(r.throwSnow(r.hostPid, 'Ada'), false);
  r.setConnected('Can', true);
  assert.equal(r.throwSnow(r.hostPid, 'Can'), true);
  assert.ok(!JSON.stringify(r.toJSON()).includes('"snow'));
});

test('TV de atabilir. Oyun, anlatım ve önceki lobiden kalan atışlar engellenir', { skip:!NEW_YEAR }, t => {
  const { room:r, sent, hit } = lobby(t,false);
  const round = r.snowRound;
  assert.equal(r.throwSnow(r.hostPid, 'Ada'),true);
  assert.equal(sent[0].from,null);
  r.intro = { done:{} };
  hit('Can','Ece');
  r.cancelIntro();
  r.onMessage('Can',{ t:'snow', round, to:'Ece' });
  r.game = { id:'spy' };
  hit('Can','Ece');
  assert.equal(sent.length,1);
  r.game = null;
  r.mode = 'local';
  assert.deepEqual(r.snowTargets(null),[]);
});

test('Oyuncu yalnız güncel lobi ekranında etkilenir, yetki alınca efekt kalkar', { skip:!NEW_YEAR }, () => {
  const c = new Client({ code:'ABCD', pid:'Ada', name:'Ada' });
  const snow = { round:'one', targets:['Can'] }, v = { stage:'lobby', snow };
  const hit = { t:'snow', round:'one', from:'Can', now:Date.now() };
  const view = props => c.onMessage({ t:'view', v:{ ...v, ...props }, now:Date.now() });
  view({});
  c.onMessage({ ...hit, round:'two' });
  c.onMessage({ ...hit, now:Date.now()-8000 });
  assert.ok(!c.hit);
  c.onMessage(hit);
  assert.equal(c.hit.from,'Can');
  for (const state of [{isMod:true},{isHost:true},{stage:'intro'},{stage:'game'}]) {
    view(state);
    c.onMessage(hit);
    assert.ok(!c.hit);
  }
  c.fresh = false;
  assert.equal(c.throwSnow('Can'), false);
  assert.equal(c.queue.length,0);
});

test('Klasik tema seçilince etkinlik kapanır ve daha önce seçilmiş rozet korunur', t => {
  const { room:r } = lobby(t);
  const avatar = { e:'uncle', c:'#ef4444' };
  assert.equal(availableFaces().includes('uncle'), NEW_YEAR);
  assert.equal(availableFaces()[0], 'palyacos');
  assert.equal(availableFaces().length, NEW_YEAR ? 37 : 31);
  try {
    setWinter(false);
    assert.equal(availableFaces()[0], 'palyacos');
    assert.equal(availableFaces().length, 31);
    assert.ok(!availableFaces().includes('uncle'));
    assert.deepEqual(okAvatar(avatar),avatar);
    assert.equal(r.viewFor('Ada').snow, undefined);
    assert.equal(r.throwSnow(r.hostPid,'Ada'),false);
  } finally { setWinter(true); }
});

test('Her oyunun ayrı bir kış kapağı, küçük resmi ve simgesi var. Klasik dosyaları korunuyor.', { skip:!NEW_YEAR }, () => {
  const drawings = new Set();
  for (const {id} of GAMES) {
    const icon = GameIcon({id});
    assert.equal(icon?.type,'svg',id);
    for (const props of [{id}, {id,small:true}, {id,tab:true}]) {
      const image = GameArt(props);
      assert.equal(image.type,'img');
      const file = (props.small || props.tab ? 's/' : '') + id + '.webp';
      assert.equal(image.props.src, 'img/winter/' + file);
      const current = readFileSync(image.props.src);
      const original = readFileSync('img/' + file);
      assert.equal(current.toString('ascii',8,12),'WEBP');
      assert.ok(!current.equals(original));
    }
    drawings.add(JSON.stringify(icon.props.children.map(v => v.props.d)));
  }
  assert.equal(drawings.size,GAMES.length);
  try {
    setWinter(false);
    for (const {id} of GAMES) {
      assert.equal(GameArt({id}).props.src,`img/${id}.webp`);
      assert.equal(GameArt({id,small:true}).props.src,`img/s/${id}.webp`);
    }
  } finally { setWinter(true); }
});

test('Süs seçimi cihazda, oda kaydında ve oyuncu görünümünde korunur, klasik temada gizlenir', { skip:!NEW_YEAR }, t => {
  const { room:r } = lobby(t);
  const base = { e:'fox', c:'#f97316' };
  t.after(() => { store.delete('larrp.avatar'); setFaces([]); setWinter(true); });
  for (const [trim, data] of Object.entries(TRIMS)) {
    assert.ok(EN[data.name]);
    const av = { ...base, trim };
    setMyAvatar(av);
    assert.deepEqual(myAvatar(),av);
    r.onMessage('Ada',{ t:'me', av });
    setFaces(r.viewFor('Can').players);
    assert.deepEqual(faceOf('Ada'),av);
    assert.deepEqual(r.toJSON().players.find(x => x.id === 'Ada').av,av);
    assert.equal(Face({id:'Ada'}).props['data-trim'],trim);
    assert.equal(badgeLayers(base.e,trim).length,badgeLayers(base.e).length+data.layers.length);
    setWinter(false);
    assert.equal(Face({id:'Ada'}).props['data-trim'],undefined);
    assert.deepEqual(myAvatar(),av);
    setWinter(true);
  }
  for (const trim of ['',null,'constructor','__proto__','other',['hat'],1]) {
    assert.deepEqual(okAvatar({...base,trim}),base);
  }
  r.onMessage('Ada',{ t:'me', av:base });
  assert.deepEqual(r.viewFor('Can').players.find(x => x.id === 'Ada').av,base);
});

test('Metin, çeviri, rol, yarışçı ve set işaretlerinin tümü SVG çizimine sahip', () => {
  const codes = new Set();
  for (const file of readdirSync('js',{ recursive:true })) {
    if (!file.endsWith('.js') || file === 'icons.js') continue;
    const src = readFileSync(join('js',file),'utf8');
    for (const [s] of src.matchAll(/\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|\p{Regional_Indicator}{2}/gu)) codes.add(s);
  }
  for (const code of codes) {
    assert.ok(isSign(code),code);
    assert.equal(Sign({code}).type,'svg');
  }
  const { props } = html`<button>🎲 Ne oynasak? ${'🐑‍⬛'}</button>`;
  assert.equal(props.children.flat().filter(c => c?.type === Sign).length,2);
  assert.equal(packSign('ABC'),'ABC');
  assert.equal(packSign('🫖'),'📦');
});
