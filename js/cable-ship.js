// A cable-laying vessel for the coastal section of the tabletop model.
import * as THREE from 'three';
import { rigidParts } from './rigid-parts.js';

export function cableShip(parent) {
  const ship = new THREE.Group();
  ship.name = 'Cable ship at the landing site';
  ship.position.set(1.18, .16, -.88);
  ship.rotation.y = -.22;
  parent.add(ship);
  const parts = rigidParts(ship);
  const finish = color => new THREE.MeshStandardMaterial({ color, roughness: .58, metalness: .17 });
  const hull = finish(0x254457), deck = finish(0xb6a487), ivory = finish(0xe8e3d4);
  const red = finish(0xb9593b), glass = finish(0x204451), ochre = finish(0xd6a14e);
  const box = (mat,x,y,z,w,h,d) => parts.add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  function rail(mat,a,b,r) {
    const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start);
    const g = new THREE.CylinderGeometry(r,r,delta.length(),8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize()));
    g.translate(...start.addScaledVector(delta,.5).toArray());
    parts.add(g,mat);
  }
  // Station sections give the bow flare, flat working stern and a sheer line.
  const stations = [[-.90,.235,.22],[-.72,.29,.223],[.31,.30,.23],[.62,.24,.25],[.84,.13,.286],[.97,.012,.32]];
  const skin = [], cap = [];
  function quad(target,a,b,c,d) {target.push(...a,...b,...c,...a,...c,...d);}
  for(let i=1;i<stations.length;i++) {
    const [a,wa,ha] = stations[i-1], [b,wb,hb] = stations[i];
    for(const s of [-1,1]) quad(skin,[a,-.064,s*wa*.66],[b,-.064,s*wb*.66],[b,hb,s*wb],[a,ha,s*wa]);
    quad(cap,[a,ha,-wa],[a,ha,wa],[b,hb,wb],[b,hb,-wb]);
  }
  quad(skin,[-.90,-.064,-.155],[-.90,-.064,.155],[-.9,.22,.235],[-.9,.22,-.235]);
  for(const [vertices,mat] of [[skin,hull],[cap,deck]]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;ship.add(mesh);
  }
  box(ivory,.36,.359,0,.59,.26,.46);
  box(ivory,.39,.52,0,.54,.11,.48);
  for(const s of [-1,1]) for(let j=0;j<4;j++) box(glass,.19+j*.115,.521,s*.242,.093,.067,.009);
  box(glass,.664,.521,0,.012,.068,.406);
  box(red,.39,.584,0,.61,.034,.52);
  box(red,.014,.447,0,.106,.272,.14);
  box(hull,.014,.582,0,.11,.042,.15);
  rail(ivory,[.44,.60,0],[.44,.88,0],.017);
  rail(ivory,[.44,.78,-.13],[.44,.78,.13],.018);
  for(const s of [-1,1]) {
    rail(ochre,[-.84,.23,s*.22],[-.71,.59,s*.22],.031);
    rail(ochre,[-.49,.23,s*.22],[-.71,.59,s*.22],.022);
    for(const x of [-.80,-.53,-.22]) rail(ivory,[x,.23,s*.263],[x,.325,s*.263],.01);
    rail(ivory,[-.81,.327,s*.263],[-.18,.327,s*.263],.011);
  }
  rail(ochre,[-.71,.59,-.25],[-.71,.59,.25],.034);
  for(const z of [-.14,.14]) parts.add(new THREE.CylinderGeometry(.138,.138,.027,18),ochre,-.30,.362,z,Math.PI/2);
  for(let j=0;j<10;j++) parts.add(new THREE.TorusGeometry(.095,.014,5,18),hull,-.30,.362,-.116+j*.026);
  parts.finish();
  return t => {ship.rotation.z = .015*Math.sin(t*.91);ship.position.y=.16+.012*Math.sin(t*1.18);};
}
