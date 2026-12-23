import React from 'react';
import Svg, { Path, G } from 'react-native-svg';
import { Text, View } from 'react-native';
import { foodArtId, foodEmoji } from './lib/foodEmoji';
import { FoodArt } from './foodArt';
import { c } from './ui';

/**
 * Icônes d'aliments au trait fin, style LED blanc (comme les illustrations d'exercices) : une icône par catégorie.
 * Tout aliment, quelle que soit sa source (base locale, Ciqual, Open Food Facts, estimation d'Olos), reçoit l'icône
 * de sa catégorie, déduite de son nom. Repère 24 x 24.
 */
export type FoodCat =
  | 'pomme' | 'banane' | 'agrume' | 'baies' | 'tropical' | 'salade' | 'carotte' | 'tomate' | 'chou' | 'champignon' | 'patate' | 'oignon' | 'mais'
  | 'legumineuse' | 'pain' | 'tranche' | 'viennoiserie' | 'riz' | 'pates' | 'cereale' | 'pizza' | 'burger' | 'plat' | 'frites' | 'soupe'
  | 'volaille' | 'boeuf' | 'charcuterie' | 'poisson' | 'coquillage' | 'oeuf' | 'lait' | 'yaourt' | 'fromage' | 'huile' | 'noix' | 'tofu'
  | 'bonbon' | 'chocolat' | 'gateau' | 'glace' | 'biscuit' | 'eau' | 'cafe' | 'jus' | 'soda' | 'biere' | 'vin' | 'proteine' | 'barre'
  | 'sauce' | 'confiture' | 'compote' | 'defaut';

