import { html, render } from '../js/lib.js';
import { Room } from '../js/core/room.js';
import { GAMES } from '../js/games/index.js';
import { SettingsForm, Rules } from '../js/ui.js';

// Gerçek oyun komutlarıyla sonuca kadar ilerle. Tekrarlanan evreleri
// yalnız bir kez çiz, final ve yerel masa görünümlerini ayrıca kontrol et.
function playThrough(g, st, inspect) {
  const seen = new Set();
  function show() {
    const key = st.phase + (st.final === true ? '-final' : '');
    if (!seen.has(key)) {
      seen.add(key);
      inspect();
    }
  }
  const send = (type, data = {}, actor = 'host') => {
    g.act(st, actor, {type, ...data});
    show();
  };
  const expire = () => {
    st.timer.deadline = 0;
    g.tick(st);
    show();
  };
  const sequence = (...types) => types.forEach(t => send(t));
  const ids = st.players;
  const steps = {
    spy() {
      send('start');
      send('accuse', {target:ids[1]}, ids[0]);
      sequence('cancelAccuse','localSpyGuess','cancelGuess','endTime','decide','next');
    },
    wolf() {
      send('start');
      const wolf = ids.find(p => st.roles[p] === 'kurt');
      for (const p of ids) send('night', {t1:ids.find(q => q !== p && q !== wolf)}, p);
      sequence('toDay','closeMayor');
      send('closeVote', {decide:wolf});
    },
    agents() {
      if (st.phase === 'reveal') send('start');
      sequence('autoAssign','skipResolve','nextRound');
      if (st.phase === 'vote') send('decide');
    },
    clue() {
      send('clue', {text:'Portakal'}, ids.find(p => p !== st.guesser));
      sequence('forceReview','confirmReview','pass','next');
    },
    tabu() {
      send('go');
      send('pass', {cardId:st.cardId});
      send('ok', {cardId:st.cardId});
      expire();
      send('next');
    },
    mime() { sequence('go','pass','got','next'); },
    fake() {
      send('start');
      for (let i=0; i<st.s.laps * ids.length; i++) send('stroke', {p:[8,12,40,60]});
      send('closeVote', {decide:st.fakes[0]});
      send('fakeGuess', {text:st.word.w});
      send('next');
    },
    herd() {
      for (const p of ids) send('answer', {text:'Portakal'}, p);
      sequence('confirm','next');
    },
    fib() {
      for (const p of ids) send('lie', {text:'Deneme'+p}, p);
      sequence('skip','skip','skip','next');
    },
    who() {
      for (const p of ids) send('answer', {text:'A'.repeat(98)+p}, p);
      for (const p of ids) send('skip');
      // Sıranın neresine düşerse düşsün uzun isimli yazarı da aç.
      for (let i=1; i<ids.length; i++) {
        st.rvAt = 0;
        g.tick(st);
        if (st.round === 1) inspect();
      }
      sequence('skip','next');
    },
    stock() {
      for (const p of ids) send('guess', {val:2000,stake:100}, p);
      send('next');
    },
    draw() { send(st.phase === 'replay' ? 'rp' : 'skip'); },
    quip() {
      if (st.phase === 'write') {
        for (const m of st.matches) for (const p of m.players)
          send('answer', {match:m.id, text:'Deneme '+p}, p);
      } else send(['scores','bracket'].includes(st.phase) ? 'next' : 'skip');
    },
    wave() { send('pick',{i:0}); sequence('clue','skip','next'); },
    bomb() { send('start'); expire(); },
    derby() {
      send('start');
      st.startAt = 0;
      g.tick(st);
      show();
      st.nextEvent = 0;
      g.tick(st);
      inspect();
      sequence('stop','next');
    }
  };
  steps.clash = steps.quip;
  show();
  const finish = {spy:'over', agents:'result', bomb:'boom'}[g.id] || 'end';
  for (let i=0; i<100 && st.phase !== finish; i++) steps[g.id]();
  if (st.phase !== finish) throw Error(g.id+' '+st.phase+' aşamasında takıldı');
}

