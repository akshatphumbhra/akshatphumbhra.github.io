// How the ship flies: steering by hand, autopilot, hovering and climbing.

import {
  CEILING, CLIMB_SPEED, FLOOR, GRAVITY, HOVER_HEIGHT, SCREEN_RIGHT, SCREEN_UP, SPEED, START, WORLD_EDGE,
} from '../settings.js';
import { START_HEADING, state } from '../state.js';
import { clamp, ease, mix } from '../helpers/math.js';
import { findStop, home, placeBelow, places } from '../places.js';
import { obstacles, SOLID, world } from './physics.js';

const { hypot } = Math;

/* ---------- The ship's solid shape: a row of balls for the body and wings ---------- */

export const shipBody = new CANNON.Body({ mass: 9, collisionFilterGroup: SOLID, collisionFilterMask: SOLID });
const balls = [
  { radius: 1.2, at: [0, 0, 0] },
  { radius: .8, at: [0, 0, 1.7] },
  { radius: 1, at: [0, .1, -1.4] },
  { radius: .65, at: [-1.7, 0, -.9] },
  { radius: .65, at: [1.7, 0, -.9] },
  { radius: .6, at: [-2.75, .1, -1.5] },
  { radius: .6, at: [2.75, .1, -1.5] },
];
for (const { radius, at } of balls) shipBody.addShape(new CANNON.Sphere(radius), new CANNON.Vec3(...at));
shipBody.allowSleep = false;
shipBody.fixedRotation = true;               // steering turns it, crashes don't
shipBody.updateMassProperties();
world.addBody(shipBody);

const { position, velocity } = shipBody;
const straightUp = new CANNON.Vec3(0, 1, 0);

export function returnToStart() {
  position.set(START.x, home.y + HOVER_HEIGHT, START.z);
  velocity.setZero();
  state.target = null;
  state.heading = START_HEADING;
}
returnToStart();

/* ---------- Autopilot targets ---------- */

/** Fly to a point. `ground` is the height to land at, or null to keep flying level. */
export function flyTo(x, z, ground = null) {
  const distance = hypot(x, z), limit = WORLD_EDGE - 4;
  const shorten = distance > limit ? limit / distance : 1;
  state.target = { x: x * shorten, z: z * shorten, ground };
}

/** Fly to a stop by its id. Anything else means the start. */
export function travelTo(id) {
  const stop = findStop(id);
  state.dismissedStop = null;
  if (stop) flyTo(stop.x, stop.z, stop.y);
  else flyTo(START.x, START.z, home.y);
}

/* ---------- Steering ----------
   Each function returns a plan:
   x, z    direction to fly on the ground plan, one unit long
   speed   how fast to go
   level   height to aim for, or null to stay level */

const IDLE = { x: 0, z: 0, speed: 0, level: null };

function steerByHand(keys, topSpeed) {
  const right = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const forward = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
  if (!right && !forward) return null;
  const x = SCREEN_RIGHT.x * right + SCREEN_UP.x * forward;
  const z = SCREEN_RIGHT.z * right + SCREEN_UP.z * forward;
  const length = hypot(x, z);
  return { x: x / length, z: z / length, speed: topSpeed, level: null };
}

function steerToTarget(topSpeed) {
  const { target } = state;
  const dx = target.x - position.x, dz = target.z - position.z;
  const distance = hypot(dx, dz) || .001;
  const landing = target.ground !== null;

  const isLow = !landing || position.y < target.ground + HOVER_HEIGHT + .5;
  if (distance < .7 && hypot(velocity.x, velocity.z) < 2.5 && isLow) {
    if (!state.steeringByPointer) state.target = null;
    return IDLE;
  }

  const plan = {
    x: dx / distance,
    z: dz / distance,
    speed: Math.min(Math.max(topSpeed, SPEED.autopilot), distance * 2),       // slow down on arrival
    level: null,
  };
  if (landing && distance < 30) plan.level = target.ground + HOVER_HEIGHT + clamp((distance - 5) / 12, 0, 1) * 7;
  else if (landing) plan.level = target.ground + 9;

  climbOverPlaces(plan, distance, landing);
  slideAroundObstacles(plan, distance);
  return plan;
}

/** Planets and islands on the way: rise above them, waiting at the edge until high enough. */
function climbOverPlaces(plan, distance, landing) {
  for (const place of places) {
    const dx = place.x - position.x, dz = place.z - position.z;
    const fromMiddle = hypot(dx, dz);
    const fromEdge = fromMiddle - place.radius;

    const isTuckedUnder = fromEdge < 5 && position.y < place.y && position.y > place.y - place.depth - 4;
    if (isTuckedUnder) {                       // back out from below the rim first
      plan.x = -dx / fromMiddle;
      plan.z = -dz / fromMiddle;
      plan.speed = 14;
      plan.level = fromEdge > 2.5 ? place.y + 9 : null;
      return;
    }

    const closest = clamp(dx * plan.x + dz * plan.z, 0, distance);
    const missesBy = hypot(dx - plan.x * closest, dz - plan.z * closest) - place.radius;
    const isAlreadyOver = landing && state.target.ground === place.y && fromEdge < -1 && position.y > place.y;
    if (missesBy > 4 || fromEdge > 55 || isAlreadyOver) continue;

    const isTooLow = plan.level === null ? position.y < place.y + 6 : plan.level < place.y + 9;
    if (isTooLow) plan.level = place.y + 9;
    if (position.y < place.y + 4) plan.speed = Math.min(plan.speed, clamp((fromEdge - 6) * 2.2, 0, 60));
  }
}