const ICONS: Record<FoodCat, string[]> = {
  pomme: ['M12 7c-2-1.5-6-1-6 4 0 4 2.5 9 6 9s6-5 6-9c0-5-4-5.5-6-4z', 'M12 7c0-2 1-3.5 2.5-4'],
  banane: ['M5 7c0 8 5 13 14 12 1-.2 1-1 .3-1.3C13 17 10 13 9.5 7 9.3 5.8 5 5.6 5 7z'],
  agrume: ['M12 20a7 7 0 100-14 7 7 0 000 14z', 'M12 6c0-1.5 1-2.5 2.5-3', 'M12 13l4-3M12 13l-4-3M12 13v5'],
  baies: ['M9 15a3.5 3.5 0 100-.01', 'M15 15a3.5 3.5 0 100-.01', 'M12 10a3.5 3.5 0 100-.01', 'M12 6.5V3'],
  tropical: ['M9 11c0-2 6-2 6 0v7c0 3-6 3-6 0z', 'M12 9V4M9.5 5.5L12 8l2.5-2.5', 'M10 14l4 2M10 17l4-2'],
  salade: ['M12 20V10', 'M12 14c-5 0-8-3-8-8 5 0 8 3 8 8z', 'M12 12c4 0 7-2 7-7-4 0-7 2-7 7z'],
  carotte: ['M5 20L14 8.5a2.2 2.2 0 013.5 3.5z', 'M15 7l1.5-4M17 9l4-2M16 8l2.5-3.5', 'M9 15l2 1.5'],
  tomate: ['M12 8c5-1 9 2 8 7s-5 6-8 6-7-1-8-6 3-8 8-7z', 'M12 8V5M9.5 6.5L12 8l2.5-1.5'],
  chou: ['M6 14a3.5 3.5 0 011.5-6.5A4 4 0 0112 4a4 4 0 014.5 3.5A3.5 3.5 0 0118 14z', 'M10 14v6h4v-6'],
  champignon: ['M4 12a8 7 0 0116 0z', 'M10 12v6a2 2 0 004 0v-6'],
  patate: ['M5 12c0-4 4-6 8-6s7 3 6 7-5 6-9 5-5-2-5-6z', 'M9 11h.01M14 14h.01M12 9h.01'],
  oignon: ['M12 21c-4 0-7-3-7-7 0-3 3-5 5-8l2-3 2 3c2 3 5 5 5 8 0 4-3 7-7 7z', 'M12 8v13'],
  mais: ['M12 3c3 0 4 3 4 8s-1 9-4 10c-3-1-4-5-4-10s1-8 4-8z', 'M12 6v14M9 10h6M9 14h6'],
  legumineuse: ['M4 8c6-6 16-3 16 3-6 8-14 6-16-3z', 'M8 10h.01M12 11h.01M16 11h.01'],
  pain: ['M4 11a4 4 0 014-4h8a4 4 0 014 4v8H4z', 'M8 12l2 3M12 12l2 3M16 12l1 2'],
  tranche: ['M5 10a4 4 0 014-4h6a4 4 0 014 4v10H5z', 'M9 12h6'],
  viennoiserie: ['M3 15c0-4 4-7 9-7s9 3 9 7c-3 1-6-1-9-1s-6 2-9 1z', 'M8 10l2 4M12 9v5M16 10l-2 4'],
  riz: ['M4 11h16a8 8 0 01-16 0z', 'M9 8c1-2 2-2 3 0 1-2 2-2 3 0', 'M9 21h6'],
  pates: ['M4 12h16a8 7 0 01-16 0z', 'M7 9c2-3 3 1 5-2s3 2 5-1', 'M9 20h6'],
  cereale: ['M12 21V8', 'M12 8c-2-1-3-3-3-5 2 1 3 3 3 5z', 'M12 8c2-1 3-3 3-5-2 1-3 3-3 5z', 'M12 14c-3-.5-4-2.5-4-4.5 3 .5 4 2.5 4 4.5z', 'M12 14c3-.5 4-2.5 4-4.5-3 .5-4 2.5-4 4.5z'],
  pizza: ['M3 7c6-4 12-4 18 0L12 21z', 'M9 9h.01M14 9h.01M12 14h.01'],
  burger: ['M4 10a8 6 0 0116 0z', 'M4 14h16', 'M5 17h14a3 3 0 01-3 3H8a3 3 0 01-3-3z'],
  plat: ['M3 18h18', 'M5 18a7 7 0 0114 0', 'M12 8V6M10.5 6h3'],
  frites: ['M5 10h14l-1.5 11h-11z', 'M8 10l-1-6M11 10V3M14 10l.5-6M17 10l1.5-5'],
  soupe: ['M4 12h16a8 8 0 01-16 0z', 'M9 3c1 1 0 2 1 3M14 3c1 1 0 2 1 3', 'M9 21h6'],
  volaille: ['M16 3a5 5 0 013.5 8.5C17 14 14 14 12 12s-2-5.5.5-8c1-.9 2.3-1 3.5-1z', 'M12 12l-7 7', 'M3.5 17.5a1.5 1.5 0 102.5 2', 'M5 21.5a1.5 1.5 0 102-2'],
  boeuf: ['M5 9c0-4 5-5 9-4s7 3 5 8-5 7-9 6-5-6-5-10z', 'M10 10a2 2 0 104 0 2 2 0 00-4 0'],
  charcuterie: ['M5 17L17 5a2.8 2.8 0 014 4L9 21a2.8 2.8 0 01-4-4z', 'M9 13l2 2'],
  poisson: ['M3 12c3-5 9-6 13-3l5-3v12l-5-3c-4 3-10 2-13-3z', 'M7 11h.01'],
  coquillage: ['M4 17a8 10 0 0116 0z', 'M12 7v10M8 9v8M16 9v8', 'M8 21h8'],
  oeuf: ['M12 3c4 0 6.5 6 6.5 10a6.5 6.5 0 01-13 0C5.5 9 8 3 12 3z', 'M9 14a3 3 0 003 3'],
  lait: ['M8 3h8l2 4v14H6V7z', 'M6 7h12', 'M9 12h6v4H9z'],
  yaourt: ['M5 7h14l-2 14H7z', 'M4 7h16', 'M8 4h8'],
  fromage: ['M3 10l18-5v13H3z', 'M8 14h.01M14 12h.01M16 16h.01'],
  huile: ['M10 3h4v4l2 3v10H8V10l2-3z', 'M8 14h8'],
  noix: ['M12 4c5 0 8 3 8 8s-3 8-8 8-8-3-8-8 3-8 8-8z', 'M12 4c-2 3-2 13 0 16'],
  tofu: ['M4 9l8-4 8 4v8l-8 4-8-4z', 'M4 9l8 4 8-4M12 13v8'],
  bonbon: ['M9 9h6v6H9z', 'M9 12L4 8v8z', 'M15 12l5-4v8z'],
  chocolat: ['M5 4h14v16H5z', 'M5 9h14M5 14h14M10 4v16M15 4v16'],
  gateau: ['M6 12h12l-1.5 8h-9z', 'M5 12a7 5 0 0114 0', 'M12 4v3'],
  glace: ['M8 11l4 10 4-10', 'M8 11a4 4 0 118 0z', 'M12 3v2'],
  biscuit: ['M12 3a9 9 0 109 9 4 4 0 01-4-4 4 4 0 01-5-5z', 'M9 10h.01M14 14h.01M8 15h.01'],
  eau: ['M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z', 'M9 15a3 3 0 003 3'],
  cafe: ['M5 9h11v6a5 5 0 01-5 5h-1a5 5 0 01-5-5z', 'M16 11h2a2 2 0 010 4h-2', 'M8 3c1 1 0 2 1 3M12 3c1 1 0 2 1 3'],
  jus: ['M7 7h10l-1.5 14h-7z', 'M7 11h10', 'M13 7l2-4h3'],
  soda: ['M8 4h8v16H8z', 'M8 7h8M8 17h8', 'M9 4a3 1 0 006 0'],
  biere: ['M5 6h11v14H5z', 'M16 9h3v6h-3', 'M5 6a3 3 0 013-3 3 3 0 014 1 3 3 0 014 2'],
  vin: ['M8 3h8c0 6-1 9-4 9s-4-3-4-9z', 'M12 12v8M8 21h8'],
  proteine: ['M7 3h10v4H7z', 'M6 7h12v14H6z', 'M9 12h6M9 16h6'],
  barre: ['M5 8h14v8H5z', 'M2 10l3 2-3 2M22 10l-3 2 3 2'],
  sauce: ['M7 8h10v12H7z', 'M8 5h8v3H8z', 'M10 13h4'],
  confiture: ['M7 8h10v12H7z', 'M9 5h6v3H9z', 'M7 12h10M10 15c0 1.5 4 1.5 4 0'],
  compote: ['M7 7h10v13H7z', 'M9 4h6v3H9z', 'M12 11c-1-.6-3-.3-3 1.8 0 1.6 1 3.2 3 3.2s3-1.6 3-3.2c0-2.1-2-2.4-3-1.8z'],
  defaut: ['M6 3v7a2 2 0 004 0V3M8 3v18', 'M17 3c-2 2-3 5-3 8h3v10'],
};

