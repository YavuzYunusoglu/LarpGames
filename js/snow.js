import { html, useState, useEffect } from './lib.js';
import { Face, useMotion } from './ui.js';
import { t } from './i18n.js';
import { SNOW_WAIT, SNOW_DURATION } from './core/season.js';

// Filtre ve arama değiştiğinde taneciklerin yeri ve hızı değişmesin.
export function Snowfall({ paused }) {
  const motion = useMotion();
  const [flakes] = useState(() => Array.from({ length: 108 }, (_, i) => {
    const depth = Math.random();
    const size = 1.3 + depth ** 2 * 4.2;
    const time = 19 - depth * 10 + 4 * Math.random();
    return {
      left: ((i * 61.8034) % 104 - 3) + '%', width: size + 'px', height: size + 'px',
      opacity: .28 + depth * .52, animationDuration: time + 's', animationDelay: -Math.random() * time + 's',
      '--wind': (Math.random() * 105 - 30) + 'px', '--sway': ((i % 2 ? 1 : -1) * (9 + depth * 24)) + 'px',
    };
  }));
  if (!motion) return null;
  return html`<div class=${paused ? 'snowfall paused' : 'snowfall'} aria-hidden="true">
    ${flakes.map((style,i) => html`<i key=${i} style=${style}></i>`)}
  </div>`;
}

const caps = {
  drift: 'M1 14Q2 11 9 11Q14 9 20 10C25 3 34 7 37 6C48-2 58 3 63 6Q66 5 74 8Q80 5 87 9C94 9 102 12 99 15Q98 17 93 16L92 19Q90 23 88 19L87 16Q78 14 72 17Q69 19 66 16Q54 15 51 17L50 21Q47 26 45 21L44 17Q42 14 31 16Q22 19 17 15Q12 14 8 16Q1 17 1 14Z',
  tuft: 'M2 14Q4 11 17 11Q21 7 33 10Q47 4 57 7C62 7 65 1 77 4Q82 6 83 8Q96 8 98 13C99 17 96 17 92 16Q87 14 84 17L82 20Q79 22 77 17Q72 15 62 16Q51 17 46 15T24 16Q2 18 2 14Z',
  dust: 'M1 14Q4 11 14 11Q22 7 30 10Q34 6 43 8Q51 6 55 10Q66 10 69 14Q66 17 56 15Q41 13 37 18Q34 21 30 16Q28 14 23 15T1 14M79 14Q87 6 97 14Q92 17 79 14Z',
};
export function SnowCap({ kind }) {
  return html`<svg class=${'snow-cap '+kind} viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
    <path d=${caps[kind]} fill="#9fcde1" transform="translate(0 2)"/>
    <path d=${caps[kind]} fill="#f5fcff"/>
    <path fill="#d6ecf5" d="M23 13q6-2 13 0q-5 2-13 0M53 12q4-2 8 0l-5 1Z"/>
  </svg>`;
}

function Ball() {
  return html`<svg class="snowball" aria-hidden="true" viewBox="0 0 32 32">
    <path fill="#95d4ed" d="M5 15Q5 7 12 6Q16 1 24 6Q31 9 30 17Q32 23 25 26Q23 30 16 28Q6 28 5 20Z"/>
    <path fill="#f8ffff" d="M5 15Q5 7 12 6Q16 1 24 6Q30 10 27 16Q26 23 18 22Q10 25 5 18Z"/>
    <path stroke="#c2ebfa" stroke-width="2" fill="none" stroke-linecap="round" d="M9 14l2-3m10 8 2-2M1 23h3M2 28h7M2 7h2"/>
  </svg>`;
}

export function SnowFight({ targets, send, miss }) {
  const [shot, setShot] = useState(null);
  useEffect(() => {
    if (!shot) return;
    const timeout = setTimeout(() => setShot(null), SNOW_WAIT);
    return () => clearTimeout(timeout);
  }, [shot]);
  if (!targets.length) return null;
  const fire = p => {
    if (shot) return;
    setShot({ id: p.id, sent: send(p.id), name: p.name });
  };
  return html`<section class="snow-fight">
    <h3><${Ball} /> Kartopu at</h3>
    <div class="chips">${targets.map(p => html`<button key=${p.id} class=${shot?.sent && shot.id === p.id ? 'chip snow-target firing' : 'chip snow-target'} disabled=${!!shot}
      aria-label=${t(`${p.name} adlı oyuncuya kartopu at`)} onClick=${() => fire(p)}>
      <${Face} av=${p.av} />${p.name}<${Ball} />
    </button>`)}</div>
    <small role="status">${!shot ? 'Birini seç. Moderatörler korunuyor.' :
      !shot.sent || miss === shot.id ? 'İsabet etmedi. Birazdan tekrar dene.' : t(`${shot.name} için kartopu yola çıktı!`)}</small>
    ${shot && html`<i class="snow-reload" style=${{ animationDuration: SNOW_WAIT + 'ms' }}></i>`}
  </section>`;
}

