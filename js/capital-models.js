// "Capital" can mean a city or money, so both meanings stand behind the words:
// Paris around a wrought-iron Eiffel Tower, and stacks of struck gold coins.
// When attention finds France, Paris is lit and the coins sink away.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './nature.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const TOP = 3.8, // the height of the table tops, just clear of the word tiles
  HIDDEN = -7.4;

function painted(w, h, draw, color = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

export function createCapitalModels(parent, { envMap, font }) {
  const metal = (color, roughness, metalness, o = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap, envMapIntensity: 0.6, ...o });
  const pose = new THREE.Object3D();
  function copies(into, geometry, material, items) {
    const m = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    into.add(m);
    return m;
  }
  const at = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    return pose.matrix.clone();
  };

  /* ---------- a round table on a turned column that reaches the ground ---------- */
  const stone = metal(0x1c222d, 0.22, 0.35),
    brass = metal(0xe3ae52, 0.22, 1);
  const table = new THREE.LatheGeometry(
    [[0, -0.02], [1.2, -0.02], [1.235, -0.045], [1.24, -0.075], [1.24, -0.5], [1.22, -0.53], [0.62, -0.6], [0.34, -0.78], [0.24, -1.1], [0.22, -3.1], [0.34, -3.5], [0.62, -3.62], [0.62, -7]].reverse().map((p) => new THREE.Vector2(...p)), 96);
  const band = new THREE.TorusGeometry(1.243, 0.016, 10, 128).rotateX(Math.PI / 2);
  function stand(name) {
    const g = new THREE.Group();
    g.name = name;
    const body = new THREE.Mesh(table, stone);
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    for (const y of [-0.075, -0.5]) {
      const ring = new THREE.Mesh(band, brass);
      ring.position.y = y;
      g.add(ring);
    }
    parent.add(g);
    return g;
  }

  /* ---------- Paris ---------- */
  const city = stand('Paris'),
    glow = { value: 0 },
    clock = { value: 0 };
  {
    const H = 2.25,
      beams = [];
    const beam = (a, b, r) => {
      const d = b.clone().sub(a);
      pose.position.copy(a).addScaledVector(d, 0.5);
      pose.quaternion.setFromUnitVectors(UP, d.clone().normalize());
      pose.scale.set(r, d.length(), r);
      pose.updateMatrix();
      beams.push(pose.matrix.clone());
    };
    // Outer half-width and leg width at each height, from the real tower's proportions.
    const table2 = [[0, 0.19, 0.076], [0.172, 0.107, 0.052], [0.348, 0.058, 0.04], [0.55, 0.029, 0.029], [0.84, 0.0135, 0.0135], [0.9, 0.011, 0.011]];
    const profile = (h, k) => {
      let i = 1;
      while (i < table2.length - 1 && h > table2[i][0]) i++;
      const a = table2[i - 1], b = table2[i], t = (h - a[0]) / (b[0] - a[0]);
      // A slight sag gives the legs their famous curve.
      return THREE.MathUtils.lerp(a[k], b[k], t) - (k === 1 ? 0.011 * (1 - h) * Math.sin(Math.PI * t) : 0);
    };
    const column = (h0, h1, n, corner) => {
      let last;
      for (let i = 0; i <= n; i++) {
        const h = h0 + ((h1 - h0) * i) / n,
          ring = corner(h).map(([x, z]) => V(x * H, h * H, z * H));
        if (last) for (let k = 0; k < 4; k++) {
          const m = (k + 1) % 4;
          beam(last[k], ring[k], 0.0115);
          beam(last[k], ring[m], 0.0052);
          beam(last[m], ring[k], 0.0052);
          beam(ring[k], ring[m], 0.006);
        }
        last = ring;
      }
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      column(0, 0.348, 17, (h) => {
        const o = profile(h, 1), i = o - profile(h, 2);
        return [[sx * o, sz * o], [sx * i, sz * o], [sx * i, sz * i], [sx * o, sz * i]];
      });
    column(0.348, 0.84, 34, (h) => {
      const o = profile(h, 1);
      return [[-o, -o], [o, -o], [o, o], [-o, o]];
    });
    // The great arches under the first floor: two rims with spokes between them.
    for (const turn of [0, 1, 2, 3]) {
      let last;
      for (let i = 0; i <= 26; i++) {
        const a = (Math.PI * i) / 26, points = [0.107, 0.12].map((r) => {
          const x = -Math.cos(a) * r, y = 0.03 + Math.sin(a) * r * 1.02, z = profile(Math.max(y, 0), 1) - 0.004;
          return V(x * H, y * H, z * H).applyAxisAngle(UP, (turn * Math.PI) / 2);
        });
        beam(points[0], points[1], 0.004);
        if (last) {
          beam(last[0], points[0], 0.0075);
          beam(last[1], points[1], 0.0075);
          beam(last[0], points[1], 0.0035);
        }
        last = points;
      }
    }
    const iron = metal(0x8a6542, 0.42, 0.72);
    // At night the real tower glows gold and sparkles.
    iron.onBeforeCompile = (shader) => {
      shader.uniforms.glow = glow;
      shader.uniforms.clock = clock;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float id;\nvarying float up;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          id = 0.; up = 0.;
          #ifdef USE_INSTANCING
            id = fract(sin(dot(instanceMatrix[3].xyz,vec3(127.1,311.7,74.7)))*4375.5); up = instanceMatrix[3].y;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float glow, clock;\nvarying float id;\nvarying float up;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float flash = pow(max(0.,sin(clock*(1.6+id*3.)+id*80.)),40.)*step(.72,fract(id*37.));
          totalEmissiveRadiance += vec3(1.,.56,.17)*(.14+glow*(.5+up*.12)) + vec3(1.,.86,.6)*flash*(.8+glow*3.);`);
    };
    copies(city, new THREE.BoxGeometry(1, 1, 1), iron, beams);
    // Floors with a rail around each, the top cabin and the mast.
    const solid = [], slab = (y, w, t) => solid.push(new RoundedBoxGeometry(w * H, t * H, w * H, 2, 0.004).translate(0, y * H, 0));
    slab(0.176, 0.246, 0.012); slab(0.19, 0.226, 0.014); slab(0.35, 0.138, 0.01); slab(0.361, 0.12, 0.012); slab(0.842, 0.042, 0.008); slab(0.853, 0.03, 0.016); slab(0.87, 0.02, 0.018);
    solid.push(new THREE.CylinderGeometry(0.004, 0.011, 0.14 * H, 12).toNonIndexed().translate(0, 0.945 * H, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(new RoundedBoxGeometry(0.2, 0.05, 0.2, 2, 0.01).translate(sx * 0.152 * H, 0.022, sz * 0.152 * H));
    const deck = new THREE.Mesh(mergeGeometries(solid), iron);
    deck.castShadow = true;
    city.add(deck);

    /* lawns and paths */
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 96).rotateX(-Math.PI / 2),
      metal(0xffffff, 0.92, 0, {
        map: painted(1024, 1024, (g, w) => {
          const r = rng(5), u = w / 2.4;
          g.fillStyle = '#b9ab90'; g.fillRect(0, 0, w, w);
          g.translate(w / 2, w / 2);
          g.fillStyle = '#51763b';
          for (const s of [-1, 1]) { g.fillRect(-0.13 * u, s > 0 ? 0.52 * u : -1.2 * u, 0.26 * u, 0.68 * u); g.fillRect(s > 0 ? 0.5 * u : -1.2 * u, -0.1 * u, 0.7 * u, 0.2 * u); }
          for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,246,220,.07)' : 'rgba(30,26,18,.08)'; g.fillRect((r() - 0.5) * w, (r() - 0.5) * w, 2.4, 2.4); }
        }),
      }),
    );
    ground.position.y = -0.012;
    ground.receiveShadow = true;
    city.add(ground);

    /* Haussmann blocks: limestone fronts, balconies and zinc mansard roofs */
    const r = rng(14), W = 512, front = (glowing) => (g, w, h) => {
      const q = rng(9);
      g.fillStyle = glowing ? '#000' : '#d8c9a8'; g.fillRect(0, 0, w, h);
      if (!glowing) for (let y = 0; y < h; y += 9) { g.fillStyle = `rgba(96,78,50,${0.05 + q() * 0.07})`; g.fillRect(0, y, w, 1.5); }
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
        const x = 16 + i * 55, y = 24 + row * 70, warm = q() < 0.45, tall = row === 4 ? 46 : 42;
        if (glowing) { g.fillStyle = warm ? '#ffc56e' : '#000'; g.fillRect(x + 4, y + 4, 21, tall - 7); continue; }
        g.fillStyle = '#efe3c6'; g.fillRect(x - 5, y - 6, 39, tall + 9);
        g.fillStyle = 'rgba(70,54,32,.42)'; g.fillRect(x - 5, y + tall + 2, 39, 3);
        g.fillStyle = warm ? '#c99a55' : '#35424f'; g.fillRect(x, y, 29, tall);
        g.fillStyle = '#efe9d8'; g.fillRect(x + 13, y, 3, tall); g.fillRect(x, y + tall * 0.4, 29, 2);
        if (row === 1 || row === 3) { g.strokeStyle = '#23262b'; g.lineWidth = 2; g.strokeRect(x - 7, y + tall - 14, 43, 14); for (let k = 0; k < 9; k++) g.fillStyle = '#23262b', g.fillRect(x - 6 + k * 5, y + tall - 14, 1.6, 14); }
      }
      if (!glowing) for (const y of [84, 226]) { g.fillStyle = '#bba981'; g.fillRect(0, y + 6, w, 5); }
    };
    const walls = metal(0xffffff, 0.82, 0.02, { map: painted(W, 384, front(false)), emissive: 0xffffff, emissiveMap: painted(W, 384, front(true)), emissiveIntensity: 1.1, envMapIntensity: 0.3 });
    const zinc = metal(0x6f7d89, 0.42, 0.55), chimney = metal(0xa65b3c, 0.8, 0), roof = new THREE.CylinderGeometry(0.6, 0.7071, 1, 4, 1).rotateY(Math.PI / 4);
    const wallItems = [], roofItems = [], stacks = [], crowns = [];
    for (let ring = 0; ring < 2; ring++) {
      const n = ring ? 24 : 15, radius = ring ? 1.06 : 0.8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.1, x = Math.sin(a) * radius, z = Math.cos(a) * radius;
        if (Math.min(Math.abs(x), Math.abs(z)) < 0.21) continue; // keep the long lawns open
        const h = 0.17 + r() * 0.05, w = 0.225, d = 0.15;
        wallItems.push(at(x, h / 2 - 0.012, z, w, h, d, a));
        roofItems.push(at(x, h + 0.02, z, w * 1.03, 0.065, d * 1.03, a));
        for (let k = 0; k < 3; k++) stacks.push(at(x + Math.cos(a) * (k - 1) * 0.08, h + 0.062, z - Math.sin(a) * (k - 1) * 0.08, 0.018, 0.045, 0.012, a));
      }
    }
    copies(city, new THREE.BoxGeometry(1, 1, 1), walls, wallItems);
    copies(city, roof, zinc, roofItems);
    copies(city, new THREE.BoxGeometry(1, 1, 1), chimney, stacks);
    // Trees along the lawns: small, uneven crowns rather than smooth balls.
    const crown = new THREE.IcosahedronGeometry(1, 3), p = crown.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 7.1 + 1) * Math.sin(v.y * 8.3) * Math.sin(v.z * 7.7 + 2) + 0.5 * Math.sin(v.x * 17) * Math.sin(v.y * 19 + 1) * Math.sin(v.z * 18);
      v.multiplyScalar(1 + n * 0.24);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    crown.computeVertexNormals();
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 8; i++) {
      const far = 0.52 + i * 0.082, near = 0.165 + (r() - 0.5) * 0.012, size = 0.036 + r() * 0.012;
      crowns.push(at(s * near, 0.05, t * far, size, size * 1.15, size, r() * 6), at(t * far, 0.05, s * near, size, size * 1.15, size, r() * 6));
    }
    copies(city, crown, metal(0x3d6130, 0.9, 0, { envMapIntensity: 0.25 }), crowns);
  }

  /* ---------- money ---------- */
  const money = stand('Coins');
  {
    const face = (relief) => (g, w) => {
      const c = w / 2, ink = relief ? '#fff' : '#ffe2a0';
      g.fillStyle = relief ? '#6a6a6a' : '#e0a845'; g.fillRect(0, 0, w, w);
      if (!relief) { const r = rng(3); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,240,190' : '96,60,12'},.09)`; g.beginPath(); const x = r() * w, y = r() * w; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); } }
      g.strokeStyle = ink; g.lineWidth = w * 0.045; g.beginPath(); g.arc(c, c, w * 0.465, 0, 7); g.stroke();
      g.fillStyle = ink;
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * w * 0.405, c + Math.sin(a) * w * 0.405, w * 0.0085, 0, 7); g.fill(); }
      g.lineWidth = w * 0.01; g.beginPath(); g.arc(c, c, w * 0.365, 0, 7); g.stroke();
      g.font = `800 ${w * 0.56}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', c, c + w * 0.025);
    };
    const gold = { roughness: 0.24, metalness: 1, envMap, envMapIntensity: 0.95, emissive: 0x7a4300, emissiveIntensity: 0.22 };
    const facing = new THREE.MeshStandardMaterial({ ...gold, map: painted(512, 512, face(false)), bumpMap: painted(512, 512, face(true), false), bumpScale: 5 });
    // Turn the bevel in profile. The 90 fine grooves are smaller than
    // a pixel on most stacks, so filter them in a mipmapped strip.
    const milling = painted(720, 16, (g, w, h) => {
      for (let i = 0; i < w; i += 8) {
        for (const [offset, width, color] of [[0, 3, '#ffe299'], [3, 3, '#e5ab48'], [6, 2, '#986329']]) {
          g.fillStyle = color;
          g.fillRect(i + offset, 0, width, h);
        }
      }
    });
    const edge = new THREE.MeshStandardMaterial({ ...gold, map: milling });
    const rim = new THREE.LatheGeometry([
      new THREE.Vector2(.331, -.031), new THREE.Vector2(.338, -.025),
      new THREE.Vector2(.338, .025), new THREE.Vector2(.331, .031),
    ], 48);
    const disc = new THREE.CircleGeometry(0.331, 64).rotateX(-Math.PI / 2).translate(0, 0.0315, 0);
    const r = rng(88), coins = [];
    const pile = (x, z, n) => { for (let i = 0; i < n; i++) coins.push(at(x + (r() - 0.5) * 0.03, 0.012 + i * 0.0635, z + (r() - 0.5) * 0.03, 1, 1, 1, r() * 6)); };
    pile(-0.02, -0.42, 27); pile(-0.66, -0.2, 19); pile(0.68, -0.2, 14); pile(-0.36, 0.38, 9); pile(0.36, 0.42, 5);
    // One coin leans on the front stack, so its face can be read.
    coins.push(at(0.36, 0.63, 0.45, 1, 1, 1, 0.12, 1.24), at(0.86, 0.02, 0.52, 1, 1, 1, 1.2), at(-0.86, 0.02, 0.46, 1, 1, 1, 0.3), at(0.02, 0.02, 0.9, 1, 1, 1, -0.25));
    copies(money, rim, edge, coins);
    copies(money, disc, facing, coins);
  }

  /* light that finds Paris once France is connected to "capital" */
  const lamp = new THREE.SpotLight(0xffc06a, 0, 12, 0.5, 0.9, 2);
  parent.add(lamp, lamp.target);
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: { glow }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 at; varying vec3 n; varying vec3 eye; void main(){ at=uv; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); eye=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform float glow; varying vec2 at; varying vec3 n; varying vec3 eye; void main(){ float side=pow(abs(dot(n,eye)),2.4); gl_FragColor=vec4(1.,.71,.32,1.)*glow*side*.2*smoothstep(0.,.25,at.y)*smoothstep(1.,.35,at.y); }',
  });
  const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 1.3, 5.4, 64, 1, true).translate(0, 2.7, 0), beamMaterial);
  city.add(beamCone);

  const labels = [];
  const wanted = { city: 0, money: 0, glow: 0 }, now = { city: 0, money: 0 };
  const place = () => {
    for (const [g, k] of [[city, 'city'], [money, 'money']]) {
      g.visible = now[k] > 0.004;
      g.position.y = THREE.MathUtils.lerp(HIDDEN, TOP, now[k]);
    }
    lamp.intensity = 90 * glow.value;
  };
  place();
  return {
    setLabels(names) {
      // Lettering set into the front of each table.
      for (const label of labels) { label.parent.remove(label); label.geometry.dispose(); label.material.map.dispose(); label.material.dispose(); }
      labels.length = 0;
      [city, money].forEach((g, i) => {
        const map = painted(768, 192, (c, w, h) => {
          c.fillStyle = '#fff3d6'; c.font = `760 142px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(names[i], w / 2, h / 2 + 6, w * 0.96);
        });
        const angle = 1.6 / 1.246;
        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(1.246, 1.246, 0.4, 48, 1, true, -angle / 2, angle),
          new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
        label.position.y = -0.287;
        g.add(label);
        labels.push(label);
      });
    },
    layout(compact) {
      const size = compact ? 1.2 : 1.12, x = compact ? 2.45 : 3.65;
      city.position.x = -x;
      money.position.x = x;
      city.position.z = money.position.z = -2.3;
      city.scale.setScalar(size);
      money.scale.setScalar(size);
      city.rotation.y = 0.12;
      lamp.position.set(-x, TOP + 6, 1);
      lamp.target.position.set(-x, TOP + 0.6, -2.3);
    },
    show(which, snap) {
      Object.assign(wanted, { city: 0, money: 0, glow: 0 }, which);
      if (snap) { now.city = wanted.city; now.money = wanted.money; glow.value = wanted.glow; place(); }
    },
    tick(t, dt) {
      clock.value = t;
      const k = 1 - Math.exp(-dt * 3.6);
      for (const key of ['city', 'money']) now[key] = Math.abs(wanted[key] - now[key]) < 0.0005 ? wanted[key] : THREE.MathUtils.lerp(now[key], wanted[key], k);
      glow.value += (wanted.glow - glow.value) * k;
      place();
    },
  };
}
