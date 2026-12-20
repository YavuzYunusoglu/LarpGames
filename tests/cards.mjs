// node --test tests/cards.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { addEventListener() {} };
const saved = new Map();
globalThis.localStorage = {
  getItem: k => saved.get(k) ?? null,
  setItem: (k,v) => saved.set(k,v),
  removeItem: k => saved.delete(k)
};
const tabs = new Map();
globalThis.sessionStorage = {
  getItem: k => tabs.get(k) ?? null,
  setItem: (k,v) => tabs.set(k,String(v)),
  removeItem: k => tabs.delete(k)
};
const {drawCards, uniqueCards, clearSeen} = await import('../js/content/fresh.js');

test('eski kayıt, sayfa yenileme, Türkçe ve ters skala', async () => {
  saved.set('larrp.seen', JSON.stringify({_n:2, tabu:{'İzmir':1,'Ada':2}}));
  assert.deepEqual(drawCards('tabu',['İZMİR','ada','Çay']),['Çay']);
  const reload = await import('../js/content/fresh.js?reload');
  assert.deepEqual(reload.drawCards('tabu',['İzmir','ada','çay']), ['ada']);
  assert.equal(uniqueCards('scale',[{a:'Soğuk',b:'Sıcak'},{a:'Sıcak',b:'soğuk'}]).length,1);
  assert.equal(uniqueCards('tabu',[{w:'KAPI'},{w:' kapı '}]).length,1);
});

test('her deste eksiksiz, her el benzersiz, sınırda art arda tekrar yok', () => {
  for (let size=1; size<=16; size++) {
    const pool = Array.from({length:size},(_,i)=>String(i));
    for (let n=1; n<=size; n++) {
      clearSeen();
      const cards = [];
      while (cards.length < 8*size) {
        const hand = drawCards('test',pool,n);
        assert.equal(new Set(hand).size,n);
        cards.push(...hand);
      }
      for (let i=0; i<8*size; i+=size) {
        assert.equal(new Set(cards.slice(i,i+size)).size,size);
        if (i && size>1) assert.notEqual(cards[i],cards[i-1]);
        if (i && size>2) assert.notDeepEqual(cards.slice(i,i+size),cards.slice(i-size,i));
      }
    }
  }
});

test('paket değişimi, ortak kelimeler ve depolama engeli', () => {
  clearSeen();
  const words = ['Ali','Veli','Can','Aslı'];
  drawCards('clue',words.slice(0,2),2);
  assert.deepEqual(drawCards('clue',words,2).sort(),['Aslı','Can']);
  const write = localStorage.setItem;
  localStorage.setItem = () => {throw Error('quota')};
  try {
    const round = words.map(()=>drawCards('mime',words)[0]);
    assert.equal(new Set(round).size,words.length);
  } finally { localStorage.setItem = write; }
});

test('önceki oturumun yarım destesi bittiğinde oturum içindeki kartlar ertelenir', async () => {
  saved.set('larrp.seen', JSON.stringify({_n:3, test:{a:1,b:2,c:3}}));
  tabs.clear();
  const pool = ['a','b','c','d','e'];
  const {drawCards: before} = await import('../js/content/fresh.js?first');
  const start = before('test',pool,2);
  const {drawCards: after} = await import('../js/content/fresh.js?second');
  const end = pool.slice(0,3).map(()=>after('test',pool)[0]);
  assert.deepEqual([...start,...end].sort(),pool);
});

test('daraltılan paket yeniden genişleyince önce oturumda görülmeyen kartlar gelir', async () => {
  clearSeen();
  saved.set('larrp.seen', JSON.stringify({_n:6, test:{a:1,b:2,c:3,d:4,e:5,f:6}}));
  const pool = [...'abcdefgh'];
  const first = await import('../js/content/fresh.js?small');
  const a = first.drawCards('test',pool,2);
  const b = first.drawCards('test',[...a,'a','b'],2);
  const wide = await import('../js/content/fresh.js?wide');
  const c = wide.drawCards('test',pool,4);
  assert.deepEqual([...a,...b,...c].sort(),pool);
});

test('yerel kota doluysa yenileme ve depolamanın geri gelmesi desteyi sıfırlamaz', async () => {
  clearSeen();
  const pool = [...'abcdefgh'];
  const sequence = drawCards('test',pool,2);
  const write = localStorage.setItem;
  localStorage.setItem = () => { throw Error('quota'); };
  try {
    for (let i=0; i<4; i++) {
      const reload = await import('../js/content/fresh.js?quota='+i);
      sequence.push(...reload.drawCards('test',pool));
    }
  } finally { localStorage.setItem = write; }
  const back = await import('../js/content/fresh.js?back');
  sequence.push(...back.drawCards('test',pool,2));
  assert.deepEqual(sequence.sort(),pool);
  assert.equal(tabs.has('larrp.seen'),false);
});

test('yarım desteden başlayan oturumda her tam deste kendi içinde benzersizdir', async () => {
  clearSeen();
  saved.set('larrp.seen', JSON.stringify({_n:2, test:{a:1,b:2}}));
  const {drawCards: draw} = await import('../js/content/fresh.js?partial');
  const pool = [...'abcdefg'];
  const sequence = Array.from({length:14},()=>draw('test',pool,3)).flat();
  for (let i=0; i<sequence.length; i+=pool.length) {
    const deck = sequence.slice(i,i+pool.length);
    assert.deepEqual([...deck].sort(),pool);
    if (i) {
      assert.notEqual(sequence[i-1],deck[0]);
      assert.notDeepEqual(sequence.slice(i-pool.length,i),deck);
    }
  }
});

test('değişen el boyu ilk kartı zorlasa da aynı sıra geri gelmez', async () => {
  clearSeen();
  const pool = ['a','b','c'];
  const rand = Math.random;
  try {
    // Sabit karıştırmada ilk el A, sonraki el B C A olmak zorunda.
    Math.random = () => 0.99;
    assert.deepEqual(drawCards('test',pool), ['a']);
    assert.deepEqual(drawCards('test',pool,3), ['b','c','a']);
    const reload = await import('../js/content/fresh.js?forced');
    assert.deepEqual(reload.drawCards('test',pool,2), ['c','b']);
  } finally { Math.random = rand; }
});