/** Landmarks, moons and the satellite: curve around the nearer side. */
function slideAroundObstacles(plan, distance) {
  for (const obstacle of obstacles) {
    const dx = obstacle.x - position.x, dz = obstacle.z - position.z;
    const fromMiddle = hypot(dx, dz);
    const gap = fromMiddle - obstacle.radius - 2.5;
    const isAboveOrBelow = position.y > obstacle.top + 3 || position.y < obstacle.bottom - 3;
    const isBehind = plan.x * dx + plan.z * dz <= 0;
    if (isAboveOrBelow || isBehind || gap > 6 || fromMiddle > distance + obstacle.radius) continue;

    const side = dx * plan.z - dz * plan.x > 0 ? 1 : -1;
    const strength = clamp(1 - gap / 6, 0, 1);
    const x = mix(plan.x, -dz / fromMiddle * side, strength);
    const z = mix(plan.z, dx / fromMiddle * side, strength);
    const length = hypot(x, z) || 1;
    plan.x = x / length;
    plan.z = z / length;
  }
}

/* ---------- One physics step ---------- */

let stuckFor = 0;

// If something is parked in the way, settle for being close enough
function giveUpWhenStuck(seconds) {
  const isStuck = state.target && !state.steeringByPointer && hypot(velocity.x, velocity.y, velocity.z) < 1.5;
  stuckFor = isStuck ? stuckFor + seconds : 0;
  if (stuckFor < .8) return;
  state.target = null;
  stuckFor = 0;
}

function pushTowards(plan, seconds) {
  const grip = state.target ? 7 : plan.speed ? 4.2 : 2.2;         // coasts a little when you let go
  const change = ease(grip, seconds);
  velocity.x += (plan.x * plan.speed - velocity.x) * change;
  velocity.z += (plan.z * plan.speed - velocity.z) * change;

  const distance = hypot(position.x, position.z);
  if (distance > WORLD_EDGE) {
    const push = (distance - WORLD_EDGE) * 80 * seconds;
    velocity.x -= position.x / distance * push;
    velocity.z -= position.z / distance * push;
  }
}

function climb(plan, keys, seconds) {
  const lift = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  const place = placeBelow(position.x, position.y, position.z);
  const lowest = place ? place.y + HOVER_HEIGHT : FLOOR;
  if (lift && state.target) state.target.ground = null;

  let speed = 0;
  if (lift) speed = lift * (keys.boost || state.ringBoost ? CLIMB_SPEED.boost : CLIMB_SPEED.normal);
  else if (plan.level !== null) speed = clamp((plan.level - position.y) * 2.6, -CLIMB_SPEED.autopilot, CLIMB_SPEED.autopilot);
  if (speed > 0) speed *= clamp((CEILING - position.y) / 5, 0, 1);
  if (speed < 0) speed *= clamp((position.y - lowest) / 3, .1, 1);        // settle gently

  velocity.y += (speed - velocity.y) * ease(6, seconds);
  if (position.y <= lowest) {
    position.y = lowest;
    velocity.y = Math.max(0, velocity.y);
  }
  shipBody.force.y += shipBody.mass * GRAVITY;       // the engines cancel gravity, so height holds
}

function turnTowards(plan, seconds) {
  let turn = 0;
  if (plan.speed > 1.5) {
    turn = Math.atan2(plan.x, plan.z) - state.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));           // the short way round
    state.heading += turn * ease(8, seconds);
  }
  state.bank += (clamp(-turn * .9, -.75, .75) - state.bank) * ease(7, seconds);
}

export function steer(keys, seconds) {
  state.ringBoost = Math.max(0, state.ringBoost - seconds);
  const topSpeed = state.ringBoost ? SPEED.ring : keys.boost ? SPEED.boost : SPEED.normal;
  const plan = steerByHand(keys, topSpeed) || (state.target ? steerToTarget(topSpeed) : IDLE);

  giveUpWhenStuck(seconds);
  pushTowards(plan, seconds);
  climb(plan, keys, seconds);
  shipBody.quaternion.setFromAxisAngle(straightUp, state.heading);
  turnTowards(plan, seconds);
  state.thrust = plan.speed;
}

/* ---------- Smooth drawing ----------
   Physics moves in fixed steps, but screens refresh at any rate. Everything
   about the ship's pose is therefore drawn part-way between the last two steps. */

const before = { position: new THREE.Vector3(), heading: 0, bank: 0 };
const pose = { position: new THREE.Vector3(), heading: 0, bank: 0, velocity };

export function rememberPose() {
  before.position.copy(position);
  before.heading = state.heading;
  before.bank = state.bank;
}
rememberPose();

export function poseBetweenSteps(progress) {
  pose.position.lerpVectors(before.position, position, progress);
  pose.heading = mix(before.heading, state.heading, progress);
  pose.bank = mix(before.bank, state.bank, progress);
  return pose;
}
