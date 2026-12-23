/** Additifs courants : risque 0 (sans souci), 1 (à surveiller), 2 (à limiter), 3 (à éviter). Classement indicatif Holmos, basé sur les avis EFSA/ANSES/CIRC. */
export interface Additive { code: string; name: string; risk: 0 | 1 | 2 | 3; why?: string }
const RAW = `E100|Curcumine|0
E101|Riboflavine (B2)|0
E102|Tartrazine|2|Colorant azoïque, peut provoquer des réactions chez les sensibles
E104|Jaune de quinoléine|2|Colorant, hyperactivité possible chez l'enfant
E110|Jaune orangé S|2|Colorant azoïque, hyperactivité possible
E120|Carmin|1|Colorant d'origine animale, allergène possible
E122|Azorubine|2|Colorant azoïque
E123|Amarante|3|Colorant suspecté cancérogène, interdit dans plusieurs pays
E124|Ponceau 4R|2|Colorant azoïque
E127|Érythrosine|2|Colorant, effet sur la thyroïde
E129|Rouge allura|2|Colorant azoïque
E131|Bleu patenté V|2|Colorant
E133|Bleu brillant|1|Colorant
E140|Chlorophylles|0
E141|Complexes cuivre-chlorophylle|0
E150a|Caramel ordinaire|1
E150c|Caramel ammoniacal|2|Peut contenir des composés indésirables (4-MeI)
E150d|Caramel au sulfite d'ammonium|2|Peut contenir des composés indésirables (4-MeI)
E153|Charbon végétal|1
E160a|Carotènes|0
E160b|Rocou|1
E160c|Extrait de paprika|0
E162|Rouge de betterave|0
E163|Anthocyanes|0
E170|Carbonate de calcium|0
E171|Dioxyde de titane|3|Nanoparticules suspectées génotoxiques, interdit dans l'UE
E172|Oxydes de fer|1
E173|Aluminium|3|Métal neurotoxique à haute dose
E200|Acide sorbique|1
E202|Sorbate de potassium|1
E203|Sorbate de calcium|1
E210|Acide benzoïque|2
E211|Benzoate de sodium|2|Peut former du benzène avec la vitamine C
E212|Benzoate de potassium|2
E220|Dioxyde de soufre|2|Sulfite, allergène, asthme
E221|Sulfite de sodium|2
E223|Disulfite de sodium|2
E224|Disulfite de potassium|2
E228|Bisulfite de potassium|2
E230|Biphényle|2
E249|Nitrite de potassium|3|Conservateur des charcuteries, lié au risque de cancer colorectal
E250|Nitrite de sodium|3|Conservateur des charcuteries, lié au risque de cancer colorectal
E251|Nitrate de sodium|3|Se transforme en nitrite
E252|Nitrate de potassium|3|Se transforme en nitrite
E260|Acide acétique|0
E270|Acide lactique|0
E280|Acide propionique|1
E282|Propionate de calcium|1
E290|Dioxyde de carbone|0
E296|Acide malique|0
E297|Acide fumarique|0
E300|Acide ascorbique (vit. C)|0
E301|Ascorbate de sodium|0
E306|Tocophérols (vit. E)|0
E307|Alpha-tocophérol|0
E316|Érythorbate de sodium|0
E319|TBHQ|3|Antioxydant de synthèse déconseillé
E320|BHA|3|Antioxydant, perturbateur endocrinien suspecté
E321|BHT|2|Antioxydant de synthèse
E322|Lécithines|0
E325|Lactate de sodium|0
E330|Acide citrique|0
E331|Citrates de sodium|0
E332|Citrates de potassium|0
E333|Citrates de calcium|0
E334|Acide tartrique|0
E339|Phosphates de sodium|2|Excès de phosphates défavorable au rein et aux os
E340|Phosphates de potassium|2|Excès de phosphates défavorable au rein et aux os
E341|Phosphates de calcium|1
E350|Malates de sodium|0
E375|Niacine|0
E385|EDTA calcium disodique|1
E401|Alginate de sodium|0
E406|Agar-agar|0
E407|Carraghénanes|2|Suspectés d'irriter l'intestin
E410|Farine de graines de caroube|0
E412|Gomme guar|0
E414|Gomme arabique|0
E415|Gomme xanthane|0
E417|Gomme tara|0
E418|Gomme gellane|0
E420|Sorbitol|1|Effet laxatif à forte dose
E421|Mannitol|1|Effet laxatif
E422|Glycérol|0
E426|Hémicellulose de soja|1
E429|Peptones|1
E440|Pectines|0
E442|Phosphatides d'ammonium|1
E450|Diphosphates|2|Excès de phosphates défavorable au rein et aux os
E451|Triphosphates|2|Excès de phosphates défavorable au rein et aux os
E452|Polyphosphates|2|Excès de phosphates défavorable au rein et aux os
E460|Cellulose|0
E461|Méthylcellulose|1
E463|Hydroxypropylcellulose|1
E464|Hydroxypropylméthylcellulose|1
E466|Carboxyméthylcellulose|2|Pourrait perturber le microbiote
E471|Mono et diglycérides d'acides gras|1
E472e|Esters tartriques de mono et diglycérides|1
E475|Esters polyglycériques|1
E481|Stéaroyl-2-lactylate de sodium|1
E500|Carbonates de sodium|0
E501|Carbonates de potassium|0
E503|Carbonates d'ammonium|0
E507|Acide chlorhydrique|0
E509|Chlorure de calcium|0
E516|Sulfate de calcium|0
E551|Dioxyde de silicium|1
E553b|Talc|1
E555|Silicate d'aluminium potassium|1
E558|Bentonite|1
E559|Silicate d'aluminium|2
E570|Acide stéarique|0
E577|Gluconate de potassium|0
E621|Glutamate monosodique|1|Exhausteur de goût, sensibilité chez certains
E627|Guanylate disodique|1
E631|Inosinate disodique|1
E635|Ribonucléotides disodiques|1
E640|Glycine|0
E900|Diméthylpolysiloxane|1
E901|Cire d'abeille|0
E903|Cire de carnauba|0
E904|Gomme laque|1
E920|L-cystéine|1
E924|Bromate de potassium|3|Cancérogène possible, interdit dans l'UE
E948|Oxygène|0
E950|Acésulfame K|2|Édulcorant intense, effets métaboliques débattus
E951|Aspartame|2|Édulcorant, classé « peut-être cancérogène » par le CIRC
E952|Cyclamates|2|Édulcorant
E954|Saccharine|2|Édulcorant
E955|Sucralose|2|Édulcorant, effets sur le microbiote
E960|Glycosides de stéviol|1|Édulcorant
E965|Maltitol|1|Effet laxatif à forte dose
E966|Lactitol|1
E967|Xylitol|1|Effet laxatif à forte dose
E968|Érythritol|1
E1200|Polydextrose|1
E1404|Amidon oxydé|1
E1410|Phosphate de monoamidon|1
E1412|Phosphate de diamidon|1
E1414|Phosphate de diamidon acétylé|1
E1420|Amidon acétylé|1
E1422|Adipate de diamidon acétylé|1
E1440|Amidon hydroxypropylé|1
E1442|Phosphate de diamidon hydroxypropylé|1
E1450|Octénylsuccinate d'amidon sodique|1
E1518|Triacétate de glycéryle|1`;
export const ADDITIVES: Record<string, Additive> = {};
RAW.split('\n').forEach((l) => { const [code, name, risk, why] = l.split('|'); ADDITIVES[code] = { code, name, risk: +risk as Additive['risk'], why }; });
/** « en:e330 » ou « e150a » -> fiche (inconnu : risque 1 par prudence). */
export const additiveFor = (tag: string): Additive => {
  const code = tag.replace(/^[a-z]{2}:/, '').toLowerCase().replace(/^e/, 'E'); // « E150d » : la lettre finale reste minuscule, comme dans la table
  return ADDITIVES[code] ?? { code, name: 'Additif ' + code, risk: 1 };
};
export const RISK_LABEL = ['Sans risque connu', 'À surveiller', 'À limiter', 'À éviter'];
