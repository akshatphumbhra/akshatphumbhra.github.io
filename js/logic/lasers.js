import { PHYSICS_STEP } from '../settings.js';
import { state } from '../state.js';
import { places, radiusAt } from '../places.js';
import { COLORS } from '../design/colors.js';
import { saucer } from '../design/saucer.js';
import { scene } from '../design/scene.js';
import { cylinder, glowingPaint } from '../design/shapes.js';
import { burst } from '../design/sparks.js';
import { showToast } from '../ui/toast.js';
import { shipBody } from './flight.js';
import { looseThings, obstacles } from './physics.js';
import { playFanfare, playHit, playLaser } from './sound.js';

const SPEED = 105;
const RELOAD = .2;           // seconds between shots
const LIFETIME = .9;

const boltShape = cylinder(.13, .13, 2.6, 8);
boltShape.rotateX(Math.PI / 2);
const boltPaint = glowingPaint(COLORS.mint);

const bolts = Array.from({ length: 24 }, () => {
  const mesh = new THREE.Mesh(boltShape, boltPaint);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, life: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3() };
});
let nextBolt = 0, reload = 0;

export function fireLasers() {
  const ahead = { x: Math.sin(state.heading), z: Math.cos(state.heading) };
  const { x, y, z } = shipBody.position;
  for (const side of [-.95, .95]) {
    const bolt = bolts[nextBolt++ % bolts.length];
    bolt.life = LIFETIME;
    bolt.position.set(x + ahead.z * side + ahead.x * 2, y, z - ahead.x * side + ahead.z * 2);
    bolt.velocity.set(ahead.x * SPEED, 0, ahead.z * SPEED);
    bolt.mesh.rotation.y = state.heading;
  }
  playLaser();
}

/* ---------- Hits ---------- */

const randomSpin = () => (Math.random() - .5) * 12;

function hitsLooseThing({ position, velocity }) {
  for (const { body } of looseThings) {
    const reach = Math.min(body.boundingRadius, 2.4) + .9;
    const dx = body.position.x - position.x, dy = body.position.y - position.y, dz = body.position.z - position.z;
    if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
    body.wakeUp();
    body.velocity.x += velocity.x * .2;
    body.velocity.y += 9;
    body.velocity.z += velocity.z * .2;
    body.angularVelocity.set(randomSpin(), randomSpin(), randomSpin());
    burst(position, 7, 14);
    playHit();
    return true;
  }
  return false;
}

function hitsSaucer({ position }) {
  if (state.saucerDizzy > 0 || saucer.position.distanceTo(position) > 5) return false;
  state.saucerDizzy = 2;
  burst(saucer.position, 50, 26);
  showToast('You hit the flying saucer!');
  playFanfare();
  return true;
}

function hitsSolid({ position: { x, y, z } }) {
  const isInObstacle = obstacles.some(obstacle => y > obstacle.bottom && y < obstacle.top
    && Math.hypot(obstacle.x - x, obstacle.z - z) < obstacle.radius - .5);
  const isInGround = () => places.some(place => y < place.y && y > place.y - place.depth
    && Math.hypot(place.x - x, place.z - z) < radiusAt(place, place.y - y));
  if (!isInObstacle && !isInGround()) return false;
  burst({ x, y, z }, 4, 9, [COLORS.mint, COLORS.cream]);
  return true;
}

/* ---------- Every step and every frame ---------- */

export function stepLasers(isFiring, seconds) {
  reload -= seconds;
  if (isFiring && reload <= 0) {
    fireLasers();
    reload = RELOAD;
  }
  for (const bolt of bolts) {
    if (bolt.life <= 0) continue;
    bolt.life -= seconds;
    bolt.position.addScaledVector(bolt.velocity, seconds);
    if (hitsLooseThing(bolt) || hitsSaucer(bolt) || hitsSolid(bolt)) bolt.life = 0;
  }
}

export function drawLasers(sinceStep) {
  for (const { mesh, life, position, velocity } of bolts) {
    mesh.visible = life > 0;
    if (mesh.visible) mesh.position.copy(position).addScaledVector(velocity, sinceStep - PHYSICS_STEP);
  }
}
