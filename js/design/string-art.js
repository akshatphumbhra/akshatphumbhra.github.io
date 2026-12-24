// Draws an eye with one long thread, the way the StringArt project does:
// from each pin, always stretch the thread across the part that still needs the most light.

import { TURN } from '../helpers/math.js';

const GRID = 200;             // size of the picture being copied
const PINS = 180;
const THREADS = 1000;
const NEAREST_PIN = 12;       // skip pins right next to the current one
const THREAD_LIGHT = 30;      // how much each thread brightens what it crosses
const OUTPUT = 768;

/** A simple eye in shades of grey, as one brightness value per grid square. */
function drawEye() {
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  canvas.width = canvas.height = GRID;
  brush.scale(GRID / 320, GRID / 320);

  const traceLid = () => {
    brush.beginPath();
    brush.moveTo(26, 178);
    brush.bezierCurveTo(84, 84, 214, 74, 296, 160);
    brush.bezierCurveTo(226, 240, 104, 246, 26, 178);
  };
  const dot = (color, x, y, radius) => {
    brush.fillStyle = color;
    brush.beginPath();
    brush.arc(x, y, radius, 0, TURN);
    brush.fill();
  };

  brush.fillStyle = '#444';
  brush.fillRect(0, 0, 320, 320);
  brush.save();
  traceLid();
  brush.clip();
  brush.fillStyle = '#fff';
  brush.fillRect(0, 0, 320, 320);
  dot('#000', 162, 158, 62);
  dot('#858585', 162, 158, 52);
  dot('#000', 162, 158, 27);
  dot('#fff', 182, 136, 13);
  brush.restore();
  brush.lineWidth = 10;
  traceLid();
  brush.stroke();

  const { data } = brush.getImageData(0, 0, GRID, GRID);
  return new Float32Array(GRID * GRID).map((_, i) => data[i * 4]);
}

const pins = Array.from({ length: PINS }, (_, i) => {
  const angle = i / PINS * TURN, radius = GRID / 2 - 3;
  return [GRID / 2 + Math.cos(angle) * radius, GRID / 2 + Math.sin(angle) * radius];
});

/** The grid squares a thread between two pins passes over. */
function squaresBetween(from, to) {
  const [x, y] = pins[from];
  const dx = pins[to][0] - x, dy = pins[to][1] - y;
  const steps = Math.ceil(Math.hypot(dx, dy));
  const squares = new Uint16Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    squares[i] = Math.floor(y + dy * i / steps + .5) * GRID + Math.floor(x + dx * i / steps + .5);
  }
  return squares;
}

export function stringArtTexture() {
  const lightNeeded = drawEye();
  const threads = new Map();                 // squares for each pair of pins, worked out once
  const used = new Set();
  const pairOf = (a, b) => Math.min(a, b) * PINS + Math.max(a, b);
  const threadFor = (a, b) => {
    const pair = pairOf(a, b);
    if (!threads.has(pair)) threads.set(pair, squaresBetween(Math.min(a, b), Math.max(a, b)));
    return threads.get(pair);
  };

  const route = [0];
  for (let i = 0, pin = 0; i < THREADS; i++) {
    let best = -1, bestScore = 3;
    for (let step = NEAREST_PIN; step <= PINS - NEAREST_PIN; step++) {
      const next = (pin + step) % PINS;
      if (used.has(pairOf(pin, next))) continue;
      const squares = threadFor(pin, next);
      let total = 0;
      for (let k = 0; k < squares.length; k++) total += lightNeeded[squares[k]];
      if (total / squares.length > bestScore) {
        bestScore = total / squares.length;
        best = next;
      }
    }
    if (best < 0) break;
    for (const square of threadFor(pin, best)) lightNeeded[square] -= THREAD_LIGHT;
    used.add(pairOf(pin, best));
    route.push(best);
    pin = best;
  }

  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  canvas.width = canvas.height = OUTPUT;
  brush.fillStyle = '#a3201c';
  brush.fillRect(0, 0, OUTPUT, OUTPUT);
  brush.strokeStyle = 'rgba(255, 245, 232, .42)';
  brush.lineWidth = 1.2;
  brush.beginPath();
  for (const pin of route) brush.lineTo(pins[pin][0] * OUTPUT / GRID, pins[pin][1] * OUTPUT / GRID);
  brush.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}
