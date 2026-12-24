// The model behind each landing pad. Every builder is named after its stop's id
// and draws around (0, 0, 0), with +z facing the pad.

import { CAMERA_TURN } from '../settings.js';
import { state } from '../state.js';
import { TURN } from '../helpers/math.js';
import { stops } from '../places.js';
import { addObstacle, addSolidParts } from '../logic/physics.js';
import { COLORS } from './colors.js';
import { animate, scene } from './scene.js';
import {
  addGroup, addMesh, ball, box, cone, cylinder, dome, glowingPaint, mergeStillParts, moving, spin,
} from './shapes.js';
import { stringArtTexture } from './string-art.js';

export const ROCKET_FLIGHT = 9;        // seconds: 1 waiting, 4 going up, 4 coming back

/* Two stacks of bills beside the Capitol steps */
function addBills(model) {
  for (const { x, z, sheets } of [{ x: -7.6, z: .6, sheets: 12 }, { x: -6.4, z: 4.6, sheets: 6 }]) {
    for (let i = 0; i < sheets; i++) {
      const color = i % 4 === 3 ? COLORS.blue : COLORS.cream;
      const sheet = addMesh(model, box(2.4, .34, 3), color, x + Math.sin(i * 2.1) * .12, .2 + i * .4, z);
      sheet.rotation.y = Math.sin(i * 3.7) * .07;
    }
  }
}

/* A gavel that taps on its block */
function addGavel(model) {
  addMesh(model, cylinder(1.4, 1.6, .6), COLORS.ink, 6.4, .3, 4.4);

  const gavel = moving(addGroup(model, 9.4, .9, 4.4));
  const handle = addMesh(gavel, cylinder(.2, .24, 3.4, 10), COLORS.yellow, -1.5, 0, 0);
  handle.rotation.z = Math.PI / 2;
  const head = addMesh(gavel, cylinder(.72, .72, 2, 20), COLORS.red, -3, .3, 0);
  handle.userData.passThrough = head.userData.passThrough = true;
  animate(time => {
    const beat = time * .9 % 1;
    let lift = 0;
    if (beat < .72) lift = Math.min(1, beat * 2);
    else if (beat < .82) lift = 1 - (beat - .72) / .1;
    gavel.rotation.z = -.75 * lift;
  });
}

