// A curious flying saucer that circles the home island. Shoot it and it gets dizzy.

import { state } from '../state.js';
import { TURN } from '../helpers/math.js';
import { COLORS } from './colors.js';
import { animate, scene } from './scene.js';
import { addGroup, addMesh, ball, glowingPaint } from './shapes.js';

export const saucer = addGroup(scene);

addMesh(saucer, ball(3, 32), COLORS.pale).scale.y = .28;
addMesh(saucer, ball(1.4), COLORS.mint, 0, .6, 0);
const lamp = glowingPaint(COLORS.yellow);
for (let i = 0; i < 8; i++) {
  const angle = i / 8 * TURN;
  addMesh(saucer, ball(.28, 10), lamp, Math.cos(angle) * 2.4, -.35, Math.sin(angle) * 2.4);
}

animate(time => {
  const angle = time * .22, dizzy = state.saucerDizzy;
  saucer.position.set(Math.cos(angle) * 56, 20 + Math.sin(time * .7) * 7, Math.sin(angle) * 50 - 6);
  saucer.rotation.set(Math.sin(time) * .15 + dizzy * 3, time + dizzy * 12, dizzy * 2);
});
