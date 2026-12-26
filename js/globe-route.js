// The trip across the globe is one pulse of gold light. A bright thread sits
// inside a soft halo, and a comet runs along it from home to the data center.
import * as THREE from 'three';

const SEGMENTS = 120;
const TRAVEL = 1.75; // seconds from one end to the other
const REST = 0.95; // the destination ring opens before the next pulse leaves

const smooth = THREE.MathUtils.smoothstep;

export function createGlobeRoute(globe, curve, glow) {
  const uniforms = {
    head: { value: 0 },
    reveal: { value: 0 },
    width: { value: 1 },
    gold: { value: new THREE.Color(0xffb02e) },
    glint: { value: new THREE.Color(0xfff3cf) },
  };
  const vertexShader = `
    uniform float width, radius, reveal;
    varying float along, facing;
    void main() {
      facing = abs(dot(normalize(normalMatrix*normal), normalize(-(modelViewMatrix*vec4(position,1.)).xyz)));
      along = uv.x;
      // Narrow the tube at street scale, then feather its advancing tip
      // underneath the envelope. Leave the endpoint markers round at rest.
      float tip = smoothstep(0., .037, reveal - along + .037 * smoothstep(.963, 1., reveal));
      vec3 p = position + normal * radius * (width * tip - 1.);
      gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  // The comet is brightest at its head and fades along the thread behind it.
  const comet = `
    varying float along, facing;
    uniform float head;
    uniform vec3 gold, glint;
    float comet() {
      float behind = head-along;
      return behind<0. ? exp(behind*70.) : exp(-behind*6.5);
    }`;
  function tube(radius, sides, fragmentShader, options) {
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, SEGMENTS, radius, sides),
      new THREE.ShaderMaterial({
        uniforms: { ...uniforms, radius: { value: radius } },
        vertexShader, fragmentShader: comet + fragmentShader, ...options,
      }),
    );
    mesh.userData.sides = sides;
    globe.add(mesh);
    return mesh;
  }
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const halo = tube(0.2, 14, `
    void main() {
      float body = pow(facing, 3.2);
      gl_FragColor = vec4(gold, body*(.20+.42*comet()));
      #include <colorspace_fragment>
    }`, additive);
  const thread = tube(0.036, 8, `
    void main() {
      vec3 light = mix(gold*1.15, glint*1.7, clamp(comet()*1.2,0.,1.));
      gl_FragColor = vec4(mix(gold*.55, light, smoothstep(.1,.7,facing)), 1.);
      #include <colorspace_fragment>
    }`, {});
  thread.name = 'Glowing route';
  halo.renderOrder = 1;
  thread.renderOrder = 2;

  const sprite = (color, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, fog: false, depthTest: false, ...additive }));
    s.scale.setScalar(size);
    s.renderOrder = 3;
    globe.add(s);
    return s;
  };
  const bloom = sprite(0xffb43c, 1.5);
  const spark = sprite(0xfff6dc, 0.62);

  // A thin crest with a faint wash of light inside it.
  const disc = new THREE.CircleGeometry(1, 72);
  const rings = [0, 1].map((end) => {
    const ring = new THREE.Mesh(
      disc,
      new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(end ? 0xffb53d : 0x55ccff) }, life: { value: 0 } },
        vertexShader: `
          varying vec2 p;
          void main() { p = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `
          varying vec2 p;
          uniform vec3 color;
          uniform float life;
          void main() {
            float r = length(p);
            float crest = exp(-pow((r-.93)*34.,2.));
            float wash = .34*pow(min(r/.93,1.),5.)*(1.-smoothstep(.92,.95,r));
            gl_FragColor = vec4(color, (crest+wash)*life);
            #include <colorspace_fragment>
          }`,
        ...additive,
      }),
    );
    curve.getPointAt(end, ring.position);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ring.position.clone().normalize());
    ring.visible = false;
    globe.add(ring);
    return ring;
  });

  let progress = 0;
  function setRoute(next) {
    progress = next;
    uniforms.reveal.value = next;
    for (const mesh of [halo, thread]) {
      mesh.geometry.setDrawRange(0, Math.floor(SEGMENTS * progress) * mesh.userData.sides * 6);
    }
  }
  setRoute(0);

  let since = 0;
  function openRing(ring, age, size) {
    ring.visible = age > 0 && age < 1;
    if (!ring.visible) return;
    ring.scale.setScalar(size * (0.15 + 0.85 * (1 - (1 - age) ** 2)));
    ring.material.uniforms.life.value = (1 - age) ** 1.4;
  }
  return {
    setRoute,
    get progress() {
      return progress;
    },
    // While the trip is being drawn, the light rides at its tip. Once it has
    // arrived, new pulses keep leaving home until the viewer moves on.
    tick(dt, { quiet, still, zoom, endpoint }) {
      uniforms.width.value = .19 + .81 * zoom;
      const arrived = progress >= 1;
      since = arrived && !still && !endpoint ? since + dt : 0;
      const beat = since % (TRAVEL + REST);
      const run = arrived && !still ? beat / TRAVEL : 1;
      const at = arrived ? Math.min(1, run) * progress : progress;
      const lit = still ? 0.55 : smooth(run, 0, 0.06) * (1 - smooth(run, 1, 1.28));
      uniforms.head.value = arrived && run > 1 ? 1 + (run - 1) * 0.55 : at;
      // The turning cable map can carry the route around the far side.
      halo.visible = !quiet;
      thread.material.depthTest = quiet;
      curve.getPointAt(at, bloom.position);
      spark.position.copy(bloom.position);
      // During the pullback the envelope itself is the leading marker.
      // A world-sized sprite here would cover it at street scale.
      const shown = arrived && !quiet && !endpoint ? lit : 0;
      bloom.visible = spark.visible = shown > 0.01;
      bloom.material.opacity = 0.4 * shown;
      spark.material.opacity = shown;
      if (endpoint && !quiet && arrived && !still) {
        const { pin, age } = endpoint;
        // Two ripples, one on the dot and one on the place name.
        rings[1 - pin].visible = false;
        openRing(rings[pin], (age * 2) % 1, 1.13);
        return;
      }
      openRing(rings[0], quiet || !arrived || still ? 0 : beat / 0.9, 0.95);
      openRing(rings[1], quiet || !arrived || still ? 0 : (beat - TRAVEL * 0.94) / 1.0, 1.45);
    },
  };
}
