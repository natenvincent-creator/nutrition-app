import type { MorningDone } from './lib/morning';
export type Sex = 'male' | 'female';
export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

export interface Profile {
  age: number; sex: Sex; weightKg: number; heightCm: number; targetKg: number;
  activity: number;          // multiplicateur hors sport (1.2 sédentaire … 1.55 actif)
  gainKgPerWeek: number;     // > 0 : prise, 0 : maintien, < 0 : perte (voir lib/goal)
  kcalAdjust?: number;       // ajustement hebdo validé par l'utilisateur (kcal/j)
  about?: About;             // réponses de l'onboarding : personnalisent Olos
}
/** Ce qu'Olos sait de toi (onboarding) : sert à personnaliser ses messages. */
export interface About {
  name?: string;
  morpho?: 'ecto' | 'meso' | 'endo';          // corpulence : fin / athlétique / robuste
  sports?: string[];                           // ids de SPORTS (musculation, vélo, course…)
  sessionsPerWeek?: number;
  level?: 'debutant' | 'intermediaire' | 'confirme';
  sleepH?: number;
  mealsPerDay?: number;
  diet?: string[];                             // végétarien, halal, sans lactose…
  trackedBefore?: boolean;
  why?: string;                                // motivation principale
  birth?: string;                              // anniversaire, MM-JJ (facultatif)
}
export type Micros = Partial<Record<MicroKey, number>>; // valeurs pour 100 g (Food) ou pour la portion (MealEntry)
export type MicroKey = 'fiber' | 'sugar' | 'sodium' | 'calcium' | 'iron' | 'magnesium' | 'zinc' | 'potassium' | 'vitD' | 'b12';
export interface Portion { label: string; grams: number }   // ex. « 1 bol » = 250 g
export interface Food extends Macros { id: string; name: string; per100g: true; barcode?: string; source: 'manual' | 'off' | 'ciqual' | 'ai' | 'chain'; portions?: Portion[]; micros?: Micros; image?: string; nutri?: string; liquid?: boolean }
/** Produit scanné depuis la page Scan : son analyse est gardée, il se rouvre sans réseau. */
export interface ScanItem { code: string; at: number; a: import('./services/productAnalysis').ProductAnalysis }
export type MealType = string; // id d'un créneau de repas (personnalisable)
export interface MealSlot { id: string; name: string }
export interface MealEntry extends Macros { id: string; date: string; meal: MealType; name: string; grams: number; foodId?: string; portions?: number; micros?: Micros }
export interface Exercise { id: string; name: string; met: number }
export interface WorkoutEntry { id: string; date: string; exerciseId: string; name: string; minutes: number; kcal: number }

// Carnet d'entraînement : séances > exercices > séries (charge x reps), + calories estimées par MET.
/** unit 's' : `reps` est une durée en secondes (gainage, marche chargée). */
export interface SetLog { reps: number; weightKg: number; unit?: 's' }
export interface ExerciseLog { exerciseId: string; name: string; sets: SetLog[]; /** fait exprès plus léger (douleur, semaine légère) : ne sert pas de référence pour la fois suivante */ eased?: boolean }
/** Programme de six semaines : lundi de départ, et exercices en cours de déblocage. */
export interface Cycle { /** absent : programme pas démarré, seuls les déblocages comptent */ start?: string; boosts?: Record<string, { from: string; kg: number }> }
export interface Session { id: string; date: string; title: string; minutes: number; kcal: number; exercises: ExerciseLog[]; finisher?: FinisherResult; warmup?: boolean; cooldown?: boolean; note?: string; /** ressenti donné à Olos le lendemain : 1 facile, 0 juste bien, -1 trop dure */ feel?: -1 | 0 | 1; /** heure de début, en minutes depuis minuit (séances lancées dans l'appli) */ start?: number }

