// Cabbage palms and live oaks for the Florida end of the trip.
// The fronds, leaves and moss are painted cutouts on real branching shapes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, sway } from './nature.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

function painted(w, h, draw, color = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(c);
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// One frond, stem at the bottom. Leaflets angle forward and droop at the tips.
const frondMap = () =>
  painted(256, 512, (g, w, h) => {
    const rand = rng(41);
    g.fillStyle = 'rgba(74,104,44,0)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 74; i++) {
      const t = i / 73,
        y = h * (0.94 - 0.9 * t),
        reach = w * 0.47 * Math.pow(Math.sin(Math.PI * (0.1 + 0.83 * t)), 0.62);
      for (const side of [-1, 1]) {
        const tone = 0.74 + rand() * 0.42,
          tipY = y - h * (0.075 + 0.05 * rand());
        g.fillStyle = `rgb(${Math.round(98 * tone)},${Math.round(138 * tone)},${Math.round(58 * tone)})`;
        g.beginPath();
        g.moveTo(w / 2, y + 3.6);
        g.quadraticCurveTo(w / 2 + side * reach * 0.6, y - h * 0.032, w / 2 + side * reach, tipY);
        g.quadraticCurveTo(w / 2 + side * reach * 0.5, y - h * 0.056, w / 2, y - 3.6);
        g.fill();
      }
    }
    g.strokeStyle = '#a7a965';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.lineTo(w / 2, h * 0.05);
    g.stroke();
  });

// A spray of small, leathery oak leaves around forked twigs.
const oakMap = () =>
  painted(512, 512, (g, w, h) => {
    const rand = rng(77);
    for (let i = 0; i < 520; i++) {
      const a = rand() * 6.283,
        r = Math.sqrt(rand()) * w * 0.44,
        x = w / 2 + Math.cos(a) * r,
        y = h / 2 + Math.sin(a) * r * 0.86,
        tone = 0.62 + rand() * 0.6;
      g.save();
      g.translate(x, y);
      g.rotate(rand() * 6.283);
      g.fillStyle = `rgb(${Math.round(80 * tone)},${Math.round(106 * tone)},${Math.round(48 * tone)})`;
      g.beginPath();
      g.ellipse(0, 0, 17 + rand() * 8, 6.5 + rand() * 3, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(196,205,140,.38)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-15, 0);
      g.lineTo(15, 0);
      g.stroke();
      g.restore();
    }
  });

const mossMap = () =>
  painted(128, 256, (g, w, h) => {
    const rand = rng(12);
    for (let i = 0; i < 90; i++) {
      const x = w * (0.12 + 0.76 * rand()),
        length = h * (0.3 + 0.68 * rand() * (1 - Math.abs(x / w - 0.5))),
        tone = 0.75 + rand() * 0.4;
      g.strokeStyle = `rgb(${Math.round(150 * tone)},${Math.round(156 * tone)},${Math.round(132 * tone)})`;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 9, length * 0.3, x - 9, length * 0.7, x + (rand() - 0.5) * 14, length);
      g.stroke();
    }
  });