/** Règles ordonnées : la première qui correspond au nom (sans accents, en minuscules) donne la catégorie. */
const RULES: [FoodCat, RegExp][] = [
  ['proteine', /whey|proteine en poudre|shaker|creatine|isolat|caseine|gainer|bcaa/],
  ['barre', /barre (proteinee|de cereales|energetique)|barre |snack bar|muesli bar/],
  ['pizza', /pizza|flammekueche|tarte flambee|calzone/],
  ['burger', /burger|hamburger|cheeseburger|big mac|whopper|sandwich|kebab|tacos|wrap|panini|hot.?dog|croque/],
  ['frites', /frite|potatoes|nuggets? de pomme|chips|beignet|croquette|rosti/],
  ['soupe', /soupe|veloute|potage|bouillon|consomme|gaspacho|bisque/],
  ['glace', /glace|sorbet|esquimau|cornet|creme glacee|magnum|frozen/],
  ['chocolat', /chocolat|cacao|nutella|kinder|snickers|mars|twix|bounty|kitkat|praline|ganache|pate a tartiner/],
  ['bonbon', /bonbon|sucre|confiserie|caramel|guimauve|reglisse|jelly|haribo|nougat|sucette|pate de fruit/],
  ['biscuit', /biscuit|cookie|sable|galette|gaufrette|speculoos|oreo|craquelin|petit beurre|palet/],
  ['gateau', /gateau|cake|brownie|muffin|tarte|cupcake|flan|clafoutis|eclair|macaron|mille-feuille|tiramisu|cheesecake|brioche|crepe|gaufre|pancake|pudding|mousse|creme dessert|dessert/],
  ['viennoiserie', /croissant|pain au chocolat|pain aux raisins|viennoiserie|chausson|danish/],
  ['tranche', /pain de mie|toast|biscotte|tranche de pain|pain grille|pain complet|pain semi|pain aux cereales|pain(s)? (au|de|special)/],
  ['pain', /pain|baguette|ficelle|boule|bagel|pita|naan|focaccia|ciabatta|brioche/],
  ['pates', /pates\b|spaghetti|tagliatelle|macaroni|penne|fusilli|lasagne|nouille|raviol|gnocchi|vermicelle|ramen|couscous|semoule|boulgour|boulgur/],
  ['riz', /\briz\b|risotto|paella|sushi|maki|basmati/],
  ['cereale', /cereale|flocon|avoine|muesli|granola|corn flakes|ble\b|orge|epeautre|seigle|farine|son d|quinoa|millet|sarrasin|polenta|chapelure|amidon|maizena/],
  ['chou', /haricots? verts?|petits? pois/],
  ['legumineuse', /lentille|pois chiche|haricot|feve|pois cass|flageolet|legumineuse|soja|edamame|houmous|hummus|petits? pois|falafel/],
  ['tofu', /tofu|tempeh|seitan|steak vegetal|proteine de soja|vegetarien|vegan|vegetal/],
  ['volaille', /poulet|dinde|canard|volaille|pintade|oie|cailles?|cuisse|blanc de|escalope de (poulet|dinde)|nugget/],
  ['charcuterie', /jambon|saucisse|saucisson|chorizo|lardon|bacon|merguez|boudin|pate de|rillette|mortadelle|salami|bresaola|charcuterie|andouille|knack|chipolata|cervelas|coppa|rosette|speck|terrine|foie gras|poitrine|lard\b/],
  ['boeuf', /boeuf|steak|viande|veau|porc|agneau|mouton|cote |cotelette|entrecote|rumsteck|faux.?filet|bavette|rosbif|gigot|gibier|lapin|cheval|abat|rognon|langue|bourguignon|tartare/],
  ['coquillage', /crevette|crabe|homard|langoustine|moule|huitre|coquille|saint.?jacques|calamar|poulpe|seiche|crustace|fruits de mer|surimi|coque|bulot|escargot|palourde/],
  ['poisson', /poisson|saumon|thon|cabillaud|colin|merlu|sardine|maquereau|truite|dorade|bar\b|lieu|sole|hareng|anchois|morue|raie|lotte|flet|tilapia|pangasius|fish|haddock|rouget|espadon|poutargue|caviar|tarama|crabe/],
  ['oeuf', /\boeuf|omelette|oeufs|jaune d|blanc d.?oeuf|mayonnaise maison/],
  ['yaourt', /yaourt|yogourt|yoghourt|skyr|fromage blanc|faisselle|petit.?suisse|kefir|dessert lacte|creme|lait fermente|danone|activia|yop/],
  ['fromage', /fromage|emmental|comte|camembert|brie|chevre|mozzarella|parmesan|gruyere|roquefort|raclette|cheddar|feta|ricotta|mascarpone|maroilles|reblochon|cantal|edam|gouda|bleu|boursin|babybel|vache qui rit|kiri|philadelphia|fondue|tomme|munster|beaufort|burrata/],
  ['lait', /\blait|milk|boisson (vegetale|a l)|avoine drink|lait d|chocolat chaud|milkshake|latte/],
  ['huile', /huile|beurre|margarine|graisse|saindoux|ghee|matiere grasse|vinaigrette|oil/],
  ['noix', /noix|amande|noisette|cacahuete|pistache|cajou|pecan|macadamia|graine|sesame|tournesol|chia|lin\b|pignon|oleagineux|beurre de (cacahuete|amande)|peanut|fruits secs|raisin sec|datte|figue seche|abricot sec|pruneau/],
  ['compote', /compote|puree de fruit|fruits au sirop|gourde|pomme-?fraise/],
  ['confiture', /confiture|miel|gelee|marmelade|sirop|creme de marron|sucre de|agave|puree de/],
  ['sauce', /sauce|ketchup|moutarde|mayonnaise|soja sauce|pesto|epice|sel|poivre|herbe|vinaigre|bouillon cube|condiment|cornichon|olive|harissa|sambal|tabasco|curry|paprika|cumin|aioli|tapenade|guacamole|salsa|assaisonnement|aromate|ail\b/],
  ['soda', /soda|cola|coca|pepsi|fanta|sprite|limonade|boisson gazeuse|energy|red bull|monster|schweppes|orangina|ice tea|the glace|boisson (energisante|sucree)|tonic|perrier|sirop de/],
  ['jus', /jus |jus$|smoothie|nectar|citronnade|multivitamin/],
  ['biere', /biere|cidre|lager|ipa|blonde|brune|panache|radler/],
  ['vin', /\bvin\b|champagne|prosecco|whisky|vodka|rhum|gin\b|cognac|pastis|liqueur|aperitif|spiritueux|alcool|cocktail|martini|porto|cremant|rose\b|bordeaux|bourgogne|sangria/],
  ['cafe', /cafe|expresso|espresso|cappuccino|the\b|tisane|infusion|chicoree|matcha|cafeine/],
  ['eau', /\beau\b|evian|vittel|volvic|contrex|cristaline|badoit|eau minerale|eau de source|eau gazeuse|vichy|san pellegrino/],
  ['patate', /pommes? de terre|patate|puree|gratin|dauphinois|rosti|topinambour|manioc|igname|tubercule|tapioca|chataigne|marron/],
  ['champignon', /champignon|cepe|girolle|truffe|shiitake|morille|pleurote|cèpe/],
  ['mais', /\bmais\b|pop.?corn|epi de/],
  ['oignon', /oignon|echalote|poireau|ail\b|ciboul|fenouil|celeri|asperge|artichaut|endive/],
  ['carotte', /carotte|navet|radis|betterave|panais|rutabaga|salsifis|courge|potiron|citrouille|butternut|potimarron|rave/],
  ['tomate', /tomate|poivron|piment|aubergine|courgette|concombre|cornichon|avocat|ratatouille|piperade|gaspacho/],
  ['chou', /chou|brocoli|choux|romanesco|chou-fleur|brocolis|haricot vert|haricots verts|petit pois|legume|legumes|poelee|macedoine|jardiniere|epinard|blette|cardon/],
  ['salade', /salade|laitue|roquette|mache|mesclun|cresson|persil|basilic|menthe|coriandre|ciboulette|thym|romaine|chicoree|iceberg|pousse|germe|feuille|cru(dites)?/],
  ['banane', /banane|plantain|figue\b/],
  ['agrume', /orange|citron|clementine|mandarine|pamplemousse|pomelo|kumquat|lime|bergamote|agrume|yuzu|combava|satsuma/],
  ['baies', /fraise|framboise|myrtille|cassis|mure|groseille|cerise|raisin|baie|cranberry|canneberge|goji|airelle|grenade|griotte|prune|mirabelle|reine.?claude|cassis/],
  ['tropical', /ananas|mangue|kiwi|papaye|fruit de la passion|goyave|litchi|noix de coco|coco\b|melon|pasteque|physalis|kaki|fruit du dragon|carambole|grenade|tropical|nectarine|peche|abricot|poire|fruit/],
  ['pomme', /pomme\b|pommes\b|poire|coing/],
  ['plat', /plat|cuisine|prepare|salade composee|gratin|quiche|lasagne|hachis|parmentier|cassoulet|couscous|tajine|chili|curry|riz cantonais|taboule|tartiflette|croque|brandade|choucroute|pot.?au.?feu|blanquette|ravioli|cannelloni|boulette|quenelle|poelee|menu|repas|nems?|samossa|empanada|bo bun|pad thai|bolognaise|carbonara/],
];

