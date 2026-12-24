// How the spaceship looks: its model, engine flames, exhaust and the marks that show its height.

import { HOVER_HEIGHT, REDUCED_MOTION, SPEED } from '../settings.js';
import { state } from '../state.js';
import { clamp, ease } from '../helpers/math.js';
import { placeBelow } from '../places.js';
import { COLORS } from './colors.js';
import { scene } from './scene.js';
import { addFlat, addGroup, addMesh, ball, box, cone, cylinder, glowingPaint, mergeStillParts, spin } from './shapes.js';

const { sin, cos } = Math;

export const ship = addGroup(scene);         // position and heading
const hull = addGroup(ship);                 // leaning, pitching and barrel rolls

/* ---------- Model ---------- */

const body = addMesh(hull, spin([[0, -2], [.62, -2], [.95, -1], [.98, .1], [.68, 1.5], [.26, 2.6], [0, 2.9]], 20), COLORS.cream);
body.rotation.x = Math.PI / 2;
body.scale.set(1, 1, .72);

const nose = addMesh(hull, cone(.42, 1.1, 20), COLORS.red, 0, 0, 2.6);
nose.rotation.x = Math.PI / 2;
nose.scale.z = .75;

const glass = new THREE.MeshPhongMaterial({ color: COLORS.blue, shininess: 90, specular: 0xffffff });
addMesh(hull, ball(.66), glass, 0, .48, .5).scale.set(.85, .8, 1.5);

const wingOutline = new THREE.Shape([[0, 1], [2.6, -1.1], [2.6, -1.9], [0, -1.4]].map(point => new THREE.Vector2(...point)));
const wingShape = new THREE.ExtrudeGeometry(wingOutline, { depth: .16, bevelEnabled: false });
const wingPaint = new THREE.MeshLambertMaterial({ color: COLORS.red, side: THREE.DoubleSide });
const flames = [];
for (const side of [-1, 1]) {
  const wing = addMesh(hull, wingShape, wingPaint, side * .5, -.05, 0);
  wing.rotation.x = Math.PI / 2;
  wing.scale.x = side;
  addMesh(hull, box(.18, .95, 1.1), COLORS.cream, side * 3.05, .2, -1.5);
  addMesh(hull, cylinder(.32, .4, 1.1, 16), COLORS.ink, side * .95, 0, -1.7).rotation.x = Math.PI / 2;

  const flameShape = cone(.3, 1.6, 12);
  flameShape.rotateX(-Math.PI / 2);
  flameShape.translate(0, 0, -.8);           // so it grows backwards from the engine
  const flame = new THREE.Mesh(flameShape, glowingPaint(COLORS.yellow));
  flame.position.set(side * .95, 0, -2.2);
  hull.add(flame);
  flames.push(flame);
}
addMesh(hull, box(.16, 1.1, 1), COLORS.red, 0, .95, -1.35).rotation.x = -.35;
mergeStillParts(hull);

/* ---------- Height marks: a spot on the ground below, and a line down to it ---------- */

const spot = addFlat(new THREE.CircleGeometry(1.5, 32), COLORS.ink, 0, .12, 0);
spot.material.transparent = true;
spot.material.opacity = .35;
spot.receiveShadow = false;

const heightLine = new THREE.Mesh(cylinder(.05, .05, 1, 6), glowingPaint(COLORS.cream, { transparent: true, opacity: .55 }));
scene.add(heightLine);

function updateHeightMarks({ x, y, z }) {
  const place = placeBelow(x, y, z);
  const height = place ? y - place.y : 0;
  spot.visible = heightLine.visible = height > HOVER_HEIGHT + 1.2;
  if (!spot.visible) return;
  spot.position.set(x, place.y + .12, z);
  spot.scale.setScalar(Math.max(.5, 1 - height / 80));
  heightLine.position.set(x, place.y + (height - 1) / 2, z);
  heightLine.scale.y = height - 1;
}

/* ---------- Exhaust ---------- */

const puffShape = new THREE.IcosahedronGeometry(.42, 0);
const puffs = Array.from({ length: 36 }, () => {
  const mesh = new THREE.Mesh(puffShape, glowingPaint(COLORS.cream, { transparent: true }));
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, life: 0 };
});
let nextPuff = 0, nextPuffTime = 0;

export const goldExhaust = () => puffs.forEach(({ mesh }) => mesh.material.color.setHex(COLORS.yellow));

function updateExhaust(speed, seconds) {
  const { x, y, z } = ship.position;
  if (speed > 6 && state.time > nextPuffTime) {
    nextPuffTime = state.time + .045;
    const puff = puffs[nextPuff++ % puffs.length];
    puff.life = 1;
    puff.mesh.position.set(
      x - sin(state.heading) * 3 + Math.random() - .5,
      y - 1.3 + Math.random() * .5,
      z - cos(state.heading) * 3 + Math.random() - .5);
  }
  for (const puff of puffs) {
    if (puff.life <= 0) continue;
    puff.life -= seconds * 1.7;
    puff.mesh.visible = puff.life > 0;
    puff.mesh.material.opacity = Math.max(0, puff.life) * .55;
    puff.mesh.scale.setScalar(1.7 - puff.life);
  }
}

/* ---------- Every frame ---------- */

/** Pose the ship. position, heading and bank are already smoothed between physics steps. */
export function drawShip({ position, heading, bank, velocity }, seconds) {
  const speed = Math.hypot(velocity.x, velocity.z);
  const bob = REDUCED_MOTION ? 0 : sin(state.time * 2.4) * .14;
  ship.position.set(position.x, position.y + bob, position.z);
  ship.rotation.y = heading;

  state.rollLeft = Math.max(0, state.rollLeft - seconds * 1.7);
  const left = state.rollLeft;
  const rolled = left > 0 ? 1 - (1 - left) ** 2 * (1 + 2 * left) : 0;       // slow start, slow finish
  hull.rotation.z = bank - rolled * Math.PI * 2;

  const pitch = clamp(speed * .007, 0, .2) - clamp(velocity.y * .04, -.5, .5);
  hull.rotation.x += (pitch - hull.rotation.x) * ease(7, seconds);

  const flameLength = .15 + Math.min(2, state.thrust / SPEED.normal);
  flames.forEach((flame, i) => { flame.scale.z = flameLength * (1 + .25 * sin(state.time * 40 + i)); });

  updateHeightMarks(position);
  updateExhaust(speed, seconds);
}
