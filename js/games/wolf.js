// KURT ADAM — Köy, kurtlar ve yalnız roller. Gece herkes telefonundan gizlice hareket eder, gündüz köy linç oylaması yapar.
import { html, useState } from '../lib.js';
import { shuffle, pick, halfStep } from '../core/util.js';
import { Timer, Reveal, PlayerGrid, Banner } from '../ui.js';
import { isAdmin, timerFor, expired, names, restart } from './common.js';

// w: denge ağırlığı (+ köy lehine, − kötüler lehine)
export const ROLES = {
  koylu: { name: 'Köylü', icon: '🧑‍🌾', team: 'koy', w: 1, desc: 'Özel bir gücün yok. Dinle, sorgula, kurtları bul ve linç et.' },
  kahin: { name: 'Kâhin', icon: '🔮', team: 'koy', w: 7, desc: 'Her gece bir kişiyi seçer, onun kim olduğunu öğrenirsin. Bilgini akıllıca paylaş — kurtlar seni hedef alır.' },
  koruyucu: { name: 'Koruyucu', icon: '🛡️', team: 'koy', w: 3, desc: 'Her gece bir kişiyi seçip o gece gelecek saldırılara karşı korursun.' },
  cadi: { name: 'Cadı', icon: '🧪', team: 'koy', w: 4, desc: 'Bir hayat iksirin, bir de ölüm iksirin var (her biri oyunda bir kez). Gece kurtların kimi seçtiğini görürsün; onu kurtarabilir ya da birini zehirleyebilirsin.' },
  avci: { name: 'Avcı', icon: '🏹', team: 'koy', w: 3, desc: 'Öldüğün an (gece ya da linç) son okunu atıp istediğin birini yanında götürürsün.' },
  bilge: { name: 'Yaşlı Bilge', icon: '🧓', team: 'koy', w: 3, desc: 'Kurtların İLK saldırısından sağ çıkarsın. İkinci saldırı seni öldürür.' },
  deli: { name: 'Köy Delisi', icon: '🤡', team: 'koy', w: 2, desc: 'Linç edilirsen rolün açılır ve ölmezsin — ama o andan sonra oy kullanamazsın.' },
  cirak: { name: 'Kâhin Çırağı', icon: '📜', team: 'koy', w: 4, desc: 'Kâhin ölürse onun gücü sana geçer ve yeni Kâhin olursun.' },
  copcatan: { name: 'Çöpçatan', icon: '💘', team: 'koy', w: -2, desc: 'İlk gece iki kişiyi birbirine âşık edersin. Âşıklardan biri ölürse diğeri de kederden ölür. İki âşık sona kalırsa (taraflarına bakılmaksızın) birlikte kazanırlar.' },
  lanetli: { name: 'Lanetli', icon: '🌒', team: 'koy', w: -3, desc: 'Köylü olarak başlarsın. Kurtlar sana saldırırsa ölmezsin; kurt adama dönüşüp onlara katılırsın.' },
  dedektif: { name: 'Dedektif', icon: '🕵️', team: 'koy', w: 5, desc: 'Her gece iki kişi seçersin; ikisinin AYNI tarafta mı FARKLI tarafta mı olduğunu öğrenirsin.' },
  aurakahin: { name: 'Aura Kâhini', icon: '✨', team: 'koy', w: 4, desc: 'Her gece bir kişinin ÖZEL bir rolü olup olmadığını öğrenirsin (sıradan köylü ve düz kurt “sıradan” görünür).' },
  medyum: { name: 'Medyum', icon: '🕯️', team: 'koy', w: 3, desc: 'Her gece ölülerden biriyle konuşur, onun gerçek rolünü öğrenirsin (roller gizli oynanıyorsa çok değerli).' },
  papaz: { name: 'Papaz', icon: '✝️', team: 'koy', w: 3, desc: 'Oyunda BİR kez gece birine kutsal su dökersin: kurtsa ölür. Kurt değilse kutsal su sana çarpar ve SEN ölürsün.' },
  gozcu: { name: 'Gözcü', icon: '👀', team: 'koy', w: 3, desc: 'Her gece bir kişinin evini gözetlersin; o gece onu kimlerin ziyaret ettiğini (kurtlar dahil) öğrenirsin.' },
  fedai: { name: 'Fedai', icon: '🦺', team: 'koy', w: 3, desc: 'Her gece birini korursun. O kişiye saldırı gelirse ölen sen olursun, o kurtulur.' },
  sovalye: { name: 'Paslı Kılıçlı Şövalye', icon: '⚔️', team: 'koy', w: 2, desc: 'Kurtlar seni öldürürse paslı kılıcın birini yaralar: ertesi gece kurtlardan biri tetanozdan ölür.' },
  saglam: { name: 'Sağlam Adam', icon: '💪', team: 'koy', w: 2, desc: 'Kurtların saldırısından o gece ölmezsin; yaralı olarak bir gün daha yaşar, gün sonunda ölürsün. Son sözlerin önemli!' },
  mason: { name: 'Mason Kardeş', icon: '🤝', team: 'koy', w: 2, desc: 'Diğer Mason kardeşlerini bilirsin ve onlar da seni. Birbirinize güvenebilirsiniz (en az 2 tane koyun).' },
  prens: { name: 'Prens', icon: '🤴', team: 'koy', w: 3, desc: 'Linç edilirsen kimliğin açılır ve kurtulursun (bir kez). Oy hakkın devam eder.' },
  likantrop: { name: 'Likantrop', icon: '🌕', team: 'koy', w: -1, desc: 'Köylüsün ama kurt kanı taşırsın: Kâhin sana bakarsa KURT görür. Masumluğunu başka yoldan kanıtlaman gerek.' },
  ayici: { name: 'Ayı Terbiyecisi', icon: '🐻', team: 'koy', w: 3, desc: 'Her sabah, oturma sırasında sağında ya da solunda (hayattaki en yakın komşular) bir kurt varsa ayın herkesin önünde hırlar.' },
  buyucu: { name: 'Büyücü', icon: '🪄', team: 'koy', w: 3, desc: 'Her gece birini büyüyle susturursun: ertesi gün o kişi oy kullanamaz (ve konuşmaması gerekir). Aynı kişiyi üst üste seçemezsin.' },
  vahsi: { name: 'Yabani Çocuk', icon: '🧒', team: 'koy', w: -1, desc: 'İlk gece kendine bir rol modeli seçersin. O kişi ölürse yıkılırsın ve KURT ADAMA dönüşürsün.' },
  taklitci: { name: 'Taklitçi', icon: '🎭', team: 'koy', w: 0, desc: 'İlk gece birini seçersin. O kişi öldüğünde onun rolünü (ve tarafını!) devralırsın. O zamana kadar köylüsün.' },
  kurt: { name: 'Kurt Adam', icon: '🐺', team: 'kurt', w: -6, desc: 'Her gece diğer kurtlarla birlikte bir kurban seçersin. Gündüz köylü taklidi yap.' },
  alfa: { name: 'Alfa Kurt', icon: '👑', team: 'kurt', w: -9, desc: 'Kurt adamsın. Oyunda BİR kez, kurbanı öldürmek yerine kurt adama dönüştürebilirsin.' },
  kurtkahin: { name: 'Kurt Kâhin', icon: '👁️', team: 'kurt', w: -7, desc: 'Kurtlarla birlikte avlanırsın; ayrıca her gece bir kişinin Kâhin olup olmadığını öğrenirsin.' },
  yavru: { name: 'Kurt Yavrusu', icon: '🐶', team: 'kurt', w: -8, desc: 'Kurtlarla avlanırsın. Ölürsen sürü öfkelenir: ertesi gece kurtlar İKİ kurban seçer.' },
  hain: { name: 'Hain', icon: '🐍', team: 'kurt', minion: true, w: -4, desc: 'Kurtların tarafındasın ve kim olduklarını bilirsin, ama onlar seni tanımaz. Kurt sayılmazsın (Kâhin “kurt değil” görür). Kurtlar kazanırsa sen de kazanırsın.' },
  katil: { name: 'Seri Katil', icon: '🔪', team: 'katil', w: -8, desc: 'Her gece birini öldürürsün. Kurtlar seni öldüremez. Herkesi alt edip sona kalırsan tek başına kazanırsın.' },
  kundakci: { name: 'Kundakçı', icon: '🔥', team: 'kundakci', w: -7, desc: 'Her gece ya birinin evine gizlice benzin dökersin ya da ateşi yakarsın: ateşlediğin gece benzin döktüğün herkes yanar. Sona kalırsan tek başına kazanırsın.' },
  soytari: { name: 'Soytarı', icon: '🃏', team: 'soytari', w: -2, desc: 'Tek amacın gündüz LİNÇ edilmek! Linç edilirsen oyun biter ve tek başına kazanırsın.' },
};
const ORDER = Object.keys(ROLES);
// mantığı tek kişiye göre yazılmış roller: fazladan konursa ikincisi çalışmaz
const SINGLE = ['cadi', 'bilge', 'copcatan', 'saglam', 'ayici', 'buyucu', 'alfa'];
const TEAM_NAME = { koy: 'Köy', kurt: 'Kurtlar', katil: 'Seri Katil', kundakci: 'Kundakçı', soytari: 'Soytarı', asik: 'Âşıklar' };
// kurt sürüsünden mi (Hain kurtların tarafında ama sürüden değil)
export const teamOfRole = (r) => (ROLES[r] || {}).team;
const isWolf = (r) => ROLES[r].team === 'kurt' && !ROLES[r].minion;
const SOLO_KILLERS = ['katil', 'kundakci'];
// geceleyin birini hedef alan (ziyaret eden) roller — Gözcü bunları görür
const VISITORS = ['kahin', 'koruyucu', 'fedai', 'katil', 'kurtkahin', 'dedektif', 'aurakahin', 'papaz', 'kundakci', 'buyucu', 'copcatan', 'vahsi', 'taklitci', 'gozcu'];

