// The small map in the corner.

import { byId } from '../helpers/dom.js';
import { TURN } from '../helpers/math.js';
import { state } from '../state.js';
import { places, stops, stopsOn } from '../places.js';
import { arrowAngle, bounds, ORBITS, ovalOf, planetDrop, toMap } from './map-view.js';

const WIDTH = 400, HEIGHT = 310;             // twice the size it is shown at, for sharp screens
const REDRAW_EVERY = 1 / 30;                 // seconds

const brush = byId('map').getContext('2d');
const background = document.createElement('canvas');     // everything except the ship
background.width = WIDTH;
background.height = HEIGHT;

const scale = Math.min(380 / (bounds.right - bounds.left), 296 / (bounds.bottom - bounds.top - 8));
const middle = {
  x: WIDTH / 2 - (bounds.left + bounds.right) / 2 * scale,
  y: HEIGHT / 2 - (bounds.top + 14 + bounds.bottom) / 2 * scale,
};
const onMiniMap = point => {
  const { x, y } = toMap(point);
  return { x: middle.x + x * scale, y: middle.y + y * scale };
};

function drawPlace(paper, place) {
  const { x, y } = onMiniMap(place);
  const { width, height } = ovalOf(place);
  const traceOval = () => {
    paper.beginPath();
    paper.ellipse(x, y, width * scale, height * scale, 0, 0, TURN);
  };
  const dot = (at, radius) => {
    paper.beginPath();
    paper.arc(at.x, at.y, radius, 0, TURN);
    paper.fill();
  };

  // A stem down (or up) to the level of the home island
  const foot = onMiniMap({ ...place, y: 0 });
  paper.lineWidth = 2;
  paper.strokeStyle = 'rgba(207, 216, 255, .5)';
  paper.beginPath();
  paper.moveTo(x, y);
  paper.lineTo(foot.x, foot.y);
  paper.stroke();

  if (place.isPlanet) {
    paper.fillStyle = place.shades.underside;
    dot({ x, y: y + planetDrop(place) * scale }, place.radius * scale);
  }
  paper.fillStyle = place.shades.main;
  traceOval();
  paper.fill();
  if (state.openStop?.place === place) {
    paper.lineWidth = 5;
    paper.strokeStyle = '#fff';
    traceOval();
    paper.stroke();
  }
  for (const stop of stopsOn(place)) {
    if (!stop.seen && !place.isPlanet) continue;
    paper.fillStyle = stop.seen ? place.shades.text : '#f7f5ff';
    dot(onMiniMap(stop), place.isPlanet ? 7 : 6);
  }
}

function drawBackground() {
  const paper = background.getContext('2d');
  paper.clearRect(0, 0, WIDTH, HEIGHT);
  paper.lineWidth = 2;
  paper.strokeStyle = 'rgba(207, 216, 255, .3)';
  for (const { width, height } of ORBITS) {
    paper.beginPath();
    paper.ellipse(middle.x, middle.y, width * scale, height * scale, 0, 0, TURN);
    paper.stroke();
  }
  places.forEach(place => drawPlace(paper, place));
}

function drawArrow({ x, y }) {
  brush.save();
  brush.translate(x, y);
  brush.scale(1, .8);
  brush.rotate(arrowAngle());
  brush.fillStyle = '#ff4d74';
  brush.strokeStyle = '#fff';
  brush.lineWidth = 6;
  brush.lineJoin = 'round';
  brush.beginPath();
  brush.moveTo(0, -17);
  brush.lineTo(12, 13);
  brush.lineTo(0, 7);
  brush.lineTo(-12, 13);
  brush.closePath();
  brush.stroke();
  brush.fill();
  brush.restore();
}

let lastDrawn = -1, lastProgress = null;

export function updateMiniMap(shipPosition) {
  if (state.time - lastDrawn < REDRAW_EVERY) return;
  lastDrawn = state.time;

  // The background only changes when you arrive somewhere or leave
  const progress = `${state.openStop?.id} ${stops.filter(stop => stop.seen).length}`;
  if (progress !== lastProgress) {
    lastProgress = progress;
    drawBackground();
  }
  brush.clearRect(0, 0, WIDTH, HEIGHT);
  brush.drawImage(background, 0, 0);
  drawArrow(onMiniMap(shipPosition));
}
