// The map of the world: which planets and islands exist, and the stops on each one.
// To move something or add a stop, start here. The words on each card are in index.html.

import { SCREEN_RIGHT, SCREEN_UP } from './settings.js';
import { groundDistance } from './helpers/math.js';

/* ---------- Planets and islands ---------- */

// x and z are the position on the ground plan and y is the height of the surface.
// A planet is a ball with its top sliced off; flatRadius is the size of the flat part.
export const places = [
  { id: 'home', name: 'Home', x: 0, y: 0, z: 0, radius: 34, color: 0x5fc2ae },
  { id: 'about', name: 'About', x: -78, y: 16, z: 45, radius: 21, color: 0xb7a3ea },
  { id: 'work', name: 'Work', x: -96, y: 36, z: -75, radius: 50, flatRadius: 45, color: 0x68aee8 },
  { id: 'projects', name: 'Projects', x: 117, y: -24, z: -10, radius: 50, flatRadius: 45, color: 0xf2806f },
  { id: 'contact', name: 'Contact', x: -12, y: -32, z: 96, radius: 23, color: 0xe3ebf7 },
];

for (const place of places) {
  place.isPlanet = 'flatRadius' in place;
  place.flatRadius = place.flatRadius || place.radius;
  // How far the middle of the ball sits below the surface
  place.centerDepth = place.isPlanet ? Math.sqrt(place.radius ** 2 - place.flatRadius ** 2) : 0;
  place.depth = place.isPlanet ? place.radius + place.centerDepth : place.radius * .75;
}

export const findPlace = id => places.find(place => place.id === id);
export const home = findPlace('home');

/** How wide a place is at some depth below its surface. */
export function radiusAt(place, depth) {
  if (!place.isPlanet) return place.radius * (1 - .7 * depth / place.depth);
  return Math.sqrt(Math.max(0, place.radius ** 2 - (depth - place.centerDepth) ** 2));
}

/** A point on a place, measured from its middle: to the right, and away from the camera. */
export const pointOn = (place, right, away) => ({
  x: place.x + SCREEN_RIGHT.x * right + SCREEN_UP.x * away,
  z: place.z + SCREEN_RIGHT.z * right + SCREEN_UP.z * away,
});

/** The place whose surface is directly below a point, if there is one. */
export const placeBelow = (x, y, z) => places.find(place =>
  Math.hypot(place.x - x, place.z - z) < place.flatRadius && place.y < y + .3 && place.y > y - 60);

/* ---------- Stops ---------- */

const LANDMARK_BEHIND_PAD = 14;

// Each stop is a landing pad with a landmark behind it, listed in the order of the tour.
// The id matches the <article> in index.html and the builder in design/landmarks.js.
export const stops = [
  { id: 'about', name: 'About', on: 'about', right: 0, away: -4, height: 9 },
  { id: 'appfolio', name: 'AppFolio', on: 'work', right: -24, away: -12, height: 12 },
  { id: 'quorum', name: 'Quorum', on: 'work', right: 0, away: 20, height: 11 },
  { id: 'conceptum', name: 'Conceptum', on: 'work', right: 24, away: -12, height: 11 },
  { id: 'stringart', name: 'StringArt', on: 'projects', right: -24, away: -12, height: 11.5 },
  { id: 'nominations', name: 'Nominations', on: 'projects', right: 0, away: 20, height: 7 },
  { id: 'oberpoll', name: 'OberPoll', on: 'projects', right: 24, away: -12, height: 6 },
  { id: 'contact', name: 'Contact', on: 'contact', right: 0, away: -4, height: 8 },
].map(({ id, name, on, right, away, height }) => {
  const place = findPlace(on);
  const pad = pointOn(place, right, away);
  return {
    id, name, place, height,
    x: pad.x, y: place.y, z: pad.z,
    landmark: pointOn(place, right, away + LANDMARK_BEHIND_PAD),
    seen: false,
  };
});

export const findStop = id => stops.find(stop => stop.id === id);
export const stopsOn = place => stops.filter(stop => stop.place === place);

/** True when a point is too close to a pad or its landmark to put scenery there. */
export const isNearStop = (point, place, padGap = 12, landmarkGap = 9) => stopsOn(place).some(stop =>
  groundDistance(point, stop) < padGap || groundDistance(point, stop.landmark) < landmarkGap);
