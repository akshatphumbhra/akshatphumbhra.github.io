// Decides when to draw. The game asks for no more of the graphics card than it needs, because
// a busy card is what makes the picture freeze.

const SHORTEST_FRAME = 9.5;  // milliseconds: a 144 Hz screen gets every second frame, a 60 Hz one gets them all
const PAUSE_AFTER = 3000;    // milliseconds without being used, once another window is in front

const SIGNS_OF_USE = ['focus', 'pointermove', 'pointerdown', 'keydown', 'wheel', 'resize'];

/** Call `draw` with the seconds since the last frame, for as long as someone is using the page. */
export function keepDrawing(draw) {
  let lastUsed = performance.now();
  let lastFrame = lastUsed - 1000 / 60;
  let paused = false;

  function loop(now) {
    if (!document.hasFocus() && now - lastUsed > PAUSE_AFTER) {
      paused = true;
      return;
    }
    requestAnimationFrame(loop);
    if (now - lastFrame < SHORTEST_FRAME) return;
    const seconds = (now - lastFrame) / 1000;
    lastFrame = now;
    draw(seconds);
  }

  function carryOn() {
    lastUsed = performance.now();
    if (!paused) return;
    paused = false;
    lastFrame = lastUsed - 1000 / 60;
    requestAnimationFrame(loop);
  }

  for (const sign of SIGNS_OF_USE) addEventListener(sign, carryOn, { passive: true });
  // Clicking away starts the countdown, so the ship can finish what it was doing
  addEventListener('blur', () => { lastUsed = performance.now(); });
  requestAnimationFrame(loop);
}
