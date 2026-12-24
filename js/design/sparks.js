// Little squares that burst out of crashes, laser hits and celebrations.

import { CONFETTI } from './colors.js';
import { box, Copies } from './shapes.js';

const MOST_SPARKS = 150;
const FALL = 14;

const squares = new Copies(box(.5, .5, .5), MOST_SPARKS, new THREE.MeshBasicMaterial());
squares.mesh.count = MOST_SPARKS;
squares.mesh.castShadow = squares.mesh.receiveShadow = false;

const sparks = Array.from({ length: MOST_SPARKS }, (_, index) => {
  squares.hide(index);
  return { index, life: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3(), spin: new THREE.Euler() };
});
let nextSpark = 0;

export function burst({ x, y, z }, count, force, colors = CONFETTI) {
  for (let i = 0; i < count; i++) {
    const spark = sparks[nextSpark++ % MOST_SPARKS];
    spark.life = .7 + Math.random() * .7;
    spark.position.set(x, y, z);
    spark.velocity
      .set(Math.random() - .5, Math.random() - .3, Math.random() - .5)
      .normalize()
      .multiplyScalar(force * (.4 + Math.random() * .6));
    squares.setColor(spark.index, colors[i % colors.length]);
  }
}

const rotation = new THREE.Quaternion(), scale = new THREE.Vector3();

export function updateSparks(seconds) {
  let anyAlive = false;
  for (const spark of sparks) {
    if (spark.life <= 0) continue;
    spark.life -= seconds;
    if (spark.life <= 0) {
      squares.hide(spark.index);
      continue;
    }
    anyAlive = true;
    spark.velocity.y -= FALL * seconds;
    spark.position.addScaledVector(spark.velocity, seconds);
    spark.spin.x += seconds * 9;
    spark.spin.y += seconds * 7;
    scale.setScalar(Math.min(1, spark.life * 2));
    squares.place(spark.index, spark.position, rotation.setFromEuler(spark.spin), scale);
  }
  squares.mesh.visible = anyAlive;
}
