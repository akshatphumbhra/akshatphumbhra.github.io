import { byId } from '../helpers/dom.js';

const SHOW_FOR = 2600;       // milliseconds
let hideTimer;

/** Show a short message near the top of the screen. */
export function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove('on'), SHOW_FOR);
}
