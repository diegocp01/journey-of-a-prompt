/* A sea-floor fibre-optic cable, cut open like a museum model.
   It lies on pale sand under blue water, rises toward the camera and ends in a clean cut.
   Then its layers slide out one by one, each a little further than the one around it:
     tough plastic jacket → steel armour wires on blue bedding → black sheath → thick white insulation
     → copper tube → steel strength wires → blue gel tube → the glass threads, where laser flashes race.
   It sits far from the rest of the world, in its own spot, with its own sand, rocks, haze and light. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { addCaustics } from './caustics.js';

export const CUT_AT = new THREE.Vector3(-4000, 0, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const JACKET_RADIUS = .5;
const H = 1.25;          /* height of the cable's axis at the cut */
const BACK = 6;          /* the inner layers run this far back inside the jacket */

/* where the camera stands for each part of the story (cam, look), relative to the scene's spot */
export const CUT_SHOTS = {
  // Continue the camera move on a full length of red jacket. The cut
  // face enters the frame only as the guide asks to look inside.
  jacket: [V(-3.4, H+1.84, 3.13), V(-3.4, H, 0)],
  face: [V(2.17, 1.69, 1.95), V(-0.23, H, 0)],
  layers: [V(2.4, 1.74, 2.45), V(1.07, H, 0)],
  core: [V(2.98, 1.49, 1.06), V(2.23, H, 0)],
  fibres: [V(4.12, 1.58, 0.73), V(3.9, H - 0.04, 0)],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* small textures drawn in code */
function dataTex(w, h, fill, { color = false, repeat = [1, 1] } = {}) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(fill(x / w, y / h), (y * w + x) * 4);
  const t = new THREE.DataTexture(data, w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/* fine rings moulded into the plastic jacket (as a normal map: slopes along the length) */
const ribNormal = (rings) => dataTex(64, 4, (u) => {
  const s = Math.sin(TAU * u) * 0.55;
  return [Math.round(127.5 + 127 * s), 128, Math.round(255 * Math.sqrt(1 - s * s * 0.5)), 255];
}, { repeat: [rings, 1] });
/* a speckled, slightly grainy surface for the white insulation and the sand */
const grainNormal = (seed, k = 0.35) => {
  const r = rng(seed);
  return dataTex(256, 256, () => {
    const a = (r() - 0.5) * k, b = (r() - 0.5) * k;
    return [Math.round(127.5 + 127 * a), Math.round(127.5 + 127 * b), 250, 255];
  });
};

/* a hollow layer along +x: its outer skin and its front face (the ring you see at the cut) */
function layerGeometry(rOut, rIn, segs = 72) {
  const side = new THREE.CylinderGeometry(rOut, rOut, BACK, segs, 4, true);
  side.rotateZ(-Math.PI / 2); side.translate(-BACK / 2, 0, 0);
  const face = new THREE.RingGeometry(rIn, rOut, segs, 4);
  face.rotateY(Math.PI / 2);
  // Bake contact darkening inside the nested sleeves and on the cut edges.
  // A few extra rings replace a full-screen ambient occlusion pass.
  for (const g of [side, face]) {
    const p = g.attributes.position, colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = (Math.hypot(p.getY(i), p.getZ(i)) - rIn) / (rOut - rIn);
      const shade = g === side ? 1 - 0.42 * Math.min(1, -p.getX(i) / 1.5)
        : 0.54 + 0.43 * Math.sin(Math.PI * t * 0.8);
      colors.fill(shade, i*3, i*3+3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return mergeGeometries([side.toNonIndexed(), face.toNonIndexed()]);
}
/* round wires laid side by side in a ring, each with a flat cut end */
function wireRing(count, ringR, wireR, mat, phase = 0) {
  const g = new THREE.CylinderGeometry(wireR, wireR, BACK, 14, 1, false);
  g.rotateZ(-Math.PI / 2); g.translate(-BACK / 2, 0, 0);
  // Recessed sides of each strand pick up less indirect illumination.
  // Bake the occlusion into this shared wire, including the bevel-like
  // change from the polished shaft to the rougher sawn end.
  const normal = g.attributes.normal, color = new Uint8Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const light = Math.abs(normal.getX(i)) > 0.8 ? 0.76 : 0.33 + 0.67 * Math.abs(normal.getY(i));
    color.fill(Math.round(light*255), 3*i, 3*i+3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3, true));
  mat.vertexColors = true;
  const m = new THREE.InstancedMesh(g, mat, count), d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * TAU;
    d.position.set(0, Math.cos(a) * ringR, Math.sin(a) * ringR); d.rotation.x = a; d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  }
  m.castShadow = true;
  return m;
}

/* a smooth boulder: a ball pushed in and out by layered noise, then flattened onto the sand */
function boulder(r, seed, detail=5) {
  const rr = rng(seed), v = V(0, 0, 0);
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);                       /* shared corners, so the surface shades smooth */
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const k = [rr() * 9, rr() * 9, rr() * 9], squash = 0.78 + rr() * 0.2;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    uv[i * 2] = Math.atan2(v.z, v.x) / TAU + 0.5; uv[i * 2 + 1] = v.y * 0.5 + 0.5;
    const n = 0.17 * Math.sin(v.x * 2.1 + k[0]) * Math.sin(v.y * 1.7 + k[1]) + 0.1 * Math.sin(v.z * 3.3 + v.x * 1.3 + k[2]) + 0.05 * Math.sin(v.y * 6.1 + v.z * 4.7);
    v.multiplyScalar(1 + n);
    v.y = v.y > 0 ? v.y * squash : v.y * 0.35;
    p.setXYZ(i, v.x * r, v.y * r, v.z * r * 0.85);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function createCableCutaway(scene, glow, onTextureLoaded) {
  const root = new THREE.Group();
  root.name = 'Cable cut open';
  root.position.copy(CUT_AT);
  root.visible = false;
  scene.add(root);
  const R = rng(17);

  /* ---------- the water: a deep blue dome with a brighter band at eye level ---------- */
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    [[0, '#2a7792'], [0.3, '#154961'], [0.47, '#082a42'], [0.53, '#082a42'], [1, '#07192b']].forEach(([t, col]) => gr.addColorStop(t, col));
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; root.add(dome);
  }

  /* ---------- the sand: soft dunes, a shallow groove where the cable lies, caustics on top ---------- */
  const sandH = (x, z) => {
    const dunes = 0.32 * Math.sin(x * 0.21 + z * 0.13) + 0.18 * Math.sin(z * 0.37 - x * 0.09) + 0.07 * Math.sin(x * 0.83 + z * 0.61);
    const groove = -0.12 * Math.exp(-((z - cableZ(x)) ** 2) / 0.9) * (x < -7 ? 1 : 0);
    return dunes * 0.6 + groove - 0.05;
  };
  const cableZ = (x) => (x > -7 ? 0 : -1.4 * Math.sin((x + 7) * 0.12) - 0.4 * Math.sin((x + 7) * 0.31));
  {
    const g = new THREE.PlaneGeometry(108, 108, 144, 144);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, sandH(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const tl = new THREE.TextureLoader(), load = (f, color) => {
      const t = tl.load(new URL('../assets/ocean/' + f, import.meta.url).href, onTextureLoaded);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(33, 33); t.anisotropy = 8;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const sand = new THREE.MeshStandardMaterial({
      color: 0xa79fb0, map: load('gravelly-sand.jpg', true), normalMap: load('gravelly-sand-normal.jpg'),
      normalScale: new THREE.Vector2(0.35, 0.35), roughness: 1, envMapIntensity: 0.25,
    });
    /* pale, fine sand: wash most of the gravel colour out of the photo */
    sand.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l*.74,l*.94,l*1.24),diffuseColor.rgb,.16)*1.12;`);
    };
    addCaustics(sand, { scale: 0.62, strength: 0.75, color: 0xa8dcff });
    const m = new THREE.Mesh(g, sand); m.receiveShadow = true; root.add(m);
  }

  /* ---------- rocks: smooth boulders half sunk in the sand, and pebbles ---------- */
  {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x39485a, roughness: 0.93, envMapIntensity: 0.4, normalMap: grainNormal(3, 0.5), normalScale: new THREE.Vector2(0.6, 0.6) });
    addCaustics(rockMat, { scale: 0.62, strength: 0.5 });
    [[-6.5, -5.2, 2.1, 1], [-9.6, -4.1, 1.15, 2], [-4.2, -6.4, 0.8, 3], [3.6, -7.5, 2.6, 4], [6.8, -4.6, 1.1, 5], [-15, 4.5, 2.4, 6], [9.5, 3.2, 1.6, 7], [-22, -9, 3.4, 8], [16, -11, 3, 9], [1.2, -3.6, 0.42, 10], [-2.8, 2.6, 0.3, 11]].forEach(([x, z, r, s]) => {
      const m = new THREE.Mesh(boulder(r, s), rockMat);
      m.position.set(x, sandH(x, z) - r * 0.12, z); m.rotation.y = R() * TAU; m.castShadow = m.receiveShadow = true; root.add(m);
    });
    const peb = new THREE.InstancedMesh(boulder(1, 99, 2), rockMat, 70), d = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      const x = -26 + R() * 44, z = -12 + R() * 22;
      if (Math.abs(z - cableZ(x)) < 0.8) { d.scale.setScalar(0.0001); }
      else d.scale.setScalar(0.06 + R() ** 2 * 0.22);
      d.position.set(x, sandH(x, z), z); d.rotation.set(0, R() * TAU, 0); d.updateMatrix(); peb.setMatrixAt(i, d.matrix);
    }
    peb.castShadow = peb.receiveShadow = true; root.add(peb);
  }

  /* ---------- the cable's outside: red ribbed plastic, lying on the sand and rising to the cut ---------- */
  const RJ = JACKET_RADIUS;
  const jacketColor = 0xb51b19;
  const jacketMat = new THREE.MeshPhysicalMaterial({
    color: jacketColor, roughness: 0.42, metalness: 0.05, clearcoat: 0.27, clearcoatRoughness: 0.48,
    normalMap: ribNormal(1), normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.9,
  });
  addCaustics(jacketMat, { scale: 0.62, strength: 0.6 });
  {
    const pts = [V(0, H, 0), V(-BACK, H, 0), V(-BACK - 1.6, H - 0.12, 0), V(-BACK - 3.2, 0.66, -0.25)];
    for (let x = -BACK - 5; x > -90; x -= 3.5) pts.push(V(x, sandH(x, cableZ(x)) + RJ * 0.82, cableZ(x)));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
    const len = curve.getLength();
    const g = new THREE.TubeGeometry(curve, 300, RJ, 48, false);
    jacketMat.normalMap.repeat.set(len / 0.028, 1);
    const m = new THREE.Mesh(g, jacketMat); m.castShadow = m.receiveShadow = true; root.add(m);
  }

  /* ---------- the inside, layer by layer (each slides out on its own) ---------- */
  const layerMat = (o) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, envMapIntensity: .8, ...o });
  const parts = [];
  const add = (mesh, out, start) => {
    if (mesh.geometry?.attributes.color) mesh.material.vertexColors = true;
    const g = new THREE.Group();
    g.add(mesh); g.position.y = H; root.add(g);
    parts.push({ g, out, start });
    mesh.castShadow = true;
    return g;
  };
  /* the cut face of the jacket: the same red polymer exposed at the cut */
  {
    const face = new THREE.Mesh(new THREE.RingGeometry(0.455, RJ, 72, 1), layerMat({ color: jacketColor, roughness: 0.35, clearcoat: 0.6 }));
    face.rotation.y = Math.PI / 2; face.position.set(0.001, H, 0); root.add(face);
  }
  /* armour: galvanised steel wires bedded in blue tar, flush with the jacket */
  {
    // The bedding fits UNDER the strand crowns. A solid 0.455 radius
    // sleeve hid the steel even after the outer sheath was peeled back.
    const bed = new THREE.Mesh(layerGeometry(0.368, 0.36), layerMat({ color: 0x18376d, roughness: 0.55 }));
    const g = add(bed, 0.38, 0);
    g.add(wireRing(30, 0.41, 0.042, layerMat({ color: 0x8c9bab, metalness: 0.87, roughness: 0.27 })));
  }
  const sheath = add(new THREE.Mesh(layerGeometry(0.36, 0.335), layerMat({ color: 0x0d0f14, roughness: 0.38, clearcoat: 0.4 })), 0.5, 0.035);
  const insul = add(new THREE.Mesh(layerGeometry(0.335, 0.2), layerMat({ color: 0xd9d4c3, roughness: 0.68, normalMap: grainNormal(5, 0.25), normalScale: new THREE.Vector2(0.35, 0.35) })), 1.05, 0.12);
  const copper = add(new THREE.Mesh(layerGeometry(0.2, 0.168), layerMat({ color: 0xf89760, metalness: 0.92, roughness: 0.21 })), 1.42, 0.24);
  {
    const steel = layerMat({ color: 0xb5c4d3, metalness: 0.93, roughness: 0.27 });
    const holder = new THREE.Group();
    holder.add(wireRing(14, 0.137, 0.029, steel), wireRing(8, 0.083, 0.027, steel, 0.2));
    /* the thin metal band that holds the strength wires together */
    const band = new THREE.Mesh(layerGeometry(0.168, 0.164), layerMat({ color: 0xb7bfca, metalness: 1, roughness: 0.22 }));
    band.material.vertexColors = true; band.position.x = -0.32; holder.add(band);
    add(holder, 1.98, 0.4);
  }
  /* the blue tube full of gel that keeps water away from the glass */
  const tube = add(new THREE.Mesh(layerGeometry(0.052, 0.014, 40), layerMat({ color: 0x184dbe, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 })), 2.42, 0.56);

  /* ---------- the glass threads: they leave the tube as a bundle and fan out a little ---------- */
  const FIB = 8, fibreCurves = [];
  const clip = new THREE.Plane(V(-1, 0, 0), 0);
  const fibreGroup = new THREE.Group(); fibreGroup.position.y = H; root.add(fibreGroup);
  {
    const cols = [0xe8f1fa, 0x9fd6ec, 0xdbe6f3, 0x86b8e0, 0xf2f6fb, 0xa9e3e0, 0xcfdcf0, 0x93c4ea];
    for (let i = 0; i < FIB; i++) {
      const a = (i / FIB) * TAU + 0.3, r0 = 0.0085, end = 0.05 + (i % 3) * 0.035;
      const y0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0, y1 = Math.cos(a) * end - 0.06 - (i % 2) * 0.02, z1 = Math.sin(a) * end * 1.6;
      const c = new THREE.CatmullRomCurve3([V(-1.2, y0, z0), V(0, y0, z0), V(0.6, y0 + (y1 - y0) * 0.12, z0 + (z1 - z0) * 0.12), V(2.2, y0 + (y1 - y0) * 0.6, z0 + (z1 - z0) * 0.6), V(4.2, y1, z1)]);
      fibreCurves.push(c);
      const m = new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.0034, 8, false), new THREE.MeshPhysicalMaterial({
        color: cols[i], roughness: 0.17, metalness: 0.56, clearcoat: 0.8, envMapIntensity: 0.82, clippingPlanes: [clip],
      }));
      fibreGroup.add(m);
    }
  }
  /* laser flashes: short bright dashes racing along each thread */
  const DASH = 6, dashes = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0047, 0.084, 2, 8), new THREE.MeshBasicMaterial({ color: 0x39ff83, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, clippingPlanes: [clip] }), FIB * DASH);
  dashes.frustumCulled = false; fibreGroup.add(dashes);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x36ff74, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glowS.scale.set(0.11, 0.11, 1); fibreGroup.add(glowS);

  /* ---------- floating specks (marine snow) ---------- */
  const snow = (() => {
    const n = 700, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([-22 + R() * 34, R() * 9, -12 + R() * 22], i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glow, color: 0xcfe6ff, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; root.add(pts); return pts;
  })();
  /* a soft cool light from the front-left, so the cut face and the metal catch highlights */
  const key = new THREE.PointLight(0xcfe6ff, 0, 14, 2); key.position.set(3.5, 3.2, 3.5); root.add(key);
  const rim = new THREE.PointLight(0x5fa8ff, 0, 12, 2); rim.position.set(1, 2.47, -2.36); root.add(rim);

  /* ---------- the story: peel (0→1) slides the layers out, fibres (0→1) grows the threads, lasers (0→1) ---------- */
  const st = { peel: 0, fibres: 0, lasers: 0 };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const d = new THREE.Object3D(), tmp = V(0, 0, 0), tan = V(0, 0, 0), Y = V(0, 1, 0);
  function tick(t) {
    if (!root.visible) return;
    parts.forEach((p) => { p.g.position.x = p.out * sm(p.start, p.start + 0.38, st.peel); });
    const tubeX = tube.position.x;
    fibreGroup.position.x = tubeX;
    clip.constant = CUT_AT.x + tubeX + 0.02 + st.fibres * 4.2;   /* keep x ≤ the tip */
    const on = st.lasers;
    dashes.material.opacity = on;
    for (let f = 0; f < FIB; f++) for (let k = 0; k < DASH; k++) {
      const u = ((t * (0.9 + f * 0.04) + k / DASH + f * 0.137) % 1);
      const c = fibreCurves[f], s = 0.22 + u * 0.78;
      c.getPointAt(s, tmp); c.getTangentAt(s, tan);
      d.position.copy(tmp); d.quaternion.setFromUnitVectors(Y, tan); d.scale.setScalar(on > 0.01 ? 1 : 0.0001); d.updateMatrix();
      dashes.setMatrixAt(f * DASH + k, d.matrix);
    }
    dashes.instanceMatrix.needsUpdate = true;
    glowS.position.set(0.05, 0, 0); glowS.material.opacity = on * (0.35 + 0.15 * Math.sin(t * 23));
    /* drifting specks */
    snow.position.y = Math.cos(t * .21) * .24; snow.position.x = Math.sin(t * 0.2) * 0.3;
    // The key travels from the cut edge to the strand bundle. Leave
    // grazing blue highlights on the wire edges as the lens passes.
    key.position.x = 1.55 + 2.42 * st.peel;
    key.intensity = 5.4 - 2.15 * st.fibres;
    rim.position.x = -0.6 + 2.1 * st.peel;
    rim.intensity = 12 - 4 * st.fibres;
  }
  function focus(view, position, target) {
    st.peel=view.peel; st.fibres=view.fibres; st.lasers=view.lasers;
    for(let i=0;i<2;i++) {
      const v=i===0?position:target;
      v.copy(CUT_SHOTS.jacket[i]).lerp(CUT_SHOTS.face[i],view.orbit)
        .lerp(CUT_SHOTS.layers[i],view.layers)
        .lerp(CUT_SHOTS.core[i],view.core).lerp(CUT_SHOTS.fibres[i],view.strands);
      v.x+=view.follow*.88;
      v.add(CUT_AT);
    }
  }
  return {
    root, tick, focus, sandH,
    show: (v) => { root.visible = v; },
    reset: () => { st.peel = 0; st.fibres = 0; st.lasers = 0; },
  };
}
