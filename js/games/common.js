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
