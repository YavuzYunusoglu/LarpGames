// Larp Games oyuncu rozetleri. 64 × 64 çizimler hem SVG'de hem skor kartında kullanılır.
// Mürekkep, sıcak kâğıt ve oyuncunun seçtiği üçüncü baskı rengi.
export const INK = '#160f1b';
const PAPER = '#fff3da', DYE = 'currentColor';
const RED = '#ff3942', CRIMSON = '#b91a39';
const ink = d => ({ d, fill: INK });
const paper = d => ({ d, fill: PAPER });
const dye = d => ({ d, fill: DYE });
const shape = (d, fill = PAPER, width = 3.5) => ({ d, fill, width });
const line = (d, width = 3, color = INK) => ({ d, width, color });
const circle = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const badge = (name, ...layers) => ({ name, layers });

const cap = [
  shape('M12 25C11 4 35 1 49 12L56 21 49 25 42 18 38 24Z', RED, 3),
  shape(circle(54,24,5.5), PAPER, 2.8),
  shape('M11 20Q27 12 48 18L49 26Q27 22 11 29Q7 24 11 20Z', PAPER, 3)
];
const cheeks = { d: circle(19,36,3.4)+circle(44,34,3.4), fill: '#f77d62' };
const eyes = ink(circle(24,31,2.5)+circle(39,30,2.5));
const gum = '#dc934a';
export const FESTIVE = {
  santa: badge('Noel Baba',
    shape('M11 28Q4 36 13 41Q13 52 24 52Q32 62 41 51Q53 49 51 39Q58 31 48 23Z'),
    shape('M15 24Q12 39 25 38L36 38Q52 37 45 21Z', '#ffbc89', 2.4), cheeks, eyes,
    ink('M23 41Q32 57 40 40Z'), shape('M31 36Q25 33 16 42Q24 46 32 41Q41 45 47 39Q38 32 31 36Z', PAPER,2),
    shape(circle(31,36,4.4), '#fa7659', 2), ...cap),
  uncle: badge('Noel Dayı',
    shape('M12 20Q5 34 15 39L20 51Q33 61 46 48L51 35 47 18Z', '#e89e67'),
    ink('M10 29 50 25 47 36Q38 41 33 34L30 34Q24 43 15 38ZM32 40Q26 37 22 40Q17 44 12 42Q15 54 32 46Q51 51 52 39Q47 42 43 39Q36 36 32 40'),
    paper('M18 31l7-1-6 5ZM37 29l7-1-6 5Z'), line('M30 51l6-1',2), ...cap),
  reindeer: badge('Ren Geyiği',
    line('M24 26Q15 16 17 6M16 14Q9 15 8 10M21 20 25 12M40 26Q49 16 47 6M48 14Q55 15 56 10M43 20 39 12',4),
    shape('M18 35Q7 36 5 24Q12 21 20 26Q32 17 44 26Q52 21 59 24Q57 36 46 35L48 44Q45 57 32 57Q19 57 16 44Z', gum, 3),
    ink(circle(24,35,2.8)+circle(40,35,2.8)), paper('M20 46Q32 32 44 46Q33 63 20 46'),
    shape(circle(32,43,7),RED,2.5), paper(circle(30,41,2))),
  snowman: badge('Kardan Adam',
    shape(circle(32,35,20)), ink('M9 23 18 20 16 7 42 5 44 18 53 19 53 23 10 27Z'),
    dye('M20 16 41 14 41 18 21 20Z'),eyes,
    shape('M31 34 49 37 31 40Z','#ff9336',2),
    ink(circle(23,42,1.6)+circle(28,45,1.6)+circle(34,46,1.6)+circle(40,44,1.6)),
    shape('M15 48Q34 56 48 47L51 53Q34 63 13 55Z',RED,3),line('M23 52v4m17-4v4',3,PAPER)),
  ginger: badge('Kurabiye Adam',
    shape('M21 26C3 2 60-3 43 26L55 23C67 25 56 41 44 39L49 49Q49 64 32 50Q15 64 15 49L20 39C6 41-3 23 10 23Z',gum,3),
    ink(circle(26,16,2)+circle(38,16,2)),line('M28 21q4 4 8 0M13 27l-2 6m40-6 2 6M19 47l6 4m20-4-6 4',2.6,PAPER),
    shape('M24 27l8 3 8-3v8l-8-3-8 3Z',RED,2),paper(circle(32,38,2)+circle(32,44,2))),
  elf: badge('Yılbaşı Elfi',
    shape('M14 26 4 22Q6 40 17 39Q32 65 47 39Q58 40 60 22L50 26Z','#ffc690',3),
    cheeks,eyes,line('M26 40q6 8 12-1',2.8),
    shape('M12 29Q12 11 36 5L44 9 38 12Q49 16 50 28Q32 20 12 29Z','#37d6a3',3),
    shape('M12 28 14 18 21 22 27 16 34 20 40 15 48 19 50 27Q32 23 12 28Z',RED,2.4),
    shape(circle(45,9,5),'#ffcf59',2.4))
};

