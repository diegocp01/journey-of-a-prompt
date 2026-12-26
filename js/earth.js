// Composite the cloud cover with the surface so they share one depth sample at every viewing angle.
import * as THREE from 'three';
import { rng } from './nature.js';

// At street scale a single night-map pixel can cover a whole neighborhood.
// Modulate the existing lights with fine warm and cool points. Mip filtering
// collapses the variation to a soft glow during the pullback.
function cityLights() {
  const size = 256, random = rng(801);
  const tile = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x + Math.floor(3 * Math.sin(y * .074));
    const arterial = (u + 2 * y) % 77 === 0 || (2 * x - y) % 119 === 0;
    const street = u % 5 === 0 || y % 7 === 0;
    const lit = arterial || random() < (street ? .48 : .13);
    tile[y * size + x] = lit ? 140 + 115 * random() : 10 + 35 * random();
  }
  const grid = new THREE.DataTexture(tile, size, size, THREE.RedFormat);
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping;
  grid.magFilter = THREE.LinearFilter;
  grid.minFilter = THREE.LinearMipmapLinearFilter;
  grid.generateMipmaps = true;
  grid.needsUpdate = true;
  return grid;
}

export function addEarth(globe, radius) {
  const loader = new THREE.TextureLoader();
  function atlas(name, color = false) {
    const map = loader.load(new URL('../assets/earth/' + name + '.webp', import.meta.url).href);
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 4;
    return { value: map };
  }
  const uniforms = {
    surface: atlas('surface', true),
    grid: { value: cityLights() },
    night: atlas('night', true),
    relief: atlas('relief-clouds'),
    sunward: { value: new THREE.Vector3(-0.65, 0.48, 0.58).normalize() },
  };
  const vertexShader = `
    varying vec2 geoUV;
    varying vec3 radial, towardEye;
    void main() {
      geoUV = uv;
      radial = normal;
      vec4 world = modelMatrix * vec4(position, 1.);
      towardEye = cameraPosition - world.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`;
  const header = `
    varying vec2 geoUV;
    varying vec3 radial, towardEye;
    uniform sampler2D surface, night, relief, grid;
    uniform vec3 sunward;`;
  function shell(name, scale, fragment, options = {}) {
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: header + fragment,
      ...options,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius * scale, 96, 64), mat);
    mesh.name = name;
    globe.add(mesh);
  }
  shell(
    'Continents, ocean and city lights',
    1,
    `
    void main() {
      vec3 n = normalize(radial), v = normalize(towardEye);
      vec3 terrain = texture2D(relief, geoUV).rgb;
      vec2 texel = vec2(1./2048., 1./1024.);
      vec2 slope = vec2(texture2D(relief, geoUV + vec2(texel.x,0.)).r,
                        texture2D(relief, geoUV + vec2(0.,texel.y)).r) - terrain.rr;
      vec3 east = normalize(vec3(n.z, 0., -n.x) + vec3(.00001,0.,0.));
      vec3 landNormal = normalize(n - east * slope.x * .8 - cross(east,n) * slope.y * .8);
      float light = dot(landNormal, sunward);
      float day = smoothstep(-.14, .18, light);
      vec3 albedo = texture2D(surface, geoUV).rgb;
      float cover = texture2D(relief, geoUV + .0018 * vec2(dot(sunward,east), dot(sunward,cross(east,n)))).b;
      vec3 lit = albedo * (.19 + 1.08 * max(light, 0.)) * (1. - .30 * smoothstep(.18,.9,cover));
      float glint = pow(max(0.,dot(n,normalize(sunward+v))), 70.) * (1.-terrain.g);
      vec3 cities = texture2D(night, geoUV).rgb * 1.82;
      float detail = 1. - smoothstep(1.5, 6.5, length(towardEye));
      if (detail > 0.) {
        float point = texture2D(grid, geoUV * vec2(164., 82.)).r;
        vec3 street = mix(vec3(.21,.18,.25), vec3(3.8,2.66,1.55), point);
        cities *= mix(vec3(1.), street, detail);
      }
      vec3 color = mix(albedo*.065 + cities, lit + vec3(.47,.57,.68)*glint, day);
      float rim = pow(1.-clamp(dot(v,n),0.,1.), 3.4);
      color += vec3(.038,.19,.48)*rim*(.15+.85*day);
      // Read cloud cover from the existing surface sample. The offset
      // sample already used for ground shadows gives a sunlit edge.
      float density = smoothstep(.17,.92,terrain.b);
      float daylight = smoothstep(-.18,.58,dot(n,sunward));
      vec3 cloud = mix(vec3(.035,.052,.092),vec3(.82,.88,.97),daylight);
      cloud *= .87 + .22 * clamp(terrain.b-cover+.34,0.,1.);
      gl_FragColor=vec4(mix(color,cloud,density*.70),1.);
    }`,
  );
  shell(
    'Atmospheric limb',
    1.023,
    `
    void main() {
      vec3 n=normalize(radial), v=normalize(towardEye);
      float rim=pow(1.-min(abs(dot(n,v)),1.),9.);
      float light=smoothstep(-.42,.5,dot(n,sunward));
      gl_FragColor=vec4(mix(vec3(.22,.082,.055),vec3(.12,.45,1.),light),rim*(.15+.8*light));
    }`,
    { transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending },
  );
  // The highlighted trip crosses a coast at night, where its light stands out.
  // The map of every cable stays in daylight.
  const day = uniforms.sunward.value.clone();
  // Push the sunrise to the far edge of the view.
  const night = new THREE.Vector3(0.85, 0.1, -0.7).normalize();
  return {
    setNight(on) {
      uniforms.sunward.value.copy(on ? night : day);
    },
  };
}
