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
};
