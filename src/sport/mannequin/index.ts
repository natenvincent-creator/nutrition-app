import { Anim } from './engine';
import { ANIMS, BASE } from './anims';
import { DRILLS } from './drills';
import { info } from '../../data/liftInfo';

/** Animation d'un exercice : la sienne si elle existe, sinon le mouvement type de sa posture. */
export function animOf(id: string): Anim {
  return ANIMS[id] ?? BASE[info(id).pose] ?? BASE.bench;
}
export const animOfPose = (pose: string): Anim => DRILLS[pose] ?? BASE[pose] ?? BASE.bench;
export * from './engine';
