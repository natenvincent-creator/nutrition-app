// Généré par tools/mannequins/export_app.py, ne pas modifier à la main.
/** Film (31 poses, du départ à la contraction) et image fixe d'un mannequin à la plume, rangée par quatre sur une planche (case 0 à 3). Clé : "<id d'exercice>|h" ou "|f". */
export interface PlumeAnim { film: number; sheet: number; cell: number }
/** Côté d'une image et marge autour d'elle, en pixels de la planche. */
export const CELL = 330, PAD = 2;

const h01: number = require('../../assets/plume/planche-h01.webp');
const h02: number = require('../../assets/plume/planche-h02.webp');
const h03: number = require('../../assets/plume/planche-h03.webp');
const h04: number = require('../../assets/plume/planche-h04.webp');
const h05: number = require('../../assets/plume/planche-h05.webp');
const h06: number = require('../../assets/plume/planche-h06.webp');
const h07: number = require('../../assets/plume/planche-h07.webp');
const h08: number = require('../../assets/plume/planche-h08.webp');
const h09: number = require('../../assets/plume/planche-h09.webp');
const h10: number = require('../../assets/plume/planche-h10.webp');
const h11: number = require('../../assets/plume/planche-h11.webp');
const h12: number = require('../../assets/plume/planche-h12.webp');
const h13: number = require('../../assets/plume/planche-h13.webp');
const h14: number = require('../../assets/plume/planche-h14.webp');
const h15: number = require('../../assets/plume/planche-h15.webp');
const h16: number = require('../../assets/plume/planche-h16.webp');
const h17: number = require('../../assets/plume/planche-h17.webp');
const h18: number = require('../../assets/plume/planche-h18.webp');
const h19: number = require('../../assets/plume/planche-h19.webp');
const h20: number = require('../../assets/plume/planche-h20.webp');
const h21: number = require('../../assets/plume/planche-h21.webp');
const h22: number = require('../../assets/plume/planche-h22.webp');
const h23: number = require('../../assets/plume/planche-h23.webp');
const h24: number = require('../../assets/plume/planche-h24.webp');
const h25: number = require('../../assets/plume/planche-h25.webp');
const h26: number = require('../../assets/plume/planche-h26.webp');
const h27: number = require('../../assets/plume/planche-h27.webp');
const h28: number = require('../../assets/plume/planche-h28.webp');
const h29: number = require('../../assets/plume/planche-h29.webp');
const h30: number = require('../../assets/plume/planche-h30.webp');
const h31: number = require('../../assets/plume/planche-h31.webp');
const h32: number = require('../../assets/plume/planche-h32.webp');
const h33: number = require('../../assets/plume/planche-h33.webp');
const h34: number = require('../../assets/plume/planche-h34.webp');
const h35: number = require('../../assets/plume/planche-h35.webp');
const h36: number = require('../../assets/plume/planche-h36.webp');
const h37: number = require('../../assets/plume/planche-h37.webp');
const h38: number = require('../../assets/plume/planche-h38.webp');
const h39: number = require('../../assets/plume/planche-h39.webp');
const h40: number = require('../../assets/plume/planche-h40.webp');
const h41: number = require('../../assets/plume/planche-h41.webp');
const h42: number = require('../../assets/plume/planche-h42.webp');
const h43: number = require('../../assets/plume/planche-h43.webp');
const h44: number = require('../../assets/plume/planche-h44.webp');
const h45: number = require('../../assets/plume/planche-h45.webp');
const h46: number = require('../../assets/plume/planche-h46.webp');
const h47: number = require('../../assets/plume/planche-h47.webp');
const h48: number = require('../../assets/plume/planche-h48.webp');
const h49: number = require('../../assets/plume/planche-h49.webp');
const h50: number = require('../../assets/plume/planche-h50.webp');
const h51: number = require('../../assets/plume/planche-h51.webp');
const f01: number = require('../../assets/plume/planche-f01.webp');
const f02: number = require('../../assets/plume/planche-f02.webp');
const f03: number = require('../../assets/plume/planche-f03.webp');
const f04: number = require('../../assets/plume/planche-f04.webp');
const f05: number = require('../../assets/plume/planche-f05.webp');
const f06: number = require('../../assets/plume/planche-f06.webp');
const f07: number = require('../../assets/plume/planche-f07.webp');
const f08: number = require('../../assets/plume/planche-f08.webp');
const f09: number = require('../../assets/plume/planche-f09.webp');
const f10: number = require('../../assets/plume/planche-f10.webp');
const f11: number = require('../../assets/plume/planche-f11.webp');
const f12: number = require('../../assets/plume/planche-f12.webp');
const f13: number = require('../../assets/plume/planche-f13.webp');
const f14: number = require('../../assets/plume/planche-f14.webp');
const f15: number = require('../../assets/plume/planche-f15.webp');
const f16: number = require('../../assets/plume/planche-f16.webp');
const f17: number = require('../../assets/plume/planche-f17.webp');
const f18: number = require('../../assets/plume/planche-f18.webp');
const f19: number = require('../../assets/plume/planche-f19.webp');
const f20: number = require('../../assets/plume/planche-f20.webp');
const f21: number = require('../../assets/plume/planche-f21.webp');
const f22: number = require('../../assets/plume/planche-f22.webp');
const f23: number = require('../../assets/plume/planche-f23.webp');
const f24: number = require('../../assets/plume/planche-f24.webp');
const f25: number = require('../../assets/plume/planche-f25.webp');
const f26: number = require('../../assets/plume/planche-f26.webp');
const f27: number = require('../../assets/plume/planche-f27.webp');
const f28: number = require('../../assets/plume/planche-f28.webp');
const f29: number = require('../../assets/plume/planche-f29.webp');
const f30: number = require('../../assets/plume/planche-f30.webp');
const f31: number = require('../../assets/plume/planche-f31.webp');
const f32: number = require('../../assets/plume/planche-f32.webp');
const f33: number = require('../../assets/plume/planche-f33.webp');
const f34: number = require('../../assets/plume/planche-f34.webp');
const f35: number = require('../../assets/plume/planche-f35.webp');
const f36: number = require('../../assets/plume/planche-f36.webp');
const f37: number = require('../../assets/plume/planche-f37.webp');
const f38: number = require('../../assets/plume/planche-f38.webp');
const f39: number = require('../../assets/plume/planche-f39.webp');
const f40: number = require('../../assets/plume/planche-f40.webp');
const f41: number = require('../../assets/plume/planche-f41.webp');
const f42: number = require('../../assets/plume/planche-f42.webp');
const f43: number = require('../../assets/plume/planche-f43.webp');
const f44: number = require('../../assets/plume/planche-f44.webp');
const f45: number = require('../../assets/plume/planche-f45.webp');
const f46: number = require('../../assets/plume/planche-f46.webp');
const f47: number = require('../../assets/plume/planche-f47.webp');
const f48: number = require('../../assets/plume/planche-f48.webp');
const f49: number = require('../../assets/plume/planche-f49.webp');
const f50: number = require('../../assets/plume/planche-f50.webp');
const f51: number = require('../../assets/plume/planche-f51.webp');

