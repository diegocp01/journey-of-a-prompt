// The accelerator boards in the open rack. The camera ends a few centimeters
// away, so the parts are modeled at real scale: solder pads, capacitors with
// silver ends, power inductors, stacked memory and a bare, iridescent die.
// Coarse parts are shared by every board; the two boards in shot add the rest.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './nature.js';
import { faceBevel } from './rigid-parts.js';
import { dieSurface } from './silicon.js';

// Board units are ten centimeters.
export const BOARD = { width: 3.16, height: 2.93, scale: 0.1 };
const { width: W, height: H } = BOARD;
const PX = 648; // texture pixels per board unit

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  draw(c.getContext('2d'), c.width, c.height);
  return c;
}
function toMap(c, color = true) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

/* Signal lanes fan from both edges of the board, then bend in toward the package. */
function lanes() {
  const list = [];
  for (const side of [-1, 1])
    for (let bundle = 0; bundle < 7; bundle++) {
      const outer = -1.16 + bundle * 0.4,
        inner = -0.56 + bundle * 0.205;
      for (let i = 0; i < 12; i++) {
        const o = outer + i * 0.0225,
          n = inner + i * 0.0145,
          bend = 1.27 - Math.abs(o - n) * 0.5 - (o > n ? i : 11 - i) * 0.008;
        list.push([
          [side * 1.56, o],
          [side * bend, o],
          [side * (bend - Math.abs(o - n)), n],
          [side * 0.8, n],
        ]);
      }
    }
  return list;
}

function boardArt() {
  const x = (v) => (v + W / 2) * PX,
    y = (v) => (H / 2 - v) * PX;
  const routes = lanes();
  const trace = (g, color, width) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.beginPath();
    for (const r of routes) r.forEach(([a, b], i) => (i ? g.lineTo(x(a), y(b)) : g.moveTo(x(a), y(b))));
    g.stroke();
  };
  const rand = rng(2024),
    vias = Array.from({ length: 1500 }, () => [(rand() - 0.5) * W * 0.97, (rand() - 0.5) * H * 0.97]),
    fingers = Array.from({ length: 74 }, (_, i) => -1.16 + i * 0.0318);
  const color = canvas(W * PX, H * PX, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#10231f');
    base.addColorStop(0.5, '#0c1b1b');
    base.addColorStop(1, '#0a1519');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // The woven glass inside the board shows faintly through the solder mask.
    g.globalAlpha = 0.05;
    for (let i = 0; i < w; i += 7) {
      g.fillStyle = i % 2 ? '#7fb6a4' : '#000';
      g.fillRect(i, 0, 2, h);
      g.fillRect(0, i, w, 2);
    }
    g.globalAlpha = 1;
    trace(g, '#1f4038', 6.4);
    trace(g, '#2c5a4d', 3.2);
    for (const [a, b] of vias) {
      g.fillStyle = '#a98a4d';
      g.beginPath();
      g.arc(x(a), y(b), 4.6, 0, 7);
      g.fill();
      g.fillStyle = '#0a0f10';
      g.beginPath();
      g.arc(x(a), y(b), 2, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#c9b06a';
    g.lineWidth = 5;
    g.strokeRect(16, 16, w - 32, h - 32);
    for (const f of fingers) {
      const gold = g.createLinearGradient(0, y(-1.33), 0, y(-1.46));
      gold.addColorStop(0, '#f1d48a');
      gold.addColorStop(1, '#b98a3c');
      g.fillStyle = gold;
      g.fillRect(x(f), y(-1.33), 13, 0.125 * PX);
    }
    // Tiny white part numbers, as printed on a real board.
    g.fillStyle = 'rgba(226,236,230,.78)';
    g.font = '600 17px ui-monospace,Menlo,monospace';
    for (let i = 0; i < 90; i++) {
      const a = (rand() - 0.5) * W * 0.9,
        b = (rand() - 0.5) * H * 0.86;
      if (Math.abs(a) < 0.95 && Math.abs(b) < 0.85) continue;
      g.fillText('CRUL'[i % 4] + (100 + Math.floor(rand() * 899)), x(a), y(b));
    }
  });
  const half = (draw) => canvas((W * PX) / 2, (H * PX) / 2, (g) => (g.scale(0.5, 0.5), draw(g)));
  const height = half((g) => {
    g.fillStyle = '#777';
    g.fillRect(0, 0, W * PX, H * PX);
    trace(g, '#b4b4b4', 6);
    for (const [a, b] of vias) {
      g.fillStyle = '#e8e8e8';
      g.beginPath();
      g.arc(x(a), y(b), 5, 0, 7);
      g.fill();
    }
  });
  const light = half((g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W * PX, H * PX);
    trace(g, '#fff', 3.6);
  });
  return { map: toMap(color), bumpMap: toMap(height, false), emissiveMap: toMap(light) };
}

