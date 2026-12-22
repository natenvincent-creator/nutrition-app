// Contrôle de cohérence des unités de portion : node scripts/check-portions.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../src/data/unitRules.ts', 'utf8');
const start = src.indexOf('const RULES_SRC'), end = src.indexOf('\n];', start);
const lines = src.slice(start, end).split('\n').filter((l) => /^\s*\['/.test(l));
let bad = 0, n = 0;
for (const l of lines) {
  const m = l.match(/',\s*'([^']*)'\],?\s*(\/\/.*)?$/); if (!m) continue;
  for (const tok of m[1].split(';')) {
    n++; const [head] = tok.trim().split('*'); const [lab, g] = head.split(':'); const label = lab.split('/')[0];
    const grams = +g;
    if (/(^|\s)(ml|cl|dl|kg|g|l|mg)(\s|$|\))/i.test(label) || /^\d/.test(label)) { bad++; console.log('Libellé incohérent :', label, '->', l.slice(0, 70)); }
    if (!(grams >= 1 && grams <= 1500)) { bad++; console.log('Poids invraisemblable :', label, grams); }
  }
}
console.log(`${n} unités contrôlées, ${bad} problème(s).`); process.exit(bad ? 1 : 0);
