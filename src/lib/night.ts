import { dur } from './suivi';

/** La phrase d'Olos au réveil : ce que la nuit change concrètement pour la journée et la séance. */
export function nightAdvice(hours: number, goal: number, trainingToday: boolean): string {
  if (hours <= 6) return trainingToday ? 'Nuit courte : garde tes charges, enlève une série sur tes derniers exercices et reste loin de l\'échec.' : 'Nuit courte : profite du jour de repos pour récupérer et couche-toi plus tôt ce soir.';
  if (hours < goal - 0.75) return trainingToday ? 'Un peu court : allonge l\'échauffement et ajoute une minute de repos sur les gros exercices.' : `Il te manque ${dur(goal - hours)} : une sieste de 20 minutes avant 16 h peut aider.`;
  return trainingToday ? 'Corps bien reposé : garde les charges prévues pour ta séance.' : 'Belle nuit : c\'est pendant ce repos que le muscle se construit.';
}

/** Secondes avant le rappel du coucher (30 min avant l'heure) ; null s'il est déjà trop tard ce soir. */
export function reminderIn(bed: number, now = new Date()): number | null {
  const m = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60, at = (((bed - 30) % 1440) + 1440) % 1440;
  // entre 4 h et 18 h on vise le soir qui vient ; après minuit, la nuit est déjà commencée
  const d = (((at - m) % 1440) + 1440) % 1440;
  return d > 0 && d <= 20 * 60 ? Math.round(d * 60) : null;
}