const label = (w, h, lines, ink = 'rgba(205,214,220,.72)', base = '#15191d') =>
  toMap(
    canvas(w, h, (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const rand = rng(w + h);
      for (let i = 0; i < w * h * 0.12; i++) {
        g.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '0,0,0'},.045)`;
        g.fillRect(rand() * w, rand() * h, 1.6, 1.6);
      }
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      lines.forEach(([text, size], i) => {
        g.font = `650 ${size}px ui-monospace,Menlo,monospace`;
        g.fillText(text, w / 2, (h * (i + 1)) / (lines.length + 1));
      });
    }),
  );

function frameShape(w, h, r) {
  const s = new THREE.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/* places: [{x, y, z, hero}]. Returns the glowing dies, in the same order. */
export function createGpuBoards(parent, places, envMap) {
  const star = places.find((p) => p.hero);
  const signal = { time: { value: 0 }, work: { value: 0 } };
  const mat = (color, roughness, metalness, o = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap, envMapIntensity: 0.62, ...o });
  const art = boardArt();
  const pcb = mat(0xffffff, 0.42, 0.18, { ...art, bumpScale: 1.4, emissive: 0xffb23e, emissiveIntensity: 2.6 });
  // Gold light runs in along the left lanes and out along the right ones.
  pcb.onBeforeCompile = (shader) => {
    shader.uniforms.time = signal.time;
    shader.uniforms.work = signal.work;
    // Only the board in the lesson is at work.
    shader.uniforms.star = { value: new THREE.Vector2(star.x, star.y) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 star;\nvarying float inUse;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ninUse = step(distance(instanceMatrix[3].xy,star),.05);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float time, work;\nvarying float inUse;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float lane = floor(vEmissiveMapUv.y*170.);
        float jitter = fract(sin(lane*91.7)*437.5);
        float run = fract(vEmissiveMapUv.x*1.9-time*.42+jitter*.55);
        totalEmissiveRadiance *= inUse*work*(.05+pow(run,7.)*1.6);`,
      );
  };
  const M = {
    pcb,
    edge: mat(0x6f7f55, 0.7, 0.05),
    organic: mat(0x2f5a45, 0.5, 0.12),
    interposer: mat(0x20262d, 0.16, 0.85),
    nickel: mat(0xd8d2c4, 0.24, 1),
    memory: mat(0xffffff, 0.27, 0.45, { map: label(256, 288, [['HBM', 46], ['24GB', 32]]) }),
    layers: mat(0x59636c, 0.35, 0.7),
    ferrite: mat(0xffffff, 0.62, 0.25, { map: label(192, 192, [['R15', 62]], 'rgba(224,226,222,.8)', '#34383b') }),
    black: mat(0x14171a, 0.46, 0.15),
    solder: mat(0xcfd6da, 0.24, 0.95),
    gold: mat(0xe9bd63, 0.26, 1),
    can: mat(0xc8ced2, 0.28, 0.95),
  };

  const coarse = new Map(),
    fine = new Map();
  const put = (set, geometry, material, x, y, z, rx = 0, rz = 0) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z));
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
    if (!set.has(material)) set.set(material, []);
    set.get(material).push(g);
  };
  const round = (w, h, d, r, n = 2) => new RoundedBoxGeometry(w, h, d, n, r);

  /* the board and its package */
  put(coarse, new THREE.BoxGeometry(W, H, 0.1), M.edge, 0, 0, -0.051);
  put(coarse, new THREE.PlaneGeometry(W, H), M.pcb, 0, 0, 0.001);
  put(coarse, round(1.75, 1.5, 0.07, 0.02), M.organic, 0, 0, 0.034);
  put(coarse, round(1.4, 1.1, 0.024, 0.006), M.interposer, 0, 0, 0.08);
  const ring = frameShape(1.76, 1.51, 0.07);
  ring.holes.push(new THREE.Path(frameShape(1.57, 1.32, 0.05).getPoints(8)));
  put(
    coarse,
    new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 8 }),
    M.nickel, 0, 0, 0.074,
  );
  /* memory: stacks of thinned chips beside the processor */
  for (const side of [-1, 1])
    for (const y of [-0.34, 0, 0.34]) {
      put(coarse, round(0.27, 0.3, 0.075, 0.008), M.memory, side * 0.52, y, 0.13);
      for (let k = 0; k < 6; k++) put(fine, new THREE.BoxGeometry(0.274, 0.304, 0.0032), M.layers, side * 0.52, y, 0.1 + k * 0.0105);
    }
  /* power delivery */
  const coils = [];
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) coils.push([side * 1.075, -0.86 + i * 0.246]);
  for (let i = 0; i < 9; i++) coils.push([-0.88 + i * 0.22, 1.18]);
  for (const [x, y] of coils) {
    put(coarse, round(0.186, 0.196, 0.13, 0.018), M.ferrite, x, y, 0.074);
    for (const s of [-1, 1]) put(fine, new THREE.BoxGeometry(0.12, 0.018, 0.05), M.solder, x, y + s * 0.102, 0.026);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = side * 1.32,
        y = -0.92 + i * 0.226;
      put(coarse, round(0.14, 0.15, 0.036, 0.006), M.black, x, y, 0.02);
      for (let k = 0; k < 5; k++)
        for (const s of [-1, 1]) put(fine, new THREE.BoxGeometry(0.03, 0.013, 0.01), M.solder, x + s * 0.079, y - 0.056 + k * 0.028, 0.008);
      put(fine, new THREE.CylinderGeometry(0.009, 0.009, 0.002, 12), M.solder, x - 0.048, y + 0.052, 0.039, Math.PI / 2);
    }
  for (let i = 0; i < 12; i++) {
    const x = -0.94 + i * 0.171;
    put(coarse, new THREE.CylinderGeometry(0.062, 0.066, 0.17, 28), M.can, x, -1.12, 0.09, Math.PI / 2);
    put(fine, new THREE.CylinderGeometry(0.069, 0.069, 0.022, 28), M.black, x, -1.12, 0.012, Math.PI / 2);
    put(fine, new THREE.CircleGeometry(0.057, 24, 0.5, 2.2), M.black, x, -1.12, 0.1765);
  }
  /* mounting screws: a washer, a head and its hex socket */
  for (const x of [-1.44, 1.44])
    for (const y of [-1.24, 1.3]) {
      put(coarse, new THREE.CylinderGeometry(0.088, 0.088, 0.02, 30), M.solder, x, y, 0.011, Math.PI / 2);
      put(coarse, new THREE.CylinderGeometry(0.054, 0.062, 0.05, 30), M.nickel, x, y, 0.045, Math.PI / 2);
      put(fine, new THREE.CylinderGeometry(0.03, 0.03, 0.003, 6), M.black, x, y, 0.0705, Math.PI / 2);
    }
  /* a high-speed connector along the lower edge */
  put(coarse, round(2.42, 0.1, 0.12, 0.014), M.black, 0, -1.285, 0.06);
  for (let i = 0; i < 74; i++) put(fine, new THREE.BoxGeometry(0.013, 0.05, 0.02), M.gold, -1.153 + i * 0.0318, -1.335, 0.03);

  /* hundreds of ceramic capacitors and resistors, each a body with two metal ends */
  const rand = rng(515),
    caps = [];
  const row = (x0, y0, x1, y1, n, turn, z, size = 1) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      if (rand() < 0.05) continue;
      caps.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, turn, size * (0.92 + rand() * 0.16), rand()]);
    }
  };
  for (const s of [-1, 1]) {
    for (const k of [0, 1]) row(-0.7, s * (0.588 + k * 0.042), 0.7, s * (0.588 + k * 0.042), 36, Math.PI / 2, 0.071, 0.62);
    row(s * 0.745, -0.5, s * 0.745, 0.5, 26, 0, 0.071, 0.62);
    for (const k of [0, 1, 2]) row(-0.84, s * (0.83 + k * 0.058), 0.84, s * (0.83 + k * 0.058), 32, Math.PI / 2, 0, 0.85);
    for (const k of [0, 1]) row(s * (0.92 + k * 0.032), -0.7, s * (0.92 + k * 0.032), 0.7, 34, 0, 0, 0.55);
    row(s * 1.215, -0.9, s * 1.215, 0.92, 30, 0, 0, 0.8);
    row(s * 1.45, -1.0, s * 1.45, 1.1, 32, 0, 0, 1.05);
  }
  row(-1.3, 1.34, 1.3, 1.34, 46, Math.PI / 2, 0, 0.95);
  row(-1.3, 1.4, 1.3, 1.4, 46, Math.PI / 2, 0, 0.8);
  const part = (w, h, d, x, tone) => {
    const g = faceBevel(w, h, d, .0028).translate(x, 0, d / 2);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(tone), 3));
    return g;
  };
  // Bodies take each instance's tint; the plated ends are made bright enough to stay silver.
  const capGeometry = mergeGeometries([part(0.026, 0.024, 0.022, 0, 1), part(0.0095, 0.0255, 0.0235, -0.0165, 2.1), part(0.0095, 0.0255, 0.0235, 0.0165, 2.1)]);
  const capMaterial = mat(0xffffff, 0.38, 0.35, { vertexColors: true });

  const merged = (set) =>
    [...set].map(([material, list]) => {
      const g = mergeGeometries(list);
      list.forEach((x) => x.dispose());
      return [g, material];
    });
  const shared = merged(coarse),
    extra = merged(fine);

  const pose = new THREE.Object3D(),
    matrices = places.map((p) => {
      pose.position.set(p.x, p.y, p.z);
      pose.rotation.set(0, Math.PI, 0);
      pose.scale.setScalar(BOARD.scale);
      pose.updateMatrix();
      return pose.matrix.clone();
    });
  const instance = (geometry, material, list, shadows) => {
    const m = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = shadows;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    parent.add(m);
    return m;
  };
  for (const [g, m] of shared) instance(g, m, matrices, true);
  const heroes = matrices.filter((_, i) => places[i].hero);
  for (const [g, m] of extra) instance(g, m, heroes, true);
  const small = heroes.flatMap((board) =>
    caps.map(([x, y, z, turn, size]) => {
      pose.position.set(x, y, z);
      pose.rotation.set(0, 0, turn);
      pose.scale.setScalar(size * 1.25);
      pose.updateMatrix();
      return board.clone().multiply(pose.matrix);
    }),
  );
  const ceramics = instance(capGeometry, capMaterial, small, true);
  const tan = new THREE.Color(0x8d6a48),
    gray = new THREE.Color(0x3b3f45);
  small.forEach((_, i) => ceramics.setColorAt(i, caps[i % caps.length][5] < 0.8 ? tan : gray));

  /* the die: polished silicon over thousands of blocks that light as they work */
  const dieMap = toMap(dieSurface()),
    dieGeometry = new THREE.PlaneGeometry(0.66, 0.88),
    dieBody = round(0.67, 0.89, 0.052, 0.006);
  const chips = places.map((p, i) => {
    const material = new THREE.MeshPhysicalMaterial({
      map: dieMap, roughness: 0.2, metalness: 0.72, envMap, envMapIntensity: 0.85,
      iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [240, 430],
      clearcoat: 0.8, clearcoatRoughness: 0.08,
      emissive: 0xffa63a, emissiveMap: dieMap, emissiveIntensity: 0,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = signal.time;
      shader.uniforms.work = p === star ? signal.work : { value: 0 };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform float time, work;
          float spark(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 block = floor(vEmissiveMapUv*vec2(36.,48.));
          float phase = spark(block), beat = time*(1.6+phase*2.2)+phase*9.;
          float on = step(.52,spark(block+floor(beat)))*(1.-fract(beat)*.75);
          totalEmissiveRadiance *= mix(.45, .12+on*3.4, work);`);
    };
    const chip = new THREE.Mesh(dieGeometry, material);
    chip.position.set(p.x, p.y, p.z - 0.147 * BOARD.scale);
    chip.rotation.y = Math.PI;
    chip.scale.setScalar(BOARD.scale);
    parent.add(chip);
    return chip;
  });
  instance(dieBody.translate(0, 0, 0.119), M.interposer, matrices, true);
  return {
    chips,
    // The work rate fades up only when the lesson brings the board into view.
    tick(time, work) {
      signal.time.value = time;
      signal.work.value = work;
    },
  };
}
