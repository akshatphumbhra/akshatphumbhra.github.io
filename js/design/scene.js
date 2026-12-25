// The stage: renderer, camera and lights.

import { SIDEWAYS_PHONE, SMALL_SCREEN } from '../settings.js';
import { byId } from '../helpers/dom.js';
import { COLORS } from './colors.js';

const MOST_PIXELS = 5e6;     // very sharp screens are drawn a little softer to stay smooth

export const renderer = new THREE.WebGLRenderer({
  canvas: byId('view'),
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.space);

export const camera = new THREE.PerspectiveCamera(38, 1, 1, 1100);

/* ---------- Lights ---------- */

scene.add(new THREE.HemisphereLight(0xf4f2ff, 0x4a4a9a, .68));

const sun = new THREE.DirectionalLight(0xfff4dc, .48);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -.0006;
sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
scene.add(sun, sun.target);

/** Shadows only cover the area around the ship, so the sun travels with it. */
export function moveSunTo(point) {
  sun.target.position.copy(point);
  sun.position.set(point.x - 34, point.y + 70, point.z + 36);
}

/* ---------- Size and sharpness ---------- */

export const view = { width: 0, height: 0, isSmall: false, isSideways: false };
let sharpness = 1;

export function resize() {
  view.width = innerWidth;
  view.height = innerHeight;
  view.isSideways = SIDEWAYS_PHONE.matches;
  view.isSmall = view.width <= SMALL_SCREEN && !view.isSideways;

  const mostSharpness = Math.max(1, Math.sqrt(MOST_PIXELS / (view.width * view.height)));
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, mostSharpness) * sharpness);
  renderer.setSize(view.width, view.height, false);
  camera.aspect = view.width / view.height;
}

/** 1 is full quality. Lower values draw fewer pixels and coarser shadows. */
export function setSharpness(value) {
  sharpness = value;
  if (value < .8 && sun.shadow.mapSize.x > 1024) {
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  resize();
}

/* ---------- Animation ---------- */

const animations = [];

/** Register something that moves by itself. It is called every frame with (time, seconds). */
export const animate = move => animations.push(move);

export const playAnimations = (time, seconds) => animations.forEach(move => move(time, seconds));
