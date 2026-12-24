// Puts the world together, then runs it: one update for every frame the screen shows.

import { PHYSICS_STEP, REDUCED_MOTION } from './settings.js';
import { state } from './state.js';
import { byId } from './helpers/dom.js';

// Loading these builds the world. Order matters: rings avoid the obstacles added before them.
import './design/backdrop.js';
import { fadeWhatHidesTheShip, updatePads } from './design/ground.js';
import './design/landmarks.js';
import './design/loose-things.js';
import './design/satellite.js';
import './design/saucer.js';
import './design/collectibles.js';
import { addLettering } from './design/lettering.js';
import { camera, playAnimations, renderer, resize, scene } from './design/scene.js';
import { drawShip, ship } from './design/ship.js';
import { updateSparks } from './design/sparks.js';

import { followShip } from './logic/camera.js';
import {
  aimAtPointer, keys, listenToKeyboard, listenToPointer, listenToTouchButtons, updateMarker,
} from './logic/controls.js';
import { poseBetweenSteps, rememberPose, returnToStart, steer, travelTo } from './logic/flight.js';
import { drawLasers, stepLasers } from './logic/lasers.js';
import { drawLooseThings, putEverythingBack, stepPhysics } from './logic/physics.js';
import { watchFrameRate } from './logic/quality.js';
import { bringBackStars, collectStars, flyThroughRings } from './logic/rewards.js';
import { setUpSound } from './logic/sound.js';
import { checkForArrival, closeStop } from './logic/visits.js';

import { setUpCards } from './ui/cards.js';
import { setUpGuide, updateGuide } from './ui/guide.js';
import { updateMiniMap } from './ui/mini-map.js';
import { showProgress } from './ui/progress.js';
import { isMapOpen, setUpStarMap, toggleMap, updateStarMap } from './ui/star-map.js';

const LONGEST_FRAME = .05;   // seconds: after a long pause, carry on instead of jumping ahead

/* ---------- Set up ---------- */

function resetWorld() {
  putEverythingBack();
  bringBackStars();
  returnToStart();
  rememberPose();
  state.rocketTime = 0;
  showProgress();
  toggleMap(false);
}

function setUp() {
  resize();
  addEventListener('resize', resize);

  setUpSound();
  setUpCards({ onTravel: travelTo, onClose: closeStop });
  setUpStarMap({ onTravel: travelTo });
  setUpGuide({ onTravel: travelTo });
  showProgress();
  byId('reset').onclick = resetWorld;

  listenToKeyboard({
    onMap: () => toggleMap(),
    onEscape: () => isMapOpen() ? toggleMap(false) : closeStop(),
  });
  listenToPointer({ onPress: () => toggleMap(false) });
  listenToTouchButtons();
}

/* ---------- One frame ---------- */

let unspentTime = 0;         // time that has passed but not been simulated yet

/** Physics always moves in steps of the same size, however fast the screen refreshes. */
function simulate(seconds) {
  unspentTime += seconds;
  while (unspentTime >= PHYSICS_STEP) {
    unspentTime -= PHYSICS_STEP;
    rememberPose();
    if (state.steeringByPointer) aimAtPointer();
    steer(keys, PHYSICS_STEP);
    stepPhysics();
    stepLasers(keys.fire, PHYSICS_STEP);
  }
}

export function update(seconds) {
  state.time += seconds;
  state.saucerDizzy = Math.max(0, state.saucerDizzy - seconds);
  simulate(seconds);

  /* Move things to where they are now */
  const pose = poseBetweenSteps(unspentTime / PHYSICS_STEP);
  drawShip(pose, seconds);
  drawLooseThings(unspentTime);
  drawLasers(unspentTime);
  updateSparks(seconds);
  if (!REDUCED_MOTION) playAnimations(state.time, seconds);

  /* React to where the ship is */
  checkForArrival(pose.position);
  flyThroughRings(pose.position, seconds);
  collectStars(pose.position, !REDUCED_MOTION);
  updatePads();
  updateMarker(pose.position.y);

  /* Show it */
  followShip(pose, seconds);
  fadeWhatHidesTheShip(camera.position, ship.position, seconds);
  updateMiniMap(pose.position);
  updateStarMap(pose.position);
  updateGuide(pose.position);
  renderer.render(scene, camera);
}

/* ---------- Start ---------- */

export async function start() {
  await addLettering();
  setUp();
  if (REDUCED_MOTION) playAnimations(1, 0);  // put everything in place once, then leave it still

  // Draw once behind the loading screen while the sparks are still visible, so the graphics card
  // is ready for them and the first crash doesn't stutter
  renderer.render(scene, camera);

  let last = performance.now();
  const loop = now => {
    const seconds = Math.max(0, now - last) / 1000;
    last = now;
    watchFrameRate(seconds);
    update(Math.min(LONGEST_FRAME, seconds));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(now => {
    loop(now);
    byId('loading').classList.add('gone');
  });
}
