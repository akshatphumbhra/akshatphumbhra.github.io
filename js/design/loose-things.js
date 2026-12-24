// Things to knock about: crates, balls, rocks and crystals. Also craters and the small moons.

import { seededRandom, TURN } from '../helpers/math.js';
import { findPlace, home, isNearStop, places, pointOn } from '../places.js';
import { addLoose, addObstacle, addSolid, looseThings } from '../logic/physics.js';
import { COLORS } from './colors.js';
import { animate, scene } from './scene.js';
import { addFlat, addMesh, ball, box, cone, Copies, stripedPaint } from './shapes.js';

const random = seededRandom(11);
const upright = new THREE.Quaternion();
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const anyRotation = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 3, random() * 3, 0));

/* ---------- Crates ---------- */

const CRATE = 1.7;
const crates = new Copies(box(CRATE, CRATE, CRATE), 60);
const crateBands = new Copies(box(CRATE * 1.03, CRATE * .16, CRATE * 1.03), 60);

function addCrate(x, y, z, color) {
  const moveCrate = crates.add(color, point(1, 1, 1));
  const moveBand = crateBands.add(COLORS.cream, point(1, 1, 1));
  addLoose({
    position: point(x, y, z),
    rotation: upright,
    shape: new CANNON.Box(new CANNON.Vec3(CRATE / 2, CRATE / 2, CRATE / 2)),
    mass: .8,
    move: (position, rotation) => {
      moveCrate(position, rotation);
      moveBand(position, rotation);
    },
  });
}

// Three crates, then two, then one
function addPile(placeId, right, away, color) {
  const place = findPlace(placeId);
  const { x, z } = pointOn(place, right, away);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      addCrate(x + (i - (2 - row) / 2) * 1.85, place.y + .86 + row * 1.72, z, color);
    }
  }
}
addPile('home', -23.6, -5.3, COLORS.red);
addPile('home', 19.3, -15.4, COLORS.yellow);
addPile('contact', 12.8, -6, COLORS.red);
addPile('work', -26, 20, COLORS.yellow);
addPile('work', 26, 21, COLORS.blue);
addPile('projects', -26, 21, COLORS.yellow);
addPile('projects', 26, 20, COLORS.blue);

/* ---------- Balls ---------- */

const balls = new Copies(ball(1), 20);

function addBall(placeId, right, away, radius, color) {
  const place = findPlace(placeId);
  const { x, z } = pointOn(place, right, away);
  addLoose({
    position: point(x, place.y + radius + .02, z),
    rotation: upright,
    shape: new CANNON.Sphere(radius),
    mass: .7,
    move: balls.add(color, point(radius, radius, radius)),
  });
}
addBall('home', 17.9, -23.3, 1.7, COLORS.cream);
addBall('home', -18.9, -17.2, 1.2, COLORS.yellow);
addBall('home', 26.5, 4.4, 1.5, COLORS.red);
addBall('about', 8.7, -9, 1.4, COLORS.yellow);
addBall('work', -5, -30, 1.6, COLORS.red);
addBall('work', 37, 6, 1.3, COLORS.cream);
addBall('projects', 5, -30, 1.5, COLORS.mint);
addBall('projects', -37, 6, 1.6, COLORS.cream);

/* ---------- Rocks and crystals ---------- */

const rocks = new Copies(new THREE.IcosahedronGeometry(1, 0), 160);
const crystals = new Copies(cone(1, 1, 5), 120);

function addRock(x, y, z, size, color, mass) {
  addLoose({
    position: point(x, y, z),
    rotation: anyRotation(),
    shape: new CANNON.Sphere(size * .85),
    mass,
    move: rocks.add(color, point(size, size, size)),
  });
}

function addCrystals(x, y, z, size) {
  for (let i = 0; i < 3; i++) {
    const height = size * (1.8 + random() * 1.8);
    addLoose({
      position: point(x + (i - 1) * size * .8, y + height / 2 + .02, z + random() * size * .6),
      rotation: upright,
      shape: new CANNON.Box(new CANNON.Vec3(size * .27, height / 2, size * .27)),
      mass: .6,
      move: crystals.add(i ? COLORS.mint : COLORS.blue, point(size * .36, height, size * .36)),
    });
  }
}

