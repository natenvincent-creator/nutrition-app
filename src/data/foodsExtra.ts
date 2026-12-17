import { Food } from '../types';
// Base élargie (valeurs moyennes /100 g, ordre de grandeur Ciqual). Format : nom|kcal|prot|gluc|lip|fibres|portion|grammes
const RAW = `Compote de pommes nature|65|0.3|15|0.2|1.4|1 pot|100
Compote pomme châtaigne|105|0.8|23|0.5|2|1 pot|100
Compote pomme banane|70|0.5|16|0.2|1.3|1 pot|100
Compote pomme fraise|68|0.3|16|0.2|1.3|1 pot|100
Compote pomme poire|65|0.3|15|0.2|1.5|1 pot|100
Compote pomme abricot|68|0.4|16|0.2|1.3|1 pot|100
Compote pomme pêche|68|0.4|16|0.2|1.3|1 pot|100
Compote pomme sans sucres ajoutés|45|0.3|10|0.2|1.5|1 gourde|90
Compote pomme vanille|75|0.3|17|0.2|1.2|1 pot|100
Compote pomme coing|68|0.3|16|0.2|1.5|1 pot|100
Compote pomme rhubarbe|60|0.3|14|0.2|1.3|1 pot|100
Compote pomme mangue|70|0.4|16|0.2|1.3|1 pot|100
Crème de marrons|270|1.5|60|1|2.5|1 c. à soupe|25
Purée de marrons|155|1.7|33|1.5|5|1 portion|100
Marrons cuits|165|2.5|35|1.8|8|1 portion|100
Châtaignes grillées|190|2.9|40|2|8|1 portion|100
Escalope de dinde crue|105|23|0|1.2|0|1 escalope|140
Escalope de dinde cuite poêlée|150|30|0|3|0|1 escalope|130
Escalope de poulet cuite|155|30|0|3.5|0|1 escalope|130
Escalope de veau cuite|170|28|0|6|0|1 escalope|130
Escalope de porc cuite|165|28|0|5.5|0|1 escalope|130
Escalope de dinde panée|215|15|15|11|1|1 escalope|120
Escalope milanaise|240|16|14|14|1|1 escalope|150
Cordon bleu de dinde|230|14|18|11|1|1 pièce|120
Cordon bleu de poulet|235|15|17|12|1|1 pièce|120
Nuggets de poulet|250|14|17|14|1|6 pièces|110
Aiguillettes de poulet cuites|150|29|1|3|0|1 portion|120
Filet de dinde|110|24|0|1.5|0|1 tranche|100
Blanc de dinde (charcuterie)|105|20|1|2|0|1 tranche|30
Poulet rôti avec peau|220|26|0|13|0|1 portion|150
Poulet rôti sans peau|165|29|0|5|0|1 portion|130
Haut de cuisse de poulet cuit|215|25|0|13|0|1 pièce|110
Aile de poulet cuite|215|25|0|13|0|1 aile|60
Poulet mariné grillé|170|27|2|6|0|1 portion|130
Canard magret cuit|240|27|0|15|0|1 magret|200
Confit de canard|270|25|0|19|0|1 cuisse|180
Lapin cuit|165|28|0|6|0|1 portion|150
Veau escalope|110|21|0|2.5|0|1 portion|130
Rôti de veau cuit|165|29|0|5|0|1 tranche|100
Rôti de bœuf cuit|175|29|0|6|0|1 tranche|100
Entrecôte grillée|250|27|0|16|0|1 pièce|200
Faux-filet grillé|205|28|0|10|0|1 pièce|180
Rumsteck grillé|175|29|0|6.5|0|1 pièce|180
Bavette grillée|200|27|0|10|0|1 pièce|180
Steak haché 5% cru|125|21|0|5|0|1 steak|125
Steak haché 15% cru|200|18|0|15|0|1 steak|125
Boulettes de bœuf|230|17|6|15|0.5|4 pièces|120
Bœuf bourguignon|150|16|4|7|0.5|1 assiette|300
Blanquette de veau|130|13|5|6|0.4|1 assiette|300
Pot-au-feu|100|10|7|3|1.5|1 assiette|350
Côte de porc grillée|230|27|0|13|0|1 côte|150
Rôti de porc cuit|175|28|0|7|0|1 tranche|100
Travers de porc cuit|290|24|0|21|0|1 portion|150
Saucisse de Toulouse cuite|290|17|1|24|0|1 saucisse|100
Chipolata cuite|285|15|2|24|0|1 chipolata|50
Merguez cuite|290|17|1|24|0|1 merguez|60
Saucisse de Francfort|260|12|3|23|0|1 saucisse|50
Lardons fumés cuits|290|20|0.5|23|0|1 portion|50
Bacon grillé|330|22|1|26|0|1 tranche|15
Jambon sec|235|28|0|13|0|1 tranche|20
Jambon de dinde|100|19|1|2|0|1 tranche|35
Jambon cru fumé|190|27|0|9|0|1 tranche|30
Poitrine fumée|320|18|0|28|0|1 tranche|30
Saucisson sec|420|26|2|34|0|1 tranche|8
Chorizo|440|24|2|37|0|1 tranche|8
Rosette|450|23|1|40|0|1 tranche|10
Pâté de campagne|290|14|2|25|0|1 tranche|40
Rillettes de porc|400|16|1|37|0|1 c. à soupe|20
Foie gras|460|7|3|45|0|1 tranche|40
Mortadelle|310|14|1|28|0|1 tranche|25
Boudin noir cuit|300|14|7|23|0|1 portion|100
Andouillette cuite|250|20|0|19|0|1 pièce|150
Kebab (viande)|235|20|2|16|0|1 portion|150
Steak de soja|190|18|10|8|4|1 steak|100
Tofu nature|120|13|2|7|1|1 portion|100
Tofu fumé|160|16|3|9|1|1 portion|100
Tempeh|195|19|9|11|5|1 portion|100
Seitan|140|25|5|2|1|1 portion|100
Saumon cru|200|20|0|13|0|1 pavé|130
Saumon fumé|180|23|0|9.5|0|1 tranche|30
Truite cuite|150|22|0|7|0|1 filet|130
Maquereau cuit|240|24|0|16|0|1 filet|100
Maquereau en boîte|230|19|0|17|0|1 boîte|120
Sardines à l'huile|210|24|0|12|0|1 boîte|90
Sardines grillées|190|25|0|10|0|1 portion|100
Thon à l'huile (égoutté)|200|27|0|10|0|1 boîte|110
Thon cru|145|23|0|5.5|0|1 pavé|150
Thon cuit|185|29|0|7|0|1 pavé|130
Cabillaud cru|80|18|0|0.6|0|1 pavé|150
Colin cuit|105|23|0|1.3|0|1 filet|130
Merlu cuit|100|21|0|1.8|0|1 filet|130
Sole cuite|100|21|0|1.5|0|1 filet|120
Dorade cuite|130|22|0|4.5|0|1 filet|120
Bar cuit|125|23|0|3.5|0|1 filet|130
Lieu noir cuit|105|23|0|1.2|0|1 filet|130
Poisson pané|220|11|19|11|1|1 filet|100
Bâtonnets de surimi|95|8|11|0.5|0|4 bâtonnets|60
Crevettes décortiquées cuites|100|21|0.5|1.5|0|1 portion|100
Moules cuites|85|12|4|2|0|1 portion|150
Huîtres|70|9|4|1.5|0|6 huîtres|100
Saint-Jacques cuites|110|21|3|1|0|4 noix|100
Calamars cuits|130|22|2|3|0|1 portion|120
Poulpe cuit|165|30|4|2|0|1 portion|100
Anchois à l'huile|210|25|0|12|0|1 portion|20
Œuf dur|150|13|1|10|0|1 œuf|55
Œuf au plat|200|13|1|16|0|1 œuf|60
Œufs brouillés|185|12|2|14|0|2 œufs|120
Omelette nature|190|12|1|15|0|2 œufs|120
Œuf mollet|145|12.5|1|10|0|1 œuf|55
Jaune d'œuf|325|16|1|28|0|1 jaune|18
Œufs en poudre|540|47|4|38|0|1 c. à soupe|10
Lait écrémé|34|3.4|5|0.1|0|1 verre|250
Lait d'amande|25|0.6|3|1.1|0.3|1 verre|250
Lait de soja|40|3.2|2.5|1.8|0.5|1 verre|250
Lait d'avoine|45|1|7|1.5|0.8|1 verre|250
Lait de coco|180|1.8|3|18|0|1 portion|100
Lait concentré sucré|330|8|55|9|0|1 c. à soupe|20
Lait en poudre|500|26|38|27|0|1 c. à soupe|10
Lait fermenté|50|3.5|4.5|2|0|1 verre|200
Lait chocolaté|75|3.3|10|2.5|0.3|1 verre|250
Crème fraîche épaisse 30%|290|2.2|2.8|30|0|1 c. à soupe|15
Crème fraîche légère 15%|160|2.8|4|15|0|1 c. à soupe|15
Crème liquide 30%|300|2.2|3|31|0|1 c. à soupe|15
Crème chantilly|345|2|12|32|0|1 c. à soupe|15
Mascarpone|410|4.5|4|42|0|1 c. à soupe|20
Fromage frais type St Môret|230|7|3|21|0|1 portion|30
Yaourt aux fruits|90|3.3|15|1.8|0.3|1 pot|125
Yaourt à la grecque nature|130|5|5|10|0|1 pot|125
Yaourt 0%|45|4.5|6|0.1|0|1 pot|125
Yaourt au soja|50|3.5|4.5|1.8|0.5|1 pot|125
Yaourt à boire|75|3|12|1.5|0|1 bouteille|200
Fromage blanc 20%|75|7.5|4|3|0|1 pot|100
Fromage blanc 40%|115|7|4|8|0|1 pot|100
Petit suisse nature|110|9|4|6|0|1 pot|60
Riz au lait|130|3.3|22|3|0.2|1 pot|125
Crème dessert vanille|105|3|17|3|0|1 pot|125
Crème dessert chocolat|115|3.2|18|3.5|0.5|1 pot|125
Flan pâtissier|180|4|27|6|0.3|1 part|120
Île flottante|150|4|22|5|0|1 portion|150
Camembert|300|20|0.5|24|0|1 part|30
Brie|335|20|0.5|28|0|1 part|30
Comté|410|27|0.5|33|0|1 tranche|30
Gruyère|400|28|0.5|32|0|1 tranche|30
Parmesan|400|35|0|28|0|1 c. à soupe|10
Cheddar|400|25|1|33|0|1 tranche|25
Roquefort|370|19|1|32|0|1 part|30
Bleu d'Auvergne|350|20|1|29|0|1 part|30
Chèvre frais|200|12|1|17|0|1 portion|30
Chèvre sec|350|23|1|28|0|1 portion|30
Feta|265|14|4|21|0|1 portion|40
Raclette (fromage)|345|22|1|28|0|1 tranche|30
Reblochon|330|21|0.5|27|0|1 part|50
Mimolette|350|26|0|27|0|1 tranche|30
Babybel|310|22|0|25|0|1 pièce|20
La vache qui rit|240|10|7|19|0|1 portion|17
Fromage râpé|370|26|1|29|0|1 poignée|30
Ricotta|175|11|3|13|0|1 portion|50
Cottage cheese|95|11|3|4|0|1 portion|100
Fromage de chèvre sur toast|280|13|20|16|1|1 portion|60
Pain complet|250|9|45|3|6|1 tranche|35
Pain aux céréales|260|10|44|4|5|1 tranche|35
Pain de campagne|255|8|52|1.5|3|1 tranche|40
Pain burger|265|8|47|4|2|1 pain|60
Pain pita|275|9|55|1.2|2|1 pain|60
Pain wrap tortilla|310|8|52|7|2|1 wrap|60
Pain au lait|315|8|50|9|2|1 pièce|40
Pain suédois|380|11|65|7|8|1 pain|12
Biscotte|390|11|72|6|4|1 biscotte|8
Pain grillé|290|9|55|3|3|1 tranche|25
Baguette tradition|265|9|53|1|2.5|1 baguette|250
Bagel|270|10|53|1.5|2.5|1 bagel|95
Croissant|420|8|47|22|2|1 croissant|60
Pain au chocolat|420|7|48|22|2|1 pièce|70
Brioche|390|8|50|18|1.5|1 tranche|35
Chausson aux pommes|340|4|42|17|1.5|1 pièce|90
Pain aux raisins|330|6|50|11|2|1 pièce|100
Pancake|230|6|30|9|1|1 pancake|60
Crêpe nature|215|6|30|8|1|1 crêpe|60
Gaufre|320|6|44|13|1|1 gaufre|75
Pâtes crues|355|12.5|72|1.5|3|1 portion|100
Pâtes complètes cuites|150|6|28|1.2|4|1 assiette|250
Spaghetti cuits|155|5.6|31|0.9|1.8|1 assiette|250
Tagliatelles cuites|155|5.7|31|1|1.8|1 assiette|250
Coquillettes cuites|160|5.6|32|0.9|1.8|1 assiette|200
Macaroni cuits|155|5.5|31|0.9|1.8|1 assiette|250
Ravioli en boîte|90|3.5|14|2|1|1 boîte|400
Lasagnes bolognaise|140|7|14|6|1|1 portion|300
Gnocchis cuits|145|3.5|31|0.5|1.5|1 portion|200
Nouilles chinoises cuites|140|4.5|28|0.8|1.5|1 portion|200
Nouilles instantanées|450|9|60|19|3|1 paquet|85
Vermicelles de riz cuits|110|1.5|25|0.1|0.5|1 portion|200
Riz cru|355|7.5|78|0.9|1.4|1 portion|80
Riz complet cuit|125|2.8|26|1|1.8|1 bol|200
Riz thaï cuit|135|2.7|30|0.3|0.4|1 bol|200
Riz sauté|165|4|27|4.5|1|1 assiette|250
Boulgour cuit|110|3.5|22|0.3|4.5|1 bol|200
Semoule cuite|120|4|24|0.5|1.5|1 bol|200
Couscous (semoule) cuit|115|4|23|0.5|1.5|1 bol|200
Polenta cuite|75|1.7|16|0.3|1|1 portion|200
Millet cuit|120|3.5|23|1|1.5|1 bol|180
Épeautre cuit|130|5|25|1|4|1 bol|180
Sarrasin cuit|95|3.4|20|0.6|2.7|1 bol|180
Purée de pommes de terre|90|2|15|2.5|1.5|1 portion|200
Frites|300|3.8|40|14|3.5|1 portion|150
Frites au four|180|3|30|6|3|1 portion|150
Pommes de terre sautées|165|2.5|22|7.5|2|1 portion|200
Pommes de terre vapeur|80|2|17|0.1|1.8|1 portion|200
Gratin dauphinois|130|3.3|11|8|1|1 portion|250
Hachis parmentier|130|7|12|6|1|1 portion|300
Croquettes de pommes de terre|200|3|27|9|2|1 portion|100
Galette de pommes de terre|180|3|24|8|2|1 pièce|80
Chips|535|6|50|34|4|1 petit sachet|30
Chips de légumes|490|5|55|28|6|1 poignée|30
Pop-corn nature|380|12|75|4.5|14|1 portion|30
Pop-corn sucré|440|7|78|12|10|1 portion|30
Flocons de maïs|375|7|84|1|3|1 bol|40
Corn flakes|380|7|84|1|3|1 bol|40
Céréales chocolatées|385|7|75|6|5|1 bol|40
Muesli|370|10|63|7|8|1 bol|50
Granola|450|9|62|18|7|1 bol|50
Porridge à l'eau|65|2.4|11|1.4|1.7|1 bol|250
Porridge au lait|95|4|15|2.5|1.5|1 bol|250
Overnight oats|130|5|18|4|2.5|1 bol|250
Farine de blé|350|10|73|1|3|1 c. à soupe|10
Maïzena|355|0.3|86|0.1|0.5|1 c. à soupe|10
Sucre|400|0|100|0|0|1 c. à café|5
Miel|320|0.4|80|0|0|1 c. à café|10
Confiture|250|0.4|60|0.1|1|1 c. à soupe|20
Pâte à tartiner chocolat noisette|540|6|58|31|3|1 c. à soupe|20
Sirop d'érable|260|0|67|0|0|1 c. à soupe|20
Sirop d'agave|310|0|76|0|0|1 c. à soupe|20
Chocolat noir 70%|560|8|33|42|11|2 carrés|20
Chocolat au lait|545|7|56|32|2|2 carrés|20
Chocolat blanc|560|6|58|34|0|2 carrés|20
Barre chocolatée|480|6|63|23|1.5|1 barre|45
Barre de céréales|390|6|68|10|4|1 barre|25
Barre protéinée|370|33|35|10|5|1 barre|60
Biscuits secs|450|6|70|16|2|3 biscuits|25
Cookie|480|5|63|23|2|1 cookie|45
Brownie|420|5|50|23|2|1 part|60
Madeleine|440|6|52|23|1|1 madeleine|25
Gâteau au yaourt|350|6|48|15|1|1 part|80
Cake aux fruits|370|5|50|16|2|1 tranche|60
Tarte aux pommes|250|3|35|11|1.5|1 part|120
Tarte au citron meringuée|280|4|40|12|1|1 part|120
Éclair au chocolat|260|6|30|13|1|1 éclair|90
Mille-feuille|320|4|36|18|1|1 part|110
Crème brûlée|270|4|20|20|0|1 ramequin|120
Mousse au chocolat|190|5|18|11|1|1 portion|80
Tiramisu|280|5|28|17|1|1 portion|120
Glace vanille|205|3.5|24|10|0|1 boule|50
Glace chocolat|215|3.8|26|11|1|1 boule|50
Sorbet fruits|120|0.4|30|0.1|1|1 boule|50
Pizza margherita|240|11|30|8|2|1/2 pizza|200
Pizza reine|230|11|27|9|2|1/2 pizza|200
Pizza 4 fromages|270|12|27|13|1.5|1/2 pizza|200
Quiche lorraine|270|10|17|18|1|1 part|150
Croque-monsieur|260|13|22|13|1|1 pièce|150
Sandwich jambon beurre|270|11|32|10|2|1 sandwich|180
Sandwich poulet crudités|210|11|25|7|2|1 sandwich|200
Burger maison|250|14|22|12|1.5|1 burger|220
Hot-dog|260|10|23|14|1|1 hot-dog|120
Tacos mexicain|210|10|22|9|3|1 taco|80
Burrito poulet|190|9|26|5|3|1 burrito|250
Kebab sandwich|230|12|22|10|2|1 kebab|300
Sushi saumon (nigiri)|145|6|25|2|0.5|1 pièce|30
Maki|140|4|27|1.5|0.8|6 pièces|130
Soupe de légumes|35|1|6|0.8|1.5|1 bol|300
Soupe de potiron|40|1|6|1.5|1|1 bol|300
Velouté de légumes|50|1.2|6|2.2|1|1 bol|300
Gaspacho|40|1|5|2|1|1 bol|250
Ratatouille|60|1.5|7|3|2|1 portion|200
Tarte aux légumes|220|6|20|13|2|1 part|150
Salade de tomates|35|0.9|4|1.8|1.2|1 portion|150
Salade composée|110|5|8|6|2|1 assiette|300
Salade César|130|8|7|8|1|1 assiette|300
Taboulé|130|3.2|20|4|2|1 portion|150
Salade de riz|135|3|20|4.5|1.2|1 portion|200
Salade de pâtes|150|4|20|6|1.5|1 portion|200
Salade de pommes de terre|120|2|15|6|1.5|1 portion|200
Carottes râpées|60|0.8|7|3|2.5|1 portion|100
Céleri rémoulade|120|1.3|6|10|2|1 portion|100
Concombre|14|0.7|2.2|0.1|0.8|1/2 concombre|150
Courgette cuite|20|1.3|2.4|0.3|1.2|1 portion|200
Aubergine cuite|35|1|5|1.4|2.5|1 portion|150
Poivron|28|1|5|0.3|2|1 poivron|150
Champignons de Paris|22|3|1|0.3|1.5|1 portion|100
Oignon|40|1.2|8|0.1|1.7|1 oignon|80
Ail|130|6|24|0.3|2|1 gousse|5
Poireau cuit|30|1.2|5|0.3|2|1 portion|150
Chou-fleur cuit|25|2|3|0.3|2|1 portion|150
Chou rouge|30|1.4|5|0.2|2.5|1 portion|100
Chou de Bruxelles cuit|40|3.5|5|0.5|4|1 portion|150
Betterave cuite|45|1.7|8|0.2|2.5|1 portion|100
Navet cuit|20|0.7|4|0.1|2|1 portion|150
Petits pois cuits|75|5.5|11|0.5|5|1 portion|150
Maïs en boîte|95|3|17|1.3|3|1 portion|100
Asperges cuites|22|2.4|2|0.2|2|1 portion|150
Artichaut cuit|50|3|7|0.3|5|1 artichaut|150
Fenouil|25|1.2|4|0.2|3|1 portion|150
Endive|17|0.9|2.5|0.1|1.5|1 endive|100
Radis|15|0.7|2|0.1|1.5|1 portion|50
Épinards frais|23|2.9|1.6|0.4|2|1 portion|100
Salade (mâche)|20|2|2|0.4|1.5|1 portion|50
Roquette|25|2.6|2|0.7|1.6|1 portion|30
Courge butternut cuite|35|0.9|7.5|0.1|1.5|1 portion|200
Potimarron cuit|40|1.1|8|0.3|2|1 portion|200
Haricots blancs cuits|110|7|17|0.5|6|1 portion|180
Haricots noirs cuits|130|8.5|22|0.5|7|1 portion|180
Fèves cuites|85|7|12|0.5|5|1 portion|150
Houmous|230|8|14|16|6|1 c. à soupe|30
Edamame|120|11|9|5|5|1 portion|100
Soja jaune cuit|165|16|10|9|6|1 portion|100
Guacamole|150|2|8|13|5|1 c. à soupe|30
Tapenade|260|2|3|27|3|1 c. à soupe|15
Ketchup|110|1.2|26|0.1|0.3|1 c. à soupe|15
Mayonnaise|700|1.2|1|77|0|1 c. à soupe|15
Mayonnaise allégée|290|1|8|28|0|1 c. à soupe|15
Moutarde|95|6|4|5.5|3|1 c. à café|5
Vinaigrette|450|0.3|2|48|0|1 c. à soupe|15
Sauce soja|65|8|6|0.1|0.8|1 c. à soupe|15
Sauce tomate|50|1.5|8|1.5|1.5|1/2 pot|100
Sauce bolognaise|100|6|6|6|1|1 portion|150
Sauce carbonara|230|6|4|22|0|1 portion|100
Sauce barbecue|130|1|30|0.5|0.5|1 c. à soupe|15
Pesto|470|5|5|47|2|1 c. à soupe|15
Pesto rosso|290|3|8|28|2|1 c. à soupe|15
Béchamel|110|3.5|9|7|0.3|1 louche|60
Huile de colza|900|0|0|100|0|1 c. à soupe|10
Huile de tournesol|900|0|0|100|0|1 c. à soupe|10
Huile de coco|890|0|0|99|0|1 c. à soupe|10
Margarine|720|0.2|0.5|80|0|1 noisette|10
Pomme Golden|52|0.3|12|0.2|2|1 pomme|150
Poire|55|0.4|13|0.1|3|1 poire|150
Pêche|45|0.9|9.5|0.3|2|1 pêche|150
Nectarine|45|1|9|0.3|2|1 nectarine|150
Abricot|45|0.9|9|0.4|2|3 abricots|150
Prune|50|0.7|11|0.2|1.5|3 prunes|100
Cerises|60|1|13|0.3|2|1 portion|100
Kiwi|55|1.1|11|0.5|2.5|1 kiwi|80
Mangue|65|0.6|15|0.3|1.8|1/2 mangue|150
Ananas|50|0.5|11|0.1|1.4|1 tranche|100
Melon|35|0.8|7.5|0.2|1|1/2 melon|250
Pastèque|30|0.6|7|0.2|0.4|1 tranche|300
Clémentine|45|0.8|10|0.2|1.7|1 clémentine|70
Mandarine|45|0.8|10|0.2|1.7|1 mandarine|70
Pamplemousse|40|0.7|9|0.1|1.5|1/2|130
Citron|30|1|7|0.3|2|1 citron|100
Framboises|45|1.2|7|0.5|6.5|1 portion|100
Myrtilles|55|0.7|12|0.3|2.5|1 portion|100
Mûres|45|1.3|8|0.5|5|1 portion|100
Cassis|60|1.4|11|0.4|6|1 portion|100
Figues fraîches|65|0.8|14|0.3|2.5|2 figues|100
Figues sèches|250|3.3|57|1|10|3 figues|45
Dattes|280|2.5|66|0.4|8|3 dattes|60
Pruneaux|240|2.2|57|0.4|7|4 pruneaux|40
Abricots secs|250|3.4|55|0.6|7|5 abricots|40
Raisins secs|300|3|70|0.5|5|1 poignée|30
Cranberries séchées|330|0.1|82|1.4|5|1 poignée|30
Banane séchée|345|3.5|80|1|7|1 poignée|30
Grenade|75|1.5|17|1|4|1 grenade|150
Litchi|65|0.8|16|0.4|1.3|5 litchis|50
Noix de coco râpée|620|6|7|62|14|1 c. à soupe|10
Noisettes|650|14|7|62|10|1 poignée|30
Pistaches|590|20|15|47|10|1 poignée|30
Noix de pécan|700|9|4|70|9|1 poignée|30
Noix du Brésil|660|14|4|66|8|1 poignée|30
Cacahuètes grillées|600|26|9|50|8|1 poignée|30
Cacahuètes salées|610|25|10|50|8|1 poignée|30
Graines de chia|485|17|8|31|34|1 c. à soupe|12
Graines de lin|530|18|2|42|27|1 c. à soupe|10
Graines de courge|570|30|5|46|6|1 c. à soupe|10
Graines de tournesol|600|21|12|50|9|1 c. à soupe|10
Graines de sésame|590|18|10|50|12|1 c. à soupe|9
Purée d'amande|620|21|7|55|11|1 c. à soupe|15
Beurre de cacahuète crunchy|595|25|15|51|6|1 c. à soupe|16
Mélange fruits secs|520|13|30|40|6|1 poignée|30
Eau|0|0|0|0|0|1 verre|250
Café noir|2|0.1|0|0|0|1 tasse|120
Café au lait|25|1.3|2.5|1|0|1 tasse|200
Thé nature|1|0|0.2|0|0|1 tasse|200
Cappuccino|40|2.2|3.5|2|0|1 tasse|180
Jus d'orange|45|0.7|10|0.2|0.2|1 verre|200
Jus de pomme|46|0.1|11|0.1|0.1|1 verre|200
Jus multifruits|50|0.5|12|0.1|0.2|1 verre|200
Jus de raisin|65|0.4|16|0.1|0.1|1 verre|200
Jus de tomate|18|0.8|3.5|0.1|0.5|1 verre|200
Smoothie fruits|55|0.7|12|0.3|1.5|1 verre|250
Coca-Cola|42|0|10.6|0|0|1 canette|330
Coca-Cola Zéro|0.3|0|0|0|0|1 canette|330
Limonade|40|0|10|0|0|1 verre|250
Sirop dilué|30|0|7.5|0|0|1 verre|250
Boisson énergisante|45|0|11|0|0|1 canette|250
Boisson de l'effort|25|0|6|0|0|1 bidon|500
Bière|42|0.4|3|0|0|1 demi|250
Vin rouge|75|0.1|0.5|0|0|1 verre|125
Vin blanc|72|0.1|0.5|0|0|1 verre|125
Champagne|75|0.2|1.5|0|0|1 flûte|100
Whisky|230|0|0|0|0|1 dose|40
Gainer prise de masse|390|25|65|4|2|1 dose|100
Caséine (poudre)|370|80|4|1.5|0|1 dose|30
Whey isolate|370|88|3|1|0|1 dose|30
Créatine|0|0|0|0|0|1 dose|5
Shaker whey lait|110|9|10|3|0|1 shaker|300
Skyr aromatisé|75|9|8|0.2|0|1 pot|150
Pâtes sauce tomate|140|5|25|2|2|1 assiette|300
Pâtes bolognaise|150|8|20|4.5|2|1 assiette|350
Pâtes carbonara|210|9|23|9|1.5|1 assiette|300
Riz cantonais|160|6|24|4|1|1 assiette|300
Poulet curry riz|150|10|18|4|1|1 assiette|350
Chili con carne|125|9|12|5|4|1 assiette|300
Couscous royal|120|9|14|3|2|1 assiette|450
Paëlla|150|8|20|4|1|1 assiette|350
Tartiflette|190|9|11|12|1|1 portion|300
Raclette (plat complet)|230|11|9|16|1|1 portion|350
Cassoulet|150|9|9|8|3|1 assiette|350
Choucroute garnie|130|9|4|9|2|1 assiette|400
Gratin de légumes|90|3|8|5|2|1 portion|250
Omelette aux champignons|160|11|2|12|0.5|1 omelette|150`;
let cache: Food[] | null = null;
export function extraFoods(): Food[] {
  if (cache) return cache;
  cache = RAW.split('\n').map((l, i) => {
    const [name, kcal, p, g, lp, fib, pl, pg] = l.split('|');
    return { id: `x-${i}`, name, per100g: true, source: 'ciqual', kcal: Math.round(+kcal), protein: +p, carbs: +g, fat: +lp, micros: { fiber: +fib }, portions: [{ label: pl, grams: +pg }] } as Food;
  });
  return cache;
}
