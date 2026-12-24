// What is solid, what can be knocked over, and what autopilot has to steer around.

import { GRAVITY, PHYSICS_STEP } from '../settings.js';
import { places, radiusAt } from '../places.js';

const { Body, Box, Cylinder, Quaternion, Sphere, Vec3 } = CANNON;

/* ---------- World ---------- */

const isAwake = body => body.type === Body.DYNAMIC && body.sleepState !== Body.SLEEPING;

/**
 * Decides which pairs of objects might be touching. Almost everything is asleep
 * at any moment, so only things that are awake get compared with the rest.
 */
class AwakeBroadphase extends CANNON.NaiveBroadphase {
  collisionPairs(world, first, second) {
    const { bodies } = world;
    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i];
      if (!isAwake(body)) continue;
      for (let j = 0; j < bodies.length; j++) {
        const other = bodies[j];
        if (j === i || (j > i && isAwake(other))) continue;      // two awake bodies meet only once
        if (this.needBroadphaseCollision(body, other)) this.intersectionTest(body, other, first, second);
      }
    }
  }
}

export const world = new CANNON.World();
world.gravity.set(0, -GRAVITY, 0);
world.allowSleep = true;
world.broadphase = new AwakeBroadphase();
world.collisionMatrix = new CANNON.ObjectCollisionMatrix();      // these remember only what touches,
world.collisionMatrixPrevious = new CANNON.ObjectCollisionMatrix();      // not every possible pair
world.solver.iterations = 12;
world.defaultContactMaterial.friction = .35;
world.defaultContactMaterial.restitution = .25;

export const stepPhysics = () => world.step(PHYSICS_STEP);

/* ---------- Solid things that never move ---------- */

const upright = new Quaternion();
upright.setFromAxisAngle(new Vec3(1, 0, 0), -Math.PI / 2);       // cannon's cylinders lie on their side

export function addSolid(shape, x, y, z, rotation) {
  const body = new Body({ mass: 0 });
  body.addShape(shape, new Vec3(), rotation);
  body.position.set(x, y, z);
  world.addBody(body);
  return body;
}

// A planet is a stack of slices, thinner towards the bottom where it curves the most
const PLANET_SLICES = [0, .12, .3, .48, .62, .74, .83, .9, .95, .98, .995];

for (const place of places) {
  const cuts = (place.isPlanet ? PLANET_SLICES : [0, 1]).map(part => part * place.depth);
  for (let i = 1; i < cuts.length; i++) {
    const top = cuts[i - 1], bottom = cuts[i];
    const slice = new Cylinder(radiusAt(place, top), radiusAt(place, bottom), bottom - top, 24);
    addSolid(slice, place.x, place.y - (top + bottom) / 2, place.z, upright);
  }
}

const TOO_THIN = .25;        // windows, flags and masts are not worth bumping into

/** Add the physics shape that matches a mesh, or return false if it should not be solid. */
function addMatchingShape(body, mesh) {
  const { geometry, userData } = mesh;
  const size = geometry.parameters || {};
  if (userData.passThrough) return false;

  if (userData.solidBall) {
    body.addShape(new Sphere(userData.solidBall), new Vec3(0, userData.solidBall * .4, 0));
    return true;
  }
  if (geometry.type === 'BoxGeometry') {
    const height = userData.solidHeight || size.height;
    if (Math.min(size.width, size.height, size.depth) < TOO_THIN) return false;
    body.addShape(new Box(new Vec3(size.width / 2, height / 2, size.depth / 2)));
    return true;
  }
  if (geometry.type === 'SphereGeometry') {
    body.addShape(new Sphere(size.radius));
    return true;
  }

  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  let top = size.radiusTop, bottom = size.radiusBottom;
  if (geometry.type === 'LatheGeometry') top = bottom = max.x;
  if (geometry.type === 'ConeGeometry') [top, bottom] = [size.radius * .3, size.radius];
  if (Math.max(top, bottom) < TOO_THIN) return false;
  body.addShape(new Cylinder(top, bottom, max.y - min.y, 12), new Vec3(0, (max.y + min.y) / 2, 0), upright);
  return true;
}

/** Make every part of a model solid. */
export function addSolidParts(model) {
  const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  model.updateWorldMatrix(true, true);
  model.traverse(part => {
    if (!part.isMesh) return;
    const body = new Body({ mass: 0 });
    if (!addMatchingShape(body, part)) return;
    part.matrixWorld.decompose(position, rotation, scale);
    body.position.copy(position);
    body.quaternion.copy(rotation);
    world.addBody(body);
    part.userData.body = body;
  });
}

/* ---------- Obstacles that autopilot steers around ---------- */

export const obstacles = [];
export const addObstacle = obstacle => obstacles.push(obstacle);     // { x, z, radius, bottom, top }

/* ---------- Loose things ---------- */

// The ship only touches SOLID things, so it can hover without the ground catching its wings
export const SOLID = 1;
const GROUND = 2;
const LOST_BELOW = 110;      // something that falls this far goes back where it started

export const looseThings = [];

/** Add something that stays put until it is hit. `move` is called to draw it in its new position. */
export function addLoose({ position, rotation, shape, mass, move }) {
  const body = new Body({ mass, shape, linearDamping: .15, angularDamping: .3 });
  body.collisionFilterGroup = SOLID;
  body.collisionFilterMask = SOLID | GROUND;
  body.allowSleep = true;
  body.sleepSpeedLimit = .35;
  body.sleepTimeLimit = .6;
  body.position.copy(position);
  body.quaternion.copy(rotation);
  world.addBody(body);
  body.sleep();
  move(position, rotation);
  looseThings.push({ body, move, start: position.clone(), startRotation: rotation.clone() });
}

function putBack({ body, move, start, startRotation }) {
  body.position.copy(start);
  body.quaternion.copy(startRotation);
  body.velocity.setZero();
  body.angularVelocity.setZero();
  body.aabbNeedsUpdate = true;
  body.sleep();
  move(start, startRotation);
}

export const putEverythingBack = () => looseThings.forEach(putBack);

const drawnPosition = new THREE.Vector3(), drawnRotation = new THREE.Quaternion();

/** Draw whatever is moving. `sinceStep` is the time since the last physics step, in seconds. */
export function drawLooseThings(sinceStep) {
  for (const thing of looseThings) {
    const { body, move, start } = thing;
    if (!isAwake(body) && !thing.wasAwake) continue;
    thing.wasAwake = isAwake(body);           // draw once more after it settles, exactly where it stopped
    if (body.position.y < start.y - LOST_BELOW) {
      putBack(thing);
      continue;
    }
    const ahead = thing.wasAwake ? sinceStep - PHYSICS_STEP : 0;
    drawnPosition.copy(body.position).addScaledVector(body.velocity, ahead);
    move(drawnPosition, drawnRotation.copy(body.quaternion));
  }
}