const builders = {
  /* Observatory with a turning dome */
  about(model) {
    addMesh(model, cylinder(4, 4.3, 3.4, 32), COLORS.cream, 0, 1.7, 0);
    addMesh(model, cylinder(4.2, 4.2, .5, 32), COLORS.red, 0, 3.5, 0);
    addMesh(model, box(1.5, 2.2, .4), COLORS.ink, 0, 1.1, 4.1);

    const roof = moving(addGroup(model, 0, 3.7, 0));
    addMesh(roof, dome(3.8, 32), COLORS.blue);
    const telescope = addMesh(roof, cylinder(.75, .95, 5.4, 20), COLORS.cream, 0, 3.2, 2);
    telescope.rotation.x = .85;
    addMesh(telescope, cylinder(.95, .95, .5, 20), COLORS.yellow, 0, 2.7, 0);
    animate(time => { roof.rotation.y = Math.sin(time * .35) * .9; });
  },

  /* Apartment blocks, since AppFolio makes software for property managers */
  appfolio(model) {
    const blocks = [
      { x: -2.8, z: 0, width: 3.4, height: 8.5, color: COLORS.cream, windows: COLORS.ink },
      { x: 1.1, z: -.8, width: 3.4, height: 11.5, color: COLORS.blue, windows: COLORS.yellow },
      { x: 4.2, z: .8, width: 2.6, height: 5.5, color: COLORS.yellow, windows: COLORS.ink },
    ];
    for (const { x, z, width, height, color, windows } of blocks) {
      addMesh(model, box(width, height, 3.4), color, x, height / 2, z);
      addMesh(model, box(width + .4, .4, 3.8), COLORS.ink, x, height + .2, z);
      for (let y = 1.5; y < height - .8; y += 1.7) {
        for (const side of [-1, 1]) {
          addMesh(model, box(width * .24, .9, .12), windows, x + side * width * .22, y, z + 1.72);
        }
      }
    }
  },

  /* Capitol building, with the bills and gavel of the Presidential Nominations product */
  quorum(model) {
    addMesh(model, box(11, .6, 6), COLORS.pale, 0, .3, .4);
    addMesh(model, box(10, .6, 5), COLORS.cream, 0, .9, .2);
    addMesh(model, box(8.6, 3.4, 3.2), COLORS.cream, 0, 2.9, -.5);
    for (let i = 0; i < 6; i++) addMesh(model, cylinder(.3, .34, 3.4, 12), COLORS.white, -4 + i * 1.6, 2.9, 1.9);
    addMesh(model, box(9.8, .7, 5), COLORS.cream, 0, 4.9, 0);
    addMesh(model, cylinder(2.2, 2.3, 1.7, 20), COLORS.cream, 0, 6.1, 0);
    addMesh(model, dome(2.3), COLORS.red, 0, 6.9, 0);
    addMesh(model, cylinder(.1, .1, 2.2, 6), COLORS.ink, 0, 10, 0);

    const flag = moving(addMesh(model, box(1.5, .8, .08), COLORS.yellow, .8, 10.6, 0));
    animate(time => { flag.rotation.y = Math.sin(time * 2.4) * .25; });

    addBills(model);
    addGavel(model);
  },

  /* Rocket that launches when you land */
  conceptum(model) {
    addMesh(model, cylinder(4.2, 4.7, .8, 8), COLORS.ink, 0, .4, 0);
    addMesh(model, box(.8, 9, .8), COLORS.blue, -3.3, 5, -.6);
    addMesh(model, box(2, .4, .5), COLORS.blue, -2.3, 7, -.4);

    const rocket = moving(addGroup(model));
    const outline = [[0, 0], [1.1, 0], [1.6, 2], [1.7, 4], [1.3, 6.4], [.6, 8], [0, 8.8]];
    addMesh(rocket, spin(outline), COLORS.cream, 0, 1.6, 0);
    addMesh(rocket, cone(.98, 2.4), COLORS.red, 0, 9.6, 0);
    const porthole = addMesh(rocket, cylinder(.65, .65, .3, 20), COLORS.blue, 0, 6, 1.45);
    porthole.rotation.x = Math.PI / 2 - .12;
    for (let i = 0; i < 3; i++) {
      const side = addGroup(rocket);
      side.rotation.y = i * TURN / 3 + .5;
      addMesh(side, box(1.9, 2.4, .3), COLORS.red, 1.9, 2.2, 0).rotation.z = .35;
    }
    const flame = new THREE.Mesh(cone(1.1, 5, 16), glowingPaint(COLORS.yellow));
    flame.rotation.x = Math.PI;
    flame.position.y = -.8;
    rocket.add(flame);

    animate((time, seconds) => {
      state.rocketTime = Math.max(0, state.rocketTime - seconds);
      const flying = state.rocketTime > 0;
      const sinceLaunch = ROCKET_FLIGHT - state.rocketTime;

      let height = 0;
      if (flying && sinceLaunch >= 5) height = 80 * (state.rocketTime / 4) ** 2;
      else if (flying && sinceLaunch >= 1) height = 5 * (sinceLaunch - 1) ** 2;
      rocket.position.y = height;
      rocket.position.x = flying && sinceLaunch < 1.4 ? Math.sin(time * 70) * .08 : 0;
      flame.visible = flying;
      flame.scale.y = 1 + .25 * Math.sin(time * 45);

      // The pad is empty while the rocket is away, so you can fly through
      rocket.traverse(part => {
        if (part.userData.body) part.userData.body.collisionResponse = height < 1;
      });
    });
  },

  /* A framed eye, drawn with one long thread */
  stringart(model) {
    addMesh(model, cylinder(2.6, 3, .7), COLORS.ink, 0, .35, 0);
    addMesh(model, box(.7, 2.4, .7), COLORS.ink, 0, 1.5, 0);
    const frame = addGroup(model, 0, 6.6, 0);
    frame.rotation.x = -.3;
    addMesh(frame, cylinder(4.7, 4.7, .5, 64), COLORS.cream).rotation.x = Math.PI / 2;
    const picture = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 64), new THREE.MeshBasicMaterial({ map: stringArtTexture() }));
    picture.position.z = .28;
    frame.add(picture);
  },

  /* Live poll results */
  oberpoll(model, stop) {
    const TALLEST = 6;
    addMesh(model, box(10.5, .6, 3.6), COLORS.ink, 0, .3, 0);
    [COLORS.blue, COLORS.red, COLORS.yellow, COLORS.cream].forEach((color, i) => {
      const bar = moving(addMesh(model, box(1.8, 1, 1.8), color, -3.6 + i * 2.4, 0, 0));
      bar.userData.solidHeight = TALLEST;
      animate(time => {
        const height = 3.2 + 2.2 * Math.sin(time * (.6 + i * .13) + i * 1.9);
        bar.scale.y = height;
        bar.position.y = .6 + height / 2;
        const { body } = bar.userData;
        body.position.y = stop.y + .6 + height - TALLEST / 2;
        body.aabbNeedsUpdate = true;
      });
    });
  },

  /* Radio dish */
  contact(model) {
    addMesh(model, cylinder(2.4, 2.9, 1.2, 8), COLORS.ink, 0, .6, 0);
    addMesh(model, cylinder(.5, .8, 2.4, 12), COLORS.cream, 0, 2.2, 0);

    const mount = moving(addGroup(model, 0, 3.7, 0));
    const tilted = addGroup(mount);
    tilted.rotation.x = .75;
    const outline = [0, .7, 1.5, 2.3, 3.1, 3.8].map(radius => [radius, radius * radius * .13]);
    const bothSides = new THREE.MeshLambertMaterial({ color: COLORS.cream, side: THREE.DoubleSide });
    addMesh(tilted, spin(outline, 32), bothSides).userData.solidBall = 3;
    addMesh(tilted, cylinder(.1, .1, 2.6, 8), COLORS.red, 0, 1.3, 0);
    const tip = addMesh(tilted, ball(.42), COLORS.red, 0, 2.7, 0);
    animate(time => {
      mount.rotation.y = Math.sin(time * .4) * 1.1;
      tip.scale.setScalar(1 + .2 * Math.sin(time * 5));
    });
  },
};

for (const stop of stops) {
  const { x, z } = stop.landmark;
  const model = addGroup(scene, x, stop.y, z);
  model.rotation.y = CAMERA_TURN;
  builders[stop.id](model, stop);
  addSolidParts(model);
  mergeStillParts(model);
  addObstacle({ x, z, radius: 5, bottom: stop.y, top: stop.y + stop.height });
}
