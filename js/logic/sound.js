// Small synthesised sounds, so there are no audio files to download.

import { byId } from '../helpers/dom.js';

const STORAGE_KEY = 'sound';
let audio = null;
let isOn = true;
try { isOn = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch { /* storage is blocked: keep sound on */ }

// Browsers only allow sound after a click or key press
function wakeUp() {
  if (!isOn) return;
  try {
    audio = audio || new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* no audio on this device */ }
}

/** Slide from one pitch to another while fading out. */
function playNote({ from, to = from, length, wave = 'sine', volume = .08, delay = 0 }) {
  if (!isOn || !audio) return;
  const start = audio.currentTime + delay, end = start + length;
  const tone = audio.createOscillator(), fade = audio.createGain();
  tone.type = wave;
  tone.frequency.setValueAtTime(from, start);
  tone.frequency.exponentialRampToValueAtTime(to, end);
  fade.gain.setValueAtTime(volume, start);
  fade.gain.exponentialRampToValueAtTime(.0001, end);
  tone.connect(fade).connect(audio.destination);
  tone.start(start);
  tone.stop(end);
}

const playChime = (...pitches) => pitches.forEach((from, i) =>
  playNote({ from, length: .28, wave: 'triangle', volume: .07, delay: i * .08 }));

export const playArrival = () => playChime(392, 523);
export const playStar = () => playChime(784, 988, 1319);
export const playFanfare = () => playChime(523, 659, 784, 1047, 1319);
export const playBurst = () => playNote({ from: 300, to: 900, length: .25, wave: 'triangle', volume: .06 });
export const playSwoosh = () => playNote({ from: 240, to: 720, length: .35, volume: .07 });
export const playRing = () => playNote({ from: 300, to: 1100, length: .4 });
export const playLaser = () => playNote({ from: 900, to: 180, length: .14, wave: 'square', volume: .03 });
export const playHit = () => playNote({ from: 220, to: 70, length: .16, wave: 'triangle', volume: .1 });
export const playBump = () => playNote({ from: 170, to: 60, length: .15, wave: 'triangle', volume: .11 });
export const playLaunch = () => playNote({ from: 70, to: 45, length: 4.5, wave: 'sawtooth', volume: .05, delay: 1 });

export function setUpSound() {
  const button = byId('sound');
  const showSetting = () => { button.textContent = `Sound: ${isOn ? 'on' : 'off'}`; };
  showSetting();
  button.onclick = () => {
    isOn = !isOn;
    showSetting();
    wakeUp();
    playChime(660, 880);
    try { localStorage.setItem(STORAGE_KEY, isOn ? 'on' : 'off'); } catch { /* not remembered next time */ }
  };
  addEventListener('pointerdown', wakeUp);
  addEventListener('keydown', wakeUp);
}
