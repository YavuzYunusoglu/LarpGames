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
        if (i && size>2 && n===1) assert.notDeepEqual(cards.slice(i,i+size),cards.slice(i-size,i));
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
