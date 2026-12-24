// What happens when you crash, collect something or finish the tour.

import { state } from '../state.js';
import { COLORS } from '../design/colors.js';
import { rings, stars } from '../design/collectibles.js';
import { goldExhaust } from '../design/ship.js';
import { burst } from '../design/sparks.js';
import { showProgress } from '../ui/progress.js';
import { showToast } from '../ui/toast.js';
import { shipBody } from './flight.js';
import { playBump, playBurst, playFanfare, playRing, playStar } from './sound.js';

/* ---------- Celebrations ---------- */

export function celebrate(message) {
  showToast(message);
  playFanfare();
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      const { x, y, z } = shipBody.position;
      const around = size => (Math.random() - .5) * size;
      burst({ x: x + around(26), y: y + 6 + Math.random() * 8, z: z + around(16) }, 30, 22);
      playBurst();
    }, i * 380);
  }
}

/* ---------- Rings and stars ---------- */

export function flyThroughRings(position, seconds) {
  for (const ring of rings) {
    if (ring.glow <= 0 && ring.mesh.position.distanceTo(position) < 4.6) {
      ring.glow = 1;
      state.ringBoost = 1.1;
      burst(ring.mesh.position, 14, 16, [COLORS.yellow, COLORS.cream]);
      playRing();
    }
    ring.glow = Math.max(0, ring.glow - seconds);
    ring.mesh.material.color.setHex(ring.glow ? COLORS.white : COLORS.yellow);
    ring.mesh.scale.setScalar(1 + ring.glow * .35);
  }
}

function collect(star) {
  star.visible = false;
  burst(star.position, 16, 15, [COLORS.yellow, COLORS.cream]);
  playStar();
  showProgress();

  const found = stars.filter(star => !star.visible).length;
  if (found < stars.length || state.foundEveryStar) {
    showToast(`Star ${found} of ${stars.length}`);
    return;
  }
  state.foundEveryStar = true;
  goldExhaust();
  celebrate('You found every star!');
}

export function collectStars(position, spin) {
  for (const star of stars) {
    if (!star.visible) continue;
    if (spin) star.rotation.y = state.time * 1.8 + star.position.x;
    if (star.position.distanceTo(position) < 4) collect(star);
  }
}

export function bringBackStars() {
  for (const star of stars) star.visible = true;
  state.foundEveryStar = false;
}

/* ---------- Crashes ---------- */

let quietUntil = 0;

shipBody.addEventListener('collide', ({ body, contact }) => {
  const isLoose = body.mass > 0;
  if (!isLoose || state.time < quietUntil) return;
  if (Math.abs(contact.getImpactVelocityAlongNormal()) < 6) return;
  quietUntil = state.time + .12;
  const { x, y, z } = body.position;
  burst({ x, y, z }, 5, 10);
  playBump();
});
