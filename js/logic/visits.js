// Notices when the ship lands at a stop, and opens or closes its card.

import { state } from '../state.js';
import { stops } from '../places.js';
import { ROCKET_FLIGHT } from '../design/landmarks.js';
import { hideCard, showCard } from '../ui/cards.js';
import { showProgress } from '../ui/progress.js';
import { celebrate } from './rewards.js';
import { playArrival, playLaunch } from './sound.js';

// It takes a little more distance to leave than to arrive, so a card never flickers
const ARRIVE = { distance: 4.8, height: 6 };
const LEAVE = { distance: 6.5, height: 8 };

const isAt = (stop, { x, y, z }) => {
  const reach = stop === state.openStop ? LEAVE : ARRIVE;
  return Math.hypot(stop.x - x, stop.z - z) < reach.distance && Math.abs(y - stop.y) < reach.height;
};

function openStop(stop) {
  state.openStop = stop;
  showCard(stop);
  playArrival();
  if (!stop.seen) {
    stop.seen = true;
    if (stops.every(stop => stop.seen)) celebrate('You visited every stop!');
  }
  if (stop.id === 'conceptum' && !state.rocketTime) {
    state.rocketTime = ROCKET_FLIGHT;
    playLaunch();
  }
  showProgress();
}

function leaveStop() {
  state.openStop = null;
  hideCard();
}

/** Close the card but stay parked. It opens again on the next visit. */
export function closeStop() {
  state.dismissedStop = state.openStop;
  leaveStop();
}

export function checkForArrival(position) {
  const here = stops.find(stop => isAt(stop, position)) || null;
  if (here !== state.dismissedStop) state.dismissedStop = null;
  if (here === state.openStop || here && here === state.dismissedStop) return;
  if (here) openStop(here);
  else leaveStop();
}