// ---------- oyuncu sayısına göre hazır setler ----------
function wolvesFor(n) {
  return n <= 6 ? 1 : n <= 9 ? 2 : n <= 13 ? 3 : n <= 17 ? 4 : 5;
}
// [rol, en az oyuncu, adet] — sırayla, yer kaldıkça eklenir
const PLANS = {
  klasik: [['kahin', 4], ['koruyucu', 6], ['avci', 9]],
  dengeli: [['kahin', 4], ['koruyucu', 6], ['avci', 7], ['cadi', 8], ['copcatan', 9], ['bilge', 10], ['deli', 11], ['kurtkahin', 12], ['cirak', 13], ['soytari', 14],
    ['lanetli', 15], ['alfa', 16], ['dedektif', 17], ['mason', 18, 2], ['ayici', 19], ['prens', 20], ['yavru', 21], ['medyum', 22], ['hain', 23], ['gozcu', 24]],
  kaos: [['kahin', 4], ['soytari', 5], ['cadi', 6], ['koruyucu', 7], ['katil', 8], ['avci', 8], ['copcatan', 9], ['lanetli', 9], ['alfa', 10], ['deli', 10], ['bilge', 11],
    ['kurtkahin', 12], ['cirak', 12], ['hain', 13], ['taklitci', 13], ['kundakci', 14], ['buyucu', 15], ['papaz', 16], ['sovalye', 17], ['likantrop', 18], ['fedai', 19],
    ['yavru', 20], ['vahsi', 21], ['saglam', 22], ['gozcu', 23]],
  // yeni roller ağırlıklı: bilgi rolleri, dönüşenler, Hain ve Kundakçı
  yeni: [['dedektif', 5], ['fedai', 6], ['hain', 7], ['ayici', 8], ['vahsi', 9], ['yavru', 10], ['aurakahin', 10], ['prens', 11], ['mason', 12, 2], ['buyucu', 13],
    ['kundakci', 14], ['gozcu', 14], ['taklitci', 15], ['likantrop', 16], ['papaz', 17], ['sovalye', 18], ['saglam', 19], ['medyum', 20], ['kahin', 21], ['cadi', 22]],
};
export function suggest(n, kind = 'dengeli') {
  const c = Object.fromEntries(ORDER.map((k) => [k, 0]));
  let w = wolvesFor(n); // düz kurt sayısı (kurt rolleri ve yalnız katiller bundan düşer)
  let used = 0;
  for (const [k, min, cnt = 1] of PLANS[kind] || PLANS.dengeli) {
    if (n < min) continue;
    let nw = w;
    if (isWolf(k)) nw = Math.max(0, w - cnt);
    else if (SOLO_KILLERS.includes(k)) nw = Math.max(1, w - 1);
    if (used + cnt + nw > n) continue; // yer yoksa bu rolü atla
    c[k] += cnt;
    used += cnt;
    w = nw;
  }
  c.kurt += w;
  used += w;
  c.koylu += Math.max(0, n - used);
  return c;
}
const total = (c) => ORDER.reduce((a, k) => a + (+c[k] || 0), 0);
const balance = (c) => ORDER.reduce((a, k) => a + (+c[k] || 0) * ROLES[k].w, 0);
const evilCount = (c) => ORDER.filter((k) => ROLES[k].team !== 'koy').reduce((a, k) => a + (+c[k] || 0), 0);

// ---------- ayarlar: rol düzenleyici ----------
function RoleEditor({ settings, onChange, nPlayers }) {
  const n = Math.max(nPlayers || 0, 0);
  const c = { ...Object.fromEntries(ORDER.map((k) => [k, 0])), ...(settings.counts || {}) };
  const t = total(c);
  const b = balance(c);
  const set = (k, d) => onChange({ counts: { ...c, [k]: Math.max(0, (+c[k] || 0) + d) } });
  const preset = (kind) => onChange({ counts: suggest(Math.max(n, 5), kind) });
  return html`<div class="role-editor">
    <div class="row gap-s wrap">
      <small class="muted">${n} oyuncu için öneri:</small>
      <button class="btn xs ghost" onClick=${() => preset('klasik')}>Klasik</button>
      <button class="btn xs ghost" onClick=${() => preset('dengeli')}>Dengeli</button>
      <button class="btn xs ghost" onClick=${() => preset('kaos')}>Kaos</button>
      <button class="btn xs ghost" onClick=${() => preset('yeni')}>Yeni roller</button>
      <button class="btn xs ghost" onClick=${() => onChange({ counts: { ...Object.fromEntries(ORDER.map((k) => [k, 0])), koylu: Math.max(n - 1, 0), kurt: 1 } })}>Sıfırla</button>
    </div>
    <div class=${`role-sum ${t === n ? 'ok' : 'bad'}`}>
      Toplam rol: <b>${t}</b> / ${n} oyuncu ${t !== n ? `— ${t < n ? `${n - t} rol eksik` : `${t - n} rol fazla`}` : '✓'}
      <span class="bal">Denge: <b>${b > 0 ? '+' : ''}${b}</b> ${b > 4 ? '(köy lehine)' : b < -4 ? '(kötüler lehine)' : '(dengeli)'}</span>
    </div>
    ${['koy', 'kurt', 'katil', 'kundakci', 'soytari'].map((team) => html`<div class="role-team"><small class="muted">${TEAM_NAME[team]}</small>
      ${ORDER.filter((k) => ROLES[k].team === team).map((k) => html`<div class="role-row">
        <span class="ri">${ROLES[k].icon}</span><span class="rn" title=${ROLES[k].desc}>${ROLES[k].name}<small class="muted"> ${ROLES[k].w > 0 ? '+' : ''}${ROLES[k].w}</small></span>
        <div class="stepper sm"><button aria-label=${ROLES[k].name + " sayısını azalt"} onClick=${() => set(k, -1)}>−</button><b>${c[k] || 0}</b><button aria-label=${ROLES[k].name + " sayısını artır"} disabled=${SINGLE.includes(k) && c[k] >= 1} onClick=${() => set(k, 1)}>+</button></div>
      </div>`)}</div>`)}
    <small class="muted">Denge puanı köy rolleri için artı, kötüler için eksidir; −4 ile +4 arası genelde adil bir oyundur. Rol açıklamaları için ismin üzerine gel ya da “Kurallar”a bak.</small>
  </div>`;
}

// ---------- oyun mantığı ----------
function alive(st) {
  return st.players.filter((p) => st.alive[p]);
}
function addLog(st, pid, text) {
  (st.logs[pid] = st.logs[pid] || []).push({ day: st.day, text });
}
function seerSees(st, t) {
  let r = st.roles[t];
  if (r === 'likantrop') r = 'kurt'; // likantrop kâhine kurt görünür
  if (st.s.seerMode === 'rol') return `${ROLES[r].icon} ${ROLES[r].name}`;
  return isWolf(r) ? '🐺 KURT' : '✅ Kurt değil';
}
const sideOf = (st, p) => ROLES[st.roles[p]].team;
const isSpecial = (r) => !['koylu', 'kurt'].includes(r);
// gündüz oy kullanabilir mi (Köy Delisi açığa çıktıysa ya da Büyücü susturduysa hayır)
const canVote = (st, p) => !!st.alive[p] && !st.deliOut[p] && st.silenced !== p;

function startNight(st) {
  st.phase = 'night';
  st.na = {};
  st.witch = null;
  st.timer = null;
  st.silenced = null;
  // Kurt Yavrusu öldüyse bu gece iki kurban
  st.rageNight = !!st.rage;
  st.rage = false;
  st.hunted = null; // dünkü ok haberi yeni günde tekrar etmesin
  st.timeUp = false;
}

function wolfTarget(st, key = 't1') {
  const votes = alive(st).filter((p) => isWolf(st.roles[p])).map((p) => st.na[p] && st.na[p][key]).filter(Boolean);
  if (!votes.length) return null;
  const cnt = {};
  votes.forEach((v) => (cnt[v] = (cnt[v] || 0) + 1));
  const max = Math.max(...Object.values(cnt));
  const top = Object.keys(cnt).filter((k) => cnt[k] === max);
  return top.length === 1 ? top[0] : votes.find((v) => top.includes(v)); // eşitlikte ilk oy
}
const noKillTonight = (st) => st.day === 0 && !st.s.firstNightKill;

function nightDone(st) {
  if (!alive(st).every((p) => st.na[p])) return;
  // cadı adımı
  const w = alive(st).find((p) => st.roles[p] === 'cadi');
  if (w && (st.potions.heal || st.potions.kill) && !st.witch) {
    st.witch = { pid: w, target: noKillTonight(st) ? null : wolfTarget(st), done: false };
    st.phase = 'witch';
    return;
  }
  resolveNight(st);
}