const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');

const memo = new Map<string, FoodCat>();
/** Catégorie d'icône d'un aliment d'après son nom (mémorisée). */
export function foodCategory(name: string): FoodCat {
  const hit = memo.get(name);
  if (hit) return hit;
  const n = strip(name);
  // Le premier mot-clé du nom l'emporte (ex. « Jus de pomme » -> jus, « Tarte aux pommes » -> gateau).
  let best: FoodCat = 'defaut', bestPos = 1e9, bestRule = 1e9;
  RULES.forEach(([cat, re], i) => {
    const m = re.exec(n);
    if (m && (m.index < bestPos || (m.index === bestPos && i < bestRule))) { best = cat; bestPos = m.index; bestRule = i; }
  });
  memo.set(name, best);
  return best;
}

/** Icône LED blanche (trait fin + halo violet doux). */
export function FoodIcon({ name, cat, size = 28, color = '#F4F1FF', glow = true }: { name?: string; cat?: FoodCat; size?: number; color?: string; glow?: boolean }) {
  const paths = ICONS[cat ?? foodCategory(name ?? '')];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {glow && <G opacity={0.35}>{paths.map((d, i) => <Path key={'g' + i} d={d} stroke={c.accent} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />)}</G>}
      {paths.map((d, i) => <Path key={i} d={d} stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}

/** Pastille sombre arrondie portant l'icône, à placer à gauche d'une ligne d'aliment. */
/** Le dessin seul d'un aliment, sans pastille : émoji, sinon illustration, sinon icône au trait. */
export function FoodGlyph({ name, size }: { name: string; size: number }) {
  const emoji = foodEmoji(name), art = emoji ? null : foodArtId(name);
  return emoji ? <Text allowFontScaling={false} style={{ fontSize: size, lineHeight: size * 1.22, includeFontPadding: false, textAlign: 'center' }}>{emoji}</Text> : art ? <FoodArt id={art} size={size * 1.18} /> : <FoodIcon name={name} size={size * 1.15} />;
}
export function FoodBadge({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: 'rgba(124,92,255,0.10)', borderWidth: 1, borderColor: 'rgba(160,140,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
      <FoodGlyph name={name} size={size * 0.54} />
    </View>
  );
}
export const FOOD_CATEGORIES = Object.keys(ICONS) as FoodCat[];
