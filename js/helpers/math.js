export const TURN = Math.PI * 2;

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const mix = (from, to, amount) => from + (to - from) * amount;

/** Flat distance between two things on the ground plan, ignoring height. */
export const groundDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** How much of the remaining gap to close this frame. The result looks the same at any frame rate. */
export const ease = (rate, seconds) => 1 - Math.exp(-rate * seconds);

/** Random numbers that come out the same on every visit, so the scenery never moves. */
export function seededRandom(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}
