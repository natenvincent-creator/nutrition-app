// Usage : node scripts/import-ciqual.js chemin/vers/Table_Ciqual.xlsx  (ou .xls)
// Source : table Ciqual ANSES (https://ciqual.anses.fr), licence ouverte Etalab 2.0. Attribution : « Anses. 2020. Table de composition nutritionnelle des aliments Ciqual ».
// Produit src/data/ciqual.json : tableau compact [code, nom, kcal, prot, gluc, lip, fibres, sucres, sodium, calcium, fer, magnesium, zinc, potassium, vitD, b12] (valeurs /100 g).
const XLSX = require('xlsx'), fs = require('fs');
const file = process.argv[2]; if (!file) { console.error('Fichier Ciqual manquant'); process.exit(1); }
const rows = XLSX.utils.sheet_to_json(XLSX.readFile(file).Sheets[XLSX.readFile(file).SheetNames[0]], { defval: '' });
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const headers = Object.keys(rows[0] || {});
const col = (...starts) => headers.find((h) => starts.some((s) => norm(h).startsWith(norm(s))));
const C = { code: col('alim_code'), nom: col('alim_nom_fr'), kcal: headers.find((h) => norm(h).startsWith('energie') && norm(h).includes('kcal') && norm(h).includes('1169')) || headers.find((h) => norm(h).startsWith('energie') && norm(h).includes('kcal')), prot: col('proteines, n x 6.25 (g', 'proteines, n x 6,25 (g'), gluc: col('glucides (g'), lip: col('lipides (g'),
  fib: col('fibres alimentaires (g'), suc: col('sucres (g'), na: col('sodium (mg'), ca: col('calcium (mg'), fe: col('fer (mg'), mg: col('magnesium (mg'), zn: col('zinc (mg'), k: col('potassium (mg'), d: col('vitamine d (µg', 'vitamine d (ug'), b12: col('vitamine b12 (µg', 'vitamine b12 (ug') };
const missing = Object.entries(C).filter(([, v]) => !v).map(([k]) => k);
if (missing.includes('code') || missing.includes('nom') || missing.includes('kcal')) { console.error('Colonnes essentielles introuvables :', missing, headers.slice(0, 12)); process.exit(1); }
const num = (v) => { if (typeof v === 'number') return v; const s = String(v).replace(',', '.').replace('<', '').trim(); if (!s || s === '-' || /trace/i.test(s)) return /trace/i.test(s) ? 0 : null; const n = parseFloat(s); return isNaN(n) ? null : n; };
const out = rows.map((r) => [String(r[C.code]), r[C.nom], ...['kcal', 'prot', 'gluc', 'lip', 'fib', 'suc', 'na', 'ca', 'fe', 'mg', 'zn', 'k', 'd', 'b12'].map((k) => (C[k] ? num(r[C[k]]) : null))]).filter((a) => a[2] != null);
fs.writeFileSync('src/data/ciqual.json', JSON.stringify(out));
console.log(out.length, 'aliments importés. Colonnes absentes :', missing.join(', ') || 'aucune');
