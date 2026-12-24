// Words: painted on the ground, or standing up as loose letters you can crash into.

import { CAMERA_TURN, SCREEN_UP, TOUCH } from '../settings.js';
import { home, places, stops } from '../places.js';
import { addLoose } from '../logic/physics.js';
import { COLORS } from './colors.js';
import { renderer, scene } from './scene.js';
import { addMesh } from './shapes.js';

const LETTER_FONT = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/fonts/helvetiker_bold.typeface.json';
const FONT_WAIT = 2500;        // milliseconds before giving up and using a fallback font
const LETTER_GAP = .45;
const LETTER_DEPTH = 1.1;

/* ---------- Painted on the ground ---------- */

function paintOnGround(text, x, y, z, height, color) {
  const font = '700 96px Unbounded, "Arial Black", sans-serif';
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  brush.font = font;
  canvas.width = Math.ceil(brush.measureText(text).width) + 24;
  canvas.height = 136;
  brush.font = font;                         // resizing the canvas clears its settings
  brush.fillStyle = color;
  brush.textBaseline = 'middle';
  brush.fillText(text, 12, 70);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.minFilter = THREE.LinearFilter;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(height * canvas.width / canvas.height, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  sign.rotation.set(-Math.PI / 2, 0, CAMERA_TURN);
  sign.position.set(x, y + .08, z);
  scene.add(sign);
}

function paintSigns() {
  for (const stop of stops) {
    paintOnGround(stop.name, stop.x - SCREEN_UP.x * 7, stop.y, stop.z - SCREEN_UP.z * 7, 2.7, stop.place.shades.text);
  }
  const hints = TOUCH ? ['↑ go up', '↓ go down'] : ['Space: go up', 'C: go down'];
  hints.forEach((hint, line) => {
    const toward = 18 + line * 3.4;
    paintOnGround(hint, -SCREEN_UP.x * toward, home.y, -SCREEN_UP.z * toward, 2.5, home.shades.text);
  });
}

/* ---------- Loose letters ---------- */

function standUpWord(word, { x, y, z, turn = 0, size, color, font }) {
  const letters = [...word].map(letter => {
    const geometry = new THREE.TextGeometry(letter, {
      font, size, height: LETTER_DEPTH, curveSegments: 6,
      bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2,
    });
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox.getSize(new THREE.Vector3());
    geometry.center();
    return { geometry, bounds };
  });

  const wordWidth = letters.reduce((total, { bounds }) => total + bounds.x + LETTER_GAP, -LETTER_GAP);
  let left = -wordWidth / 2;
  for (const { geometry, bounds } of letters) {
    const along = left + bounds.x / 2;
    const mesh = addMesh(scene, geometry, color,
      x + Math.cos(turn) * along, y + bounds.y / 2 + .01, z - Math.sin(turn) * along);
    mesh.rotation.y = turn;
    addLoose({
      position: mesh.position,
      rotation: mesh.quaternion,
      shape: new CANNON.Box(new CANNON.Vec3(bounds.x / 2, bounds.y / 2, bounds.z / 2)),
      mass: 1.1,
      move: (position, rotation) => {
        mesh.position.copy(position);
        mesh.quaternion.copy(rotation);
      },
    });
    left += bounds.x + LETTER_GAP;
  }
}

async function standUpNames() {
  const planets = places.filter(place => place.isPlanet);
  try {
    const response = await fetch(LETTER_FONT, { signal: AbortSignal.timeout(6000) });
    const font = new THREE.Font(await response.json());
    standUpWord('AKSHAT', { x: 0, y: home.y, z: -8.5, size: 3.1, color: COLORS.cream, font });
    standUpWord('PHUMBHRA', { x: 0, y: home.y, z: -2.5, size: 3.1, color: COLORS.red, font });
    for (const { name, x, y, z } of planets) {
      standUpWord(name.toUpperCase(), { x, y, z, turn: CAMERA_TURN, size: 3.4, color: COLORS.cream, font });
    }
  } catch {
    // The 3D font didn't load: paint the names on the ground instead
    paintOnGround('AKSHAT', 0, home.y, -8, 5, '#f7f5ff');
    paintOnGround('PHUMBHRA', 0, home.y, -2.5, 5, '#f7f5ff');
    for (const { name, x, y, z } of planets) paintOnGround(name.toUpperCase(), x, y, z, 5, '#f7f5ff');
  }
}

export async function addLettering() {
  const giveUp = new Promise(resolve => setTimeout(resolve, FONT_WAIT));
  await Promise.race([document.fonts.load('700 80px Unbounded'), giveUp]).catch(() => {});
  paintSigns();
  await standUpNames();
}