export const BADGES = {
  ...FESTIVE,
  spy: badge('Casus Kim?',
    ink('M10 50 19 40 11 33 20 32 18 24 46 21 46 33 54 31 47 42 54 49Q34 66 10 50'),
    paper('M22 29 44 26 41 37 36 42 24 38Z'),
    ink('M21 29 45 25 44 30 42 31Q41 38 34 33L32 32Q29 39 23 34Z'),
    line('M25 32l3-1m9-1 3-1', 2, PAPER),
    ink('M7 27 16 22 20 11Q21 8 25 9L31 11 39 7Q42 6 43 10L48 19 57 22 55 25 10 30Z'),
    dye('M20 20 43 16 45 20 19 23Z'),
    paper('M14 36 32 41 25 44ZM48 36 30 54 36 43Z')),
  wolf: badge('Kurt Adam',
    ink('M8 10 24 18 30 14 30 17 38 13 37 18 42 17 56 9 53 30 58 38 51 37 53 44 42 49 36 57 28 57 22 49 11 44 13 37 6 38 11 30Z'),
    dye('M13 17 21 21 15 27ZM51 17 43 21 49 27ZM29 22 33 20 31 26 37 22 32 33Z'),
    paper('M14 29 27 33 26 36 20 35ZM50 29 37 33 38 36 44 35ZM13 38 24 41 29 37 26 45 32 42 38 45 35 37 40 41 51 38 39 47 35 53 29 53 25 47Z'),
    ink('M27 45Q32 43 37 45L34 49H30Z')),
  clue: badge('Tek İpucu',
    line('M32 5v3M12 12l3 3M5 31l5-1M52 12l-3 3M59 31l-5-1M51 46l-4-3M13 46l4-3',3.6),
    shape('M24 44C24 37 16 35 16 26a16 16 0 0 1 32 0C48 35 40 37 40 44L38 52 33 56H29L25 52Z'),
    dye('M39 16Q50 26 37 38L34 41H29Q41 29 39 16'),
    ink('M23 42H41L40 51 35 57H29L24 51Z'),
    line('M28 47h8',2.4,PAPER),
    line('M34 42 31 32 25 27 28 24 33 29 38 24',3.4)),
  head: badge('Alnımda Ne Var?',
    ink('M10 27Q6 8 30 7Q57 5 54 30L57 36 51 42 45 51Q32 62 19 51L13 42 7 36Z'),
    paper('M15 32H49C49 61 15 61 15 32'),
    ink(circle(24,37,3.3)+circle(39,37,3.3)+'M27 48Q30 41 38 46Z'),
    shape('M13 13 49 9 51 30 15 34Z',DYE),
    line('M27 19C27 12 39 13 37 19Q36 21 32 23',3.5,PAPER),
    paper(circle(32.5,27.5,2))),
  tabu: badge('Tabu',
    ink('M5 28C13 25 21 10 32 17C42 11 49 24 59 25C51 46 33 52 18 42Q11 39 5 28'),
    dye('M11 28Q24 16 31 21Q38 16 52 26Q39 23 32 27Q25 24 11 28M14 33Q33 41 49 32Q34 51 14 33'),
    paper('M16 30Q25 28 32 30Q42 27 48 29Q36 37 16 30'),
    shape('M27 55 29 27Q29 21 34 21Q39 21 39 27L40 42 47 47 39 56Z'),
    dye('M32 31 32 26Q34 22 36 26L36 31Z'),
    ink('M30 36 37 35 32 38Z')),
  city: badge('İsim Şehir Hayvan',
    shape('M9 43V26H19V16H27V26H33V12H37V7H40V12H44V32H49V21H55V43Q32 63 9 43Z'),
    ink('M8 43V36H16V41H21V31H29V44H37V32H44V38H55V44Q32 65 8 44M22 20H25V24H22ZM36 16H40V20H36ZM36 23H40V27H36ZM12 29H16V33H12Z'),
    line('M21 49Q32 45 44 48',2.6,PAPER)),
  agents: badge('Gölge Ajanlar',
    ink('M8 46 22 38Q13 29 17 18L14 16Q22 5 39 9L47 6 45 13Q53 15 49 26L42 38 56 46Q33 68 8 46'),
    paper('M18 43 26 39 32 44 39 39 46 42 37 53 35 47 37 44 27 44 29 47 27 53ZM21 23Q31 21 38 16L45 21 41 34 32 41 23 34Z'),
    ink('M13 23 50 22 48 27 46 27Q44 37 34 31L32 28Q26 37 19 31L17 28 14 28Z'),
    dye('M20 26 28 25 23 30H21ZM36 25H44L39 30H37Z')),
  mime: badge('Sessiz Sinema',
    shape('M14 11Q32 17 50 11L48 32Q46 48 32 55Q18 48 16 32Z'),
    dye('M32 16 48 14 45 32Q43 45 32 52L36 39 33 34 36 33Z'),
    ink('M18 30Q21 16 30 28Q23 25 18 30M46 30Q43 16 34 28Q40 25 46 30M21 33Q32 40 43 33Q33 57 21 33')),
  truth: badge('İki Doğru Bir Yalan',
    shape('M14 15 45 9 53 45 22 52Z',DYE),
    shape('M17 11 49 17 43 54 11 48Z'),
    ink('M19 21 27 26 34 27 42 24 39 36Q36 44 28 45Q19 41 18 34ZM20 16l6 1-1 4-6-1ZM35 44l5 1-1 4-5-1Z'),
    paper('M21 28 28 32 24 33ZM38 31 31 32 34 35Z'),
    dye('M21 35 35 38Q27 45 21 35')),
  fake: badge('Sahte Ressam',
    ink('M9 25Q9 14 29 12L32 7 37 8 36 12Q58 15 54 28L48 30 49 38Q43 54 33 54Q22 55 14 40L15 32Q8 32 9 25'),
    dye('M13 26Q17 14 37 16Q25 17 24 24ZM20 36H44L39 45 32 50 24 46Z'),
    paper('M18 29Q32 23 46 26L44 35 34 37 31 34 28 38 19 37ZM24 41Q30 37 32 41Q35 37 40 41Q44 44 48 40Q46 48 32 44Q17 50 15 41Q20 45 24 41'),
    ink(circle(25,33,2.7)+circle(39,31,2.7))),

  herd: badge('Sürü Psikolojisi',
    ink('M5 25Q12 22 19 26L45 26Q52 22 59 25Q57 37 47 36Q45 55 32 56Q19 55 17 36Q7 37 5 25'),
    shape('M17 26Q11 19 19 16Q18 9 27 11Q32 4 38 11Q47 9 46 17Q54 19 47 26Q44 31 38 28Q32 33 26 28Q19 32 17 26Z'),
    paper(circle(25,35,4.7)+circle(39,35,4.7)),
    ink(circle(26,36,2.4)+circle(40,36,2.4)),
    dye('M10 28 17 30 15 33ZM54 28 47 30 49 33ZM24 46Q32 39 40 46L36 51 28 51Z'),
    ink('M28 45 36 45 32 49Z')),
  fib: badge('Yalancı Ansiklopedi',
    ink('M6 24 30 31H34L58 24V47Q42 46 36 53H28Q22 46 6 47Z'),
    shape('M10 19Q23 19 32 26Q41 19 54 19V42Q42 42 32 49Q22 42 10 42Z',PAPER,3),
    dye('M13 26 27 32 28 42 13 38ZM37 38 51 32 51 38 37 42Z'),
    line('M32 31V47M15 31l10 4M49 27l-10 4',2.6),
    ink('M32 4 35 13 44 16 35 19 32 29 29 19 20 16 29 13Z'),
    paper('M32 12 35 16 32 20 29 16Z')),
  who: badge('Kim Yazdı?',
    shape('M14 52 20 38 19 27 24 31C26 14 37 9 52 8L50 20 44 24 49 24Q44 39 29 40L26 46 22 43Z'),
    ink('M14 52 21 38 45 15 29 35 24 43Z'),
    dye('M31 22 46 12 32 24ZM31 36 43 29 39 34Z'),
    line('M29 52H48M35 46H51',3.4)),
  stock: badge('Tahmin Borsası',
    ink('M7 31 22 16 31 22 41 12 34 9 53 11 53 29 50 22 32 36 23 29 11 40Z'),
    paper('M13 31 22 21 31 26 44 14 49 16 32 31 22 24Z'),
    shape('M14 40Q14 35 28 35Q42 35 42 40V50Q42 55 28 55Q14 55 14 50Z'),
    line('M15 40Q28 46 41 40M15 46Q28 52 41 46',2.7),
    shape(circle(45,40,10),DYE,3),
    paper('M45 33 50 40 45 47 40 40Z')),
  draw: badge('Çizgi Zinciri',
    line('M8 33C2 48 34 54 26 43S13 56 36 55Q44 55 49 49',3.3),
    shape('M6 25 54 11 40 46 27 35 18 42 18 32Z'),
    ink('M14 30 51 13 27 36 21 42 20 33Z'),
    dye('M21 33 45 20 26 36 21 41Z'),
    line('M28 35 50 15',2.8)),
  quip: badge('Lafı Yapıştır',
    shape('M14 34 24 30 31 51 21 55Z',DYE),
    shape('M9 28 20 24Q31 18 39 9L50 44Q34 39 25 40L14 44Q8 42 9 28'),
    ink('M10 28 20 25 25 40 12 44ZM35 14Q31 34 48 42L40 12ZM45 18 49 9 53 13ZM48 24 58 19 59 24ZM50 29 59 32 56 36Z'),
    paper('M13 31 18 29 19 32 14 34Z'),
    dye('M39 20 44 35Q38 32 39 20M25 27 34 21 36 25 26 31Z')),
  clash: badge('Kapışma Arenası',
    ink('M10 26 5 18 16 19 16 10 23 13 27 5 32 11 38 6 39 14 49 10 47 21 58 23 51 32 56 40 46 42 43 53 29 59 23 52 12 53 15 41 6 39 13 34Z'),
    shape('M19 35Q12 24 21 19L34 14Q46 12 46 27L49 33 43 43 43 49 28 54 26 47Z'),
    dye('M18 24 40 16Q45 18 44 29L35 32 25 29 22 35Z'),
    line('M21 38Q18 26 27 30L35 34M25 22l1 4M32 19l1 4M26 47l16-5',3.3),
    ink('M27 40 35 38 43 31 41 43 30 47Z')),
  wave: badge('Dalga Boyu',
    shape('M9 46V31Q10 13 32 13Q54 13 55 31V46Z'),
    ink('M14 34A18 17 0 0 1 50 34ZM10 36H54V45H10Z'),
    dye('M20 31A12 11 0 0 1 44 31Z'),
    paper('M28 35 48 17 35 36Z'+circle(32,36,5)),
    line('M15 40H21M43 40H49',2.6,PAPER),
    line('M20 9l-3-3M32 7V4M44 9l3-3M19 51h26',3.2)),
  bomb: badge('Bomba Masası',
    line('M32 21Q34 7 44 14',4.5),
    ink(circle(28,36,19)+'M24 23 28 12 40 16 37 25ZM47 3 50 10 57 8 54 15 60 19 52 20 51 28 46 22 40 25 42 17 37 12 45 11Z'),
    paper('M13 36Q14 21 29 21L26 25Q19 26 17 35ZM46 11 52 15 47 20 44 16Z'),
    dye('M23 50Q39 48 43 31Q47 50 23 50M30 16 37 18 36 20 29 18Z')),
  derby: badge('Sallama Derbisi',
    ink('M7 40 15 26 8 29Q13 17 27 15L23 10 36 13 46 7 45 19 56 35Q55 48 43 46L34 40 39 54Q24 60 13 50L22 33Z'),
    paper('M20 26Q27 15 40 18L41 13 43 23 52 36 49 41 44 42 40 37 29 32 31 42 25 49Q22 37 31 24Z'),
    ink('M35 24 42 24 40 28 37 28Z'+circle(48,37,2)+'M40 37 48 29 49 32 43 40Z'),
    dye('M12 45 21 38 17 45ZM30 19 25 29 21 31Z')),

  // Her oyunda kullanılabilen ek karakterler.
  larp: badge('Gece Maskesi',
    ink('M8 10Q32 31 56 10L53 31 55 36Q50 48 32 57Q14 48 9 36L11 31Z'),
    paper('M14 25 29 31Q20 37 14 25M50 25 35 31Q44 37 50 25M15 36Q32 46 49 36Q44 46 32 51Q20 46 15 36'),
    dye('M13 17 31 23 14 21ZM51 17 33 23 50 21ZM25 47 39 44 32 49Z')),
  fox: badge('Kızıl Tilki',
    ink('M9 10 26 18H38L55 10 52 31 58 37 47 43 32 56 17 43 6 37 12 31Z'),
    paper('M14 17 22 21 16 26ZM50 17 42 21 48 26ZM12 36Q26 35 32 46Q38 35 52 36L32 53Z'),
    dye('M16 31 26 22H38L48 31 38 30 32 41 26 30Z'),
    ink('M18 31 27 32 28 38 23 35ZM46 31 37 32 36 38 41 35ZM27 46Q32 43 37 46L32 51Z'),
    paper('M18 31 27 32 26 35 23 35ZM46 31 37 32 38 35 41 35Z')),
  owl: badge('Gece Kuşu',
    ink('M8 11 24 17Q32 13 40 17L56 11 51 24Q57 45 32 56Q7 45 13 24Z'),
    paper(circle(23,31,8.5)+circle(41,31,8.5)+'M20 42 32 47 44 42 32 52Z'),
    ink(circle(24,32,4.7)+circle(40,32,4.7)),
    dye('M15 17 29 23 31 28ZM49 17 35 23 33 28ZM28 39 32 35 36 39 32 45Z'),
    paper(circle(25,30,1.6)+circle(41,30,1.6))),
  flame: badge('Kıvılcım',
    ink('M26 5Q40 11 42 27Q46 24 45 16C66 45 42 56 32 56C12 56 7 41 15 24L19 31Q32 23 26 5'),
    paper('M32 15Q44 29 37 34L47 27Q52 43 40 49Q41 42 32 36Q32 45 25 49Q17 45 18 37Q33 27 32 15'),
    dye('M28 52 33 43 37 51Z')),
  ghost: badge('Hayalet',
    shape('M9 47Q15 43 15 28Q15 10 33 10Q51 10 51 29Q51 45 56 47L46 52 39 46 32 54 25 47 18 52Z'),
    ink('M19 25Q20 20 25 22L28 32Q19 35 19 25M45 25Q44 20 39 22L36 32Q45 35 45 25M25 36Q33 39 40 34Q34 48 25 36'),
    dye('M40 15Q49 20 47 35L44 41 51 46 46 48 41 43Q48 24 40 15')),
  robot: badge('Teneke Kafa',
    line('M32 11v9',4),
    shape(circle(32,10,4)),
    ink('M5 26H59V40H5Z'),
    shape('M19 17H45Q52 17 52 25V41L44 50H20L12 41V25Q12 17 19 17'),
    ink('M21 23H43Q48 23 48 31Q48 39 43 39H21Q16 39 16 31Q16 23 21 23M24 42H40V46H24Z'),
    dye(circle(25,31,4)+circle(39,31,4))),
  mage: badge('Büyücü',
    ink('M7 34 16 26 23 11 42 6 51 16 38 15 49 27 57 33 47 36 43 48 32 58 21 48 17 36Z'),
    paper('M18 27 26 14 38 10 31 15 25 26ZM11 32Q29 24 50 31ZM20 39 29 46 31 42 36 47 44 38 40 47 32 54 25 47Z'),
    dye('M35 19 37 22 41 23 37 24 35 27 33 24 30 23 33 22ZM21 34 29 35 27 39 23 38ZM43 34 35 35 37 39 41 38Z')),
  count: badge('Kont',
    ink('M12 25Q13 7 32 8Q51 7 52 25L46 33 59 28 48 47 32 57 16 47 5 28 18 33Z'),
    paper('M17 24Q20 14 32 23Q44 14 47 24L43 39 32 48 21 39Z'),
    ink('M20 26 30 30 25 32ZM44 26 34 30 39 32ZM23 35Q32 38 41 35Q33 51 23 35'),
    paper('M26 35 30 36 28 40ZM38 35 34 36 36 40Z'),
    dye('M17 37 26 48 19 45ZM47 37 38 48 45 45Z')),
  outlaw: badge('Kanun Kaçağı',
    ink('M5 19Q10 24 17 23L22 10 32 13 42 10 47 23Q54 24 59 19Q58 30 47 32L45 42 32 56 19 42 17 32Q6 30 5 19'),
    paper('M22 20 32 23 42 20 43 24 32 27 21 24ZM20 31 30 33 28 36H24ZM44 31 34 33 36 36H40ZM20 43 32 37 44 43 32 52Z'),
    dye('M13 26 32 29 51 26 44 29 20 29ZM26 44 32 41 38 44 32 47Z')),
  rocket: badge('Yıldız Gezgini',
    ink('M10 31 22 22 35 22 42 34 42 45 31 55 28 43 20 36Z'),
    shape('M17 33Q27 12 53 10Q53 33 31 46Z'),
    ink(circle(39,24,6.5)+'M16 37 26 47 18 49 11 53Z'),
    dye(circle(39,24,3.5)+'M24 35 32 42 42 33 32 37Z'),
    line('M18 43l-5 6M11 37l-4 4M26 52l-3 4',2.7,PAPER)),
};

