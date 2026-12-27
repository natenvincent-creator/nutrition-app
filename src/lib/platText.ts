import { searchFoods } from './foodSearch';
import { gramsOf, unitsFor } from './portions';
import type { SavedLine } from './mesPlats';

const L = '\\p{L}';
const w = (s: string) => new RegExp(`(?<![${L}'’])(?:${s})(?![${L}])`, 'giu');

/** Petits mots de la parole : ils ne désignent aucun aliment et gênaient la reconnaissance (« j'ai mangé une raclette »). */
const FILLERS = w([
  "j['’]ai (?:mang[ée]|bu|pris|eu|fait|mis|pris comme|mang[ée] comme)", "j['’]en ai (?:mang[ée]|pris)", "je (?:viens de )?(?:manger|prendre|boire)", "je me suis (?:fait|pris)",
  "on a (?:mang[ée]|pris)", "ah tiens", "qu['’]est-ce que j['’]ai (?:mang[ée]|pris)", "alors", "euh+", "heu+", "hum+", "bah", "ben", "bon", "bref", "attends", "voil[àa]", "donc", "du coup", "en fait", "genre", "vraiment", "quoi",
  "ce (?:midi|matin|soir)", "hier (?:soir|midi|matin)", "(?:au|pour le|comme) (?:petit[- ]d[ée]j(?:euner)?|d[ée]jeuner|d[îi]ner|go[ûu]ter|souper|brunch|collation)", "pour (?:mon|le) (?:repas|plat)",
  "mon repas (?:c['’]est|[ée]tait)", "c['’][ée]tait", "il y avait", "environ", "à peu pr[èe]s", "plus ou moins", "disons", "tu vois", "je crois", "je pense",
].join('|'));
/** Liens entre deux aliments (« et aussi », « ensuite », « puis »). */
const LINKS = w("et aussi|et puis|ensuite|apr[èe]s|puis|aussi|[ée]galement|en plus|plus|avec|et");
const NUMS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, demi: 0.5, demie: 0.5 };

/** Texte dicté -> segments d'aliments, sans les petits mots ni les aliments niés (« pas de banane », « sans fromage »). */
export function platSegments(text: string): string[] {
  const t = text.replace(FILLERS, ' ').replace(/\s+/g, ' ').trim();
  return t.split(/\s*(?:,|;|\.|\+|\n)\s*/).flatMap((part) => part.split(LINKS)).map((x) => x.replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim()).filter(Boolean)
    .filter((s) => !/^(?:pas (?:de|du|des|d['’])|sans|aucun|rien)\b/i.test(s));
}

/** Texte nettoyé, à donner à l'IA ou au modèle de plat. */
export const cleanPlatText = (text: string) => platSegments(text).join(', ');

export interface PlatLocal { lines: SavedLine[]; missing: string[] }
const UNIT_NOUN = /^(?:tranches?|parts?|verres?|bols?|assiettes?(?: creuses?)?|cuill[èe]res?(?: à (?:soupe|caf[ée]))?|morceaux?|pi[èe]ces?|boules?|portions?|poign[ée]es?|pots?|barres?|canettes?|tasses?|bouteilles?|filets?|cuisses?|[ée]pis?|gousses?|rondelles?)\s+(?:de |d['’]|du |des )?/i;

/** « 3 pommes de terre, 2 tranches de jambon, 200 g de riz » -> lignes, sans IA (gratuit, instantané, marche hors ligne). */
export function localPlat(text: string): PlatLocal {
  const lines: SavedLine[] = [], missing: string[] = [];
  for (const seg of platSegments(text)) {
    let rest = seg, qty: number | null = null, grams: number | null = null;
    const num = rest.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|gr|grammes?|ml|cl|l|litres?)?\s*(?:de |d['’]|du |des )?/i);
    if (num) {
      const n = parseFloat(num[1].replace(',', '.')), u = (num[2] ?? '').toLowerCase();
      if (!u) qty = n; else if (/^(g|gr|gramme)/.test(u) || u === 'ml') grams = n; else if (u === 'kg' || u.startsWith('litre') || u === 'l') grams = n * 1000; else if (u === 'cl') grams = n * 10;
      rest = rest.slice(num[0].length);
    } else {
      const wd = rest.match(/^(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|demi|demie)\s+(?:(?:de |d['’])?)/i);
      if (wd) { qty = NUMS[wd[1].toLowerCase()]; rest = rest.slice(wd[0].length); }
      const half = rest.match(/^(?:une? )?demi[e]?\s+(?:de |d['’])?/i);
      if (!wd && half) { qty = 0.5; rest = rest.slice(half[0].length); }
    }
    rest = rest.replace(/^(?:un peu de|un peu d['’]|du|de la|de l['’]|des|de|d['’]|le|la|les|l['’])\s*/i, '').replace(UNIT_NOUN, '').trim();
    const name = rest || seg;
    const food = searchFoods(name, 1)[0];
    if (!food) { missing.push(seg); continue; }
    const un = unitsFor(food)[0];
    const g = grams ?? (un ? gramsOf(qty ?? un.dq ?? 1, un) : Math.round((qty ?? 1) * 100));
    lines.push({ food, grams: Math.round(g), unit: un ? { label: un.label, plural: un.plural, grams: un.grams } : undefined });
  }
  return { lines, missing };
}
