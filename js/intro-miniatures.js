import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rigidParts } from './rigid-parts.js';
import { groundY } from './miniature-coast.js';
import { rng } from './nature.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const box = (w, h, d, r = 0.025) => Math.min(w, h, d) < .05
  ? new THREE.BoxGeometry(w, h, d)
  : new RoundedBoxGeometry(w, h, d, 1, r);
const finish = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function roundedPlate(w, h, radius, thickness, bevel) {
  const outline = new THREE.Shape();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    outline.absarc((i === 0 || i === 3 ? 1 : -1) * (w / 2 - radius),
      (i < 2 ? 1 : -1) * (h / 2 - radius), radius, a, a + Math.PI / 2);
  }
  return new THREE.ExtrudeGeometry(outline, {
    depth: thickness, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel, curveSegments: 5,
  }).translate(0, 0, -thickness / 2);
}

export function detailMiniatures(root, phone, tower, dc) {
  const base = rigidParts(root),
    handset = rigidParts(phone),
    site = rigidParts(tower),
    hall = rigidParts(dc);
  const metal = finish(0xa3b3ba, 0.39, 0.67),
    graphite = finish(0x293745, 0.56, 0.52),
    dark = finish(0x14232a, 0.72),
    concrete = finish(0xc4c2aa, 0.91),
    ivory = finish(0xe4dfcd, 0.47),
    bronze = finish(0xc79455, 0.4, 0.72),
    glow = new THREE.MeshStandardMaterial({ color: 0x77c4ce, emissive: 0x57d5ff, emissiveIntensity: 1.42 }),
    leaves = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide });
  const random = rng(125);
  function tint(g, hex, roughness = 0) {
    const { position } = g.attributes;
    const rgb = new THREE.Color(hex);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const light = 1 - roughness * random();
      colors.set([rgb.r * light, rgb.g * light, rgb.b * light], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }
  base.add(box(16.44, 0.12, 3.56, 0.055), graphite, 0.1, -0.61, 0);
  base.add(box(16.37, 0.035, 3.5, 0.015), bronze, 0.1, -0.553, 0);
  base.add(box(1.88, .046, .97), concrete, -3.83, .032, .98);
  base.add(box(.89, .035, .9), concrete, -2.35, .022, -.64);
  base.add(box(2.26, 0.09, 1.46), concrete, -6.26, 0.049, 0.05);
  // Dark charging cradle with a brushed bevel and a recessed status strip.
  const dock = (w, h, d, y, z, mat) => base.add(box(w, h, d, .036), mat,
    -6.3 + z * Math.sin(.5), y, z * Math.cos(.5), 0, .5);
  dock(1.89, .101, .57, .142, -.066, graphite);
  dock(1.86, .024, .54, .193, -.066, metal);
  dock(1.84, .146, .52, .264, -.066, graphite);
  dock(1.65, .065, .34, .327, -.069, dark);
  dock(.45, .057, .012, .261, .196, dark);
  dock(.29, .013, .014, .261, .198, glow);
  handset.add(roundedPlate(1.538, 3.14, .198, .121, .034), metal);
  handset.add(roundedPlate(1.536, 3.114, .184, .014, .018), dark, 0, 0, .078);
  handset.add(box(.21, .016, .011), graphite, 0, 1.523, .103);
  handset.add(box(.024, .39, .065, .008), metal, .808, .35, 0);
  for (const y of [.61, .18]) handset.add(box(.023, .28, .062, .008), metal, -.808, y, 0);
  for (const x of [-0.48, -0.34, -0.2, 0.2, 0.34, 0.48])
    handset.add(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 12), dark, x, -1.588, 0);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) site.add(box(0.35, 0.15, 0.35), concrete, x, 0.075, z);
  site.add(box(0.66, 0.84, 0.49), ivory, 0.95, 0.5, 0.34);
  site.add(box(0.47, 0.41, 0.04), metal, 0.95, 0.5, 0.6);
  for (let i = 0; i < 6; i++) site.add(box(0.34, 0.02, 0.043, 0.005), dark, 0.95, 0.36 + i * 0.05, 0.625);
  for (const x of [-0.13, 0.13]) site.add(new THREE.CylinderGeometry(0.021, 0.021, 3.5, 7), metal, x, 1.78, 0.13);
  for (let i = 0; i < 15; i++) site.add(new THREE.BoxGeometry(0.29, 0.025, 0.03), metal, 0, 0.2 + i * 0.222, 0.14);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3 + 0.4,
      x = Math.cos(a),
      z = Math.sin(a);
    site.add(box(0.3, 0.77, 0.11, 0.042), ivory, x * 0.32, 3.52, z * 0.32, 0, Math.PI / 2 - a, 0);
    const conduit = new THREE.CatmullRomCurve3([
      V(x * 0.34, 3.24, z * 0.34),
      V(x * 0.39, 3.09, z * 0.39),
      V(x * 0.18, 3.02, z * 0.18),
      V(x * 0.13, 0.25, z * 0.13),
    ]);
    site.add(new THREE.TubeGeometry(conduit, 24, 0.021, 6), dark);
  }
  // An inset roof with standing seams, insulated supply pipes and three
  // louvered chillers. The cyan line also marks the cable entry.
  hall.add(box(3.83, .12, 3.02), concrete, 0, .065, 0);
  hall.add(box(3.64, .039, .044), glow, 0, 2.25, 1.41);
  hall.add(box(.044, .039, 2.84), glow, -1.81, 2.25, 0);
  for (const z of [-.44, .44]) hall.add(box(.05, .92, .039), glow, -1.82, .58, z);
  hall.add(box(.05, .042, .9), glow, -1.82, 1.04, 0);
  hall.add(box(.047, .88, .82), dark, -1.81, .57, 0);
  hall.add(new THREE.CylinderGeometry(.158, .158, .072, 16), metal, -1.86, .52, 0, 0, 0, Math.PI / 2);
  hall.add(new THREE.CylinderGeometry(.109, .11, .086, 16), dark, -1.88, .52, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    hall.add(box(3.64, .086, .076), metal, 0, 2.405, s * 1.38);
    hall.add(box(.076, .086, 2.73), metal, s * 1.77, 2.405, 0);
    hall.add(box(3.5, .058, .067), graphite, 0, 2.395, s * 1.3);
    hall.add(box(.068, .058, 2.64), graphite, s * 1.69, 2.395, 0);
    hall.add(box(3.26, .068, .063), metal, 0, 2.459, -1.11 + s * .073);
    for (const x of [-.89, .2, 1.1]) {
      hall.add(box(.054, .065, x === .2 ? 1.45 : .43), metal, x + s * .073, 2.463, x === .2 ? -.4 : -.905);
    }
  }
  for (let i = 0; i < 13; i++) hall.add(box(.021, .018, 2.56), graphite, -1.5 + .25 * i, 2.403, 0);
  for (const x of [-1.68, 1.68]) hall.add(box(.077, 2.06, .082), graphite, x, 1.18, 1.429);
  hall.add(box(.056, 1.34, 1.13), graphite, -1.822, 1.19, -.7);
  for (let i = 0; i < 8; i++) {
    hall.add(box(.037, 1.42, .047), graphite, -1.82, 1.34, .52 + i * .105);
  }
  for (const x of [-1.64, -0.55, 0.55, 1.64]) hall.add(box(0.075, 1.69, 0.085), metal, x, 1.16, 1.442);
  for (const y of [0.32, 2.02]) hall.add(box(3.4, 0.073, 0.11), metal, 0, y, 1.44);
  for (const x of [-1.09, 0, 1.1])
    for (let k = 0; k < 6; k++)
      hall.add(new THREE.BoxGeometry(0.96, 0.024, 0.055), graphite, x, 0.49 + k * 0.249, 1.451);
  for (const [x, z] of [
    [-0.9, -0.6],
    [0.2, 0.5],
    [1.1, -0.5],
  ]) {
    hall.add(box(.80, .047, .8), dark, x, 2.426, z);
    hall.add(box(.727, .294, .726), graphite, x, 2.571, z);
    for (let j = 0; j < 4; j++) {
      hall.add(box(.632, .032, .02), metal, x, 2.48 + j * .06, z + .364);
      hall.add(box(.015, .032, .63), metal, x - .365, 2.48 + j * .06, z);
    }
    hall.add(box(.741, .04, .74), metal, x, 2.7, z);
    hall.add(new THREE.CylinderGeometry(0.303, 0.315, 0.09, 24), metal, x, 2.753, z);
    hall.add(new THREE.CylinderGeometry(0.265, 0.265, 0.013, 24), dark, x, 2.804, z);
    for (let k = 0; k < 7; k++) {
      const angle = k * Math.PI * 2 / 7;
      const vane = new THREE.BoxGeometry(.19, .013, .075).rotateX(.45).rotateY(-.27);
      hall.add(vane, graphite, x + .144 * Math.cos(angle), 2.823, z - .144 * Math.sin(angle), 0, angle);
    }
    hall.add(new THREE.CylinderGeometry(.069, .069, .04, 12), metal, x, 2.834, z);
  }
  for (let i = 0; i < 10; i++)
    hall.add(new THREE.BoxGeometry(0.055, 1.02, 0.041), metal, -1.835, 1.04, -1.14 + i * 0.099);
  for (const x of [-1.59, 1.58])
    hall.add(new THREE.CylinderGeometry(0.044, 0.044, 2.26, 8), metal, x, 1.19, -1.43);
  // Palms stand by the phone, because its owner is in Florida.
  for (const [x, z, h, lean] of [
    [-4.72, -1.23, 0.92, 0.09],
    [-4.3, -1.02, 0.66, -0.07],
    [-3.8, -1.39, 1.08, 0.12],
    [-7.45, -1.14, .75, -.12],
    [-7.66, -.64, .54, -.066],
  ]) {
    const trunk = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(x + lean * t * t, h * t, z)));
    base.add(new THREE.TubeGeometry(trunk, 7, .024, 6), bronze);
    const crown = trunk.getPoint(1);
    for (let i = 0; i < 13; i++) {
      // Each frond is a folded blade of narrow leaflets that arches under its own weight.
      const reach = h * (0.36 + 0.06 * Math.sin(i * 4.7)),
        lift = 0.75 - (i % 3) * 0.5,
        points = [],
        faces = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12,
          out = reach * t,
          y = reach * (lift * t - (0.75 + 0.25 * (i % 2)) * t * t),
          wide = reach * 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7 * (k % 2 ? 1 : 0.62);
        points.push(out, y, 0, out + 0.012, y - wide * 0.45, wide, out + 0.012, y - wide * 0.45, -wide);
        if (k) {
          const a = k * 3 - 3,
            b = k * 3;
          faces.push(a, a + 1, b, b, a + 1, b + 1, a, b, a + 2, b, b + 2, a + 2);
        }
      }
      const frond = new THREE.BufferGeometry();
      frond.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      frond.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
      frond.setIndex(faces);
      frond.computeVertexNormals();
      const hue = [0x98b748, 0x668f35, 0x46782d][i % 3];
      base.add(tint(frond, hue, .28), leaves, crown.x, crown.y, crown.z, 0, i * 2.4, 0);
    }
  }
  // Ragged, layered evergreen boughs break the far skyline.
  for (const [x, z, h] of [[3.3, -1.15, .74], [3.58, -1.36, .92], [3.87, -.91, .55], [4.02, 1.22, .58], [3.56, 1.35, .39]]) {
    base.add(new THREE.CylinderGeometry(.014, .034, h * .56, 5), bronze, x, h * .28, z);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.ConeGeometry(h * (.245 - .038 * i), h * .38, 14, 1, true);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        if (p.getY(j) > 0) continue;
        const spread = j % 2 ? 1 : .62;
        p.setXYZ(j, p.getX(j) * spread, p.getY(j) + (random() - .35) * .08, p.getZ(j) * spread);
      }
      g.computeVertexNormals();
      base.add(tint(g, i < 3 ? 0x335331 : 0x70883b, .44), leaves, x, h * (.35 + .118 * i), z, 0, i * 2.4);
    }
  }
  for (const [cx, cz, size] of [
    [-1.57, 1.43, .28], [-1.86, 1.20, .22], [-3.17, -1.32, .23],
    [-6.96, -1.29, .25], [-4.3, -1.1, .16], [-7.62, -.68, .19], [3.81, 1.24, .21], [3.58, -.89, .25],
  ]) {
    for (let i = 0; i < 11; i++) {
      const x = cx + (random() - .5) * size * 1.9, z = cz + (random() - .5) * size * 1.2;
      const r = size * (.25 + .34 * random()), g = new THREE.IcosahedronGeometry(r);
      const color = [0x6c833c, 0x3d6232, 0x81983c][i % 3];
      base.add(tint(g, color, .38), leaves, x, r * .55, z, .5, i, .12);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 33; i++) {
      const z = (random() - .5) * 3.22;
      const x = (side < 0 ? -.68 + .17 * Math.sin(2.1 * z) : 2.72 + .24 * Math.cos(1.8 * z)) + (random() - .5) * .55;
      if (Math.abs(z - (side < 0 ? .93 : -.37)) < .23) continue;
      const r = .033 + .137 * random() ** 2;
      const stone = new THREE.IcosahedronGeometry(r, 0).scale(1.22, .81, .89);
      const hue = [0x927b62, 0x6b645b, 0x968e7d][i % 3];
      base.add(tint(stone, hue, .31), leaves, x, groundY(x, z) + r * .08, z, random(), i);
    }
  }
  for (const b of [base, handset, site, hall]) b.finish();
}
