// The information card for each stop. The words are in index.html; this adds the buttons.

import { byId, makeButton } from '../helpers/dom.js';
import { stops } from '../places.js';

const menuButtons = document.querySelectorAll('[data-go]');

const TIP = '<span class="desk">Hold Space to take off, or pick your next stop:</span>'
  + '<span class="touch">Tap outside this card to fly away, or pick your next stop:</span>';

function addButtons(stop, index, { onTravel, onClose }) {
  const next = stops[(index + 1) % stops.length];
  const isLast = index === stops.length - 1;

  const close = makeButton('close', '×', onClose);
  close.setAttribute('aria-label', 'Close');

  const tip = document.createElement('p');
  tip.className = 'tip';
  tip.innerHTML = TIP;

  const choices = [
    { text: `Fly to ${next.name}`, go: () => onTravel(next.id) },
    { text: 'Back to start', go: () => onTravel('home') },
  ];
  if (isLast) choices.reverse();             // the tour is over, so suggest going back first
  const row = document.createElement('div');
  row.className = 'leave';
  row.append(...choices.map(({ text, go }, i) => makeButton(i ? 'next alt' : 'next', text, go)));

  byId(stop.id).append(close, tip, row);
}

export function setUpCards(actions) {
  stops.forEach((stop, index) => addButtons(stop, index, actions));
  for (const button of menuButtons) {
    button.onclick = () => {
      actions.onTravel(button.dataset.go);
      button.blur();
    };
  }
  // After opening a link, give the keyboard back to the ship
  for (const link of document.querySelectorAll('article a')) {
    link.addEventListener('click', () => setTimeout(() => link.blur()));
  }
}

export function hideCard() {
  document.querySelector('article.show')?.classList.remove('show');
  document.body.classList.remove('reading');
  menuButtons.forEach(button => button.classList.remove('on'));
}

export function showCard(stop) {
  hideCard();
  const card = byId(stop.id);
  card.classList.add('show');
  card.scrollTop = 0;
  document.body.classList.add('reading');
  // Light up the menu button that leads to the same planet or island
  for (const button of menuButtons) {
    const leadsTo = stops.find(({ id }) => id === button.dataset.go);
    button.classList.toggle('on', leadsTo.place === stop.place);
  }
}
