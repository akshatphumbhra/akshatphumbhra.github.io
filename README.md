# Akshat Phumbhra's portfolio

A small spaceship game that doubles as a portfolio: fly between planets to read about my work and projects.
Live at [akshatphumbhra.github.io](https://akshatphumbhra.github.io/).

## Run it

There is nothing to install or build, but the page needs a local web server. Opening `index.html` directly
only shows the plain version, because browsers don't load modules from files.

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Where things are

```
index.html        The words on every card, and the page around the game
css/
  base.css        Colours, type, and the plain page shown without WebGL
  hud.css         Header, mini-map, pointer, messages, touch buttons
  cards.css       Information cards
  star-map.css    Full-screen map and controls
js/
  main.js         Starts the game if the browser can run it
  game.js         Puts everything together and runs each frame
  places.js       The planets, islands and stops
  settings.js     Speeds, sizes and camera angles
  state.js        What is going on right now
  design/         How things look: planets, landmarks, ship, scenery, effects
  logic/          How things work: flying, physics, controls, camera, lasers, sound
  ui/             What sits on top: cards, maps, counters, messages
  helpers/        Small shared functions
```

## Common changes

| To change | Edit |
| --- | --- |
| Text or links on a card | the matching `<article>` in `index.html` |
| Where a planet or stop is | `js/places.js` |
| How fast the ship flies | `js/settings.js` |
| What a landmark looks like | the builder with the same name in `js/design/landmarks.js` |

To add a stop, add it to `stops` in `js/places.js`, write an `<article>` with the same id in `index.html`,
and add a builder with that id to `js/design/landmarks.js`.

## Publishing

Merging into `master` publishes the site through `.github/workflows/deploy.yaml`. A new top-level folder has
to be added to that file's "Collect site files" step.

Built with [three.js](https://threejs.org/) and [cannon.js](https://schteppe.github.io/cannon.js/).
Inspired by [bruno-simon.com](https://bruno-simon.com/).
