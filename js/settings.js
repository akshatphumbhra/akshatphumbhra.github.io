// Numbers that shape how the game feels. Change them here, not in the code that uses them.

/* Camera */
export const CAMERA_TURN = .3;             // how far the view is turned sideways, in radians
export const CAMERA_TILT = .56;            // how far it looks down, in radians
export const CAMERA_DISTANCE = 56;

// Directions on the ground, as seen on screen
export const SCREEN_UP = { x: -Math.sin(CAMERA_TURN), z: -Math.cos(CAMERA_TURN) };
export const SCREEN_RIGHT = { x: Math.cos(CAMERA_TURN), z: -Math.sin(CAMERA_TURN) };

/* World */
export const START = { x: 0, z: 9 };
export const WORLD_EDGE = 190;             // the ship is pushed back beyond this distance from the middle
export const FLOOR = -64;
export const CEILING = 84;
export const GRAVITY = 14;
export const PHYSICS_STEP = 1 / 60;        // seconds

/* Ship */
export const HOVER_HEIGHT = 1.7;
export const SPEED = { normal: 30, boost: 50, ring: 62, autopilot: 42 };
export const CLIMB_SPEED = { normal: 20, boost: 30, autopilot: 26 };

/* Screen */
export const SMALL_SCREEN = 760;           // keep in step with the media queries in css/
export const SIDEWAYS_PHONE = matchMedia('(max-height: 500px) and (orientation: landscape)');  // same as css/sideways.css
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const TOUCH = matchMedia('(pointer: coarse)').matches;
