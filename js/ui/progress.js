import { byId } from '../helpers/dom.js';
import { stops } from '../places.js';
import { stars } from '../design/collectibles.js';

/** Update the counts next to the mini-map. */
export function showProgress() {
  const seen = stops.filter(stop => stop.seen).length;
  const found = stars.filter(star => !star.visible).length;
  byId('seen').textContent = `${seen} of ${stops.length} stops`;
  byId('stars').textContent = found === stars.length ? 'All stars found!' : `${found} of ${stars.length} stars`;
}
