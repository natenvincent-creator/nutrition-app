#!/usr/bin/env python3
"""Garde-manger de la Cuisine : valeurs pour 100 g recopiées de la table Ciqual (src/data/ciqual.json) dans src/data/pantry.ts.
Pourquoi un fichier à part : l'app n'a pas à parcourir les 3 341 aliments pour afficher une recette.
Usage : python3 scripts/cuisine/pantry.py   (à relancer après l'ajout d'un ingrédient)
Colonnes : clé | source (code Ciqual, ou valeurs kcal/P/G/L/fibres quand Ciqual ne l'a pas) | nom | avec article | rôle | rayon | régimes | unité (g, singulier, pluriel) | remplaçants
Rôle : p protéines, c féculents, f gras, v légumes et fruits, s assaisonnement. Rayon : frais, sec, fl (fruits et légumes), base (supposé déjà au placard).
Régimes : m viande, k porc, w poisson, l lactose, e œuf, g gluten, h miel."""
import json, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = {r[0]: r for r in json.load(open(os.path.join(ROOT, 'src/data/ciqual.json')))}
ROWS = '''
riz|9100|Riz basmati, cru|le riz|c|sec||||
nouilles|9900|Nouilles de riz, crues|les nouilles|c|sec||||
pates|9810|Pâtes, crues|les pâtes|c|sec|g||patesc
patesc|9870|Pâtes complètes, crues|les pâtes complètes|c|sec|g||pates
semoule|9681|Semoule à couscous, crue|la semoule|c|sec|g||
boulgour|9690|Boulgour, cru|le boulgour|c|sec|g||
quinoa|9340|Quinoa, cru|le quinoa|c|sec|||
avoine|32140|Flocons d'avoine|les flocons d'avoine|c|sec|g|||
farine|9410|Farine de blé|la farine|c|sec|g|15,c. à soupe,c. à soupe|
pdt|4008|Pommes de terre|les pommes de terre|c|fl||120,pomme de terre,pommes de terre|
patate|4101|Patate douce|la patate douce|c|fl||250,patate douce,patates douces|
gnocchi|26264|Gnocchis de pomme de terre|les gnocchis|c|frais|g||
wrap|7815|Galettes de blé (wraps)|les galettes|c|sec|g|62,galette,galettes|
pain|7110|Pain complet|le pain|c|sec|g|45,tranche,tranches|
pita|7180|Pain pita|les pitas|c|sec|g|75,pita,pitas|
bun|265/8/47/4/2.5|Pain à burger|les pains|c|sec|g|65,pain,pains|
poulet|36017|Filet de poulet|le poulet|p|frais|m|150,filet,filets|dinde
dinde|36304|Escalope de dinde|la dinde|p|frais|m|130,escalope,escalopes|poulet
boeufh|6250|Bœuf haché 5 % MG|le bœuf haché|p|frais|m|125,steak,steaks|
rumsteck|6206|Rumsteck|le bœuf|p|frais|m||
porc|28204|Filet mignon de porc|le filet mignon|p|frais|mk||
jambon|28900|Jambon blanc|le jambon|p|frais|mk|40,tranche,tranches|dindon
dindon|36304|Blanc de dinde en tranches|le blanc de dinde|p|frais|m|40,tranche,tranches|jambon
saumon|26036|Pavé de saumon|le saumon|p|frais|w|140,pavé,pavés|
cabillaud|26043|Dos de cabillaud|le cabillaud|p|frais|w|150,dos,dos|merlu
merlu|26044|Filet de merlu|le merlu|p|frais|w|150,filet,filets|cabillaud
thon|26039|Thon au naturel, égoutté|le thon|p|sec|w|112,boîte,boîtes|
crevettes|10038|Crevettes crues décortiquées, surgelées|les crevettes|p|frais|w||
oeuf|22000|Œufs|les œufs|p|frais|e|50,œuf,œufs|
tofu|20904|Tofu ferme|le tofu|p|frais|||
lentcorail|20535|Lentilles corail|les lentilles corail|p|sec|||
lentv|20587|Lentilles vertes, cuites|les lentilles|p|sec|||
chiche|20532|Pois chiches, égouttés|les pois chiches|p|sec|||
rouges|20524|Haricots rouges, égouttés|les haricots rouges|p|sec|||
skyr|63/11/4/0.2/0|Skyr nature|le skyr|p|frais|l||fblanc
fblanc|19646|Fromage blanc 3 %|le fromage blanc|p|frais|l||skyr
whey|390/78/8/6/0|Whey vanille|la whey|p|sec|l|30,dose,doses|
lait|19041|Lait demi-écrémé|le lait|s|frais|l||soja
soja|40/3.3/1.5/1.8/0.4|Boisson soja|la boisson soja|s|sec|||lait
feta|12066|Feta|la feta|f|frais|l||chevre
chevre|12812|Bûche de chèvre|le chèvre|f|frais|l||feta
mozza|19590|Mozzarella|la mozzarella|f|frais|l|125,boule,boules|
emmental|12118|Emmental râpé|l'emmental|f|frais|l||
parmesan|12120|Parmesan|le parmesan|f|frais|l||
creme|19431|Crème légère épaisse|la crème|f|frais|l|20,c. à soupe,c. à soupe|
coco|18041|Lait de coco|le lait de coco|f|sec|||
beurre|16400|Beurre|le beurre|f|frais|l||
olive|17270|Huile d'olive|l'huile d'olive|f|base||10,c. à soupe,c. à soupe|
cacahuete|15202|Beurre de cacahuète|le beurre de cacahuète|f|sec||16,c. à soupe,c. à soupe|
tahin|15203|Tahin|le tahin|f|sec||15,c. à soupe,c. à soupe|
amande|15000|Amandes|les amandes|f|sec|||noix
noix|15005|Noix|les noix|f|sec|||amande
cajou|15054|Noix de cajou|les noix de cajou|f|sec|||amande
chia|15047|Graines de chia|les graines de chia|f|sec||10,c. à soupe,c. à soupe|
sesame|15010|Graines de sésame|le sésame|s|base||5,c. à café,c. à café|
avocat|13004|Avocat|l'avocat|f|fl||140,avocat,avocats|
houmous|25621|Houmous|le houmous|f|frais|||
pesto|11179|Pesto|le pesto|f|sec|l|15,c. à soupe,c. à soupe|
olives|13032|Olives noires|les olives|f|sec|||
choco|31074|Chocolat noir 70 %|le chocolat|f|sec|||
cacao|18100|Cacao sans sucre|le cacao|s|sec||5,c. à soupe,c. à soupe|
tomate|20584|Tomates|les tomates|v|fl||120,tomate,tomates|
cerise|20172|Tomates cerises|les tomates cerises|v|fl|||
puree|20170|Purée de tomate|la purée de tomate|v|sec|||
concentre|20068|Concentré de tomate|le concentré de tomate|s|sec||15,c. à soupe,c. à soupe|
oignon|20034|Oignon|l'oignon|v|fl||100,oignon,oignons|
oignonr|20238|Oignon rouge|l'oignon rouge|v|fl||100,oignon,oignons|
ail|11000|Ail|l'ail|s|fl||4,gousse,gousses|
gingembre|11074|Gingembre frais|le gingembre|s|fl|||
carotte|20009|Carottes|les carottes|v|fl||110,carotte,carottes|
courgette|20020|Courgette|la courgette|v|fl||200,courgette,courgettes|
poivron|20087|Poivron rouge|le poivron|v|fl||160,poivron,poivrons|
brocoli|20057|Brocoli|le brocoli|v|fl|||hvert
hvert|20061|Haricots verts|les haricots verts|v|fl|||brocoli
epinard|20270|Jeunes pousses d'épinards|les épinards|v|fl|||
champi|20056|Champignons de Paris|les champignons|v|fl|||
pois|20084|Petits pois surgelés|les petits pois|v|frais|||
mais|20066|Maïs doux, égoutté|le maïs|v|sec|||
concombre|20019|Concombre|le concombre|v|fl||300,concombre,concombres|
salade|20171|Salade romaine|la salade|v|fl|||
choux|20014|Chou rouge|le chou rouge|v|fl|||
citron|2028|Jus de citron|le citron|s|fl||40,citron,citrons|
citronv|2030|Jus de citron vert|le citron vert|s|fl||30,citron vert,citrons verts|
banane|13005|Banane|la banane|v|fl||120,banane,bananes|
pomme|13039|Pomme|la pomme|v|fl||150,pomme,pommes|
myrtille|13028|Myrtilles|les myrtilles|v|fl|||framboise
framboise|13015|Framboises|les framboises|v|fl|||myrtille
datte|13011|Dattes dénoyautées|les dattes|c|sec||8,datte,dattes|
miel|31008|Miel|le miel|s|base|h|10,c. à café,c. à café|erable
erable|31034|Sirop d'érable|le sirop d'érable|s|base||10,c. à café,c. à café|miel
sauces|11104|Sauce soja|la sauce soja|s|base|g|15,c. à soupe,c. à soupe|
moutarde|11021|Moutarde à l'ancienne|la moutarde|s|base||10,c. à café,c. à café|
vinaigre|11018|Vinaigre|le vinaigre|s|base||10,c. à soupe,c. à soupe|
cornichon|11004|Cornichons|les cornichons|s|sec|||
bouillon|11041|Bouillon de légumes en cube|le bouillon|s|base||10,cube,cubes|
levure|11046|Levure chimique|la levure|s|base||11,sachet,sachets|
curry|11005|Curry en poudre|le curry|s|base||3,c. à café,c. à café|
paprika|11049|Paprika fumé|le paprika|s|base||3,c. à café,c. à café|
cumin|11042|Cumin moulu|le cumin|s|base||3,c. à café,c. à café|
cannelle|11025|Cannelle|la cannelle|s|base||2,c. à café,c. à café|
herbes|11060|Herbes de Provence|les herbes de Provence|s|base||2,c. à café,c. à café|
vanille|11065|Extrait de vanille|la vanille|s|base||4,c. à café,c. à café|
maizena|9510|Fécule de maïs|la fécule|s|base||8,c. à soupe,c. à soupe|
persil|11014|Persil|le persil|s|fl|||
coriandre|11094|Coriandre|la coriandre|s|fl|||
basilic|11033|Basilic|le basilic|s|fl|||
'''.strip().split('\n')
MK = ['fiber', 'sugar', 'sodium', 'calcium', 'iron', 'magnesium', 'zinc', 'potassium', 'vitD', 'b12']
r1 = lambda x: round(x, 2 if x < 10 else 1)
out = []
for line in ROWS:
    k, src, name, art, role, shop, diet, unit, alt = (line.split('|') + [''] * 9)[:9]
    if '/' in src:
        kc, p, g, f, fib = map(float, src.split('/')); mi = {'fiber': fib} if fib else {}
    else:
        if src not in D: sys.exit(f'code Ciqual inconnu : {k} {src}')
        r = D[src]; kc, p, g, f = [float(x or 0) for x in r[2:6]]
        mi = {m: r1(float(v)) for m, v in zip(MK, r[6:16]) if v is not None}
    o = dict(name=name, art=art, role=role, shop=shop, kcal=round(kc), protein=r1(p), carbs=r1(g), fat=r1(f), micros=mi)
    if diet: o['diet'] = diet
    if unit: u = unit.split(','); o['unit'] = [float(u[0]) if '.' in u[0] else int(u[0]), u[1], u[2]]
    if alt: o['alt'] = alt.split(',')
    out.append(f"  {k}: {json.dumps(o, ensure_ascii=False)},")
head = '''// Fichier généré par scripts/cuisine/pantry.py : ne pas modifier à la main.
// Source : Anses, table Ciqual (skyr, whey, boisson soja et pain à burger : valeurs d'étiquettes courantes).
import { Macros, Micros } from '../types';
/** Un ingrédient de la Cuisine, valeurs pour 100 g. role : p protéines, c féculents, f gras, v légumes et fruits, s assaisonnement. diet : m viande, k porc, w poisson, l lactose, e œuf, g gluten, h miel. */
export interface Ingredient extends Macros { name: string; art: string; role: 'p' | 'c' | 'f' | 'v' | 's'; shop: 'frais' | 'sec' | 'fl' | 'base'; micros: Micros; diet?: string; unit?: [number, string, string]; alt?: string[] }
export const PANTRY: Record<string, Ingredient> = {
'''
open(os.path.join(ROOT, 'src/data/pantry.ts'), 'w').write(head + '\n'.join(out).replace('"kcal"', 'kcal') + '\n} as Record<string, any>;\n')
print(len(out), 'ingrédients')