const palmBark = () =>
  painted(128, 256, (g, w, h) => {
    const rand = rng(5);
    g.fillStyle = '#8f8674';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = 'rgba(58,49,38,.55)';
      g.fillRect(0, y, w, 3);
      g.fillStyle = 'rgba(216,206,180,.35)';
      g.fillRect(0, y + 3, w, 2);
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(${rand() < 0.5 ? '50,42,32' : '205,196,172'},.2)`;
      g.fillRect(rand() * w, rand() * h, 2, 5 + rand() * 9);
    }
  });

/* gathers cards into one geometry with chosen normals, so foliage is lit like a rounded mass */
function cardSet() {
  const pos = [],
    uv = [],
    nor = [],
    col = [],
    idx = [];
  return {
    vertex(p, u, v, n, shade) {
      pos.push(p.x, p.y, p.z);
      uv.push(u, v);
      nor.push(n.x, n.y, n.z);
      col.push(shade, shade, shade);
      return pos.length / 3 - 1;
    },
    quad(a, b, c, d) {
      idx.push(a, b, c, a, c, d);
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      return g;
    },
  };
}

function tapered(curve, r0, r1, sides, segments) {
  const g = new THREE.TubeGeometry(curve, segments, 1, sides),
    p = g.attributes.position,
    at = V(0, 0, 0);
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, at);
    const r = r0 + (r1 - r0) * (i / segments);
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      p.setXYZ(n, at.x + (p.getX(n) - at.x) * r, at.y + (p.getY(n) - at.y) * r, at.z + (p.getZ(n) - at.z) * r);
    }
  }
  return g;
}

function palm(seed) {
  const rand = rng(seed),
    H = 6.4 + rand() * 2.2,
    lean = 0.35 + rand() * 0.7;
  const top = V(lean, H, 0);
  const trunk = tapered(
    new THREE.CatmullRomCurve3([V(0, -0.15, 0), V(lean * 0.12, H * 0.35, 0), V(lean * 0.5, H * 0.72, 0), top]),
    0.24,
    0.15,
    9,
    12,
  );
  const boot = new THREE.SphereGeometry(0.29, 10, 8).scale(1, 1.7, 1).translate(top.x, top.y - 0.12, 0);
  const cards = cardSet(),
    count = 26;
  for (let i = 0; i < count; i++) {
    const age = i / (count - 1), // young fronds stand up, the oldest hang down
      az = i * 2.39996 + rand() * 0.35,
      out = V(Math.cos(az), 0, Math.sin(az)),
      side = V(-out.z, 0, out.x),
      rise = 1.15 - 1.75 * age,
      length = 2.55 + 0.6 * Math.sin(Math.PI * age) + rand() * 0.35,
      width = 0.62 + 0.1 * rand(),
      shade = (1.12 - 0.42 * age) * (0.9 + rand() * 0.2);
    let previous;
    const steps = 6,
      p = top.clone();
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        pitch = rise - 1.75 * t * t - 0.35 * t;
      if (k)
        p.addScaledVector(out, (Math.cos(pitch) * length) / steps).addScaledVector(
          UP,
          (Math.sin(pitch) * length) / steps,
        );
      const n = V(0, 1, 0).addScaledVector(out, 0.55).normalize(),
        fold = -0.34 * width * (0.4 + t);
      const mid = cards.vertex(p, 0.5, t, n, shade),
        left = cards.vertex(p.clone().addScaledVector(side, -width).addScaledVector(UP, fold), 0, t, n, shade),
        right = cards.vertex(p.clone().addScaledVector(side, width).addScaledVector(UP, fold), 1, t, n, shade);
      if (previous) {
        cards.quad(previous[1], previous[0], mid, left);
        cards.quad(previous[0], previous[2], right, mid);
      }
      previous = [mid, left, right];
    }
  }
  return { wood: mergeGeometries([trunk.toNonIndexed(), boot.toNonIndexed()]), leaves: cards.build() };
}

function oak(seed) {
  const rand = rng(seed),
    wood = [],
    leaves = cardSet(),
    moss = cardSet(),
    fork = V(0.1, 1.55, 0.05),
    middle = V(0, 3.1, 0);
  wood.push(tapered(new THREE.CatmullRomCurve3([V(0, -0.2, 0), V(-0.06, 0.7, 0), fork]), 0.52, 0.36, 10, 6));
  const tuft = (at, size) => {
    const n = at.clone().sub(middle).normalize().addScaledVector(UP, 0.35).normalize(),
      shade = 0.62 + 0.42 * THREE.MathUtils.smoothstep(at.y, 2.4, 5.3) + rand() * 0.16;
    for (let k = 0; k < 3; k++) {
      const a = rand() * 6.283,
        tilt = (rand() - 0.5) * 1.5,
        x = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(size),
        y = V(-Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt)).multiplyScalar(size * 0.8);
      const corner = (sx, sy) =>
        leaves.vertex(at.clone().addScaledVector(x, sx).addScaledVector(y, sy), (sx + 1) / 2, (sy + 1) / 2, n, shade);
      leaves.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1));
    }
  };
  const limbs = 7;
  for (let i = 0; i < limbs; i++) {
    // The famous silhouette: limbs run out sideways, much wider than the tree is tall.
    const a = (i / limbs) * 6.283 + (rand() - 0.5) * 0.5,
      reach = 3.5 + rand() * 1.1,
      out = V(Math.cos(a), 0, Math.sin(a)),
      end = out.clone().multiplyScalar(reach).setY(3 + rand() * 1.1),
      curve = new THREE.CatmullRomCurve3([
        fork,
        out.clone().multiplyScalar(reach * 0.32).setY(2.5 + rand() * 0.4),
        out.clone().multiplyScalar(reach * 0.7).setY(2.9 + rand() * 0.7),
        end,
      ]);
    wood.push(tapered(curve, 0.25, 0.06, 7, 9));
    for (let k = 0; k < 5; k++) {
      const at = curve.getPointAt(0.42 + k * 0.145);
      at.add(V((rand() - 0.5) * 1.2, 0.35 + rand() * 0.75, (rand() - 0.5) * 1.2));
      tuft(at, 1.02 + rand() * 0.35);
    }
    for (let k = 0; k < 2; k++) {
      const from = curve.getPointAt(0.45 + rand() * 0.5),
        w = 0.2 + rand() * 0.14,
        drop = 0.75 + rand() * 0.75,
        turn = V(Math.cos(a + k), 0, Math.sin(a + k)),
        n = out.clone().addScaledVector(UP, 0.4).normalize();
      const corner = (sx, y, v) =>
        moss.vertex(from.clone().addScaledVector(turn, sx * w).addScaledVector(UP, y), (sx + 1) / 2, v, n, 0.95);
      moss.quad(corner(-1, -drop, 0), corner(1, -drop, 0), corner(1, 0.06, 1), corner(-1, 0.06, 1));
    }
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = 0.5 + 2.4 * Math.sqrt(i / 15);
    tuft(V(Math.cos(a) * r, 5 - 0.16 * r * r + rand() * 0.35, Math.sin(a) * r), 1.15 + rand() * 0.3);
  }
  return { wood: mergeGeometries(wood.map((g) => g.toNonIndexed())), leaves: leaves.build(), moss: moss.build() };
}

/* spots: [{x, z, s, rot, kind: 'palm' | 'oak'}] */
export function createFloridaTrees(scene, spots, { pbr }) {
  const group = new THREE.Group();
  group.name = 'Florida palms and live oaks';
  scene.add(group);
  const foliage = (map, color, alphaTest) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      color,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.74,
      envMapIntensity: 0.32,
      alphaTest,
      alphaToCoverage: true,
    });
    // Keep the outward normal on both faces, so the far side of a leaf is not black.
    sway(m, (s) => (s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')));
    return m;
  };
  const ringed = palmBark();
  ringed.wrapS = ringed.wrapT = THREE.RepeatWrapping;
  ringed.repeat.set(3, 1);
  const frond = foliage(frondMap(), 0xf2f5d8, 0.32),
    leaf = foliage(oakMap(), 0xe6efcf, 0.34),
    strand = foliage(mossMap(), 0xe9ecdc, 0.3),
    palmWood = pbr(new THREE.MeshStandardMaterial({ map: ringed, roughness: 0.93, envMapIntensity: 0.2 }), 'palm_tree_bark', { tint: 0xd8d0c2, repeat: [1, 3] }),
    oakWood = pbr(new THREE.MeshStandardMaterial({ color: 0x6d6459, roughness: 0.95, envMapIntensity: 0.2 }), 'bark_willow', { tint: new THREE.Color(0xc9c1b6).multiplyScalar(1.9), repeat: [2, 2] });
  const kinds = {
    palm: [31, 87, 143].map((n) => {
      const t = palm(n);
      return [[t.wood, palmWood], [t.leaves, frond]];
    }),
    oak: [19, 64].map((n) => {
      const t = oak(n);
      return [[t.wood, oakWood], [t.leaves, leaf], [t.moss, strand]];
    }),
  };
  // Local stands let the camera and shadow views skip what they cannot see.
  const stands = new Map();
  spots.forEach((sp, i) => {
    const variant = i % kinds[sp.kind].length,
      key = [sp.kind, variant, Math.floor(sp.x / 46), Math.floor(sp.z / 46)].join();
    if (!stands.has(key)) stands.set(key, { parts: kinds[sp.kind][variant], trees: [] });
    stands.get(key).trees.push(sp);
  });
  const pose = new THREE.Object3D();
  for (const { parts, trees } of stands.values()) {
    for (const [geometry, material] of parts) {
      const mesh = new THREE.InstancedMesh(geometry, material, trees.length);
      trees.forEach((t, i) => {
        pose.position.set(t.x, 0, t.z);
        pose.rotation.y = t.rot;
        pose.scale.setScalar(t.s);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 0.3;
      group.add(mesh);
    }
  }
  return group;
}
