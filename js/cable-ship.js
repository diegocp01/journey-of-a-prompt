// A cable-laying vessel for the coastal section of the tabletop model.
import * as THREE from 'three';
import { rigidParts } from './rigid-parts.js';

export function cableShip(parent) {
  const ship = new THREE.Group();
  ship.name = 'Cable ship at the landing site';
  parent.add(ship);
  const parts = rigidParts(ship);
  const finish = color => new THREE.MeshStandardMaterial({ color, roughness: .58, metalness: .17 });
  const hull = finish(0x1d3945), deck = finish(0xbd9f71), ivory = finish(0xf9efdb);
  const red = finish(0xc44023), glass = finish(0x163548), ochre = finish(0xe9a139);
  const box = (mat,x,y,z,w,h,d) => parts.add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  function rail(mat,a,b,r) {
    const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start);
    const g = new THREE.CylinderGeometry(r,r,delta.length(),6,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize()));
    g.translate(...start.addScaledVector(delta,.5).toArray());
    parts.add(g,mat);
  }
  // Station sections give the bow flare, flat working stern and a sheer line.
  const stations = [
    [-.9,.235,.22],[-.72,.29,.223],[-.13,.306,.225],[.31,.30,.23],
    [.5,.273,.24],[.65,.22,.255],[.81,.142,.275],[.91,.068,.298],[.97,0,.32],
  ];
  // Strakes follow the widening bow. The red antifouling paint continues
  // below the moving waterline so the vessel stays seated as it rolls.
  const strakes = [
    [-.117, .59, 0x852217], [.042, .87, 0x162c42], [.101, .95, 0xf7e8c2],
    [.123, .97, 0x1b4055], [.193, .99, 0xe8a12e], [.22, 1, 0],
  ];
  const positions = [], colors = [];
  function panel(a,b,c,d,paint) {
    const tint = new THREE.Color(paint);
    for(const p of [a,b,c,a,c,d]) {
      positions.push(...p);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  function point([x,beam,h],side,level) {
    const [y,w] = strakes[level];
    return [x, y + Math.max(0, y/.22) * (h-.22), side * w * beam];
  }
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1], b=stations[i];
    for(let j=0;j<strakes.length-1;j++) {
      const paint=strakes[j][2];
      panel(point(a,1,j), point(b,1,j), point(b,1,j+1), point(a,1,j+1), paint);
      panel(point(b,-1,j), point(a,-1,j), point(a,-1,j+1), point(b,-1,j+1), paint);
      if(i===1) panel(point(a,-1,j), point(a,1,j), point(a,1,j+1), point(a,-1,j+1), paint);
    }
    panel(point(a,-1,5), point(a,1,5), point(b,1,5), point(b,-1,5), 0xb09061);
  }
  const skin=new THREE.BufferGeometry();
  skin.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  skin.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  skin.computeVertexNormals();
  const plating=finish(0xffffff);
  plating.vertexColors=true;
  parts.add(skin,plating);
  box(ivory,.36,.359,0,.59,.26,.46);
  box(ochre,.365,.451,0,.62,.036,.505);
  box(ivory,.39,.52,0,.54,.11,.48);
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++) box(glass,.142+.096*i,.358,side*.232,.049,.055,.009);
    box(hull,.33,.264,side*.237,.52,.018,.016);
    rail(ivory,[.69,.34,side*.195],[.928,.38,side*.042],.009);
    rail(ivory,[.69,.257,side*.195],[.69,.34,side*.195],.009);
    rail(ivory,[.928,.299,side*.042],[.928,.38,side*.042],.009);
    for(const x of [-.61,-.43,-.075]){
      parts.add(new THREE.CylinderGeometry(.025,.025,.02,8),ivory,x,.158,side*.30,Math.PI/2);
    }
    box(deck,-.3,.238,side*.144,.325,.03,.056);
    rail(ochre,[-.40,.242,side*.158],[-.30,.362,side*.158],.016);
    rail(ochre,[-.19,.242,side*.158],[-.30,.362,side*.158],.016);
    rail(hull,[-.3,.362,side*.15],[-.3,.362,side*.186],.035);
  }
  for(const s of [-1,1]) for(let j=0;j<4;j++) box(glass,.19+j*.115,.521,s*.242,.093,.067,.009);
  box(glass,.664,.521,0,.012,.068,.406);
  box(red,.39,.584,0,.61,.034,.52);
  box(red,.014,.447,0,.106,.272,.14);
  box(hull,.014,.582,0,.11,.042,.15);
  rail(ivory,[.44,.60,0],[.44,.88,0],.017);
  rail(ivory,[.44,.78,-.13],[.44,.78,.13],.018);
  box(ivory,.258,.654,0,.21,.058,.054);
  box(hull,.258,.61,0,.07,.034,.067);
  box(red,.44,.875,0,.046,.046,.046);
  rail(ivory,[.51,.602,-.12],[.51,.721,-.12],.009);
  rail(ochre,[-.71,.59,0],[-.30,.466,0],.009);
  rail(hull,[-.71,.59,0],[-.71,.416,0],.008);
  box(ochre,-.71,.404,0,.045,.057,.05);
  for(const s of [-1,1]) {
    rail(ochre,[-.84,.23,s*.22],[-.71,.59,s*.22],.031);
    rail(ochre,[-.49,.23,s*.22],[-.71,.59,s*.22],.022);
    for(const x of [-.80,-.53,-.22]) rail(ivory,[x,.23,s*.263],[x,.325,s*.263],.01);
    rail(ivory,[-.81,.327,s*.263],[-.18,.327,s*.263],.011);
  }
  rail(ochre,[-.71,.59,-.25],[-.71,.59,.25],.034);
  for(const z of [-.14,.14]) parts.add(new THREE.CylinderGeometry(.138,.138,.027,18),ochre,-.30,.362,z,Math.PI/2);
  parts.add(new THREE.CylinderGeometry(.105,.105,.26,18,1,true),hull,-.30,.362,0,Math.PI/2);
  for(let j=0;j<5;j++) parts.add(new THREE.TorusGeometry(.104,.012,4,14),red,-.30,.362,-.105+j*.052);
  parts.finish();
  return ship;
}
