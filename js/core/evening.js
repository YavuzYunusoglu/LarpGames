// AKŞAM SKORU — oyunlar arası toplam. Her biten oyun, türüne göre ortak bir puana çevrilir.
import { trLower } from './util.js';
import { teamOfRole } from '../games/wolf.js';

export const RANK_PTS = [5, 3, 2];
const teamPts = (st, won) => Object.fromEntries(st.players.map((p) => [p, won === null ? 2 : st.teamOf[p] === won ? 3 : 1]));
const byRank = (st, score) => {
  const s = Object.fromEntries(st.players.map((p) => [p, score[p] || 0]));
  // eşit puanlılar aynı sırayı paylaşır; hiç puanı olmayan sıralama puanı alamaz
  return Object.fromEntries(st.players.map((p) => {
    const place = st.players.filter((q) => s[q] > s[p]).length;
    return [p, s[p] > 0 ? RANK_PTS[place] || 1 : 1];
  }));
};
const teamWinner = (t) => (t.A === t.B ? null : t.A > t.B ? 'A' : 'B');

// Oyun bittiyse { pts, winners, note } döner; sürüyorsa null
export function outcome(id, st) {
  const P = st.players;
  const role = (won, note) => ({ pts: Object.fromEntries(P.map((p) => [p, won.includes(p) ? 3 : 1])), winners: won, note });
  const rank = (score) => {
    const pts = byRank(st, score);
    const top = Math.max(0, ...P.map((p) => score[p] || 0));
    return { pts, winners: top > 0 ? P.filter((p) => (score[p] || 0) === top) : [] };
  };
  const team = (scores) => {
    const w = teamWinner(scores);
    return { pts: teamPts(st, w), winners: w ? P.filter((p) => st.teamOf[p] === w) : [] };
  };
  switch (id) {
    case 'spy':
      return st.phase === 'over' ? rank(st.scores) : null;
    case 'agents':
      return st.phase === 'result' && st.result ? role(P.filter((p) => st.teams[p] === st.result.winner)) : null;
    case 'wolf': {
      if (st.phase !== 'end' || !st.winner) return null;
      if (st.winner === 'asik') return role(P.filter((p) => (st.lovers || []).includes(p)));
      if (st.winner === 'soytari') return role([st.soytariWin].filter((p) => P.includes(p)));
      return role(P.filter((p) => teamOfRole(st.roles[p]) === st.winner));
    }
    case 'bomb':
      return st.phase === 'won' ? { pts: Object.fromEntries(P.map((p) => [p, 2])), winners: P.slice() }
        : st.phase === 'boom' ? { pts: Object.fromEntries(P.map((p) => [p, 1])), winners: [] } : null;
  }
  if (st.phase !== 'end') return null;
  switch (id) {
    case 'clue': {
      const good = st.total > 0 && st.score / st.total >= 0.6;
      return { pts: Object.fromEntries(P.map((p) => [p, good ? 2 : 1])), winners: good ? P.slice() : [], note: `${st.score}/${st.total}` };
    }
    case 'stock': return rank(st.coins);
    case 'tabu': return team(st.teamScores);
    case 'mime': case 'head': case 'wave': return st.s.mode === 'takim' ? team(st.teamScores) : rank(st.scores);
    case 'herd': {
      const r = rank(st.scores), w = (st.winners || []).filter((p) => P.includes(p));
      for (const p of P) if (w.includes(p)) r.pts[p] = RANK_PTS[0]; else if (w.length && r.pts[p] === RANK_PTS[0]) r.pts[p] = RANK_PTS[1];
      return { ...r, winners: w };
    }
    case 'draw': {
      const likes = {};
      for (const [k, v] of Object.entries(st.likes || {})) {
        const [c, i] = k.split('-').map(Number);
        const it = st.chains[c] && st.chains[c].items[i];
        if (it) likes[it.by] = (likes[it.by] || 0) + Object.values(v).filter(Boolean).length;
      }
      return rank(likes);
    }
    default: return st.scores ? rank(st.scores) : null;
  }
}

export const emptyEvening = () => ({ since: Date.now(), total: {}, log: [] });

// Oyuncu çıkıp yeni kimlikle dönerse adından tanınır: akşam puanı kaybolmaz
export function addGame(ev, id, st, res) {
  for (const p of st.players) {
    const name = st.names[p];
    if (!ev.total[p]) {
      const old = Object.keys(ev.total).find((k) => trLower(ev.total[k].name) === trLower(name) && !st.players.includes(k));
      ev.total[p] = old ? ev.total[old] : { name, pts: 0, wins: 0, games: 0 };
      if (old) delete ev.total[old];
    }
    const t = ev.total[p];
    t.name = name;
    t.pts += res.pts[p] || 0;
    t.games++;
    if (res.winners.includes(p)) t.wins++;
  }
  ev.log.push({ id, at: Date.now(), winners: res.winners.map((p) => st.names[p]), note: res.note });
  if (ev.log.length > 60) ev.log.shift();
}
export const standings = (ev) => Object.entries((ev && ev.total) || {}).map(([id, t]) => ({ id, ...t, score: t.pts }))
  .sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.games - b.games);
