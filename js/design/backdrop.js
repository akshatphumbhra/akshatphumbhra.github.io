// Far-away scenery you can never reach: the star field, giant planets, a black hole and a comet.

import { TURN } from '../helpers/math.js';
import { animate, scene } from './scene.js';
import { addGroup, ball, glowingPaint, stripedPaint } from './shapes.js';

const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};

/* ---------- Star field and coloured haze ---------- */

const STAR_COUNT = 2200;
const starPoints = [];
for (let i = 0; i < STAR_COUNT; i++) {
  const angle = Math.random() * TURN;
  const up = Math.random() * 1.5 - 1;
  const out = Math.sqrt(Math.max(0, 1 - up * up));
  const distance = 420 + Math.random() * 250;
  starPoints.push(Math.cos(angle) * out * distance, up * distance, Math.sin(angle) * out * distance);
}
const starField = new THREE.BufferGeometry();
starField.setAttribute('position', new THREE.Float32BufferAttribute(starPoints, 3));
scene.add(new THREE.Points(starField, new THREE.PointsMaterial({ color: 0xe6ebff, size: 2, sizeAttenuation: false })));

function addGlow(color, size, x, y, z, opacity = 1) {
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  canvas.width = canvas.height = 128;
  const fade = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, color);
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  brush.fillStyle = fade;
  brush.fillRect(0, 0, 128, 128);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false, opacity,
  }));
  glow.scale.set(size, size, 1);
  glow.position.set(x, y, z);
  scene.add(glow);
}
addGlow('#2a4fa8', 520, -260, -190, -330, .75);
addGlow('#8a2f78', 460, 250, -210, -330, .7);
addGlow('#1c7f86', 480, 60, -330, -60, .6);
addGlow('#6a2f8a', 380, -200, -240, 160, .6);

/* ---------- Giant planets and the sun ---------- */

const ringed = add(scene, ball(46, 48), stripedPaint(['#f0a36b', '#f6c48c', '#e58a62', '#fbdcae']), 215, -95, -260);
ringed.rotation.z = .35;
for (const [inner, outer, color] of [[62, 76, 0xfbdcae], [78, 90, 0xd98f77]]) {
  const ring = add(ringed, new THREE.RingGeometry(inner, outer, 90), glowingPaint(color, { side: THREE.DoubleSide }));
  ring.rotation.x = 1.35;
}

const teal = add(scene, ball(74, 56), stripedPaint(['#1f6f8f', '#2b8fa8', '#237b9d', '#3fa9b5']), 6, -215, -30);
teal.rotation.z = -.3;

const pink = add(scene, ball(27, 40), stripedPaint(['#c65b8e', '#dd7ba6', '#b04c80']), -235, -70, -60);
pink.rotation.z = .5;

add(scene, ball(34, 40), glowingPaint(0xffe08a), -190, -60, -300);
addGlow('#ffb84d', 190, -190, -60, -300);

animate(time => {
  ringed.rotation.y = time * .03;
  teal.rotation.y = time * .02;
});

/* ---------- Black hole ---------- */

const blackHole = addGroup(scene, 245, -95, 40);
blackHole.rotation.set(-1.1, .35, 0);
add(blackHole, ball(16, 32), glowingPaint(0x000000));
for (const [inner, outer, color] of [[19, 24, 0xfff0c0], [24.5, 31, 0xff9d5c], [32, 36, 0xc24d8a]]) {
  add(blackHole, new THREE.RingGeometry(inner, outer, 72),
    glowingPaint(color, { side: THREE.DoubleSide, transparent: true, opacity: .85 }));
}
addGlow('#ff8a5c', 110, 245, -95, 40, .6);

/* ---------- Comet on a long loop ---------- */

const comet = addGroup(scene);
add(comet, new THREE.IcosahedronGeometry(3, 1), glowingPaint(0xe8fbff));
for (const [width, length, opacity] of [[2.6, 34, .35], [1.5, 52, .3]]) {
  const tail = new THREE.ConeGeometry(width, length, 16, 1, true);
  tail.rotateX(-Math.PI / 2);
  tail.translate(0, 0, -length / 2);
  add(comet, tail, glowingPaint(0x8fdcff, { transparent: true, opacity, depthWrite: false }));
}

const cometPath = angle => [Math.cos(angle) * 190, -30 + Math.sin(angle * 2) * 25, Math.sin(angle) * 170 - 30];
animate(time => {
  const angle = time * .11 + 4;
  comet.position.set(...cometPath(angle));
  comet.lookAt(...cometPath(angle + .05));
});