function resolveNight(st) {
  const N = st.names;
  const deaths = [];
  const notes = []; // sabah herkese okunan olaylar
  const A0 = alive(st);
  const acted = (role) => A0.filter((p) => st.roles[p] === role && st.na[p]);
  // paslı kılıç: dün gece şövalyeyi öldüren sürüden biri tetanozdan ölür
  if (st.rusty) {
    st.rusty = false;
    const ws = A0.filter((p) => isWolf(st.roles[p]));
    if (ws.length) {
      deaths.push(pick(ws));
      notes.push('⚔️ Şövalyenin paslı kılıcı işini gördü: bir kurt tetanozdan öldü.');
    }
  }
  // korumalar
  st.lastGuardBy = st.lastGuardBy || {};
  const guarded = [];
  for (const g of acted('koruyucu')) if (st.na[g].t1) {
    guarded.push(st.na[g].t1);
    st.lastGuardBy[g] = st.na[g].t1;
  }
  const bodyguards = acted('fedai').filter((g) => st.na[g].t1).map((g) => ({ by: g, t: st.na[g].t1 }));
  // çöpçatan (ilk gece)
  const cupid = A0.find((p) => st.roles[p] === 'copcatan');
  if (st.day === 0 && cupid && st.na[cupid] && st.alive[st.na[cupid].t1] && st.alive[st.na[cupid].t2]) {
    st.lovers = [st.na[cupid].t1, st.na[cupid].t2];
    st.lovers.forEach((p, i) => addLog(st, p, `💘 Âşık oldun! Sevgilin: ${N[st.lovers[1 - i]]}. Biriniz ölürse diğeri de ölür.`));
    addLog(st, cupid, `💘 ${N[st.lovers[0]]} ve ${N[st.lovers[1]]} artık âşık.`);
  }
  // rol modelleri (ilk gece)
  if (st.day === 0) {
    st.models = st.models || {};
    for (const p of [...acted('vahsi'), ...acted('taklitci')]) if (st.na[p].t1) {
      st.models[p] = st.na[p].t1;
      addLog(st, p, st.roles[p] === 'vahsi' ? `🧒 Rol modelin: ${N[st.na[p].t1]}. O ölürse kurda dönüşeceksin.` : `🎭 ${N[st.na[p].t1]} kişisini taklit edeceksin. O ölünce rolünü devralacaksın.`);
    }
  }
  // bilgi rolleri (gecenin başındaki rollere göre)
  const g = st.day + 1;
  for (const p of A0) {
    const a = st.na[p];
    if (!a) continue;
    const r = st.roles[p];
    if (r === 'kahin' && a.t1) addLog(st, p, `🔮 Gece ${g}: ${N[a.t1]} → ${seerSees(st, a.t1)}`);
    if (r === 'kurtkahin' && a.check) addLog(st, p, `👁️ Gece ${g}: ${N[a.check]} ${st.roles[a.check] === 'kahin' ? 'KÂHİN!' : 'Kâhin değil.'}`);
    if (r === 'dedektif' && a.t1 && a.t2) addLog(st, p, `🕵️ Gece ${g}: ${N[a.t1]} ve ${N[a.t2]} → ${sideOf(st, a.t1) === sideOf(st, a.t2) ? 'AYNI taraftalar' : 'FARKLI taraftalar'}`);
    if (r === 'aurakahin' && a.t1) addLog(st, p, `✨ Gece ${g}: ${N[a.t1]} → ${isSpecial(st.roles[a.t1]) ? 'ÖZEL bir rolü var' : 'sıradan (köylü ya da düz kurt)'}`);
    if (r === 'medyum' && a.dead) addLog(st, p, `🕯️ Gece ${g}: ${N[a.dead]} ruhu fısıldadı → ${ROLES[st.roles[a.dead]].icon} ${ROLES[st.roles[a.dead]].name}`);
  }
  // gözcü: hedefi ziyaret edenler
  for (const p of acted('gozcu')) {
    const t = st.na[p].t1;
    if (!t) continue;
    const vis = A0.filter((x) => {
      if (x === p || !st.na[x]) return false;
      const a = st.na[x];
      if (isWolf(st.roles[x])) return !noKillTonight(st) && (a.t1 === t || a.t2 === t);
      if (!VISITORS.includes(st.roles[x])) return false;
      if (st.roles[x] === 'papaz' && !a.holy) return false;
      return a.t1 === t || a.t2 === t || a.check === t;
    });
    addLog(st, p, `👀 Gece ${g}: ${N[t]} kişisini ziyaret edenler → ${vis.length ? vis.map((x) => N[x]).join(', ') : 'kimse gelmedi'}`);
  }
  // büyücü: ertesi gün susturulan
  for (const p of acted('buyucu')) if (st.na[p].t1) {
    st.silencedNext = st.na[p].t1;
    st.lastSilenced = st.na[p].t1;
    addLog(st, p, `🪄 ${N[st.na[p].t1]} yarın oy kullanamayacak.`);
  }

  const healed = st.witch && st.witch.heal && st.witch.target;
  // korunma: koruyucu/iksir kurtarır; fedai kendini feda eder
  const shielded = (t) => {
    if (guarded.includes(t) || t === healed) return true;
    const bg = bodyguards.find((b) => b.t === t && st.alive[b.by] && !deaths.includes(b.by));
    if (bg) {
      deaths.push(bg.by);
      addLog(st, bg.by, `🦺 ${N[t]} için kendini feda ettin.`);
      return true;
    }
    return false;
  };
  // kurt saldırısı (Kurt Yavrusu öldüyse iki kurban)
  const targets = [];
  if (!noKillTonight(st)) {
    const t1 = wolfTarget(st, 't1');
    if (t1) targets.push(t1);
    if (st.rageNight) {
      const t2 = wolfTarget(st, 't2');
      if (t2 && t2 !== t1) targets.push(t2);
    }
  }
  const alfa = A0.find((p) => st.roles[p] === 'alfa' && st.na[p] && st.na[p].convert);
  targets.forEach((wt, i) => {
    if (!st.alive[wt] || deaths.includes(wt)) return;
    const r = st.roles[wt];
    if (r === 'katil') return; // kurtlar seri katili öldüremez
    if (shielded(wt)) return;
    if (i === 0 && alfa && !st.alfaUsed && !isWolf(r)) {
      st.alfaUsed = true;
      addLog(st, wt, '🌕 Alfa Kurt seni ısırdı — artık bir KURT ADAMSIN! Kurtlarla birlikte avlan.');
      addLog(st, alfa, `👑 ${N[wt]} dönüştürüldü.`);
      st.converted.push(wt);
      st.roles[wt] = 'kurt';
    } else if (r === 'lanetli') {
      st.roles[wt] = 'kurt';
      addLog(st, wt, '🌒 Kurtlar sana saldırdı ama ölmedin — lanet tuttu, artık bir KURT ADAMSIN!');
      st.converted.push(wt);
    } else if (r === 'bilge' && !st.bilgeHit) {
      st.bilgeHit = true;
      addLog(st, wt, '🧓 Kurtlar saldırdı ama yaşlı bilge kolay pes etmez — sağ kaldın. Bir dahakine şansın yok.');
    } else if (r === 'saglam' && st.toughDying !== wt) {
      st.toughDying = wt;
      addLog(st, wt, '💪 Kurtlar saldırdı! Ağır yaralısın ama ayaktasın: bugün son kez konuşabilirsin, gün sonunda öleceksin.');
    } else {
      if (r === 'sovalye') st.rusty = true;
      deaths.push(wt);
    }
  });
  // seri katil
  for (const k of acted('katil')) {
    const t = st.na[k].t1;
    if (t && st.alive[t] && !deaths.includes(t) && !shielded(t)) deaths.push(t);
  }
  // papaz: kutsal su (bir kez)
  for (const p of acted('papaz')) {
    const a = st.na[p];
    if (!a.holy || !a.t1) continue;
    st.priestUsed[p] = true;
    if (isWolf(st.roles[a.t1])) {
      if (!deaths.includes(a.t1)) deaths.push(a.t1);
      addLog(st, p, `✝️ Kutsal su ${N[a.t1]} kişisini yaktı — o bir kurttu!`);
      notes.push('✝️ Gece kutsal su bir kurdu yaktı.');
    } else {
      if (!deaths.includes(p)) deaths.push(p);
      addLog(st, p, `✝️ ${N[a.t1]} kurt değildi… kutsal su sana çarptı.`);
    }
  }
  // kundakçı: benzin dök ya da yak
  for (const p of acted('kundakci')) {
    const a = st.na[p];
    if (a.ignite) {
      const burn = st.doused.filter((x) => st.alive[x] && !deaths.includes(x));
      burn.forEach((x) => deaths.push(x));
      st.doused = [];
      if (burn.length) notes.push(`🔥 Gece ${burn.length} ev alevler içinde kaldı!`);
      addLog(st, p, `🔥 Ateşi yaktın: ${burn.map((x) => N[x]).join(', ') || 'kimse'} yandı.`);
    } else if (a.t1) {
      if (!st.doused.includes(a.t1)) st.doused.push(a.t1);
      addLog(st, p, `🛢️ ${N[a.t1]} kişisinin evine benzin döktün.`);
    }
  }
  // cadı zehri
  if (st.witch && st.witch.kill && st.alive[st.witch.kill] && !deaths.includes(st.witch.kill)) deaths.push(st.witch.kill);
  st.lastGuard = guarded[0] || null;
  st.dawn = { day: st.day + 1, deaths: [], notes };
  applyDeaths(st, deaths, 'night');
  // ayı terbiyecisi: komşularından biri kurtsa ayı hırlar (herkes duyar)
  const tamer = alive(st).find((p) => st.roles[p] === 'ayici');
  if (tamer) {
    const A = alive(st);
    const i = A.indexOf(tamer);
    const nb = A.length > 1 ? [A[(i - 1 + A.length) % A.length], A[(i + 1) % A.length]] : [];
    st.dawn.notes.push(nb.some((p) => isWolf(st.roles[p]) || st.roles[p] === 'likantrop') ? `🐻 ${N[tamer]} kişisinin ayısı HIRLIYOR! Komşularından biri kurt.` : `🐻 ${N[tamer]} kişisinin ayısı sakin.`);
  }
  if (st.silencedNext && st.alive[st.silencedNext]) st.dawn.notes.push(`🪄 ${N[st.silencedNext]} büyüyle susturuldu: bugün oy kullanamaz.`);
  st.day++;
  st.phase = 'dawn';
  afterDeaths(st);
}

// Oyundan eksilen (ölen ya da odadan çıkan) kişinin rolüne bağlı devirler
function succeed(st, p) {
  if (st.roles[p] === 'kahin') {
    const c = alive(st).find((x) => st.roles[x] === 'cirak');
    if (c) {
      st.roles[c] = 'kahin';
      addLog(st, c, '📜 Kâhin artık yok — YENİ KÂHİN sensin. Her gece bir kişinin kim olduğunu öğreneceksin.');
    }
  }
  // rol modeli gitti: yabani çocuk kurda dönüşür, taklitçi rolünü devralır
  for (const [w, m] of Object.entries(st.models || {})) {
    if (m !== p || !st.alive[w]) continue;
    delete st.models[w];
    if (st.roles[w] === 'vahsi') {
      st.roles[w] = 'kurt';
      st.converted.push(w);
      addLog(st, w, `🧒 Rol modelin ${st.names[p]} artık yok… Öfkeyle KURT ADAMA dönüştün! Sürüne katıl.`);
    } else if (st.roles[w] === 'taklitci') {
      const nr = st.roles[p];
      st.roles[w] = nr;
      st.converted.push(w);
      addLog(st, w, `🎭 ${st.names[p]} artık yok — sen ${ROLES[nr].icon} ${ROLES[nr].name} oldun! (${TEAM_NAME[ROLES[nr].team]})`);
    }
  }
}