export const PLUME: Record<string, PlumeAnim> = {
  'ab-wheel|h': { film: require('../../assets/plume/ab-wheel-h.webp'), sheet: h01, cell: 0 },
  'abductor-cable|h': { film: require('../../assets/plume/abductor-cable-h.webp'), sheet: h01, cell: 1 },
  'abductor|h': { film: require('../../assets/plume/abductor-h.webp'), sheet: h01, cell: 2 },
  'adductor-cable|h': { film: require('../../assets/plume/adductor-cable-h.webp'), sheet: h01, cell: 3 },
  'adductor|h': { film: require('../../assets/plume/adductor-h.webp'), sheet: h02, cell: 0 },
  'arnold|h': { film: require('../../assets/plume/arnold-h.webp'), sheet: h02, cell: 1 },
  'assist-pullup|h': { film: require('../../assets/plume/assist-pullup-h.webp'), sheet: h02, cell: 2 },
  'barbell-lunge|h': { film: require('../../assets/plume/barbell-lunge-h.webp'), sheet: h02, cell: 3 },
  'belt-squat|h': { film: require('../../assets/plume/belt-squat-h.webp'), sheet: h03, cell: 0 },
  'bench-dips|h': { film: require('../../assets/plume/bench-dips-h.webp'), sheet: h03, cell: 1 },
  'bench|h': { film: require('../../assets/plume/bench-h.webp'), sheet: h03, cell: 2 },
  'bench-inc-bb|h': { film: require('../../assets/plume/bench-inc-bb-h.webp'), sheet: h03, cell: 3 },
  'bench-inc|h': { film: require('../../assets/plume/bench-inc-h.webp'), sheet: h04, cell: 0 },
  'bicycle|h': { film: require('../../assets/plume/bicycle-h.webp'), sheet: h04, cell: 1 },
  'bulgarian|h': { film: require('../../assets/plume/bulgarian-h.webp'), sheet: h04, cell: 2 },
  'bw-squat|h': { film: require('../../assets/plume/bw-squat-h.webp'), sheet: h04, cell: 3 },
  'cable-cross|h': { film: require('../../assets/plume/cable-cross-h.webp'), sheet: h05, cell: 0 },
  'cable-crunch|h': { film: require('../../assets/plume/cable-crunch-h.webp'), sheet: h05, cell: 1 },
  'cable-curl|h': { film: require('../../assets/plume/cable-curl-h.webp'), sheet: h05, cell: 2 },
  'cable-fly-high|h': { film: require('../../assets/plume/cable-fly-high-h.webp'), sheet: h05, cell: 3 },
  'cable-fly-low|h': { film: require('../../assets/plume/cable-fly-low-h.webp'), sheet: h06, cell: 0 },
  'cable-front|h': { film: require('../../assets/plume/cable-front-h.webp'), sheet: h06, cell: 1 },
  'cable-kickback|h': { film: require('../../assets/plume/cable-kickback-h.webp'), sheet: h06, cell: 2 },
  'cable-lat|h': { film: require('../../assets/plume/cable-lat-h.webp'), sheet: h06, cell: 3 },
  'cable-upright|h': { film: require('../../assets/plume/cable-upright-h.webp'), sheet: h07, cell: 0 },
  'calf-db|h': { film: require('../../assets/plume/calf-db-h.webp'), sheet: h07, cell: 1 },
  'calf|h': { film: require('../../assets/plume/calf-h.webp'), sheet: h07, cell: 2 },
  'calf-press|h': { film: require('../../assets/plume/calf-press-h.webp'), sheet: h07, cell: 3 },
  'calf-uni|h': { film: require('../../assets/plume/calf-uni-h.webp'), sheet: h08, cell: 0 },
  'chest-press-conv|h': { film: require('../../assets/plume/chest-press-conv-h.webp'), sheet: h08, cell: 1 },
  'chest-press-dec|h': { film: require('../../assets/plume/chest-press-dec-h.webp'), sheet: h08, cell: 2 },
  'chest-press|h': { film: require('../../assets/plume/chest-press-h.webp'), sheet: h08, cell: 3 },
  'chest-press-inc|h': { film: require('../../assets/plume/chest-press-inc-h.webp'), sheet: h09, cell: 0 },
  'chest-row|h': { film: require('../../assets/plume/chest-row-h.webp'), sheet: h09, cell: 1 },
  'chinup|h': { film: require('../../assets/plume/chinup-h.webp'), sheet: h09, cell: 2 },
  'close-bench|h': { film: require('../../assets/plume/close-bench-h.webp'), sheet: h09, cell: 3 },
  'conc-curl|h': { film: require('../../assets/plume/conc-curl-h.webp'), sheet: h10, cell: 0 },
  'crunch-decl|h': { film: require('../../assets/plume/crunch-decl-h.webp'), sheet: h10, cell: 1 },
  'crunch|h': { film: require('../../assets/plume/crunch-h.webp'), sheet: h10, cell: 2 },
  'crunch-machine|h': { film: require('../../assets/plume/crunch-machine-h.webp'), sheet: h10, cell: 3 },
  'crunch-rev|h': { film: require('../../assets/plume/crunch-rev-h.webp'), sheet: h11, cell: 0 },
  'curl-bar|h': { film: require('../../assets/plume/curl-bar-h.webp'), sheet: h11, cell: 1 },
  'curl-db|h': { film: require('../../assets/plume/curl-db-h.webp'), sheet: h11, cell: 2 },
  'curl-ez|h': { film: require('../../assets/plume/curl-ez-h.webp'), sheet: h11, cell: 3 },
  'curl-high|h': { film: require('../../assets/plume/curl-high-h.webp'), sheet: h12, cell: 0 },
  'curl-machine|h': { film: require('../../assets/plume/curl-machine-h.webp'), sheet: h12, cell: 1 },
  'curl-reverse|h': { film: require('../../assets/plume/curl-reverse-h.webp'), sheet: h12, cell: 2 },
  'db-bench|h': { film: require('../../assets/plume/db-bench-h.webp'), sheet: h12, cell: 3 },
  'db-decline|h': { film: require('../../assets/plume/db-decline-h.webp'), sheet: h13, cell: 0 },
  'db-pullover|h': { film: require('../../assets/plume/db-pullover-h.webp'), sheet: h13, cell: 1 },
  'dead-bug|h': { film: require('../../assets/plume/dead-bug-h.webp'), sheet: h13, cell: 2 },
  'deadlift|h': { film: require('../../assets/plume/deadlift-h.webp'), sheet: h13, cell: 3 },
  'decline|h': { film: require('../../assets/plume/decline-h.webp'), sheet: h14, cell: 0 },
  'dips-assisted|h': { film: require('../../assets/plume/dips-assisted-h.webp'), sheet: h14, cell: 1 },
  'dips|h': { film: require('../../assets/plume/dips-h.webp'), sheet: h14, cell: 2 },
  'dips-seated|h': { film: require('../../assets/plume/dips-seated-h.webp'), sheet: h14, cell: 3 },
  'dips-tri|h': { film: require('../../assets/plume/dips-tri-h.webp'), sheet: h15, cell: 0 },
  'dips-weighted|h': { film: require('../../assets/plume/dips-weighted-h.webp'), sheet: h15, cell: 1 },
  'ez-overhead|h': { film: require('../../assets/plume/ez-overhead-h.webp'), sheet: h15, cell: 2 },
  'face-pull|h': { film: require('../../assets/plume/face-pull-h.webp'), sheet: h15, cell: 3 },
  'farmer|h': { film: require('../../assets/plume/farmer-h.webp'), sheet: h16, cell: 0 },
  'floor-press|h': { film: require('../../assets/plume/floor-press-h.webp'), sheet: h16, cell: 1 },
  'fly-dec|h': { film: require('../../assets/plume/fly-dec-h.webp'), sheet: h16, cell: 2 },
  'fly|h': { film: require('../../assets/plume/fly-h.webp'), sheet: h16, cell: 3 },
  'fly-inc|h': { film: require('../../assets/plume/fly-inc-h.webp'), sheet: h17, cell: 0 },
  'front-raise|h': { film: require('../../assets/plume/front-raise-h.webp'), sheet: h17, cell: 1 },
  'front-squat|h': { film: require('../../assets/plume/front-squat-h.webp'), sheet: h17, cell: 2 },
  'ghr|h': { film: require('../../assets/plume/ghr-h.webp'), sheet: h17, cell: 3 },
  'glute-bridge|h': { film: require('../../assets/plume/glute-bridge-h.webp'), sheet: h18, cell: 0 },
  'glute-drive|h': { film: require('../../assets/plume/glute-drive-h.webp'), sheet: h18, cell: 1 },
  'glute-kick-m|h': { film: require('../../assets/plume/glute-kick-m-h.webp'), sheet: h18, cell: 2 },
  'goblet|h': { film: require('../../assets/plume/goblet-h.webp'), sheet: h18, cell: 3 },
  'good-morning|h': { film: require('../../assets/plume/good-morning-h.webp'), sheet: h19, cell: 0 },
  'hack|h': { film: require('../../assets/plume/hack-h.webp'), sheet: h19, cell: 1 },
  'hack-reverse|h': { film: require('../../assets/plume/hack-reverse-h.webp'), sheet: h19, cell: 2 },
  'hammer-cable|h': { film: require('../../assets/plume/hammer-cable-h.webp'), sheet: h19, cell: 3 },
  'hammer-cross|h': { film: require('../../assets/plume/hammer-cross-h.webp'), sheet: h20, cell: 0 },
  'hammer|h': { film: require('../../assets/plume/hammer-h.webp'), sheet: h20, cell: 1 },
  'hang-leg|h': { film: require('../../assets/plume/hang-leg-h.webp'), sheet: h20, cell: 2 },
  'high-row|h': { film: require('../../assets/plume/high-row-h.webp'), sheet: h20, cell: 3 },
  'hip-thrust|h': { film: require('../../assets/plume/hip-thrust-h.webp'), sheet: h21, cell: 0 },
  'hipthrust-uni|h': { film: require('../../assets/plume/hipthrust-uni-h.webp'), sheet: h21, cell: 1 },
  'hollow|h': { film: require('../../assets/plume/hollow-h.webp'), sheet: h21, cell: 2 },
  'hyperext|h': { film: require('../../assets/plume/hyperext-h.webp'), sheet: h21, cell: 3 },
  'incline-curl|h': { film: require('../../assets/plume/incline-curl-h.webp'), sheet: h22, cell: 0 },
  'jump-squat|h': { film: require('../../assets/plume/jump-squat-h.webp'), sheet: h22, cell: 1 },
  'kb-swing|h': { film: require('../../assets/plume/kb-swing-h.webp'), sheet: h22, cell: 2 },
  'kickback|h': { film: require('../../assets/plume/kickback-h.webp'), sheet: h22, cell: 3 },
  'knee-raise|h': { film: require('../../assets/plume/knee-raise-h.webp'), sheet: h23, cell: 0 },
  'landmine-press|h': { film: require('../../assets/plume/landmine-press-h.webp'), sheet: h23, cell: 1 },
  'lat-close|h': { film: require('../../assets/plume/lat-close-h.webp'), sheet: h23, cell: 2 },
  'lat-pull|h': { film: require('../../assets/plume/lat-pull-h.webp'), sheet: h23, cell: 3 },
  'lat-raise|h': { film: require('../../assets/plume/lat-raise-h.webp'), sheet: h24, cell: 0 },
  'lat-uni|h': { film: require('../../assets/plume/lat-uni-h.webp'), sheet: h24, cell: 1 },
  'lat-wide|h': { film: require('../../assets/plume/lat-wide-h.webp'), sheet: h24, cell: 2 },
  'lateral-machine|h': { film: require('../../assets/plume/lateral-machine-h.webp'), sheet: h24, cell: 3 },
  'lateral-seated|h': { film: require('../../assets/plume/lateral-seated-h.webp'), sheet: h25, cell: 0 },
  'leg-curl|h': { film: require('../../assets/plume/leg-curl-h.webp'), sheet: h25, cell: 1 },
  'leg-curl-stand|h': { film: require('../../assets/plume/leg-curl-stand-h.webp'), sheet: h25, cell: 2 },
  'leg-ext|h': { film: require('../../assets/plume/leg-ext-h.webp'), sheet: h25, cell: 3 },
  'leg-press|h': { film: require('../../assets/plume/leg-press-h.webp'), sheet: h26, cell: 0 },
  'leg-raise|h': { film: require('../../assets/plume/leg-raise-h.webp'), sheet: h26, cell: 1 },
  'legcurl-seated|h': { film: require('../../assets/plume/legcurl-seated-h.webp'), sheet: h26, cell: 2 },
  'legcurl-uni|h': { film: require('../../assets/plume/legcurl-uni-h.webp'), sheet: h26, cell: 3 },
  'legpress-h|h': { film: require('../../assets/plume/legpress-h-h.webp'), sheet: h27, cell: 0 },
  'legpress-high|h': { film: require('../../assets/plume/legpress-high-h.webp'), sheet: h27, cell: 1 },
  'legpress-uni|h': { film: require('../../assets/plume/legpress-uni-h.webp'), sheet: h27, cell: 2 },
  'low-row|h': { film: require('../../assets/plume/low-row-h.webp'), sheet: h27, cell: 3 },
  'lunge|h': { film: require('../../assets/plume/lunge-h.webp'), sheet: h28, cell: 0 },
  'lunge-rev|h': { film: require('../../assets/plume/lunge-rev-h.webp'), sheet: h28, cell: 1 },
  'lunge-side|h': { film: require('../../assets/plume/lunge-side-h.webp'), sheet: h28, cell: 2 },
  'lunge-walk|h': { film: require('../../assets/plume/lunge-walk-h.webp'), sheet: h28, cell: 3 },
  'mountain|h': { film: require('../../assets/plume/mountain-h.webp'), sheet: h29, cell: 0 },
  'nordic|h': { film: require('../../assets/plume/nordic-h.webp'), sheet: h29, cell: 1 },
  'ohp-db|h': { film: require('../../assets/plume/ohp-db-h.webp'), sheet: h29, cell: 2 },
  'ohp|h': { film: require('../../assets/plume/ohp-h.webp'), sheet: h29, cell: 3 },
  'pallof|h': { film: require('../../assets/plume/pallof-h.webp'), sheet: h30, cell: 0 },
  'pec-deck|h': { film: require('../../assets/plume/pec-deck-h.webp'), sheet: h30, cell: 1 },
  'pendlay|h': { film: require('../../assets/plume/pendlay-h.webp'), sheet: h30, cell: 2 },
  'pendulum|h': { film: require('../../assets/plume/pendulum-h.webp'), sheet: h30, cell: 3 },
  'pike-pushup|h': { film: require('../../assets/plume/pike-pushup-h.webp'), sheet: h31, cell: 0 },
  'plank|h': { film: require('../../assets/plume/plank-h.webp'), sheet: h31, cell: 1 },
  'plank-tap|h': { film: require('../../assets/plume/plank-tap-h.webp'), sheet: h31, cell: 2 },
  'preacher|h': { film: require('../../assets/plume/preacher-h.webp'), sheet: h31, cell: 3 },
  'preacher-machine|h': { film: require('../../assets/plume/preacher-machine-h.webp'), sheet: h32, cell: 0 },
  'pull-through|h': { film: require('../../assets/plume/pull-through-h.webp'), sheet: h32, cell: 1 },
  'pulldown-conv|h': { film: require('../../assets/plume/pulldown-conv-h.webp'), sheet: h32, cell: 2 },
  'pullover|h': { film: require('../../assets/plume/pullover-h.webp'), sheet: h32, cell: 3 },
  'pullover-m|h': { film: require('../../assets/plume/pullover-m-h.webp'), sheet: h33, cell: 0 },
  'pullup-aus|h': { film: require('../../assets/plume/pullup-aus-h.webp'), sheet: h33, cell: 1 },
  'pullup|h': { film: require('../../assets/plume/pullup-h.webp'), sheet: h33, cell: 2 },
  'pullup-neutral|h': { film: require('../../assets/plume/pullup-neutral-h.webp'), sheet: h33, cell: 3 },
  'pullup-weighted|h': { film: require('../../assets/plume/pullup-weighted-h.webp'), sheet: h34, cell: 0 },
  'push-press|h': { film: require('../../assets/plume/push-press-h.webp'), sheet: h34, cell: 1 },
  'pushup-close|h': { film: require('../../assets/plume/pushup-close-h.webp'), sheet: h34, cell: 2 },
  'pushup-dia|h': { film: require('../../assets/plume/pushup-dia-h.webp'), sheet: h34, cell: 3 },
  'pushup-feet|h': { film: require('../../assets/plume/pushup-feet-h.webp'), sheet: h35, cell: 0 },
  'pushup|h': { film: require('../../assets/plume/pushup-h.webp'), sheet: h35, cell: 1 },
  'pushup-incl|h': { film: require('../../assets/plume/pushup-incl-h.webp'), sheet: h35, cell: 2 },
  'pushup-knees|h': { film: require('../../assets/plume/pushup-knees-h.webp'), sheet: h35, cell: 3 },
  'pushup-weighted|h': { film: require('../../assets/plume/pushup-weighted-h.webp'), sheet: h36, cell: 0 },
  'rack-pull|h': { film: require('../../assets/plume/rack-pull-h.webp'), sheet: h36, cell: 1 },
  'rdl-db|h': { film: require('../../assets/plume/rdl-db-h.webp'), sheet: h36, cell: 2 },
  'rdl|h': { film: require('../../assets/plume/rdl-h.webp'), sheet: h36, cell: 3 },
  'rear-cable|h': { film: require('../../assets/plume/rear-cable-h.webp'), sheet: h37, cell: 0 },
  'rear-fly|h': { film: require('../../assets/plume/rear-fly-h.webp'), sheet: h37, cell: 1 },
  'rear-machine|h': { film: require('../../assets/plume/rear-machine-h.webp'), sheet: h37, cell: 2 },
  'roman-raise|h': { film: require('../../assets/plume/roman-raise-h.webp'), sheet: h37, cell: 3 },
  'rope-ext|h': { film: require('../../assets/plume/rope-ext-h.webp'), sheet: h38, cell: 0 },
  'row-bar|h': { film: require('../../assets/plume/row-bar-h.webp'), sheet: h38, cell: 1 },
  'row-cable|h': { film: require('../../assets/plume/row-cable-h.webp'), sheet: h38, cell: 2 },
  'row-cable-uni|h': { film: require('../../assets/plume/row-cable-uni-h.webp'), sheet: h38, cell: 3 },
  'row-db|h': { film: require('../../assets/plume/row-db-h.webp'), sheet: h39, cell: 0 },
  'row-db2|h': { film: require('../../assets/plume/row-db2-h.webp'), sheet: h39, cell: 1 },
  'row-wide|h': { film: require('../../assets/plume/row-wide-h.webp'), sheet: h39, cell: 2 },
  'row-yates|h': { film: require('../../assets/plume/row-yates-h.webp'), sheet: h39, cell: 3 },
  'russian|h': { film: require('../../assets/plume/russian-h.webp'), sheet: h40, cell: 0 },
  'seal-row|h': { film: require('../../assets/plume/seal-row-h.webp'), sheet: h40, cell: 1 },
  'seated-calf|h': { film: require('../../assets/plume/seated-calf-h.webp'), sheet: h40, cell: 2 },
  'seated-ohp|h': { film: require('../../assets/plume/seated-ohp-h.webp'), sheet: h40, cell: 3 },
  'shoulder-press-m|h': { film: require('../../assets/plume/shoulder-press-m-h.webp'), sheet: h41, cell: 0 },
  'shrug-bar|h': { film: require('../../assets/plume/shrug-bar-h.webp'), sheet: h41, cell: 1 },
  'shrug-cable|h': { film: require('../../assets/plume/shrug-cable-h.webp'), sheet: h41, cell: 2 },
  'shrug|h': { film: require('../../assets/plume/shrug-h.webp'), sheet: h41, cell: 3 },
  'shrug-machine|h': { film: require('../../assets/plume/shrug-machine-h.webp'), sheet: h42, cell: 0 },
  'side-bend|h': { film: require('../../assets/plume/side-bend-h.webp'), sheet: h42, cell: 1 },
  'side-plank|h': { film: require('../../assets/plume/side-plank-h.webp'), sheet: h42, cell: 2 },
  'skull-db|h': { film: require('../../assets/plume/skull-db-h.webp'), sheet: h42, cell: 3 },
  'skull|h': { film: require('../../assets/plume/skull-h.webp'), sheet: h43, cell: 0 },
  'sldl|h': { film: require('../../assets/plume/sldl-h.webp'), sheet: h43, cell: 1 },
  'smith-bench|h': { film: require('../../assets/plume/smith-bench-h.webp'), sheet: h43, cell: 2 },
  'smith-calf|h': { film: require('../../assets/plume/smith-calf-h.webp'), sheet: h43, cell: 3 },
  'smith-incline|h': { film: require('../../assets/plume/smith-incline-h.webp'), sheet: h44, cell: 0 },
  'smith-lunge|h': { film: require('../../assets/plume/smith-lunge-h.webp'), sheet: h44, cell: 1 },
  'smith-ohp|h': { film: require('../../assets/plume/smith-ohp-h.webp'), sheet: h44, cell: 2 },
  'smith-row|h': { film: require('../../assets/plume/smith-row-h.webp'), sheet: h44, cell: 3 },
  'smith-squat|h': { film: require('../../assets/plume/smith-squat-h.webp'), sheet: h45, cell: 0 },
  'spider|h': { film: require('../../assets/plume/spider-h.webp'), sheet: h45, cell: 1 },
  'squat|h': { film: require('../../assets/plume/squat-h.webp'), sheet: h45, cell: 2 },
  'step-up|h': { film: require('../../assets/plume/step-up-h.webp'), sheet: h45, cell: 3 },
  'straight-arm|h': { film: require('../../assets/plume/straight-arm-h.webp'), sheet: h46, cell: 0 },
  'sumo-dl|h': { film: require('../../assets/plume/sumo-dl-h.webp'), sheet: h46, cell: 1 },
  'sumo-squat|h': { film: require('../../assets/plume/sumo-squat-h.webp'), sheet: h46, cell: 2 },
  'superman|h': { film: require('../../assets/plume/superman-h.webp'), sheet: h46, cell: 3 },
  'tbar|h': { film: require('../../assets/plume/tbar-h.webp'), sheet: h47, cell: 0 },
  'toes-bar|h': { film: require('../../assets/plume/toes-bar-h.webp'), sheet: h47, cell: 1 },
  'torso-rot|h': { film: require('../../assets/plume/torso-rot-h.webp'), sheet: h47, cell: 2 },
  'trapbar|h': { film: require('../../assets/plume/trapbar-h.webp'), sheet: h47, cell: 3 },
  'tri-ext|h': { film: require('../../assets/plume/tri-ext-h.webp'), sheet: h48, cell: 0 },
  'tri-machine|h': { film: require('../../assets/plume/tri-machine-h.webp'), sheet: h48, cell: 1 },
  'tri-over|h': { film: require('../../assets/plume/tri-over-h.webp'), sheet: h48, cell: 2 },
  'tri-overhead-cable|h': { film: require('../../assets/plume/tri-overhead-cable-h.webp'), sheet: h48, cell: 3 },
  'tri-reverse|h': { film: require('../../assets/plume/tri-reverse-h.webp'), sheet: h49, cell: 0 },
  'tri-uni|h': { film: require('../../assets/plume/tri-uni-h.webp'), sheet: h49, cell: 1 },
  'tri-vbar|h': { film: require('../../assets/plume/tri-vbar-h.webp'), sheet: h49, cell: 2 },
  'upright-row|h': { film: require('../../assets/plume/upright-row-h.webp'), sheet: h49, cell: 3 },
  'v-up|h': { film: require('../../assets/plume/v-up-h.webp'), sheet: h50, cell: 0 },
  'woodchop|h': { film: require('../../assets/plume/woodchop-h.webp'), sheet: h50, cell: 1 },
  'wrist-curl|h': { film: require('../../assets/plume/wrist-curl-h.webp'), sheet: h50, cell: 2 },
  'wrist-ext|h': { film: require('../../assets/plume/wrist-ext-h.webp'), sheet: h50, cell: 3 },
  'y-raise|h': { film: require('../../assets/plume/y-raise-h.webp'), sheet: h51, cell: 0 },
  'ab-wheel|f': { film: require('../../assets/plume/ab-wheel-f.webp'), sheet: f01, cell: 0 },
  'abductor-cable|f': { film: require('../../assets/plume/abductor-cable-f.webp'), sheet: f01, cell: 1 },
  'abductor|f': { film: require('../../assets/plume/abductor-f.webp'), sheet: f01, cell: 2 },
  'adductor-cable|f': { film: require('../../assets/plume/adductor-cable-f.webp'), sheet: f01, cell: 3 },
  'adductor|f': { film: require('../../assets/plume/adductor-f.webp'), sheet: f02, cell: 0 },
  'arnold|f': { film: require('../../assets/plume/arnold-f.webp'), sheet: f02, cell: 1 },
  'assist-pullup|f': { film: require('../../assets/plume/assist-pullup-f.webp'), sheet: f02, cell: 2 },
  'barbell-lunge|f': { film: require('../../assets/plume/barbell-lunge-f.webp'), sheet: f02, cell: 3 },
  'belt-squat|f': { film: require('../../assets/plume/belt-squat-f.webp'), sheet: f03, cell: 0 },
  'bench-dips|f': { film: require('../../assets/plume/bench-dips-f.webp'), sheet: f03, cell: 1 },
  'bench|f': { film: require('../../assets/plume/bench-f.webp'), sheet: f03, cell: 2 },
  'bench-inc-bb|f': { film: require('../../assets/plume/bench-inc-bb-f.webp'), sheet: f03, cell: 3 },
  'bench-inc|f': { film: require('../../assets/plume/bench-inc-f.webp'), sheet: f04, cell: 0 },
  'bicycle|f': { film: require('../../assets/plume/bicycle-f.webp'), sheet: f04, cell: 1 },
  'bulgarian|f': { film: require('../../assets/plume/bulgarian-f.webp'), sheet: f04, cell: 2 },
  'bw-squat|f': { film: require('../../assets/plume/bw-squat-f.webp'), sheet: f04, cell: 3 },
  'cable-cross|f': { film: require('../../assets/plume/cable-cross-f.webp'), sheet: f05, cell: 0 },
  'cable-crunch|f': { film: require('../../assets/plume/cable-crunch-f.webp'), sheet: f05, cell: 1 },
  'cable-curl|f': { film: require('../../assets/plume/cable-curl-f.webp'), sheet: f05, cell: 2 },
  'cable-fly-high|f': { film: require('../../assets/plume/cable-fly-high-f.webp'), sheet: f05, cell: 3 },
  'cable-fly-low|f': { film: require('../../assets/plume/cable-fly-low-f.webp'), sheet: f06, cell: 0 },
  'cable-front|f': { film: require('../../assets/plume/cable-front-f.webp'), sheet: f06, cell: 1 },
  'cable-kickback|f': { film: require('../../assets/plume/cable-kickback-f.webp'), sheet: f06, cell: 2 },
  'cable-lat|f': { film: require('../../assets/plume/cable-lat-f.webp'), sheet: f06, cell: 3 },
  'cable-upright|f': { film: require('../../assets/plume/cable-upright-f.webp'), sheet: f07, cell: 0 },
  'calf-db|f': { film: require('../../assets/plume/calf-db-f.webp'), sheet: f07, cell: 1 },
  'calf|f': { film: require('../../assets/plume/calf-f.webp'), sheet: f07, cell: 2 },
  'calf-press|f': { film: require('../../assets/plume/calf-press-f.webp'), sheet: f07, cell: 3 },
  'calf-uni|f': { film: require('../../assets/plume/calf-uni-f.webp'), sheet: f08, cell: 0 },
  'chest-press-conv|f': { film: require('../../assets/plume/chest-press-conv-f.webp'), sheet: f08, cell: 1 },
  'chest-press-dec|f': { film: require('../../assets/plume/chest-press-dec-f.webp'), sheet: f08, cell: 2 },
  'chest-press|f': { film: require('../../assets/plume/chest-press-f.webp'), sheet: f08, cell: 3 },
  'chest-press-inc|f': { film: require('../../assets/plume/chest-press-inc-f.webp'), sheet: f09, cell: 0 },
  'chest-row|f': { film: require('../../assets/plume/chest-row-f.webp'), sheet: f09, cell: 1 },
  'chinup|f': { film: require('../../assets/plume/chinup-f.webp'), sheet: f09, cell: 2 },
  'close-bench|f': { film: require('../../assets/plume/close-bench-f.webp'), sheet: f09, cell: 3 },
  'conc-curl|f': { film: require('../../assets/plume/conc-curl-f.webp'), sheet: f10, cell: 0 },
  'crunch-decl|f': { film: require('../../assets/plume/crunch-decl-f.webp'), sheet: f10, cell: 1 },
  'crunch|f': { film: require('../../assets/plume/crunch-f.webp'), sheet: f10, cell: 2 },
  'crunch-machine|f': { film: require('../../assets/plume/crunch-machine-f.webp'), sheet: f10, cell: 3 },
  'crunch-rev|f': { film: require('../../assets/plume/crunch-rev-f.webp'), sheet: f11, cell: 0 },
  'curl-bar|f': { film: require('../../assets/plume/curl-bar-f.webp'), sheet: f11, cell: 1 },
  'curl-db|f': { film: require('../../assets/plume/curl-db-f.webp'), sheet: f11, cell: 2 },
  'curl-ez|f': { film: require('../../assets/plume/curl-ez-f.webp'), sheet: f11, cell: 3 },
  'curl-high|f': { film: require('../../assets/plume/curl-high-f.webp'), sheet: f12, cell: 0 },
  'curl-machine|f': { film: require('../../assets/plume/curl-machine-f.webp'), sheet: f12, cell: 1 },
  'curl-reverse|f': { film: require('../../assets/plume/curl-reverse-f.webp'), sheet: f12, cell: 2 },
  'db-bench|f': { film: require('../../assets/plume/db-bench-f.webp'), sheet: f12, cell: 3 },
  'db-decline|f': { film: require('../../assets/plume/db-decline-f.webp'), sheet: f13, cell: 0 },
  'db-pullover|f': { film: require('../../assets/plume/db-pullover-f.webp'), sheet: f13, cell: 1 },
  'dead-bug|f': { film: require('../../assets/plume/dead-bug-f.webp'), sheet: f13, cell: 2 },
  'deadlift|f': { film: require('../../assets/plume/deadlift-f.webp'), sheet: f13, cell: 3 },
  'decline|f': { film: require('../../assets/plume/decline-f.webp'), sheet: f14, cell: 0 },
  'dips-assisted|f': { film: require('../../assets/plume/dips-assisted-f.webp'), sheet: f14, cell: 1 },
  'dips|f': { film: require('../../assets/plume/dips-f.webp'), sheet: f14, cell: 2 },
  'dips-seated|f': { film: require('../../assets/plume/dips-seated-f.webp'), sheet: f14, cell: 3 },
  'dips-tri|f': { film: require('../../assets/plume/dips-tri-f.webp'), sheet: f15, cell: 0 },
  'dips-weighted|f': { film: require('../../assets/plume/dips-weighted-f.webp'), sheet: f15, cell: 1 },
  'ez-overhead|f': { film: require('../../assets/plume/ez-overhead-f.webp'), sheet: f15, cell: 2 },
  'face-pull|f': { film: require('../../assets/plume/face-pull-f.webp'), sheet: f15, cell: 3 },
  'farmer|f': { film: require('../../assets/plume/farmer-f.webp'), sheet: f16, cell: 0 },
  'floor-press|f': { film: require('../../assets/plume/floor-press-f.webp'), sheet: f16, cell: 1 },
  'fly-dec|f': { film: require('../../assets/plume/fly-dec-f.webp'), sheet: f16, cell: 2 },
  'fly|f': { film: require('../../assets/plume/fly-f.webp'), sheet: f16, cell: 3 },
  'fly-inc|f': { film: require('../../assets/plume/fly-inc-f.webp'), sheet: f17, cell: 0 },
  'front-raise|f': { film: require('../../assets/plume/front-raise-f.webp'), sheet: f17, cell: 1 },
  'front-squat|f': { film: require('../../assets/plume/front-squat-f.webp'), sheet: f17, cell: 2 },
  'ghr|f': { film: require('../../assets/plume/ghr-f.webp'), sheet: f17, cell: 3 },
  'glute-bridge|f': { film: require('../../assets/plume/glute-bridge-f.webp'), sheet: f18, cell: 0 },
  'glute-drive|f': { film: require('../../assets/plume/glute-drive-f.webp'), sheet: f18, cell: 1 },
  'glute-kick-m|f': { film: require('../../assets/plume/glute-kick-m-f.webp'), sheet: f18, cell: 2 },
  'goblet|f': { film: require('../../assets/plume/goblet-f.webp'), sheet: f18, cell: 3 },
  'good-morning|f': { film: require('../../assets/plume/good-morning-f.webp'), sheet: f19, cell: 0 },
  'hack|f': { film: require('../../assets/plume/hack-f.webp'), sheet: f19, cell: 1 },
  'hack-reverse|f': { film: require('../../assets/plume/hack-reverse-f.webp'), sheet: f19, cell: 2 },
  'hammer-cable|f': { film: require('../../assets/plume/hammer-cable-f.webp'), sheet: f19, cell: 3 },
  'hammer-cross|f': { film: require('../../assets/plume/hammer-cross-f.webp'), sheet: f20, cell: 0 },
  'hammer|f': { film: require('../../assets/plume/hammer-f.webp'), sheet: f20, cell: 1 },
  'hang-leg|f': { film: require('../../assets/plume/hang-leg-f.webp'), sheet: f20, cell: 2 },
  'high-row|f': { film: require('../../assets/plume/high-row-f.webp'), sheet: f20, cell: 3 },
  'hip-thrust|f': { film: require('../../assets/plume/hip-thrust-f.webp'), sheet: f21, cell: 0 },
  'hipthrust-uni|f': { film: require('../../assets/plume/hipthrust-uni-f.webp'), sheet: f21, cell: 1 },
  'hollow|f': { film: require('../../assets/plume/hollow-f.webp'), sheet: f21, cell: 2 },
  'hyperext|f': { film: require('../../assets/plume/hyperext-f.webp'), sheet: f21, cell: 3 },
  'incline-curl|f': { film: require('../../assets/plume/incline-curl-f.webp'), sheet: f22, cell: 0 },
  'jump-squat|f': { film: require('../../assets/plume/jump-squat-f.webp'), sheet: f22, cell: 1 },
  'kb-swing|f': { film: require('../../assets/plume/kb-swing-f.webp'), sheet: f22, cell: 2 },
  'kickback|f': { film: require('../../assets/plume/kickback-f.webp'), sheet: f22, cell: 3 },
  'knee-raise|f': { film: require('../../assets/plume/knee-raise-f.webp'), sheet: f23, cell: 0 },
  'landmine-press|f': { film: require('../../assets/plume/landmine-press-f.webp'), sheet: f23, cell: 1 },
  'lat-close|f': { film: require('../../assets/plume/lat-close-f.webp'), sheet: f23, cell: 2 },
  'lat-pull|f': { film: require('../../assets/plume/lat-pull-f.webp'), sheet: f23, cell: 3 },
  'lat-raise|f': { film: require('../../assets/plume/lat-raise-f.webp'), sheet: f24, cell: 0 },
  'lat-uni|f': { film: require('../../assets/plume/lat-uni-f.webp'), sheet: f24, cell: 1 },
  'lat-wide|f': { film: require('../../assets/plume/lat-wide-f.webp'), sheet: f24, cell: 2 },
  'lateral-machine|f': { film: require('../../assets/plume/lateral-machine-f.webp'), sheet: f24, cell: 3 },
  'lateral-seated|f': { film: require('../../assets/plume/lateral-seated-f.webp'), sheet: f25, cell: 0 },
  'leg-curl|f': { film: require('../../assets/plume/leg-curl-f.webp'), sheet: f25, cell: 1 },
  'leg-curl-stand|f': { film: require('../../assets/plume/leg-curl-stand-f.webp'), sheet: f25, cell: 2 },
  'leg-ext|f': { film: require('../../assets/plume/leg-ext-f.webp'), sheet: f25, cell: 3 },
  'leg-press|f': { film: require('../../assets/plume/leg-press-f.webp'), sheet: f26, cell: 0 },
  'leg-raise|f': { film: require('../../assets/plume/leg-raise-f.webp'), sheet: f26, cell: 1 },
  'legcurl-seated|f': { film: require('../../assets/plume/legcurl-seated-f.webp'), sheet: f26, cell: 2 },
  'legcurl-uni|f': { film: require('../../assets/plume/legcurl-uni-f.webp'), sheet: f26, cell: 3 },
  'legpress-h|f': { film: require('../../assets/plume/legpress-h-f.webp'), sheet: f27, cell: 0 },
  'legpress-high|f': { film: require('../../assets/plume/legpress-high-f.webp'), sheet: f27, cell: 1 },
  'legpress-uni|f': { film: require('../../assets/plume/legpress-uni-f.webp'), sheet: f27, cell: 2 },
  'low-row|f': { film: require('../../assets/plume/low-row-f.webp'), sheet: f27, cell: 3 },
  'lunge|f': { film: require('../../assets/plume/lunge-f.webp'), sheet: f28, cell: 0 },
  'lunge-rev|f': { film: require('../../assets/plume/lunge-rev-f.webp'), sheet: f28, cell: 1 },
  'lunge-side|f': { film: require('../../assets/plume/lunge-side-f.webp'), sheet: f28, cell: 2 },
  'lunge-walk|f': { film: require('../../assets/plume/lunge-walk-f.webp'), sheet: f28, cell: 3 },
  'mountain|f': { film: require('../../assets/plume/mountain-f.webp'), sheet: f29, cell: 0 },
  'nordic|f': { film: require('../../assets/plume/nordic-f.webp'), sheet: f29, cell: 1 },
  'ohp-db|f': { film: require('../../assets/plume/ohp-db-f.webp'), sheet: f29, cell: 2 },
  'ohp|f': { film: require('../../assets/plume/ohp-f.webp'), sheet: f29, cell: 3 },
  'pallof|f': { film: require('../../assets/plume/pallof-f.webp'), sheet: f30, cell: 0 },
  'pec-deck|f': { film: require('../../assets/plume/pec-deck-f.webp'), sheet: f30, cell: 1 },
  'pendlay|f': { film: require('../../assets/plume/pendlay-f.webp'), sheet: f30, cell: 2 },
  'pendulum|f': { film: require('../../assets/plume/pendulum-f.webp'), sheet: f30, cell: 3 },
  'pike-pushup|f': { film: require('../../assets/plume/pike-pushup-f.webp'), sheet: f31, cell: 0 },
  'plank|f': { film: require('../../assets/plume/plank-f.webp'), sheet: f31, cell: 1 },
  'plank-tap|f': { film: require('../../assets/plume/plank-tap-f.webp'), sheet: f31, cell: 2 },
  'preacher|f': { film: require('../../assets/plume/preacher-f.webp'), sheet: f31, cell: 3 },
  'preacher-machine|f': { film: require('../../assets/plume/preacher-machine-f.webp'), sheet: f32, cell: 0 },
  'pull-through|f': { film: require('../../assets/plume/pull-through-f.webp'), sheet: f32, cell: 1 },
  'pulldown-conv|f': { film: require('../../assets/plume/pulldown-conv-f.webp'), sheet: f32, cell: 2 },
  'pullover|f': { film: require('../../assets/plume/pullover-f.webp'), sheet: f32, cell: 3 },
  'pullover-m|f': { film: require('../../assets/plume/pullover-m-f.webp'), sheet: f33, cell: 0 },
  'pullup-aus|f': { film: require('../../assets/plume/pullup-aus-f.webp'), sheet: f33, cell: 1 },
  'pullup|f': { film: require('../../assets/plume/pullup-f.webp'), sheet: f33, cell: 2 },
  'pullup-neutral|f': { film: require('../../assets/plume/pullup-neutral-f.webp'), sheet: f33, cell: 3 },
  'pullup-weighted|f': { film: require('../../assets/plume/pullup-weighted-f.webp'), sheet: f34, cell: 0 },
  'push-press|f': { film: require('../../assets/plume/push-press-f.webp'), sheet: f34, cell: 1 },
  'pushup-close|f': { film: require('../../assets/plume/pushup-close-f.webp'), sheet: f34, cell: 2 },
  'pushup-dia|f': { film: require('../../assets/plume/pushup-dia-f.webp'), sheet: f34, cell: 3 },
  'pushup|f': { film: require('../../assets/plume/pushup-f.webp'), sheet: f35, cell: 0 },
  'pushup-feet|f': { film: require('../../assets/plume/pushup-feet-f.webp'), sheet: f35, cell: 1 },
  'pushup-incl|f': { film: require('../../assets/plume/pushup-incl-f.webp'), sheet: f35, cell: 2 },
  'pushup-knees|f': { film: require('../../assets/plume/pushup-knees-f.webp'), sheet: f35, cell: 3 },
  'pushup-weighted|f': { film: require('../../assets/plume/pushup-weighted-f.webp'), sheet: f36, cell: 0 },
  'rack-pull|f': { film: require('../../assets/plume/rack-pull-f.webp'), sheet: f36, cell: 1 },
  'rdl-db|f': { film: require('../../assets/plume/rdl-db-f.webp'), sheet: f36, cell: 2 },
  'rdl|f': { film: require('../../assets/plume/rdl-f.webp'), sheet: f36, cell: 3 },
  'rear-cable|f': { film: require('../../assets/plume/rear-cable-f.webp'), sheet: f37, cell: 0 },
  'rear-fly|f': { film: require('../../assets/plume/rear-fly-f.webp'), sheet: f37, cell: 1 },
  'rear-machine|f': { film: require('../../assets/plume/rear-machine-f.webp'), sheet: f37, cell: 2 },
  'roman-raise|f': { film: require('../../assets/plume/roman-raise-f.webp'), sheet: f37, cell: 3 },
  'rope-ext|f': { film: require('../../assets/plume/rope-ext-f.webp'), sheet: f38, cell: 0 },
  'row-bar|f': { film: require('../../assets/plume/row-bar-f.webp'), sheet: f38, cell: 1 },
  'row-cable|f': { film: require('../../assets/plume/row-cable-f.webp'), sheet: f38, cell: 2 },
  'row-cable-uni|f': { film: require('../../assets/plume/row-cable-uni-f.webp'), sheet: f38, cell: 3 },
  'row-db|f': { film: require('../../assets/plume/row-db-f.webp'), sheet: f39, cell: 0 },
  'row-db2|f': { film: require('../../assets/plume/row-db2-f.webp'), sheet: f39, cell: 1 },
  'row-wide|f': { film: require('../../assets/plume/row-wide-f.webp'), sheet: f39, cell: 2 },
  'row-yates|f': { film: require('../../assets/plume/row-yates-f.webp'), sheet: f39, cell: 3 },
  'russian|f': { film: require('../../assets/plume/russian-f.webp'), sheet: f40, cell: 0 },
  'seal-row|f': { film: require('../../assets/plume/seal-row-f.webp'), sheet: f40, cell: 1 },
  'seated-calf|f': { film: require('../../assets/plume/seated-calf-f.webp'), sheet: f40, cell: 2 },
  'seated-ohp|f': { film: require('../../assets/plume/seated-ohp-f.webp'), sheet: f40, cell: 3 },
  'shoulder-press-m|f': { film: require('../../assets/plume/shoulder-press-m-f.webp'), sheet: f41, cell: 0 },
  'shrug-bar|f': { film: require('../../assets/plume/shrug-bar-f.webp'), sheet: f41, cell: 1 },
  'shrug-cable|f': { film: require('../../assets/plume/shrug-cable-f.webp'), sheet: f41, cell: 2 },
  'shrug|f': { film: require('../../assets/plume/shrug-f.webp'), sheet: f41, cell: 3 },
  'shrug-machine|f': { film: require('../../assets/plume/shrug-machine-f.webp'), sheet: f42, cell: 0 },
  'side-bend|f': { film: require('../../assets/plume/side-bend-f.webp'), sheet: f42, cell: 1 },
  'side-plank|f': { film: require('../../assets/plume/side-plank-f.webp'), sheet: f42, cell: 2 },
  'skull-db|f': { film: require('../../assets/plume/skull-db-f.webp'), sheet: f42, cell: 3 },
  'skull|f': { film: require('../../assets/plume/skull-f.webp'), sheet: f43, cell: 0 },
  'sldl|f': { film: require('../../assets/plume/sldl-f.webp'), sheet: f43, cell: 1 },
  'smith-bench|f': { film: require('../../assets/plume/smith-bench-f.webp'), sheet: f43, cell: 2 },
  'smith-calf|f': { film: require('../../assets/plume/smith-calf-f.webp'), sheet: f43, cell: 3 },
  'smith-incline|f': { film: require('../../assets/plume/smith-incline-f.webp'), sheet: f44, cell: 0 },
  'smith-lunge|f': { film: require('../../assets/plume/smith-lunge-f.webp'), sheet: f44, cell: 1 },
  'smith-ohp|f': { film: require('../../assets/plume/smith-ohp-f.webp'), sheet: f44, cell: 2 },
  'smith-row|f': { film: require('../../assets/plume/smith-row-f.webp'), sheet: f44, cell: 3 },
  'smith-squat|f': { film: require('../../assets/plume/smith-squat-f.webp'), sheet: f45, cell: 0 },
  'spider|f': { film: require('../../assets/plume/spider-f.webp'), sheet: f45, cell: 1 },
  'squat|f': { film: require('../../assets/plume/squat-f.webp'), sheet: f45, cell: 2 },
  'step-up|f': { film: require('../../assets/plume/step-up-f.webp'), sheet: f45, cell: 3 },
  'straight-arm|f': { film: require('../../assets/plume/straight-arm-f.webp'), sheet: f46, cell: 0 },
  'sumo-dl|f': { film: require('../../assets/plume/sumo-dl-f.webp'), sheet: f46, cell: 1 },
  'sumo-squat|f': { film: require('../../assets/plume/sumo-squat-f.webp'), sheet: f46, cell: 2 },
  'superman|f': { film: require('../../assets/plume/superman-f.webp'), sheet: f46, cell: 3 },
  'tbar|f': { film: require('../../assets/plume/tbar-f.webp'), sheet: f47, cell: 0 },
  'toes-bar|f': { film: require('../../assets/plume/toes-bar-f.webp'), sheet: f47, cell: 1 },
  'torso-rot|f': { film: require('../../assets/plume/torso-rot-f.webp'), sheet: f47, cell: 2 },
  'trapbar|f': { film: require('../../assets/plume/trapbar-f.webp'), sheet: f47, cell: 3 },
  'tri-ext|f': { film: require('../../assets/plume/tri-ext-f.webp'), sheet: f48, cell: 0 },
  'tri-machine|f': { film: require('../../assets/plume/tri-machine-f.webp'), sheet: f48, cell: 1 },
  'tri-over|f': { film: require('../../assets/plume/tri-over-f.webp'), sheet: f48, cell: 2 },
  'tri-overhead-cable|f': { film: require('../../assets/plume/tri-overhead-cable-f.webp'), sheet: f48, cell: 3 },
  'tri-reverse|f': { film: require('../../assets/plume/tri-reverse-f.webp'), sheet: f49, cell: 0 },
  'tri-uni|f': { film: require('../../assets/plume/tri-uni-f.webp'), sheet: f49, cell: 1 },
  'tri-vbar|f': { film: require('../../assets/plume/tri-vbar-f.webp'), sheet: f49, cell: 2 },
  'upright-row|f': { film: require('../../assets/plume/upright-row-f.webp'), sheet: f49, cell: 3 },
  'v-up|f': { film: require('../../assets/plume/v-up-f.webp'), sheet: f50, cell: 0 },
  'woodchop|f': { film: require('../../assets/plume/woodchop-f.webp'), sheet: f50, cell: 1 },
  'wrist-curl|f': { film: require('../../assets/plume/wrist-curl-f.webp'), sheet: f50, cell: 2 },
  'wrist-ext|f': { film: require('../../assets/plume/wrist-ext-f.webp'), sheet: f50, cell: 3 },
  'y-raise|f': { film: require('../../assets/plume/y-raise-f.webp'), sheet: f51, cell: 0 },
};
