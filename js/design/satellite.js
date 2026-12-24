import { addObstacle, addSolidParts } from '../logic/physics.js';
import { COLORS } from './colors.js';
import { scene } from './scene.js';
import { addGroup, addMesh, box, cylinder, mergeStillParts } from './shapes.js';

const satellite = addGroup(scene, -40, 24, 34);
satellite.rotation.set(.3, .4, .15);

addMesh(satellite, cylinder(1.3, 1.3, 4, 16), COLORS.cream).rotation.z = Math.PI / 2;
addMesh(satellite, cylinder(1.5, .3, .9, 16), COLORS.yellow, 0, 1.8, 0);
for (const side of [-1, 1]) {
  addMesh(satellite, box(.3, .3, 3), COLORS.pale, 0, 0, side * 2.4);
  addMesh(satellite, box(3, .25, 5.4), COLORS.blue, 0, 0, side * 6.4);
}

addSolidParts(satellite);
mergeStillParts(satellite);
addObstacle({ x: -40, z: 34, radius: 9, bottom: 19, top: 29 });
