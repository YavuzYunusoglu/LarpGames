// Ortak arayüz bileşenleri
import { packSign } from './icons.js';
import { winter } from './core/season.js';
import { GameArt, GameIcon, printLayers } from './art.js';
import { html, useState, useEffect, useLayoutEffect, useRef } from './lib.js';
import { clock, fmtTime, loadScript, vibrate } from './core/util.js';
import { packsFor } from './content/index.js';
import { faceOf, okAvatar, availableFaces, HUES, HUE_NAMES } from './core/avatar.js';
import { BADGES, badgeLayers, TRIMS } from './core/badges.js';
import { t as tr } from './i18n.js';
import { sound } from './core/sound.js';

// Tek çizgi kalınlığına sahip, yazı boyutuna uyumlu arayüz simgeleri.
const paths = {
  gift: 'M2 8h20v4H2ZM4 12h16v10H4ZM12 8v14M12 8C-2 8 7-6 12 8ZM12 8C26 8 17-6 12 8Z',
  snow: 'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 10l4-1-1-4M21 14l-4 1 1 4M3 17 21 7M6 19l1-4-4-1M18 5l-1 4 4 1',
  game: 'M8 5h8c3.3 0 4.5 2 5.3 6.5l.9 5.1c.6 3.5-2.6 4.1-4.6 2L15 16H9l-2.6 2.6c-2 2.1-5.2 1.5-4.6-2l.9-5.1C3.5 7 4.7 5 8 5ZM6 10.5h4M8 8.5v4m7-1.5h.3m2.4-2h.3',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  settings: 'm10 2-.5 2.4-2 .9-2.2-1.2-2.5 4.3L5 10v4l-2.2 1.6 2.5 4.3 2.2-1.2 2 .9L10 22h4l.5-2.4 2-.9 2.2 1.2 2.5-4.3L19 14v-4l2.2-1.6-2.5-4.3-2.2 1.2-2-.9L14 2zM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  plus: 'M12 4v16M4 12h16',
  join: 'M14 3h5q2 0 2 2v14q0 2-2 2h-5M2 12h13m-5-5 5 5-5 5',
  phone: 'M7.5 2h9A2 2 0 0 1 18.5 4v16a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18.5h2',
  screen: 'M4 3.5h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM12 17v4m-4 0h8',
  users: 'M12.5 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1q0-4 4-4h5q4 0 4 4v1M16 4.3a4 4 0 0 1 0 7.4m2 3.5q4 .6 4 4v.8',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.2',
  back: 'M21 12H3m7-7-7 7 7 7',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  cloud: 'M7 19a5 5 0 1 1 0-10 6.5 6.5 0 0 1 12.6 2A4 4 0 0 1 18 19Z',
  bolt: 'm14 2-11 12h8l-1 8 11-13h-8z',
  motion: 'M3 6h6M2 11h3m-1 5h5M12 4l10 8-10 8z',
  data: 'M4 6a8 3 0 1 1 16 0 8 3 0 1 1-16 0Zm0 0v12a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0',
  eye: 'M1.5 12Q12-5 22.5 12 12 29 1.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  crown: 'M4 17 2 6l6 5 4-8 4 8 6-5-2 11ZM6 21h12',
  star: 'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
  edit: 'M4 16 16 4l4 4L8 20H4zM13 7l4 4',
  check: 'm4 12 5 5L20 6',
  link: 'M9 14l6-6M10 6l2-2a5.6 5.6 0 0 1 8 8l-2 2M14 18l-2 2a5.6 5.6 0 0 1-8-8l2-2',
};

export function Icon({ name, size = 20 }) {
  return html`<svg class="ico" aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${paths[name]} /></svg>`;
}

// Oyuncunun simgesi; adı zaten yanında yazdığı için ekran okuyucuya söylenmez
export function Face({ id, name, av, big }) {
  const f = av ? okAvatar(av) : faceOf(id, name);
  if (!f) return null;
  return html`<svg class=${big ? 'face big' : 'face'} viewBox="0 0 64 64" aria-hidden="true" data-face=${f.e} data-trim=${winter ? f.trim : undefined}
    focusable="false" style=${{ color: f.c }} stroke-linejoin="round" stroke-linecap="round">
    ${printLayers(badgeLayers(f.e, winter && f.trim))}
  </svg>`;
}

