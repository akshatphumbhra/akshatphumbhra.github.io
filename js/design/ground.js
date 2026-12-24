// The planets and islands themselves, with their landing pads.

import { REDUCED_MOTION } from '../settings.js';
import { state } from '../state.js';
import { clamp, TURN } from '../helpers/math.js';
import { places, radiusAt, stops } from '../places.js';
import { COLORS, shadesOf } from './colors.js';
import { scene } from './scene.js';
import { addFlat, addMesh, stripedPaint } from './shapes.js';

/* ---------- Building ---------- */

function buildPlanet(place) {
  const cut = Math.acos(place.centerDepth / place.radius);
  const body = new THREE.SphereGeometry(place.radius, 96, 48, 0, TURN, cut, Math.PI - cut);
  const top = addMesh(scene, new THREE.CircleGeometry(place.flatRadius, 96),
    new THREE.MeshLambertMaterial({ color: place.color }), place.x, place.y, place.z);
  top.rotation.x = -Math.PI / 2;
  return [addMesh(scene, body, stripedPaint(place.shades.stripes), place.x, place.y - place.centerDepth, place.z), top];
}

// Islands have a ragged rim and a rocky underside
function buildIsland(place) {
  const geometry = new THREE.CylinderGeometry(place.radius, place.radius * .22, place.depth, 120, 5);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const angle = Math.atan2(z, x);
    const depth = .5 - y / place.depth;          // 0 at the top, 1 at the bottom
    const stretch = 1.03
      + .03 * Math.sin(angle * 5 + place.x)
      + .02 * Math.sin(angle * 11 + place.z)
      + .2 * Math.sin(angle * 7 + y * .5 + place.x) * depth;
    points.setXYZ(i, x * stretch, y, z * stretch);
  }
  geometry.computeVertexNormals();

  const color = new THREE.Color(place.color);
  const side = new THREE.MeshPhongMaterial({
    color: color.clone().multiplyScalar(.55).lerp(new THREE.Color(0x2a2f78), .3),
    emissive: color.clone().multiplyScalar(.2),
    flatShading: true,
    shininess: 0,
    specular: 0,
  });
  const top = new THREE.MeshLambertMaterial({ color });
  const island = addMesh(scene, geometry, top, place.x, place.y - place.depth / 2, place.z);
  island.material = [side, top, side];
  return [island];
}

for (const place of places) {
  place.shades = shadesOf(place.color);
  place.meshes = place.isPlanet ? buildPlanet(place) : buildIsland(place);
  for (const mesh of place.meshes) mesh.userData.place = place;
}

/** Every surface you can click to fly to. */
export const groundMeshes = places.flatMap(place => place.meshes);

/* ---------- Landing pads ---------- */

for (const stop of stops) {
  const { x, y, z, place } = stop;
  addFlat(new THREE.CircleGeometry(4.6, 48), place.shades.pad, x, y + .04, z);
  stop.ring = addFlat(new THREE.RingGeometry(3.9, 4.6, 48), COLORS.cream, x, y + .06, z);
}

/** Rings are yellow while you are parked, dim once visited, and pulse to invite you before that. */
export function updatePads() {
  for (const stop of stops) {
    const isOpen = stop === state.openStop;
    stop.ring.material.color.setHex(isOpen ? COLORS.yellow : stop.seen ? stop.place.shades.crater : COLORS.cream);
    stop.ring.scale.setScalar(isOpen || REDUCED_MOTION ? 1 : 1 + .04 * Math.sin(state.time * 3));
  }
}

/* ---------- Seeing through the ground ---------- */

const SAMPLES = 24;

// Walk along the line of sight and check whether it dips inside the place
function isBetween(place, eye, ship) {
  const length = eye.distanceTo(ship);
  for (let i = 0; i <= SAMPLES; i++) {
    const along = i / SAMPLES * (length - 2) / length;
    const depth = place.y - (eye.y + (ship.y - eye.y) * along);
    if (depth <= 0 || depth >= place.depth) continue;
    const x = eye.x + (ship.x - eye.x) * along - place.x;
    const z = eye.z + (ship.z - eye.z) * along - place.z;
    if (Math.hypot(x, z) < radiusAt(place, depth)) return true;
  }
  return false;
}

/** Fade any planet or island that comes between the camera and the ship. */
export function fadeWhatHidesTheShip(eye, ship, seconds) {
  for (const place of places) {
    const goal = isBetween(place, eye, ship) ? .25 : 1;
    for (const material of place.meshes.flatMap(mesh => mesh.material)) {
      if (material.opacity === goal) continue;
      material.opacity += clamp(goal - material.opacity, -seconds * 4, seconds * 4);
      material.transparent = material.opacity < 1;
    }
  }
}
