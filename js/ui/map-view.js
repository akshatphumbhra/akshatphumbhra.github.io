// How the world is laid out on both maps: seen from an angle, so height is visible.

import { CAMERA_TURN, SCREEN_RIGHT, SCREEN_UP } from '../settings.js';
import { state } from '../state.js';
import { places } from '../places.js';

const TILT = .62;            // circles on the ground become ovals this much flatter
const HEIGHT = .8;           // how strongly height shows

export const ORBITS = [60, 120].map(radius => ({ width: radius, height: radius * TILT }));

/** Turn a point in the world into a point on the map. */
export const toMap = ({ x, y, z }) => ({
  x: x * SCREEN_RIGHT.x + z * SCREEN_RIGHT.z,
  y: -(x * SCREEN_UP.x + z * SCREEN_UP.z) * TILT - y * HEIGHT,
});

/** The size of a place's surface on the map. */
export const ovalOf = place => place.isPlanet
  ? { width: place.flatRadius, height: place.flatRadius * TILT }
  : { width: place.radius * .8, height: place.radius * .5 };

/** How far the middle of a planet sits below its surface on the map. */
export const planetDrop = place => place.centerDepth * HEIGHT;

const reachBelow = place => place.isPlanet ? planetDrop(place) + place.radius : place.radius * .85;

const spots = places.map(place => ({ place, ...toMap(place) }));
export const bounds = {
  left: Math.min(...spots.map(({ x, place }) => x - place.radius)) - 6,
  right: Math.max(...spots.map(({ x, place }) => x + place.radius)) + 6,
  top: Math.min(...spots.map(({ y, place }) => y - place.radius * .5)) - 20,
  bottom: Math.max(...spots.map(({ y, place }) => y + reachBelow(place))) + 4,
};

/** Which way the ship's arrow points on the map, in radians. */
export const arrowAngle = () => Math.PI - state.heading + CAMERA_TURN;