export function SnowHit({ hit }) {
  const motion = useMotion();
  const [expired, setExpired] = useState(null);
  useEffect(() => {
    if (!hit) return;
    const timeout = setTimeout(() => setExpired(hit), Math.max(0, hit.until - Date.now()));
    return () => clearTimeout(timeout);
  }, [hit]);
  if (!hit || expired === hit || Date.now() >= hit.until) return null;
  const message = hit.from ? t(`${hit.from} sana kartopu attı!`) : t('Moderatör sana kartopu attı!');
  return html`<div role="status" aria-label=${message} key=${hit.until} style=${{ '--duration': SNOW_DURATION + 'ms' }}
    class=${motion ? 'snow-hit' : 'snow-hit still'}>
    <svg viewBox="-160 -160 320 320" aria-hidden="true">
      <defs>
        <radialGradient id="powder" cx=".36" cy=".29" r=".74">
          <stop stop-color="#fff"/><stop offset=".62" stop-color="#f0faff"/>
          <stop offset=".88" stop-color="#d3edf9"/><stop offset="1" stop-color="#99c7e2"/>
        </radialGradient>
      </defs>
      ${motion && html`<g class="incoming">
        <circle r="80" fill="url(#powder)"/>
        <path fill="#fff" d="M-66-18Q-54-64-12-68Q-50-49-66-18"/>
        <path fill="#b5d8ed" d="M-25 57Q23 72 54 24Q25 83-25 57M44-19l-9 4 4-8M-46 11l-6-8 10 2"/>
      </g>`}
      <g class="packed">
        <path fill="url(#powder)" d="M-87-38Q-95-55-75-62L-79-72Q-84-91-67-86L-53-79Q-47-91-32-88Q-23-90-18-104Q-9-114-4-99Q-3-89 5-90Q16-101 35-91Q56-93 60-78L77-86Q89-90 84-75L77-65Q91-59 89-44Q105-36 98-23Q92-15 114-9Q124-4 114 3L95 7Q102 23 92 32Q91 52 77 54L84 72Q80 88 65 77Q60 71 55 77Q50 92 29 88Q24 109 11 99Q8 89-1 96Q-18 102-27 91Q-44 96-49 83Q-68 87-72 68Q-88 62-85 50L-104 57Q-117 59-112 46L-92 26Q-103 12-96-1Q-108-11-100-24Q-98-33-87-38Z"/>
        <path fill="#fff" d="M-88-22Q-89-51-66-57Q-53-83-29-77Q-17-88 3-79Q21-94 47-76Q24-79 17-69Q-8-76-23-63Q-43-69-57-49Q-74-47-88-22M-94 3Q-85 10-89 20Q-99 12-94 3"/>
        <path fill="#add4ea" opacity=".72" d="M-71 32Q-62 56-42 51Q-28 72-3 68Q20 80 38 64Q50 64 62 47Q68 52 82 30Q74 52 64 53Q53 74 38 73Q15 90-1 81Q-27 87-43 65Q-68 64-71 32M62-22l9-3-4 7M-56 4l-9-5 7-2M-12 35l-9 2 3 5M36 42l5-7 5 4"/>
        <path fill="#fff" d="M62 58q16-9 18-19q2 20-18 19M-49 69l8 3-1 7-10-3M-76 20l9 7-9 6-6-8M44-40l13 2-8 6Z"/>
        ${grains.map(({x,y,r}) => html`<circle cx=${x} cy=${y} r=${r} fill=${x + y > 22 ? '#effbff' : '#c8e6f5'} opacity=".72"/>`)}
      </g>
      ${spray.map(({x,y,r},i) => html`<g class="spray" style=${{'--x':x+'px','--y':y+'px','--fall':(45+i%6*18)+'px'}}>
        <path transform=${`scale(${r}) rotate(${i*109})`} d="M-1 0Q-1-1 .2-1L1-.4Q1 .7.4 1Q-1 1-1 0" fill="url(#powder)"/>
      </g>`)}
    </svg>
  </div>`;
}

// Düzensiz kırıntılar, her karede aynı noktadan dışarı savrulur.
function flecks(count, radius, size) {
  return Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996, d = radius(i);
    return {x: Math.cos(angle)*d, y: Math.sin(angle)*d, r:size(i)};
  });
}
const grains = flecks(85, i => 34 + (i*19 % 53), i => .9 + i%5*.38);
const spray = flecks(41, i => 100 + (i*13 % 57), i => 1.5 + (i%7)**2*.18);
