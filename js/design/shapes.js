// Building blocks for everything you see: simple shapes, paint, and ways to draw many things at once.

import { TURN } from '../helpers/math.js';
import { scene } from './scene.js';

/* ---------- Shapes ---------- */

export const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
export const cylinder = (top, bottom, height, sides = 24) => new THREE.CylinderGeometry(top, bottom, height, sides);
export const cone = (radius, height, sides = 24) => new THREE.ConeGeometry(radius, height, sides);
export const ball = (radius, detail = 24) => new THREE.SphereGeometry(radius, detail, detail / 2);
export const dome = (radius, detail = 24) => new THREE.SphereGeometry(radius, detail, detail / 2, 0, TURN, 0, Math.PI / 2);

/** Spin an outline, given as [radius, height] pairs, into a round shape. */
export const spin = (outline, sides = 24) =>
  new THREE.LatheGeometry(outline.map(([radius, height]) => new THREE.Vector2(radius, height)), sides);

/* ---------- Paint ---------- */

const paints = new Map();

export function paint(color) {
  if (!paints.has(color)) paints.set(color, new THREE.MeshLambertMaterial({ color }));
  return paints.get(color);
}

/** Bright paint that ignores the lights. */
export const glowingPaint = (color, options) => new THREE.MeshBasicMaterial({ color, ...options });

export function stripedPaint(colors) {
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  canvas.width = 8;
  canvas.height = 128;
  for (let y = 0, stripe = 0; y < 128; stripe++) {
    const height = 6 + stripe * 37 % 17;
    brush.fillStyle = colors[stripe % colors.length];
    brush.fillRect(0, y, 8, height);
    y += height;
  }
  return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(canvas) });
}

/* ---------- Adding things ---------- */

/** Add a shape to a parent. The last argument to pass is a colour or a ready-made material. */
export function addMesh(parent, geometry, colorOrMaterial, x = 0, y = 0, z = 0) {
  const material = colorOrMaterial.isMaterial ? colorOrMaterial : paint(colorOrMaterial);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addGroup(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

/** Lay a flat shape, such as a circle, on the ground. */
export function addFlat(geometry, color, x, y, z) {
  const material = new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = addMesh(scene, geometry, material, x, y, z);
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = false;
  return mesh;
}

/* ---------- Drawing many things at once ---------- */

/** Mark something that animates, so mergeStillParts leaves it alone. */
export function moving(object) {
  object.userData.moves = true;
  return object;
}

const mergedPaint = new THREE.MeshLambertMaterial({ vertexColors: true });

/**
 * Combine all the parts of a model that never move into one mesh. A landmark
 * made of 60 boxes then costs the graphics card one draw instead of 60.
 */
export function mergeStillParts(group) {
  const parts = [];
  const collect = object => {
    if (object.userData.moves) return;
    if (object.isMesh && paints.get(object.material.color?.getHex()) === object.material) parts.push(object);
    object.children.forEach(collect);
  };
  collect(group);
  if (!parts.length) return;

  group.updateWorldMatrix(true, true);
  const worldToGroup = group.matrixWorld.clone().invert();
  const positions = [], normals = [], colors = [], indices = [];

  for (const part of parts) {
    const geometry = part.geometry.clone().applyMatrix4(worldToGroup.clone().multiply(part.matrixWorld));
    const { position, normal } = geometry.attributes;
    const first = positions.length / 3;
    const { r, g, b } = part.material.color;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colors.push(r, g, b);
    }
    const order = geometry.index ? geometry.index.array : position.array.map((_, i) => i).slice(0, position.count);
    for (const index of order) indices.push(first + index);
  }
  for (const part of parts) part.parent.remove(part);

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.setIndex(indices);
  addMesh(group, merged, mergedPaint);
}

const UNUSED = new THREE.Matrix4().makeScale(0, 0, 0);

/** Many copies of one shape, each with its own place, size and colour, all drawn in one go. */
export class Copies {
  constructor(geometry, most, material = new THREE.MeshLambertMaterial()) {
    this.mesh = new THREE.InstancedMesh(geometry, material, most);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;          // the copies are spread over the whole world
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.matrix = new THREE.Matrix4();
    scene.add(this.mesh);
  }

  /** Add a copy and return a function that moves it. */
  add(color, scale) {
    const index = this.mesh.count++;
    this.setColor(index, color);
    return (position, rotation) => this.place(index, position, rotation, scale);
  }

  place(index, position, rotation, scale) {
    this.mesh.setMatrixAt(index, this.matrix.compose(position, rotation, scale));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  hide(index) {
    this.mesh.setMatrixAt(index, UNUSED);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  setColor(index, color) {
    this.mesh.setColorAt(index, new THREE.Color(color));
    this.mesh.instanceColor.needsUpdate = true;
  }
}
