/* Caustics: the moving net of light that sunlight makes on the sea floor after it passes through waves.
   addCaustics(material) patches a three.js standard/physical material so its up-facing parts catch that light.
   One shared clock drives every patched material: call tickCaustics(seconds) once a frame. */
import * as THREE from 'three';

const time = { value: 0 };
export function tickCaustics(t) { time.value = t; }

const GLSL = /* glsl */ `
uniform float uCauTime;
uniform float uCauScale;
uniform float uCauStrength;
uniform vec3 uCauColor;
varying vec3 vCauWorld;
vec2 cauHash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
/* distance between the nearest and second-nearest moving points: small along the borders of each cell */
float cauEdge(vec2 p,float t){
  vec2 g=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y)),h=cauHash(g+o);
    vec2 r=o+.5+.42*sin(t+6.2831*h)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}
  }
  return sqrt(d2)-sqrt(d1);
}
float causticAt(vec2 p,float t){
  p+=.35*sin(p.yx*1.3+t*.7);                       /* the waves above bend the net */
  float a=cauEdge(p,t),b=cauEdge(p*1.43+vec2(3.1,1.7),t*1.17+1.3);
  return exp(-a*10.)+.65*exp(-b*12.);
}
`;

export function addCaustics(material, { scale = 0.55, strength = 0.9, color = 0x9fd8ff } = {}) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prev) prev(shader, renderer);
    shader.uniforms.uCauTime = time;
    shader.uniforms.uCauScale = { value: scale };
    shader.uniforms.uCauStrength = { value: strength };
    shader.uniforms.uCauColor = { value: new THREE.Color(color) };
    material.userData.caustics = shader.uniforms;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCauWorld;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 cauW=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          cauW=instanceMatrix*cauW;
        #endif
        vCauWorld=(modelMatrix*cauW).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 upView=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
          float facing=smoothstep(.15,.85,dot(normal,upView));
          float fade=1.-smoothstep(18.,60.,length(vCauWorld-cameraPosition));
          float c=causticAt(vCauWorld.xz*uCauScale,uCauTime*.9);
          totalEmissiveRadiance+=uCauColor*diffuseColor.rgb*c*facing*fade*uCauStrength;
        }`,
      );
  };
  /* the cache key must still tell apart materials whose earlier patches differ */
  const ownKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey') ? material.customProgramCacheKey.bind(material) : null;
  material.customProgramCacheKey = () => (ownKey ? ownKey() : prev ? prev.toString() : '') + '|caustics';
  material.needsUpdate = true;
  return material;
}
