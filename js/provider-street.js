// The internet provider: a two-story office on a paved street, right behind
// the roadside cabinet where the home fiber line arrives.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batch } from './static-details.js';

// The road runs beside the fiber line, then a side street heads to the town.
const ROAD = { x0: 51.6, x1: 113, z: -8.3, w: 5 };
const SIDE = { x: 54.4, z1: -60 };
const OFFICE = { x: 70.5, z: -17.3, w: 15.5, d: 7.4, h: 6.9 };

// Trees, shrubs and rocks keep off the pavement, the lawn and the building.
export function onProviderStreet(x, z, margin = 0) {
  const near = (x0, x1, z0, z1) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin;
  return (
    near(ROAD.x0 - 1, ROAD.x1 + 2, ROAD.z - 4.4, ROAD.z + 3.6) ||
    near(SIDE.x - 4.2, SIDE.x + 4.2, SIDE.z1, ROAD.z) ||
    near(OFFICE.x - 10, OFFICE.x + 10, OFFICE.z - 5.5, ROAD.z)
  );
}

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// Rows of switches glow behind the ground-floor glass.
const equipmentRoom = () =>
  canvas(1024, 256, (g, w, h) => {
    const back = g.createLinearGradient(0, 0, 0, h);
    back.addColorStop(0, '#174061');
    back.addColorStop(1, '#081b2e');
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    for (let x = 12; x < w - 60; x += 82) {
      g.fillStyle = '#0a121b';
      g.fillRect(x, 26, 66, h - 26);
      for (let y = 36; y < h - 14; y += 15) {
        g.fillStyle = '#263c4d';
        g.fillRect(x + 5, y, 56, 11);
        for (let k = 0; k < 6; k++) {
          const n = (x * 7 + y * 13 + k * 31) % 11;
          g.fillStyle = n < 6 ? '#54e0ff' : n < 9 ? '#ffc65c' : '#2b4557';
          g.fillRect(x + 11 + k * 8, y + 4, 4, 4);
        }
      }
    }
  });

const sign = () =>
  canvas(384, 384, (g, w, h) => {
    g.fillStyle = '#0d3a63';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.lineCap = 'round';
    g.lineWidth = 17;
    const x = w / 2,
      y = h / 2,
      r = 118;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.moveTo(x - r, y);
    g.lineTo(x + r, y);
    g.stroke();
    g.beginPath();
    g.ellipse(x, y, r * 0.44, r, 0, 0, 7);
    g.stroke();
  });