export function check() {
  const root = document.createElement('div');
  document.body.append(root);
  document.querySelector('#app').hidden = true;
  const players = ['Ada', 'Efe', 'MuhammedAbdullah12', 'Deniz', 'Naz', 'İpek'].map((name,i) => ({id:'p'+i, name}));
  const errors = [];
  let views = 0, completed = 0;
  for (const g of GAMES) {
    const id = g.id;
    const s = structuredClone(g.defaults);
    const act = () => {};
    function show(label, content) {
      render(null,root);
      const host = label.endsWith(' table');
      const layout = host ? html`<div class="host-grid"><main>${content}</main><aside /></div>` : content;
      render(html`<div class=${host ? 'screen wide' : 'screen'} style=${'--gc:'+g.color}>${layout}</div>`, root);
      views++;
      if (!root.innerText.trim() && !root.querySelector('canvas')) errors.push(id+' empty '+label);
      if (root.scrollWidth > innerWidth+1) {
        const wide = [...root.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right > innerWidth+1 || e.scrollWidth > e.clientWidth+1);
        errors.push(id+' '+label+' '+root.scrollWidth+' '+wide.slice(-2).map(e=>e.className+' '+e.textContent.slice(0,20)));
      }
    }
    try {
      show('rules', html`<${Rules} game=${g} />`);
      show('settings', html`<div class="card"><${SettingsForm} game=${g} settings=${s} players=${players} nPlayers=${players.length} onChange=${act} /></div>`);
      const st = g.setup(players,s);
      function inspect() {
        show(st.phase+' table', html`<${g.TableScreen} v=${g.tableView(st)} act=${act} />`);
        if (!g.noLocal) show(st.phase+' local', html`<${g.TableScreen} v=${g.tableView(st)} act=${act} local />`);
        for (const {id:me} of players) {
          const v = {...g.playerView(st,me),me};
          show(st.phase+' '+me, html`<${g.PlayerScreen} v=${v} act=${act} />`);
        }
      }
      playThrough(g,st,inspect);
      completed++;
    } catch (e) { errors.push(id+' '+e.stack.slice(0,300)); }
    render(null,root);
  }
  root.remove();
  document.querySelector('#app').hidden = false;
  return {views,completed,errors:[...new Set(errors)]};
}

