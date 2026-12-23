/**
 * Émoji d'un aliment d'après son nom (base locale, Ciqual, Open Food Facts, estimation d'Olos).
 * Règle : le mot-clé qui apparaît EN PREMIER dans le nom l'emporte (« Jus de pomme » -> jus, « Tarte aux pommes » -> tarte).
 * Pas d'émoji trompeur : sans correspondance sûre on renvoie null et l'écran affiche l'illustration dessinée de la catégorie.
 * Émojis limités à Unicode 13 (tous les téléphones Android récents les affichent).
 */
const R: [string, RegExp][] = [
  // boissons
  ['☕', /\bcafe\b|expresso|espresso|cappuccino|latte|moka/],
  ['🍵', /\bthe\b|infusion|tisane|matcha|rooibos/],
  ['🥤', /soda|cola|limonade|boisson gazeuse|boisson aux fruits|energisant|red bull|sirop|diabolo|boisson sucree|boisson rafraichissante|ice tea|the glace|tonic|schweppes/],
  ['🧃', /\bjus\b|nectar|smoothie/],
  ['🍺', /biere|\bcidre\b|panache|radler/],
  ['🍷', /\bvin\b|vin rouge|vin blanc|rose|champagne|prosecco|porto|sangria|kir\b/],
  ['🥃', /whisky|rhum|vodka|cognac|armagnac|gin\b|eau de vie|liqueur|alcool|digestif|pastis|cocktail|aperitif anise|aperitif a base/],
  ['💧', /\beau\b|eaux\b|perrier|evian|volvic|vittel|badoit|contrex|cristaline|san pellegrino|eau minerale|eau de source|eau gazeuse/],
  ['🥛', /\blait\b|boisson (au|a l.|a la) (soja|amande|avoine|riz|noisette|coco)|lait de|boisson (a base de|vegetale)|lactee|petit.?lait|lait ribot|kefir|chocolat chaud|cacao en poudre/],
  // laitages et oeufs
  ['🥣', /fromage blanc|fromage frais|petits? suisse|faisselle/],
  ['🧀', /fromage|camembert|brie|emmental|emmenthal|comte|gruyere|parmesan|mozzarella|chevre|roquefort|bleu|cheddar|raclette|grana|asiago|langres|avesne|reblochon|munster|maroilles|feta|mimolette|cantal|gouda|edam|ricotta|felicien|marcellin|rocamadour|brillat|chaource|neufchatel|epoisses|vacherin|mont d.or|livarot|pont.?l.eveque|ossau|laguiole|salers|abondance|etorki|tete de moine|gorgonzola|stilton|manchego|cabecou|picodon|banon|selles|mascarpone|boursin|port.?salut|babybel|vache qui rit|philadelphia|saint.?nectaire|tomme|morbier|beaufort|munster|cancoillotte|burrata|halloumi|pecorino|provolone|sainte.?maure|chabichou|crottin|\bbrebis/],
  ['🥚', /\boeufs?\b|omelette|oeuf|mayonnaise\b/],
  ['🍦', /\bglace|sorbet|cornet|esquimau|magnum|creme glacee|sundae/],
  ['🥣', /petales de|cereales (pour|petit)|yaourt|yogourt|skyr|fromage blanc|petit.?suisse|faisselle|creme fraiche|dessert lacte|flan|creme dessert|semoule au lait|riz au lait|yop|danette|panna cotta|mousse|compote|porridge|muesli|granola|cereales petit|flocons d.avoine|corn flakes|special k|chocapic|kellogg/],
  // viandes, poissons
  ['🍗', /cordon bleu|poulet|dinde|volaille|canard|pintade|chapon|poule|nuggets|cuisse|blanc de/],
  ['🥓', /bacon|lardons?|poitrine fumee|jambon|saucisson|chorizo|salami|charcuterie|\bpate (de |en croute|croute|forestier|breton|a la|\w+ de campagne)|foie gras|rillettes|mortadelle|coppa|bresaola|rosette|andouille|boudin|terrine|speck|prosciutto|pancetta|lard\b|jambonneau|knack|saucisse sec/],
  ['🌭', /saucisse|chipolata|merguez|hot.?dog|francfort|cervelas|diot|toulouse/],
  ['🥩', /boeuf|veau|steak|entrecote|bavette|rumsteck|faux.?filet|rosbif|agneau|mouton|porc|cote de|cotelette|escalope|filet mignon|roti|gigot|gibier|lapin|cheval|viande|hache|bourguignon|tournedos|onglet|araignee de boeuf|joue de|paleron|macreuse|rognon|foie\b|langue de|boudin noir|jarret|travers|echine|longe/],
  ['🐟', /saumon|thon|cabillaud|colin|merlu|sardine|maquereau|truite|poisson|breme|empereur|\bcorb\b|esturgeon|hareng|anchois|dorade|bar\b|lieu\b|sole\b|raie\b|mahi|bonite|haddock|eglefin|merlan|plie\b|rascasse|turbot|carrelet|chinchard|requin|congre|barbue|grondin|sprat|capelan|morue|flet|julienne|rouget|espadon|surimi|bar commun|loup\b|pangasius|tilapia|perche|brochet|carpe|anguille|lotte|limande|poisson pane|fish|tarama|oeufs de poisson|caviar|rillettes de/],
  ['🦐', /crevette|gambas|langoustine|homard|crabe|ecrevisse|langouste|bouquet|araignee de mer|tourteau|crustace/],
  ['🦪', /huitre|moule\b|moules\b|coquille|saint.?jacques|ormeau|palourde|coque\b|bigorneau|bulot|praire|coquillage|fruits de mer|calamar|encornet|seiche|poulpe|escargot/],
  // plats
  ['🍕', /pizza|calzone|flammekueche|tarte flambee/],
  ['🍔', /burger|hamburger|cheeseburger|big mac|whopper/],
  ['🌮', /tacos|burrito|fajita|enchilada|quesadilla|nachos|chili con carne/],
  ['🥙', /kebab|durum|gyros|shawarma|falafel|wrap|pita|sandwich grec|taboule/],
  ['🥪', /\bsandwichs?\b|pan bagnat|croque|panini|tramezzino|bagel|club\b/],
  ['🍣', /sushi|maki|sashimi|california|onigiri|temaki/],
  ['🍜', /ramen|nouille|pho\b|udon|soba|vermicelle de riz|soupe chinoise|pad thai|wok\b/],
  ['🍝', /spaghetti|tagliatelle|pates\b|penne|fusilli|macaroni|lasagne|ravioli|tortellini|gnocchi|carbonara|bolognaise|cannelloni|farfalle|linguine|torsade|coquillette|pasta|vermicelle|nouilles|spatzle|cappelletti/],
  ['🍚', /\briz\b|risotto|paella|riz cantonais|sushi rice|basmati|riz au|pilaf/],
  ['🍲', /soupe|veloute|potage|bouillon|pot.?au.?feu|ragout|cassoulet|choucroute|tartiflette|fondue|raclette|blanquette|navarin|daube|tajine|curry|chili|goulash|bouillabaisse|pot au feu|gratin|hachis|parmentier|brandade|moussaka|\bplats?\b|\bcuisine|\bprepare|potee|mijote|colombo|poelee|gaspacho|dahl|dal\b/],
  ['🥗', /salade|crudites|macedoine|coleslaw|taboule|salade composee|mesclun|roquette|laitue|mache|endive|cresson|chicoree|romaine|iceberg|pousses?\b|germes?\b|jeunes pousses/],
  ['🍟', /frites?\b|pommes? (de terre )?(frites|noisette|duchesse|dauphine|rissolees|sautees|allumettes)|potatoes|chips\b|croustille|beignet de|rosti|pringles|tuiles|crackers|bretzel|pop.?corn|cacahuete.? enrob|biscuit apero|bugles|monster munch|curly/],
  ['🥟', /\bbricks?\b|raviole chinoise|gyoza|dim sum|nem\b|samoussa|samosa|rouleau de printemps|bouchee|chausson|friand|feuillete|quiche|tarte salee|tourte|croissant au jambon|pizza roulee|empanada|knish|pierogi/],
  // pain, viennoiserie
  ['🥐', /croissant|pain au chocolat|pain aux raisins|chausson aux|viennoiserie|brioche|kouign|palmier|chouquette|danoise|escargot au|madeleine|pain au lait|briochette/],
  ['🥖', /baguette|pain\b|ficelle|batard|epi\b|boule\b|pain de campagne|pain complet|pain de mie|tartine|biscotte|pain grille|pain suedois|cracotte|wasa|harrys|toast|pain pita|pain burger|pain azyme|pain d.epices|tranche/],
  ['🥞', /crepe|galette bretonne|pancake|gaufre|blini|waffle|pate a crepes|crepe dentelle|galette de sarrasin/],
  ['🥨', /bretzel/],
  // sucré
  ['🍫', /chocolat|cacao|kinder|nutella|snickers|mars\b|twix|bounty|kitkat|toblerone|milka|lindt|ferrero|rocher|pepite|ovomaltine|barre chocolat|tablette|praline|pate a tartiner|choco|bueno|oreo|nesquik|banania/],
  ['🍪', /biscuit|cookie|sable|petit.?beurre|speculoos|gavottes|galette (bretonne|st michel)|barquette|lu\b|prince|belvita|spritz|tuile|macaron|financier|palet|boudoir|gaufrette|langue de chat|cantuccini|amaretti|nonnettes/],
  ['🍰', /chou a la creme|profiterole|gateau|tarte\b|tartelette|cake|quatre.?quarts|clafoutis|fondant|moelleux|brownie|muffin|cheesecake|tiramisu|eclair|mille.?feuille|religieuse|paris.?brest|forêt noire|foret noire|charlotte|savarin|baba|opera|saint.?honore|fraisier|framboisier|entremets|bûche|buche|far breton|financier|croustade|crumble|strudel|biscuit de savoie|genoise|pain de gênes/],
  ['🍩', /donut|beignet|churros|berlingot|bugne|merveille|chichi/],
  ['🍬', /bonbon|sucette|caramel|guimauve|chamallow|nougat|calisson|dragee|reglisse|haribo|fraise tagada|croco|jelly|gelifie|gomme|pate de fruits|berlingot|sucre d.orge|chewing|confiserie|pastille|tic tac|smarties|m&m|skittles|lollipop|fondant bonbon|loukoum|halva|mikado|sucre\b|sucres|edulcorant|miel|sirop d.erable|sirop d.agave|sirop de/],
  ['🍯', /\bmiel\b|confiture|gelee de|marmelade|pate a tartiner|creme de marron|sirop d.erable|sirop d.agave|coulis/],
  // fruits
  ['🥔', /pomme de terre|pommes de terre|patate|puree de (pomme|patate|legume|celeri|carotte|pois|potiron)|puree (mousline|de pdt)|gratin dauphinois|rosti|tartiflette|aligot|\bpdt\b|topinambour|manioc|igname|taro/],
  ['🍠', /patate douce/],
  ['🍎', /\bpommes?\b|pomme golden|granny|gala|fuji|reinette|pink lady|compote de pomme/],
  ['🍐', /\bpoires?\b|conference|williams|comice/],
  ['🍌', /banane|plantain/],
  ['🍊', /orange|clementine|mandarine|satsuma|tangerine|kumquat|bergamote|pomelo|pamplemousse|yuzu/],
  ['🍋', /citron|\blime\b|combava/],
  ['🍇', /raisin|\bsultanine|muscat|corinthe/],
  ['🍓', /fraise|framboise|griotte|groseille|mure\b|mures\b|cassis|gariguette|baies?\b|cranberry|canneberge|goji|airelle|mirtille/],
  ['🫐', /myrtille|bleuet/],
  ['🍒', /cerise|guigne|bigarreau/],
  ['🍑', /peche|nectarine|brugnon|abricot|prune\b|prunes\b|mirabelle|reine.?claude|pruneau|quetsche/],
  ['🥭', /mangue|papaye|goyave|litchi|fruit de la passion|carambole|physalis|fruit du dragon|nefle|jacquier|durian|ramboutan|tamarin/],
  ['🍍', /ananas/],
  ['🥥', /\bcoco\b|noix de coco|lait de coco|coprah/],
  ['🥝', /kiwi/],
  ['🍉', /pasteque/],
  ['🍈', /melon/],
  ['🍅', /tomate|ketchup|coulis de tomate|ratatouille|piperade|concentre de tomate|passata|bruschetta/],
  ['🥑', /avocat|guacamole/],
  ['🫒', /olive|tapenade|huile d.olive/],
  ['🥜', /cacahuete|arachide|noix\b|noisette|amande|pistache|noix de cajou|cajou|pecan|macadamia|noix du bresil|chataigne|marron|pignon|graine de|sesame|tournesol|lin\b|chia|courge.{0,8}graine|fruits? a coque|oleagineux|puree d.amande|beurre de cacahuete|tahini|muesli aux noix/],
  ['🌶️', /piment|harissa|sriracha|tabasco|poivre|epice|curry en poudre|paprika|curcuma|cumin|cannelle|gingembre|safran|muscade|cardamome|girofle|anis\b|badiane|vanille|sumac|za.atar|fenugrec|herbes de provence|ras el hanout|condiment/],
  ['🍲', /couscous/],
  ['🌾', /semoule|boulgour|ebly|quinoa|\borge\b|epeautre|millet|sarrasin/],
  // légumes
  ['🥕', /\blegumes?\b(?! secs?)/],
  ['🥕', /carotte|panais|rutabaga|navet|salsifis|cerfeuil tubereux/],
  ['🥦', /brocoli|romanesco|chou.?fleur|chou\b|choux\b|chou de bruxelles|chou rouge|chou vert|chou blanc|chou kale|kale|pak.?choi/],
  ['🥒', /concombre|cornichon|courgette|chayote|zucchini/],
  ['🫑', /poivron/],
  ['🍆', /aubergine/],
  ['🌽', /\bmais\b|epi de mais|pop.?corn|polenta|semoule de mais|maïs|mais doux/],
  ['🧅', /oignon|echalote|ciboulette|ciboule/],
  ['🧄', /\bail\b|aillet/],
  ['🍄', /champignon|cepe|girolle|truffe|morille|pleurote|shiitake|chanterelle|trompette de la mort|paris\b|cremini|portobello|lentin/],
  ['🥬', /epinard|blette|cardon|oseille|mesclun|bette|chou chinois|kale|pissenlit|feuilles?\b/],
  ['🌱', /petits? pois|\bpois\b|pois gourmand|haricot vert|haricots verts|pois mange.?tout|edamame|fève|feve|pois chiche/],
  ['🎃', /courge|potiron|citrouille|butternut|potimarron|giraumon|citrouille|pâtisson|patisson/],
  ['🌿', /persil|basilic|menthe|coriandre|thym|romarin|laurier|estragon|aneth|origan|sauge|herbes?\b|cerfeuil|sarriette|ciboulette/],
  ['🥫', /conserve|boite|appertise|haricot blanc|haricots? rouge|flageolet|lentille|feves?\b|haricot|legumineuse|pois casse|pois chiche|houmous|hummus|fèves|soja|tofu|tempeh|seitan|steak vegetal|proteine de soja|boisson soja/],
  // matières grasses, sauces, divers
  ['🧈', /beurre|margarine|matiere grasse|saindoux|graisse|ghee|flora|primevere|st hubert|tartare\b.*beurre/],
  ['🫒', /huile/],
  ['🥫', /sauce|vinaigre|moutarde|mayonnaise|vinaigrette|pesto|bearnaise|hollandaise|bechamel|beurre blanc|sauce soja|nuoc|worcestershire|aioli|rouille|tzatziki|ketchup/],
  ['🍯', /sirop|nappage|coulis|caramel liquide/],
  ['🥤', /whey|proteine en poudre|isolat|caseine|creatine|bcaa|gainer|mass gainer|shaker|complement alimentaire|poudre proteinee|boisson proteinee|bulk|nutrimuscle|impact whey|barre proteinee/],
  ['🍫', /barre\b|barres\b|barre de cereales|barre proteinee|snack bar|clif|nakd|bounty/],
  ['🥧', /pate brisee|pate feuilletee|pate sablee|fond de tarte|pate a tarte|pate a pizza|pate levee/],
  ['🌾', /farine|\bble\b|seigle|avoine|son de|amidon|fecule|maizena|levure|frik|germe de ble/],
  ['🍢', /yakitori|brochette|satay/],
  ['🌾', /\bmil\b|sorgho|amarante|boulgour|chapelure/],
  ['🍰', /meringue|canele|creme brulee|liegeois|\bgelee\b|mousse au|ile flottante/],
  ['🍕', /pissaladiere|focaccia/],
  ['🥧', /tielle/],
  ['🥬', /batavia|scarole/],
  ['🍐', /\bcoing/],
  ['🥜', /melange aperitif|aperitif de/],
  ['🧂', /\bsel\b|fleur de sel|bicarbonate|sel marin/],
  ['🍲', /\bmiso\b/],
  ['🍬', /fructose|glucose|dextrose|melasse/],
  ['🥛', /\bcreme (?!brulee|dessert|glacee|de marron|de cassis|de pruneaux)|^creme\b/],
  ['art:figue', /\bfigues?\b/],
  ['art:artichaut', /artichaut/],
  ['art:asperge', /asperge/],
  ['art:gombo', /gombo|okra/],
  ['art:rhubarbe', /rhubarbe/],
  ['art:radis', /\bradis|raifort|rave\b/],
  ['art:poireau', /poireau/],
  ['art:celeri', /celeri|fenouil/],
  ['art:algue', /kombu|wakame|dulse|fucus|spiruline|\bagar\b|\bnori\b|algue|lichen de mer|ascophylle/],
  ['art:canele', /canele|madeleine/],
  ['🍽️', /aliment moyen|plat compose|repas|menu\b|assiette|dejeuner|diner|buffet|entree\b/],
];

const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
const memo = new Map<string, string | null>();

function match(name: string): string | null {
  const hit = memo.get(name);
  if (hit !== undefined) return hit;
  const n = strip(name);
  let best: string | null = null, bestPos = 1e9, bestRule = 1e9;
  R.forEach(([e, re], i) => {
    const m = re.exec(n);
    if (m && (m.index < bestPos || (m.index === bestPos && i < bestRule))) { best = e; bestPos = m.index; bestRule = i; }
  });
  memo.set(name, best);
  return best;
}
/** Émoji de l'aliment, ou null quand aucun ne correspond de façon sûre. */
export function foodEmoji(name: string): string | null { const m = match(name); return m && !m.startsWith('art:') ? m : null; }
/** Identifiant d'une illustration dessinée (aliment courant sans émoji), ou null. */
export function foodArtId(name: string): string | null { const m = match(name); return m && m.startsWith('art:') ? m.slice(4) : null; }
