// Yellow rings that give a burst of speed, and stars to find.

import { groundDistance, TURN } from '../helpers/math.js';
import { home, places, pointOn } from '../places.js';
import { obstacles } from '../logic/physics.js';
import { COLORS } from './colors.js';
import { scene } from './scene.js';
import { addMesh, glowingPaint } from './shapes.js';

/* ---------- Speed rings, halfway along each route and tilted to match the climb ---------- */

export const rings = [];

const isBlocked = ({ x, y, z }) => obstacles.some(obstacle =>
  Math.hypot(obstacle.x - x, obstacle.z - z) < obstacle.radius + 7
  && y > obstacle.bottom - 5 && y < obstacle.top + 5);

function addRing(from, to) {
  const distance = groundDistance(from, to);
  const halfway = (from.radius + (distance - from.radius - to.radius) / 2) / distance;
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(4.6, .42, 10, 40), glowingPaint(COLORS.yellow));
  mesh.position.set(from.x, from.y, from.z).lerp(new THREE.Vector3(to.x, to.y, to.z), halfway);
  mesh.position.y += 4;
  if (isBlocked(mesh.position)) return;
  mesh.lookAt(to.x, to.y + 4, to.z);
  scene.add(mesh);
  rings.push({ mesh, glow: 0 });
}

const destinations = places.filter(place => place !== home);
for (const place of destinations) addRing(home, place);
destinations.forEach((place, i) => addRing(place, destinations[(i + 1) % destinations.length]));

/* ---------- Stars ---------- */

export const stars = [];

const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const angle = i / 10 * TURN + Math.PI / 2, radius = i % 2 ? .62 : 1.4;
  starShape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
}
const starGeometry = new THREE.ExtrudeGeometry(starShape,
  { depth: .4, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1 });
starGeometry.center();
const gold = new THREE.MeshLambertMaterial({ color: COLORS.yellow, emissive: 0x8a6500 });

for (const place of places) {
  const rim = place.radius;
  // How far right, away from the camera, and up from the middle of the surface
  const spots = [[0, -(rim + 7), -13], [0, rim * .3, 21]];
  if (place.isPlanet) spots.push([-(rim + 8), 0, -26], [rim + 8, 0, -26], [0, rim + 8, -6], [24, -30, 34]);
  for (const [right, away, up] of spots) {
    const { x, z } = pointOn(place, right, away);
    stars.push(addMesh(scene, starGeometry, gold, x, place.y + up, z));
  }
}
