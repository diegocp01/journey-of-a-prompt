import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One skin carries the mantle, paired fins, web and eight curling arms.
// Deformation weights keep the eyes still while the fins propel the animal.
export function driftingOctopuses(parent, bedHeight) {
  const parts=[], tau=2*Math.PI;
  const color=new THREE.Color();
  function surface(rows,cols,sample) {
    const pos=[],tints=[],weights=[],indices=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const [x,y,z,hex,shade,fin,arm]=sample(j/rows,i/cols);
      pos.push(x,y,z);color.setHex(hex).multiplyScalar(shade);
      tints.push(color.r,color.g,color.b);weights.push(fin,arm);
      if(j && i) {
        const b=j*(cols+1)+i;
        indices.push(b-cols-2,b-1,b,b-cols-2,b,b-cols-1);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    g.setAttribute('flex',new THREE.Float32BufferAttribute(weights,2));
    g.setIndex(indices);g.computeVertexNormals();parts.push(g);
  }
  function oval(cx,cy,cz,rx,ry,rz,hex) {
    surface(18,30,(u,v)=>{
      const a=tau*v,h=Math.PI*u,ring=Math.sin(h);
      return [cx+rx*ring*Math.cos(a),cy+ry*Math.cos(h),cz+rz*ring*Math.sin(a),hex,
        .89+.11*Math.cos(h)+.016*Math.sin(a*13)*ring,0,0];
    });
  }
  // A single continuous mantle tapers into the head. Speckled patches follow
  // its surface, and the paired eyes emerge from the forward flanks.
  surface(40,60,(u,v)=>{
    const h=Math.PI*u,a=tau*v,ring=Math.sin(h);
    const taper=.84+.16*Math.cos(h);
    const freckles=.5+.5*Math.sin(67*a+5*Math.sin(h*16))*Math.sin(53*h+5*Math.cos(a*13));
    return [-.067*Math.cos(h)+.19*taper*ring*Math.cos(a),.178+.236*Math.cos(h),
      .165*ring*Math.sin(a),0xbd8170,.72+.16*(1-u)+.11*freckles+.11*Math.sin(3*a+h)*ring,0,0];
  });
  for(const side of [-1,1]){
    oval(.113,.099,side*.106,.039,.040,.031,0xb87a68);
    oval(.123,.103,side*.126,.028,.028,.020,0xaa946a);
    oval(.128,.104,side*.141,.020,.010,.009,0x19262d);
    surface(16,18,(u,v)=>{
      const s=2*v-1, radius=.098*Math.sin(Math.PI*u)**.62;
      return [-.035-.088*u+s*radius,.255+.13*u-.047*u*u+.031*(1-s*s),
        side*(.118+.23*u),0xc98d7a,.74+.16*(1-s*s)+.09*Math.cos(s*17)*u,u*u,0];
    });
  }
  function radial(t,a) {
    const lobes=.5+.5*Math.cos(8*a);
    const r=.082+.198*t+.122*t*t*lobes;
    return [.033*(1-t)+r*Math.cos(a),.060-.22*t-.087*t*t*lobes,r*Math.sin(a)];
  }
  surface(15,96,(t,s)=>[...radial(t,tau*s),0xc98577,.82+.16*(1-t)+.12*Math.cos(8*tau*s)*t,0,t]);
  for(let k=0;k<8;k++) {
    const a=k*tau/8, [x,y,z]=radial(1,a),turn=k%2?1:-1;
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x*.81,y+.069,z*.81),new THREE.Vector3(x,y,z),
      new THREE.Vector3(x*1.13,y-.067,z*1.13),
      new THREE.Vector3(x*1.20-.051*turn*Math.sin(a),y-.12+.014*k,z*1.20+.051*turn*Math.cos(a))]);
    const basis=curve.computeFrenetFrames(20,false);
    surface(20,10,(u,v)=>{
      const i=Math.round(u*20),r=.029*(1-u)**.68+.001;
      const p=curve.getPointAt(u).addScaledVector(basis.normals[i],r*Math.cos(tau*v))
        .addScaledVector(basis.binormals[i],r*Math.sin(tau*v));
      return [p.x,p.y,p.z,0xc68473,.92+.08*Math.sin(tau*v),0,.81+.19*u];
    });
  }
  const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  const time={value:0};
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58,side:THREE.DoubleSide,envMapIntensity:.27});
  material.onBeforeCompile=shader=>{
    shader.uniforms.diveTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nuniform float diveTime; attribute vec2 flex;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float beat=diveTime*2.1+instanceMatrix[3].x;
        transformed.y+=flex.x*.12*sin(beat+.5*flex.x)+flex.y*.015*sin(beat+position.x*6.);
        transformed.z+=sign(position.z)*flex.x*.045*cos(beat);
        transformed.xz*=1.+flex.y*.09*sin(beat-.8*flex.y);`);
  };
  const animals=new THREE.InstancedMesh(geometry,material,3);
  animals.name='Finning deep-sea octopuses';animals.frustumCulled=false;
  parent.add(animals);
  const pose=new THREE.Object3D();
  const sites=[[151.4,-1.6,.91],[193,-1.7,1.08],[220,1.85,.84]];
  return t=>{
    time.value=t;
    sites.forEach(([x,z,s],i)=>{
      pose.position.set(x+.22*Math.sin(t*.25+i),bedHeight(x,z)+.96+.090*Math.sin(t*.72+i),z+.13*Math.cos(t*.31+i));
      pose.rotation.set(.04*Math.sin(t*.72+i),-2.48+i*.24,.08*Math.cos(t*.42+i));
      pose.scale.setScalar(s);pose.updateMatrix();animals.setMatrixAt(i,pose.matrix);
    });
    animals.instanceMatrix.needsUpdate=true;
  };
}
