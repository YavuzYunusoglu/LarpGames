// Küçük oyun işaretleri üst çubukta, anlatımda ve skor geçmişinde kullanılır.
import { html } from './lib.js';
import { TRIMS, INK } from './core/badges.js';
import { winter } from './core/season.js';

export function printLayers(layers) {
  return layers.map(({d, fill, width, color}) => html`<path d=${d} fill=${fill || 'none'}
    stroke=${width ? color || INK : 'none'} stroke-width=${width}/>`);
}

const navy = '#10172d', slate = '#324264', milk = '#fff6dc', ice = '#a5d7e4';
const red = '#fa3745', wine = '#a51039', gold = '#ffcc50', amber = '#ec7924', mint = '#41ebc2';
const p = (fill,d,w=3.2) => html`<path fill=${fill} d=${d} stroke=${w ? navy : 'none'} stroke-width=${w}/>`;
const f = (fill,d) => p(fill,d,0);
const l = (d,color=navy,width=3.2) => html`<path d=${d} stroke=${color} stroke-width=${width} fill="none"/>`;
const dot = (x,y,r,fill,w=0) => html`<circle cx=${x} cy=${y} r=${r} fill=${fill} stroke=${w ? navy : 'none'} stroke-width=${w}/>`;
const trim = (k,transform) => html`<g transform=${transform}>${printLayers(TRIMS[k].layers)}</g>`;
const star = (x,y,s=1,c=milk) => html`<path transform=${`translate(${x} ${y}) scale(${s})`} fill=${c}
  d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>`;
