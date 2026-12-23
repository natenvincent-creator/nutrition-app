// Fichier généré par scripts/raster-svg.mjs : ne pas modifier à la main.
import { DECOR_SVG } from './decor';
import { KITCHEN_SVG } from './kitchenDecor';
import { LAB_SVG } from './labDecor';
import { GYM_SVG } from './sport/gymDecor';
import { SHOP_SVG } from './shopDecor';
import { SERRE_HOME_SVG, SERRE_HOME_SWAY } from './scenes/serreHome';
import { SERRE_JOURNAL_SVG, SERRE_JOURNAL_SWAY } from './scenes/serreJournal';
import { SERRE_SPORT_SVG, SERRE_SPORT_SWAY } from './scenes/serreSport';
import { SERRE_PROGRES_SVG, SERRE_PROGRES_SWAY } from './scenes/serreProgres';
import { SERRE_COMPTE_SVG, SERRE_COMPTE_SWAY } from './scenes/serreCompte';

export const RASTER = new Map<string, number>([
  [DECOR_SVG, require('../assets/raster/decor-serre.png')],
  [KITCHEN_SVG, require('../assets/raster/decor-cuisine.png')],
  [LAB_SVG, require('../assets/raster/decor-labo.png')],
  [GYM_SVG, require('../assets/raster/decor-gym.png')],
  [SHOP_SVG, require('../assets/raster/decor-boutique.png')],
  [SERRE_HOME_SVG, require('../assets/raster/scene-accueil.png')],
  [SERRE_HOME_SWAY[0].xml, require('../assets/raster/scene-accueil-plante0.png')],
  [SERRE_HOME_SWAY[1].xml, require('../assets/raster/scene-accueil-plante1.png')],
  [SERRE_HOME_SWAY[2].xml, require('../assets/raster/scene-accueil-plante2.png')],
  [SERRE_JOURNAL_SVG, require('../assets/raster/scene-journal.png')],
  [SERRE_JOURNAL_SWAY[0].xml, require('../assets/raster/scene-journal-plante0.png')],
  [SERRE_JOURNAL_SWAY[1].xml, require('../assets/raster/scene-journal-plante1.png')],
  [SERRE_SPORT_SVG, require('../assets/raster/scene-sport.png')],
  [SERRE_SPORT_SWAY[0].xml, require('../assets/raster/scene-sport-plante0.png')],
  [SERRE_SPORT_SWAY[1].xml, require('../assets/raster/scene-sport-plante1.png')],
  [SERRE_PROGRES_SVG, require('../assets/raster/scene-progres.png')],
  [SERRE_PROGRES_SWAY[0].xml, require('../assets/raster/scene-progres-plante0.png')],
  [SERRE_COMPTE_SVG, require('../assets/raster/scene-compte.png')],
]);
