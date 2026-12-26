// Ekran oyunlarının ortak yardımcıları
import { html, useState, useEffect, useRef } from '../lib.js';
import { Face } from '../ui.js';
import { shuffle, clock } from '../core/util.js';
import { packsFor } from '../content/index.js';
import { drawCards, uniqueCards } from '../content/fresh.js';

export const isAdmin = (a) => a === 'host';

export function timerFor(sec) {
  return sec ? { running: true, deadline: Date.now() + sec * 1000, remaining: sec * 1000 } : null;
}
export const expired = (t) => !!(t && t.running && t.deadline <= Date.now());

export function poolFrom(type, ids) {
  const out = [];
  for (const p of packsFor(type)) if ((ids || []).includes(p.id)) out.push(...p.items);
  return uniqueCards(type, out);
}
export function drawFrom(st, key = 'pool', type = st.ctype) {
  return drawCards(type, st[key])[0];
}

export const names = (players) => Object.fromEntries(players.map((p) => [p.id, p.name]));
export const zeros = (players) => Object.fromEntries(players.map((p) => [p.id, 0]));
export const ranked = (st) => st.players.map((p) => ({ id: p, name: st.names[p], score: st.scores[p] || 0 })).sort((a, b) => b.score - a.score);

// "Yeniden oyna": eski oyunun kalıntısı kalmasın diye durumu boşaltıp yenisini koyar
export function restart(st, fresh) {
  const net = st._netTimes;
  for (const k of Object.keys(st)) delete st[k];
  Object.assign(st, fresh);
  if (net) st._netTimes = net;
}

// Kazanan başlığı: eşitlikte herkesin adı, kimse puan almadıysa kimse kazanmış sayılmaz
export function champion(list, text) {
  const top = list.length ? list[0].score : 0;
  if (top <= 0) return 'Kimse puan alamadı, kazanan yok!';
  const best = list.filter((p) => p.score === top);
  return best.length > 1 ? `Berabere: ${best.map((p) => p.name).join(' & ')}` : text(best[0].name);
}

// Süre biterken yazılmış/çizilmiş ama gönderilmemiş taslağı kendiliğinden gönderir
export function useAutoSubmit(timer, submit) {
  const fn = useRef(submit);
  fn.current = submit;
  const at = timer && timer.running ? timer.deadline : 0;
  useEffect(() => {
    if (!at) return;
    const left = at - clock.now() - 700; // ağ gecikmesine pay
    if (left < 0) return;
    const t = setTimeout(() => fn.current(), left);
    return () => clearTimeout(t);
  }, [at]);
}

// Telefonlarda kısa metin cevabı formu
export function AnswerForm({ placeholder = 'Cevabın', max = 60, onSubmit, label, multiline, initial = '', timer }) {
  const [t, setT] = useState(initial);
  useAutoSubmit(timer, () => { const v = t.trim(); if (v) onSubmit(v.slice(0, max)); });
  const send = (e) => {
    e && e.preventDefault();
    const v = t.trim();
    if (v) onSubmit(v.slice(0, max));
  };
  return html`<form class="card stack" onSubmit=${send}>
    ${label && html`<label>${label}</label>`}
    ${multiline
      ? html`<textarea rows="3" maxlength=${max} value=${t} onInput=${(e) => setT(e.target.value)} aria-label=${label || placeholder} placeholder=${placeholder}></textarea>`
      : html`<input class="big-input" maxlength=${max} autocomplete="off" value=${t} onInput=${(e) => setT(e.target.value)} aria-label=${label || placeholder} placeholder=${placeholder} />`}
    <small class="muted">${t.length}/${max}</small>
    <button class="btn primary block big" type="submit" disabled=${!t.trim()}>Gönder</button>
  </form>`;
}

// Tur sonu listesi (yalnız moderatör ekranında): yanlış basılanı düzeltir, puan hemen değişir.
// kinds: [[tür, simge, ad]]; players verilirse "doğru" için bilen kişi sorulur. onFix(sıra, tür, bilen)
export function FixList({ title, rows, kinds, players, onFix }) {
  const [ask, setAsk] = useState(null);
  if (!rows || !rows.length) return null;
  return html`<div class="card fix-list"><h3>${title}</h3>
    ${rows.map((r, i) => html`<div class="fix-row" key=${i}>
      <div class="fix-word"><b>${[r.w]}</b>${r.note && html`<small class="muted">${r.note}</small>`}</div>
      <div class="seg" role="group" aria-label=${r.w}>${kinds.map(([k, icon, label]) => html`<button aria-pressed=${r.kind === k} class=${r.kind === k ? 'on' : ''}
        onClick=${() => { if (players && k === 'ok') return setAsk(ask === i ? null : i); setAsk(null); if (r.kind !== k) onFix(i, k); }}>${icon} ${label}</button>`)}</div>
      ${ask === i && html`<div class="fix-ask"><small>Kim bildi?</small><div class="chips">${players.map((p) => html`<button class=${`chip ${r.gid === p.id ? 'on' : ''}`} onClick=${() => { setAsk(null); onFix(i, 'ok', p.id); }}><${Face} id=${p.id} name=${p.name} />${p.name}</button>`)}</div></div>`}
    </div>`)}
    <small class="muted">Yanlış basıldıysa buradan düzelt; puanlar hemen güncellenir.</small>
  </div>`;
}

export function LookUp({ children }) {
  return html`<div class="card center lookup"><div class="result-emoji">📺</div><h2>${children || 'Ekrana bak!'}</h2></div>`;
}

