// Eski kayıt, ağ mesajı ve çeviri sözlüğündeki işaretler yalnızca anahtar.
// Yazı tipinden bağımsız, 24 birimlik Larp çizimleri. Birleştirilmiş işaretleri tek parça oku.
import { h } from '../vendor/preact-htm.js';
import { t } from './i18n.js';
import { BADGES, GAME_BADGES, INK } from './core/badges.js';

const ring = (x=12,y=12,r=9) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 -${r*2} 0`;
const heart = 'M12 21C-7 9 6-1 12 7 18-1 31 9 12 21Z';
const star = 'M12 2l3 7 7 .5-5 5 1 7-6-3-6 3 1-7-5-5L9 9Z';
const grin = ring()+'M8 10v.5m8-.5v.5M8 15q4 4 8 0';
const users = ring(9,8,4)+'M2 21q0-7 7-7t7 7M16 4q7 4 0 8m2 3q4 1 4 6';
const eye = 'M2 12Q12-3 22 12Q12 27 2 12Z'+ring(12,12,3);
const paw = ring(5,10,2)+ring(10,6,2)+ring(16,6,2)+ring(20,11,2)+'M5 18Q12 4 19 18Q19 22 12 20Q5 22 5 18Z';
const sheep = 'M6 11Q1 6 7 6Q8 1 12 4Q17 1 18 6Q23 6 18 11Q12 9 6 11ZM6 11Q5 22 12 22T18 11M5 11 2 14m17-3 3 3M10 14v1m4-1v1m-3 3h2';
const medal = ring(12,15,7)+'M9 8 5 2h5l2 4 2-4h5l-4 6';
const moon = 'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z';
const flag = 'M4 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0';
const page = 'M5 2h10l4 4v16H5ZM14 2v6h5M8 12h8m-8 4h6';
const play = 'M6 3v18l14-9Z';
const skip = 'M4 5v14l11-7ZM19 5v14';
const book = 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15';
const clock = ring()+'M12 7v6l3 1';
const crown = 'M4 17 2 6l6 5 4-8 4 8 6-5-2 11ZM6 21h12';
const cross = 'M5 5l14 14M19 5 5 19';
const pen = 'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4M5 15l4 4';
const phone = 'M6 2h12v20H6ZM11 18h2';
const mail = 'M2 5h20v14H2ZM3 6l9 8 9-8';
const casePath = 'M2 7H22V21H2ZM8 7V3h8v4M2 12q9 4 20 0M12 13v3';
const check = 'm4 12 5 5L20 6';
const search = ring(10,10,7)+'M15 15l6 6';
const stop = 'M5 5h14v14H5Z';
const speaker = 'M2 9h5l6-5v16l-6-5H2ZM16 8q4 4 0 8m3-11q6 7 0 14';
const moonFull = ring()+ring(9,9,2)+'M14 15l2-1M8 16h.5';
const spark = 'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM18 2v6m-3-3h6';
const guide = {
  '↑':'M12 21V3L5 10m7-7 7 7','▶':play,'◀':'M18 3v18L4 12Z','⏹':stop,'⏭':skip,'⏸':'M8 4v16m8-16v16',
  '✎':pen,'✍':pen,'✏':pen,'🖍':'m3 21 2-8L16 2l6 6-11 11ZM5 13l6 6m3-15 6 6',
  '✕':cross,'✖':cross,'❌':cross,'✓':check,'✅':ring()+'M7 12l3 3 7-7',
  '🚫':ring()+'M6 6l12 12','★':star,'☆':star,'⭐':star,'🌟':star,'✨':spark,
  '🎲':'M3 6l15-3 3 15-15 3ZM8 10v.3m4 1.7v.3m4 1.7v.3',
  '📲':phone+'M3 9h11m-3-3 3 3-3 3','📱':phone,'🤳':phone,'📳':phone+'M2 8v8M22 8v8',
  '⚠':'M12 2 1 21h22ZM12 9v5m0 3v.3','🎴':'M5 5l11-3 4 16-11 3ZM12 8l3 3-1 4-3-3Z',
  '🧭':ring()+'M8 16l2-6 6-2-2 6Z','👥':users,'👨‍👩‍👧':users,'🙋':users,
  '🎮':'M8 6h8q4 0 5 6l1 5q0 5-7-1H9q-7 6-7 1l1-5q1-6 5-6ZM6 11h4m-2-2v4m7-1h.2m2-2h.2',
  '🔒':'M5 10H19V21H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  '▲':'m5 15 7-7 7 7','▼':'m5 9 7 7 7-7','↔':'M2 12h20m-5-5 5 5-5 5M7 7l-5 5 5 5',
  '🔄':'M3 10A9 9 0 0 1 19 6l2 3m0-6v6h-6M21 14A9 9 0 0 1 5 18l-2-3m0 6v-6h6',
  '🏆':'M6 3h12v6q0 6-6 7-6-1-6-7ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10',
  '📤':'M4 12v9h16v-9M12 3v13m-5-8 5-5 5 5','📨':mail,'✉':mail,
  '🤝':'m2 8 4-4 6 2 6-2 4 4-2 6-7 7-4-1-6-6ZM12 6l-4 5q2 2 6-1l5 5m-8 1 3 3',
  '🎧':'M3 14v-2a9 9 0 1 1 18 0v2M3 13h4v8H3Zm14 0h4v8h-4Z',
  '🩸':'M12 2C11 6 5 10 5 15a7 7 0 0 0 14 0c0-5-6-9-7-13ZM9 15l1 2',
  '🛡':'M3 5 12 2l9 3q0 13-9 17Q3 18 3 5Zm5 6 3 3 5-6',
  '🗞':'M3 5h15v14H5q-2 0-2-3ZM18 9h4v7q0 3-4 3M7 9h7m-7 4h2m3 0h2',
  '🔍':search,'🔎':search,'📁':'M2 5h7l3 3h10v12H2ZM2 10h20','👁':eye,'🧿':ring()+ring(12,12,5)+ring(12,12,1),
  '🧠':'M12 5Q8 0 6 6Q1 6 4 12Q0 17 6 18Q9 24 12 19Q15 24 18 18Q24 17 20 12Q23 6 18 6Q16 0 12 5V19M7 9l2 2m6 4 2-2',
  '🗃':'M3 3h18v18H3ZM3 12h18M10 7h4m-4 9h4','🎖':medal+'M12 13v4m-2-2h4',
  '🔥':'M12 2Q20 9 20 14a8 8 0 1 1-16 0l3-7 2 5Q13 7 12 2ZM10 21q-2-3 3-6l2 6',
  '⚖':'M12 2v19m-5 0h10M3 6h18M2 15l4-9 4 9q-4 4-8 0Zm12 0 4-9 4 9q-4 4-8 0Z',
  '💥':'m2 6 7 2 3-7 3 7 7-2-4 7 4 7-8-3-4 5-2-6-7 1 5-6Z',
  '🔌':'M6 8h12v4a6 6 0 0 1-12 0ZM9 8V2m6 6V2m-3 16v4','🔴':ring()+ring(12,12,5),
  '🔣':'M3 4h6v6H3ZM14 20l4-7 4 7ZM16 4l5 5m0-5-5 5M3 17h6m-3-3v6',
  '🔤':'M2 19 7 5l5 14M4 14h6M15 5v14h3q8-3 0-7 7-4 0-7Zm0 7h3',
  '🚦':'M6 2h12v20H6ZM12 6v1m0 4v1m0 4v1','📋':'M8 5H4v17h16V5h-4M8 2h8v5H8Zm0 11 3 3 5-6',
  '💣':ring(10,14,8)+'M14 7q1-6 4-2m1-3v6m-3-3h6','📖':book,'📚':book,
  '🎛':'M5 3v18m7-18v18m7-18v18M2 8h6m1 8h6m1-9h6','🎚':'M2 12h6m6 0h8M8 7h6v10H8Z',
  '🏷':'M3 3h9l10 10-9 9L3 12Z'+ring(8,8,1),
  '💡':'M9 18Q9 16 6 13a7 7 0 1 1 12 0q-3 3-3 5ZM10 22h4M12 17v-6',
  '⚫':ring(12,12,7),'⚪':ring(12,12,7),'✂':ring(6,6,3)+ring(6,18,3)+'M8 8l13 12M8 16 21 4',
  '✋':'M6 13V6q0-3 3-1v6-7q1-3 3-1v8-7q2-2 3 1v6-4q2-2 3 1v8q-1 7-9 5l-7-7q-1-3 4-1Z',
  '🏁':flag+'M9 3v10m6-9v10M4 8h16','🏳':flag,'⚑':flag,
  '🥊':'M7 17Q1 9 5 6Q7 1 15 3Q19 4 18 11Q23 9 21 14L17 18v4H7ZM7 17h10M9 5v3m4-4v3',
  '😴':moon+'M14 3h6l-6 6h6','🍿':'M5 8h14l-2 14H7ZM10 11l1 8m3-8-1 8M5 8Q2 2 9 5q3-6 6 0 6-3 4 3',
  '🤞':'M5 19q6 6 12 0l3-7q0-4-4-2l-3 4L8 3Q5 1 5 5l5 11M9 12l5-9q4-1 3 3l-4 9M6 19l-4-5q-1-4 3-3l4 4',
  '👏':grin,'🙂':grin,'😅':grin+'M19 2l3 4','🙈':eye+'M3 3l18 18','🗣':speaker,'🔊':speaker,
  '⏰':clock,'⏱':clock+'M9 1h6','😬':ring()+'M8 10h1m6 0h1m-8 4h8v3H8Z',
  '🤫':ring()+'M8 10v1m8-1v1m-4 2v8','🌪':'M2 4h20M5 8h13M7 12h10M9 16h5m-2 4h2',
  '🍀':'M12 10C-2-1 0 16 9 12 0 24 18 23 12 14 25 24 25 7 15 12 26 0 9 0 12 10ZM12 12l9 10',
  '🍌':'M3 19Q17 13 15 3l4-1q1 5-1 6Q21 22 3 19ZM7 21l9-8','⚡':'M14 2 3 14h8l-1 8 11-13h-8Z',
  '🧲':'M4 4h5v10a3 3 0 1 0 6 0V4h5v10a8 8 0 0 1-16 0ZM4 9h5m6 0h5','📺':'M2 4h20v13H2Zm10 13v4m-5 0h10',
  '❤':heart,'♡':heart,'♥':heart,'💚':heart,'💘':heart+'M2 21 21 2m-5 0h5v5',
  '↶':'M4 5v7h7M4 12Q12-1 21 15v4','🤔':ring()+'M9 8a3 3 0 1 1 4 3l-1 2m0 4h.1',
  '🏠':'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7','🤥':ring()+'M8 9v1m6-1v1m-2 2 11 2H12m-3 3h5',
  '⬇':'M12 3v18l-7-7m7 7 7-7','⬆':'M12 21V3L5 10m7-7 7 7','🐑':sheep,'🐑‍⬛':sheep,
  '❓':'M6 8a6 6 0 1 1 8 6l-2 2m0 5v.1','🤐':ring()+'M8 9v1m8-1v1M7 15h10m-7-1v2m4-2v2',
  '🦗':'M3 19l5-11 4 8-6 1m5-2 8-6 2 4-3 3-1 5m1-12 1-6',
  '🎯':ring()+ring(12,12,5)+'M12 12 22 2m-5 4V3m1 4h3','🚨':'M3 21h18M6 17v-5a6 6 0 1 1 12 0v5ZM12 1v2M3 4l2 2m16-2-2 2',
  '📈':'M3 4v17h19M6 15l5-6 3 3 7-8m-5 0h5v5','➖':'M4 12h16','➕':'M4 12h16M12 4v16',
  '📉':'M3 4v17h19M6 6l5 6 3-3 7 8m-5 0h5v-5','📊':'M3 19h18M6 15v-3m6 3V4m6 11V9','🪙':ring()+'M12 7l4 5-4 5-4-5Z',
  '👑':crown,'💼':casePath,'💸':'M3 6h18v12H3Z'+ring(12,12,3),'📡':'M5 4l15 15Q2 22 5 4Zm7 7 4-4m0-5q6 1 6 6M8 18l-3 4h10',
  '⬅':'M21 12H3l7-7m-7 7 7 7','➡':'M3 12h18l-7-7m7 7-7 7','👂':'M5 9a7 7 0 1 1 12 5q-3 2-3 5-6 7-8-1M9 9q2-5 5-1 1 3-2 5',
  '⚔':'M3 3l5 1 12 17M3 3l1 5 4 3m6 8 6-5M21 3l-5 1L4 21M21 3l-1 5-4 3m-6 8-6-5',
  '🧒':grin+'M9 3q0 5 5 2','🔮':ring(12,10,8)+'M8 17l-3 4h14l-3-4M9 10l3-3',
  '🕯':'M8 10h8v11H8ZM12 2Q6 8 12 8T12 2M5 22h14','👀':ring(6,12,5)+ring(18,12,5)+'M5 11v2m12-2v2',
  '🪄':'M3 18 16 5l3 3L6 21ZM13 9l2 2M8 2v5M5 4h6m8 9v6m-3-3h6',
  '🦺':'M9 3H5v5l-2 4v9h18v-9l-2-4V3h-4l-3 6ZM12 9v12M3 14h18',
  '🌕':moonFull,'🌒':moon+'M15 2q6 2 7 9','🌙':moon,'🌑':ring()+'M6 16 16 6M9 19 19 9M5 12l7-7m2 14 5-5',
  '🧓':ring()+'M7 9h3m4 0h3M6 13q6 13 12 0l-6 2Z','💪':'M3 18 7 5l5-2 3 4-5 1-1 6q8-6 12 0 3 8-10 7Z',
  '✝':'M12 2v20M5 9h14','🛢':'M5 3h14v18H5ZM3 8h18M3 16h18M10 12h4',
  '🐻':'M6 8C0 3 9 0 9 5h6c0-5 9-2 3 3q8 13-6 13T6 8ZM8 11v1m8-1v1m-5 4h2l-1 1Z',
  '📜':'M4 8V5q0-2 2-2h14v14M6 3q2 0 2 3v11H3q0 4 3 4h13q3 0 3-4H8m4-9h5m-5 4h4',
  '🃏':'M5 2h14v20H5ZM12 6l4 6-4 6-4-6Z','🤴':crown+ring(12,20,1),
  '🧪':'M9 3v7L3 20q0 2 2 2h14q2 0 2-2l-6-10V3M7 3h10M7 15h10',
  '💀':'M8 17a8 8 0 1 1 8 0v4H8ZM9 11v1m6-1v1m-3 7v2',
  '☠':ring(12,8,6)+'M9 7v1m6-1v1M4 15l16 7m-16 0 16-7',
  '🏹':'M3 4q16 0 17 17L3 4ZM3 21 21 3h-6m6 0v6','🔪':'M3 21q0-8 10-14l4 4ZM13 7l5-5 4 4-5 5',
  '📓':book,'☀':ring(12,12,5)+'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  '🙏':'M2 18l5-5 3-10 2 1v12l-5 5Zm20 0-5-5-3-10-2 1v12l5 5Z',
  '🪦':'M5 21V9a7 7 0 1 1 14 0v12M2 21h20M9 10h6m-3-3v9','🙅':ring()+cross,
  '⚙':ring(12,12,3)+ring(12,12,8)+'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  '🥇':medal+'M10 14l2-2v6','🥈':medal+'M10 13q4-3 4 1l-4 4h4','🥉':medal+'M10 12h4l-3 3q6 1-1 3',
  '📦':'M2 7 12 2l10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10M7 5l10 5v4','📍':'M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 5-8 12Z'+ring(12,10,3),
  '🌐':ring()+'M3 12h18M12 3Q3 12 12 21Q21 12 12 3','🕶':'M2 9h8q0 11-7 5Zm12 0h8l-1 5q-7 6-7-5Zm-4 1h4',
  '📝':page,'📄':page,'🎬':'M3 9h18v12H3ZM3 9 2 5l18-3 1 4ZM7 10l3 4m4-4 3 4M3 14h18M7 4l3 3m4-4 3 3',
  '😂':grin,'🐾':paw,'🍕':'M3 7Q12-1 21 7l-9 15ZM5 10q7-6 14 0m-9 1v1m4 2v1',
  '👩‍🍳':'M6 13Q-2 9 6 5Q12-2 18 5Q26 9 18 13v8H6ZM6 16h12','🗺':'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15',
  '🌦':ring(8,7,4)+'M6 18a4 4 0 1 1 2-7 6 6 0 0 1 11 1q6 6-3 6ZM9 21h.1m5 0h.1',
  '⚽':ring()+'M12 8l4 3-2 5h-4l-2-5ZM12 8V3M8 11 3 9m13 2 5-2M10 16l-3 3m7-3 3 3',
  '💻':'M4 5h16v11H4ZM4 16l-2 4h20l-2-4','🏃':ring(16,4,2)+'M5 11l4-4 5 2-4 6 5 2v5m-5-7-4 5H2M14 9l3 4 5-2',
  '💭':'M6 16Q-1 14 4 8Q5 3 10 5Q18 0 19 8Q26 15 17 17Z'+ring(6,20,1),
  '💬':'M3 4h18v14H10l-6 4v-4H3ZM7 9h10M7 13h6','🗳':'M3 12h18v10H3Zm3 4h12M6 6l9-4 3 7-7 3Z',
  '🚔':'M3 12l3-6h12l3 6v7H3ZM3 12h18M9 3h6M6 15h2m8 0h2',
  '🎤':ring(15,8,6)+'M9 9 2 19l3 3 10-8M11 4l8 8','🖼':stop+'M5 17l5-6 4 4 2-2 3 3M14 9h.2',
  '👆':'M8 14V4q2-4 4 0v6l8 3-2 8H9l-6-8q1-3 5 1Z','😶':ring()+'M9 10h.1m6 0h.1',
  '💰':'M12 22Q-3 22 9 8L6 3l6 1 6-1-3 5Q27 22 12 22ZM8 8h8m-4 4v6m-2-3h4',
  '🦑':'M4 9 12 2l8 7-3 7H7ZM9 11v1m6-1v1M8 16l-4 6m8-6v6m4-6 4 6',
  '🔭':'M2 10 19 3l3 8-18 4ZM13 6l2 6m-3 1-5 9m5-9 6 9',
  '🏛':'M2 8l10-6 10 6ZM3 21h18M6 11v7m6-7v7m6-7v7','🎒':casePath+'M7 11h10v7H7Z',
  '🤪':grin,'🇹🇷':moon+'M16 6l1 3h4l-3 2 1 4-3-2-3 2 1-4-3-2h4Z','🐒':grin+'M2 10q-2 4 1 5m19-5q2 4-1 5',
  '👷':'M4 15a8 10 0 1 1 16 0M2 15h20v4H2ZM10 4v6m4-6v6','🧚':spark,
  '🍽':ring(12,12,6)+'M2 4v16M22 4v16M4 4v6H2','🏖':'M2 21h20M3 9Q13-6 21 12L3 9ZM12 11l-2 10',
  '🎉':'M3 21 8 7l9 9ZM7 12l5 6m1-11 2-5m1 8 5-5m-2 8h3M6 2l1 1',
  '🎓':'M2 8l10-5 10 5-10 5ZM6 10v7q6 4 12 0v-7m4-2v9','🚕':'M3 12l3-6h12l3 6v7H3ZM3 12h18M9 3h6M6 15h2m8 0h2',
  '🐉':'M3 17 8 9 6 3l7 3 6-3-2 7 5 8-6 3-6-3ZM12 11h2m2 5 1 1','🌲':'M12 2 5 12h3l-5 7h18l-5-7h3ZM12 19v3',
  '🛍':'M5 7H19l2 14H3ZM9 10V6a3 3 0 1 1 6 0v4','🌱':'M12 21V11Q12 3 2 4q0 9 10 8 10 2 10-9-10 0-10 9',
  '🏗':'M5 22 7 3l3 19M2 7h20L7 3m12 4v6l-1 3q-4 0-2-2',
  '🍅':ring(12,14,8)+'M12 7V2M7 4l5 4 5-4M8 11l4-3 4 3','🎨':'M12 2Q22 2 22 11q0 5-6 4t-3 4Q14 23 8 21C-2 18 1 3 12 2ZM8 9h.2M12 6h.2M17 9h.2M6 14h.2',
  '♠':'M12 2C10 6 0 9 4 15q3 4 7 0l-2 6h6l-2-6q4 4 7 0C24 10 14 5 12 2Z',
  '♣':ring(12,7,4)+ring(6,14,4)+ring(18,14,4)+'M12 13v8m-3 0h6','♦':'M12 2 4 12l8 10 8-10Z',
  '☂':'M2 12a10 9 0 1 1 20 0ZM12 12v7q-1 5-5 1','☯':ring()+'M12 3c-6 0-6 9 0 9s6 9 0 9M12 7h.1M12 17h.1',
  '©':ring()+'M15 9a4 4 0 1 0 0 6','🔋':'M2 7h17v10H2Zm20 3v4M6 10v4m4-4v4',
  '🤷':grin+'M2 5v2m20-2v2','⇄':'M3 7h18l-4-4M21 17H3l4 4',
  '🐢':'M6 16q2-15 14-5l2 5ZM6 14q-6-10-4 0l4 2m3 0-2 4m10-4 3 4M10 10l4 4 4-4',
  '🏎': 'M4 16H2v-4l9-2 3-4h5l2 10H4Z'+ring(6,17,2)+ring(17,17,2),
  '🐌':ring(15,12,7)+ring(15,12,3)+'M21 20H7L3 12l-1-3m2 4 2-5',
  '🐇': 'M8 11Q0-2 8 3l4 7q6-14 7-5l-3 6q9 10-4 11Q-1 21 8 11ZM9 15h.1m6 0h.1m-3 3h.1',
  '🦆':'M3 9l2-4q10-7 9 5l8 3q-2 10-14 7-6-1-2-8ZM8 6v1M9 14h7',
  '🐖': 'M5 10 3 3l7 3h4l7-3-2 7q6 11-7 11Q-1 21 5 10ZM8 11h.1m8 0h.1M9 15h6v3H9Z',
  '🦔':'M2 16l5-8 3-4 2 3 5-3v4l5-1-2 5 2 5-4 3H7ZM7 14h.1M8 8l4 11',
  '🐕':'M6 7q6-6 12 0 8 9 0 7-2 8-6 8t-6-8Q-2 16 6 7ZM9 11h.1m6 0h.1M11 16h2l-1 1Z',
  '🐈':'M4 3l6 4h4l6-4v11q-8 14-16 0ZM8 12h.1m8 0h.1M11 16h2',
  '🦖':'M2 10V5q10-6 11 3l1 7 8-3-4 6H7v-6ZM6 7h.1M8 18v4m8-4v4',
  '🧽':'M3 14 15 2l7 7-12 12H7ZM8 9l7 7M9 21h12','🗑':'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 5v6m4-6v6',
  '🧑‍🌾':'M5 8 10 3h4l5 5M2 9h20M5 12q7 18 14 0M9 13h.1m6 0h.1',
  '🐍':'M6 4q11-6 12 3t-9 8q-7 0-5 5l14 1M6 4l2 6 5-2M7 9l-5 2',
};

const alias = { '👋':'✋','🏡':'🏠','🗂':'📁','🧸':'🐻','👩‍🚒':'👷','🐶':'🐕','😮‍💨':'🙂','😏':'🙂' };
const badges = { '🐺':'wolf','🎭':'mime','🕵':'spy','🏙':'city','🏇':'derby','🐎':'derby','🤖':'robot','👻':'ghost','🤡':'palyacos','🧙':'mage','😎':'agents' };
const tones = {
  '🥇':'gold', '🏆':'gold', '🥈':'silver', '🥉':'bronze', '❤':'heart', '💚':'success',
  '✅':'success', '🔴':'failure', '❌':'failure', '🩸':'failure', '🐑':'sheep', '🐑‍⬛':'black-sheep', '🐎':'horse'
};
const solid = new Set(['★','⚫','❤','💚','🐑‍⬛','▶','◀','⏹','🔴']);
const names = { '✅':'Doğru','❌':'Yanlış','⏭':'Pas','🚫':'Tabu','✓':'Tamam','🥇':'1.','🥈':'2.','🥉':'3.','❤':'Beğen','🐑‍⬛':'Kara koyun','🐑':'Sürü' };
const token = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|\p{Regional_Indicator}{2}|[✓✕✎☆★♡↶▲▼⇄↑]/gu;
const key = s => s.replaceAll('\uFE0F', '');
export function isSign(s) {
  const k = key(s);
  return Object.hasOwn(guide,k) || Object.hasOwn(badges,k) || Object.hasOwn(alias,k);
}

// Eski kişisel setlerin simge alanını değiştirmeden göster. Bilinmeyen görseller
// için kutu, kişinin kendi yazdığı kısa metin için özgün metni kullan.
export function packSign(value) {
  return value && (isSign(value) || !/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F]/u.test(value)) ? value : '📦';
}

export function Sign({ code, label }) {
  const id = key(code), k = alias[id] || id;
  const badge = BADGES[badges[k]] || GAME_BADGES[badges[k]];
  const props = {
    class: ['sign', badge && 'emblem', tones[k]].filter(Boolean).join(' '), focusable:false,
    ...(label ? { role:'img', 'aria-label': t(label) } : { 'aria-hidden':'true' }),
    viewBox: badge ? '4 4 56 56' : '0 0 24 24', 'stroke-linejoin':'round', 'stroke-linecap':'round'
  };
  if (badge) return h('svg',props,badge.layers.map(({ d, fill, width, color }) =>
    h('path',{ d, fill:fill || 'none', stroke:width ? color || INK : 'none', 'stroke-width':width })));
  return h('svg',props,h('path',{ d:guide[k] || guide['📦'], fill:solid.has(k) ? 'currentColor' : 'none', stroke:'currentColor', 'stroke-width':2 }));
}

// Sözlük eşleştirmesi bittikten sonra sadece görünen metni çiz. Ham HTML üretilmez.
// Şablon parçaları htm tarafından paylaşılır; her düğüm yalnız bir kere işlenir.
const drawn = new WeakSet();
function inline(s) {
  let parts, start = 0;
  for (const m of s.matchAll(token)) {
    const code = key(m[0]);
    if (!isSign(code)) continue;
    parts ||= [];
    if (start < m.index) parts.push(s.slice(start,m.index));
    parts.push(h(Sign,{ code, label: s.trim() === m[0] ? names[code] : null }));
    start = m.index + m[0].length;
  }
  if (!parts) return s;
  if (start < s.length) parts.push(s.slice(start));
  return parts;
}

export function renderSigns(node) {
  if (typeof node === 'string') return inline(node);
  if (!node || typeof node !== 'object' || drawn.has(node)) return node;
  if (Array.isArray(node)) {
    let result = node;
    for (let i = 0; i < node.length; ++i) {
      const child = renderSigns(node[i]);
      if (child === node[i]) continue;
      if (result === node) result = node.slice();
      result[i] = child;
    }
    return result;
  }
  drawn.add(node);
  if (node.type === 'svg' || node.type === 'textarea' || node.type === 'pre' || node.type === 'code') return node;
  if (node.props?.children != null) node.props.children = renderSigns(node.props.children);
  return node;
}
