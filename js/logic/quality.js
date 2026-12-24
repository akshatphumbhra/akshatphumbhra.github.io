// Keeps the game smooth on slower computers and phones by lowering the sharpness when frames take too long.

import { setSharpness } from '../design/scene.js';

const SLOW_FRAME = 1 / 50;             // seconds
const FRAMES_TO_JUDGE = 45;
const LEVELS = [1, .8, .65, .5];

let level = 0, frames = 0, total = 0;

export function watchFrameRate(seconds) {
  if (level === LEVELS.length - 1) return;
  if (seconds > .25) return;           // the tab was in the background
  total += seconds;
  if (++frames < FRAMES_TO_JUDGE) return;
  if (total / frames > SLOW_FRAME) setSharpness(LEVELS[++level]);
  frames = total = 0;
}