function applyDeaths(st, list, cause) {
  const queue = [...list];
  while (queue.length) {
    const p = queue.shift();
    if (!st.alive[p]) continue;
    st.alive[p] = false;
    const rec = { pid: p, cause, role: st.roles[p] };
    st.dawn.deaths.push(rec);
    st.graveyard.push({ ...rec, day: st.day });
    if (st.roles[p] === 'avci') st.hunterQueue.push(p);
    if (st.roles[p] === 'yavru') st.rage = true;
    succeed(st, p);
    if (st.lovers && st.lovers.includes(p)) {
      const other = st.lovers.find((x) => x !== p);
      if (st.alive[other]) queue.push(other);
    }
    if (st.mayor === p) st.mayor = null;
  }
}

function afterDeaths(st) {
  if (checkWin(st)) return;
  if (st.hunterQueue.length) {
    st.hunter = st.hunterQueue[0];
    st.returnTo = st.phase;
    st.phase = 'hunter';
  }
}

function checkWin(st) {
  if (st.winner) return true;
  const A = alive(st);
  const wolves = A.filter((p) => isWolf(st.roles[p])).length;
  const solos = A.filter((p) => SOLO_KILLERS.includes(st.roles[p]));
  let w = null;
  if (st.lovers && A.length === 2 && st.lovers.every((p) => st.alive[p])) w = 'asik';
  else if (!A.length) w = 'yok';
  else if (solos.length === 1 && A.length <= 2) w = st.roles[solos[0]];
  else if (!wolves && !solos.length) w = 'koy';
  else if (!solos.length && wolves >= A.length - wolves) w = 'kurt';
  if (w) {
    st.winner = w;
    st.phase = 'end';
    st.timer = null;
    return true;
  }
  return false;
}

function startDay(st) {
  if (st.s.mayor && !st.mayorDone && st.day === 1) {
    st.phase = 'mayor';
    st.votes = {};
    return;
  }
  st.phase = 'day';
  st.votes = {};
  st.timeUp = false;
  st.timer = timerFor(st.s.dayTime * 60);
}
// büyücünün susturması gündüz başlarken devreye girer
function wakeUp(st) {
  st.silenced = st.silencedNext && st.alive[st.silencedNext] ? st.silencedNext : null;
  st.silencedNext = null;
  startDay(st);
}
const voteDone = (st) => alive(st).filter((p) => canVote(st, p)).every((p) => st.votes[p]);

function tally(votes, weights = {}) {
  const cnt = {};
  for (const [v, t] of Object.entries(votes)) cnt[t] = (cnt[t] || 0) + (weights[v] || 1);
  const max = Math.max(0, ...Object.values(cnt));
  const top = Object.keys(cnt).filter((k) => cnt[k] === max);
  return { cnt, top, max };
}

function lynch(st, target) {
  const N = st.names;
  st.dawn = { day: st.day, deaths: [] };
  st.hunted = null;
  st.lynch = { target, text: '' };
  if (!target) {
    st.lynch.text = 'Köy kimseyi linç etmedi.';
  } else if (st.roles[target] === 'soytari') {
    st.lynch.text = `🃏 ${N[target]} linç edildi… ve kahkahalarla güldü. O SOYTARIYDI!`;
    st.winner = 'soytari';
    st.soytariWin = target;
    st.phase = 'end';
    return;
  } else if (st.roles[target] === 'deli' && !st.deliOut[target]) {
    st.deliOut[target] = true;
    st.lynch.text = `🤡 ${N[target]} linç edilecekti ama KÖY DELİSİ olduğu anlaşıldı! Ölmedi, ama artık oy kullanamaz.`;
  } else if (st.roles[target] === 'prens' && !st.princeOut[target]) {
    st.princeOut[target] = true;
    st.lynch.text = `🤴 ${N[target]} ipe gidiyordu ama PRENS olduğu ortaya çıktı! Köy onu bağışladı.`;
  } else {
    applyDeaths(st, [target], 'linç');
    st.lynch.text = `⚖️ ${N[target]} linç edildi.`;
  }
  // sağlam adam gece aldığı yaralarla gün sonunda ölür
  if (st.toughDying) {
    const t = st.toughDying;
    st.toughDying = null;
    if (st.alive[t]) {
      applyDeaths(st, [t], 'yaralar');
      st.lynch.text += ` 🩸 ${N[t]} gece aldığı yaralara yenik düştü.`;
    }
  }
  st.phase = 'lynched';
  st.timer = null;
  afterDeaths(st);
}

const LAST_VOTES = 30; // tartışma bitince oyunu vermeyenlere kalan süre (sn)

