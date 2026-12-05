import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;
const v = (x,y,z) => new THREE.Vector3(x,y,z);
const skinVaryings = 'varying vec3 skinPoint; varying float skinCoverage;';
const skinNoise = `
  float hashSkin(vec3 p) {
    p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float tissue(vec3 p) {
    vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(hashSkin(i),hashSkin(i+vec3(1,0,0)),f.x),
                   mix(hashSkin(i+vec3(0,1,0)),hashSkin(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hashSkin(i+vec3(0,0,1)),hashSkin(i+vec3(1,0,1)),f.x),
                   mix(hashSkin(i+vec3(0,1,1)),hashSkin(i+vec3(1,1,1)),f.x),f.y),f.z);
  }`;

// Benthic octopuses rest on their arms. Model each pose on its patch of sediment
// so the arm bases bear the animal's weight while individual tips explore.
export function createBenthicOctopuses(parent, bedHeight, contactMap) {
  const time = {value:0};
  const material = new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.53, side:THREE.DoubleSide, envMapIntensity:.34
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n'+skinVaryings+'\n'+skinNoise)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pigmentation=tissue(skinPoint*13.)*.7+tissue(skinPoint*39.)*.3;
        float grain=tissue(skinPoint*180.);
        float resolvable=1.-smoothstep(.002,.012,length(fwidth(skinPoint)));
        float flecks=smoothstep(.59,.78,grain)*resolvable;
        vec3 dermis=mix(vec3(.54,.40,.39),vec3(1.26,1.12,1.04),smoothstep(.20,.76,pigmentation));
        diffuseColor.rgb*=mix(vec3(1.),dermis*(1.-.27*flecks),skinCoverage);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Low, uneven papillae break up the highlight at close range.
        float relief=(pigmentation*.0012+grain*.00021)*resolvable*skinCoverage;
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        normal=normalize(max(abs(det),1.e-9)*normal-sign(det)*(dFdx(relief)*a+dFdy(relief)*b));`);
    shader.uniforms.octopusTime = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nuniform float octopusTime; attribute vec3 motion; attribute float skinMask;\n'+skinVaryings)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        skinPoint=position; skinCoverage=skinMask;
        float reach=motion.y, phase=motion.z;
        float breath=motion.x*sin(octopusTime*1.48+phase);
        transformed.y+=.009*breath;
        transformed.z+=position.z*.045*breath;
        float curl=sin(octopusTime*(.53+.12*cos(phase))+phase-4.*reach);
        transformed.y+=reach*reach*(.021+.020*curl);
        transformed.xz+=reach*reach*.029*vec2(cos(phase),sin(phase))*curl;`);
  };
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map:contactMap, color:0x162c32, transparent:true, opacity:.5, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-1
  });
  const sites = [[164.2,1.55,1.10,-.6],[193,-1.5,1.24,-2.3],[219,1.65,.98,1.7]];
  sites.forEach(([x,z,scale,yaw],variant)=>{
    const parts=[], color=new THREE.Color();
    const base=bedHeight(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
    const ground=(px,pz)=>(bedHeight(x+scale*(c*px+s*pz),z+scale*(c*pz-s*px))-base)/scale;
    function surface(rows,cols,point) {
      const positions=[],colors=[],motion=[],coverage=[],indices=[];
      for(let j=0;j<=rows;j++) for(let k=0;k<=cols;k++) {
        const [p,tint,shade,breath,reach,phase]=point(j/rows,k/cols);
        positions.push(p.x,p.y,p.z);
        color.setHex(tint).multiplyScalar(shade);
        colors.push(color.r,color.g,color.b);
        motion.push(breath,reach,phase+variant*2.3);coverage.push(tint===skin?1:0);
        if(j&&k) {
          const b=j*(cols+1)+k;
          indices.push(b-cols-2,b-1,b,b-cols-2,b,b-cols-1);
        }
      }
      const g=new THREE.BufferGeometry();
      for(const [name,data] of [['position',positions],['color',colors],['motion',motion]])
        g.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
      g.setAttribute('skinMask',new THREE.Float32BufferAttribute(coverage,1));
      g.setIndex(indices);
      parts.push(g);
    }
    const skin=[0xb98d86,0xbc8573,0xb59a92][variant];
    function oval(center,radii,tint) {
      surface(12,24,(u,w)=>{
        const a=tau*w,h=Math.PI*u,r=Math.sin(h);
        return [v(center.x+radii.x*r*Math.cos(a),center.y+radii.y*Math.cos(h),
          center.z+radii.z*r*Math.sin(a)),tint,.94+.06*Math.cos(h),0,0,0];
      });
    }
    // One continuous profile narrows at the mantle opening, then widens
    // into the head. Fine mottling follows the skin across the neck.
    const profile=new THREE.CatmullRomCurve3([
      v(-.55,.16,.003),v(-.48,.18,.095),v(-.34,.203,.17),v(-.19,.208,.171),
      v(-.08,.185,.142),v(-.018,.174,.116),v(.06,.167,.143),v(.14,.151,.124),v(.23,.122,.052),v(.25,.12,.003)
    ]);
    surface(46,56,(u,w)=>{
      const p=profile.getPoint(u),a=tau*w;
      const y=p.y+p.z*Math.cos(a),z=p.z*Math.sin(a);
      const fleck=Math.sin(43*p.x+11*z)*Math.cos(39*y-16*z)+.5*Math.sin(83*z+17*y);
      const bumps=1+.026*fleck;
      return [v(p.x,p.y+p.z*Math.cos(a)*bumps,z*bumps),skin,
        .79+.13*Math.cos(a)+.10*fleck,1-THREE.MathUtils.smoothstep(u,.38,.61),0,0];
    });
    for(const side of [-1,1]) {
      oval(v(.088,.212,side*.103),v(.067,.062,.050),skin);
      oval(v(.105,.218,side*.143),v(.039,.032,.026),0xc9ae7e);
      oval(v(.108,.218,side*.164),v(.027,.009,.010),0x201c22);
      oval(v(.117,.228,side*.163),v(.006,.004,.003),0xd4c6ae);
      oval(v(.093,.248,side*.138),v(.046,.012,.024),skin);
    }
    // Each arm has its own bend, taper and rolled tip; the web spans
    // their muscular roots only. Suckers follow the turning oral surface.
    const angles=[-2.72,-1.86,-1.03,-.36,.32,1.02,1.82,2.68];
    const arms=angles.map((a,k)=>{
      const phase=k*2.19+.93*variant,turn=Math.sin(phase+.8),len=.62+.16*Math.cos(phase);
      const points=[v(.105+.067*Math.cos(a),.14,.067*Math.sin(a))];
      for(let n=1;n<=28;n++) {
        const t=n/28,dir=a+.44*Math.sin(t*4+phase)+turn*5.25*t**2;
        const p=points[n-1],tip=THREE.MathUtils.smoothstep(t,.62,1);
        points.push(v(p.x+len/28*Math.cos(dir),
          .017+.128*(1-t)**3+.025*(1-t)+(.021+.115*(.5+.5*turn))*tip*tip,
          p.z+len/28*Math.sin(dir)));
      }
      return new THREE.CatmullRomCurve3(points);
    });
    const ring=(arm,t)=>{
      const tangent=arm.getTangent(t);
      const side=v(-tangent.z,0,tangent.x).normalize();
      return {center:arm.getPoint(t),side,up:side.clone().cross(tangent).normalize()};
    };
    arms.forEach((arm,k)=>{
      const phase=angles[k]+k*.37;
      const radius=t=>.064*(1-t)**.88+.002;
      const frames=Array.from({length:31},(_,j)=>ring(arm,j/30));
      surface(30,14,(t,w)=>{
        const {center,side,up}=frames[Math.round(t*30)],a=tau*w,r=radius(t);
        const pos=center.clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*.78*Math.sin(a));
        return [pos,skin,.84+.13*Math.sin(a)+.05*Math.sin(t*31+k),0,t,phase];
      });
      const next=arms[(k+1)%arms.length];
      surface(6,10,(w,t)=>{
        const reach=t*(.235-.12*Math.sin(w*Math.PI));
        const p=arm.getPoint(reach).lerp(next.getPoint(reach),w);
        p.y+=.027*(1-t)+.018*Math.sin(Math.PI*w);
        return [p,skin,.83+.14*(1-t),0,reach,phase];
      });
      for(let n=0;n<11;n++) {
        const t=.13+n*.073,r=radius(t),{center,side,up}=ring(arm,t);
        const oral=side.multiplyScalar(k%2?1:-1).addScaledVector(up,-.48+.9*t).normalize();
        center.addScaledVector(oral,r*.92);
        const lengthwise=arm.getTangent(t),across=oral.clone().cross(lengthwise).normalize();
        const lip=.018*(1-t)**.72+.002;
        surface(3,10,(u,w)=>{
          const i=Math.round(3*u),a=tau*w,br=[1,.85,.53,.02][i]*lip;
          const p=center.clone().addScaledVector(lengthwise,br*Math.cos(a))
            .addScaledVector(across,br*Math.sin(a)).addScaledVector(oral,[0,.33,.29,.04][i]*lip);
          return [p,i<2?0xd6b8a5:0xad837b,1,0,t,phase];
        });
      }
    });
    const g=mergeGeometries(parts);parts.forEach(part=>part.dispose());
    const points=g.attributes.position;
    for(let i=0;i<points.count;i++){
      const px=points.getX(i),pz=points.getZ(i);
      points.setY(i,points.getY(i)+ground(px,pz));
    }
    g.computeVertexNormals();
    const animal=new THREE.Mesh(g,material);
    const footprint=new THREE.PlaneGeometry(1.45,.87,12,8);
    footprint.rotateX(-Math.PI/2);footprint.translate(-.05,0,0);
    const floor=footprint.attributes.position;
    for(let i=0;i<floor.count;i++) floor.setY(i,ground(floor.getX(i),floor.getZ(i))+.013);
    animal.add(new THREE.Mesh(footprint,shadowMaterial));
    animal.name='Benthic octopus '+(variant+1);
    animal.position.set(x,base+.005,z);animal.rotation.y=yaw;animal.scale.setScalar(scale);
    parent.add(animal);
  });
  return t=>{time.value=t;};
}
