// Keyboard, mouse and touch.

import { state } from '../state.js';
import { byId } from '../helpers/dom.js';
import { clamp, groundDistance } from '../helpers/math.js';
import { placeBelow, stops } from '../places.js';
import { COLORS } from '../design/colors.js';
import { groundMeshes } from '../design/ground.js';
import { camera } from '../design/scene.js';
import { addFlat } from '../design/shapes.js';
import { flyTo, shipBody, travelTo } from './flight.js';
import { playSwoosh } from './sound.js';

const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost',
  Space: 'up', KeyE: 'up',
  KeyC: 'down', KeyQ: 'down',
  KeyF: 'fire',
};
const STEERING = ['forward', 'back', 'left', 'right'];
const LONG_PRESS = 350;      // milliseconds: shorter is a click to fly there, longer is steering

/** Which controls are being held down right now. */
export const keys = {};

/* ---------- Keyboard ---------- */

// Space presses a button only for someone moving through the page with Tab. Otherwise it always climbs.
const isPressingButton = event => event.code === 'Space'
  && document.activeElement.matches('button:focus-visible, .isle:focus-visible');

function barrelRoll() {
  if (state.rollLeft > 0) return;
  state.rollLeft = 1;
  playSwoosh();
}

export function listenToKeyboard({ onMap, onEscape }) {
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Escape') onEscape();
    if (event.code === 'KeyM') onMap();
    if (event.code === 'KeyR' && !event.repeat) barrelRoll();

    const control = KEYS[event.code];
    if (!control || isPressingButton(event)) return;
    keys[control] = true;
    if (STEERING.includes(control)) {
      state.target = null;
      state.steeringByPointer = false;
    }
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  addEventListener('keyup', event => {
    if (KEYS[event.code]) keys[KEYS[event.code]] = false;
  });
  addEventListener('blur', () => {
    for (const control in keys) keys[control] = false;
    state.steeringByPointer = false;
  });
}

/* ---------- Mouse and touch: click to fly there, hold to steer ---------- */

const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const flightLevel = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointInAir = new THREE.Vector3();
let pressedAt = 0;

const isLongPress = () => performance.now() - pressedAt > LONG_PRESS;

const facesUp = ({ face, object }) => face.normal.clone().transformDirection(object.matrixWorld).y > .5;

/** Send the ship to whatever is under the pointer: the ground, or a point in the air at its own height. */
export function aimAtPointer() {
  ray.setFromCamera(pointer, camera);
  const [ground] = ray.intersectObjects(groundMeshes);
  if (ground && facesUp(ground)) {
    flyTo(ground.point.x, ground.point.z, isLongPress() ? null : ground.object.userData.place.y);
    return;
  }
  flightLevel.constant = -shipBody.position.y;
  if (ray.ray.intersectPlane(flightLevel, pointInAir)) flyTo(pointInAir.x, pointInAir.z);
}

function releasePointer() {
  const { target } = state;
  if (state.steeringByPointer && isLongPress()) {
    state.target = null;                       // let go after steering: coast to a stop
  } else if (state.steeringByPointer && target) {
    const stop = stops.find(stop => stop.y === target.ground && groundDistance(stop, target) < 5);
    if (stop) travelTo(stop.id);               // clicked close to a pad: land on it
  }
  state.steeringByPointer = false;
}

export function listenToPointer({ onPress }) {
  const view = byId('view');
  const follow = event => pointer.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2);

  view.addEventListener('pointerdown', event => {
    if (event.button) return;
    view.setPointerCapture(event.pointerId);
    state.steeringByPointer = true;
    pressedAt = performance.now();
    follow(event);
    aimAtPointer();
    onPress();
  });
  view.addEventListener('pointermove', event => { if (state.steeringByPointer) follow(event); });
  view.addEventListener('pointerup', releasePointer);
  view.addEventListener('pointercancel', releasePointer);
  view.addEventListener('wheel', event => {
    event.preventDefault();
    state.zoom = clamp(state.zoom * Math.exp(event.deltaY * .001), .65, 1.7);
  }, { passive: false });
}

/* ---------- Buttons for touch screens ---------- */

export function listenToTouchButtons() {
  for (const [id, control] of [['rise', 'up'], ['sink', 'down'], ['fire', 'fire']]) {
    const button = byId(id);
    button.addEventListener('pointerdown', event => {
      button.setPointerCapture(event.pointerId);
      keys[control] = true;
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(end, () => { keys[control] = false; });
    }
    button.addEventListener('contextmenu', event => event.preventDefault());
  }
}

/* ---------- Marker showing where the ship is heading ---------- */

const marker = addFlat(new THREE.RingGeometry(.8, 1.15, 32), COLORS.cream, 0, .1, 0);

export function updateMarker(shipHeight) {
  const { target } = state;
  marker.visible = !!target;
  if (!target) return;
  const ground = target.ground ?? placeBelow(target.x, shipHeight, target.z)?.y ?? shipHeight - 2;
  marker.position.set(target.x, ground + .1, target.z);
  marker.scale.setScalar(1 + .15 * Math.sin(state.time * 6));
}