// ───── Modèles préparés pour la suite (écrans à construire par étapes) ─────
export interface Recipe { id: string; name: string; servings: number; ingredients: { foodId: string; name: string; grams: number }[]; favorite?: boolean }
export interface FavoriteMeal { id: string; name: string; items: { foodId?: string; name: string; grams: number }[] }
export interface WeighIn { id: string; date: string; weightKg: number; /** heure de la pesée (HH:MM) */ at?: string; /** false = prise hors du rendez-vous de pesée : gardée dans l'historique, écartée de la tendance */ std?: boolean }                       // pesée hebdo + courbe de tendance (EMA)
export interface BodyMeasure { id: string; date: string; neckCm?: number; hipCm?: number; waistCm?: number; chestCm?: number; armCm?: number; thighCm?: number; photoUri?: string } // photos privées, stockées en local
/** Bilan de nuit + forme du jour (sommeil, humeur, énergie). `date` = jour du réveil ; heures en minutes depuis minuit. */
export interface CheckIn { id: string; date: string; bed?: number; wake?: number; sleepQ?: number; mood?: number; energy?: number }
export interface WaterLog { id: string; date: string; ml: number }                              // objectif d'hydratation dans Settings
export interface Supplement { id: string; name: string; dose: string; reminderTime?: string; /** prises par jour (défaut 1) */ doses?: number;
  /** Pot en cours : nombre de doses à l'ouverture, et prises déjà notées à ce moment-là (pour compter ce qui reste). */
  pot?: { doses: number; base: number } }
export interface SupplementLog { id: string; date: string; supplementId: string }
export interface CalorieAdjustment { id: string; weekStart: string; fromKcal: number; proposedKcal: number; accepted?: boolean } // proposé chaque semaine, validé par l'utilisateur
/** Changements du jour préparés par Olos et validés : ils ne touchent ni les séances types ni les autres jours. */
export interface DayEdits { date: string; programId?: string; exercises?: ProgramExercise[]; hour?: number; skip?: boolean; train?: boolean; /** repas pris au restaurant (créneau) */ out?: string; /** repas qui avance une partie des protéines du jour (point du matin) */ boost?: { slot: string; protein: number } }
export type PainZone = 'epaule' | 'coude' | 'poignet' | 'genou' | 'dos' | 'hanche' | 'cheville';
/** Zone douloureuse : 1 gêne, 2 douleur, 3 vive, 0 reprise en douceur. `asked` : dernier point fait avec Olos. */
export interface Pain { zone: PainZone; level: 0 | 1 | 2 | 3; since: string; asked: string }
/** Plat cuisiné d'avance : portions restantes, valeurs d'UNE portion, à finir avant `until`. */
export interface Leftover extends Macros { id: string; dish: string; date: string; until: string; parts: number; grams: number; micros?: Micros }
/** La Cuisine : ingrédients qu'on a chez soi, qu'on n'aime pas, plats favoris, plats cuisinés (avis : 1 à refaire, -1 à éviter) et restes au frigo. */
export interface Kitchen { have?: string[]; no?: string[]; fav?: string[]; done?: { dish: string; date: string }[]; opinion?: Record<string, 1 | -1>; left?: Leftover[] }
export interface Settings { /** Course entre amis : prénom montré, et compte qui participe. Absent = rien n'est envoyé. */ friends?: { name: string; uid: string }; kitchen?: Kitchen; pains?: Pain[]; cycle?: Cycle; dayEdits?: DayEdits; /** Cibles adaptées aux jours de séance (défaut : oui). */ adaptiveTargets?: boolean; waterGoalMl: number; notifications: { missedMeal: boolean; calorieBehind: boolean; supplements: boolean; dailyRecap: boolean }; cloudBackup: boolean; music?: 'spotify' | 'apple' | 'youtube' | 'deezer'; sounds: boolean; /** Ambiance de fond de nuit dans la jungle (défaut : éteinte). */ ambiance?: boolean; /** Volume de l'ambiance, de 0 à 1 (défaut 0,25). */ ambianceVolume?: number; aiSuggestions: boolean; onboarded: boolean; goalCelebrated?: number; healthConnect?: boolean; olosPresented?: boolean; firstStepsHidden?: boolean; quickIntro?: boolean; devTools?: boolean;
  /** Bilan hebdo d'Olos : jour (0 = dimanche … 6), heure, et dernière semaine traitée (date de fin). Défaut : dimanche 19 h. */
  reviewDay?: number; reviewHour?: number; reviewDone?: string; reviewNotif?: boolean;
  /** Rendez-vous de pesée : jour (0 = dimanche … 6), heure, condition ; absent = pas de rendez-vous. */
  weighDay?: number; weighHour?: number; weighCond?: 'jeun' | 'avantRepas' | 'coucher'; weighNotif?: boolean;
  /** Prix au kilo modifiés par l'utilisateur (page « Protéines pas chères »). */
  proteinPrices?: Record<string, number>;
  /** Accueil complet (tout le détail à la suite, par défaut) ou simplifié (false : l'essentiel, le reste d'un appui). */
  homeFull?: boolean;
  /** Jour du premier lancement (absent chez ceux qui ont déjà fini l'onboarding) ; questions d'Olos déjà traitées (répondue ou passée) et dernier jour où il en a posé une. */
  onboardedOn?: string; asked?: Record<string, 'done' | 'skip'>; askedOn?: string;
  /** Dernier jour où le point du matin a été ouvert. */
  morningSeen?: string;
  /** Point du matin appliqué aujourd'hui (pour l'afficher tel quel et pouvoir l'annuler). */
  morning?: MorningDone;
  /** Panneau de raccourcis déjà ouvert une fois : l'indice au-dessus du bouton central disparaît. */
  shortcutsSeen?: boolean;
  /** Fluidité : animations allégées, et mesure affichée à l'écran. */
  lightFx?: boolean; /** Olos s'occupe et vient voir si tu es là quand tu ne touches pas l'écran (absent = oui). */ olosVie?: boolean; perfHud?: boolean; diagImages?: boolean; diagToiles?: boolean; /** Diagnostic de fluidité : couches coupées une à une. */ diagOlos?: boolean; diagDecor?: boolean; diagFx?: boolean; /** Mode économe : auto (mesuré), oui, non. */ perfMode?: 'auto' | 'on' | 'off'; perfAutoLow?: boolean;
  /** Mannequin des exercices : corps (h/f, défaut selon le profil), couleur du muscle travaillé, vignettes animées. */
  mannequin?: 'h' | 'f'; muscleColor?: string; animThumbs?: boolean;
  /** Rappels d'Olos : mode, heures choisies (minutes depuis minuit ; absent = heure apprise) et rappels coupés. */
  remind?: { mode?: 'calm' | 'tap' | 'guide'; hours?: Record<string, number>; off?: string[] };
  /** Courbatures signalées le matin (muscle -> 1 légères, 2 moyennes, 3 fortes) ; routines de récupération faites. */
  soreness?: { date: string; m: Record<string, number> }; routinesDone?: { date: string; id: string }[] }