// Trame dokusunun konumu her rozette aynı; küçük boyutta da net bir dış hat kalır.
const disc = dye(circle(32, 32, 32));
const shade = { fill: '#17091d36', d: 'M2 43Q34 62 62 21A32 32 0 0 1 2 43' };
const print = { fill: '#fff4d946', d: [
  [9,21],[13,17],[17,13],[21,9],[25,5],[13,25],[17,21],[21,17],[25,13],[29,9],[17,29],[21,25],[25,21],[29,17],[33,13],
].map(([x,y]) => circle(x, y, 1.6)).join('') };

// Süsler 64 birimlik rozete göre hizalanır. Menü, oyuncu ve skor kartı aynı çizimleri kullanır.
export const TRIMS = {
  hat: { name:'Noel şapkası', box:'7 -12 52 34', layers:[
    shape('M12 12Q19-10 39-9C48-9 51-1 52 5L46 7 41 3 43 12Z',RED,2.5),
    {fill:CRIMSON,d:'M17 9Q34 6 40-5Q40 1 48 4L50 7 43 7 40 4 42 11Z'},
    shape(circle(51,6,5),PAPER,2.4),
    shape('M12 10Q24 2 41 4Q46 6 44 14Q28 11 14 19Q8 18 12 10Z',PAPER,2.5),
    line('M23 3q3-4 8-5',1.9,'#ff9c70'),
  ]},
  antlers: { name:'Geyik boynuzu', box:'-2 -12 68 35', layers:[
    ...[6.6,3.1].map(w => line('M18 19Q6 8 7-8M9 4Q3 4 2-1M14 12Q19 7 18 1M46 19Q58 8 57-8M55 4Q61 4 62-1M50 12Q45 7 46 1',w,w>4 ? INK : '#ffce78')),
  ]},
  holly: { name:'Çobanpüskülü', box:'30 -7 40 34', layers:[
    shape('M49 14Q37 14 33 6L38 5 35-4 44 0 47-4Q53 5 49 14M50 13Q54 1 62 2L61 6 68 9 61 14 63 18Q54 20 50 13Z','#11b67e',2.1),
    line('M48 12 42 5M53 12l6-2',1.7,'#91efaa'),
    shape(circle(44,14,4.5),RED,2),shape(circle(52,13,4.4),RED,2),shape(circle(49,20,4.6),CRIMSON,2),
    paper(circle(43,13,1.5)+circle(51,12,1.35)+circle(48,19,1.35)),
  ]},
  bow: { name:'Kırmızı fiyonk', box:'11 41 42 31', layers:[
    shape('M32 53 24 68 21 63 15 64 24 53 40 52 49 64 43 63 40 68Z',CRIMSON,2.2),
    shape('M32 51C13 35 10 50 15 58Q18 62 32 55Q46 62 49 58C54 50 51 35 32 51Z',RED,2.4),
    line('M21 51l7 2m8 0 7-2',2.3,CRIMSON),shape(circle(32,53,5),'#ffc33c',2.3),paper(circle(31,52,1.7)),
  ]},
  crown: { name:'Altın taç', box:'12 -11 39 32', layers:[
    shape('M20 17 15 0 25 5 30-8 38 3 47-4 46 13Z','#ffd45a',2.5),
    {fill:'#ef8e2d',d:'M21 13 24 9 28 6 33-1 37 8 43 4 44 12Z'},
    line('M21 12 44 9',2.2),line('M23 14 42 11.5',1.6,PAPER),
    shape('M29 5 31 1 35 4 33 8Z',RED,1.4),
    ...[[15,0],[30,-8],[47,-4]].map(([x,y]) => shape(circle(x,y,2.4),'#ffe77c',1.6)),
  ]},
};

export const badgeLayers = (id, trim) => [disc, shade, print, ...BADGES[id].layers, ...(TRIMS[trim]?.layers || [])];

export function drawBadge(ctx, av, cx, cy, size, showTrim = true) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 64, size / 64);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const { d, fill, width, color } of badgeLayers(av.e, showTrim && av.trim)) {
    const path = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill === DYE ? av.c : fill;
      ctx.fill(path);
    }
    if (width) {
      ctx.strokeStyle = color || INK;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  ctx.restore();
}