export function Podium({ list, title = 'Puan durumu', delta }) {
  return html`<div class="card podium">
    <h3>${title}</h3>
    ${list.map((p, i) => html`<div class=${`pod-row ${i === 0 && p.score > 0 ? 'lead' : ''}`}>
      <span class="rank">${(p.score > 0 && ['🥇', '🥈', '🥉'][i]) || i + 1}</span>
      <${Face} id=${p.id} name=${p.name} /><span class="sname">${p.name}</span>
      ${delta && delta[p.id] ? html`<span class="delta">+${delta[p.id]}</span>` : ''}
      <b>${p.score}</b>
    </div>`)}
  </div>`;
}

export function WaitList({ label = 'Bekleniyor', who }) {
  if (!who || !who.length) return null;
  return html`<div class="waitlist"><small class="muted">${label}:</small> ${who.map((n) => html`<span class="chip static off"><${Face} name=${n} />${n}</span>`)}</div>`;
}

export function DoneList({ players, done }) {
  return html`<div class="donelist">${players.map((p) => html`<span class=${`chip static ${done[p.id] ? 'on' : 'off'}`}><${Face} id=${p.id} name=${p.name} />${done[p.id] ? '✓ ' : ''}${p.name}</span>`)}</div>`;
}


// ---------------- TAKIMLAR (Tabu, Dalga Boyu, Sessiz Sinema) ----------------
export const TEAMS = [
  { id: 'A', name: 'Kırmızı Takım', color: '#ff4d5a' },
  { id: 'B', name: 'Mavi Takım', color: '#3b82f6' },
];
// kayıtlı takım haritasını oyunculara uygula; haritada olmayanları küçük takıma ekle
export function resolveTeams(ids, map = {}) {
  const out = {};
  const cnt = { A: 0, B: 0 };
  for (const p of ids) if (map && (map[p] === 'A' || map[p] === 'B')) { out[p] = map[p]; cnt[map[p]]++; }
  // sıraya göre (rastgele değil): lobide görülen takım oyunda da aynı olur
  for (const p of ids.filter((x) => !out[x])) {
    const t = cnt.A <= cnt.B ? 'A' : 'B';
    out[p] = t;
    cnt[t]++;
  }
  return out;
}
export function balancedTeams(ids) {
  const out = {};
  const first = Math.random() < 0.5 ? 'A' : 'B';
  const second = first === 'A' ? 'B' : 'A';
  shuffle(ids).forEach((p, i) => (out[p] = i % 2 ? second : first));
  return out;
}
// oyun başlarken kullanılacak takımlar: "her oyunda rastgele" açıksa yeniden karıştırılır
export function teamsForStart(ids, s) {
  return s.randomTeams ? balancedTeams(ids) : resolveTeams(ids, s.teamMap);
}

// Lobide takım kurma: oyuncuya dokun → diğer takıma geçsin
export function TeamBuilder({ settings, onChange, players }) {
  const ids = players.map((p) => p.id);
  const map = resolveTeams(ids, settings.teamMap || {});
  const save = (m) => onChange({ teamMap: { ...(settings.teamMap || {}), ...m } });
  const flip = (id) => save({ ...map, [id]: map[id] === 'A' ? 'B' : 'A' });
  const sizes = { A: ids.filter((p) => map[p] === 'A').length, B: ids.filter((p) => map[p] === 'B').length };
  const rnd = !!settings.randomTeams;
  const rndToggle = html`<div class="row gap-s">
      <button role="switch" aria-checked=${!!rnd} aria-label="Her oyun başlarken takımları rastgele kur" class=${`toggle ${rnd ? 'on' : ''}`} onClick=${() => onChange({ randomTeams: !rnd })}><i></i></button>
      <small>🎲 Her oyun başlarken takımları rastgele kur</small>
    </div>`;
  if (rnd) {
    return html`<div class="team-builder">${rndToggle}
      <small class="muted">Takımlar “Başlat”a basınca rastgele ve dengeli dağıtılır (${ids.length} kişi → ${Math.ceil(ids.length / 2)} / ${Math.floor(ids.length / 2)}). “Yeniden oyna”da yeniden karışır.</small>
      ${ids.length < 4 && html`<small class="err">Her takımda en az 2 kişi olmalı.</small>`}
    </div>`;
  }
  return html`<div class="team-builder">
    <div class="tb-cols">
      ${TEAMS.map((t) => html`<div class="tb-col" style=${`--tc:${t.color}`}>
        <div class="tb-head">${t.name} <small>(${sizes[t.id]})</small></div>
        ${players.filter((p) => map[p.id] === t.id).map((p) => html`<button class="tb-player" onClick=${() => flip(p.id)}><${Face} id=${p.id} name=${p.name} />${p.name} <span>⇄</span></button>`)}
        ${sizes[t.id] === 0 && html`<small class="muted">Boş</small>`}
      </div>`)}
    </div>
    <div class="row gap-s wrap">
      <button class="btn xs primary" onClick=${() => save(balancedTeams(ids))}>🎲 Rastgele dağıt</button>
      <small class="muted">Bir oyuncuya dokunarak diğer takıma geçir. Takımlar “Yeniden oyna”da da korunur.</small>
    </div>
    ${rndToggle}
    ${(sizes.A < 2 || sizes.B < 2) && html`<small class="err">Her takımda en az 2 kişi olmalı.</small>`}
  </div>`;
}
export const teamField = { key: 'teamMap', type: 'custom', label: 'Takımlar', render: (p) => html`<${TeamBuilder} ...${p} />` };
