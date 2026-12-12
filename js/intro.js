/* The opening screen: a small 3D model of the whole trip.
   A phone on the left, a cell tower, a cable through the sea, a data center on the right,
   and points of light flowing from the phone to the data center (gold) and back (blue).
   It sits far away from the rest of the world, so nothing else is in view. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {paintPhone,phoneLayout} from './phone-screen.js';
import {buildRouter} from './desk-router.js';
import {cableShip} from './cable-ship.js';
import {detailMiniatures} from './intro-miniatures.js';

export const INTRO_AT = new THREE.Vector3(-2000, 0, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createIntro(scene, glow, copy) {
  const root = new THREE.Group();
  root.name = 'Intro';
  root.position.copy(INTRO_AT);
  scene.add(root);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: o.r ?? .5, metalness: o.m ?? .2, envMapIntensity: o.env ?? .7,
    emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1});
  const add = (mesh, x, y, z, parent = root) => { mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  // Bake the soft footprint and the two pools of reflected light into the same
  // 128² floor texture. Its transparent perimeter blends into the studio sweep.
  const floorMap = canvasTex(128,128,(g,w,h)=>{
    const pool = (x,y,rx,ry,core,edge) => {
      g.save(); g.translate(x,y); g.scale(rx,ry);
      const gradient = g.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,core); gradient.addColorStop(1,edge);
      g.fillStyle=gradient; g.fillRect(-1,-1,2,2); g.restore();
    };
    pool(w/2,h/2,65,62,'#060f20','#08152800');
    pool(41,72,31,23,'#aa713755','#aa713700');
    pool(91,74,24,22,'#268dcb77','#268dcb00');
    g.filter='blur(2px)'; g.fillStyle='#010715e8'; g.fillRect(28,51,73,26);
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28,18),
    new THREE.MeshBasicMaterial({map:floorMap,transparent:true,depthWrite:false}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.675;root.add(floor);

  /* ---- the phone ---- */
  const phone = new THREE.Group();
  phone.position.set(-6.3, 1.90, 0); phone.rotation.set(-.08, .5, .04); root.add(phone);
  add(new THREE.Mesh(new RoundedBoxGeometry(1.6, 3.2, .2, 4, .12), mat(0x16181d, {r: .25, m: .9, env: 1.3})), 0, 0, 0, phone);
  const screenTex=canvasTex(phoneLayout.width,phoneLayout.height,()=>{});
  let phoneMode;
  function paintScreen(mode) {
    phoneMode=mode;
    const c=screenTex.image,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
    g.save();g.beginPath();g.roundRect(0,0,c.width,c.height,40);g.clip();
    paintPhone(g,c.width,c.height,copy,{mode,delivery:'sealed'},false,0,0);
    g.restore();screenTex.needsUpdate=true;
  }
  function setLanguage(ui) {
    copy=ui;
    paintScreen('draft');
  }
  paintScreen('draft');
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 2.98), new THREE.MeshBasicMaterial({map: screenTex, transparent: true, toneMapped: false, color: 0xe6e6e6}));
  screen.position.z = .104; phone.add(screen);
  const phoneLight = new THREE.PointLight(0xbfd6ff, 5, 9, 2); phoneLight.position.set(-5.4, 2.2, 1.6); root.add(phoneLight);

  /* ---- the cell tower, with radio rings spreading from its top ---- */
  const steel = mat(0x9aa3b0, {r: .4, m: .8, env: 1.1}), tower = new THREE.Group();
  tower.position.set(-2.4, 0, -.64); root.add(tower);
  // All truss members are copies of one hexagonal bar, with a different length and pose.
  const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),steel,36);
  bars.castShadow=true;tower.add(bars);
  const pose=new THREE.Object3D();
  let bar=0;
  const beam = (a,b,r) => {
    const d=b.clone().sub(a);
    pose.position.copy(a).addScaledVector(d,.5);
    pose.scale.set(r,d.length(),r);
    pose.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
    pose.updateMatrix();bars.setMatrixAt(bar++,pose.matrix);
  };
  const half = h => .62 - .5 * h / 3.7, corner = (h, i) => V([1, 1, -1, -1][i] * half(h), h, [1, -1, -1, 1][i] * half(h));
  for (let i = 0; i < 4; i++) {
    beam(corner(0, i), corner(3.7, i), .035);
    for (let l = 0; l < 4; l++) { beam(corner(l * .92 + .92, i), corner(l * .92 + .92, (i + 1) % 4), .018); beam(corner(l * .92, i), corner(l * .92 + .92, (i + 1) % 4), .016); }
  }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4; add(new THREE.Mesh(new THREE.BoxGeometry(.1, .62, .22), mat(0xeef0f3, {r: .5})), Math.cos(a) * .3, 3.55, Math.sin(a) * .3, tower).rotation.y = -a; }
  add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .6, 6), steel), 0, 4.0, 0, tower);
  const beacon = add(new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 12), mat(0, {e: 0xff4040, ei: 4})), 0, 4.32, 0, tower);
  const rings = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, .022, 6, 64), new THREE.MeshBasicMaterial({color: 0xffa23a, transparent: true, opacity: 0, depthWrite: false}));
    r.position.set(0, 3.75, 0); tower.add(r); return r;
  });

  /* ---- the data center ---- */
  const dc = new THREE.Group();
  dc.position.set(6.3, 0, 0); root.add(dc);
  add(new THREE.Mesh(new RoundedBoxGeometry(3.6, 2.4, 2.8, 3, .06), mat(0x182036, {r: .45, m: .5, env: 1})), 0, 1.2, 0, dc);
  const rackTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle='#050f1a';g.fillRect(0,0,w,h);
    for(let rack=0;rack<6;rack++) {
      const x=5+41*rack;
      g.fillStyle='#354655';g.fillRect(x,3,1,122);
      for(let unit=0;unit<10;unit++) {
        const y=7+unit*11;
        g.fillStyle='#243645';g.fillRect(x+3,y,35,9);
        g.fillStyle='#081220';g.fillRect(x+5,y+1,31,6);
        g.fillStyle='#475563';
        for(let k=0;k<8;k++) g.fillRect(x+6+k*2,y+2,1,5);
        g.fillStyle=(rack+unit*3)%7 ? '#62dbff' : '#ffb450';
        g.fillRect(x+31,y+3,3,3);
        if((rack+unit)%4) g.fillRect(x+26,y+3,2,3);
      }
    }
  });
  const racks = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.55), new THREE.MeshBasicMaterial({map: rackTex, toneMapped: false}));
  racks.position.set(0, 1.15, 1.405); dc.add(racks);
  const cyan = mat(0, {e: 0x35d6ff, ei: 2.4});
  add(new THREE.Mesh(new THREE.BoxGeometry(3.64, .05, .05), cyan), 0, 2.25, 1.41, dc);
  add(new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 2.84), cyan), -1.81, 2.25, 0, dc);
  /* glowing doorway on the side the light arrives at */
  [[0, 1.0, .46], [0, 1.0, -.46]].forEach(([x, y, z]) => add(new THREE.Mesh(new THREE.BoxGeometry(.05, 1.0, .05), cyan), -1.82 + x, y - .5, z, dc));
  add(new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .97), cyan), -1.82, 1.0, 0, dc);
  [[-.9, -.6], [.2, .5], [1.1, -.5]].forEach(([x, z]) => add(new THREE.Mesh(new THREE.BoxGeometry(.7, .32, .7), mat(0x3a4560, {r: .5, m: .5})), x, 2.56, z, dc));
  const dcLight = new THREE.PointLight(0x6bceff, 6, 10, 2); dcLight.position.set(5.2, 2.4, 2.4); root.add(dcLight);

  detailMiniatures(root, phone, tower, dc);
  const rockShip = cableShip(root);

  /* ---- the road the message takes ---- */
  const gateway=new THREE.Group();
  gateway.name='Home Wi-Fi router';gateway.position.set(-3.83,.055,.98);gateway.scale.setScalar(8);
  buildRouter(gateway,steel);root.add(gateway);
  const air = new THREE.CatmullRomCurve3([V(-5.68,2.55,.05), V(-5.1,2.67,.49), V(-4.41,2.22,.9), V(-3.83,.49,.98)],false,'centripetal');
  const ground = new THREE.CatmullRomCurve3([V(-3.83,.49,.98),V(-3.8,.17,.59),V(-3.6,.13,.38),V(-2,.13,.4),V(-1,.09,.89),V(-.42,-.085,.96),V(1,-.15,.39),V(2.33,-.095,-.39),V(2.92,.09,-.35),V(3.7,.13,-.25),V(4.3,.3,0),V(4.5,.52,0)],false,'centripetal');
  const cablePts=ground.getPoints(120);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 140, .055, 8), mat(0, {e: 0x35d6ff, ei: 1.5}));
  root.add(cable);
  const path = new THREE.CurvePath(); path.add(air); path.add(ground);
  const dots = (count, color, size) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({map: glow, color, size, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending}));
    pts.frustumCulled = false; root.add(pts); return pts;
  };
  const out = dots(84, 0xffc24d, .5), back = dots(36, 0x7fd4ff, .4), p = V(0, 0, 0);

  // Project the button from the painted screen into miniature coordinates.
  const onScreen = ({x,y}) => V((x/phoneLayout.width-.5)*screen.geometry.parameters.width,
    (.5-y/phoneLayout.height)*screen.geometry.parameters.height, screen.position.z+.04);
  const tap = new THREE.Mesh(new THREE.RingGeometry(.88,1,48),
    new THREE.MeshBasicMaterial({color:0x087dfc,transparent:true,depthWrite:false,toneMapped:false}));
  tap.position.copy(onScreen(phoneLayout.send));
  phone.add(tap);
  const toTable = point => point.applyQuaternion(phone.quaternion).add(phone.position);
  const send = toTable(tap.position.clone()), reply = toTable(onScreen(phoneLayout.reply));
  const paper=canvasTex(160,108,(g,w,h)=>{
    const paper=g.createLinearGradient(0,0,0,h);
    paper.addColorStop(0,'#ffeab4');paper.addColorStop(.56,'#e0af56');paper.addColorStop(1,'#ffe3a8');
    g.fillStyle=paper;g.beginPath();g.roundRect(3,3,w-6,h-6,8);g.fill();
    g.fillStyle='#fff3d4';g.shadowColor='#693613';g.shadowBlur=6;g.shadowOffsetY=4;
    g.beginPath();g.moveTo(4,6);g.lineTo(w/2,h*.61);g.lineTo(w-4,6);g.closePath();g.fill();
  });
  const letter=new THREE.Sprite(new THREE.SpriteMaterial({map:paper,transparent:true,depthWrite:false,toneMapped:false}));
  letter.scale.set(1.12,.76,1);root.add(letter);
  function tick(t, progress, opening) {
    rockShip(t);
    const returning = opening?.phase === 'reply';
    // This is the Wi-Fi route. Leave the broadcast rings to the wide recap.
    tower.scale.setScalar(opening ? .53 : 1);
    tap.visible=opening?.tap>0 && opening.tap<1;
    if(tap.visible){
      tap.scale.setScalar(.06+opening.tap*.28);
      tap.material.opacity=1-opening.tap;
    }
    const delivered = returning && progress < .02;
    const mode = delivered ? 'answer' : opening?.tap > .75 ? 'sent' : 'draft';
    if (mode !== phoneMode) paintScreen(mode);
    path.getPointAt(progress,letter.position);
    letter.position.y=Math.max(.075,letter.position.y)+.56;letter.position.z+=.32;
    const lift = opening ? THREE.MathUtils.smoothstep(progress,0,.09) : 1;
    letter.position.lerp(returning ? reply : send,1-lift);
    letter.scale.set(1.12*lift,.76*lift,1);
    if(returning) letter.material.color.setRGB(.1,.65,3);
    else letter.material.color.setHex(0xffffff);
    letter.material.opacity=THREE.MathUtils.smoothstep(Math.min(progress,1-progress),0,.045);
    /* packets of gold light leave the phone one after another; blue ones come back */
    out.visible=!opening || (!returning && progress>.06);
    back.visible=!opening || (returning && progress>0);
    out.material.size=opening ? .29 : .5;
    back.material.size=opening ? .31 : .4;
    const a = out.geometry.attributes.position, b = back.geometry.attributes.position;
    if(out.visible) for (let i = 0; i < a.count; i++) {
      const u = (t * .085 + Math.floor(i / 7) / 12 - (i % 7) * .0075 + 10) % 1;
      path.getPointAt(u, p); a.setXYZ(i, p.x, p.y, p.z);
    }
    if(back.visible) for (let i = 0; i < b.count; i++) {
      const u = 1 - ((t * .085 + Math.floor(i / 6) / 6 - (i % 6) * .0075 + .04 + 10) % 1);
      path.getPointAt(u, p); b.setXYZ(i, p.x, p.y + .2, p.z - .12);
    }
    a.needsUpdate=out.visible;
    b.needsUpdate=back.visible;
    rings.forEach((r, i) => {
      r.visible=!opening;
      const k = (t * .45 + i / 3) % 1;
      r.scale.setScalar(.25 + 1.5 * k);
      r.material.opacity = .7 * (1 - k);
    });
    beacon.material.emissiveIntensity = Math.sin(t * 4) > 0 ? 4.5 : .6;
    dcLight.intensity = 6 + Math.sin(t * 2.3) * 1.2;
    /* a slow turn of the whole model, so its depth shows */
    root.rotation.y = Math.sin(t * .22) * .13 * (opening?.pullback ?? 1);
  }
  return {root, tick, setLanguage};
}
