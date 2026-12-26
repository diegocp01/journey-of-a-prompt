// Inside the chip. The ground is the processor's own surface: rows of circuit
// blocks, copper wiring overhead and light in the lanes between them. Each of
// the six lessons raises its own large structure behind the words.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './nature.js';
import { faceBevel } from './rigid-parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, smoothstep } = THREE.MathUtils;

// Screens 13 to 18: haze, lane light and key light.
const MOODS = [
  { fog: 0x07162b, lane: 0xffa531, key: 0xffdcae }, // words arrive through gold pins
  { fog: 0x05202a, lane: 0x35d9e6, key: 0xd3f3ff }, // meanings in memory
  { fog: 0x0b1236, lane: 0x7c9dff, key: 0xe4e6ff }, // connections
  { fog: 0x1d130d, lane: 0xffb14a, key: 0xffd9a8 }, // the training library
  { fog: 0x061d22, lane: 0x3de8b4, key: 0xd8fff0 }, // the layers
  { fog: 0x0a1430, lane: 0xffb52e, key: 0xffe4bd }, // the loop
];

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

export function createChipWorld(parent, { glow, envMap }) {
  const root = new THREE.Group();
  root.name = 'Inside the chip';
  parent.add(root);
  const time = { value: 0 },
    lane = { value: new THREE.Color(MOODS[0].lane) };
  const metal = (color, roughness, metalness, o = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap, envMapIntensity: 0.55, ...o });

  // Adds moving light to a normal lit material. `code` sets `light` from
  // `spot`, the point's place in the scene, and `seed`, a value per copy.
  function lit(material, code, color = lane) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = time;
      shader.uniforms.glowColor = color;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 spot;\nvarying float seed;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            spot = (instanceMatrix*vec4(position,1.)).xyz;
            seed = fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);
          #else
            spot = position; seed = 0.;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float time;\nuniform vec3 glowColor;\nvarying vec3 spot;\nvarying float seed;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float light = 0.; ${code} totalEmissiveRadiance += glowColor*light; }`);
    };
    material.customProgramCacheKey = () => code;
    return material;
  }
  const pose = new THREE.Object3D();
  function copies(geometry, material, items, into = root, cast = false) {
    const m = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, rx = 0], i) => {
      pose.position.set(x, y, z);
      pose.rotation.set(rx, ry, rz);
      pose.scale.set(sx, sy, sz);
      pose.updateMatrix();
      m.setMatrixAt(i, pose.matrix);
    });
    m.castShadow = cast;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    into.add(m);
    return m;
  }

  /* ---------- the surface of the processor ---------- */
  const etched = (scale) => {
    const rand = rng(909);
    const cells = [];
    for (let i = 0; i < 620; i++) cells.push([rand(), rand(), rand(), rand(), rand()]);
    const draw = (kind) => (g, w) => {
      g.fillStyle = kind === 'map' ? '#5b636d' : kind === 'glow' ? '#000' : '#8c8c8c';
      g.fillRect(0, 0, w, w);
      for (const [a, b, c, d, e] of cells) {
        const x = Math.floor(a * 32) * (w / 32),
          y = Math.floor(b * 32) * (w / 32),
          bw = (1 + Math.floor(c * 4)) * (w / 32) - 4,
          bh = (1 + Math.floor(d * 2)) * (w / 32) - 4;
        if (kind === 'map') {
          const v = 52 + e * 58;
          g.fillStyle = e > 0.86 ? `rgb(${v + 62},${v + 34},${v - 8})` : `rgb(${v},${v + 6},${v + 14})`;
          g.fillRect(x + 2, y + 2, bw, bh);
          g.fillStyle = 'rgba(12,16,22,.6)';
          for (let k = 6; k < bh - 3; k += 6) g.fillRect(x + 5, y + k, bw - 7, 1.6);
        } else if (kind === 'rough') {
          g.fillStyle = `rgb(${90 + e * 110},${90 + e * 110},${90 + e * 110})`;
          g.fillRect(x + 2, y + 2, bw, bh);
        }
      }
      if (kind === 'glow') {
        g.fillStyle = '#fff';
        for (let k = 0; k < 8; k++) {
          g.fillRect(0, k * (w / 8) - 1.5, w, 3);
          g.fillRect(k * (w / 8) - 1.5, 0, 3, w);
        }
      }
    };
    return ['map', 'rough', 'glow'].map((kind) => {
      const t = painted(1024, 1024, draw(kind), kind === 'map');
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(scale, scale);
      return t;
    });
  };
  const [map, rough, lanes] = etched(14);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(224, 224).rotateX(-Math.PI / 2),
    lit(
      metal(0x8d97a6, 1, 0.78, { map, roughnessMap: rough, emissive: 0xffffff, emissiveMap: lanes, emissiveIntensity: 0 }),
      `float street = texture2D(emissiveMap,vEmissiveMapUv).r;
       vec2 cell = floor(spot.xz/2.+.5);
       float along = abs(fract(spot.x/2.+.5)-.5)<.06 ? spot.z : spot.x;
       float line = abs(fract(spot.x/2.+.5)-.5)<.06 ? cell.x : cell.y+40.;
       float id = fract(sin(line*41.3)*917.);
       float run = fract(along*.045*(id>.5?1.:-1.)-time*(.1+.12*id)+id*7.);
       light = street*(.10+2.4*pow(run,16.)*smoothstep(1.,.96,run));`,
    ),
  );
  floor.position.z = -30;
  floor.receiveShadow = true;
  root.add(floor);

  const rand = rng(77);
  const blocks = [],
    towers = [];
  for (let gx = -23; gx <= 23; gx++)
    for (let gz = 1; gz < 27; gz++) {
      const x = gx * 2 + 1,
        z = 5 - gz * 2;
      // Low circuitry near the words, a dense skyline farther out.
      const far = smoothstep(Math.max(Math.abs(x) - 9, (-z - 22) * 0.7), 0, 16);
      const n = rand() < 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const h = 0.06 + rand() * 0.13 + far * far * (0.5 + 6.2 * rand() ** 2.4),
            w = 1.62 / n - 0.08,
            item = [x + (i - (n - 1) / 2) * (1.7 / n), h / 2, z + (j - 0.5) * 0.84, w, h, 0.72];
          (h > 1 ? towers : blocks).push(item);
        }
    }
  const unit = faceBevel(1, 1, 1, .035).rotateX(-Math.PI / 2);
  // The etched pattern covers the tops of the blocks, placed by position so no
  // two blocks look alike. Their cut sides stay plain.
  const blockMaterial = metal(0xa3adba, 0.36, 0.82);
  blockMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.etch = { value: map };
    shader.uniforms.wear = { value: rough };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 spot;\nvarying float top;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nspot = (instanceMatrix*vec4(position,1.)).xyz; top = normal.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D etch, wear;\nvarying vec3 spot;\nvarying float top;')
      .replace('#include <map_fragment>', 'vec2 where = spot.xz*.46; float lid = smoothstep(.6,.95,top); diffuseColor.rgb *= mix(vec3(.62),texture2D(etch,where).rgb*2.3,lid*.4);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness*mix(1.,.45+texture2D(wear,where).g*1.1,lid);');
  };
  const low = copies(unit, blockMaterial, blocks);
  const tint = new THREE.Color();
  blocks.forEach((_, i) => low.setColorAt(i, tint.setHSL(0.58 + rand() * 0.05, 0.14, rand() < 0.1 ? 0.75 : 0.32 + rand() * 0.3)));
  // Floors of memory cells show as fine rows of light on the tall blocks.
  copies(
    new THREE.BoxGeometry(1, 1, 1),
    lit(metal(0x3c4654, 0.3, 0.85),
      `vec2 cell = floor(vec2(spot.x+spot.z,spot.y)*vec2(7.,6.));
       vec2 inside = fract(vec2(spot.x+spot.z,spot.y)*vec2(7.,6.));
       float window = step(.24,inside.x)*step(inside.x,.76)*step(.34,inside.y)*step(inside.y,.66);
       float id = fract(sin(dot(cell+seed*37.,vec2(12.9,78.2)))*4375.);
       light = window*step(.72,id)*(.35+.9*step(.5,fract(id*91.+time*(.1+id*.35))));`),
    towers,
  );
  // Copper wiring crosses overhead in stacked layers, tied together by posts.
  const wires = [],
    posts = [];
  for (let level = 0; level < 3; level++)
    for (let i = 0; i < 22; i++) {
      const y = 15.6 + level * 1.9;
      const z = 6 - i * 3.1;
      if (level % 2) wires.push([-48 + i * 4.6, y, -27, 0.34, 0.42, 66]);
      else wires.push([0, y, z, 96, 0.42, 0.34]);
      if (level < 2) for (let k = 0; k < 3; k++) posts.push([-48 + ((i * 7 + k * 5) % 22) * 4.6, y + 0.95, z, 0.24, 1.7, 0.24]);
    }
  copies(new THREE.BoxGeometry(1, 1, 1),
    lit(metal(0xb06a3c, 0.27, 1),
      `float along = abs(spot.x)>47.9 ? 0. : spot.x*.02+spot.z*.02;
       float run = fract(along-time*(.12+seed*.14)+seed*5.);
       light = 1.7*pow(run,22.)*smoothstep(1.,.97,run);`), wires);
  copies(new THREE.BoxGeometry(1, 1, 1), metal(0xc4814d, 0.3, 1), posts);

  /* fine dust catches the light and gives the space its depth */
  const dust = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) dust.set([(rand() - 0.5) * 46, rand() * 13, 5 - rand() * 36], i * 3);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const motes = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    map: glow, size: 0.075, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  root.add(motes);

  /* ---------- one structure per lesson ---------- */
  const sets = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    g.name = 'Lesson ' + (13 + i);
    root.add(g);
    return g;
  });
  const gold = metal(0xf0b955, 0.2, 1);

  /* 13. words enter the chip through rows of gold pins */
  {
    const pins = [],
      feet = [];
    for (let r = 0; r < 3; r++)
      for (let i = -11; i <= 11; i++) {
        const x = i * 1.42 + (r % 2) * 0.71,
          z = -7.5 - r * 2.3;
        pins.push([x, 7, z]);
        feet.push([x, 0.18, z]);
      }
    const pin = new THREE.LatheGeometry(
      [[0, -7], [0.2, -7], [0.2, -6.3], [0.13, -5.9], [0.13, 26]].map((p) => new THREE.Vector2(...p)), 28);
    copies(pin, lit(metal(0xa8742c, 0.26, 1), 'float run = fract(-spot.y*.075-time*(.16+.12*seed)+seed*9.); light = 1.9*pow(1.-run,15.)*smoothstep(0.,.05,run);'), pins, sets[0]);
    copies(new THREE.SphereGeometry(0.42, 16, 8).scale(1, 0.55, 1), metal(0xd4dadd, 0.18, 1), feet, sets[0]);
  }
  /* 14. meanings are kept as numbers in stacked memory */
  {
    const layers = [],
      columns = [];
    for (const side of [-1, 1])
      for (let c = 0; c < 4; c++) {
        const x = side * (7.4 + c * 1.5),
          z = -6 - c * 4.6;
        for (let k = 0; k < 13; k++) layers.push([x, 0.35 + k * 0.62, z, 3.5, 0.4, 3.3, side * -0.32]);
        for (const dx of [-1.2, 0, 1.2]) for (const dz of [-1.1, 1.1]) columns.push([x + dx, 4.1, z + dz, 1, 8.2, 1]);
      }
    copies(new RoundedBoxGeometry(1, 1, 1, 2, 0.03),
      lit(metal(0x31434c, 0.28, 0.8),
        `vec2 q = vec2((spot.x+spot.z*.4)*4.2,spot.y/.62);
         vec2 cell = floor(q), inside = fract(q);
         float bit = step(.18,inside.x)*step(inside.x,.82)*step(.38,inside.y)*step(inside.y,.74);
         float id = fract(sin(dot(cell+seed*31.,vec2(12.9,78.2)))*4375.);
         light = bit*(.05+step(.45,id)*(.25+1.15*pow(.5+.5*sin(time*(.4+id)+id*40.),3.)));`),
      layers, sets[1]);
    copies(new THREE.CylinderGeometry(0.1, 0.1, 1, 14), gold, columns, sets[1]);
  }
  /* 15. attention: every contact can reach every other one */
  {
    const local = rng(21),
      tips = [];
    for (let i = 0; i < 46; i++) {
      const x = ((i % 12) - 5.5) * 2.7 + (local() - 0.5) * 1.4,
        z = -6.5 - Math.floor(i / 12) * 3.7 + (local() - 0.5) * 1.6;
      tips.push(V(x, 1.1 + local() * 2.2 + Math.floor(i / 12) * 0.5, z));
    }
    copies(new THREE.CylinderGeometry(0.055, 0.13, 1, 16), metal(0xaeb9d6, 0.22, 1), tips.map((p) => [p.x, p.y / 2, p.z, 1, p.y, 1]), sets[2]);
    copies(new THREE.SphereGeometry(0.17, 14, 8), lit(metal(0xdfe6ff, 0.2, 0.2), 'light = .9+1.4*pow(.5+.5*sin(time*1.7+seed*40.),4.);'), tips.map((p) => [p.x, p.y, p.z]), sets[2]);
    const threads = [];
    for (let i = 0; i < 58; i++) {
      const a = tips[Math.floor(local() * tips.length)],
        b = tips[Math.floor(local() * tips.length)],
        d = a.distanceTo(b);
      if (d < 2 || d > 14) continue;
      const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(V(0, d * 0.42, 0)), b),
        g = new THREE.TubeGeometry(curve, 40, 0.017, 6);
      // Reuse the second texture axis as an identifier for the pulse on each thread.
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setY(k, i);
      threads.push(g);
    }
    const web = new THREE.Mesh(
      mergeGeometries(threads),
      new THREE.ShaderMaterial({
        uniforms: { time, color: lane },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 at; uniform float time; uniform vec3 color;
          void main(){
            float id = fract(sin(at.y*12.7)*431.), run = fract(at.x-time*(.22+.2*id)+id*7.); run*=smoothstep(1.,.95,run);
            gl_FragColor = vec4(color*(.4+3.2*pow(run,14.)),.62);
          }`,
      }),
    );
    sets[2].add(web);
  }
  /* 16. Training. A circular library behind the example probabilities.
     The shelves frame the chart, with a darker bay behind the numbers. */
  {
    const local = rng(33), radius = 17, span = 2.56;
    const ledges = [], volumes = [], colors = [], uprights = [];
    const palette = [0x1e5958,0x79322a,0x9c542c,0x604139,0x937039,0x35445b,0x49604e,0x223946];
    // One grayscale cloth map. The colored binding varies per instance.
    const binding = painted(96, 384, (g,w,h) => {
      const fold = g.createLinearGradient(0,0,w,0);
      for (const [t, stop] of [[0,'#525252'],[.09,'#b0b0b0'],[.29,'#f8f8f8'],[.75,'#ddd'],[1,'#414141']])
        fold.addColorStop(t,stop);
      g.fillStyle=fold;
      g.fillRect(0,0,w,h);
      for(let i=0;i<1200;i++){
        g.fillStyle=local()>.5?'#fff2':'#0002';
        g.fillRect(local()*w,local()*h,1,2);
      }
      g.fillStyle='#17161599'; g.fillRect(2,74,w-4,91);
      // Gold tooling. Short rules stand in for titles at this distance.
      g.fillStyle='#ffc779';
      for(const y of [12,25,73,163,332,359])g.fillRect(0,y,w,4);
      for(const [y,len] of [[97,61],[111,44],[128,52],[308,24]])g.fillRect((w-len)/2,y,len,5);
      g.translate(w/2,223);g.rotate(Math.PI/4);g.fillRect(-9,-9,18,18);
    });
    const cloth = metal(0xffffff, .68, .08, {map:binding});
    cloth.onBeforeCompile = shader => {
      shader.uniforms.time = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float time; varying float wash;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 shelf = instanceMatrix[3].xyz;
          float height = position.y+.5;
          float edge = smoothstep(3.6, 9.4, abs(shelf.x));
          float wave = .5 + .5*cos(time*1.75 + shelf.x*.7 + shelf.y*2.);
          wash = (.09+.91*edge) * (.4 + .9*height + .34*pow(wave,6.));`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float wash;')
        .replace('#include <map_fragment>', `
          vec3 cover = texture2D(map, vMapUv).rgb;
          float foil = smoothstep(.08,.55,cover.r-cover.b);
          diffuseColor.rgb = mix(cover * vColor.rgb, cover * .64, foil) * wash;`)
        .replace('#include <color_fragment>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.31,.19,.088);');
    };
    for (let tier = 0; tier <= 6; tier++) {
      const y = .4 + tier*1.72;
      // A solid lip and a shallow undercut catch a narrow brass highlight.
      const profile = [[.48,.085],[-.54,.085],[-.63,.057],[-.63,-.04],[-.57,-.071],[.44,-.071]];
      if (!tier) profile.push([-.54,-.071],[-.54,-y-.02]);
      const rail = new THREE.LatheGeometry(profile.map(([d,h]) => new THREE.Vector2(radius+d,y+h)), 80, Math.PI-span/2, span);
      ledges.push(rail.translate(0,0,6));
      if (tier === 6) break;
      for (let bay = 0; bay < 14; bay++) {
        const start = -span / 2 + bay*span/14;
        const end = start + span/14 - .005;
        for (let a = start+.006; a < end;) {
          const w = .145 + .238 * local(), h = .97 + .52*local();
          const d = .62 + .28*local(), r = radius + .09*local();
          if (a + w/r > end) break;
          const theta = a + .5*w/r;
          volumes.push([Math.sin(theta)*r, y+.083+h*.5, 6-Math.cos(theta)*r,
            w, h, d, -theta, .032*(local()-.5)]);
          colors.push(palette[Math.floor(local()*palette.length)]);
          a += (w+.012)/r;
        }
      }
    }
    const books = copies(faceBevel(1,1,1,.066), cloth, volumes, sets[3]);
    books.name = 'Training library';
    colors.forEach((hex,i) => books.setColorAt(i, tint.setHex(hex)));
    const wood = metal(0x643e22, .54, .21, {side:THREE.DoubleSide});
    const shelf = new THREE.Mesh(mergeGeometries(ledges), wood);
    ledges.forEach(g=>g.dispose());
    sets[3].add(shelf);
    for(let i=0;i<=14;i++){
      const a = -span/2 + i*span/14;
      uprights.push([Math.sin(a)*radius,5.45,6-Math.cos(a)*radius,.125,10.7,1.16,-a]);
    }
    copies(new THREE.BoxGeometry(1,1,1), wood, uprights, sets[3]);
    const backing = new THREE.CylinderGeometry(radius+.54,radius+.54,10.6,80,1,true,Math.PI-span/2,span);
    const wall = new THREE.Mesh(backing, new THREE.MeshBasicMaterial({color:0x120d0a, side:THREE.BackSide}));
    wall.position.set(0,5.54,6);sets[3].add(wall);
  }
  /* 17. the layers: one frame after another, with the light passing through all of them */
  {
    const w = 8.1,
      h = 9.4,
      shape = new THREE.Shape([[-w, 0], [w, 0], [w, h], [-w, h]].map((p) => new THREE.Vector2(...p))),
      gap = new THREE.Path([[-w + 0.75, 0.3], [-w + 0.75, h - 0.75], [w - 0.75, h - 0.75], [w - 0.75, 0.3]].map((p) => new THREE.Vector2(...p)));
    shape.holes.push(gap);
    const body = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
    const at = Array.from({ length: 13 }, (_, i) => [0, 0, -5 - i * 2.9]);
    copies(body,
      lit(metal(0x3a5a63, 0.25, 0.9),
        `float edge = min(abs(abs(spot.x)-7.35),abs(spot.y-8.65));
         float wave = fract((-spot.z-5.)/38.-time*.17);
         light = (smoothstep(.10,.02,edge)*.8+.10)*(.25+3.2*pow(1.-abs(wave*2.-1.),9.));`),
      at, sets[4]);
    const teeth = [];
    for (const [, , z] of at)
      for (let k = 0; k < 12; k++) for (const s of [-1, 1]) teeth.push([s * 8.18, 0.8 + k * 0.7, z + 0.2, 0.34, 0.3, 0.26]);
    copies(new RoundedBoxGeometry(1, 1, 1, 2, 0.08), gold, teeth, sets[4]);
  }
  /* 18. the loop: each result goes around and comes back as the next input */
  const loop = new THREE.ShaderMaterial({
    uniforms: { time, color: lane },
    vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 at; uniform float time; uniform vec3 color;
      void main(){
        float run = fract(at.x+time*.16);
        float comet = pow(run,10.)+.35*pow(fract(run+.5),14.);
        gl_FragColor = vec4(color*.35+(color+vec3(.35))*comet*3.4,1.);
        #include <colorspace_fragment>
      }`,
  });
  {
    const center = V(0, 5.5, -8.5),
      profile = [[6.35, -0.42], [6.62, -0.5], [6.72, -0.42], [6.72, 0.42], [6.62, 0.5], [6.35, 0.42]].map((p) => new THREE.Vector2(...p));
    for (const [scale, z] of [[1, 0], [1.13, -1.7], [1.26, -3.6]]) {
      const rim = new THREE.Mesh(new THREE.LatheGeometry(profile, 160).rotateX(Math.PI / 2), metal(0x515d74, 0.22, 1, { side: THREE.DoubleSide }));
      const track = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.07, 12, 220), loop);
      for (const m of [rim, track]) {
        m.position.copy(center).add(V(0, (scale - 1) * 6, z));
        m.scale.setScalar(scale);
        m.receiveShadow = true;
        sets[5].add(m);
      }
    }
    // A heavy cradle holds the rings up.
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.7, 6.4, 4, 0.16), metal(0x2c3546, 0.35, 0.85));
      foot.position.set(s * 3.4, 0.5, -10.3);
      foot.rotation.z = s * 0.5;
      sets[5].add(foot);
    }
  }

  /* a warm key from above, with real shadows under the words */
  const key = new THREE.SpotLight(MOODS[0].key, 620, 46, 0.72, 0.9, 2);
  key.position.set(-6.5, 15, 11);
  key.target.position.set(0, 1.2, -3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 34;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  root.add(key, key.target);
  const rim = new THREE.PointLight(MOODS[0].lane, 120, 40, 2);
  rim.position.set(9, 10, 2);
  root.add(rim);

  let current = 0,
    fog = new THREE.Color(MOODS[0].fog);
  const raised = sets.map((_, i) => Number(i === 0)),
    toneFog = new THREE.Color(),
    toneLane = new THREE.Color(),
    toneKey = new THREE.Color();
  const place = () =>
    sets.forEach((g, i) => {
      g.visible = raised[i] > 0.002;
      // Structures rise out of the surface, and sink back into it.
      g.position.y = -14.5 * (1 - raised[i]);
    });
  place();
  return {
    root,
    fog,
    show(k, snap) {
      current = k;
      if (!snap) return;
      raised.forEach((_, i) => (raised[i] = Number(i === k)));
      const m = MOODS[k];
      fog.set(m.fog);
      lane.value.set(m.lane);
      key.color.set(m.key);
      rim.color.set(m.lane);
      place();
    },
    tick(t, dt) {
      time.value = t;
      const m = MOODS[current],
        k = 1 - Math.exp(-dt * 3.4);
      fog.lerp(toneFog.set(m.fog), k);
      lane.value.lerp(toneLane.set(m.lane), k);
      key.color.lerp(toneKey.set(m.key), k);
      rim.color.copy(lane.value);
      raised.forEach((r, i) => (raised[i] = Math.abs(Number(i === current) - r) < 0.002 ? Number(i === current) : lerp(r, Number(i === current), k)));
      place();
    },
  };
}