export async function waveTest(mode) {
  const game = GAMES.find(g => g.id === 'wave');
  const players = ['Ada','Ege','Can','Naz','Ece','İlayda'].map((name,i)=>({id:'p'+i,name}));
  const st = game.setup(players,{...game.defaults,mode});
  const root = document.querySelector('#app');
  let current;
  function show(me) {
    const screen = me ? game.PlayerScreen : game.TableScreen;
    const v = me ? {...game.playerView(st,me), me} : game.tableView(st);
    const act = a => game.act(st,me || 'host',a);
    if (current !== me) render(null,root);
    current = me;
    render(html`<div class="screen" style="--gc:#22d3ee"><${screen} v=${v} act=${act} /></div>`,root);
  }
  const giver = st.giver;
  show(giver);
  root.querySelector('.scale-card').click();
  st.target = 63;
  show(giver);
  root.querySelector('button.big').click();
  const ids = Object.keys(st.needles);
  const check = (ok, detail) => { if (!ok) throw Error(mode+' '+detail); };
  for (const p of st.players.filter(p=>p!==giver)) {
    check(game.playerView(st,p).secret == null,'target leaked');
  }
  check(game.tableView(st).target == null, 'table leak');
  // Aynı DOM'a canlı güncelleme. Çakışan ibreler ve iki uç dahil.
  function checkDial(expected, secret) {
    const avg = root.querySelector('.average-needle');
    const marker = avg?.querySelector('path')?.getBoundingClientRect();
    const dial = root.querySelector('.dial svg').getBoundingClientRect();
    check(marker?.width > 0 && marker.left >= dial.left && marker.right <= dial.right && marker.top >= dial.top,'marker');
    const value = expected.toLocaleString('tr-TR',{maximumFractionDigits:1});
    check(root.querySelector('.dial-average').textContent.includes(value+' / 100'),'average '+value);
    check(!!root.querySelector('.dial-target') === secret,'target visibility');
    check(root.scrollWidth <= innerWidth+1,'overflow');
  }
  for (const x of [0,100,50]) {
    for (const p of ids) game.act(st,p,{type:'needle',v:x});
    show(giver);
    checkDial(x,true);
  }
  game.act(st,ids[0],{type:'needle',v:17});
  const mixed = (17+50*(ids.length-1))/ids.length;
  show(giver);
  checkDial(mixed,true);
  show(null);
  checkDial(mixed,false);
  for (const p of ids) {
    show(p);
    const input = root.querySelector('input[type=range]');
    for (const val of [27,60]) {
      input.value = val;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    // Preact güncellemesi sonrası kilitle.
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (mode === 'takim') checkDial(p === ids[0] ? 55 : 60,false);
    root.querySelector('button.big').click();
    check(st.needles[p] === 60,'lock');
    if (p !== ids.at(-1)) {
      show(giver);
      check(root.querySelector('.average-needle') && root.querySelector('.dial-target'),'live average');
      check(root.querySelector('.average-needle').previousElementSibling.matches('.needle'),'layer');
    }
  }
  if (mode === 'takim') {
    check(st.phase==='lr','lr');
    show(giver);
    check(root.querySelector('.dial-target') && root.querySelector('.average-needle'),'lr giver');
    for (const p of st.players.filter(p=>game.playerView(st,p).canLR)) {
      show(p);
      check(!root.querySelector('.dial-target') && root.querySelector('.average-needle'),'lr rival');
      game.act(st,p,{type:'lr',side:'sag'});
    }
  }
  check(st.phase==='reveal','reveal');
  show(giver);
  check(st.res.giver === 4, 'score');
  check(root.querySelector('.dial-average').textContent.includes('60 / 100'), 'reveal average');
  check(!root.innerText.includes('bilemedi'), 'bullseye');
  game.act(st,'host',{type:'next'});
  show(st.giver);
  check(!root.querySelector('.average-needle,.dial-target') && root.querySelectorAll('.scale-card').length===2,'new turn');
  check(!game.playerView(st,st.players.find(p=>p!==st.giver)).cards,'cards leaked');
}

export async function stockTest() {
  const g = GAMES.find(g=>g.id==='stock');
  const root = document.querySelector('#app');
  const players = ['Ada','Efe'].map(id=>({id,name:id}));
  for (const [kind, min, max] of [['imdb',1,10],['score',0,100],['meta',0,100]]) {
    const st = g.setup(players,{...g.defaults,kind});
    const v = g.playerView(st,'Ada');
    const act = a => g.act(st,'Ada',a);
    render(null,root);
    render(html`<div class="screen"><${g.PlayerScreen} v=${v} act=${act} /></div>`,root);
    if (root.scrollWidth > innerWidth+1) throw Error(kind+' overflow');
    const slider = root.querySelector('input[type=range]');
    const buttons = slider.nextElementSibling.querySelectorAll('button');
    for (const [edge,button] of [[min,buttons[0]],[max,buttons[buttons.length-1]]]) {
      slider.value = edge;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      button.click();
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if (+slider.value !== edge || !root.querySelector('.guess-val').textContent.includes(String(edge)))
        throw Error(kind+' limit '+edge);
    }
    root.querySelector('button.primary.big').click();
    if (st.guesses.Ada?.val !== max) throw Error(kind+' saved value');
  }
}

// Lobiye dönüp farklı oyunları başlat. Sonra sayfayı tümüyle yenile.
export function deals() {
  const players = Array.from({length:6},(_,i)=>({id:'p'+i,name:'Oyuncu '+i}));
  const take = {
    spy:s=>[s.loc.name], agents:s=>[s.scenario.title], clue:s=>[s.word.w], fake:s=>[s.word.w],
    mime:s=>[s.word.w], tabu:s=>[s.card.w], herd:s=>[s.prompt], who:s=>[s.prompt],
    stock:s=>[s.item.name], fib:s=>[s.q.q], wave:s=>s.cards.map(c=>c.a+'|'+c.b),
    quip:s=>s.matches.map(m=>m.prompt), clash:s=>s.matches.map(m=>m.prompt),
    draw:s=>Object.values(s.suggest), bomb:s=>[s.mods.find(m=>m.kind==='password').target],
    derby:s=>{
      const g=GAMES.find(g=>g.id==='derby');
      g.act(s,'host',{type:'start'});
      s.startAt=0;
      g.tick(s);
      s.nextEvent=0;
      g.tick(s);
      return [s.event.t];
    }
  };
  const cards = {};
  const room = new Room({players:players.map(p=>({...p,connected:true})), settings:{_v:2}});
  try {
    for (const g of GAMES) {
      room.selectGame(g.id);
      const error = room.start();
      if (error) throw Error(g.id+' '+error);
      if (take[g.id]) cards[g.id] = take[g.id](room.game.state);
      room.endGame();
    }
  } finally { room.close(false); }
  return cards;
}
