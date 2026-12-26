import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A shallow bevel toward +Z is enough on flush-mounted parts. The middle
// ring supports the side normals and the front ring rolls into the flat face.
// Twenty triangles keep the highlight even across thousands of instances.
export function faceBevel(w, h, depth, radius) {
  const geometry = new THREE.BoxGeometry(w, h, depth, 1, 1, 2);
  const {position, normal} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) === 0) {
      position.setZ(i, depth / 2 - radius);
    } else if (position.getZ(i) > 0) {
      const x = position.getX(i), y = position.getY(i);
      position.setXYZ(i, x - Math.sign(x)*radius, y - Math.sign(y)*radius, depth / 2);
      normal.setXYZ(i, 0, 0, 1);
    }
  }
  return geometry;
}

// Stationary fittings can share a draw call while retaining their actual silhouettes.
export function rigidParts(parent) {
  const batches = new Map(),
    pose = new THREE.Object3D();
  function add(geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    g.applyMatrix4(pose.matrix);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  }
  function finish() {
    for (const [material, parts] of batches) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      parts.forEach((g) => g.dispose());
    }
    batches.clear();
  }
  return { add, finish };
}