const hueName = c => HUE_NAMES[HUES.indexOf(c)];
const trimName = av => winter && av.trim ? ' · ' + tr(TRIMS[av.trim].name) : '';
function TrimPicker({ draft, setDraft }) {
  return html`<div class="trim-grid" role="group" aria-label="Aksesuar">
    ${['', ...Object.keys(TRIMS)].map(key => {
      const trim = TRIMS[key], name = trim?.name || 'Aksesuarsız';
      return html`<button type="button" key=${key} aria-label=${name} title=${name}
        aria-pressed=${(draft.trim || '') === key}
        onClick=${() => setDraft(okAvatar({ ...draft, trim:key }))}>
        ${trim ? html`<svg viewBox=${trim.box} aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
          ${printLayers(trim.layers)}
        </svg>` : html`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3">
          <circle cx="16" cy="16" r="11"/><path d="M8 8l16 16"/>
        </svg>`}
      </button>`;
    })}
  </div>`;
}
export function AvatarPicker({ value, onChange, player }) {
  const [draft, setDraft] = useState(null);
  const open = () => setDraft(value);
  const close = () => setDraft(null);
  const label = player ? tr(`${player} için simge seç`) : tr('Simgeni ve rengini seç');
  return html`<div class="avatar-pick">
    ${player ? html`<button type="button" class="face-edit" aria-label=${label} title=${label} aria-haspopup="dialog" onClick=${open}>
      <${Face} av=${value} /><${Icon} name="edit" size=${15} />
    </button>` : html`<button type="button" class="btn ghost avatar-open" aria-haspopup="dialog" onClick=${open}>
      <${Face} av=${value} big />
      <span>${label}<small>${BADGES[value.e].name} · ${hueName(value.c)}${trimName(value)}</small></span>
      <${Icon} name="edit" size=${18} />
    </button>`}
    ${draft && html`<${Modal} title=${label} onClose=${close}>
      <div class="avatar-chooser">
        <div class="face-preview" aria-live="polite" aria-atomic="true" style=${{ '--fc': draft.c }}>
          <${Face} av=${draft} big />
          <div><b>${BADGES[draft.e].name}</b>
            ${draft.e === 'palyacos' && html`<span class="face-story">Kendini robot sanan palyaço.</span>`}
            <small>${hueName(draft.c)}${trimName(draft)}</small>
          </div>
        </div>
        <div class="hue-grid" role="group" aria-label="Renk">
          ${HUES.map((c, i) => html`<button type="button" key=${c} title=${HUE_NAMES[i]} aria-label=${HUE_NAMES[i]}
            aria-pressed=${draft.c === c} style=${{ '--fc': c }} onClick=${() => setDraft({ ...draft, c })}>
            ${draft.c === c && html`<${Icon} name="check" />`}
          </button>`)}
        </div>
        ${winter && html`<${TrimPicker} draft=${draft} setDraft=${setDraft} />`}
        <div class="face-grid" role="group" aria-label="Simge">
          ${availableFaces().map(e => html`<button type="button" key=${e} aria-label=${BADGES[e].name} title=${BADGES[e].name}
            aria-pressed=${draft.e === e} onClick=${() => setDraft({ ...draft, e })}>
            <${Face} av=${draft.e === e ? draft : { e, c: draft.c }} />
            ${draft.e === e && html`<${Icon} name="check" size=${16} />`}
          </button>`)}
        </div>
        <button type="button" class="btn primary block" onClick=${() => { onChange(draft); close(); }}>Tamam</button>
      </div>
    <//>`}
  </div>`;
}

export function TopBar({ game, title, back = '#/', right, onBack }) {
  const arrow = html`<${Icon} name="back" />`;
  return html`<header class="topbar">
    ${onBack ? html`<button class="icon-btn" aria-label="Geri" onClick=${onBack}>${arrow}</button>`
      : html`<a class="icon-btn" aria-label="Ana sayfaya dön" href=${back}>${arrow}</a>`}
    <h1 class="topbar-title">${winter && game && html`<${GameIcon} id=${game.id} />`}${title}</h1>
    <div class="topbar-right">${right || html`<img class="mini-mark" src=${winter ? 'img/frost.svg' : 'img/mask.png'} alt="Larp Games" />`}</div>
  </header>`;
}

// CSS ile aynı tercihi, tuval ve pist gibi JS ile çizilen görünümlerde de izle.
export function useMotion() {
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'));
  const [reduce, setReduce] = useState(media.matches);
  useEffect(() => {
    const update = e => setReduce(e.matches);
    if (!media.addEventListener) return;
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [media]);
  const mode = document.documentElement.dataset.motion;
  return mode ? mode === 'on' : !reduce;
}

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
// Son 10 saniyede tık sesi: her telefon birden ötmesin diye yalnız sayfa izin verince (sıra sende / ortak ekran)
export const cues = { tick: false, last: '' };
function tickSound(t) {
  const s = Math.ceil(timeLeft(t) / 1000);
  if (!cues.tick || !t.running || s > 10 || s < 0) return;
  const k = t.deadline + ':' + s;
  if (cues.last === k) return;
  cues.last = k;
  sound(s === 0 ? 'time' : 'tick');
}
export function Timer({ t, big, label }) {
  useTick(250);
  if (!t) return null;
  tickSound(t);
  const left = timeLeft(t);
  const warn = left < 60000;
  const crit = left < 15000;
  return html`<div role="timer" class=${`timer ${big ? 'big' : ''} ${warn ? 'warn' : ''} ${crit ? 'crit' : ''} ${t.running ? '' : 'paused'}`}>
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
  return html`<div role="button" tabindex="0" aria-expanded=${open} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} class=${`reveal ${open ? 'open' : ''}`} onClick=${() => {
      if (!open) {
        vibrate(20);
        onOpen && onOpen();
      }
      setOpen(!open);
    }}>
    ${open
      ? html`<div class="reveal-inner">${children}<div class="reveal-hint">Gizlemek için dokun${autoHide ? ` · ${autoHide} sn sonra kendiliğinden kapanır` : ''}</div>
          ${autoHide > 0 && html`<div class="reveal-timer" style=${`animation-duration:${autoHide}s`}></div>`}</div>`
      : html`<div class="reveal-cover"><div class="reveal-eye"><${Icon} name=${winter ? 'gift' : 'eye'} size=${38} /></div><div>${cover}</div></div>`}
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
        aria-pressed=${cur === p.id} disabled=${disabled(p.id)}
        onClick=${() => {
          vibrate(15);
          setTapped({ id: p.id, was: selected });
          onPick(p.id);
        }}>
        <span class="pname"><${Face} id=${p.id} name=${p.name} />${cur === p.id ? '✓ ' : ''}${p.name}</span>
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
        <span class="rank">${i + 1}</span><${Face} name=${s.name} /><span class="sname">${s.name}</span><b>${s.score}</b>
      </div>`)}
    </div>
  </div>`;
}

export function Modal({ onClose, children, title }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return html`<dialog ref=${ref} class="modal" aria-label=${title}
      onCancel=${e => { e.preventDefault(); onClose(); }}
      onClick=${e => e.target === e.currentTarget && onClose()}>
    <div class="modal-content">
      <div class="modal-head"><h2>${title}</h2><button type="button" class="icon-btn" aria-label="Kapat" onClick=${onClose}><${Icon} name="close" /></button></div>
      <div class="modal-body">${children}</div>
    </div>
  </dialog>`;
}

export function QR({ text, size = 240, level = 'M', label = 'Odaya katılım için QR kodu' }) {
  const ref = useRef();
  const [err, setErr] = useState(null);
  useEffect(() => {
    let dead = false;
    loadScript('vendor/qrcode.js')
      .then(() => {
        if (dead || !ref.current) return;
        const q = window.qrcode(0, level);
        q.addData(text);
        q.make();
        ref.current.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      })
      .catch(() => !dead && setErr('QR yüklenemedi (internet yok?)'));
    return () => (dead = true);
  }, [text]);
  return html`<div class="qr" role="img" aria-label=${label} style=${`width:${size}px;height:${size}px`}>${err ? html`<small>${err}</small>` : html`<div ref=${ref} class="qr-svg"></div>`}</div>`;
}

const STATUS_TEXT = {
  online: ['Bağlı', 'ok'],
  connecting: ['Bağlanıyor…', 'wait'],
  reconnecting: ['Bağlanıyor…', 'wait'],
  offline: ['Koptu, deneniyor…', 'bad'],
  nohost: ['Moderatör yok', 'bad'],
  noserver: ['Sunucu yanıt vermiyor', 'bad'],
  error: ['Hata', 'bad'],
  taken: ['Oda başka cihazda', 'bad'],
};
export function NetStatus({ status, detail }) {
  const [t, c] = STATUS_TEXT[status] || [status, 'wait'];
  return html`<span role="status" class=${`net ${c}`} title=${detail || ''}><i></i>${t}</span>`;
}

// ---- Ayar formu (oyunların şemasından otomatik) ----
const stepOf = (f, v, up) => (typeof f.step === 'function' ? f.step(v, up) : f.step || 1);
export function SettingsForm({ game, settings, onChange, nPlayers, players = [] }) {
  return html`<div class="settings">
    ${game.schema.filter((f) => !f.show || f.show(settings, nPlayers)).map((f) => html`<div class="field" key=${f.key}>
      <label>${f.label}${f.help && html`<small>${f.help}</small>`}</label>
      ${f.type === 'packs' && html`<${PackPicker} type=${f.content} value=${settings[f.key] || []} disabled=${f.disabled && f.disabled(settings)} onChange=${(v) => onChange({ [f.key]: v })} />`}
      ${f.type === 'toggle' && html`<button role="switch" aria-checked=${!!settings[f.key]} aria-label=${f.label} class=${`toggle ${settings[f.key] ? 'on' : ''}`} onClick=${() => onChange({ [f.key]: !settings[f.key] })}><i></i></button>`}
      ${f.type === 'select' && html`<div class="seg" role="group" aria-label=${f.label}>
        ${f.options.map(([v, l]) => html`<button aria-pressed=${String(settings[f.key]) === String(v)} class=${String(settings[f.key]) === String(v) ? 'on' : ''} onClick=${() => onChange({ [f.key]: v })}>${l}</button>`)}
      </div>`}
      ${f.type === 'number' && html`<div class="stepper" role="group" aria-label=${f.label}>
        <button aria-label=${f.label + " azalt"} onClick=${() => onChange({ [f.key]: Math.max(f.min, (+settings[f.key] || 0) - stepOf(f, +settings[f.key] || 0, false)) })}>−</button>
        <b>${(+settings[f.key] || 0).toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'tr')}${f.unit ? ' ' + f.unit : ''}</b>
        <button aria-label=${f.label + " artır"} onClick=${() => onChange({ [f.key]: Math.min(f.max, (+settings[f.key] || 0) + stepOf(f, +settings[f.key] || 0, true)) })}>+</button>
      </div>`}
      ${f.type === 'custom' && f.render({ settings, onChange, nPlayers, players })}
    </div>`)}
  </div>`;
}

// disabled: (pack) => true ise o set seçilemez (seçim saklanır, ayar değişince geri gelir)
export function PackPicker({ type, value, onChange, disabled }) {
  const packs = packsFor(type);
  const off = (p) => !!(disabled && disabled(p));
  const usable = packs.filter((p) => !off(p));
  const all = usable.length && usable.every((p) => value.includes(p.id));
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const selectAll = () => onChange(all ? value.filter((id) => !usable.some((p) => p.id === id)) : [...new Set([...value, ...usable.map((p) => p.id)])]);
  const count = (p) => (p.items ? p.items.length : p.words ? p.words.kolay.length + p.words.orta.length + p.words.zor.length : p.scenarios ? p.scenarios.length : 0);
  return html`<div class="packs">
    <div class="chips">
      ${packs.map((p) => html`<button aria-pressed=${!off(p) && value.includes(p.id)} disabled=${off(p)} class=${`chip ${off(p) ? 'off' : value.includes(p.id) ? 'on' : ''}`} onClick=${() => toggle(p.id)} title=${p.desc || ''}>
        ${packSign(p.emoji)} ${p.name} <small>${count(p)}</small>${!p.builtin && html`<em>özel</em>`}
      </button>`)}
    </div>
    <div class="row gap-s">
      <button class="btn xs ghost" onClick=${selectAll}>${all ? 'Hiçbiri' : 'Hepsini seç'}</button>
      <a class="btn xs ghost" href="#/packs">+ Kendi setini oluştur</a>
    </div>
  </div>`;
}

export function Rules({ game, demo }) {
  return html`<div class="rules">
    <div class="rules-cover">
      <${GameArt} id=${game.id} eager />
      <div><b><${Icon} name="users" size=${17}/> ${game.min}–${game.max} oyuncu</b>
        <small>${game.screen ? 'Ortak bilgisayar veya TV gerekir.' : game.noLocal ? 'Her oyuncunun ayrı telefonu olmalı.' : 'Tek telefonla veya ayrı telefonlarla oynanır.'}</small></div>
    </div>
    <p class="tagline">${game.tagline}</p>
    ${demo}
    ${game.rules.map((r) => (typeof r === 'string' ? html`<p>${r}</p>` : html`<div><h3>${r[0]}</h3><p>${r[1]}</p></div>`))}
  </div>`;
}

export function Banner({ kind = 'info', children }) {
  return html`<div role=${kind === "bad" ? "alert" : "status"} class=${`banner ${kind}`}>${children}</div>`;
}

export const nameOf = (v, id) => (v.players.find((p) => p.id === id) || {}).name || '?';