const game = {
  id: 'wolf',
  name: 'Kurt Adam',
  emoji: '🐺',
  color: '#ef4444',
  min: 5,
  max: 24,
  tagline: `Gece kurtlar avlanır, gündüz köy linç eder. ${Object.keys(ROLES).length} rol, ayarlanabilir denge, oyuncu sayısına göre hazır setler.`,
  rules: [
    ['Taraflar', 'Köy (köylüler ve özel güçlü köy rolleri), Kurtlar (ve onları bilen Hain) ve yalnız roller (Seri Katil, Kundakçı, Soytarı). Rolünü sadece sen görürsün; kurtlar birbirini, Mason kardeşler de birbirini tanır.'],
    ['Gece', 'Herkes telefonunu alır ve gizlice işini yapar: kurtlar kurban seçer, Kâhin birine bakar, Koruyucu birini korur… Gücü olmayanlar da “şüphelendiğim kişi” seçer — böylece kimin gerçekten hareket ettiği anlaşılmaz.'],
    ['Sabah', 'Gece ölenler açıklanır (ayara göre rolleriyle). Ölen oyuncu artık konuşmaz.'],
    ['Gündüz', 'Köy tartışır ve linç için oy verir. Süre bitince son oylar için 30 saniye kalır. En çok oyu alan linç edilir. Eşitlikte ayara göre kimse ölmez ya da rastgele biri. Muhtar seçildiyse muhtarın oyu 2 sayılır.'],
    ['Kazanma', 'Köy: tüm kurtlar, Seri Katil ve Kundakçı ölünce. Kurtlar: sayıları köyün geri kalanına eşit olunca (Hain kurt sayılmaz ama onlarla kazanır). Seri Katil / Kundakçı: sona (ya da bir kişiyle başbaşa) kalınca. Soytarı: linç edilince. Âşıklar: sona ikisi kalınca.'],
    ['Hazır setler', 'Klasik: az rol. Dengeli: bilinen roller. Kaos: bol yalnız rol. Yeni roller: Dedektif, Fedai, Hain, Ayı Terbiyecisi, Yabani Çocuk, Kundakçı gibi yeni rollerle. Her rolün adedini tek tek de ayarlayabilirsiniz.'],
    ['Roller', Object.values(ROLES).map((r) => `${r.icon} ${r.name}: ${r.desc}`).join(' · ')],
  ],
  schema: [
    { key: 'counts', type: 'custom', label: 'Roller', help: 'Oyuncu sayısına göre hazır set seç ya da her rolü tek tek ayarla', render: (p) => html`<${RoleEditor} ...${p} />` },
    { key: 'seerMode', type: 'select', label: 'Kâhin ne görür?', options: [['rol', 'Tam rolü'], ['taraf', 'Sadece kurt mu değil mi']] },
    { key: 'reveal', type: 'toggle', label: 'Ölenlerin rolü açıklansın' },
    { key: 'firstNightKill', type: 'toggle', label: 'Kurtlar ilk gece öldürebilsin' },
    { key: 'mayor', type: 'toggle', label: 'Muhtar seçimi (oyu 2 sayılır)' },
    { key: 'tie', type: 'select', label: 'Linç oyları eşitse', options: [['yok', 'Kimse ölmez'], ['rastgele', 'Eşitlerden biri rastgele']] },
    { key: 'guardSame', type: 'toggle', label: 'Koruyucu aynı kişiyi üst üste koruyabilsin' },
    { key: 'guardSelf', type: 'toggle', label: 'Koruyucu kendini koruyabilsin' },
    { key: 'witchSelf', type: 'toggle', label: 'Cadı kendini kurtarabilsin' },
    { key: 'dayTime', type: 'number', label: 'Gündüz tartışma süresi', min: 0.5, step: halfStep, max: 15, unit: 'dk' },
  ],
  defaults: { counts: null, seerMode: 'rol', reveal: true, firstNightKill: true, mayor: true, tie: 'yok', guardSame: false, guardSelf: false, witchSelf: true, dayTime: 5 },
  validate(s, n) {
    const c = s.counts || suggest(n);
    if (!s.counts) return null; // kaydedilmiş set yoksa önerilen kullanılır
    if (total(c) !== n) return `Rol sayısı (${total(c)}) oyuncu sayısına (${n}) eşit olmalı. Ayarlardan bir hazır set seç ya da düzelt.`;
    if (!evilCount(c)) return 'En az bir kurt ya da yalnız kötü rol olmalı.';
    if (!ORDER.some((k) => isWolf(k) && c[k] > 0) && !c.katil && !c.kundakci) return 'En az bir kurt, Seri Katil ya da Kundakçı olmalı.';
    const twice = SINGLE.find((k) => c[k] > 1);
    if (twice) return `${ROLES[twice].name} rolünden en fazla 1 tane olabilir.`;
    const wolves = ORDER.filter(isWolf).reduce((a, k) => a + (+c[k] || 0), 0);
    if (wolves * 2 >= n) return `${n} kişide ${wolves} kurt çok fazla: oyun başlamadan kurtlar kazanır. Kurt sayısını azalt.`;
    if (c.mason === 1) return 'Mason kardeş tek başına anlamsız: 0 ya da en az 2 koy.';
    return null;
  },
  setup(players, s, ctx) {
    const n = players.length;
    const counts = s.counts && total(s.counts) === n ? s.counts : suggest(n);
    const bag = [];
    for (const k of ORDER) for (let i = 0; i < (counts[k] || 0); i++) bag.push(k);
    const ids = players.map((p) => p.id);
    const deal = shuffle(bag);
    const st = {
      players: ids, names: names(players), s: { ...s, counts }, local: !!(ctx && ctx.mode === 'local'),
      roles: Object.fromEntries(ids.map((p, i) => [p, deal[i]])),
      startRoles: null,
      alive: Object.fromEntries(ids.map((p) => [p, true])),
      logs: {}, seen: {}, day: 0, potions: { heal: true, kill: true }, lovers: null, alfaUsed: false, bilgeHit: false,
      lastGuard: null, mayor: null, mayorDone: false, deliOut: {}, hunterQueue: [], graveyard: [], converted: [], winner: null,
      lastGuardBy: {}, models: {}, doused: [], priestUsed: {}, princeOut: {}, rage: false, rageNight: false, rusty: false,
      toughDying: null, silenced: null, silencedNext: null, lastSilenced: null,
      phase: 'reveal',
    };
    st.startRoles = { ...st.roles };
    return st;
  },
  act(st, actor, a) {
    const me = actor;
    const N = st.names;
    const amAlive = !!st.alive[me];
    const role = st.roles[me];
    switch (a.type) {
      case 'seen':
        if (st.phase !== 'reveal' || !st.players.includes(me)) break;
        st.seen[me] = true;
        if (st.players.every((p) => st.seen[p])) startNight(st);
        break;
      case 'start':
        if (isAdmin(actor) && st.phase === 'reveal') startNight(st);
        break;
      case 'night': {
        if (st.phase !== 'night' || !amAlive) break;
        const ok = (p) => p && st.alive[p];
        const r = { t1: null, t2: null, check: null, convert: false, sleep: true };
        if (isWolf(role)) {
          if (noKillTonight(st) || ok(a.t1)) r.t1 = noKillTonight(st) ? null : a.t1;
          else break;
          if (st.rageNight && !noKillTonight(st)) r.t2 = ok(a.t2) && a.t2 !== r.t1 ? a.t2 : null;
          if (role === 'kurtkahin') r.check = ok(a.check) && a.check !== me ? a.check : null;
          if (role === 'alfa') r.convert = !!a.convert && !st.alfaUsed;
        } else if (role === 'kahin') {
          if (!ok(a.t1) || a.t1 === me) break;
          r.t1 = a.t1;
        } else if (role === 'koruyucu') {
          if (!ok(a.t1)) break;
          if (!st.s.guardSelf && a.t1 === me) break;
          if (!st.s.guardSame && a.t1 === (st.lastGuardBy || {})[me]) break;
          r.t1 = a.t1;
        } else if (role === 'dedektif') {
          if (!ok(a.t1) || !ok(a.t2) || a.t1 === a.t2 || a.t1 === me || a.t2 === me) break;
          r.t1 = a.t1;
          r.t2 = a.t2;
        } else if (['aurakahin', 'gozcu', 'fedai'].includes(role)) {
          if (!ok(a.t1) || a.t1 === me) break;
          r.t1 = a.t1;
        } else if (role === 'medyum') {
          r.dead = a.t1 && st.players.includes(a.t1) && !st.alive[a.t1] ? a.t1 : null;
        } else if (role === 'papaz') {
          if (a.holy) {
            if (st.priestUsed[me] || !ok(a.t1) || a.t1 === me) break;
            r.t1 = a.t1;
            r.holy = true;
          }
        } else if ((role === 'vahsi' || role === 'taklitci') && st.day === 0) {
          if (!ok(a.t1) || a.t1 === me) break;
          r.t1 = a.t1;
        } else if (role === 'buyucu') {
          if (!ok(a.t1) || a.t1 === me || a.t1 === st.lastSilenced) break;
          r.t1 = a.t1;
        } else if (role === 'kundakci') {
          if (a.ignite) {
            if (!st.doused.some((p) => st.alive[p])) break;
            r.ignite = true;
          } else {
            if (!ok(a.t1) || a.t1 === me) break;
            r.t1 = a.t1;
          }
        } else if (role === 'katil') {
          if (!ok(a.t1) || a.t1 === me) break;
          r.t1 = a.t1;
        } else if (role === 'copcatan' && st.day === 0) {
          if (!ok(a.t1) || !ok(a.t2) || a.t1 === a.t2) break;
          r.t1 = a.t1;
          r.t2 = a.t2;
        } else r.note = a.t1 || null; // gücü olmayanlar: sadece kendine not
        st.na[me] = r;
        nightDone(st);
        break;
      }
      case 'witch': {
        if (st.phase !== 'witch' || st.witch.pid !== me) break;
        const w = st.witch;
        if (a.heal && st.potions.heal && w.target && (st.s.witchSelf || w.target !== me)) {
          w.heal = true;
          st.potions.heal = false;
          addLog(st, me, `🧪 ${N[w.target]} kişisini hayat iksiriyle kurtardın.`);
        }
        if (a.kill && st.potions.kill && st.alive[a.kill] && a.kill !== me) {
          w.kill = a.kill;
          st.potions.kill = false;
          addLog(st, me, `☠️ ${N[a.kill]} kişisini zehirledin.`);
        }
        resolveNight(st);
        break;
      }
      case 'hunt': {
        if (st.phase !== 'hunter' || (me !== st.hunter && !isAdmin(actor))) break;
        const h = st.hunter;
        st.hunterQueue.shift();
        st.hunter = null;
        st.dawn = st.dawn || { day: st.day, deaths: [] };
        if (a.target && st.alive[a.target]) {
          st.hunted = { by: h, target: a.target };
          applyDeaths(st, [a.target], 'ok');
        }
        st.phase = st.returnTo === 'lynched' ? 'lynched' : 'dawn';
        afterDeaths(st);
        break;
      }
      case 'toDay':
        if (isAdmin(actor) && st.phase === 'dawn') wakeUp(st);
        break;
      case 'mayorVote':
        if (st.phase !== 'mayor' || !amAlive || !st.alive[a.target]) break;
        st.votes[me] = a.target;
        if (alive(st).every((p) => st.votes[p])) game.act(st, 'host', { type: 'closeMayor' });
        break;
      case 'skipWait':
        // bağlantısı kopan ya da oyalanan kişiyi bekleme
        if (!isAdmin(actor)) break;
        if (st.phase === 'night') {
          for (const p of alive(st)) if (!st.na[p]) st.na[p] = { sleep: true };
          nightDone(st);
        } else if (st.phase === 'witch') resolveNight(st);
        else if (st.phase === 'hunter') game.act(st, 'host', { type: 'hunt', target: null });
        break;
      case 'closeMayor': {
        if (!isAdmin(actor) || st.phase !== 'mayor') break;
        const t = (st.alive[a.target] && a.target) || (() => { const r = tally(st.votes); return r.top.length ? pick(r.top) : null; })();
        st.mayor = t;
        st.mayorDone = true;
        st.mayorText = t ? `🎖️ ${N[t]} muhtar seçildi! Oyu 2 sayılacak.` : 'Muhtar seçilemedi.';
        startDay(st);
        break;
      }
      case 'vote':
        if (st.phase !== 'day' || !canVote(st, me)) break;
        if (a.target !== 'pas' && !st.alive[a.target]) break;
        st.votes[me] = a.target;
        if (voteDone(st)) game.act(st, 'host', { type: 'closeVote' });
        break;
      case 'closeVote': {
        if (!isAdmin(actor) || st.phase !== 'day') break;
        if (a.decide !== undefined) return lynch(st, a.decide || null); // grup kararı (tek telefon)
        const weights = st.mayor ? { [st.mayor]: 2 } : {};
        const r = tally(st.votes, weights);
        st.lastTally = Object.entries(r.cnt).map(([t, c]) => ({ t: t === 'pas' ? 'Kimse' : N[t], c })).sort((x, y) => y.c - x.c);
        st.voteList = Object.entries(st.votes).map(([v, t]) => `${N[v]} → ${t === 'pas' ? 'kimse' : N[t]}`);
        let t = null;
        if (r.top.length === 1) t = r.top[0];
        else if (r.top.length > 1 && st.s.tie === 'rastgele') t = pick(r.top.filter((x) => x !== 'pas')) || null;
        if (t === 'pas') t = null;
        lynch(st, t);
        break;
      }
      case 'toNight':
        if (isAdmin(actor) && st.phase === 'lynched') startNight(st);
        break;
      case 'again':
        // odadan çıkanlar yeni oyuna alınmaz
        if (isAdmin(actor) && st.phase === 'end') restart(st, game.setup(st.players.filter((id) => !(st.left || {})[id]).map((id) => ({ id, name: st.names[id] })), st.s, { mode: st.local ? 'local' : 'net' }));
        break;
    }
  },
  tick(st) {
    if (st.phase !== 'day' || !expired(st.timer)) return false;
    // tek telefonda köy sözlü karar verir: yalnız uyar
    if (st.local) {
      st.timeUp = true;
      st.timer = null;
    } else if (!st.timeUp) {
      st.timeUp = true;
      st.timer = timerFor(LAST_VOTES);
    } else game.act(st, 'host', { type: 'closeVote' });
    return true;
  },
  pending(st) {
    if (st.phase === 'reveal') return st.players.filter((p) => !st.seen[p]).map((pid) => ({ pid, note: 'Rolüne gizlice bak' }));
    if (st.phase === 'night') return alive(st).filter((p) => !st.na[p]).map((pid) => ({ pid, note: '🌙 Gece: gizlice işini yap' }));
    if (st.phase === 'witch') return [{ pid: st.witch.pid, anon: true, label: 'Telefonu CADI alsın 🤫' }];
    if (st.phase === 'hunter') return [{ pid: st.hunter, note: '🏹 Son okunu at' }];
    return [];
  },
  common(st) {
    const N = st.names;
    const A = alive(st);
    const showRole = (r) => (st.s.reveal ? `${ROLES[r].icon} ${ROLES[r].name}` : null);
    return {
      phase: st.phase, day: st.day, timer: st.timer, local: st.local,
      players: st.players.map((id) => ({ id, name: N[id] + (st.mayor === id ? ' 🎖️' : ''), alive: !!st.alive[id], connected: undefined })),
      aliveList: A.map((id) => ({ id, name: N[id] + (st.mayor === id ? ' 🎖️' : '') })),
      seenCount: Object.keys(st.seen).length, total: st.players.length,
      actedCount: st.phase === 'night' ? A.filter((p) => st.na[p]).length : 0, aliveCount: A.length,
      dawn: st.dawn && {
        day: st.dawn.day,
        deaths: st.dawn.deaths.map((d) => ({ name: N[d.pid], role: showRole(d.role), cause: d.cause })),
        notes: st.dawn.notes || [],
      },
      timeUp: st.phase === 'day' && !!st.timeUp,
      waiting: st.phase === 'night' ? A.filter((p) => !st.na[p]).map((p) => N[p]) : [],
      silencedName: st.phase === 'day' && st.silenced ? N[st.silenced] : null,
      hunted: st.hunted ? `🏹 ${N[st.hunted.by]} son okunu ${N[st.hunted.target]} kişisine attı!` : null,
      hunterName: st.hunter ? N[st.hunter] : null,
      mayorText: st.mayorText || null,
      votes: (st.phase === 'day' || st.phase === 'mayor') ? Object.entries(st.votes).map(([v, t]) => ({ by: N[v], to: t === 'pas' ? 'Kimse' : N[t] })) : [],
      voteCount: Object.keys(st.votes || {}).length,
      voters: st.phase === 'mayor' ? A.length : A.filter((p) => canVote(st, p)).length,
      lynch: st.phase === 'lynched' || st.phase === 'end' ? st.lynch && st.lynch.text : null,
      lastTally: st.phase === 'lynched' ? st.lastTally || [] : [],
      voteList: st.phase === 'lynched' ? st.voteList || [] : [],
      graveyard: st.graveyard.map((g) => ({ name: N[g.pid], role: showRole(g.role), cause: g.cause, day: g.day })),
      winner: st.winner,
      winnerText: st.winner ? {
        koy: '🏡 KÖY KAZANDI! Tüm tehlikeler temizlendi.',
        kurt: '🐺 KURTLAR KAZANDI! Köy artık onların.',
        katil: '🔪 SERİ KATİL KAZANDI! Köyde ondan başka kimse kalmadı.',
        kundakci: '🔥 KUNDAKÇI KAZANDI! Köy küle döndü.',
        soytari: `🃏 SOYTARI KAZANDI! ${N[st.soytariWin]} linç edilmeyi başardı.`,
        asik: `💘 ÂŞIKLAR KAZANDI! ${st.lovers ? st.lovers.map((p) => N[p]).join(' & ') : ''} sona birlikte kaldı.`,
        yok: '💀 Köyde kimse kalmadı…',
      }[st.winner] : null,
      reveal: st.phase === 'end' ? st.players.map((p) => ({
        name: N[p], role: `${ROLES[st.roles[p]].icon} ${ROLES[st.roles[p]].name}`,
        start: st.startRoles[p] !== st.roles[p] ? `${ROLES[st.startRoles[p]].name} olarak başladı` : null,
        alive: !!st.alive[p], lover: st.lovers && st.lovers.includes(p),
      })) : null,
      roleList: Object.entries(st.s.counts).filter(([, c]) => c > 0).map(([k, c]) => `${ROLES[k].icon} ${ROLES[k].name}${c > 1 ? ` ×${c}` : ''}`),
    };
  },
  playerView(st, pid) {
    const N = st.names;
    const role = st.roles[pid];
    const R = ROLES[role];
    const A = alive(st);
    const wolf = isWolf(role);
    // kurtlar sürüyü, Hain kurtları, Mason kardeşler birbirini görür
    let mates = [], matesLabel = 'Sürün';
    if (wolf) mates = A.filter((p) => p !== pid && isWolf(st.roles[p])).map((p) => `${N[p]} (${ROLES[st.roles[p]].name})`);
    else if (role === 'hain') { mates = A.filter((p) => isWolf(st.roles[p])).map((p) => N[p]); matesLabel = 'Kurtlar'; }
    else if (role === 'mason') { mates = st.players.filter((p) => p !== pid && st.startRoles[p] === 'mason').map((p) => N[p] + (st.alive[p] ? '' : ' 💀')); matesLabel = 'Kardeşlerin'; }
    const v = {
      ...game.common(st),
      me: pid, role, roleName: R.name, roleIcon: R.icon, roleDesc: R.desc, team: R.team, wolf,
      amAlive: !!st.alive[pid], seen: !!st.seen[pid], key: `${st.startRoles[pid]}-${st.players.join('')}`,
      mates, matesLabel,
      mateIds: wolf ? A.filter((p) => isWolf(st.roles[p])).map((p) => p) : [],
      guardSelf: st.s.guardSelf,
      guardSame: st.s.guardSame,
      lover: st.lovers && st.lovers.includes(pid) ? N[st.lovers.find((x) => x !== pid)] : null,
      log: (st.logs[pid] || []).slice().reverse(),
      noVote: !!st.deliOut[pid],
      silenced: st.phase === 'day' && st.silenced === pid,
      myVote: st.votes ? st.votes[pid] || null : null,
    };
    if (st.phase === 'night' && st.alive[pid]) {
      v.done = !!st.na[pid];
      v.noKill = noKillTonight(st);
      v.firstNight = st.day === 0;
      v.lastGuard = (st.lastGuardBy || {})[pid] || null;
      v.rage = !!st.rageNight;
      v.alfaReady = role === 'alfa' && !st.alfaUsed;
      if (role === 'medyum') v.deadList = st.players.filter((p) => !st.alive[p]).map((id) => ({ id, name: N[id] }));
      if (role === 'papaz') v.holyReady = !st.priestUsed[pid];
      if (role === 'buyucu') v.lastSilenced = st.lastSilenced;
      if (role === 'kundakci') v.doused = st.doused.filter((p) => st.alive[p]);
      if (wolf) v.pack = A.filter((p) => isWolf(st.roles[p])).map((p) => ({ name: N[p], vote: st.na[p] && st.na[p].t1 ? N[st.na[p].t1] : st.na[p] ? '—' : '…' }));
    }
    if (st.phase === 'witch' && st.witch.pid === pid) {
      v.witch = { target: st.witch.target, targetName: st.witch.target ? N[st.witch.target] : null, heal: st.potions.heal, kill: st.potions.kill, self: st.s.witchSelf };
    }
    if (st.phase === 'hunter') v.amHunter = st.hunter === pid;
    return v;
  },
  tableView(st) {
    return game.common(st);
  },
  // oyundan atılan/çıkan oyuncu: durumdan çıkar, beklenen adımları yeniden değerlendir
  removePlayer(st, pid) {
    st.left = { ...st.left, [pid]: true };
    if (st.alive[pid]) {
      st.alive[pid] = false;
      st.graveyard.push({ pid, cause: 'oyundan ayrıldı', role: st.roles[pid], day: st.day });
      if (st.lovers && st.lovers.includes(pid)) st.lovers = null;
      if (st.mayor === pid) st.mayor = null;
      if (st.phase !== 'end') succeed(st, pid);
    }
    st.seen[pid] = true;
    if (st.votes) {
      delete st.votes[pid];
      for (const k of Object.keys(st.votes)) if (st.votes[k] === pid) delete st.votes[k];
    }
    if (checkWin(st)) return;
    if (st.phase === 'reveal' && st.players.every((p) => st.seen[p])) startNight(st);
    else if (st.phase === 'night') nightDone(st);
    else if (st.phase === 'witch' && st.witch.pid === pid) resolveNight(st);
    else if (st.phase === 'hunter' && st.hunter === pid) game.act(st, 'host', { type: 'hunt', target: null });
    else if (st.phase === 'day' && voteDone(st)) game.act(st, 'host', { type: 'closeVote' });
    else if (st.phase === 'mayor' && alive(st).every((p) => st.votes[p])) game.act(st, 'host', { type: 'closeMayor' });
  },
  PlayerScreen,
  TableScreen,
};
export default game;