// Photographed materials need their true size, so each face takes its texture
// position from where it stands. `meters` is the width one picture covers.
function realScale(geometry, meters) {
  const p = geometry.attributes.position,
    n = geometry.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const flat = b > a && b > c;
    uv[i * 2] = (!flat && a > c ? p.getZ(i) : p.getX(i)) / meters;
    uv[i * 2 + 1] = (flat ? p.getZ(i) : p.getY(i)) / meters;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Ferns fill the bed along the front. main.js plants them with the scanned fern.
export const providerPlanting = [
  ...Array.from({ length: 19 }, (_, k) => OFFICE.x - 0.8 + k * 0.45),
  ...Array.from({ length: 7 }, (_, k) => OFFICE.x - 7.3 + k * 0.45),
].map((x, k) => ({ x, y: 0.1, z: OFFICE.z + OFFICE.d / 2 + 0.62 + 0.1 * Math.sin(k * 4.1), rot: k * 1.7, s: 1.5 + 0.35 * Math.sin(k * 2.3) }));

export function createProviderStreet(scene, { pbr }) {
  const root = new THREE.Group();
  root.name = 'Internet provider street';
  scene.add(root);
  const std = (color, o = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, envMapIntensity: 0.3, ...o });
  // photo: a picture of the real surface, and the meters it covers
  const photo = (color, id, meters, light = 1) => {
    // `light` lifts pictures taken of darker, damper surfaces than ours.
    const m = pbr(std(color), id, { rough: true, tint: new THREE.Color(color).multiplyScalar(light) });
    m.userData.meters = meters;
    return m;
  };
  const brick = photo(0xf2dccb, 'red_brick_03', 1.7, 1.9),
    asphalt = photo(0xc9cbce, 'asphalt_02', 3.4, 1.35),
    walk = photo(0xf0ece2, 'concrete_pavement', 2.4, 1.5),
    stone = photo(0xf1ead9, 'concrete_floor_worn_001', 2.6, 2.3),
    curb = photo(0xe6e2d6, 'concrete_floor_worn_001', 2, 2.3),
    lawn = photo(0xb9c489, 'leafy_grass', 2.2),
    roof = photo(0x8c8e8b, 'concrete_floor_worn_001', 3);
  const paint = std(0xe8e4d2, { roughness: 0.7 }),
    yellow = std(0xe0ac3c, { roughness: 0.7 }),
    dark = std(0x262d32, { roughness: 0.42, metalness: 0.65, envMapIntensity: 0.7 }),
    metal = std(0xb6bdc1, { roughness: 0.34, metalness: 0.85, envMapIntensity: 0.95 }),
    galvanized = std(0xa9b1b3, { roughness: 0.55, metalness: 0.6, envMapIntensity: 0.7 }),
    blind = std(0xd8d2c0, { roughness: 0.8 }),
    room = std(0x1a2530, { roughness: 0.9, envMapIntensity: 0.05 }),
    blue = std(0x1c62a0, { roughness: 0.36, metalness: 0.2, envMapIntensity: 0.7 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9fc0cf, roughness: 0.04, metalness: 0.9, envMapIntensity: 1.15, transparent: true, opacity: 0.34, depthWrite: false,
  });
  const equipment = equipmentRoom();
  const lit = new THREE.MeshStandardMaterial({ color: 0x0b1219, emissive: 0xffffff, emissiveMap: equipment, emissiveIntensity: 1.25, roughness: 0.6 });
  const badge = new THREE.MeshStandardMaterial({ map: sign(), emissive: 0xffffff, roughness: 0.4 });
  badge.emissiveMap = badge.map;
  badge.emissiveIntensity = 0.45;
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe2a6, emissiveIntensity: 0.8, roughness: 0.3 });

  const add = (geo, mat, x, y, z, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    root.add(m);
    return m;
  };
  const box = (x, y, z, w, h, d, mat, ry) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry);
  // Worked stone, metal and paint never have a perfectly sharp edge.
  const soft = (x, y, z, w, h, d, mat, r = 0.02) => add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
  const cyl = (x, y, z, r0, r1, h, mat, n = 28) => add(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z);
  const pipe = (points, r, mat, n = 40) =>
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 12), mat, 0, 0, 0);

  /* the street */
  const mid = (ROAD.x0 + ROAD.x1) / 2,
    len = ROAD.x1 - ROAD.x0,
    front = ROAD.z + ROAD.w / 2,
    back = ROAD.z - ROAD.w / 2,
    sideW = 4.8,
    sideX = [SIDE.x - sideW / 2, SIDE.x + sideW / 2];
  box(mid, 0.006, ROAD.z, len, 0.06, ROAD.w, asphalt);
  box(SIDE.x, 0.003, (SIDE.z1 + back) / 2, sideW, 0.06, back - SIDE.z1 + 0.2, asphalt);
  for (let x = ROAD.x0 + 6; x < ROAD.x1 - 1; x += 3.4) box(x, 0.0375, ROAD.z, 1.7, 0.004, 0.12, yellow);
  for (let z = back - 3; z > SIDE.z1; z -= 3.4) box(SIDE.x, 0.0345, z, 0.12, 0.004, 1.7, yellow);
  // Curb stones are laid one after another, with a joint between them.
  for (let x = ROAD.x0; x < ROAD.x1; x += 1.8) {
    soft(x + 0.9, 0.055, front + 0.09, 1.785, 0.19, 0.18, curb, 0.03);
    if (x > sideX[1]) soft(x + 0.9, 0.055, back - 0.09, 1.785, 0.19, 0.18, curb, 0.03);
  }
  for (let x = sideX[1]; x < ROAD.x1; x += 1.6) soft(x + 0.8, 0.066, back - 0.96, 1.585, 0.13, 1.56, walk, 0.012);
  // A crossing leads from the cabinet to the front door.
  for (let k = 0; k < 6; k++) box(66.6 + k * 0.62, 0.0385, ROAD.z, 0.34, 0.004, ROAD.w - 0.7, paint);
  // A drain in the gutter, and a cover over the fiber duct.
  for (let k = 0; k < 9; k++) box(63.2 + k * 0.075, 0.039, back + 0.2, 0.034, 0.012, 0.34, dark);
  cyl(62.6, 0.0375, ROAD.z + 1.1, 0.36, 0.36, 0.008, dark, 48);
  add(new THREE.TorusGeometry(0.33, 0.012, 8, 48).rotateX(Math.PI / 2), galvanized, 62.6, 0.042, ROAD.z + 1.1);
  // Posts and a rail close the road before the beach.
  for (const z of [-1.7, 0, 1.7]) cyl(ROAD.x1 - 0.1, 0.45, ROAD.z + z, 0.07, 0.07, 0.9, galvanized);
  for (const y of [0.45, 0.78]) soft(ROAD.x1 - 0.1, y, ROAD.z, 0.07, 0.16, 4.2, y > 0.5 ? yellow : paint);

  /* the office */
  const { x, z, w, d, h } = OFFICE,
    face = z + d / 2,
    left = x - w / 2,
    base = 3.4;
  // The lawn stops at the sidewalk.
  const lawnBack = z - d / 2 - 1,
    lawnFront = back - 1.75;
  box(x, 0.05, (lawnBack + lawnFront) / 2, w + 3.4, 0.11, lawnFront - lawnBack, lawn);
  soft(x - 2.75, 0.075, (face + lawnFront) / 2, 2.5, 0.12, lawnFront - face, walk);
  soft(x, 0.2, z, w + 0.5, 0.42, d + 0.5, stone, 0.03);
  // The ground floor is hollow behind its glass, so the equipment stands in a real room.
  box(x + 0.75, 1.85, z - 0.95, w - 1.7, 2.9, d - 2.1, room);
  box(x, 3.2, z, w - 0.1, 0.2, d - 0.1, room);
  const rack = (rx, rz, ry, k) => {
    const g = new THREE.PlaneGeometry(0.72, 2.3),
      uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setX(i, (12 + (k % 11) * 82 + uv.getX(i) * 66) / 1024);
    const [sx, sz] = [Math.sin(ry), Math.cos(ry)];
    soft(rx, 1.62, rz, ry ? 0.7 : 0.78, 2.4, ry ? 0.78 : 0.7, dark, 0.02);
    add(g, lit, rx + sx * 0.36, 1.62, rz + sz * 0.36, ry);
  };
  for (let k = 0; k < 10; k++) rack(x - 0.95 + k * 0.84, face - 0.95, 0, k);
  for (let k = 0; k < 3; k++) rack(x - 6.5 + k * 0.84, face - 0.95, 0, k + 5);
  for (let k = 0; k < 5; k++) rack(left + 0.95, z - 2.6 + k * 0.84, -Math.PI / 2, k + 3);
  for (let k = 0; k < 6; k++) soft(x - 6 + k * 2.4, 3.06, face - 0.42, 1.5, 0.05, 0.14, lamp);
  // Ground floor: stone piers with glass between them.
  const pane = (gx, gy, gz, gw, gh, ry = 0) => add(new THREE.PlaneGeometry(gw, gh), glass, gx, gy, gz, ry);
  for (const px of [left + 0.17, x - 4.12, x - 1.42, x + w / 2 - 0.17]) soft(px, 1.82, face - 0.13, 0.36, 2.9, 0.36, stone, 0.025);
  soft(left + 0.17, 1.82, z - d / 2 + 0.18, 0.36, 2.9, 0.36, stone, 0.025);
  box(x + w / 2 - 0.1, 1.82, z, 0.2, 2.9, d - 0.3, brick);
  pane(x + 3.1, 1.8, face - 0.05, 8.7, 2.6);
  pane(x - 5.75, 1.8, face - 0.05, 2.9, 2.6);
  pane(left + 0.05, 1.8, z, d - 0.6, 2.6, -Math.PI / 2);
  for (let k = 1; k < 6; k++) soft(x - 1.24 + k * 1.44, 1.8, face - 0.03, 0.065, 2.6, 0.1, dark, 0.008);
  for (let k = 1; k < 2; k++) soft(x - 7.2 + k * 1.46, 1.8, face - 0.03, 0.065, 2.6, 0.1, dark, 0.008);
  for (let k = 1; k < 5; k++) soft(left + 0.03, 1.8, z - 3.4 + k * 1.36, 0.1, 2.6, 0.065, dark, 0.008);
  for (const y of [0.5, 2.45, 3.1]) {
    soft(x + 3.1, y, face - 0.03, 8.7, 0.07, 0.1, dark, 0.008);
    soft(x - 5.75, y, face - 0.03, 2.9, 0.07, 0.1, dark, 0.008);
    soft(left + 0.03, y, z, 0.1, 0.07, d - 0.6, dark, 0.008);
  }
  // Upper floor: brick piers and bands around windows set deep in the wall.
  const wall = 0.3,
    sill = 4.22,
    top = 6.06;
  box(x, (base + h) / 2, z - 0.35, w - 1.4, h - base, d - 2, room);
  const run = (n, length, at) => {
    const bay = length / n,
      open = 1.12;
    at(length / 2, (base + sill) / 2, length, sill - base, 'band');
    at(length / 2, (top + h) / 2, length, h - top, 'band');
    for (let k = 0; k <= n; k++) {
      const a = k ? k * bay - (bay - open) / 2 : 0,
        b = k < n ? k * bay + (bay - open) / 2 : length;
      at((a + b) / 2, (sill + top) / 2, b - a, top - sill, 'pier');
      if (k < n) at(k * bay + bay / 2, (sill + top) / 2, open, top - sill, 'window', k);
    }
  };
  const windowAt = (wx, wz, ry, ww, k) => {
    const cy = (sill + top) / 2,
      hh = top - sill,
      out = ry ? [-1, 0] : [0, 1],
      put = (u, y, depth, a, b, c, mat, r) => soft(wx + (ry ? depth * out[0] : u), y, wz + (ry ? u : depth * out[1]), ry ? c : a, b, ry ? a : c, mat, r);
    pane(wx + out[0] * -0.12, cy, wz + out[1] * -0.12, ww, hh, ry);
    for (const s of [-1, 1]) {
      put(s * (ww / 2 - 0.03), cy, -0.1, 0.06, hh, 0.08, dark, 0.008);
      put(0, cy + s * (hh / 2 - 0.03), -0.1, ww, 0.06, 0.08, dark, 0.008);
    }
    put(0, cy + 0.16, -0.1, ww, 0.045, 0.06, dark, 0.008);
    put(0, sill - 0.04, 0.05, ww + 0.2, 0.1, 0.24, stone, 0.02);
    put(0, top + 0.1, 0.012, ww + 0.26, 0.2, 0.06, stone, 0.015);
    // Blinds are drawn to different heights.
    const drop = [0.5, 0.9, 0.3, 0.7, 1.2, 0.4][k % 6];
    for (let y = 0; y < drop; y += 0.055) put(0, top - 0.07 - y, -0.22, ww - 0.1, 0.01, 0.045, blind, 0.004);
  };
  run(8, w, (u, y, a, b, kind, k) => {
    if (kind === 'window') windowAt(left + u, face, 0, a, k);
    else box(left + u, y, face - wall / 2, a, b, wall, brick);
  });
  run(4, d - wall, (u, y, a, b, kind, k) => {
    const wz = z - d / 2 + u;
    if (kind === 'window') windowAt(left, wz, -Math.PI / 2, a, k + 2);
    else box(left + wall / 2, y, wz, wall, b, a, brick);
  });
  box(x + w / 2 - wall / 2, (base + h) / 2, z - wall / 2, wall, h - base, d - wall, brick);
  box(x, h / 2, z - d / 2 + 0.05, w, h, 0.1, brick);
  // Stone courses, a parapet and its metal capping.
  soft(x, 3.36, z, w + 0.24, 0.26, d + 0.24, stone, 0.03);
  soft(x, h + 0.06, z, w + 0.2, 0.2, d + 0.2, stone, 0.03);
  for (const [px, pz, pw, pd] of [[x, face - 0.12, w, 0.24], [x, z - d / 2 + 0.12, w, 0.24], [left + 0.12, z, 0.24, d], [x + w / 2 - 0.12, z, 0.24, d]]) {
    box(px, h + 0.42, pz, pw, 0.56, pd, brick);
    soft(px, h + 0.72, pz, pw + 0.12, 0.06, pd + 0.12, galvanized, 0.012);
  }
  box(x, h + 0.19, z, w - 0.2, 0.05, d - 0.2, roof);
  // Rain pipe at the corner.
  pipe([[x + w / 2 - 0.5, h + 0.1, face + 0.1], [x + w / 2 - 0.5, 5, face + 0.1], [x + w / 2 - 0.5, 2, face + 0.1], [x + w / 2 - 0.5, 0.45, face + 0.1], [x + w / 2 - 0.5, 0.33, face + 0.3]], 0.05, galvanized);
  for (const y of [1.2, 3, 4.8, 6.3]) add(new THREE.TorusGeometry(0.058, 0.014, 8, 20).rotateX(Math.PI / 2), dark, x + w / 2 - 0.5, y, face + 0.1);

  // The entrance: double glass doors under a canopy.
  const door = x - 2.77;
  box(door, 1.72, face - 0.5, 2.3, 2.7, 0.05, room);
  for (const side of [-1, 1]) {
    pane(door + side * 0.56, 1.5, face - 0.06, 1.02, 2.2);
    for (const e of [-1, 1]) {
      soft(door + side * 0.56 + e * 0.5, 1.52, face - 0.05, 0.075, 2.24, 0.07, dark, 0.01);
      soft(door + side * 0.56, 1.52 + e * 1.1, face - 0.05, 1.06, 0.09, 0.07, dark, 0.01);
    }
    pipe([[door + side * 0.13, 1.1, face - 0.01], [door + side * 0.13, 1.13, face + 0.07], [door + side * 0.13, 1.5, face + 0.08], [door + side * 0.13, 1.87, face + 0.07], [door + side * 0.13, 1.9, face - 0.01]], 0.017, metal, 30);
    cyl(door + side * 1.4, 1.52, face + 1.5, 0.05, 0.05, 2.9, metal);
    cyl(door + side * 1.4, 0.15, face + 1.5, 0.11, 0.12, 0.04, metal);
  }
  soft(door, 3.03, face + 0.86, 3.3, 0.16, 1.8, blue, 0.03);
  soft(door, 2.942, face + 0.86, 2.2, 0.02, 0.18, lamp, 0.008);
  // The globe badge says "internet" without another line of text.
  soft(x + 4.85, 5.15, face + 0.16, 2.3, 2.3, 0.22, dark, 0.05);
  add(new THREE.PlaneGeometry(2.08, 2.08), badge, x + 4.85, 5.15, face + 0.275);

  /* on the roof: a dish, a mast and cooling units */
  const reflector = new THREE.LatheGeometry(Array.from({ length: 22 }, (_, i) => new THREE.Vector2((i / 21) * 1.12, (i / 21) ** 2 * 0.36)), 72).rotateX(Math.PI / 2);
  const dish = new THREE.Group();
  dish.position.set(x - 4.6, h + 2, z + 0.6);
  dish.rotation.set(-0.55, -0.5, 0, 'YXZ');
  root.add(dish);
  const onDish = (geo, mat, ...at) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...at);
    dish.add(m);
  };
  onDish(reflector, std(0xe4e6e2, { side: THREE.DoubleSide, roughness: 0.42, metalness: 0.2, envMapIntensity: 0.7 }), 0, 0, 0);
  onDish(new THREE.TorusGeometry(1.12, 0.025, 10, 80), galvanized, 0, 0, 0.36);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5;
    onDish(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.27), new THREE.Vector3(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.98)), 2, 0.014, 8), metal, 0, 0, 0);
  }
  onDish(new THREE.CylinderGeometry(0.06, 0.1, 0.22, 24).rotateX(Math.PI / 2), dark, 0, 0, 0.98);
  cyl(x - 4.6, h + 1.05, z + 0.6, 0.085, 0.1, 1.75, galvanized);
  soft(x - 4.6, h + 0.27, z + 0.6, 0.9, 0.12, 0.9, stone);
  cyl(x + 6.1, h + 2.5, z - 1.2, 0.035, 0.06, 4.6, galvanized);
  for (let k = 0; k < 7; k++) cyl(x + 6.1, h + 2.4 + k * 0.34, z - 1.2, 0.009, 0.009, 0.7 - k * 0.05, metal, 8).rotation.z = Math.PI / 2;
  for (const dx of [-0.6, 2]) {
    soft(x + dx, h + 0.86, z - 0.7, 1.9, 1.02, 1.4, galvanized, 0.03);
    add(new THREE.TorusGeometry(0.5, 0.03, 10, 48).rotateX(Math.PI / 2), dark, x + dx, h + 1.39, z - 0.7);
    for (let k = 1; k < 7; k++) add(new THREE.TorusGeometry(k * 0.075, 0.006, 6, 36).rotateX(Math.PI / 2), dark, x + dx, h + 1.4, z - 0.7);
    for (let k = 0; k < 4; k++) box(x + dx, h + 1.385, z - 0.7, 0.86, 0.012, 0.1, dark, (k * Math.PI) / 4);
    for (let k = 0; k < 16; k++) box(x + dx, h + 0.5 + k * 0.048, z + 0.006, 1.68, 0.02, 0.02, dark);
  }

  /* street lights */
  for (const lx of [60.8, 78.6, 95]) {
    cyl(lx, 0.2, back - 0.5, 0.12, 0.15, 0.16, dark);
    for (let k = 0; k < 4; k++) cyl(lx + Math.cos(k * 1.57) * 0.15, 0.15, back - 0.5 + Math.sin(k * 1.57) * 0.15, 0.018, 0.018, 0.05, metal, 6);
    cyl(lx, 2.6, back - 0.5, 0.05, 0.085, 4.8, dark);
    pipe([[lx, 4.95, back - 0.5], [lx, 5.25, back - 0.44], [lx, 5.42, back - 0.1], [lx, 5.44, back + 0.6]], 0.04, dark);
    soft(lx, 5.43, back + 0.85, 0.26, 0.09, 0.66, dark, 0.04);
    soft(lx, 5.38, back + 0.87, 0.19, 0.02, 0.5, lamp, 0.008);
  }

  /* a service van. Its front points toward -x. */
  const van = new THREE.Group();
  van.position.set(75.4, 0.036, back + 1.2);
  root.add(van);
  const part = (geo, mat, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    van.add(m);
  };
  const white = new THREE.MeshPhysicalMaterial({ color: 0xeef0ee, roughness: 0.36, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75 }),
    tinted = std(0x4d6672, { roughness: 0.05, metalness: 0.92, envMapIntensity: 1 }),
    rubber = std(0x17191a, { roughness: 0.88 }),
    seam = std(0x5f6668, { roughness: 0.7 }),
    trim = std(0x202426, { roughness: 0.66 }),
    headlight = std(0xe9f1f5, { roughness: 0.08, metalness: 0.55, envMapIntensity: 1.3 }),
    red = std(0xa3161a, { roughness: 0.2, envMapIntensity: 1 });
  const wheels = [-1.62, 1.42];
  const side = new THREE.Shape();
  side.moveTo(2.46, 0.4);
  side.lineTo(2.46, 1.7);
  side.quadraticCurveTo(2.45, 2.2, 2.16, 2.23);
  side.lineTo(-0.62, 2.26);
  side.quadraticCurveTo(-0.95, 2.24, -1.12, 2.02);
  side.lineTo(-1.74, 1.24);
  side.quadraticCurveTo(-2.22, 1.13, -2.4, 0.98);
  side.quadraticCurveTo(-2.52, 0.84, -2.5, 0.4);
  for (const wx of wheels) {
    side.lineTo(wx - 0.44, 0.4);
    side.absarc(wx, 0.37, 0.44, Math.PI - 0.07, 0.07, true);
    side.lineTo(wx + 0.44, 0.4);
  }
  side.closePath();
  part(new THREE.ExtrudeGeometry(side, { depth: 1.66, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.11, bevelSegments: 6, curveSegments: 24 }), white, 0, 0, -0.83);
  part(new THREE.BoxGeometry(4.6, 0.5, 1.5), trim, 0, 0.55, 0);
  const slope = Math.atan2(2.02 - 1.24, 1.74 - 1.12);
  part(new RoundedBoxGeometry(0.88, 0.02, 1.6, 2, 0.009), tinted, -1.43 - 0.066, 1.63 + 0.052, 0, 0, 0, slope);
  for (const s of [-1, 1]) {
    const at = s * 0.942;
    const cab = new THREE.Shape([[-1.42, 1.3], [-0.98, 1.93], [-0.52, 1.97], [-0.5, 1.3]].map((p) => new THREE.Vector2(...p)));
    part(new THREE.ExtrudeGeometry(cab, { depth: 0.006, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.004, bevelSegments: 2 }), tinted, 0, 0, at - 0.003);
    // Door gaps, handles, a stripe, side rails, mirrors and lights.
    for (const [sx, y0, y1] of [[-0.42, 0.5, 2.1], [0.95, 0.5, 2.1]]) part(new THREE.BoxGeometry(0.012, y1 - y0, 0.004), seam, sx, (y0 + y1) / 2, at);
    part(new THREE.BoxGeometry(2.8, 0.018, 0.012), seam, 1, 1.38, at);
    for (const hx of [-0.62, -0.2]) part(new RoundedBoxGeometry(0.17, 0.035, 0.03, 2, 0.012), trim, hx, 1.18, at + s * 0.012);
    part(new THREE.BoxGeometry(3.3, 0.13, 0.005), blue, 0.7, 0.98, at);
    part(new RoundedBoxGeometry(2.1, 0.09, 0.05, 2, 0.02), trim, -0.1, 0.5, at);
    part(new RoundedBoxGeometry(0.1, 0.24, 0.18, 3, 0.04), trim, -1.36, 1.5, s * 1.08);
    part(new THREE.BoxGeometry(0.03, 0.03, 0.16), trim, -1.34, 1.42, s * 0.98);
    part(new RoundedBoxGeometry(0.2, 0.17, 0.36, 3, 0.05), headlight, -2.47, 0.88, s * 0.7, 0, 0, 0.12);
    part(new RoundedBoxGeometry(0.05, 0.42, 0.12, 2, 0.02), red, 2.51, 1.15, s * 0.8);
    for (const wx of wheels) {
      const z0 = s * 0.8;
      part(new THREE.TorusGeometry(0.275, 0.092, 18, 56).scale(1, 1, 1.25), rubber, wx, 0.367, z0);
      part(new THREE.CylinderGeometry(0.225, 0.225, 0.15, 44, 1, true).rotateX(Math.PI / 2), metal, wx, 0.367, z0);
      part(new THREE.CircleGeometry(0.22, 40), trim, wx, 0.367, z0 + s * 0.02, 0, s < 0 ? Math.PI : 0);
      part(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 28).rotateX(Math.PI / 2), metal, wx, 0.367, z0 + s * 0.07);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        part(new RoundedBoxGeometry(0.17, 0.034, 0.03, 1, 0.01), metal, wx + Math.cos(a) * 0.135, 0.367 + Math.sin(a) * 0.135, z0 + s * 0.055, 0, 0, a);
      }
    }
    part(new RoundedBoxGeometry(3.3, 0.05, 0.05, 2, 0.02), metal, 0.6, 2.42, s * 0.34);
    for (const px of [-0.5, 0.7, 1.8]) part(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), trim, px, 2.32, s * 0.66);
  }
  for (const px of [-0.5, 0.7, 1.8]) part(new RoundedBoxGeometry(0.05, 0.04, 1.5, 2, 0.015), trim, px, 2.39, 0);
  for (let k = 0; k < 11; k++) part(new THREE.CylinderGeometry(0.016, 0.016, 0.66, 10).rotateX(Math.PI / 2), metal, -0.95 + k * 0.31, 2.42, 0);
  part(new RoundedBoxGeometry(0.2, 0.24, 1.78, 4, 0.07), trim, -2.52, 0.48, 0);
  part(new RoundedBoxGeometry(0.16, 0.2, 1.78, 4, 0.06), trim, 2.5, 0.48, 0);
  for (let k = 0; k < 4; k++) part(new RoundedBoxGeometry(0.03, 0.028, 0.86, 2, 0.01), trim, -2.576 + k * 0.006, 0.68 + k * 0.055, 0);

  batch(root);
  for (const m of root.children) if (m.material.userData.meters) realScale(m.geometry, m.material.userData.meters);
  return root;
}
