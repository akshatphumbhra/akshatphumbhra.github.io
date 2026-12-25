// Keeps the game smooth on slower computers and phones by lowering the sharpness when frames take too long.

import { setSharpness } from '../design/scene.js';

const SLOW_FRAME = 1 / 50;             // seconds
const FRAMES_TO_JUDGE = 45;
const LEVELS = [1, .8, .65, .5];

let level = 0, frames = 0, slowFrames = 0;

/** Only steps down when most frames are slow. A short freeze is not a reason to blur the picture. */
export function watchFrameRate(seconds) {
  if (level === LEVELS.length - 1) return;
  frames++;
  if (seconds > SLOW_FRAME) slowFrames++;
  if (frames < FRAMES_TO_JUDGE) return;
  if (slowFrames > frames / 2) setSharpness(LEVELS[++level]);
  frames = slowFrames = 0;
}
