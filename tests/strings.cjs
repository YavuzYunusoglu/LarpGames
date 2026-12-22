// Arayüz metinlerini koddan çıkarır: node --expose-internals tests/strings.cjs  (çevrilmemişleri listeler)
// Çıktı: html şablonlarındaki metinler, düz metinler ve içine değer konan metinler.
const fs = require('fs'), path = require('path');
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const root = path.join(__dirname, '..', 'js');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name)) : f.name.endsWith('.js') && files.push(path.join(d, f.name)); })(root);
const SKIP = /content[\\/](?!demo|index)|i18n\.js|[\\/]en\.js|family\.js/;
const TR = /[çğıöşüÇĞİÖŞÜ]|[A-Za-z]{3}/;
const out = new Map();
const put = (k, kind, f) => { if (!out.has(k)) out.set(k, { kind: new Set(), f: new Set() }); out.get(k).kind.add(kind); out.get(k).f.add(f); };
async function main() {
const { segments, keyOf } = await import('../js/i18n.js');
for (const file of files.filter((f) => !SKIP.test(f))) {
  const f = path.relative(root, file).replace(/\\/g, '/');
  const ast = acorn.parse(fs.readFileSync(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const quasis = (n) => n.quasis.map((q) => q.value.cooked);
  (function visit(n, parent, key) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((x) => visit(x, parent, key));
    if (!n.type) return;
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') return;
    if (n.type === 'TaggedTemplateExpression' && n.tag.name === 'html') {
      for (const s of segments(quasis(n.quasi))) if (/\p{L}{2}/u.test(s.key.replace(/\{\d+\}/g, ''))) put(s.key, 'html', f);
      return n.quasi.expressions.forEach((e) => visit(e, n));
    }
    if (n.type === 'TemplateLiteral') {
      if (n.expressions.length) { const k = keyOf(quasis(n)); if (/\p{L}{2}/u.test(k.replace(/\{\d+\}/g, ''))) put(k, 'pat', f); }
      else put(keyOf(quasis(n)), 'str', f);
      return n.expressions.forEach((e) => visit(e, n));
    }
    if (n.type === 'Property' && !n.computed) return visit(n.value, n, 'value');
    if (n.type === 'MemberExpression' && !n.computed) return visit(n.object, n);
    if (n.type === 'Literal' && typeof n.value === 'string') { const v = n.value.trim(); if (v) put(v, parent && parent.type === 'BinaryExpression' && parent.operator === '+' ? 'plus' : 'str', f); return; }
    for (const k of Object.keys(n)) if (k !== 'type') visit(n[k], n, k);
  })(ast);
}

const known = process.argv.includes('--all') ? {} : (await import('../js/en.js').catch(() => ({ EN: {} }))).EN;
const list = [...out].filter(([k, v]) => !Object.hasOwn(known, k) && !(v.kind.has('plus') && Object.hasOwn(known, '{0} ' + k)) && TR.test(k) && !(v.kind.size === 1 && v.kind.has('str') && !looksText(k)));
for (const [k, v] of list) console.log([...v.kind].join('+') + '\t' + [...v.f].join(',') + '\t' + JSON.stringify(k));
console.error(list.length + ' metin');
}
// kod içi adlar (durum adı, css sınıfı, dosya yolu) arayüz metni değildir
function looksText(k) {
  if (/[çğıöşüÇĞİÖŞÜ]/.test(k)) return true;
  if (/^[\w./:#?=&@*,;%()\-\[\]'"|<>+$~^{}\\!]*$/.test(k) && !/^[A-ZİÇŞÖÜĞ][a-zçğıöşü]+[!?.…]?$/.test(k) && !/^[A-ZİÇŞÖÜĞ]{3,}!?$/.test(k)) return false;
  return / /.test(k) ? /[A-ZÇĞİÖŞÜ“]|[^\x00-\x7f]| ve | bir | ile /.test(k) : true;
}
main();
