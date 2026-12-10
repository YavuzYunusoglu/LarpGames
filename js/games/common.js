// Ekran oyunlarının ortak yardımcıları
import { html, useState } from '../lib.js';
import { shuffle } from '../core/util.js';
import { packsFor } from '../content/index.js';

export const isAdmin = (a) => a === 'host';

export function timerFor(sec) {
  return sec ? { running: true, deadline: Date.now() + sec * 1000, remaining: sec * 1000 } : null;
}
export const expired = (t) => !!(t && t.running && t.deadline <= Date.now());

export function poolFrom(type, ids) {
  const out = [];
  for (const p of packsFor(type)) if ((ids || []).includes(p.id)) out.push(...p.items);
  return out;
}
// Tekrar etmeyen çekiliş
export function drawFrom(st, key = 'pool') {
  if (!st.deck || !st.deck.length) st.deck = shuffle(st[key].map((_, i) => i));
  return st[key][st.deck.pop()];
}

export const names = (players) => Object.fromEntries(players.map((p) => [p.id, p.name]));
export const zeros = (players) => Object.fromEntries(players.map((p) => [p.id, 0]));
export const ranked = (st) => st.players.map((p) => ({ id: p, name: st.names[p], score: st.scores[p] || 0 })).sort((a, b) => b.score - a.score);

// Telefonlarda kısa metin cevabı formu
export function AnswerForm({ placeholder = 'Cevabın', max = 60, onSubmit, label, multiline, initial = '' }) {
  const [t, setT] = useState(initial);
  const send = (e) => {
    e && e.preventDefault();
    const v = t.trim();
    if (v) onSubmit(v.slice(0, max));
  };
  return html`<form class="card stack" onSubmit=${send}>
    ${label && html`<label>${label}</label>`}
    ${multiline
      ? html`<textarea rows="3" maxlength=${max} value=${t} onInput=${(e) => setT(e.target.value)} placeholder=${placeholder}></textarea>`
      : html`<input class="big-input" maxlength=${max} autocomplete="off" value=${t} onInput=${(e) => setT(e.target.value)} placeholder=${placeholder} />`}
    <small class="muted">${t.length}/${max}</small>
    <button class="btn primary block big" type="submit" disabled=${!t.trim()}>Gönder</button>
  </form>`;
}

export function LookUp({ children }) {
  return html`<div class="card center lookup"><div class="result-emoji">📺</div><h2>${children || 'Ekrana bak!'}</h2></div>`;
}

export function Podium({ list, title = 'Puan durumu', delta }) {
  return html`<div class="card podium">
    <h3>${title}</h3>
    ${list.map((p, i) => html`<div class=${`pod-row ${i === 0 && p.score > 0 ? 'lead' : ''}`}>
      <span class="rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span>
      <span class="sname">${p.name}</span>
      ${delta && delta[p.id] ? html`<span class="delta">+${delta[p.id]}</span>` : ''}
      <b>${p.score}</b>
    </div>`)}
  </div>`;
}

export function WaitList({ label = 'Bekleniyor', who }) {
  if (!who || !who.length) return null;
  return html`<div class="waitlist"><small class="muted">${label}:</small> ${who.map((n) => html`<span class="chip static off">${n}</span>`)}</div>`;
}

export function DoneList({ players, done }) {
  return html`<div class="donelist">${players.map((p) => html`<span class=${`chip static ${done[p.id] ? 'on' : 'off'}`}>${done[p.id] ? '✓ ' : ''}${p.name}</span>`)}</div>`;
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
  shuffle(ids).forEach((p, i) => (out[p] = i % 2 ? 'B' : 'A'));
  return out;
}

// Lobide takım kurma: oyuncuya dokun → diğer takıma geçsin
export function TeamBuilder({ settings, onChange, players }) {
  const ids = players.map((p) => p.id);
  const map = resolveTeams(ids, settings.teamMap || {});
  const save = (m) => onChange({ teamMap: { ...(settings.teamMap || {}), ...m } });
  const flip = (id) => save({ ...map, [id]: map[id] === 'A' ? 'B' : 'A' });
  const sizes = { A: ids.filter((p) => map[p] === 'A').length, B: ids.filter((p) => map[p] === 'B').length };
  return html`<div class="team-builder">
    <div class="tb-cols">
      ${TEAMS.map((t) => html`<div class="tb-col" style=${`--tc:${t.color}`}>
        <div class="tb-head">${t.name} <small>(${sizes[t.id]})</small></div>
        ${players.filter((p) => map[p.id] === t.id).map((p) => html`<button class="tb-player" onClick=${() => flip(p.id)}>${p.name} <span>⇄</span></button>`)}
        ${sizes[t.id] === 0 && html`<small class="muted">Boş</small>`}
      </div>`)}
    </div>
    <div class="row gap-s wrap">
      <button class="btn xs ghost" onClick=${() => save(balancedTeams(ids))}>🔀 Karıştır</button>
      <small class="muted">Bir oyuncuya dokunarak diğer takıma geçir. Takımlar “Yeniden oyna”da da korunur.</small>
    </div>
    ${(sizes.A < 2 || sizes.B < 2) && html`<small class="err">Her takımda en az 2 kişi olmalı.</small>`}
  </div>`;
}
export const teamField = { key: 'teamMap', type: 'custom', label: 'Takımlar', render: (p) => html`<${TeamBuilder} ...${p} />` };
