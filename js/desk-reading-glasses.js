import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rigidParts } from './rigid-parts.js';

export function readingGlasses(parent, brass, reflections) {
  parent.name = 'Folded reading glasses on a pocket notebook';
  const parts = rigidParts(parent);
  const mat = (color, roughness) => new THREE.MeshStandardMaterial({color,roughness});
  const linen = mat(0x254749,.91), paper = mat(0xe1d4b2,.91), leather = mat(0x614832,.64);
  const block = (x,y,z,w,h,d,r,finish) => parts.add(new RoundedBoxGeometry(w,h,d,2,r),finish,x,y,z);
  block(0,.002,0,.158,.004,.102,.002,linen);
  block(.001,.007,0,.152,.008,.098,.002,paper);
  block(0,.013,0,.158,.004,.102,.002,linen);
  block(.061,.0155,0,.007,.0016,.102,.0006,leather);
  const glass = new THREE.MeshPhysicalMaterial({color:0xd6e6e0,roughness:.1,metalness:.12,
    clearcoat:1,transparent:true,opacity:.21,envMap:reflections,depthWrite:false});
  function wire(points,r,finish,closed=false) {
    const curve=new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a)),closed);
    parts.add(new THREE.TubeGeometry(curve,closed?48:18,r,7,closed),finish);
  }
  for(const sign of [-1,1]) {
    const points=[];
    const cx=sign*.0295,cy=.0245;
    for(let i=0;i<40;i++) {
      const a=i*Math.PI/20;
      const z=.019*Math.sin(a);
      points.push([cx+.0255*Math.cos(a)*(1+.09*Math.sin(a)),cy-z*.20,z]);
    }
    wire(points,.00135,brass,true);
    const lens=new THREE.SphereGeometry(1,28,12).scale(.0253,.00086,.0189);
    parts.add(lens,glass,cx,cy,0,.197);
    wire([[sign*.054,.025,-.003],[sign*.058,.023,-.007],[sign*.049,.021,-.026],
      [-sign*.010,.018,-.029],[-sign*.032,.017,-.021]],.0014,brass);
    wire([[-sign*.005,.0185,-.029],[-sign*.021,.0175,-.027],[-sign*.034,.017,-.020]],.0021,leather);
  }
  wire([[-.006,.026,-.004],[0,.03,-.009],[.006,.026,-.004]],.0013,brass);
  parts.finish();
  for(const m of parent.children) if(m.material===glass) m.castShadow=false;
}