// Keep the big names and the starting spot clear
function isReserved(x, z, place) {
  if (place === home) return Math.abs(z) < 13 && Math.abs(x) < 20 || z > 12 && Math.abs(x) < 17;
  if (place.isPlanet && Math.hypot(x - place.x, z - place.z) < 22) return true;
  return isNearStop({ x, z }, place);
}

const isCrowded = (x, z) => looseThings.some(({ start }) => Math.hypot(x - start.x, z - start.z) < 5.5);

function scatterScenery(place) {
  const wanted = place.isPlanet ? 10 : place === home ? 8 : 4;
  for (let added = 0, tries = 0; added < wanted && tries < 300; tries++) {
    const angle = random() * TURN;
    const distance = place.flatRadius * (.55 + random() * .33);
    const x = place.x + Math.cos(angle) * distance, z = place.z + Math.sin(angle) * distance;
    if (isReserved(x, z, place) || isCrowded(x, z)) continue;

    const size = .7 + random() * 1.1;
    if (added % 2) addRock(x, place.y + size * .86, z, size, COLORS.rock, .6 + size * .6);
    else addCrystals(x, place.y, z, size);
    added++;
  }
}

function addCraters(place) {
  for (let i = 0; i < 3; i++) {
    const angle = place.x + i * 2.3, distance = place.flatRadius * .8, radius = 1 + i * .5;
    const x = place.x + Math.cos(angle) * distance, z = place.z + Math.sin(angle) * distance;
    if (isNearStop({ x, z }, place, 13 + radius, 0)) continue;
    addFlat(new THREE.CircleGeometry(radius, 24), place.shades.crater, x, place.y + .02, z);
  }
}

for (const place of places) {
  scatterScenery(place);
  addCraters(place);
}

/* ---------- Drifting rocks: they hang there until something hits them ---------- */

const isNearPlace = (x, y, z) => places.some(place =>
  Math.hypot(place.x - x, place.z - z) < place.radius + 6
  && y < place.y + 26 && y > place.y - Math.max(26, place.depth + 6));

for (let added = 0, tries = 0; added < 40 && tries < 900; tries++) {
  const angle = random() * TURN, distance = 42 + random() * 100;
  const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance - 8, y = -38 + random() * 92;
  const size = 1 + random() * 1.6;
  if (isNearPlace(x, y, z)) continue;
  addRock(x, y, z, size, added % 4 ? COLORS.rock : COLORS.pale, 1);
  added++;
}

// A belt around the projects planet
const belted = findPlace('projects');
for (let i = 0; i < 30; i++) {
  const angle = i / 30 * TURN + random() * .12;
  const distance = belted.radius + 11 + random() * 5;
  const size = .9 + random() * 1.3;
  addRock(
    belted.x + Math.cos(angle) * distance,
    belted.y - 17 + Math.sin(angle) * 5 + random() * 2,
    belted.z + Math.sin(angle) * distance,
    size, i % 3 ? COLORS.yellow : COLORS.cream, 1);
}

/* ---------- Moons you can bump into ---------- */

const moons = [
  { x: 44, y: 26, z: -62, radius: 7, stripes: ['#e8ecff', '#c3cbf0'] },
  { x: -66, y: -34, z: 112, radius: 8, stripes: ['#ff7a5c', '#e85f4d', '#ff9a78'] },
  { x: 40, y: -26, z: 52, radius: 6, stripes: ['#ffd34d', '#f5b93b'] },
  { x: -22, y: 44, z: -104, radius: 7, stripes: ['#7fe3c6', '#5fc2ae'] },
  { x: 52, y: 8, z: -122, radius: 8, stripes: ['#8f7be8', '#a994f5'] },
  { x: -134, y: 0, z: 38, radius: 9, stripes: ['#2b8fc4', '#58b4e0'] },
];
for (const { x, y, z, radius, stripes } of moons) {
  const moon = addMesh(scene, ball(radius, 32), stripedPaint(stripes), x, y, z);
  moon.rotation.z = radius * .1;
  moon.receiveShadow = false;
  addSolid(new CANNON.Sphere(radius), x, y, z);
  addObstacle({ x, z, radius, bottom: y - radius, top: y + radius });
  animate(time => { moon.rotation.y = time * .15; });
}
