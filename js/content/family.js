// Aile modu: alkol, kumar, sigara, şiddet ve yetişkinlere yönelik içerik desteden ayıklanır.
// Kelime kökleriyle çalıştığı için kullanıcının kendi setlerine de uygulanır.
import { trLower } from '../core/util.js';

const STEMS = `alkol(?!süz) içki rakı şarap votka viski kokteyl meyhane tirbuşon sommelier barmen çakırkeyif sarhoş gece\\skulüb gece\\shayat karaoke\\sbar
sigara tütün puro uyuştur narkotik kaçakçı kumar rulet casino bahis poker seks çıplak striptiz iç\\sçamaşır eski\\ssevgili sevişm öpüş aldat zina
tarikat intihar cinayet katil suikast ceset öldür idam işkence tecavüz mezar\\staşı kanlı silah tabanca mafya çete soygun kiralık\\skatil seri\\skatil kahpe kasap\\sdükkânında`.split(/\s+/);
const WHOLE = 'bira|cin|gta'.split('|');
const RE = new RegExp(`(?:^|[^\\p{L}])(?:(?:${STEMS.join('|')})|(?:${WHOLE.join('|')})(?!\\p{L}))`, 'u');

// Yaş sınırı yüksek oyun, dizi ve filmler
const TITLES = new Set(`call of duty|resident evil|mortal kombat|dead by daylight|bloodborne|elden ring|dark souls|doom|diablo|the witcher|witcher|cyberpunk 2077|red dead redemption|red dead redemption 2|grand theft auto v|counter-strike|counter-strike 2|pubg|valorant|god of war|assassin's creed|hitman|silent hill|outlast|phasmophobia|the last of us|left 4 dead|left 4 dead 2|dying light|manhunt|payday 2|fallout 4|far cry 3|bioshock|sekiro|dead space|max payne|wolfenstein|dishonored|amnesia|squid game|game of thrones|breaking bad|better call saul|narcos|la casa de papel|peaky blinders|the walking dead|walking dead|dexter|the boys|euphoria|vikings|testere|kuzuların sessizliği|dövüş kulübü|ucuz roman|se7en|cesur yürek|taksi şoförü|kill bill|sıkı dostlar|yaralı yüz|intihar timi|intihar timi (suicide squad)|deadpool|zincirsiz|soysuzlar çetesi|para avcısı|psycho|elm sokağı kâbusu|korku seansı|kurtlar vadisi|çukur|ezel|recep ivedik|ağır roman|kahpe bizans|issız adam|ıssız adam`.split('|'));

const bad = (t) => RE.test(trLower(t || '').normalize('NFC'));
const title = (t) => TITLES.has(trLower(t || '').normalize('NFC').trim());
// Öğeyi (gerekirse uygunsuz kısmını atarak) döndürür; tümü uygunsuzsa null
export function familyItem(type, x) {
  if (typeof x === 'string') return bad(x) || title(x) ? null : x;
  if (type === 'spy') {
    if (bad(x.name)) return null;
    const roles = x.roles.filter((r) => !bad(r));
    return roles.length === x.roles.length ? x : roles.length ? { ...x, roles } : null;
  }
  const words = [x.w, x.q, x.a, x.b, x.name, x.title, x.text, ...(x.ban || []), ...(x.alt || [])];
  if (words.some(bad) || title(x.w || x.name)) return null;
  if (x.decoys && x.decoys.some(bad)) return { ...x, decoys: x.decoys.filter((d) => !bad(d)) };
  return x;
}
export function familyPack(p) {
  if (p.adult) return null;
  const f = (a) => a.map((x) => familyItem(p.type, x)).filter(Boolean);
  const out = { ...p };
  if (p.items) out.items = f(p.items);
  if (p.words) out.words = Object.fromEntries(Object.entries(p.words).map(([k, v]) => [k, f(v)]));
  if (p.scenarios) out.scenarios = f(p.scenarios);
  const n = out.items ? out.items.length : out.words ? Object.values(out.words).flat().length : 1;
  return n ? out : null;
}