// ---------------- ekranlar ----------------

function RoleCard({ v }) {
  return html`<${Reveal} cover="Rolünü görmek için dokun" key=${v.key}>
    <div class=${`role ${v.team === 'koy' ? 'town' : 'spy'}`}>
      <div class="role-emoji">${v.roleIcon}</div>
      <div class="role-sub">${TEAM_NAME[v.team]}</div>
      <div class="role-title">${v.roleName}</div>
      <p>${v.roleDesc}</p>
      ${v.mates.length > 0 && html`<div class="pill">${v.matesLabel}: <b>${v.mates.join(', ')}</b></div>`}
      ${v.lover && html`<div class="pill">💘 Sevgilin: <b>${v.lover}</b></div>`}
    </div>
  <//>`;
}

function Log({ v }) {
  if (!v.log.length) return null;
  return html`<div class="card"><h3>📓 Gizli notların</h3>${v.log.map((l) => html`<div class="intel-item">${l.text}</div>`)}</div>`;
}

function Pick({ title, players, onPick, selected, disabled }) {
  return html`<div class="card"><h3>${title}</h3><${PlayerGrid} players=${players} selected=${selected} disabled=${disabled || (() => false)} onPick=${onPick} /></div>`;
}

function NightPanel({ v, act }) {
  const [t1, setT1] = useState(null);
  const [t2, setT2] = useState(null);
  const [check, setCheck] = useState(null);
  const [convert, setConvert] = useState(false);
  const others = v.aliveList.filter((p) => p.id !== v.me);
  const r = v.role;
  if (v.done) return html`<div class="card center"><div class="result-emoji">🌙</div><h3>Tamam. Gözlerini kapat…</h3><p class="muted">Diğerleri bekleniyor (${v.actedCount}/${v.aliveCount})</p>
    ${v.pack && html`<small>Sürünün oyları: ${v.pack.map((p) => `${p.name}: ${p.vote}`).join(' · ')}</small>`}</div>`;
  const submit = (payload) => act({ type: 'night', ...payload });
  if (v.wolf) {
    const prey = v.aliveList.filter((p) => !v.mateIds.includes(p.id));
    return html`<div class="stack">
      ${v.noKill ? html`<${Banner}>🌙 İlk gece kurtlar sadece tanışır, kimseyi öldürmez.<//>`
        : html`<${Pick} title=${v.rage ? '🐺 Yavru öldü, sürü öfkeli! 1. kurban' : '🐺 Bu gece kimi avlıyorsunuz?'} players=${prey} selected=${t1} onPick=${setT1} />
          ${v.rage && html`<${Pick} title="🐺 2. kurban" players=${prey.filter((p) => p.id !== t1)} selected=${t2} onPick=${setT2} />`}
          <small class="muted">Sürünün oyları: ${v.pack.map((p) => `${p.name}: ${p.vote}`).join(' · ')}</small>`}
      ${r === 'kurtkahin' && html`<${Pick} title="👁️ Kimin Kâhin olup olmadığına bakacaksın?" players=${others} selected=${check} onPick=${setCheck} />`}
      ${r === 'alfa' && v.alfaReady && !v.noKill && html`<button class=${`btn block ${convert ? 'accent' : 'ghost'}`} onClick=${() => setConvert(!convert)}>${convert ? '👑 Kurbanı KURDA DÖNÜŞTÜR (tek hak) ✓' : '👑 Öldürmek yerine dönüştür?'}</button>`}
      <button class="btn primary block big" disabled=${(!v.noKill && !t1) || (r === 'kurtkahin' && !check)} onClick=${() => submit({ t1, t2, check, convert })}>Onayla</button>
    </div>`;
  }
  if (r === 'dedektif') {
    return html`<div class="stack"><div class="card"><h3>🕵️ Hangi iki kişiyi karşılaştıracaksın? (${[t1, t2].filter(Boolean).length}/2)</h3>
      <${PlayerGrid} players=${others} selected=${t1} note=${(id) => (id === t2 ? '🕵️' : '')} onPick=${(id) => { if (id === t1) setT1(null); else if (id === t2) setT2(null); else if (!t1) setT1(id); else setT2(id); }} /></div>
      <button class="btn primary block big" disabled=${!t1 || !t2} onClick=${() => submit({ t1, t2 })}>Karşılaştır</button></div>`;
  }
  if (r === 'aurakahin') return html`<div class="stack"><${Pick} title="✨ Kimin aurasına bakacaksın?" players=${others} selected=${t1} onPick=${setT1} /><button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Bak</button></div>`;
  if (r === 'gozcu') return html`<div class="stack"><${Pick} title="👀 Bu gece kimin evini gözetleyeceksin?" players=${others} selected=${t1} onPick=${setT1} /><button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Gözetle</button></div>`;
  if (r === 'fedai') return html`<div class="stack"><${Pick} title="🦺 Bu gece kimin için canını vereceksin?" players=${others} selected=${t1} onPick=${setT1} /><button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Koru</button></div>`;
  if (r === 'medyum') {
    return v.deadList.length
      ? html`<div class="stack"><${Pick} title="🕯️ Hangi ruhla konuşacaksın?" players=${v.deadList} selected=${t1} onPick=${setT1} /><button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Seans yap</button></div>`
      : html`<div class="stack"><${Banner}>🕯️ Henüz ölen yok; konuşacak ruh bulamadın.<//><button class="btn primary block big" onClick=${() => submit({})}>Uyu 😴</button></div>`;
  }
  if (r === 'papaz') {
    return html`<div class="stack">
      ${v.holyReady ? html`<${Pick} title="✝️ Kutsal su (tek hak): kurt olduğundan emin olduğun biri" players=${others} selected=${t1} onPick=${(id) => setT1(t1 === id ? null : id)} />
          <small class="muted">Kurt değilse SEN ölürsün. Kullanmak istemiyorsan seçmeden uyu.</small>` : html`<${Banner}>Kutsal suyun bitti.<//>`}
      <button class=${`btn block big ${t1 ? 'danger' : 'primary'}`} onClick=${() => submit(t1 ? { t1, holy: true } : {})}>${t1 ? '✝️ Kutsal suyu dök' : 'Uyu 😴'}</button></div>`;
  }
  if ((r === 'vahsi' || r === 'taklitci') && v.firstNight) {
    return html`<div class="stack"><${Pick} title=${r === 'vahsi' ? '🧒 Rol modelin kim olsun?' : '🎭 Kimi taklit edeceksin?'} players=${others} selected=${t1} onPick=${setT1} />
      <button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Seç</button></div>`;
  }
  if (r === 'buyucu') {
    return html`<div class="stack"><${Pick} title="🪄 Yarın kim sussun?" players=${others} selected=${t1} onPick=${setT1} disabled=${(id) => id === v.lastSilenced} />
      ${v.lastSilenced && html`<small class="muted">Dün susturduğun kişiyi üst üste seçemezsin.</small>`}
      <button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Büyüyü yap</button></div>`;
  }
  if (r === 'kundakci') {
    return html`<div class="stack"><${Pick} title="🛢️ Kimin evine benzin dökeceksin?" players=${others} selected=${t1} onPick=${setT1} note=${(id) => (v.doused.includes(id) ? '🛢️' : '')} />
      <button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Benzin dök</button>
      <button class="btn danger block" disabled=${!v.doused.length} onClick=${() => confirm(`${v.doused.length} ev yakılsın mı?`) && submit({ ignite: true })}>🔥 Ateşi yak (${v.doused.length} ev)</button></div>`;
  }
  if (r === 'kahin') return html`<div class="stack"><${Pick} title="🔮 Kimin rolüne bakacaksın?" players=${others} selected=${t1} onPick=${setT1} /><button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Bak</button></div>`;
  if (r === 'koruyucu') {
    const blocked = (id) => (id === v.me && !v.guardSelf) || (id === v.lastGuard && !v.guardSame);
    return html`<div class="stack"><${Pick} title="🛡️ Bu gece kimi koruyacaksın?" players=${v.aliveList} selected=${t1} onPick=${setT1} disabled=${blocked} />
      ${v.lastGuard && !v.guardSame && html`<small class="muted">Dün gece koruduğun kişiyi üst üste koruyamazsın.</small>`}
      <button class="btn primary block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Koru</button></div>`;
  }
  if (r === 'katil') return html`<div class="stack"><${Pick} title="🔪 Bu gece kim?" players=${others} selected=${t1} onPick=${setT1} /><button class="btn danger block big" disabled=${!t1} onClick=${() => submit({ t1 })}>Onayla</button></div>`;
  if (r === 'copcatan' && v.firstNight) {
    return html`<div class="stack"><div class="card"><h3>💘 Kimleri âşık edeceksin? (${[t1, t2].filter(Boolean).length}/2)</h3>
      <${PlayerGrid} players=${v.aliveList} selected=${t1} note=${(id) => (id === t2 ? '💘' : '')} onPick=${(id) => { if (id === t1) setT1(null); else if (id === t2) setT2(null); else if (!t1) setT1(id); else setT2(id); }} /></div>
      <button class="btn primary block big" disabled=${!t1 || !t2} onClick=${() => submit({ t1, t2 })}>Oku at 💘</button></div>`;
  }
  // gücü olmayanlar: kimse anlamasın diye onlar da bir seçim yapar
  return html`<div class="stack"><${Pick} title="🌙 Gece… Şüphelendiğin kişiyi seç (sadece senin notun)" players=${others} selected=${t1} onPick=${setT1} />
    <button class="btn primary block big" onClick=${() => submit({ t1 })}>${t1 ? 'Not al ve uyu' : 'Uyu 😴'}</button></div>`;
}

