// The label at the edge of the screen that points to the nearest stop you haven't visited.

import { HOVER_HEIGHT } from '../settings.js';
import { state } from '../state.js';
import { byId, setText } from '../helpers/dom.js';
import { stops } from '../places.js';
import { camera, view } from '../design/scene.js';

const button = byId('guide');
const point = new THREE.Vector3();
let nearest = null;

export function setUpGuide({ onTravel }) {
  button.onclick = () => {
    if (nearest) onTravel(nearest.id);
    button.blur();
  };
}

function findNearest(position) {
  let best = null, bestDistance = Infinity;
  for (const stop of stops) {
    const distance = stop.seen ? Infinity : position.distanceTo(stop);
    if (distance < bestDistance) [best, bestDistance] = [stop, distance];
  }
  return best;
}

/** Where on screen the label goes, or null if the stop is already in view. */
function edgePosition(stop) {
  point.set(stop.x, stop.y + 3, stop.z).applyMatrix4(camera.matrixWorldInverse);
  const isBehind = point.z > -1;
  let { x, y } = point;
  if (!isBehind) {
    point.applyMatrix4(camera.projectionMatrix);
    x = point.x * view.width / 2;
    y = point.y * view.height / 2;
  }
  const mostX = view.width / 2 - (view.isSideways ? 150 : 80);      // clear of the touch buttons
  const mostY = view.height / 2 - (view.isSmall ? 175 : 110);
  if (!isBehind && Math.abs(x) <= mostX && Math.abs(y) <= mostY) return null;

  const shrink = Math.min(mostX / (Math.abs(x) || 1), mostY / (Math.abs(y) || 1));
  const left = view.width / 2 + x * shrink, top = view.height / 2 - y * shrink;
  const miniMap = view.isSideways ? { right: 370, height: 150 } : { right: 480, height: 230 };
  const isOverMiniMap = !view.isSmall && left < miniMap.right;
  return { left, top: isOverMiniMap ? Math.min(top, view.height - miniMap.height) : top };
}

export function updateGuide(position) {
  nearest = findNearest(position);
  const isWanted = nearest && !state.openStop && !state.target;
  const place = isWanted ? edgePosition(nearest) : null;
  if (button.hidden === !!place) button.hidden = !place;
  if (!place) return;

  button.style.transform = `translate(-50%, -50%) translate(${place.left.toFixed(1)}px, ${place.top.toFixed(1)}px)`;
  const climb = nearest.y + HOVER_HEIGHT - position.y;
  setText(button, nearest.name + (climb > 5 ? ' ↑' : climb < -5 ? ' ↓' : ''));
}
