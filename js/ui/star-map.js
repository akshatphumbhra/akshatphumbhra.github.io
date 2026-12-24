// The full-screen map. Click a stop to fly there.

import { byId } from '../helpers/dom.js';
import { findStop, places, stopsOn } from '../places.js';
import { arrowAngle, bounds, ORBITS, ovalOf, planetDrop, toMap } from './map-view.js';

const panel = byId('atlas'), chart = byId('chart'), shipArrow = byId('here');

export const isMapOpen = () => !panel.hidden;

export function toggleMap(open = !isMapOpen()) {
  if (open === isMapOpen()) return;
  panel.hidden = !open;
  if (!open) {
    document.activeElement.blur();
    return;
  }
  for (const spot of chart.querySelectorAll('[data-id]')) {
    spot.classList.toggle('seen', !!findStop(spot.dataset.id)?.seen);
  }
  byId('atlas-close').focus({ preventScroll: true });
}

/* ---------- Drawing ---------- */

const orbits = ORBITS.map(({ width, height }) => `<ellipse class="orbit" rx="${width}" ry="${height}"/>`).join('');

const heightLabel = ({ y }) => y ? `${Math.abs(y)} ${y > 0 ? 'up' : 'down'}` : 'start';

// Everything with this can be clicked, or reached with Tab
const linkTo = ({ id, name }) => `data-id="${id}" role="button" tabindex="0" aria-label="Fly to ${name}"`;

function drawStem(place) {
  const top = toMap(place), foot = toMap({ ...place, y: 0 });
  return `
    <path class="stem" d="M${top.x} ${top.y}L${foot.x} ${foot.y}"/>
    <circle class="foot" cx="${foot.x}" cy="${foot.y}" r="1.6"/>`;
}

function drawIsland(place) {
  const { x, y } = toMap(place), { width, height } = ovalOf(place), { main, text } = place.shades;
  return `
    <g class="isle" ${linkTo(place)}>
      ${drawStem(place)}
      <path d="M${x - width} ${y}L${x} ${y + place.radius * .85}L${x + width} ${y}Z" fill="${text}"/>
      <ellipse cx="${x}" cy="${y}" rx="${width}" ry="${height}" fill="${main}"/>
      <text x="${x}" y="${y - height - 9.5}">${place.name}</text>
      <text class="alt" x="${x}" y="${y - height - 2}">${heightLabel(place)}</text>
    </g>`;
}

function drawPin(stop) {
  const { x, y } = toMap(stop);
  return `
    <g class="isle pin" ${linkTo(stop)}>
      <rect x="${x - 19}" y="${y - 12}" width="38" height="16" rx="6" fill="transparent"/>
      <ellipse cx="${x}" cy="${y - 1}" rx="4.6" ry="2.9" fill="#f7f5ff"/>
      <text x="${x}" y="${y - 6}">${stop.name}</text>
    </g>`;
}

function drawPlanet(place) {
  const { x, y } = toMap(place), { width, height } = ovalOf(place), { main, underside } = place.shades;
  return `
    ${drawStem(place)}
    <circle cx="${x}" cy="${y + planetDrop(place)}" r="${place.radius}" fill="${underside}"/>
    <ellipse cx="${x}" cy="${y}" rx="${width}" ry="${height}" fill="${main}"/>
    <g class="isle world">
      <text x="${x}" y="${y + height + 13}">${place.name}</text>
      <text class="alt" x="${x}" y="${y + height + 21}">${heightLabel(place)}</text>
    </g>
    ${stopsOn(place).map(drawPin).join('')}`;
}

export function setUpStarMap({ onTravel }) {
  const { left, top, right, bottom } = bounds;
  chart.setAttribute('viewBox', `${left} ${top} ${right - left} ${bottom - top}`);

  const farthestFirst = [...places].sort((a, b) => toMap(a).y - toMap(b).y);
  const drawn = farthestFirst.map(place => place.isPlanet ? drawPlanet(place) : drawIsland(place));
  chart.insertAdjacentHTML('afterbegin', orbits + drawn.join(''));

  for (const spot of chart.querySelectorAll('[data-id]')) {
    const go = () => {
      onTravel(spot.dataset.id);
      toggleMap(false);
    };
    spot.onclick = go;
    spot.onkeydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      go();
    };
  }
  byId('atlas-close').onclick = () => toggleMap(false);
  byId('open-map').onclick = byId('map').onclick = () => toggleMap(true);
}

export function updateStarMap(shipPosition) {
  if (!isMapOpen()) return;
  const { x, y } = toMap(shipPosition);
  const degrees = arrowAngle() * 180 / Math.PI;
  shipArrow.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1 .8) rotate(${degrees.toFixed(0)})`);
}