function WitchPanel({ v, act }) {
  const [kill, setKill] = useState(null);
  const [heal, setHeal] = useState(false);
  const w = v.witch;
  const canHeal = w.heal && w.target && (w.self || w.target !== v.me);
  return html`<div class="stack">
    <div class="card center"><h3>🧪 Cadının sırası</h3><p>${w.targetName ? html`Kurtlar bu gece <b>${w.targetName}</b> kişisini seçti.` : 'Bu gece kurtların kurbanı yok.'}</p></div>
    ${canHeal && html`<button class=${`btn block ${heal ? 'good' : 'ghost'}`} onClick=${() => setHeal(!heal)}>${heal ? '💚 Hayat iksiri kullanılacak ✓' : '💚 Hayat iksiriyle kurtar'}</button>`}
    ${w.kill ? html`<${Pick} title="☠️ Ölüm iksiri (isteğe bağlı)" players=${v.aliveList.filter((p) => p.id !== v.me)} selected=${kill} onPick=${(id) => setKill(kill === id ? null : id)} />` : html`<small class="muted">Ölüm iksirin bitti.</small>`}
    <button class="btn primary block big" onClick=${() => act({ type: 'witch', heal, kill })}>${heal || kill ? 'İksirleri kullan' : 'Hiçbir şey yapma'}</button>
  </div>`;
}

// akşam: linçle birlikte ölenler (âşık, avcının oku, yaralar)
const Fallen = ({ v }) => (v.dawn ? v.dawn.deaths.map((d) => html`<p class="big-txt">💀 ${d.name}${d.role ? html` <small>— ${d.role}</small>` : ''}${d.cause === 'ok' ? ' 🏹' : ''}</p>`) : null);

function Dawn({ v }) {
  if (!v.dawn) return null;
  return html`<div class="card center dawn">
    <h2>☀️ ${v.dawn.day}. gün sabahı</h2>
    ${v.dawn.deaths.length
      ? v.dawn.deaths.map((d) => html`<p class="big-txt">💀 ${d.name}${d.role ? html` <small>— ${d.role}</small>` : ''}${d.cause === 'ok' ? ' 🏹' : ''}</p>`)
      : html`<p class="big-txt">Bu gece kimse ölmedi. 🙏</p>`}
    ${v.hunted && html`<p>${v.hunted}</p>`}
    ${(v.dawn.notes || []).map((n) => html`<p class="dawn-note">${n}</p>`)}
  </div>`;
}

