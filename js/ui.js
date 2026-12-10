// Ortak arayüz bileşenleri
import { html, useState, useEffect, useRef } from './lib.js';
import { clock, fmtTime, loadScript, vibrate } from './core/util.js';
import { packsFor } from './content/index.js';

export function useTick(ms = 250) {
  const [, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

// t: {deadline, remaining, running}
export function timeLeft(t) {
  if (!t) return 0;
  return t.running ? t.deadline - clock.now() : t.remaining;
}
export function Timer({ t, big, label }) {
  useTick(250);
  if (!t) return null;
  const left = timeLeft(t);
  const warn = left < 60000;
  const crit = left < 15000;
  return html`<div class=${`timer ${big ? 'big' : ''} ${warn ? 'warn' : ''} ${crit ? 'crit' : ''} ${t.running ? '' : 'paused'}`}>
    ${label && html`<span class="timer-label">${label}</span>`}
    <span class="timer-digits">${fmtTime(left)}</span>
    ${!t.running && html`<span class="timer-label">duraklatıldı</span>`}
  </div>`;
}

// Dokununca açılan gizli kart (yandakiler görmesin)
// autoHide (sn): açık unutulursa kendiliğinden kapanır
export function Reveal({ children, cover = 'Görmek için dokun', open: initial = false, onOpen, autoHide = 0 }) {
  const [open, setOpen] = useState(initial);
  useEffect(() => {
    if (!open || !autoHide) return;
    const t = setTimeout(() => setOpen(false), autoHide * 1000);
    return () => clearTimeout(t);
  }, [open, autoHide]);
  return html`<div class=${`reveal ${open ? 'open' : ''}`} onClick=${() => {
      if (!open) {
        vibrate(20);
        onOpen && onOpen();
      }
      setOpen(!open);
    }}>
    ${open
      ? html`<div class="reveal-inner">${children}<div class="reveal-hint">Gizlemek için dokun${autoHide ? ` · ${autoHide} sn sonra kendiliğinden kapanır` : ''}</div>
          ${autoHide > 0 && html`<div class="reveal-timer" style=${`animation-duration:${autoHide}s`}></div>`}</div>`
      : html`<div class="reveal-cover"><div class="reveal-eye">👁️</div><div>${cover}</div></div>`}
  </div>`;
}

// Dokunulan oyuncu, sunucudan onay gelmeden hemen işaretlenir (gecikmeli ağda da net geri bildirim)
export function PlayerGrid({ players, onPick, disabled = () => false, selected, note }) {
  // dokunulan kişi, sunucudan yeni bir seçim gelene kadar gösterilir
  const [tapped, setTapped] = useState(null);
  const cur = tapped && tapped.was === selected ? tapped.id : selected;
  return html`<div class="pgrid">
    ${players.map((p) => html`<button
        class=${`pbtn ${cur === p.id ? 'sel' : ''} ${p.connected === false ? 'off' : ''}`}
        disabled=${disabled(p.id)}
        onClick=${() => {
          vibrate(15);
          setTapped({ id: p.id, was: selected });
          onPick(p.id);
        }}>
        <span class="pname">${cur === p.id ? '✓ ' : ''}${p.name}</span>
        ${note && note(p.id) && html`<span class="pnote">${note(p.id)}</span>`}
      </button>`)}
  </div>`;
}

export function Scoreboard({ scores, title = 'Puan durumu' }) {
  if (!scores || !scores.length) return null;
  const max = Math.max(...scores.map((s) => s.score));
  return html`<div class="card">
    <h3>${title}</h3>
    <div class="scores">
      ${scores.map((s, i) => html`<div class=${`score-row ${s.score === max && max > 0 ? 'lead' : ''}`}>
        <span class="rank">${i + 1}</span><span class="sname">${s.name}</span><b>${s.score}</b>
      </div>`)}
    </div>
  </div>`;
}

export function Modal({ onClose, children, title }) {
  return html`<div class="modal-bg" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="modal">
      <div class="modal-head"><h3>${title}</h3><button class="icon-btn" onClick=${onClose}>✕</button></div>
      <div class="modal-body">${children}</div>
    </div>
  </div>`;
}

export function QR({ text, size = 240 }) {
  const ref = useRef();
  const [err, setErr] = useState(null);
  useEffect(() => {
    let dead = false;
    loadScript('https://unpkg.com/qrcode-generator@1.4.4/qrcode.js')
      .then(() => {
        if (dead || !ref.current) return;
        const q = window.qrcode(0, 'M');
        q.addData(text);
        q.make();
        ref.current.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      })
      .catch(() => setErr('QR yüklenemedi (internet yok?)'));
    return () => (dead = true);
  }, [text]);
  return html`<div class="qr" style=${`width:${size}px;height:${size}px`}>${err ? html`<small>${err}</small>` : html`<div ref=${ref} class="qr-svg"></div>`}</div>`;
}

const STATUS_TEXT = {
  online: ['Bağlı', 'ok'],
  connecting: ['Bağlanıyor…', 'wait'],
  reconnecting: ['Bağlanıyor…', 'wait'],
  offline: ['Koptu, deneniyor…', 'bad'],
  nohost: ['Moderatör yok', 'bad'],
  error: ['Hata', 'bad'],
};
export function NetStatus({ status, detail }) {
  const [t, c] = STATUS_TEXT[status] || [status, 'wait'];
  return html`<span class=${`net ${c}`} title=${detail || ''}><i></i>${t}</span>`;
}

// ---- Ayar formu (oyunların şemasından otomatik) ----
export function SettingsForm({ game, settings, onChange, nPlayers, players = [] }) {
  return html`<div class="settings">
    ${game.schema.filter((f) => !f.show || f.show(settings, nPlayers)).map((f) => html`<div class="field" key=${f.key}>
      <label>${f.label}${f.help && html`<small>${f.help}</small>`}</label>
      ${f.type === 'packs' && html`<${PackPicker} type=${f.content} value=${settings[f.key] || []} onChange=${(v) => onChange({ [f.key]: v })} />`}
      ${f.type === 'toggle' && html`<button class=${`toggle ${settings[f.key] ? 'on' : ''}`} onClick=${() => onChange({ [f.key]: !settings[f.key] })}><i></i></button>`}
      ${f.type === 'select' && html`<div class="seg">
        ${f.options.map(([v, l]) => html`<button class=${String(settings[f.key]) === String(v) ? 'on' : ''} onClick=${() => onChange({ [f.key]: v })}>${l}</button>`)}
      </div>`}
      ${f.type === 'number' && html`<div class="stepper">
        <button onClick=${() => onChange({ [f.key]: Math.max(f.min, (+settings[f.key] || 0) - (f.step || 1)) })}>−</button>
        <b>${settings[f.key]}${f.unit ? ' ' + f.unit : ''}</b>
        <button onClick=${() => onChange({ [f.key]: Math.min(f.max, (+settings[f.key] || 0) + (f.step || 1)) })}>+</button>
      </div>`}
      ${f.type === 'custom' && f.render({ settings, onChange, nPlayers, players })}
    </div>`)}
  </div>`;
}

export function PackPicker({ type, value, onChange }) {
  const packs = packsFor(type);
  const all = packs.length && packs.every((p) => value.includes(p.id));
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const count = (p) => (p.items ? p.items.length : p.words ? p.words.kolay.length + p.words.orta.length + p.words.zor.length : p.scenarios ? p.scenarios.length : 0);
  return html`<div class="packs">
    <div class="chips">
      ${packs.map((p) => html`<button class=${`chip ${value.includes(p.id) ? 'on' : ''}`} onClick=${() => toggle(p.id)} title=${p.desc || ''}>
        ${p.emoji || '📦'} ${p.name} <small>${count(p)}</small>${!p.builtin && html`<em>özel</em>`}
      </button>`)}
    </div>
    <div class="row gap-s">
      <button class="btn xs ghost" onClick=${() => onChange(all ? [] : packs.map((p) => p.id))}>${all ? 'Hiçbiri' : 'Hepsini seç'}</button>
      <a class="btn xs ghost" href="#/packs">+ Kendi setini oluştur</a>
    </div>
  </div>`;
}

export function Rules({ game }) {
  return html`<div class="rules">
    ${game.rules.map((r) => (typeof r === 'string' ? html`<p>${r}</p>` : html`<div><h4>${r[0]}</h4><p>${r[1]}</p></div>`))}
  </div>`;
}

export function Banner({ kind = 'info', children }) {
  return html`<div class=${`banner ${kind}`}>${children}</div>`;
}

export const nameOf = (v, id) => (v.players.find((p) => p.id === id) || {}).name || '?';
