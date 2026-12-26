import { html, render } from '../js/lib.js';
import { GAMES } from '../js/games/index.js';
import { SettingsForm, Rules } from '../js/ui.js';
import { setFaces, FACES, HUES } from '../js/core/avatar.js';

export function check() {
  const root = document.createElement('div');
  document.body.append(root);
  document.querySelector('#app').hidden = true;
  const players = ['Ada', 'Efe', 'MuhammedAbdullah12', 'Deniz', 'Naz', 'İpek'].map((name,i) => ({id:'p'+i, name}));
  setFaces(players.map((p, i) => ({ ...p, av: { e: FACES[i], c: HUES[i] } })));
  const errors = [];
  let views = 0;
  for (const g of GAMES) {
    const id = g.id;
    const s = structuredClone(g.defaults);
    const act = () => {};
    function show(label, content) {
      render(null,root);
      render(html`<div class="screen" style=${'--gc:'+g.color}>${content}</div>`, root);
      views++;
      if (window.onView) window.onView(root, id+' '+label);
      if (/[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(root.innerText)) errors.push(id+' emoji '+label);
      if (!root.innerText.trim() && !root.querySelector('canvas')) errors.push(id+' empty '+label);
      if (root.scrollWidth > innerWidth+1) {
        const wide = [...root.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right > innerWidth+1);
        errors.push(id+' '+label+' '+root.scrollWidth+' '+wide.slice(-2).map(e=>e.className+' '+e.textContent.slice(0,20)));
      }
    }
    try {
      show('rules', html`<${Rules} game=${g} />`);
      show('settings', html`<div class="card"><${SettingsForm} game=${g} settings=${s} players=${players} nPlayers=${players.length} onChange=${act} /></div>`);
      const st = g.setup(players,s);
      function inspect() {
        show(st.phase+' table', html`<${g.TableScreen} v=${g.tableView(st)} act=${act} />`);
        for (const {id:me} of players) {
          const v = {...g.playerView(st,me),me};
          show(st.phase+' '+me, html`<${g.PlayerScreen} v=${v} act=${act} />`);
        }
      }
      inspect();
      const steps = {
        spy:['start','finalVote'],wolf:['start'],agents:['start','autoAssign'],tabu:['go'],mime:['go'],
        fake:['start'],clue:['forceReview','confirmReview'],herd:['skip','confirm'],fib:['skip','skip'],
        draw:['skip','skip'],who:['skip'],stock:['skip'],quip:['skip'],clash:['skip'],derby:['start'],bomb:['start'],
        wave:['pick','clue','skip'],city:['go','skip','next'],head:['go','ok','stop','next'],truth:['skip','next']
      };
      if (id === 'quip' || id === 'clash') {
        for (const m of st.matches) for (const p of m.players)
          g.act(st, p, {type:'answer', match:m.id, text:'Deneme '+p});
        inspect();
      }
      if (id === 'truth') {
        for (const {id:p} of players.slice(0,3)) g.act(st,p,{type:'write',texts:['Asansörde üç saat mahsur kaldım '+p,'Hiç uçağa binmedim','Çocukken bir reklam filminde oynadım ama kimseye söylemedim']});
        g.act(st,'host',{type:'skip'});
        inspect();
        g.act(st,players.find(p=>p.id!==st.order[st.idx]).id,{type:'vote',i:1,idx:st.idx});
      }
      if (id === 'city') {
        g.act(st,'host',{type:'go'});
        inspect();
        for (const {id:p} of players) g.act(st,p,{type:'fill',round:st.round,ans:Object.fromEntries(st.cats.map((c,i)=>[i,st.letter+(i%2?p:'ortak uzun bir cevap')]))});
        g.act(st,'host',{type:'skip'});
        inspect();
        g.act(st,'p0',{type:'object',pid:'p1',cat:0});
        g.act(st,'host',{type:'judge',pid:'p2'});
        inspect();
        while (st.phase === 'review') g.act(st,'host',{type:'next'});
        inspect();
      }
      for (const type of steps[id] || []) {
        const prev = st.phase;
        g.act(st,'host',{type,i:0});
        if (prev !== st.phase) inspect();
      }
      if (id === 'derby') {
        st.startAt = 0;
        g.tick(st);
        inspect();
        g.act(st,'host',{type:'stop'});
        inspect();
      }
    } catch (e) { errors.push(id+' '+e.stack.slice(0,300)); }
    render(null,root);
  }
  setFaces([]);
  root.remove();
  document.querySelector('#app').hidden = false;
  return {views,errors:[...new Set(errors)]};
}

export async function waveTest(mode) {
  const game = GAMES.find(g => g.id === 'wave');
  const players = ['Ada','Ege','Can','Naz','Ece','İlayda'].map((name,i)=>({id:'p'+i,name}));
  const st = game.setup(players,{...game.defaults,mode});
  const root = document.querySelector('#app');
  function show(me) {
    const v = {...game.playerView(st,me), me};
    const act = a => game.act(st,me,a);
    render(null,root);
    render(html`<div class="screen" style="--gc:#22d3ee"><${game.PlayerScreen} v=${v} act=${act} /></div>`,root);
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
  for (const p of ids) {
    show(p);
    const input = root.querySelector('input[type=range]');
    for (const val of [27,60]) {
      input.value = val;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    // Preact güncellemesi sonrası kilitle.
    await new Promise(resolve => requestAnimationFrame(resolve));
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
}

// Recreate the game state each time, including after a full page reload.
export function deals() {
  const players = Array.from({length:6},(_,i)=>({id:'p'+i,name:'Oyuncu '+i}));
  const take = {
    spy:s=>[s.loc.name], agents:s=>[s.scenario.title], clue:s=>[s.word.w], fake:s=>[s.word.w],
    mime:s=>[s.word.w], tabu:s=>[s.card.w], herd:s=>[s.prompt], who:s=>[s.prompt],
    stock:s=>[s.item.name], fib:s=>[s.q.q], wave:s=>s.cards.map(c=>c.a+'|'+c.b),
    quip:s=>s.matches.map(m=>m.prompt), clash:s=>s.matches.map(m=>m.prompt),
    draw:s=>Object.values(s.suggest)
  };
  const cards = {};
  for (const g of GAMES.filter(g=>take[g.id])) {
    const state = g.setup(players,structuredClone(g.defaults));
    cards[g.id] = take[g.id](state);
  }
  return cards;
}