export const DEFAULT_SETTINGS: Settings = { waterGoalMl: 3000, notifications: { missedMeal: true, calorieBehind: true, supplements: true, dailyRecap: true }, cloudBackup: false, sounds: true, aiSuggestions: true, onboarded: false };
/** Résultat d'analyse photo : auto-ajout si confiance >= seuil, sinon écran de validation. */
export interface DetectedItem { name: string; grams: number; foodId?: string }

/** superset : identifiant partagé par les exercices enchaînés sans repos. */
export interface ProgramExercise { exerciseId: string; name: string; sets: number; reps: number; weightKg?: number; restSec?: number; superset?: string;
  /** posés par « J'ai mal ici », jamais enregistrés dans la séance type : part de la charge habituelle, et exercice remplacé */
  lighter?: number; instead?: string;
  /** posés par le programme de six semaines, jamais enregistrés non plus : semaine légère, et charge de départ d'un déblocage */
  deload?: number; startKg?: number }
/** Finisher prévu : protocole du catalogue (src/data/finishers.ts) appliqué à un exercice. */
export interface FinisherPlan { id: string; exerciseId: string }
/** Séance type en 4 blocs : échauffement généré (auto / off), corps de séance, finisher, retour au calme. */
export interface Program { id: string; name: string; exercises: ProgramExercise[]; warmup?: 'auto' | 'off'; finisher?: FinisherPlan | null; cooldown?: boolean;
  /** Séance d'un programme complet : son jour (0 = lundi) et la date de départ du programme. */
  plan?: { day: number; from: string; gear: 'salle' | 'halteres' | 'corps'; days: number } }
/** Résultat d'un finisher, pour proposer de battre son score la fois suivante. */
export interface FinisherResult { id: string; exerciseId: string; name: string; score: number; kg?: number }
export interface Badge { id: string; label: string; date: string }
