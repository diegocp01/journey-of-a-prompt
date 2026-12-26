// Cutaway shore shared by the opening shot and the recap. Coordinates are
// local to the rotating display, including the wind and the ship's waterline.
import * as THREE from 'three';
import { windMap } from './coastal-water.js';

const { sin, cos, min } = Math;
const { lerp, smoothstep } = THREE.MathUtils;
const left = -8.05, width = 16.3, edge = 1.72;
const waterLevel = -.06;
const shipX = 1.18, shipZ = -.88, heading = -.22;

function shore(z, west) {
  return (west ? -.68 + .17 * sin(z * 2.1) : 2.72 + .24 * cos(z * 1.8))
    + .042 * sin(z * 7) + .018 * sin(z * 17);
}

export function groundY(x, z) {
  const across = min(x - shore(z, true), shore(z, false) - x);
  const shelf = smoothstep(across, -.28, .62);
  return .015 - .395 * shelf + .024 * shelf * sin(x * 5 + z * 3);
}

function terrain(root) {
  // Most of the samples belong along the two curved banks, with just a
  // handful in the flat areas beneath the phone and the server room.
  const xs = [left, -5, -3, -2];
  for (let i = 0; i <= 60; ++i) xs.push(-1.6 + 5.4 * i / 60);
  xs.push(4.5, 6, left + width);
  const points = [], uv = [], faces = [];
  const point = (x, y, z, u, v) => {
    points.push(x, y, z);
    uv.push(u, 1 - v / 512);
  };
  const rows = 32;
  for (let j = 0; j <= rows; j++) {
    const z = (j / rows * 2 - 1) * edge;
    xs.forEach((x, i) => {
      const k = points.length / 3;
      point(x, groundY(x, z), z, (x - left) / width, 4 + j / rows * 424);
      if (j && i) faces.push(k - xs.length - 1, k - 1, k, k, k - xs.length, k - xs.length - 1);
    });
  }
  // The narrow lower strip of the map follows the exposed sediment.
  function wall(x, z, endX, endZ) {
    const k = points.length / 3;
    for (const [a, b] of [[x, z], [endX, endZ]]) {
      const u = x === endX ? .5 + b / width : (a - left) / width;
      const top = groundY(a, b);
      point(a, top, b, u, 435 + (.015 - top) * 116);
      point(a, -.59, b, u, 505);
    }
    faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  for (let i = 1; i < xs.length; i++) {
    wall(xs[i - 1], edge, xs[i], edge);
    wall(xs[i], -edge, xs[i - 1], -edge);
  }
  wall(left, -edge, left, edge);
  wall(left + width, edge, left + width, -edge);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const map = new THREE.TextureLoader().load(new URL('../assets/land/miniature-land.webp', import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .96 }));
  land.name = 'Coastal cross section';
  land.receiveShadow = true;
  root.add(land);
}

// Front edge and surface use the same wave heights. One transparent draw,
// using the full ocean's normal field instead of another reflection pass.
export function miniatureCoast(root, ship) {
  terrain(root);
  ship.position.set(shipX, waterLevel, shipZ);
  ship.rotation.y = heading;
  const rows = 32, columns = 36;
  const surface = new THREE.PlaneGeometry(1, 1, columns, rows + 1);
  const { position, uv } = surface.attributes;
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (columns + 1));
    const z = (min(rows, row) / rows * 2 - 1) * edge;
    const a = shore(z, true), b = shore(z, false);
    const x = lerp(a - .16, b + .16, uv.getX(i));
    const bank = min(x - a, b - x);
    const wave = .012 * sin(z * 15 + 3 * x + 1.3 * sin(4 * x + z * 2)) + .006 * sin(8 * x - z * 11);
    const y = waterLevel + wave * smoothstep(bank, 0, .28);
    // Extend the front face a hair past the bank to meet the land. No
    // upturned strip through the sand at the two ends of the cut.
    position.setXYZ(i, x, row > rows ? min(y, groundY(x, z)) : y, z);
    uv.setXY(i, bank, row > rows ? 1 : 0);
  }
  const clock = { value: 0 };
  const sea = new THREE.Mesh(surface, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      wind: { value: windMap }, time: clock,
      hull: { value: new THREE.Vector4(shipX, shipZ, cos(heading), sin(heading)) },
    },
    vertexShader: `
      varying vec2 p, bank, boat;
      varying vec3 view;
      uniform vec4 hull;
      void main() {
        p = position.xz;
        bank = uv;
        boat = mat2(hull.zw, -hull.w, hull.z) * (p - hull.xy);
        view = -((modelViewMatrix * vec4(position, 1.)).xyz * mat3(modelViewMatrix));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p, bank, boat;
      varying vec3 view;
      uniform sampler2D wind;
      uniform float time;
      void main() {
        vec2 a = texture2D(wind, p.yx * .75 + vec2(.024, -.038) * time).xy - .5;
        vec2 b = texture2D(wind, p * 1.63 + vec2(.055, .012) * time).xy - .5;
        vec2 slope = a.yx + b * .66;
        vec3 n = normalize(vec3(slope.x, 1., slope.y) * vec3(1.6, 1., 1.6));
        vec3 eye = normalize(view);
        float sun = max(dot(n, normalize(eye + vec3(-.36, .66, -.68))), 0.);
        float shine = .57 * pow(sun, 140.) + .082 * pow(sun, 17.);
        float deep = smoothstep(.05, 1.48, bank.x);
        float edge = bank.x + .27 * slope.y + .024 * sin(time * 1.7 + p.y * 10.);
        float lace = 1. - smoothstep(.006, .09, abs(edge - .035));
        float foam = lace * (.76 + .24 * a.x) + .33 * (1. - smoothstep(.0, .045, abs(edge - .18)));
        // Fade the trough into the hull. Break the foam into two fine
        // diverging lines behind the transom.
        float halfBeam = .235 * (1. - smoothstep(.28, 1., boat.x));
        float d = max(abs(boat.y) - halfBeam, max(-.86 - boat.x, boat.x - .93));
        float wake = abs(abs(boat.y + slope.x * .33) - .19 + .32 * (boat.x + .82));
        float stern = smoothstep(.65, .97, -boat.x) * (1. - smoothstep(1., 1.58, -boat.x));
        foam += .45 * (1. - smoothstep(.004, .058, abs(d + .17 * b.y)));
        foam += stern * (1. - smoothstep(.0, .14, wake)) * (.38 + slope.y);
        vec3 c = mix(vec3(.022,.52,.46), vec3(.002,.105,.24), deep);
        c += vec3(.19,.32,.38) * pow(1. - clamp(dot(n,eye),0.,1.), 3.) + vec3(.95,1.08,1.1) * shine;
        c = mix(c, vec3(.80,.96,.93), clamp(foam, 0., .93));
        c *= .32 + .68 * smoothstep(-.02, .18, d);
        float opacity = clamp(.30 + deep * .21 + foam * .67 + shine * .55, .22, .96);
        if (bank.y > .0) {
          c = mix(vec3(.03,.55,.59), vec3(.003,.043,.104), sqrt(bank.y));
          opacity = .67;
        }
        gl_FragColor = vec4(c, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sea.name = 'Shallows and cut face';
  root.add(sea);
  return t => {
    clock.value = t;
    ship.rotation.z = .014 * sin(t * .91);
    ship.rotation.x = .025 * sin(t * 1.47 + .9);
    ship.position.y = waterLevel + .009 * sin(t * 1.18);
  };
}