function VoteBoard({ v }) {
  if (!v.votes.length) return null;
  return html`<div class="card"><h3>Oylar (${v.voteCount}/${v.voters})</h3><div class="chips">${v.votes.map((x) => html`<span class="chip static">${x.by} → ${x.to}</span>`)}</div></div>`;
}

function Graveyard({ v }) {
  if (!v.graveyard.length) return null;
  return html`<details class="card"><summary>🪦 Mezarlık (${v.graveyard.length})</summary>${v.graveyard.map((g) => html`<div class="kv"><span>${g.name}</span><small>${g.role || 'rol gizli'} · ${g.cause}${g.day ? ` · ${g.day}. gün` : ''}</small></div>`)}</details>`;
}

function EndView({ v }) {
  return html`<div class=${`result ${v.winner === 'koy' ? 'townwin' : 'spywin'}`}><div class="result-emoji">${v.winner === 'koy' ? '🏡' : v.winner === 'kurt' ? '🐺' : v.winner === 'asik' ? '💘' : '🎭'}</div><h2>${v.winnerText}</h2>${v.lynch && html`<p>${v.lynch}</p>`}</div>
    <div class="card"><h3>Roller</h3>${v.reveal.map((r) => html`<div class="kv"><span>${r.alive ? '' : '💀 '}${r.name}${r.lover ? ' 💘' : ''}</span><b>${r.role}</b>${r.start && html`<small class="muted">${r.start}</small>`}</div>`)}</div>`;
}

function PlayerScreen({ v, act }) {
  const ph = v.phase;
  if (ph === 'end') return html`<div class="stack"><${EndView} v=${v} /><${Log} v=${v} /></div>`;
  const dead = !v.amAlive;
  return html`<div class="stack">
    <div class="row between"><span class="tag">${ph === 'reveal' ? 'Hazırlık' : ph === 'night' || ph === 'witch' ? `🌙 ${v.day + 1}. gece` : `☀️ ${v.day}. gün`}</span>${v.timer && html`<${Timer} t=${v.timer} />`}</div>
    <${RoleCard} v=${v} />
    ${dead && html`<${Banner} kind="bad">👻 Öldün. Artık konuşamazsın ama izlemeye devam edebilirsin.<//>`}
    ${ph === 'reveal' && (v.seen ? html`<${Banner}>Herkes rolüne bakıyor… (${v.seenCount}/${v.total})<//>` : html`<button class="btn primary block big" onClick=${() => act({ type: 'seen' })}>Rolümü gördüm ✓</button>`)}
    ${ph === 'night' && !dead && html`<${NightPanel} v=${v} act=${act} key=${'n' + v.day} />`}
    ${ph === 'witch' && (v.witch ? html`<${WitchPanel} v=${v} act=${act} />` : html`<${Banner}>🌙 Gece sürüyor…<//>`)}
    ${ph === 'hunter' && (v.amHunter
      ? html`<${Pick} title="🏹 Öldün — son okunu kime atacaksın?" players=${v.aliveList} onPick=${(id) => confirm('Ok bu kişiye mi?') && act({ type: 'hunt', target: id })} />`
      : html`<${Banner} kind="warn">🏹 Avcı ${v.hunterName} son okunu atıyor…<//>`)}
    ${(ph === 'dawn' || ph === 'mayor' || ph === 'day') && html`<${Dawn} v=${v} />`}
    ${ph === 'mayor' && !dead && (v.myVote
      ? html`<${Banner}>Muhtar oyun verildi ✓ (${v.voteCount}/${v.voters})<//>`
      : html`<${Pick} title="🎖️ Muhtar seçimi: kim olsun?" players=${v.aliveList} onPick=${(id) => act({ type: 'mayorVote', target: id })} />`)}
    ${ph === 'day' && v.mayorText && html`<${Banner}>${v.mayorText}<//>`}
    ${v.timeUp && html`<${Banner} kind="warn">⏰ Tartışma bitti — son oylar!<//>`}
    ${ph === 'day' && !dead && (v.noVote || v.silenced
      ? html`<${Banner} kind="warn">${v.silenced ? '🪄 Büyücü seni susturdu: bugün oy kullanamazsın (ve konuşmamalısın).' : '🤡 Köy Delisi olduğun ortaya çıktı, oy kullanamazsın.'}<//>`
      : html`<${Pick} title=${v.myVote ? 'Oyunu değiştirebilirsin' : '⚖️ Kim linç edilsin?'} players=${[...v.aliveList.filter((p) => p.id !== v.me), { id: 'pas', name: '🙅 Kimse' }]} selected=${v.myVote} onPick=${(id) => act({ type: 'vote', target: id })} />`)}
    ${ph === 'day' && html`<${VoteBoard} v=${v} />`}
    ${ph === 'lynched' && html`<div class="card center"><h3>${v.lynch}</h3><${Fallen} v=${v} />${v.hunted && html`<p>${v.hunted}</p>`}</div>`}
    <${Log} v=${v} />
    <${Graveyard} v=${v} />
  </div>`;
}

function TableScreen({ v, act, local }) {
  const ph = v.phase;
  const [pickL, setPickL] = useState(false);
  if (ph === 'end') return html`<div class="stack tv"><${EndView} v=${v} /><${Graveyard} v=${v} /><button class="btn primary block" onClick=${() => act({ type: 'again' })}>Yeni oyun (yeni roller)</button></div>`;
  const narr = {
    reveal: 'Herkes rolüne gizlice baksın.',
    night: '🌙 Köy uyusun… Herkes telefonundan gizlice işini yapsın.',
    witch: '🌙 Gece bitmek üzere…',
    hunter: `🏹 Avcı ${v.hunterName} son okunu atıyor!`,
    dawn: '☀️ Köy uyansın…',
    mayor: '🎖️ Muhtar seçimi',
    day: '⚖️ Tartışma ve linç oylaması',
    lynched: 'Gün batıyor…',
  }[ph];
  return html`<div class="stack tv">
    <div class="row between"><span class="tag">${ph === 'night' || ph === 'witch' ? `🌙 ${v.day + 1}. gece` : `☀️ ${v.day}. gün`}</span><span class="tag">Hayatta: ${v.aliveCount}/${v.total}</span></div>
    <div class=${`card center wolf-narr ${ph === 'night' || ph === 'witch' ? 'night' : 'dayc'}`}><h2>${narr}</h2>
      ${ph === 'reveal' && html`<p>${v.seenCount}/${v.total} kişi rolünü gördü.</p><button class="btn primary" onClick=${() => act({ type: 'start' })}>Geceyi başlat 🌙</button>`}
      ${ph === 'night' && html`<p>${v.actedCount}/${v.aliveCount} kişi işini yaptı.</p>${v.waiting.length > 0 && html`<p class="muted small">Bekleniyor: ${v.waiting.join(', ')}</p>`}`}
      ${!local && ['night', 'witch', 'hunter'].includes(ph) && html`<button class="btn xs ghost" onClick=${() => confirm('Bekleneni atlayalım mı? Hamlesini yapmayan bu turu boş geçer.') && act({ type: 'skipWait' })}>Beklemeyi bitir</button>`}
    </div>
    ${(ph === 'dawn' || ph === 'mayor' || ph === 'day') && html`<${Dawn} v=${v} />`}
    ${ph === 'dawn' && html`<button class="btn primary big block" onClick=${() => act({ type: 'toDay' })}>Güne başla ☀️</button>`}
    ${ph === 'mayor' && (local
      ? html`<${Pick} title="Köy kimi muhtar seçti?" players=${v.aliveList} onPick=${(id) => act({ type: 'closeMayor', target: id })} />`
      : html`<${VoteBoard} v=${v} /><button class="btn ghost" onClick=${() => act({ type: 'closeMayor' })}>Seçimi bitir</button>`)}
    ${ph === 'day' && html`${v.mayorText && html`<${Banner}>${v.mayorText}<//>`}${v.silencedName && html`<${Banner} kind="warn">🪄 ${v.silencedName} bugün susturuldu.<//>`}${v.timeUp && html`<${Banner} kind="warn">⏰ Tartışma süresi doldu. ${local ? 'Köy kararını versin.' : 'Son oylarınızı verin!'}<//>`}<${Timer} t=${v.timer} big label=${v.timeUp ? 'Son oylar' : 'Tartışma'} />
      ${local
        ? html`${pickL
            ? html`<${Pick} title="Köy kimi linç etti? (oylamayı sesli yapın)" players=${v.aliveList} onPick=${(id) => confirm('Bu kişi linç edilsin mi?') && act({ type: 'closeVote', decide: id })} />
                <button class="btn ghost block" onClick=${() => act({ type: 'closeVote', decide: null })}>Kimse linç edilmedi</button>`
            : html`<button class="btn primary big block" onClick=${() => setPickL(true)}>⚖️ Linç oylaması sonucu</button>`}`
        : html`<${VoteBoard} v=${v} /><button class="btn primary block" onClick=${() => confirm('Oylama kapatılsın mı?') && act({ type: 'closeVote' })}>Oylamayı bitir ⚖️</button>`}`}
    ${ph === 'lynched' && html`<div class="card center"><h2>${v.lynch}</h2><${Fallen} v=${v} />${v.hunted && html`<p>${v.hunted}</p>`}
      ${v.lastTally.length > 0 && html`<p class="muted">${v.lastTally.map((t) => `${t.t}: ${t.c}`).join(' · ')}</p>`}</div>
      <button class="btn primary big block" onClick=${() => act({ type: 'toNight' })}>Geceye geç 🌙</button>`}
    <div class="card"><h3>Köy</h3><div class="chips">${v.players.map((p) => html`<span class=${`chip static ${p.alive ? '' : 'off'}`}>${p.alive ? '' : '💀 '}${p.name}</span>`)}</div>
      <small class="muted">Bu oyundaki roller: ${v.roleList.join(' · ')}</small></div>
    <${Graveyard} v=${v} />
  </div>`;
}
