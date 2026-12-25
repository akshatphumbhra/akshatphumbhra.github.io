// The camera keeps one angle, looks slightly ahead of the ship and makes room for an open card.

import {
  CAMERA_DISTANCE, CAMERA_TILT, CAMERA_TURN, HOVER_HEIGHT, REDUCED_MOTION, SCREEN_UP, START,
} from '../settings.js';
import { state } from '../state.js';
import { clamp, ease } from '../helpers/math.js';
import { camera, moveSunTo, view } from '../design/scene.js';

const LOOK_AHEAD = .22;      // seconds of travel

const focus = new THREE.Vector3(START.x, 0, START.z - 5);
const towardsCamera = new THREE.Vector3(
  Math.sin(CAMERA_TURN) * Math.cos(CAMERA_TILT),
  Math.sin(CAMERA_TILT),
  Math.cos(CAMERA_TURN) * Math.cos(CAMERA_TILT));
const shift = { x: 0, y: 0 };                 // moves the picture aside for a card, in pixels
let intro = REDUCED_MOTION ? 1 : 1.9;         // starts far away and flies in

// Where the camera should look, before smoothing
function idealFocus({ position, velocity }) {
  const { openStop } = state;
  const x = position.x + velocity.x * LOOK_AHEAD, z = position.z + velocity.z * LOOK_AHEAD;
  if (!openStop) return { x: x + SCREEN_UP.x * 3, z: z + SCREEN_UP.z * 3 };
  const towardsLandmark = view.isSmall ? .12 : .4;
  return {
    x: x + (openStop.landmark.x - openStop.x) * towardsLandmark,
    z: z + (openStop.landmark.z - openStop.z) * towardsLandmark,
  };
}

export function followShip(pose, seconds) {
  const goal = idealFocus(pose);
  const follow = ease(3.2, seconds);
  focus.x += (goal.x - focus.x) * follow;
  focus.z += (goal.z - focus.z) * follow;
  focus.y += (pose.position.y - HOVER_HEIGHT - focus.y) * ease(5, seconds);

  intro += (1 - intro) * ease(1.6, seconds);
  const forTallScreens = clamp(1.25 / camera.aspect, 1, 1.7);
  const distance = CAMERA_DISTANCE * state.zoom * intro * forTallScreens;
  camera.position.copy(focus).addScaledVector(towardsCamera, distance);
  camera.lookAt(focus);

  const hasCard = !!state.openStop;
  const aside = view.isSideways ? .25 : .16;     // a card takes up more of a sideways phone
  shift.x += ((hasCard && !view.isSmall ? view.width * aside : 0) - shift.x) * follow;
  shift.y += ((hasCard && view.isSmall ? view.height * .2 : 0) - shift.y) * follow;
  camera.setViewOffset(view.width, view.height, shift.x, shift.y, view.width, view.height);
  camera.updateMatrixWorld();

  moveSunTo(focus);
}
