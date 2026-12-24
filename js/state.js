// What is going on right now. Shared by the parts of the game that need to know.

import { CAMERA_TURN } from './settings.js';

export const START_HEADING = Math.PI + CAMERA_TURN;

export const state = {
  time: 0,

  /* Ship */
  heading: START_HEADING,
  bank: 0,                   // how far it leans into a turn
  rollLeft: 0,               // 1 at the start of a barrel roll, 0 when finished
  ringBoost: 0,              // seconds of speed left from a yellow ring
  thrust: 0,                 // the speed being asked for, which sets the flame length

  /* Navigation */
  target: null,              // where autopilot is heading: { x, z, ground }
  steeringByPointer: false,
  zoom: 1,
  openStop: null,            // the stop whose card is showing
  dismissedStop: null,       // a stop whose card was closed while the ship is still parked there

  /* Surprises */
  rocketTime: 0,             // seconds left of the rocket launch
  saucerDizzy: 0,            // seconds the flying saucer keeps spinning after a hit
  foundEveryStar: false,
};