const icons = {
  spy: () => [
    p(slate,'M10 80 31 67 13 56 86 46 73 61 92 72Q58 101 10 80Z'),
    f(navy,'M16 79 39 70 83 56 67 67 82 76Q60 92 16 79'),
    p(milk,'M23 44 76 36 73 54Q70 72 49 77Q26 73 23 44'),
    f(ice,'M31 56 66 57Q57 66 45 65L54 72 48 74Q34 70 31 56'),
    f(navy,'M20 43 78 36 77 46 72 48Q69 62 56 57L49 52Q29 73 25 53L20 53Z'),
    f(mint,'M29 50 43 48 33 57ZM54 47 69 44 59 54Z'),
    p(slate,'M18 37 22 17Q23 12 31 13L45 16 58 11Q65 7 68 15L76 30 92 33Q96 37 88 39L13 49Q4 50 6 45Z'),
    f(navy,'M22 32 64 16 74 32 53 36 13 46 26 36Z'),
    p(red,'M20 31 71 23 75 31 18 39Z',2.2),
    l('M27 19l10 1M12 45l9-4',ice,2.3),
    p(red,'M27 69Q54 83 75 59L78 70Q60 88 33 80Z',2.6),
    trim('holly','translate(27 12) scale(.86)'),
  ],
  wolf: () => [
    dot(56,44,36,'#ffebaa'),dot(72,22,5,'#ffcf72'),dot(81,38,3,'#ffcf72'),
    p('#485b93','M11 21 37 32 52 21 50 28 62 28 88 17 83 44 94 61 85 60 88 70 68 76 56 90 44 90 32 76 12 71 16 60 6 63 17 44Z'),
    f('#f7838e','M17 28 30 35 21 43ZM82 25 69 32 78 40Z'),
    f(navy,'M17 45 27 39 43 47 51 62 58 45 75 37 85 47 79 50 82 57 63 65 50 81 30 65 17 59 21 50Z'),
    f(gold,'M22 47 42 53 40 57 31 56ZM77 44 58 52 60 56 70 54Z'),
    f(milk,'M14 63 34 67 43 61 41 71 50 68 59 71 56 61 68 66 85 61 66 73 54 87 46 87 33 73Z'),
    p(navy,'M43 72Q50 69 57 72L51 78H48Z',2),l('M50 78v3m-6 1 6-1 6 1',navy,2),
    trim('hat','translate(11 19) rotate(-6 32 8) scale(1.16)'),
  ],
  clue: () => [
    l('M50 6v6M21 17l5 6M10 43h7M14 67l7-4M79 17l-5 6M90 43h-7M86 67l-7-4',gold,4.7),
    p(gold,'M38 70C37 62 24 57 24 43A26 26 0 0 1 76 43C76 56 64 61 62 70L57 84H43Z'),
    f(amber,'M63 23Q86 41 59 64H42Q71 42 63 23'),
    p(slate,'M37 67H63V78L56 89H44L37 79Z'),
    l('M40 73l20-2M42 80l16-2',ice,3),
    f('#fff29a','M35 41 45 38 50 27 55 38 66 41 57 51 59 61 50 56 41 61 43 51Z'),
    l('M44 66 42 48 36 40 46 42 50 33 54 42 64 40 58 48 56 66','#b74b26',2.7),
    l('M31 39q2-10 11-14','#fffbe6',4),star(68,24,.84),
    trim('bow','translate(17 21)'),
  ],
  head: () => [
    p('#d7f6fc','M20 41Q14 75 34 84Q51 94 70 81Q87 66 78 37Z'),
    f(ice,'M25 49 77 44 75 55 67 57 26 61M31 78Q59 91 79 55Q72 101 31 78'),
    dot(33,68,5,'#ff9190'),dot(68,66,5,'#ff9190'),
    dot(38,61,4,navy),dot(62,59,4,navy),p('#ff911e','M48 63 61 66 48 70Z',2),
    l('M44 75q7 6 14-1',navy,2.8),
    trim('antlers','translate(13 17) scale(1.15)'),
    p(wine,'M10 40 88 34 89 49 11 55Z'),
    p(gold,'M26 25 69 21 73 52 29 56Z'),
    f('#ffe693','M28 27 52 24 32 54 30 54Z'),
    l('M42 36C40 27 57 26 56 35Q56 39 50 41',navy,4.4),dot(51,47,2.6,navy),
  ],
  tabu: () => [
    p(red,'M7 41C24 37 34 12 49 27C65 10 73 31 93 35C80 55 73 67 50 69Q21 70 7 41Z'),
    f(wine,'M11 42 42 38 77 36 90 37Q64 62 38 60Q18 55 11 42'),
    p(milk,'M15 41Q33 31 48 37Q61 31 85 36Q56 53 15 41Z',2.8),
    f(navy,'M19 43Q57 52 84 36Q62 62 19 43'),
    l('M25 36l9-7M30 57q3 3 8 3','#ffa07f',3.8),
    p(milk,'M42 88 43 40C43 31 56 29 57 39L60 65Q77 68 74 79L62 92Z'),
    f(ice,'M51 38Q55 37 55 43L58 67 68 71 71 78 62 89 55 87 61 77 51 65Z'),
    p(red,'M47 45V40Q50 35 53 40L54 45Z',1.8),l('M46 56h7M46 59h4',navy,1.8),
    trim('holly','translate(28 12) scale(.87)'),
  ],
  city: () => [
    dot(38,42,30,'#ffeb9d'),dot(69,19,2,milk),
    p('#3b78a1','M12 78V43L30 39V77M67 75V25L83 30V76Z'),l('M75 35v27M20 50v19',gold,4),
    p(red,'M31 79V42H64V79Z'),p(wine,'M25 42 47 14 70 42Z'),
    p(milk,'M21 40 44 13Q48 9 52 14L73 40Q75 46 68 46L48 26 29 46Q19 49 21 40Z',2.7),
    p(ice,'M47 49 75 72 72 80 22 80 21 72Z'),
    dot(47,46,9,navy),dot(47,46,6.3,gold),l('M47 42v5l3 1',navy,2),
    p('#167765','M70 79 62 39 62 53 54 64 60 63 52 73 58 72 52 81H90L81 69 86 70 77 57 81 59 71 41Z',2.4),
    p(milk,'M60 57 71 38 82 57 71 52Z',2.2),
    p(milk,'M7 76Q12 69 20 73Q31 63 43 71Q48 68 54 76Q62 72 68 78Q80 71 93 77Q53 98 7 76Z',2.8),
    f(ice,'M15 78Q43 86 83 79Q52 93 15 78'),star(48,12,1,gold),star(20,26,.66),
  ],
  agents: () => [
    p('#273457','M9 80Q10 68 35 62H66Q84 65 91 80Q49 100 9 80Z'),
    p(milk,'M27 65 35 59H65L73 66 51 90Z'),
    f(slate,'M17 78 25 71 27 78 34 76 44 88ZM82 78 76 71 73 78 66 76 56 88Z'),
    p('#ffb278','M23 30 69 21 77 41Q81 51 71 51L63 63 51 71 37 66 28 55Q15 55 19 44Z'),
    f('#dc6350','M32 52 53 61 64 55 53 66 39 62Z'),
    p(slate,'M17 42 22 27 13 27Q25 12 47 15L67 8 65 15Q77 13 84 22L76 23 79 35 71 42 63 26 49 35 52 29 27 37 25 47Z'),
    f(navy,'M16 40 80 34 80 40 76 42Q72 61 56 51L50 45Q30 66 24 47L18 46Z'),
    f(mint,'M28 43 44 41 33 50ZM55 41 70 39 60 48Z'),l('M49 59l7-2',navy,2.5),
    l('M27 24l17-4',ice,2.5),trim('bow','translate(10 12) scale(1.25)'),
  ],
  mime: () => [
    p('#2c3957','M18 35 83 31 86 77Q86 84 80 84L25 88Q20 88 20 82Z'),
    p(milk,'M18 38 84 34 85 48 19 52Z',2.5),f(navy,'M23 38l10-1-8 14-6 1v-6ZM44 36l12-1-9 15-12 1ZM67 35l12-1-8 15-12 1Z'),
    p(red,'M11 28 73 7Q76 6 77 10L81 21 16 42Z'),f(milk,'M18 27l11-4 14 9-11 3ZM41 19l11-4 14 9-11 4ZM64 12l9-3 5 10-2 1Z'),
    dot(20,38,5,gold,2.5),l('M28 61h43M28 71h16',ice,2.5),
    p(milk,'M36 49Q59 52 80 41L81 60Q80 77 64 88Q44 84 40 66Z'),
    f('#ffc868','M62 52 77 46 77 62 72 72 64 82 67 65Z'),
    f(navy,'M45 62Q49 50 57 59Q51 58 45 62M64 57Q70 46 75 55Q70 53 64 57M49 68Q62 72 74 63Q66 86 49 68'),
    trim('holly','translate(-9 12) scale(.79)'),
  ],
  truth: () => [
    p('#20b892','M8 34 41 18 65 65 30 82Z'),
    p(mint,'M24 15 63 10 72 67 32 72Z'),
    l('M34 32l6 5 11-15M18 43l5 3 2-8',milk,3.9),
    p(milk,'M44 22 89 33 74 90 29 79Z'),
    f('#ffce7e','M85 35 72 85 48 79Q76 69 85 35Z'),
    p(wine,'M42 43 58 53 66 54 81 52 74 66Q62 78 47 66Z',2.5),
    f(milk,'M46 51 58 58 51 60ZM76 57 65 60 69 64Z'),
    l('M50 72q6 5 13 2',navy,2.6),
    trim('crown','translate(25 16) rotate(17 32 8) scale(1.06)'),
  ],
  fake: () => [
    p('#ef994b','M91 12Q94 30 64 79L54 74 83 13Q87 7 91 12Z'),
    p('#ffc872','M70 44C82 64 65 73 51 65C40 58 32 69 37 76C47 89 30 96 16 80C-5 53 22 19 44 22Q61 23 70 44Z'),
    f('#e78738','M12 63Q20 84 32 76Q37 88 28 87Q13 82 12 63M36 65Q42 55 53 61Q62 65 71 56Q68 70 54 64Q41 57 36 65'),
    dot(21,60,6.7,'#41d6cb',2),dot(26,43,6.7,red,2),dot(42,36,6.7,'#7654e5',2),
    dot(55,48,6,navy,2),dot(28,73,3,navy),
    p(ice,'M60 51 72 58 62 75 50 68Z',2.5),l('M59 58l8 5',milk,2.4),
    p(red,'M52 67Q35 70 49 91Q52 85 61 82Q68 74 61 70Z'),
    f(wine,'M63 73Q63 79 56 81L49 87 53 80Z'),
    trim('hat','translate(4 15) rotate(-8 32 14)'),
  ],
  herd: () => [
    p(red,'M35 70 22 85 36 84 38 92 50 77Z'),
    p(red,'M26 70Q49 64 72 68L75 80Q55 92 27 83Q22 79 26 70Z'),
    l('M35 75l-2 7M46 78l-1 6M57 77v6M66 74l2 6',milk,4),
    p(slate,'M28 40Q16 35 6 42Q9 57 26 55C24 87 75 88 75 54Q91 55 94 40Q81 35 72 41Z'),
    f('#f4948d','M11 44Q19 41 24 49Q16 50 11 44M89 43Q81 41 76 48Q84 49 89 43'),
    dot(39,52,8,milk,2),dot(60,52,8,milk,2),dot(42,53,4,navy),dot(57,53,4,navy),
    p(milk,'M23 41Q12 33 24 24Q20 13 35 14Q44 4 55 13Q69 8 73 21Q87 25 78 35Q79 46 65 41Q56 50 47 43Q35 50 31 42Z'),
    f(ice,'M23 31Q29 39 36 34Q42 43 51 36Q60 41 68 33Q74 36 78 30Q77 43 64 39Q56 47 47 41Q36 48 32 40Q22 43 23 31'),
    f(navy,'M42 64Q50 61 57 64L50 70Z'),l('M46 70q5 3 9 0',milk,2),trim('holly','translate(20 12) scale(.93)'),
  ],
  fib: () => [
    p(wine,'M6 34 50 45 94 30 92 78 60 82Q51 92 41 84L8 78Z'),
    p(gold,'M10 30Q36 31 50 45Q68 29 90 28L89 72Q64 72 50 81Q30 72 11 73Z'),
    p(milk,'M14 22Q37 23 50 38Q62 24 84 21V65Q63 67 50 77Q31 65 15 67Z',2.5),
    f('#edcc9a','M41 35 50 41 59 34 56 68 51 74 44 68Z'),
    l('M50 42V77M23 37l13 5M23 46l16 5M23 55l12 4M64 43l13-6M64 52l13-6M64 60l9-4',slate,3.4),
    p(red,'M64 70V89L71 83 78 86 77 66Z',2.2),
    p(gold,'M47 6 54 21 69 22 58 34 61 48 47 41 34 49 36 33 25 23 40 21Z',3),
    f(amber,'M47 26 65 24 55 33 58 43 47 37 38 44Z'),star(43,26,.72),
  ],
  who: () => [
    p(slate,'M15 64 25 57H48L58 65 56 83 15 85Z'),
    f('#5985e3','M20 68 28 61H46L53 68 41 79 20 80Z'),
    p(gold,'M21 51 50 50 50 60 21 61Z',2.8),l('M27 55h13',milk,2.4),
    p(mint,'M29 76 38 56 36 40 43 43Q48 17 88 9L85 28 74 34H83Q75 56 54 56L50 65 42 64Z'),
    f('#069c94','M43 58 83 15 80 25 65 36 77 36Q68 51 52 52L48 60Z'),
    l('M31 75 44 54 74 24',navy,3.2),l('M50 38q5-10 17-16',milk,3.2),
    l('M52 85q38 1 30-6Q78 76 67 80',milk,3.3),trim('bow','translate(10 30) scale(.78)'),
  ],
  stock: () => [
    l('M13 52 33 32 47 42 76 16',navy,14),l('M13 52 33 32 47 42 76 16',mint,8),
    p(mint,'M57 12 85 9 82 36Z'),l('M61 29l7-6',mint,7),
    p(amber,'M10 56H58V78Q55 88 34 88Q11 88 10 78Z'),
    l('M12 65Q32 75 55 66M12 73Q32 83 55 74',navy,2.4),
    p(gold,'M10 56C10 45 57 45 58 56C58 67 10 67 10 56Z',2.5),
    l('M18 55l12-2',milk,2.6),
    dot(65,65,24,amber,3.4),dot(67,63,21,gold,2),dot(67,63,16,'#ffac30',1.8),
    f(milk,'M67 49 71 59 82 60 73 67 76 77 67 71 58 77 61 66 53 60 63 59Z'),
    star(84,43,.88),star(19,24,.7,gold),trim('holly','translate(21 41) scale(.64)'),
  ],
  draw: () => [
    l('M13 81Q4 64 19 61Q32 60 38 74Q45 91 26 89Q11 85 22 75T44 64',navy,6),
    l('M13 81Q4 64 19 61Q32 60 38 74Q45 91 26 89Q11 85 22 75T44 64',milk,2.9),
    p(milk,'M7 35 91 12 71 81 47 62 32 74 29 50Z'),
    p(ice,'M29 50 86 15 46 61 32 74Z',2),
    f(slate,'M34 68 46 54 84 16 47 60Z'),
    p(milk,'M44 57 91 12 70 80Z',2.7),
    f(red,'M23 33 33 30 48 36 40 41ZM46 27 55 24 64 27 55 32ZM53 60 62 43 69 36 60 67ZM65 69 76 31 83 25 70 76Z'),
    star(24,19,.7,gold),star(82,73,.75),trim('holly','translate(-3 31) scale(.8)'),
  ],
  quip: () => [
    p('#198e8a','M20 58 40 53 52 82 34 89Z'),
    l('M32 70l11-4M36 79l10-4',mint,3),
    p(milk,'M12 42 29 36 55 13 75 67 40 59 20 67Q9 64 12 42Z'),
    f(ice,'M22 55Q44 52 62 40L72 64 40 57 21 64'),
    p(red,'M11 42 26 37 35 62 19 68Q9 64 11 42Z'),
    p(red,'M54 14C66 5 87 59 76 68C62 75 42 23 54 14Z'),
    f(wine,'M56 22Q67 32 73 60Q61 50 56 22'),l('M77 28l7-7M81 40l10-3M85 52l7 1',milk,4),
    l('M16 46l6-2M32 43l11-9',milk,2.5),trim('holly','translate(2 55) scale(.88)'),
  ],
  clash: () => [
    f(gold,'M14 45 5 26 24 26 22 11 41 20 52 5 59 25 88 13 79 38 96 44 78 57 89 77 60 71 38 91 26 73 7 81 15 57 5 53Z'),
    p(red,'M31 74Q10 58 18 35Q20 16 42 17C58 6 77 17 76 39Q83 56 66 65L65 78Z'),
    f(wine,'M25 43Q39 60 60 41L75 32 74 47 69 59 53 68 33 65'),
    p(red,'M22 61Q12 48 22 41C28 35 43 38 48 48Q49 55 38 55L43 65',3.2),
    l('M25 34q2-12 14-11M48 20l6-1','#ff9871',4),l('M55 45l12-6M36 50l6 1',wine,2.7),
    p(milk,'M30 70Q42 73 67 61Q75 65 72 78Q56 88 34 89Q27 85 30 70Z'),
    f(ice,'M36 84 71 72 70 77Q53 86 36 86'),star(52,34,1.07),star(85,26,.7),
    trim('holly','translate(22 64) scale(.72)'),
  ],
  wave: () => [
    trim('antlers','translate(11 19) scale(1.22)'),
    p('#238eb2','M12 73V56Q12 22 49 22Q88 22 88 55V73Q88 83 80 83H20Q12 83 12 73Z'),
    p(navy,'M19 59Q19 29 49 29Q81 29 81 59Z'),
    f(mint,'M24 55Q24 42 36 36L43 48 37 55Z'),
    f(gold,'M39 35Q51 30 60 35L54 46H45Z'),
    f(red,'M64 36Q75 43 76 55H64L57 48Z'),
    p(milk,'M45 58 70 38 54 61Z',1.8),
    dot(50,58,6.4,gold,2.8),
    p(slate,'M13 67H87V76Q87 83 80 83H20Q13 83 13 76Z',2.5),
    l('M38 74h24',ice,3),dot(23,75,3.5,red,1.5),dot(77,75,3.5,mint,1.5),
    p(milk,'M17 32Q18 24 27 23Q29 17 39 19Q53 12 63 19Q73 19 79 28Q78 34 71 30L67 29Q64 39 60 29L50 26Q46 32 42 26L34 27Q30 36 26 31Q16 38 17 32Z',2.4),
  ],
  bomb: () => [
    l('M51 28Q49 8 67 15L80 22',navy,6),l('M51 28Q49 8 67 15L80 22',gold,2.5),
    p(gold,'M37 32 39 19 59 21 58 36Z'),
    dot(43,57,33,slate,3.8),f(navy,'M14 65Q49 81 70 41Q83 77 49 88Q22 92 14 65'),
    p(red,'M11 50Q45 57 74 44L76 57Q45 69 10 62Z',2.4),
    p(red,'M41 25Q60 57 45 90L33 89Q45 56 30 27Z',2.6),
    l('M19 45l7-9M52 82l8-5',ice,3.4),
    trim('bow','translate(1 -12) scale(1.3)'),
    p(amber,'M69 9 79 14 87 6 88 17 96 19 90 25 92 34 82 31 74 39 73 30 63 29 71 21Z',2.2),star(81,22,.98),
  ],
  derby: () => [
    trim('antlers','translate(14 17) scale(1.07)'),
    p(wine,'M44 24Q24 17 13 40L22 39 7 60 19 58 12 78 36 71 55 33Z'),
    l('M18 50l11-9M18 68l8-7',red,4),
    p('#cb7438','M25 79 36 49 31 43 38 29 29 18Q42 15 50 25L63 24 71 17 72 32 89 53Q96 71 76 72L54 65 60 84Q45 96 25 79Z'),
    f('#fbbd67','M29 80 45 56 52 67 57 82Q45 90 29 80M48 31Q54 42 68 44L76 55 85 52 69 33 64 28Z'),
    p(milk,'M66 66Q70 54 84 48Q96 57 88 68Q80 77 66 66Z',2.5),
    dot(80,58,2.9,navy),dot(57,38,4.6,navy),dot(58,36,1.6,milk),
    l('M37 49 67 61M74 38 61 58',navy,5),dot(63,59,4.5,gold,2),
    p(red,'M27 66Q39 78 57 73L61 84Q40 95 22 76Z',2.5),l('M33 74l-4 5M47 78l-1 6',milk,3),
  ],
};

export function GameIcon({ id }) {
  const draw = icons[id];
  if (!draw) return null;
  return html`<svg viewBox="0 0 100 100" class="winter-icon" aria-hidden="true"
    stroke-linecap="round" stroke-linejoin="round">${draw()}</svg>`;
}

// Kapak kadrajı ve yerleşimi iki temada da aynı. Küçük dosyaları seçim listelerinde kullan.
export function GameArt({ id, small, tab, eager }) {
  const file = `${small || tab ? 's/' : ''}${id}.webp`;
  const classic = `img/${file}`;
  const src = winter && Object.hasOwn(icons,id) ? `img/winter/${file}` : classic;
  const fallback = event => {
    const img = event.currentTarget;
    if (img.getAttribute('src') !== classic) img.src = classic;
  };
  return html`<img class=${tab ? 'tab-art' : undefined} alt="" src=${src}
    loading=${eager || small || tab ? 'eager' : 'lazy'} decoding="async"
    onError=${src === classic ? undefined : fallback} />`;
}
