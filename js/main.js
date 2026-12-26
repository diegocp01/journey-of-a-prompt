import {updateScans} from './scan-lod.js';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {coastalWater} from './coastal-water.js';
import {appCopy} from './copy.js';
import {createNarration} from './narration.js';
import { cues, introAt, recapAt, fiberAt, tokensAt, predictionAt, routeAt, shoreAt, replyAt } from './voice-cues.mjs';
import {createHand,HP} from './hand.js';
import {addPhoneHardware} from './handset.js';
import {createPhotoGrip} from './phone-grip.js';
import {paintPhone,phoneLayout,phoneMapFragment} from './phone-screen.js';
import {createForest,scatter,createClouds,tickNature,landGround,distantRidges} from './nature.js';
import {createCity} from './city.js';
import {createFloridaTrees} from './florida-trees.js';
import {createProviderStreet,onProviderStreet,providerPlanting} from './provider-street.js';
import {byteHardware} from './byte-stage.js';
import {makeEnvelope} from './envelope.js';
import {addEarth} from './earth.js';
import {createGlobeRoute} from './globe-route.js';
import {createIntro,INTRO_AT} from './intro.js';
import {createCableCutaway,CUT_AT,CUT_SHOTS,JACKET_RADIUS} from './cable-cutaway.js';
import {tickCaustics} from './caustics.js';
import {seaDetail,hallDetail} from './detail.js';
import {createWritingDesk} from './writing-desk.js';
import {cableCorridor} from './right-of-way.js';
import {buildTowerHardware, dressTowerCabinet, dressRoadsideNode, dressLandingStation} from './field-equipment.js';
import {createHomeDetails,inCottageParcel} from './home.js';

import {bedHeight,SUBMERGED_LAYER} from './seafloor.js';
import {seaY,cableRoute,CABLE_RADIUS as seaCableRadius} from './cable-profile.mjs';
import {armouredCableMaterial} from './subsea-hardware.js';
import {boardSpace, showChipLesson, hideChipLesson, updateTokenLesson, layoutTokenControls} from './chip-lesson.js';
import {BOARD} from './gpu-board.js';
import {createChipWorld} from './chip-world.js';
import {createCapitalModels} from './capital-models.js';
import {lobbyTerrazzo, rackFront, rackRear, acceleratorRack, securityVestibule, serviceAisle, chillerGuards, facilityEntrance} from './data-center.js';
import {tokenHousing, fingerprintSockets, scoreTracks, predictionLayers, displayCell} from './model-pieces.js';

/* =====================================================================
   COPY
   ===================================================================== */
/* all on-screen text lives in copy.js */
const DNS_ROWS=[["maps.example","203.0.113.20"],["mail.example","198.51.100.7"],["video.example","203.0.113.88"],["chatgpt.com","104.18.32.47"],["news.example","198.51.100.42"],["shop.example","192.0.2.61"]];

/* =====================================================================
   STATE + SMALL HELPERS
   ===================================================================== */
let lang=new URLSearchParams(location.search).get("lang")==="es"?"es":"en",ui=appCopy[lang];
let cellularView=false;
let current=0,sub=0,done=false,busy=false,replayed=false,subNote="",beat=-1,item=0,fin=0;
const MODEL=4,HOME=5;
// Hold the time at the end of each beat until the viewer advances.
const inspection=7.1;
const BEATS=[[0,6.2],[0],[0,6.2],[0,inspection],null,[0]];
/* Story times are relative to the start of the stop, including the cable cutaway. */
const READY=[[2,10.9],[8.6],[2.4,9.65],[3.1,inspection+3.6],null,[4.3]];
// Caption changes share the action timeline. Do not stop a moving camera
// while waiting for a reading-time estimate based on the translated text.
const ITEMS=[[[3.25,6],[9.35,10.9]],[[4.35,8.6]],[[],[9.3,12.4]],[[3.65],[inspection+2.4,inspection+5.55]],null,[[5.9]]];
const beatTimes=i=>BEATS[i];
const $=id=>document.getElementById(id);
const narration=createNarration($("voiceStatus"));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const v3=a=>new THREE.Vector3(a[0],a[1],a[2]);
const clamp01=x=>Math.min(1,Math.max(0,x));
const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const outBack=t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2);
const UP=V(0,1,0);
const GX=340.56,MX=1000,ROW_Y=2.6;
/* seconds since Send when each stop is reached: the network legs take hundredths of a second, the AI takes almost all of the 20 */
const T=[0,.002,.01,.05,.1,19.9];
const TMS=[[0,.001,.002],[.003,.01],[.012,.03,.05],[.06,.08,.1],null,[19.95,20]];

/* clock-driven task list (cancellable, pauses with the render loop) */
let clock=0,tasks=[],temps=[];
/* pacing: the story clock runs slowly and stops at every gate until the viewer taps Continue */
let amb=0,rate=1,boost=1,gates=[],waiting=false,stepping=false,openAt=Infinity,endAt=0;
function gate(delay,fn,label){gates.push({t:clock+delay-.001,fn,label});gates.sort((a,b)=>a.t-b.t);}
function release(){if(!waiting) return;waiting=false;const g=gates.shift();if(g.fn) g.fn();renderHUD();}
function at(delay,fn){tasks.push({start:clock+delay,dur:0,fn});}
function tween(delay,dur,fn,easing){tasks.push({start:clock+delay,dur,fn,easing});}
function clearTasks(){clearFiberZoom();shoreShot=null;landingPose=null;writingDesk?.routerSignal.setActivity(0,0);mapFade.getAnimations().forEach(a=>a.cancel());cellularView=false;hideChipLesson();tasks.forEach(t=>t.dead=true);tasks=[];temps.forEach(o=>o.parent&&o.parent.remove(o));temps=[];gates=[];waiting=false;stepping=false;if(typeof speedLabel!=="undefined"&&speedLabel){speedLabel.visible=false;speedLabel.material.opacity=0;}stageGoal=0;waveOn=0;openAt=Infinity;setLegend(false);}
/* Key for the glass fiber and false-color signal. */
let legendPhase="";
function setLegend(on){
  $("sizeLegend").classList.toggle("on",on);
  legendPhase="";
}
// Start with the live shore end of the same cable used in the seabed
// ride. Track by arc length so the envelope stays on the sloping armor.
function followIntoWater(view){
  const {beach,dive,zoom}=view;
  // The wet sand starts about eight units past the ducts. Keep the
  // first move on land and reserve the steep descent for the water cue.
  const distance=1.4+7*beach+15.5*dive;
  const point=cablePoint;
  cableSurfaceAt(distance/messageCableLength,point);
  hero.position.copy(point);
  hero.position.y+=.24*(1-onSeabed(point.x));
  heroVis=1-smooth(.03,.63,zoom);
  const aerial=mapZoom.material.uniforms.progress.value;
  const pull=fiberZoom?(1-aerial)**2:0;
  const high=(1-beach)**2;
  camBase.set(point.x-4.35-2.9*high-3*pull,0,3.15+7*high+5*pull);
  const clearance=camBase.x<130?0:bedHeight(camBase.x,camBase.z);
  const overSurf=smooth(125,130,point.x)*(1-smooth(133,140,point.x));
  camBase.y=Math.max(point.y+1.28,clearance+1.65)+6.5*high+7*pull+1.55*overSurf;
  lookGoal.copy(point);
  lookGoal.x+=3.2*high;
  lookGoal.y+=.24;
  if(zoom>0){
    // Level the sloping cable in the frame. Match the close-up's viewing
    // angle and apparent diameter using the cable axis, not its surface.
    const [eye,axis]=CUT_SHOTS.jacket;
    const scale=seaCableRadius/JACKET_RADIUS;
    const normal=camera.up.set(-cableTangent.y,cableTangent.x,0);
    point.addScaledVector(normal,-seaCableRadius-.012);
    lookGoal.lerp(point,zoom);
    point.addScaledVector(normal,(eye.y-axis.y)*scale);
    point.z+=(eye.z-axis.z)*scale;
    camBase.lerp(point,zoom);
    normal.lerp(UP,1-zoom).normalize();
  }
  lookCur.copy(lookGoal);
}
function focusFiber(){
  const t=narration.cueTime;
  const view=fiberAt(lang,t);
  const onShore=view.phase==="shore";
  if(onShore){
    if(reducedMotion.matches){
      const underwater=view.dive>.4;
      view.beach=underwater ? 1 : 0;
      view.dive=underwater ? .82 : 0;
      view.zoom=0;
    }
    followIntoWater(view);
  }else{
    if(legendPhase==="shore") dissolveView(230);
    heroVis=0;
    if(reducedMotion.matches) view.orbit=1;
    cutFx.focus(view,camBase,lookGoal);
    lookCur.copy(lookGoal);
  }
  if(legendPhase===view.phase) return;
  const l=ui.cutaway;
  const captions={
    armor:[l.armor,l.protect],glass:[ui.labels.fiberSize,l.diameter],
    signal:[ui.labels.signal,l.falseColor]
  };
  const text=captions[view.phase];
  setLegend(!!text);
  legendPhase=view.phase;
  renderHUD();
  if(!text) return;
  const label=$("sizeLegend");
  label.dataset.phase=view.phase;
  $("fiberFact").textContent=text[0];
  $("fiberDetail").textContent=text[1];
  if(!reducedMotion.matches) label.animate([{opacity:0,translate:"0 7px"},{opacity:1,translate:"0"}],{duration:260,easing:"ease-out"});
}
function runTasks(){
  for(const t of tasks.slice()){
    if(t.dead||clock<t.start) continue;
    const p=t.dur?Math.min(1,(clock-t.start)/t.dur):1;
    t.fn(t.easing?t.easing(p):p);
    if(p>=1) t.dead=true;
  }
  tasks=tasks.filter(t=>!t.dead);
}
/* the main button turns on as soon as the picture is done (openAt), even if lines of text are still to come.
   Lines keep appearing on their own while you wait; a tap moves straight on to the next screen. */
function jumpTo(t){while(clock<t){clock=Math.min(t,clock+.05);runTasks();}}
/* one tap always moves on to the next screen, even if some lines of text have not come up yet */
function skipAhead(){
  if(gates.length){const t=gates[0].t;jumpTo(t);waiting=true;release();return;}
  const wasStep=stepping;
  jumpTo(endAt+.001);
  if(!busy&&wasStep) mainAction(); else renderHUD();
}

/* =====================================================================
   RENDERER
   ===================================================================== */
const canvas=$("gl"),mapFade=$("mapFade");
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
// Keep the actual outgoing picture. EffectComposer swaps its buffers
// after the final pass, so writeBuffer still holds that pass's input.
// Reuse it to snapshot a single full-screen triangle instead of drawing
// the world, shadows and reflections twice on the transition frame.
let frameReady=false;
function dissolveView(duration=420){
  if(reducedMotion.matches || !frameReady) return;
  outputPass.render(renderer,null,composer.writeBuffer);
  mapFade.width=canvas.width;mapFade.height=canvas.height;
  mapFade.getContext("2d").drawImage(canvas,0,0);
  mapFade.getAnimations().forEach(a=>a.cancel());
  mapFade.animate([{opacity:1},{opacity:0}],{duration,easing:"ease-out"});
}
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.localClippingEnabled=true; /* the glass threads of the cut cable grow out of their tube */
const scene=new THREE.Scene();
const world=new THREE.Group(),landscape=new THREE.Group();
world.name='Physical journey';landscape.name='Terrestrial landscape';
world.add(landscape);scene.add(world);
scene.fog=new THREE.FogExp2(0xb9d3ea,.0026);
const camera=new THREE.PerspectiveCamera(45,1,.05,1700);
camera.layers.enable(SUBMERGED_LAYER);
const pmrem=new THREE.PMREMGenerator(renderer);
const roomEnv=pmrem.fromScene(new RoomEnvironment(),.04).texture;
scene.environment=roomEnv;
let skyEnv=null,skyMesh=null,skyInfo=null;
const bgColor=new THREE.Color(0xb9d3ea);
scene.background=bgColor;
/* A seamless studio sweep behind the model. Keep the same texel budget as the old gradient. */
const introBg=(()=>{
  const c=document.createElement("canvas");c.width=64;c.height=32;
  const g=c.getContext("2d");
  const gr=g.createRadialGradient(32,19,0,32,19,36);
  [[0,"#294c67"],[.36,"#142e49"],[.78,"#08162c"],[1,"#040b19"]].forEach(([t,col])=>gr.addColorStop(t,col));
  g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
})();

/* real-world assets (all CC0 from polyhaven.com, loaded at runtime; everything has a built-in fallback) */
const PH="https://dl.polyhaven.org/file/ph-assets";
const texLoader=new THREE.TextureLoader();
// Share one decoded source and GPU allocation per surface. UV repeats belong
// to each material, so clone the texture view rather than loading a new image.
const surfaces=new Map();
function pbr(mat,id,o={}){
  const base=`${PH}/Textures/jpg/1k/${id}/${id}_`;
  function bind(slot,kind){
    const url=base+kind+"_1k.jpg";
    if(!surfaces.has(url)){
      surfaces.set(url,texLoader.loadAsync(url).catch(()=>null));
    }
    surfaces.get(url).then(source=>{
      if(!source) return; // Keep the solid fallback when offline.
      const t=source.clone();
      t.wrapS=t.wrapT=THREE.RepeatWrapping;
      t.anisotropy=8;
      if(o.repeat) t.repeat.set(...o.repeat);
      if(slot==="map"){
        t.colorSpace=THREE.SRGBColorSpace;
        mat.color.set(o.tint??0xffffff);
      }else if(slot==="roughnessMap") mat.roughness=1;
      mat[slot]=t;
      mat.needsUpdate=true;
    });
  }
  bind("map","diff");
  bind("normalMap","nor_gl");
  if(o.rough) bind("roughnessMap","rough");
  return mat;
}
/* a model's shape file sits in the folder of its largest size; most go up to 8k, these stop at 4k */
const BIN_RES={grass_medium_02:"4k",shrub_03:"4k",stationery_supplies:"4k"};
const assetManager=new THREE.LoadingManager();
assetManager.setURLModifier(url=>{
  let m=url.match(/Models\/gltf\/1k\/([^/]+)\/textures\/(.+)$/);if(m) return `${PH}/Models/jpg/1k/${m[1]}/${m[2]}`;
  m=url.match(/Models\/gltf\/1k\/([^/]+)\/([^/]+\.bin)$/);if(m) return `${PH}/Models/gltf/${BIN_RES[m[1]]||"8k"}/${m[1]}/${m[2]}`;
  return url;
});
const gltfLoader=new GLTFLoader(assetManager),modelInfo={};
function model(id,cb,sizes=["8k","4k","2k","1k"]){
  /* a model's shape file sits in the folder of its largest size, which differs from model to model: try them in turn */
  if(!BIN_RES[id]||sizes.length<4) BIN_RES[id]=sizes[0];
  gltfLoader.load(`${PH}/Models/gltf/1k/${id}/${id}_1k.gltf`,g=>{
    g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    const b=new THREE.Box3().setFromObject(g.scene);
    modelInfo[id]={min:b.min.toArray().map(v=>+v.toFixed(3)),max:b.max.toArray().map(v=>+v.toFixed(3))};
    cb(g.scene);
  },undefined,()=>{if(sizes.length>1) model(id,cb,sizes.slice(1)); else console.warn("model not loaded:",id);});
}
/* plants: their leaves are flat cards, cut to shape by a separate black-and-white cut-out picture */
function plant(id,cb){
  model(id,m=>{
    texLoader.load(`${PH}/Models/jpg/1k/${id}/${id}_alpha_1k.jpg`,a=>{
      a.flipY=false;
      m.traverse(o=>{if(o.isMesh){const mt=o.material;mt.alphaMap=a;mt.alphaTest=.35;mt.transparent=false;mt.depthWrite=true;mt.side=THREE.DoubleSide;mt.alphaToCoverage=true;mt.needsUpdate=true;}});
      cb(m);
    });
  });
}
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
composer.addPass(new RenderPass(scene,camera));
/* a camera-like soft focus, only for the close-ups of the cut cable */
const bokeh=new BokehPass(scene,camera,{focus:3,aperture:.006,maxblur:.012});bokeh.enabled=false;composer.addPass(bokeh);
const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.22,.38,1.15);
composer.addPass(bloom);
const outputPass=new OutputPass();
composer.addPass(outputPass);
const VOFF=()=>camera.aspect<1?.1:.075;
let writingDesk,deskLight;
function resize(){
  const w=window.innerWidth,h=window.innerHeight;
  if(!w||!h) return;
  frameReady=false;
  renderer.setSize(w,h,false);composer.setSize(w,h);
  // Only the soft haloes need a blur pyramid. The image and lettering stay at native resolution.
  bloom.setSize(Math.ceil(renderer.domElement.width/2),Math.ceil(renderer.domElement.height/2));
  if(deskLight){deskLight.shadow.needsUpdate=true;sun.shadow.needsUpdate=true;}
  camera.aspect=w/h;camera.fov=camera.aspect<1?60:45;camera.setViewOffset(w,h,0,-Math.round(h*VOFF()),w,h);camera.updateProjectionMatrix();
  writingDesk?.frame(camera.aspect);
  if(writingDesk) layoutLabels();
}
window.addEventListener("resize",resize);resize();

/* =====================================================================
   BUILDING BLOCKS
   ===================================================================== */
const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:o.r??.8,metalness:o.m??0,envMapIntensity:o.env??.25,emissive:o.e??0,emissiveIntensity:o.ei??1});
const E=(color,ei=1.5)=>new THREE.MeshStandardMaterial({color:0,emissive:color,emissiveIntensity:ei,roughness:1,envMapIntensity:0});
function bx(x0,x1,y0,y1,z0,z1,mat,o={}){
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);
  m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  m.castShadow=o.cast!==false;m.receiveShadow=o.recv!==false;
  if(o.tile){
    const uv=m.geometry.attributes.uv,w=x1-x0,h=y1-y0,d=z1-z0,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let i=0;i<24;i++){const f=dims[i>>2];uv.setXY(i,uv.getX(i)*f[0]/o.tile,uv.getY(i)*f[1]/o.tile);}
  }
  (o.parent||world).add(m);return m;
}
function cyl(r0,r1,h,mat,x,y,z,seg=20,parent=world){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,seg),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function beam(p0,p1,r,mat,parent=world){
  const d=p1.clone().sub(p0),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),mat);
  m.position.copy(p0).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,d.normalize());m.castShadow=true;parent.add(m);return m;
}
function rr(g,x,y,w,h,r,fill,stroke){
  g.beginPath();
  if(g.roundRect) g.roundRect(x,y,w,h,r); else g.rect(x,y,w,h);
  if(fill){g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=3;g.stroke();}
}
function canvasTex(w,h,draw){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d"),tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  return {tex,c,g,redraw:()=>{draw(g,w,h);tex.needsUpdate=true;}};
}
const FONT="system-ui,-apple-system,'Segoe UI',sans-serif",MONO="ui-monospace,Menlo,Consolas,monospace";
const measure=document.createElement("canvas").getContext("2d");
/* text sprite: dark pill with text, always faces the camera */
function textSprite(text,size,o={}){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:o.depthTest!==false}));
  sp.userData.set=txt=>{
    if(o.plain){
      const [main,subt]=String(txt).split("|");
      measure.font=`800 60px ${FONT}`;const w1=measure.measureText(main).width;
      measure.font=`700 38px ${FONT}`;const w2=subt?measure.measureText(subt).width:0;
      const W=Math.ceil(Math.max(w1,w2))+90,H=subt?172:116;
      const ct=canvasTex(W,H,g=>{
        g.clearRect(0,0,W,H);g.textAlign="center";g.textBaseline="middle";
        g.font=`800 60px ${FONT}`;g.lineJoin="round";g.strokeStyle="rgba(8,26,60,.9)";g.lineWidth=10;g.strokeText(main,W/2,60);
        g.shadowColor="rgba(8,26,60,.9)";g.shadowBlur=18;g.fillStyle="#fff";
        g.fillText(main,W/2,60);g.shadowBlur=8;g.fillText(main,W/2,60);
        if(subt){g.font=`700 38px ${FONT}`;g.lineWidth=8;g.strokeText(subt,W/2,128);g.fillStyle="#bfe9ff";g.fillText(subt,W/2,128);}
      });
      ct.redraw();
      if(sp.material.map) sp.material.map.dispose();
      sp.material.map=ct.tex;sp.material.needsUpdate=true;sp.scale.set(size*W/104,size*H/104,1);
      return;
    }
    measure.font=`800 60px ${FONT}`;
    const W=Math.ceil(measure.measureText(txt).width)+64,H=104;
    const ct=canvasTex(W,H,(g)=>{
      g.clearRect(0,0,W,H);
      rr(g,3,3,W-6,H-6,34,o.bg||"rgba(8,12,26,.82)",o.border||"rgba(255,255,255,.28)");
      g.fillStyle=o.color||"#e6ecff";g.font=`800 60px ${FONT}`;g.textAlign="center";g.textBaseline="middle";g.fillText(txt,W/2,H/2+3);
    });
    ct.redraw();
    if(sp.material.map) sp.material.map.dispose();
    sp.material.map=ct.tex;sp.material.needsUpdate=true;sp.scale.set(size*W/H,size,1);
  };
  sp.userData.set(text);
  return sp;
}
const labels=[],roadLabels=[];
function label(key,x,y,z,size,o={plain:true}){
  const sp=textSprite(ui.labels[key],size,o);sp.position.set(x,y,z);world.add(sp);labels.push({sp,key});return sp;
}
// Slide a sign sideways when a narrow screen would cut off its first letters.
function keepOnScreen(sign){
  sign.center.x=.5;
  if(!sign.visible || camera.aspect>=1) return;
  const spot=sign.getWorldPosition(tmpV),far=spot.distanceTo(camera.position);
  const half=sign.scale.x/2/(far*Math.tan(camera.fov*Math.PI/360)*camera.aspect),room=.96-half;
  spot.project(camera);
  if(far>14 || room<=0 || Math.abs(spot.x)>1) return;
  sign.center.x+=(spot.x-THREE.MathUtils.clamp(spot.x,-room,room))/(2*half);
}
function glowTex(){
  const ct=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.35,"rgba(255,255,255,.35)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,128,128);});
  ct.redraw();return ct.tex;
}
const GLOW=glowTex();
/* the opening screen's little 3D model of the whole trip (see intro.js) */
const introFx=createIntro(scene,GLOW,ui);
let introOn=true, introPhase="phone";
/* the sea-floor cable cut open to show its layers (see cable-cutaway.js) */
const seaCableMat=armouredCableMaterial();
const cutFx=createCableCutaway(scene,GLOW,texture=>renderer.initTexture(texture),seaCableMat);
let dayK=1;
const tappables=[],placed={};
function tap(obj,can,fn){obj.traverse(o=>{if(o.isMesh){o.userData.can=can;o.userData.tap=fn;tappables.push(o);}});}
const stopTap=i=>[()=>current===i&&!done&&!busy,()=>mainAction()];

/* =====================================================================
   SKY + LIGHT
   ===================================================================== */
const skyGroup=new THREE.Group();scene.add(skyGroup);
// Draw the sky after solid objects so the depth test can reject the
// pixels hidden behind the office walls, desk and handset.
skyGroup.renderOrder=1;
{
  const st=canvasTex(8,512,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);
    [[0,"#1554c0"],[.25,"#2b78e0"],[.42,"#5aa2ef"],[.497,"#c4e2fb"],[.503,"#bcd9f3"],[.514,"#b9d3ea"],[1,"#b9d3ea"]].forEach(s=>gr.addColorStop(s[0],s[1]));
    g.fillStyle=gr;g.fillRect(0,0,w,h);
  });st.redraw();
  const horizon=new THREE.Mesh(new THREE.SphereGeometry(1300,32,24),new THREE.MeshBasicMaterial({map:st.tex,side:THREE.BackSide,fog:false,depthWrite:false}));
  horizon.renderOrder=-101;skyGroup.add(horizon);
  const pos=[];
  for(let i=0;i<900;i++){const a=Math.random()*Math.PI*2,e=.12+Math.random()*1.4;pos.push(Math.cos(a)*Math.cos(e)*1200,Math.sin(e)*1200,Math.sin(a)*Math.cos(e)*1200);}
  const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  skyGroup.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.8,sizeAttenuation:false,fog:false,transparent:true,opacity:0,depthWrite:false})));
  createClouds(skyGroup);
}

const hemi=new THREE.HemisphereLight(0xcfe3ff,0x7d8a66,1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3df,3);
const INTRO_SUN=V(-.5,1,.38).normalize();
const SUN_DIR=V(1,.32,-.25).normalize(),CUT_SUN=V(.45,1,.35).normalize(),CAMPUS_SUN=V(-.57,.8,-.83).normalize();
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
sun.shadow.camera.near=1;sun.shadow.camera.far=320;
scene.add(sun,sun.target);
let shadowExt=0;
function setShadowExt(e){if(e===shadowExt) return;shadowExt=e;const c=sun.shadow.camera;c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix();}
const deskFocus=V(1.75,.9,0);
const fill=new THREE.PointLight(0xcfe0ff,0,60,1.6);scene.add(fill);

const ZONES={
  cut:{fog:0x082a42,den:.083,sun:1.6,hemi:.32,fill:0,exp:.91,env:.38},
  intro:{fog:0x08162c,den:0,sun:1.8,hemi:.48,fill:0,exp:.98,env:.45},
  out:{fog:0xb9cfde,den:.0032,sun:2.55,hemi:1.02,fill:0,exp:.91,env:.44},
  room:{fog:0xc0d5e6,den:.003,sun:.77,hemi:.87,fill:0,exp:.93,env:.38},
  sea:{fog:0x062635,den:.073,sun:0,hemi:.32,fill:58,exp:1.02,env:.1},
  dc:{fog:0x091321,den:.018,sun:0,hemi:.39,fill:42,exp:1,env:.26},
  model:{fog:0x07162b,den:.026,sun:0,hemi:.42,fill:20,exp:1.05,env:.42},
  space:{fog:0x020617,den:0,sun:2.6,hemi:.5,fill:0,exp:1.05,env:.08}
};
const zoneCur={fog:new THREE.Color(0xb9d3ea),den:.0026,sun:.55,hemi:1.25,fill:0,exp:.92,env:.5};
const zoneCol=new THREE.Color();
const shallows=new THREE.Color(0x37778e);
function zoneOf(p){
  if(p.x<-3500) return "cut";
  if(p.x<-900) return "intro";
  if(p.x>1900) return "space";
  if(p.x>900) return "model";
  if(p.x>300.3&&p.x<400&&Math.abs(p.z)<25&&p.y<5) return "dc";
  if(p.y<-.15&&p.x>126&&p.x<254) return "sea";
  if(Math.abs(p.x)<2.05&&Math.abs(p.z)<2.05&&p.y<2.6) return "room";
  return "out";
}

/* =====================================================================
   WORLD: ground, sea, house
   ===================================================================== */
const updateWater=coastalWater(world,SUN_DIR);
const inlandFiberPoints=[[43,.1,-7],[55,.1,-3.2],[70,.1,-1.6],[80,.1,-3.6],[90,.1,-3.4],[100,.1,0],[112,.1,0],[120,.12,0]];
{
  landGround(landscape,[[-85,430],[475,450]]);
  /* trees + far hills */
  /* fir trees built from real twig and bark photos (see nature.js) */
  const spots=[];
  let forestSeed=3099;
  const forestRand=()=>((forestSeed=(Math.imul(forestSeed,1664525)+1013904223)>>>0)/4294967296);
  while(spots.length<300){
    const land2=forestRand()<.3,x=land2?252+forestRand()*190:-60+forestRand()*186,z=(forestRand()-.5)*190,s=.7+forestRand()*.9;
    if(Math.abs(z)<11||Math.abs(z)>55) continue;
    if(x>296&&x<404&&Math.abs(z)<31) continue;
    if(inCottageParcel(x,z)) continue;
    if(Math.hypot(x-42,z+8)<11) continue;           /* keep the cell tower's fenced yard clear */
    if(onProviderStreet(x,z)) continue;
    spots.push({x,z,s,rot:forestRand()*6.28});
  }
  // Florida grows palms and spreading oaks; New York keeps its firs.
  // Clip the beach and service court after placement, so removing one
  // interfering tree never regenerates the forest around the home.
  const north=spots.filter(p=>p.x>258 && (p.x>296 || Math.abs(p.z)>20)),south=spots.filter(p=>p.x<200).map(p=>{
    // Oaks reach far sideways, so they stand back from the road and the tower.
    const wide=p.x<104 && Math.abs(p.z)>17 && Math.hypot(p.x-42,p.z+8)>17 && !onProviderStreet(p.x,p.z,5) && p.rot<2.7;
    return {...p,kind:wide?"oak":"palm",s:wide ? .82+.26*p.s : .74+.3*p.s};
  });
  createForest(landscape,north);
  createFloridaTrees(landscape,south,{pbr});
  /* undergrowth: real grass, ferns, shrubs and mossy rocks (Poly Haven, CC0), scattered where the camera goes */
  {
    let seed=99;const R=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
    const serviceRoute=new THREE.CatmullRomCurve3(inlandFiberPoints.map(v3),false,"catmullrom",.4).getSpacedPoints(78);
    const clear=(x,z)=>!inCottageParcel(x,z)&&!onProviderStreet(x,z)&&!serviceRoute.some(p=>Math.abs(x-p.x)<2 && z>p.z-1.15 && z<p.z+3.1)&&!(x>34.4&&x<49.6&&z>-16.6&&z<-3)&&!(x>260&&x<302&&Math.abs(z)<15.5)&&!(Math.abs(x)<2.5&&Math.abs(z)<2.5)&&!(x>296&&x<404&&Math.abs(z)<31)&&!(x>124&&x<258);
    const ring=(n,cx,cz,r0,r1)=>{const out=[];let tries=0;while(out.length<n&&tries++<n*30){const a=R()*6.283,r=r0+(r1-r0)*Math.sqrt(R()),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(clear(x,z)) out.push({x,z,rot:R()*6.28});}return out;};
    const spread=(n,lo,hi)=>[...ring(n*.5,42,-8,1.2,26),...ring(n*.28,14,0,3.5,24),...ring(n*.22,280,2,3,20)].map(q=>({...q,s:lo+R()*(hi-lo)}));
    plant("grass_medium_02",m=>scatter(landscape,m,spread(380,1.5,2.8),{cast:false,maxTris:1800}));
    plant("fern_02",m=>scatter(landscape,m,[...spread(90,1.1,2),...providerPlanting]));
    plant("shrub_03",m=>scatter(landscape,m,spread(60,1.2,2.2)));
    /* mossy rocks, one at each spot */
    model("rock_moss_set_01",m=>scatter(landscape,m,[[24,-22],[60,-19],[58,9],[26,12],[12,-17],[-9,14],[254,-19],[256,20],[84,-24],[100,13],[33,-2],[51,-12],[70,6],[18,-9],[8,12],[90,-9]].filter(([x,z])=>clear(x,z)).map(([x,z])=>({x,z,rot:R()*6.28,s:.6+R()*.7,y:-.12})),{maxTris:11500}));
    /* gravel inside the fenced yard */
    const gv=canvasTex(256,256,(g,w,h)=>{g.fillStyle="#8d8a84";g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=90+Math.floor(R()*110);g.fillStyle=`rgb(${v},${v-3},${v-8})`;const r=1+R()*2.6;g.beginPath();g.ellipse(R()*w,R()*h,r,r*(.6+R()*.4),R()*3,0,7);g.fill();}});
    gv.redraw();gv.tex.wrapS=gv.tex.wrapT=THREE.RepeatWrapping;gv.tex.repeat.set(9,8);
    const yard=new THREE.Mesh(new THREE.PlaneGeometry(14,12.4),new THREE.MeshStandardMaterial({map:gv.tex,bumpMap:gv.tex,bumpScale:.6,roughness:.97,envMapIntensity:.08}));
    yard.rotation.x=-Math.PI/2;yard.position.set(42,.012,-9.8);yard.receiveShadow=true;landscape.add(yard);
  }
  distantRidges(landscape,/* Florida's horizon is flat */[[-40,-190,90,9],[70,210,110,10],[180,-240,120,11],[330,230,130,30],[430,-210,120,28],[-120,160,100,8]]);
}

/* a town at each end of the trip (see city.js) */
createCity(landscape,[[-70,112,-150,-58],[-70,112,58,150],[256,440,-160,-64],[256,440,64,160]]);

/* the internet provider's office, on the street behind its cabinet */
const providerStreet=createProviderStreet(landscape,{pbr});

/* phone screen */
let phoneState={mode:"draft",bits:null,words:[]};
let thumbPress=0,tapFx=0;
function drawPhone(g,w,h,photo=false,press=thumbPress){
  paintPhone(g,w,h,ui,phoneState,photo,press,tapFx);
}
const phoneTex=canvasTex(phoneLayout.width*2,phoneLayout.height*2,drawPhone);
let phoneScreen,photoGrip,hand,wifiLabel;
function redrawPhone(){
  if(photoGrip?.ready) photoGrip.redraw(thumbPress);
  else phoneTex.redraw();
}
function setThumb(p){
  thumbPress=p;
  if(photoGrip?.ready) photoGrip.redraw(p);
  else { hand?.pose(p); phoneTex.redraw(); }
}
{
  const wall=pbr(M(0xd8d0c2,{r:.95}),"beige_wall_001",{tint:0xe6ddcf});
  const floorM=pbr(M(0x8a6748,{r:.85,env:.15}),"laminate_floor_02");
  const WT={tile:2};
  bx(-2.15,2.15,-.12,0,-2.15,2.15,floorM,{tile:1.6});
  bx(-2.15,2.15,2.6,2.75,-2.15,2.15,wall,WT);
  bx(-2.15,-2,0,2.6,-2.15,2.15,wall,WT);
  bx(-2,2,0,2.6,-2.15,-2,wall,WT);bx(-2,2,0,2.6,2,2.15,wall,WT);
  bx(2,2.15,0,1,-2.15,2.15,wall,WT);bx(2,2.15,2.1,2.6,-2.15,2.15,wall,WT);
  /* the opening in that wall is a window: sill, frame, bars and glass, so it reads as a room looking out at the tower */
  {
    const fr=M(0xf1efe9,{r:.55,env:.3}),glass=new THREE.MeshStandardMaterial({color:0xd6ecff,transparent:true,opacity:.1,roughness:.04,metalness:0,envMapIntensity:1.4,depthWrite:false});
    bx(2.04,2.1,1.02,1.06,-2,2,fr,{cast:false});bx(2.04,2.1,2.06,2.1,-2,2,fr,{cast:false});
    [-2,-1,-.33,.33,1,2].forEach(z=>bx(2.04,2.1,1.02,2.1,z-.022,z+.022,fr,{cast:false}));
    bx(2.055,2.085,1.72,1.75,-2,2,fr,{cast:false});                     /* cross bar */
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(4,1.04),glass);pane.rotation.y=-Math.PI/2;pane.position.set(2.07,1.56,0);pane.renderOrder=2;world.add(pane);
  }
  bx(2,2.15,1,2.1,-2.15,-.75,wall,WT);bx(2,2.15,1,2.1,.75,2.15,wall,WT);
  writingDesk=createWritingDesk(world,pmrem);
  const roofTile=pbr(M(0x9e6349,{r:.91}),"clay_roof_tiles_02",{tint:0xcdb89f});
  createHomeDetails(world,roofTile,writingDesk.woodMap);
  writingDesk.frame(camera.aspect);
  /* Warm window-side fill shapes the stoneware and casts the desk objects' shadows. */
  const key=new THREE.SpotLight(0xffdeb6,2.1,6,.82,.94,2);key.position.set(1.45,1.57,-.94);key.target.position.set(1.84,.84,.015);
  // The lamp, desk and window are rigid. Rebuild the spot map on entry or layout changes.
  key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;
  key.castShadow=true;key.shadow.intensity=.56;key.shadow.mapSize.set(2048,2048);key.shadow.camera.near=.4;key.shadow.camera.far=4.5;key.shadow.bias=-.0002;key.shadow.normalBias=.0012;
  world.add(key,key.target);deskLight=key;
  wifiLabel=label("wifi",0,.193,0,.031);
  writingDesk.router.add(wifiLabel);
  /* phone */
  const outer=new THREE.Group();outer.position.set(1.5,.88,0);outer.rotation.y=-Math.PI/2;world.add(outer);
  const inner=new THREE.Group();inner.position.y=.08;inner.rotation.x=-.2;outer.add(inner);
  const phoneBody=new THREE.Group();inner.add(phoneBody);
  const slabShape=(W,H,R)=>{const sh=new THREE.Shape(),x=W/2,y=H/2;sh.moveTo(-x+R,-y);sh.lineTo(x-R,-y);sh.absarc(x-R,-y+R,R,-Math.PI/2,0);sh.lineTo(x,y-R);sh.absarc(x-R,y-R,R,0,Math.PI/2);sh.lineTo(-x+R,y);sh.absarc(-x+R,y-R,R,Math.PI/2,Math.PI);sh.lineTo(-x,-y+R);sh.absarc(-x+R,-y+R,R,Math.PI,Math.PI*1.5);return sh;};
  const frame=M(0xc4c2bd,{m:1,r:.16,env:1.7}); /* polished steel band */
  const bodyG=new THREE.ExtrudeGeometry(slabShape(.0738,.156,.0118),{depth:.0066,bevelEnabled:true,bevelThickness:.0014,bevelSize:.0012,bevelSegments:8,curveSegments:28});bodyG.translate(0,0,-.0033);
  const body=new THREE.Mesh(bodyG,frame);body.castShadow=true;phoneBody.add(body);
  [[.0379,.014,.036],[-.0379,.044,.051],[-.0379,.022,.036],[-.0379,.004,.018]].forEach(([x,y0,y1])=>bx(x-.0006,x+.0006,y0,y1,-.0015,.0015,frame,{parent:phoneBody,cast:false}));
  const SW=.0722,SH=.1544,scrG=new THREE.ShapeGeometry(slabShape(SW,SH,.0106),20),uv=scrG.attributes.uv,ps=scrG.attributes.position;
  for(let i=0;i<uv.count;i++) uv.setXY(i,ps.getX(i)/SW+.5,ps.getY(i)/SH+.5);
  phoneScreen=new THREE.Mesh(scrG,new THREE.MeshBasicMaterial({map:phoneTex.tex,color:0xf0f0f0,toneMapped:false}));
  phoneScreen.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',phoneMapFragment);
  };
  phoneScreen.position.z=.00485;phoneBody.add(phoneScreen);
  addPhoneHardware(phoneBody,frame);
  photoGrip=createPhotoGrip(inner,drawPhone,{onReady:()=>{
    phoneScreen.visible=false;
    // Fit the physical rear and side rails just inside the photographed bezel.
    phoneBody.scale.set(1.085,.995,1);
    phoneBody.position.z=-.0015;
    redrawPhone();
  },onError:()=>{
    const grip=new THREE.Group();
    grip.position.set((phoneLayout.send.x/phoneLayout.width-.5)*SW-HP.thumbDown[0],
      (.5-phoneLayout.send.y/phoneLayout.height)*SH-HP.thumbDown[1],0);
    inner.add(grip);
    hand=createHand(grip);
    hand.pose(thumbPress);
  }});
  function canTapPhone(uv){
    if(done || busy || (current!==0 && current!==HOME)) return false;
    if(current===HOME) return true;
    const {width,height,send}=phoneLayout;
    return Math.hypot(uv.x*width-send.x,(1-uv.y)*height-send.y)<=send.radius+15;
  }
  tap(phoneScreen,uv=>!photoGrip.ready && canTapPhone(uv),mainAction);
  tap(photoGrip.screen,uv=>photoGrip.ready && canTapPhone(uv),mainAction);
}

/* =====================================================================
   WORLD: tower, cables, DNS, routers
   ===================================================================== */
let beacon,towerLabel;
{
  const steel=M(0x8b929c,{m:.7,r:.5,env:.7}),tw=new THREE.Group();tw.position.set(42,0,-8);world.add(tw);
  const hw=h=>2.2-1.7*h/28,corner=(h,i)=>V([1,1,-1,-1][i]*hw(h),h,[1,-1,-1,1][i]*hw(h));
  // The same lattice is visible from the desk and the cell tower shot.
  // Draw its four legs and seven pairs of braces per side in one call.
  const bays=7,frame=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),steel,4*(1+2*bays));
  const bar=new THREE.Object3D();
  let index=0;
  function brace(a,b,radius){
    const axis=b.clone().sub(a);
    bar.position.lerpVectors(a,b,.5);
    bar.scale.set(radius,axis.length(),radius);
    bar.quaternion.setFromUnitVectors(UP,axis.normalize());
    bar.updateMatrix();
    frame.setMatrixAt(index++,bar.matrix);
  }
  for(let i=0;i<4;i++){
    brace(corner(0,i),corner(28,i),.09);
    for(let l=0;l<bays;l++){
      const end=corner(l*4+4,(i+1)%4);
      brace(corner(l*4+4,i),end,.04);
      brace(corner(l*4,i),end,.035);
    }
  }
  frame.castShadow=true;tw.add(frame);
  cyl(.09,.09,5.4,steel,0,28.6,0,16,tw);
  buildTowerHardware(tw);
  beacon=new THREE.Mesh(new THREE.SphereGeometry(.2,12,12),E(0xff3b3b,4));beacon.position.set(0,31.5,0);tw.add(beacon);
  const vent=E(0xffb84a,.1);
  bx(44.3,45.5,0,1.8,-5.9,-5,M(0x7c848e,{r:.7,m:.25,env:.3}));bx(45.7,46.5,0,1.3,-5.8,-5.1,M(0x727a85,{r:.7,m:.25,env:.3}));
  [.45,.7,.95,1.2,1.45].forEach(y=>bx(44.42,45.38,y,y+.11,-5.0,-4.985,vent,{cast:false}));

  /* ---- the tower's working parts: footings, antennas, dishes, ladder, cables, railing ---- */
  {
    const grey=M(0x6f7780,{m:.6,r:.5,env:.6}),blk=M(0x15171b,{r:.7,env:.2}),conc=M(0x9b9a95,{r:.96,env:.05});
    for(let i=0;i<4;i++){const c=corner(0,i);bx(c.x-.5,c.x+.5,0,.32,c.z-.5,c.z+.5,conc,{parent:tw});bx(c.x-.2,c.x+.2,.32,.4,c.z-.2,c.z+.2,grey,{parent:tw,cast:false});}
    [-.42,-.5,-.58].forEach(x=>beam(V(x,.1,2.16),V(x*.5,25.6,.66),.028,blk,tw));
    /* safety railing round the top platform */
    [.55,1.05].forEach(h=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(1.08,.028,6,32),grey);ring.rotation.x=Math.PI/2;ring.position.y=26.26+h;tw.add(ring);});
    for(let k=0;k<8;k++){const a=k*.785;cyl(.024,.024,1.05,grey,Math.cos(a)*1.08,26.78,Math.sin(a)*1.08,6,tw);}
  }
  /* ---- the equipment cabinet at the foot of the tower ---- */
  {
    const conc=M(0x9b9a95,{r:.96,env:.05}),grey=M(0x5d646d,{m:.6,r:.5,env:.5}),cap=M(0xc4cad3,{r:.7,env:.2}),blk=M(0x15171b,{r:.7,env:.2});
    bx(43.85,46.85,0,.1,-6.3,-4.55,conc);
    bx(44.24,45.56,1.8,1.87,-5.96,-4.93,cap);bx(45.65,46.55,1.3,1.36,-5.86,-5.03,cap);
    /* double doors: seam, frame, hinges, handle */
    bx(44.893,44.907,.16,1.74,-5.0,-4.993,blk,{cast:false});
    [[44.34,44.36,.14,1.76],[45.44,45.46,.14,1.76],[44.34,45.46,.14,.16],[44.34,45.46,1.74,1.76]].forEach(([x0,x1,y0,y1])=>bx(x0,x1,y0,y1,-5.0,-4.992,grey,{cast:false}));
    [.35,.95,1.55].forEach(y=>{cyl(.018,.018,.11,grey,44.33,y,-4.985,8);cyl(.018,.018,.11,grey,45.47,y,-4.985,8);});
    bx(44.93,44.96,.82,1.08,-4.99,-4.95,grey);bx(44.84,44.87,.82,1.08,-4.99,-4.95,grey);
    /* warning sign and status lights */
    const sign=canvasTex(128,96,(g,w,h)=>{g.fillStyle="#f6c61c";g.fillRect(0,0,w,h);g.strokeStyle="#111";g.lineWidth=6;g.strokeRect(4,4,w-8,h-8);g.beginPath();g.moveTo(64,16);g.lineTo(102,78);g.lineTo(26,78);g.closePath();g.lineWidth=7;g.lineJoin="round";g.stroke();g.fillStyle="#111";g.fillRect(60,36,8,24);g.fillRect(60,65,8,8);});
    sign.redraw();
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(.24,.18),new THREE.MeshStandardMaterial({map:sign.tex,roughness:.6,envMapIntensity:.2}));sg.position.set(45.18,1.52,-4.981);world.add(sg);
    [0x4ade80,0x4ade80,0xffb84a].forEach((c,k)=>{const l=bx(44.46+k*.07,44.5+k*.07,1.6,1.64,-4.992,-4.98,E(c,3),{cast:false});l.userData.blink=k+7;});
    /* the smaller box: a fan grille on its front */
    const fan=canvasTex(128,128,(g,w,h)=>{g.fillStyle="#8d95a1";g.fillRect(0,0,w,h);g.fillStyle="#1b1e24";g.beginPath();g.arc(64,64,52,0,7);g.fill();g.strokeStyle="#8d95a1";g.lineWidth=5;for(let r=10;r<52;r+=10){g.beginPath();g.arc(64,64,r,0,7);g.stroke();}g.lineWidth=6;g.beginPath();g.moveTo(8,64);g.lineTo(120,64);g.moveTo(64,8);g.lineTo(64,120);g.stroke();});
    fan.redraw();
    const fg=new THREE.Mesh(new THREE.PlaneGeometry(.52,.52),new THREE.MeshStandardMaterial({map:fan.tex,roughness:.7,metalness:.3,envMapIntensity:.3}));fg.position.set(46.1,.78,-5.095);world.add(fg);
    /* conduits: cabinet to cabinet, cabinet to the tower leg, and down into the ground */
    beam(V(45.5,.45,-5.5),V(45.7,.45,-5.5),.05,grey);beam(V(45.5,.95,-5.5),V(45.7,.95,-5.5),.035,blk);
    [-5.72,-5.62,-5.52].forEach(z=>beam(V(44.3,1.45,z),V(44.14,2.2,z-.18),.028,blk));
    cyl(.06,.06,.5,grey,46.62,.25,-5.45,10);beam(V(46.5,.5,-5.45),V(46.62,.5,-5.45),.06,grey);
  }
  dressTowerCabinet(world);
  /* ---- chain-link fence round the back and sides of the yard ---- */
  {
    const link=canvasTex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle="#b9bec6";g.lineWidth=3.2;g.beginPath();for(let k=-64;k<=64;k+=32){g.moveTo(k,0);g.lineTo(k+64,64);g.moveTo(k+64,0);g.lineTo(k,64);}g.stroke();});
    link.redraw();link.tex.wrapS=link.tex.wrapT=THREE.RepeatWrapping;
    const post=M(0x8f969f,{m:.7,r:.45,env:.6});
    const run=(x0,z0,x1,z1)=>{
      const len=Math.hypot(x1-x0,z1-z0),t=link.tex.clone();t.needsUpdate=true;t.repeat.set(len/.22,2/.22);
      const mat=new THREE.MeshStandardMaterial({map:t,alphaTest:.3,side:THREE.DoubleSide,metalness:.7,roughness:.4,envMapIntensity:.7});mat.alphaToCoverage=true;
      const m=new THREE.Mesh(new THREE.PlaneGeometry(len,2),mat);m.position.set((x0+x1)/2,1.02,(z0+z1)/2);m.rotation.y=-Math.atan2(z1-z0,x1-x0);m.castShadow=true;world.add(m);
      const n=Math.round(len/2.4);for(let k=0;k<=n;k++){const u=k/n;cyl(.045,.045,2.2,post,x0+(x1-x0)*u,1.1,z0+(z1-z0)*u,8);}
      beam(V(x0,2.05,z0),V(x1,2.05,z1),.03,post);
    };
    run(35,-16,49,-16);run(35,-16,35,-3.6);run(49,-16,49,-3.6);
  }
  towerLabel=label("tower",42,33.4,-8,1.5);
  tap(tw,...stopTap(1));
}
/* a real cable with light inside: it has a body that takes the daylight, and only glows strongly in the dark */
const cableMat=new THREE.MeshStandardMaterial({color:0x135768,emissive:0x20bbe4,emissiveIntensity:1.5,roughness:.32,metalness:.26,envMapIntensity:.68});
const curves=[];
function cable(points,r=.07,mat=cableMat,rad=6){
  const c=new THREE.CatmullRomCurve3(points.map(v3),false,"catmullrom",.4);
  // TubeGeometry samples by arc length. The extra shore control points
  // shape the curve without increasing its original 350 rendered sections.
  const sections=mat===seaCableMat ? 350 : Math.max(40,points.length*14);
  const geometry=new THREE.TubeGeometry(c,sections,r,rad);
  if(mat===seaCableMat) geometry.computeTangents();
  const m=new THREE.Mesh(geometry,mat);world.add(m);curves.push(c);return c;
}
cableCorridor(world,cable(inlandFiberPoints));
// This house has wired fiber service. Its line joins the provider at the
// roadside cabinet. The cell tower has its own connection to that network.
const homeDropPoints=[[2.16,.07,.35],[5,.07,1.6],[15,.07,2.9],[36,.07,3.1],[52,.07,1.2],[62,.07,-3.4]];
cable(homeDropPoints,.045);
// The cable enters the cabinet, while the envelope hovers in front of its service panel.
const homeMessagePoints=homeDropPoints.map(([x,y,z])=>[x,y+.52,z]);
const [providerX,providerY,providerZ]=homeDropPoints.at(-1);
homeMessagePoints[homeMessagePoints.length-1]=[providerX+.48,providerY+.73,providerZ+1.65];
const homeMessagePath=new THREE.CatmullRomCurve3(homeMessagePoints.map(v3),false,"catmullrom",.4);
cable([[62,.07,-3.4],[64,.08,-2.8],[70,.1,-1.6]],.045);

const seaRepeaterStops=[.3,.5,.7], landingStations=[];
const seaCurves=[-1,0,1].map(lane=>cable(cableRoute(lane),seaCableRadius,seaCableMat,14));
// The exposed verge ends at the paved campus entrance.
const campusCable=cable([[262,.12,0],[280,.1,0],[300,.08,0],[313.2,.06,0]]);
cableCorridor(world,campusCable,6);
const pulses=new THREE.InstancedMesh(new THREE.SphereGeometry(.16,8,8),E(0xffd27a,3.6),curves.length*7);world.add(pulses);
roadLabels.push(label("fiber",108,1.5,-.4,.7));
let seaLabel,speedLabel;
{
  const cab=M(0x55606a,{r:.6,m:.3,env:.5}),routerGroups=[];
  [[62,-3.4],[104,1.6],[278,1.8]].forEach(([x,z],i)=>{
    const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
    bx(-.5,.5,0,1.4,-.32,.32,cab,{parent:g});bx(-.56,.56,1.4,1.46,-.38,.38,cab,{parent:g});
    // The cabinet outside the data center needs no name of its own.
    if(i<2) roadLabels.push(label(i===0?"provider":"router",x,2.2,z,.6));
    if(i===1) tap(g,...stopTap(2));
    dressRoadsideNode(world,x,z);
    routerGroups.push(g);
  });
  model("utility_box_01",m=>{routerGroups.forEach(g=>{g.children.forEach(c=>{c.visible=false;});const c=m.clone();g.add(c);});placed.box=m;});
  const bunkerM=pbr(M(0x767b82,{r:.9}),"concrete_wall_008");
  for(const [x,endX] of [[121,120],[262,262]]){
    const z=-5.5;
    const station=dressLandingStation(world,x,z,endX);
    bx(-2.2,2.2,0,2.2,-2.6,2.6,bunkerM,{tile:3,parent:station});
    bx(-2.21,2.21,1.7,1.8,-2.61,2.61,E(0x35d6ff,1.6),{cast:false,parent:station});
    landingStations.push(station);
  }
}
/* DNS directory */
let dnsState={phase:"idle",row:-1};
const dnsTex=canvasTex(1024,683,(g,w,h)=>{
  const s=dnsState,gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#06122a");gr.addColorStop(1,"#0a2140");
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.textBaseline="middle";g.textAlign="left";
  g.fillStyle="#5fe0ff";g.font=`800 40px ${FONT}`;g.fillText(ui.labels.dnsTitle,48,58);
  g.fillStyle="rgba(95,224,255,.35)";g.fillRect(48,92,w-96,3);
  const found=s.phase==="found";
  g.font=`800 58px ${MONO}`;g.fillStyle=found?"#7dffb0":"#fff";
  g.fillText(s.phase==="idle"?"···":`chatgpt.com → ${found?DNS_ROWS[3][1]:"?"}`,48,160);
  DNS_ROWS.forEach((r,i)=>{
    const y=250+i*68,hot=s.row===i;
    if(hot) rr(g,36,y-30,w-72,60,12,found?"rgba(74,222,128,.28)":"rgba(95,224,255,.22)");
    g.font=`700 36px ${MONO}`;g.fillStyle=hot?(found?"#9dffc4":"#e8f8ff"):"#5c7ba6";
    g.fillText(r[0],60,y);g.fillText("→",520,y);g.fillText(r[1],600,y);
  });
});

/* =====================================================================
   WORLD: data center
   ===================================================================== */
const dataHallFittings=new THREE.Group(),roofHardware=new THREE.Group();
const campus=new THREE.Group();campus.name="New York data center";
world.add(campus);campus.add(dataHallFittings,roofHardware);
let secState="idle",tickGate,laser,gpuBoards,greenMats=[],chips=[],nums=[],archStrips;
const secTex=canvasTex(640,150,(g,w,h)=>{
  const L=ui.labels,ok=secState==="ok";
  g.fillStyle=ok?"#0b2a1a":"#0a0f1a";g.fillRect(0,0,w,h);
  g.textAlign="center";g.textBaseline="middle";g.font=`800 62px ${FONT}`;
  g.fillStyle=ok?"#7dffb0":secState==="checking"?"#ffc95e":"#cfe0ff";
  g.fillText(ok?L.ok:secState==="checking"?L.checking:"🔒 "+L.guard,w/2,h/2+4);
});
const signTex=canvasTex(1024,150,(g,w,h)=>{
  g.clearRect(0,0,w,h);g.fillStyle="#e3f3ff";g.textAlign="center";g.textBaseline="middle";g.font=`800 96px ${FONT}`;
  g.shadowColor="rgba(109,206,255,.53)";g.shadowBlur=7;
  g.fillText(ui.labels.dc.split("").join(" "),w/2,h/2+6,w*.93);
});
{
  const fac=pbr(M(0x262d3f,{r:.6,m:.2}),"concrete_wall_008",{tint:0x9ba9bd}),inw=pbr(M(0x1b2233,{r:.75}),"concrete_wall_008",{tint:0x4a5270}),flo=lobbyTerrazzo(),cyan=E(0x35d6ff,2.2);
  const campusBox=(x0,x1,y0,y1,z0,z1,mat,opts)=>bx(x0,x1,y0,y1,z0,z1,mat,{...opts,parent:campus});
  const campusCylinder=(r0,r1,h,mat,x,y,z,seg)=>cyl(r0,r1,h,mat,x,y,z,seg,campus);
  const apron=new THREE.Mesh(new THREE.PlaneGeometry(40,30),pbr(M(0x3b3f47,{r:.9}),"asphalt_02",{rough:true,repeat:[10,7.5]}));apron.rotation.x=-Math.PI/2;apron.position.set(281,-.005,0);apron.receiveShadow=true;campus.add(apron);
  /* shell */
  campusBox(300,300.4,0,12,-25,-2,fac,{tile:5});campusBox(300,300.4,0,12,2,25,fac,{tile:5});campusBox(300,300.4,4,12,-2,2,fac,{tile:5});
  campusBox(399.6,400,0,12,-25,25,fac,{tile:5});campusBox(300,400,0,12,-25.4,-25,fac,{tile:5});campusBox(300,400,0,12,25,25.4,fac,{tile:5});campusBox(300,400,12,12.4,-25.4,25.4,fac,{tile:5});
  campusBox(300.4,399.6,5,5.3,-25,25,inw,{cast:false,tile:5});
  campusBox(299.92,300,0,4,-2.16,-2,cyan,{cast:false});campusBox(299.92,300,0,4,2,2.16,cyan,{cast:false});campusBox(299.92,300,4,4.16,-2.16,2.16,cyan,{cast:false});
  campusBox(299.92,300,11.3,11.42,-25,25,cyan,{cast:false});campusBox(299.92,300,8.2,8.26,-25,25,E(0x35d6ff,.9),{cast:false});
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.94,.87),new THREE.MeshBasicMaterial({map:signTex.tex,transparent:true}));
  sign.rotation.y=-Math.PI/2;sign.position.set(299.694,5.28,0);campus.add(sign);
  const cool=new THREE.InstancedMesh(new THREE.BoxGeometry(4,1.6,4),M(0x565d68,{r:.7,m:.3}),27),d=new THREE.Object3D();let n=0;
  for(let x=312;x<=392;x+=10) for(let z=-14;z<=14;z+=14){d.position.set(x,13.2,z);d.updateMatrix();cool.setMatrixAt(n++,d.matrix);}
  cool.castShadow=true;campus.add(cool);
  /* ---- the outside of the building: wall ribs, a band of windows, loading doors, roof fans, a yard ---- */
  {
    const rib=M(0x1a2030,{m:.5,r:.45,env:.7}),glassM=M(0x27405c,{m:.7,r:.12,env:1.4}),capM=M(0x3a4254,{m:.6,r:.4,env:.6}),yellow=M(0xf2b619,{r:.6,env:.2}),whiteM=M(0xdfe3e8,{r:.6,env:.3}),darkM=M(0x23272e,{m:.5,r:.5,env:.5});
    for(let z=-25;z<=25;z+=5){
      if(Math.abs(z)>1) campusBox(299.84,300,0,12,z-.14,z+.14,rib,{cast:false});
      if(z<25) campusBox(299.9,300,9.1,10.5,z+.34,z+4.66,glassM,{cast:false});
    }
    campusBox(299.7,300.5,12.4,12.75,-25.5,25.5,capM);
    /* structural slab and supports under the entry fascia */
    campusBox(298.4,300,4.3,4.5,-3.2,3.2,capM);
    campusCylinder(.06,.06,4.3,capM,298.5,2.15,-3.05,8);campusCylinder(.06,.06,4.3,capM,298.5,2.15,3.05,8);
    /* two loading doors with ribbed shutters, guarded by yellow posts */
    const shut=canvasTex(64,64,(g,w,h)=>{g.fillStyle="#5f6774";g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle="#7b8492";g.fillRect(0,y,w,3);g.fillStyle="#3d444f";g.fillRect(0,y+6,w,2);}});
    shut.redraw();shut.tex.wrapS=shut.tex.wrapT=THREE.RepeatWrapping;shut.tex.repeat.set(1,6);
    const shutM=new THREE.MeshStandardMaterial({map:shut.tex,roughness:.5,metalness:.6,envMapIntensity:.6});
    [-16,16].forEach(z=>{
      const dr=new THREE.Mesh(new THREE.PlaneGeometry(4.4,4.2),shutM);dr.rotation.y=-Math.PI/2;dr.position.set(299.93,2.1,z);campus.add(dr);
      campusBox(299.8,300,4.2,4.5,z-2.4,z+2.4,capM,{cast:false});campusBox(299.8,300,0,4.2,z-2.4,z-2.2,capM,{cast:false});campusBox(299.8,300,0,4.2,z+2.2,z+2.4,capM,{cast:false});
      [-1.9,-.65,.65,1.9].forEach(dz=>{campusCylinder(.1,.1,1,yellow,298.6,.5,z+dz,10);});
    });
    /* a fan on every roof cooling unit */
    const fanG=new THREE.CylinderGeometry(1.5,1.5,.16,24),fans=new THREE.InstancedMesh(fanG,darkM,27),hubs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.3,.3,.3,12),capM,27),o=new THREE.Object3D();let k=0;
    for(let x=312;x<=392;x+=10) for(let z=-14;z<=14;z+=14){o.position.set(x,14.08,z);o.updateMatrix();fans.setMatrixAt(k,o.matrix);hubs.setMatrixAt(k++,o.matrix);}
    campus.add(fans,hubs);
    chillerGuards(roofHardware);
    /* outside yard: a fuel tank and generators for when the power fails, and parking lines */
    [[-13],[13]].forEach(([z])=>{
      const tank=new THREE.Mesh(new THREE.CapsuleGeometry(1.1,4.2,8,20),whiteM);tank.rotation.x=Math.PI/2;tank.position.set(291,1.55,z*1.25);tank.castShadow=true;campus.add(tank);
      [-1.5,1.5].forEach(dz=>campusBox(290.4,291.6,0,.5,z*1.25+dz-.15,z*1.25+dz+.15,darkM));
      [0,1].forEach(i=>{const gx=283-i*5.5;campusBox(gx-2,gx+2,0,2.1,z*1.25-1.1,z*1.25+1.1,M(0x4b6a52,{r:.6,m:.3,env:.4}));campusBox(gx-1.7,gx+1.7,2.1,2.3,z*1.25-.9,z*1.25+.9,darkM);campusCylinder(.12,.12,1.2,darkM,gx+1.2,2.9,z*1.25,8);});
    });
    const lines=canvasTex(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle="rgba(235,235,225,.85)";for(let x=8;x<w;x+=32) g.fillRect(x,0,3,h);});
    lines.redraw();
    [-9.6,9.6].forEach(z=>{const pl=new THREE.Mesh(new THREE.PlaneGeometry(22,4.6),new THREE.MeshStandardMaterial({map:lines.tex,transparent:true,roughness:.9,depthWrite:false}));pl.rotation.x=-Math.PI/2;pl.position.set(275,.012,z);campus.add(pl);});
  }
  facilityEntrance(campus,flo);
  model("security_camera_01",m=>{[[304.5,-5.95,0],[304.5,5.95,Math.PI]].forEach(([x,z,r])=>{const c=m.clone();c.position.set(x,4.2,z);c.rotation.y=r;dataHallFittings.add(c);});placed.cam=m;});
  const hallBox=(x0,x1,y0,y1,z0,z1,mat,opts)=>bx(x0,x1,y0,y1,z0,z1,mat,{parent:dataHallFittings,...opts});
  /* lobby */
  hallBox(318,399.6,-.1,.02,-25,25,M(0x141922,{r:.3,m:.4,env:.9}),{cast:false});
  hallBox(300.4,318,0,5,-6.2,-6,inw,{cast:false,tile:5});hallBox(300.4,318,0,5,6,6.2,inw,{cast:false,tile:5});
  [[-25,-4.6],[-3,-1.4],[.2,1.8],[3.4,25]].forEach(([a,b])=>hallBox(318,318.3,0,5,a,b,inw,{cast:false,tile:5}));
  const lanes=[-3.8,-.6,2.6];
  lanes.forEach((z,i)=>{
    hallBox(318,318.3,3,5,z-.8,z+.8,inw,{cast:false,tile:5});
    const mat=i===2?E(0x4ade80,.4):E(0xff4d5e,1.6);if(i===2) greenMats.push(mat);
    hallBox(317.9,318,3.05,3.2,z-.7,z+.7,mat,{cast:false});
    const s=hallBox(0,1,.02,.045,-.07,.07,mat,{cast:false}),a=V(314,.03,0),b=V(318.2,.03,z),len=a.distanceTo(b);
    s.scale.x=len;s.position.set((a.x+b.x)/2,.035,(a.z+b.z)/2);s.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
    hallBox(318.2,352,.02,.045,z-.07,z+.07,mat,{cast:false});
  });
  [303,307,311,315].forEach(x=>{hallBox(x-.04,x+.04,.3,4.6,-5.99,-5.95,E(0x3b7bff,1.4),{cast:false});hallBox(x-.04,x+.04,.3,4.6,5.95,5.99,E(0x3b7bff,1.4),{cast:false});});
  [304,309,314].forEach(x=>hallBox(x-1,x+1,4.96,5,-1.2,1.2,E(0xe8f0ff,1.3),{cast:false}));
  /* security arch */
  const arch=new THREE.Group();dataHallFittings.add(arch);
  const am=M(0x1a1f2b,{m:.8,r:.3,env:1});
  hallBox(309.8,310.2,0,3.1,-1.55,-1.25,am,{parent:arch});hallBox(309.8,310.2,0,3.1,1.25,1.55,am,{parent:arch});hallBox(309.8,310.2,3.1,3.45,-1.55,1.55,am,{parent:arch});
  archStrips=E(0x35d6ff,2);
  hallBox(309.78,309.8,.1,3.1,-1.3,-1.25,archStrips,{cast:false});hallBox(309.78,309.8,.1,3.1,1.25,1.3,archStrips,{cast:false});
  laser=hallBox(309.98,310.02,0,.025,-1.25,1.25,E(0x4ade80,5),{cast:false});laser.visible=false;
  const ss=new THREE.Mesh(new THREE.PlaneGeometry(2.9,.68),new THREE.MeshBasicMaterial({map:secTex.tex,color:0xdddddd}));
  ss.rotation.y=-Math.PI/2;ss.position.set(309.78,3.95,0);dataHallFittings.add(ss);
  tap(arch,...stopTap(3));tap(ss,...stopTap(3));
  /* traffic director hub */
  cyl(.9,.9,.06,am,314,.04,0,40,dataHallFittings);
  const hub=new THREE.Mesh(new THREE.TorusGeometry(.9,.03,8,48),E(0xf4a62a,2.6));hub.rotation.x=Math.PI/2;hub.position.set(314,.09,0);dataHallFittings.add(hub);
  /* server hall */
  tickGate=securityVestibule(dataHallFittings,greenMats[0],flo);
  serviceAisle(dataHallFittings);
  const side=M(0x27323a,{r:.53,m:.42,env:.75});
  const front=rackFront();
  const per=Math.floor((396-322.5)/.86)+1,racks=new THREE.InstancedMesh(new THREE.BoxGeometry(.8,2.3,1.2),[side,side,side,side,rackRear(),front],15*per);
  n=0;
  for(let r=0;r<15;r++) for(let c=0;c<per;c++){
    const x=322.5+c*.86,z=-21.4+3.2*r;
    if(Math.abs(x-GX)<.1&&Math.abs(z-4.2)<.1) continue;
    d.position.set(x,1.15,z);d.rotation.y=r%2?Math.PI:0;d.updateMatrix();racks.setMatrixAt(n++,d.matrix);
  }
  racks.count=n;dataHallFittings.add(racks);
  const strips=new THREE.InstancedMesh(new THREE.BoxGeometry(76,.05,.16),E(0xdfeaff,1.7),14);
  for(let k=0;k<14;k++){d.position.set(360,4.95,-19.8+3.2*k);d.updateMatrix();strips.setMatrixAt(k,d.matrix);}
  dataHallFittings.add(strips);
  /* the open GPU rack */
  const gr=new THREE.Group();dataHallFittings.add(gr);
  hallBox(GX-.4,GX+.4,0,2.3,3.63,4.8,side,{parent:gr,cast:false});
  gpuBoards=acceleratorRack(dataHallFittings,GX,chips,roomEnv);
  for(let i=0;i<8;i++){const s=textSprite(["0.12","−0.87","0.45","0.91","−0.33","0.08","−0.52","0.67"][i],.07,{bg:"rgba(8,12,26,.6)",color:"#7dffb0",border:"rgba(125,255,176,.4)"});s.visible=false;dataHallFittings.add(s);nums.push(s);}
}

/* =====================================================================
   THE HERO: a sealed envelope of light
   ===================================================================== */
const hero=new THREE.Group(),heroIn=new THREE.Group();hero.add(heroIn);scene.add(hero);
const PAPER_DAY=new THREE.Color(0xffcb66),PAPER_DARK=new THREE.Color(0xfbf3df);
const PAPER_GLOW_DAY=new THREE.Color(0xffa928),PAPER_GLOW_DARK=new THREE.Color(0xffe9c4);
let heroS=.7,heroVis=0,heroScaleOverride=null,lockOn=0,lockGoal=0,lightOn=0,lightGoal=0,heroDark=0,heroGold=1,heroPaper,heroFlap,heroGlow,heroHalo;
const lockG=new THREE.Group();
let mapEnvelopeRim;
{
  const {body,paper,flap}=makeEnvelope(heroIn,lockG);
  heroPaper=paper;heroFlap=flap;
  // A narrow map-symbol rim keeps the paper legible against white cloud cover.
  mapEnvelopeRim=new THREE.Mesh(body.geometry,new THREE.MeshBasicMaterial({color:0x182a41,toneMapped:false}));
  mapEnvelopeRim.scale.set(1.11,1.15,1);mapEnvelopeRim.position.z=-.01;
  mapEnvelopeRim.visible=false;heroIn.add(mapEnvelopeRim);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xffc04a,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7}));
  glow.scale.set(.3,.3,1);glow.material.opacity=0;glow.position.z=-.02;heroIn.add(glow);heroGlow=glow;
  // Added light vanishes against a bright sky or lawn. By day the halo tints what is behind it instead.
  heroHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xffb01f,depthWrite:false,transparent:true,opacity:0,fog:false,toneMapped:false}));
  heroHalo.scale.set(.44,.36,1);heroHalo.position.z=-.03;heroIn.add(heroHalo);
  tap(body,()=>current!==MODEL&&!done&&!busy,()=>mainAction());
}
const heroLight=new THREE.PointLight(0xffc870,0,0,2);hero.add(heroLight);
const flareT=canvasTex(512,64,(g,w,h)=>{
  g.clearRect(0,0,w,h);const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,"rgba(255,255,255,0)");a.addColorStop(.5,"rgba(255,255,255,1)");a.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=a;g.fillRect(0,0,w,h);
  const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,"rgba(0,0,0,1)");b.addColorStop(.5,"rgba(0,0,0,0)");b.addColorStop(1,"rgba(0,0,0,1)");g.globalCompositeOperation="destination-out";g.fillStyle=b;g.fillRect(0,0,w,h);g.globalCompositeOperation="source-over";
});flareT.redraw();
const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:flareT.tex,color:0xffd58a,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));flare.scale.set(.85,.06,1);hero.add(flare);
seaLabel=textSprite(ui.labels.sea,.055,{plain:true});seaLabel.position.set(0,.2,0);seaLabel.visible=false;hero.add(seaLabel);labels.push({sp:seaLabel,key:"sea"});
speedLabel=textSprite(ui.labels.speed,.07,{plain:true});speedLabel.position.set(-.52,.2,0);speedLabel.material.opacity=0;speedLabel.visible=false;hero.add(speedLabel);labels.push({sp:speedLabel,key:"speed"});
const core=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xfff3d6,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));core.scale.set(.3,.3,1);hero.add(core);
const TRAIL=46,trailPos=new Float32Array(TRAIL*3),trailGeo=new THREE.BufferGeometry();
trailGeo.setAttribute("position",new THREE.BufferAttribute(trailPos,3));
const trail=new THREE.Points(trailGeo,new THREE.PointsMaterial({map:GLOW,color:0xffcf6a,size:.05,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));
trail.frustumCulled=false;scene.add(trail);
function heroScaleAt(p){
  if(p.x>900) return 5;
  if(p.x<2.3){
    // In front of the phone, fit the outgoing envelope below the prompt.
    if(current===0||current===1) return .19+.23*smooth(1.49,1.7,p.x);
    return .42;
  }
  if(p.x<9) return .42+5.58*smooth(2.3,9,p.x);
  if(p.x<292) return 6;
  if(p.x<304) return 6-2*smooth(292,304,p.x);
  if(p.x<317) return 4;
  if(p.x<322) return 4-2.4*smooth(317,322,p.x);
  return 1.6;
}
function showHero(v,dur=.45){const a=heroVis;tween(0,dur,p=>{heroVis=a+(v-a)*p;},v?outBack:ease);}

// A radio pulse has a narrow leading crest and fades behind it as it expands.
const radioBand=new THREE.RingGeometry(.94,1.035,112);
function wavefront(color) {
  const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,
    side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false});
  material.forceSinglePass=true;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 ringPoint;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nringPoint=position.xy;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 ringPoint;')
      .replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
        float r=length(ringPoint);
        float aa=min(.018, fwidth(r));
        float crest=1.-smoothstep(.004,.009+aa,abs(r-1.));
        float wake=smoothstep(.94,.994,r)*(1.-smoothstep(.991,1.021,r));
        diffuseColor.a*=crest+.32*wake;`);
  };
  return new THREE.Mesh(radioBand,material);
}
/* radio rings */
const rings=[];
for(let i=0;i<10;i++){
  const m=wavefront(0x9ddfff);
  m.visible=false;scene.add(m);rings.push({m,life:1,dur:1,max:1});
}
let ringI=0;
function emitRing(pos,dir,max,dur=1.5){const r=rings[ringI++%rings.length];r.m.position.copy(pos);r.m.lookAt(pos.clone().add(dir));r.life=0;r.dur=dur;r.max=max;r.m.visible=true;}

/* radio waves: circles that face the viewer and spread from a glowing point */
const waves=[],waveCore=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xffd070,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));
waveCore.visible=false;scene.add(waveCore);
for(let i=0;i<10;i++){
  const m=wavefront(0xffa340);
  m.visible=false;scene.add(m);waves.push({m,life:1,dur:1,max:1});
}
let waveI=0,waveOn=0;
function emitWave(pos,max,dur){const r=waves[waveI++%waves.length];r.m.position.copy(pos);r.life=0;r.dur=dur;r.max=max;r.m.visible=true;}

/* packets */
const packets=["#f4a62a","#ff6f91","#4ade80","#b685ff"].map(c=>{
  const g=new THREE.Group(),m=new THREE.Mesh(new RoundedBoxGeometry(.62,.42,.08,2,.04),E(c,2.4));g.add(m);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:c,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));s.scale.set(2.4,2.4,1);g.add(s);
  g.visible=false;scene.add(g);return g;
});

/* =====================================================================
   THE PLANET: shows where the trip goes (its own little scene, far away from the world)
   ===================================================================== */
const GC=V(2000,0,0),GR=10,globe=new THREE.Group();globe.position.copy(GC);globe.visible=false;scene.add(globe);
const ll=(lat,lon,r=GR)=>{const ph=(90-lat)*Math.PI/180,th=(lon+180)*Math.PI/180;return V(-r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph),r*Math.sin(ph)*Math.sin(th));};
function arcPts(a,b,n,lift){
  const A=ll(a[0],a[1],1),B=ll(b[0],b[1],1),ang=A.angleTo(B),sn=Math.sin(ang),out=[];
  for(let i=0;i<=n;i++){const t=i/n;out.push(A.clone().multiplyScalar(Math.sin((1-t)*ang)/sn).addScaledVector(B,Math.sin(t*ang)/sn).multiplyScalar(GR*(1.012+lift*ang*Math.sin(Math.PI*t))));}
  return out;
}
let globeOn=false,webOn=false,gAng=0,webP=0;
const globeLabels=[],routePins=[],gTmp=V(0,0,0),gRight=V(1,0,0),gUp=V(0,1,0);
const HOME_LL=[28.4,-81.5],FAR_LL=[40.71,-74.01],GDIR=ll(35.2,-73.8,1);
const floridaDirection=ll(...HOME_LL,1);
let regionZoom=1,routeProgress=0,matchWeight=0;
const flightMatch=V(0,0,0),flightPoint=V(0,0,0),flightView=V(0,0,0);
const routeCurve=new THREE.CatmullRomCurve3((()=>{
  // Bow out over the Atlantic, the way the undersea cable leaves the coast.
  const east=ll(...HOME_LL,1).cross(ll(...FAR_LL,1)).normalize().negate(),pts=arcPts(HOME_LL,FAR_LL,64,.085);
  return pts.map((p,i)=>{const r=p.length();return p.addScaledVector(east,.85*Math.sin(Math.PI*i/64)).setLength(r);});
})());
const globeRoute=createGlobeRoute(globe,routeCurve,GLOW);
let web,spaceStars,earth;
function endpointMarker(color){
  const icon=canvasTex(80,80,g=>{
    for(const [radius,fill] of [[35,"#142038"],[29,"white"],[22,color]]){
      g.beginPath();g.arc(40,40,radius,0,2*Math.PI);g.fillStyle=fill;g.fill();
    }
  });
  icon.redraw();
  const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:icon.tex,transparent:true,depthWrite:false,fog:false,toneMapped:false}));
  marker.name="Route endpoint";
  marker.scale.setScalar(.42);
  marker.renderOrder=4;
  return marker;
}
function setRoute(progress){
  routeProgress=progress;
  globeRoute.setRoute(progress);
}
function setWeb(p){webP=p;web.geometry.instanceCount=Math.floor(web.userData.n*p);}
{
  earth=addEarth(globe,GR);
  [[HOME_LL,"you"],[FAR_LL,"dcs"]].forEach(([p,key],i)=>{
    // Dark rims keep both endpoints legible over bright cloud and land.
    const dot=endpointMarker(i ? "#ffb84f" : "#53cfff");
    dot.position.copy(ll(p[0],p[1],GR*1.012));
    globe.add(dot);routePins.push(dot);
    const sp=textSprite(ui.labels[key],1.15,{plain:true});sp.material.fog=false;sp.material.depthTest=false;sp.renderOrder=5;sp.userData.anchor=ll(p[0],p[1],GR*1.03);sp.userData.nat=sp.scale.clone();
    const set0=sp.userData.set;sp.userData.set=t=>{set0(t);sp.userData.nat=sp.scale.clone();};
    globe.add(sp);labels.push({sp,key});globeLabels.push(sp);
  });
  const H={ny:[40.7,-74],mia:[25.8,-80.2],hal:[44.6,-63.6],rey:[64.1,-21.9],lon:[50.1,-5.5],lis:[38.7,-9.1],mar:[43.3,5.4],dak:[14.7,-17.4],lag:[6.5,3.4],cpt:[-33.9,18.4],for:[-3.7,-38.5],rio:[-22.9,-43.2],bue:[-34.6,-58.4],pan:[9,-79.5],lim:[-12,-77],la:[34,-118.2],sea:[47.6,-122.3],hon:[21.3,-157.9],tok:[35.6,139.7],hk:[22.3,114.2],sin:[1.35,103.8],syd:[-33.9,151.2],akl:[-36.8,174.8],gum:[13.4,144.8],per:[-32,115.9],mum:[19.1,72.9],che:[13.1,80.3],fuj:[25.1,56.3],dji:[11.6,43.1],mom:[-4,39.7],alx:[31.2,29.9]};
  const L="ny-lon ny-lis hal-lon hal-rey rey-lon ny-mia mia-for mia-pan pan-lim for-rio rio-bue for-lis for-dak dak-lis dak-lag lag-cpt cpt-mom mom-dji dji-alx alx-mar dji-mum fuj-mum mum-che che-sin sin-hk hk-tok sin-per per-syd syd-akl syd-gum gum-tok gum-hon hon-la tok-sea tok-la la-lim akl-hon cpt-for lis-lon lis-lag mia-rio ny-for lon-mar bue-cpt lim-bue sea-la".split(" ");
  const pos=[];
  // Schematic cable paths bend around land and follow straits. Keep their
  // height close to the water, below the highlighted point-to-point journey.
  const via={
    "lon-mar":[[47.9,-7.0],[43.2,-10.4],[36.0,-10.0],[35.9,-5.8],[37.4,1.0]],
    "cpt-mom":[[-35.8,20.4],[-34.9,27.6],[-26.6,35.4],[-15.1,41.2]],
    "mom-dji":[[-1.3,43.2],[8.4,52.8],[12.4,51.9]],
    "dji-alx":[[12.6,43.3],[17.2,40.6],[26.8,34.7],[29.8,32.5],[31.4,32.3]],
    "alx-mar":[[34.7,22.2],[35.7,14.6],[38.9,10.3]],
    "sin-hk":[[1.8,105.1],[8.4,110.1],[16.9,113.2]],
    "fuj-mum":[[24.4,58.2],[20.8,65.8]],
    "la-lim":[[21.4,-111.7],[12.2,-97.2],[4.4,-83.9]],
    "lim-bue":[[-26.4,-75.6],[-46.9,-77.0],[-57.4,-68.3],[-48.8,-61.2]],
    "bue-cpt":[[-38.1,-52.4],[-36.4,-9.0]],
    "akl-hon":[[-27.0,178.4],[-9.0,-171.2]]
  };
  L.forEach(key=>{
    const [a,b]=key.split("-"), waypoints=[H[a],...(via[key]||[]),H[b]];
    for(let leg=1;leg<waypoints.length;leg++){
      const pts=arcPts(waypoints[leg-1],waypoints[leg],26,.003);
      for(let i=0;i<pts.length-1;i++)pos.push(...pts[i].toArray(),...pts[i+1].toArray());
    }
  });
  const wg=new LineSegmentsGeometry().setPositions(pos);
  web=new LineSegments2(wg,new LineMaterial({color:0xff343c,linewidth:2,alphaToCoverage:true,fog:false}));
  web.name="Submarine cable routes";
  web.userData.n=wg.instanceCount;setWeb(0);web.visible=false;globe.add(web);
  const ports=new THREE.InstancedMesh(new THREE.SphereGeometry(.041,10,8),E(0xff7869,1.1),Object.keys(H).length);
  const portPose=new THREE.Matrix4();
  Object.values(H).forEach(([lat,lon],i)=>{portPose.makeTranslation(...ll(lat,lon,GR*1.014).toArray());ports.setMatrixAt(i,portPose);});
  web.add(ports);
  const st=[];for(let i=0;i<700;i++){const v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(300+Math.random()*300);st.push(v.x,v.y,v.z);}
  const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.Float32BufferAttribute(st,3));
  spaceStars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.85,depthWrite:false}));globe.add(spaceStars);
}
/* cut to the planet ("route" draws the trip, "web" adds every cable) and back to the world */
function showGlobe(mode){
  matchWeight=0;
  regionZoom=1;globeOn=true;webOn=mode==="web";gAng=0;web.visible=webOn;
  if(webOn){setRoute(1);setWeb(0);tween(.3,2.4,p=>setWeb(p));}
  else if(mode==="flight") setRoute(0);
  else if(reducedMotion.matches) setRoute(1);
  else{setRoute(0);tween(0,2.7,setRoute,ease);}
}
function hideGlobe(){globeOn=false;webOn=false;matchWeight=0;}

// Stay behind the packet leaving the provider, then match its framing on the Earth model.
function flyOntoGlobe(){
  const start=hero.position.clone(),offset=camBase.clone().sub(start),initialAim=lookCur.clone().sub(start);
  const street=new THREE.CatmullRomCurve3([
    start,V(65,.83,-1.82),V(70,.85,-1.45),V(77,.86,-2.7),V(85,.86,-3.6)
  ],false,"centripetal");
  const chase=V(0,0,0),ahead=V(0,0,0);
  tween(0,2.55,p=>{
    street.getPointAt(p,hero.position);
    street.getPointAt(Math.min(1,p+.045),ahead);
    const pull=smooth(.38,1,p);
    chase.set(-3.6+1.3*pull,1.1+8.4*pull,1.4+1.9*pull);
    camBase.copy(hero.position).add(chase.lerp(offset,1-smooth(0,.33,p)));
    lookGoal.copy(hero.position).add(initialAim).lerp(ahead,smooth(0,.28,p));
    lookCur.copy(lookGoal);
  });
  at(2.55,()=>{
    camera.updateMatrixWorld();
    const view=camera.worldToLocal(flightView.copy(hero.position)),depth=Math.max(.1,-view.z);
    flightMatch.set(view.x/depth,view.y/depth,hero.scale.x/depth);
    dissolveView();showGlobe("flight");regionZoom=0;matchWeight=1;
  });
  tween(2.55,3.8,p=>{
    matchWeight=1-smooth(0,.22,p);
    regionZoom=smooth(0,.87,p);
    setRoute(1-(1-p)*(1-p));
  });
  at(6.35,()=>{busy=false;renderHUD();});
}

/* =====================================================================
   CENTER STAGE: when the subject is the data itself, the world dims and the data fills the screen
   ===================================================================== */
scene.add(camera);
const veil=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0x03050c,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));
veil.position.z=-1;veil.renderOrder=900;veil.visible=false;camera.add(veil);
let stage={text:"",lines:[""],n:0,ghost:1,scr:0,lock:0,seed:0},stageGoal=0,stageOn=0,stageScale=1;
const stageBox={w:1,h:.5,y:0};
let byteLayout;
const updateByteHardware=byteHardware(camera);
const stageTex=canvasTex(1400,700,g=>{
  const w=g.canvas.width,h=g.canvas.height,s=stage,port=h>=w;
  g.clearRect(0,0,w,h);g.globalAlpha=1;g.shadowBlur=0;
  const N=(s.text||"").length;
  if(!N) return;
  const pad=w*.025,lines=port?s.lines:[s.text],fs=port?54:62,bubH=lines.length*fs*1.25+44;
  g.textBaseline="middle";
  /* the sentence in its chat bubble: the letter being converted lights up */
  if(s.ghost>0){
    g.globalAlpha=s.ghost;g.font=`800 ${fs}px ${FONT}`;
    const bw=Math.max(...lines.map(l=>g.measureText(l).width))+90;
    rr(g,(w-bw)/2,pad,bw,bubH,40,"#214fae");
    g.textAlign="left";
    let idx=0;
    lines.forEach((l,li)=>{
      let x=(w-g.measureText(l).width)/2;const y=pad+22+fs*.62+li*fs*1.25;
      for(const ch of l){g.fillStyle=idx<s.n?"#f1f5ff":idx===s.n?"#ffd166":"#fff";g.fillText(ch,x,y);x+=g.measureText(ch).width;idx++;}
      idx++;
    });
    g.globalAlpha=1;
  }
  /* one tile per letter: its 8 bits, then scrambled */
  const cols=port?6:8,rows=Math.ceil(N/cols),top=pad+bubH+26,cw=(w-pad*2)/cols,chh=Math.min((h-pad-top)/rows,cw*1.25);
  const bf=Math.floor(Math.min((cw-26)/2.45,(chh-25)/3.2)),gy=top+((h-pad-top)-chh*rows)/2;
  byteLayout={cols,cw,chh,gy,pad};
  g.textAlign="center";
  for(let i=0;i<N;i++){
    const r=Math.floor(i/cols),inRow=r===rows-1?N-cols*r:cols;
    const cx=pad+(i%cols+.5)*cw+(cols-inRow)*cw/2,cy=gy+(r+.5)*chh,on=i<s.n,scr=i<s.scr;
    // Keep the narrated example visible after the reading cursor has moved on.
    const example=on && !scr && s.ghost>0 && s.text[i]==="F";
    rr(g,cx-cw/2+6,cy-chh/2+6,cw-12,chh-12,16,example?"#f9c44c":on?(scr?"rgba(4,20,34,.94)":"rgba(28,19,3,.94)"):"rgba(255,255,255,.05)",on?(scr?"#5fe0ff":"#f4b63a"):"rgba(255,255,255,.16)");
    if(!on) continue;
    const ch=s.text[i];
    // The changing ciphertext is an illustration. Encrypted bytes are still bits.
    const value=scr ? ((i*137+s.seed*89)^(s.seed+i*29)**2)&255 : s.bytes[i];
    const bits=value.toString(2).padStart(8,"0"),a=bits.slice(0,4),b=bits.slice(4);
    const yo=bf*.33;
    if(s.ghost>0&&!scr){g.globalAlpha=s.ghost;g.fillStyle=example?"#181427":"#ffffff";g.font=`800 ${Math.round(bf*.62)}px ${FONT}`;
      // The space mark sits below the baseline, so lift it clear of the bits.
      g.fillText(ch===" "?"␣":ch,cx,cy-bf*(ch===" "?1.42:1.25));g.globalAlpha=1;}
    g.fillStyle=example?"#181427":scr?"#9fe8ff":"#ffd166";g.font=`800 ${bf}px ${MONO}`;
    g.fillText(a,cx,cy-bf*.55+yo);g.fillText(b,cx,cy+bf*.55+yo);
  }
  /* the padlock */
  if(s.lock>0){
    const e=outBack(s.lock),R=Math.min(w,h)*(port?.15:.2)*e,cx=w/2,cy=gy+chh*rows/2+R*.1;
    g.globalAlpha=Math.min(1,s.lock*1.6);
    g.strokeStyle="#f4b63a";g.lineWidth=7;g.beginPath();g.roundRect(pad*.4,gy-pad*.35,w-pad*.8,chh*rows+pad*.7,26);g.stroke();
    g.fillStyle="rgba(3,5,12,.78)";g.beginPath();g.arc(cx,cy,R*1.55,0,7);g.fill();
    g.globalAlpha=1;
  }
});
const stagePlane=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:stageTex.tex,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));
stagePlane.position.z=-.99;stagePlane.renderOrder=901;stagePlane.visible=false;camera.add(stagePlane);
/* fit the stage into the free area between the caption and the bottom bar */
function stageFit(){
  const W=window.innerWidth,H=window.innerHeight;if(!W||!H) return;
  const port=camera.aspect<1,cw=port?840:1400,ch=port?840:700;
  if(stageTex.c.width!==cw||stageTex.c.height!==ch){stageTex.c.width=cw;stageTex.c.height=ch;stageTex.tex.dispose();stageTex.redraw();}
  const top=$("caption").getBoundingClientRect().bottom+16,btm=document.querySelector(".bottom").getBoundingClientRect().top-10;
  const lesson=$("chipLesson");
  lesson.style.top=top+"px";lesson.style.bottom=Math.max(0,H-btm)+"px";
  const k=Math.min(W*(port?.95:.88)/cw,Math.max(140,btm-top)/ch),Hu=2*Math.tan(camera.fov*Math.PI/360)*.99,u=Hu/H;
  stageBox.w=cw*k*u;stageBox.h=ch*k*u;stageBox.y=(.5+VOFF()-(top+btm)/2/H)*Hu;
}
window.addEventListener("resize",stageFit);

/* =====================================================================
   INSIDE THE MODEL
   ===================================================================== */
const ms=new THREE.Group();ms.position.set(MX,0,0);scene.add(ms);
const chipWorld=createChipWorld(ms,{glow:GLOW,envMap:roomEnv});
const capitals=createCapitalModels(ms,{envMap:roomEnv,font:FONT});
const words=new THREE.Group();ms.add(words);
// Keep the probability chart on the same optical axis as the prompt.
const CX=-1.55;
let tok=[],xs=[],widths=[],stamps=[],cells,cellBase=[],arcGroup,chart,chartBars=[],layers,focusTok=4;
function slab(text,color,h=.8,textColor="#141c33",ei=.2){
  const w=(.6+text.length*.24)*h/.8,g=new THREE.Group();
  const body=new THREE.Mesh(new RoundedBoxGeometry(w,h,.3,3,.1*h/.8),new THREE.MeshStandardMaterial({color,roughness:.54,metalness:.09,envMapIntensity:.65,emissive:color,emissiveIntensity:ei}));
  const ct=canvasTex(Math.round(w*240),Math.round(h*240),(c,W,H)=>{
    const mark=text===","||text===".";
    c.clearRect(0,0,W,H);c.fillStyle=textColor;
    c.font=`800 ${Math.round(H*(mark ? 1 : .56))}px ${FONT}`;
    c.textAlign="center";c.textBaseline="middle";
    c.fillText(text,W/2,mark ? H*.22 : H/2+2,W*.95);
  });
  ct.redraw();
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:ct.tex,transparent:true,depthWrite:false}));face.position.z=.157;
  g.add(body,face);tokenHousing(g,w,h,color);
  g.userData={w,body,setText(value){if(value!==text){text=value;ct.redraw();}}};
  return g;
}
function rebuildWords(){
  words.traverse(o=>{if(o.isInstancedMesh) o.dispose();if(o.geometry) o.geometry.dispose();if(o.material){if(o.material.map) o.material.map.dispose();o.material.dispose&&o.material.dispose();}});
  words.clear();
  for(let i=tappables.length-1;i>=0;i--) if(tappables[i].userData.tok!==undefined) tappables.splice(i,1);
  tok=ui.tokens.map(t=>slab(t.word,t.color));
  widths=tok.map(s=>s.userData.w);xs=[];
  let x=0;widths.forEach(w=>{xs.push(x+w/2);x+=w+.35;});
  const shift=-(xs[4]+widths[4]/2)/2;xs=xs.map(v=>v+shift);
  tok.forEach((s,i)=>{s.position.set(xs[i],ROW_Y,0);words.add(s);});
  tok.forEach((s,i)=>{s.userData.body.userData.tok=i;s.userData.body.userData.can=()=>current===MODEL&&(sub===1||sub===2);s.userData.body.userData.tap=()=>{sub===1?selectFingerprint(i):selectAttention(i);};tappables.push(s.userData.body);});
  stamps=[];
  /* fingerprints: 5 x 6 grid of number cells under each word */
  cells=new THREE.InstancedMesh(displayCell(),new THREE.MeshStandardMaterial({roughness:.52,metalness:.16,envMapIntensity:.65}),150);cellBase=[];
  const dark=new THREE.Color(0x141a3c),col=new THREE.Color();
  ui.tokens.forEach((t,ti)=>{
    let v=t.id+17;
    for(let r=0;r<6;r++) for(let c=0;c<5;c++){
      v=(v*9301+49297)%233280;
      // Show the first component of each illustrative vector below its column.
      if(!r&&!c){
        const sample=(2*v/233280-1).toLocaleString(ui.htmlLang,{minimumFractionDigits:2,maximumFractionDigits:2});
        const label=textSprite(sample,.53,{color:t.color,border:"rgba(255,255,255,.24)"});
        // The badge reaches below floor level, so the floor must not cut it off.
        label.material.depthTest=false;label.renderOrder=2;
        label.position.set(xs[ti],.12,0);words.add(label);stamps.push(label);
      }
      cellBase.push({x:xs[ti]+(c-2)*.22,y:1.9-r*.22-.2,delay:ti*.1+r*.05+c*.02});
      cells.setColorAt(cellBase.length-1,col.set(t.color).lerp(dark,1-v/233280));
    }
  });
  cells.instanceColor.needsUpdate=true;fingerprintSockets(cells,xs.slice(0,ui.tokens.length));words.add(cells);
  arcGroup=new THREE.Group();words.add(arcGroup);
  /* next-word chart */
  chart=new THREE.Group();words.add(chart);chartBars=[];
  const prompt=textSprite(ui.prompt+" …|"+ui.exampleOdds,.66,{plain:true});
  prompt.position.set(0,5.18,0);chart.add(prompt);
  scoreTracks(chart,CX+.3,ui.choices);
  ui.choices.forEach((c,i)=>{
    const y=4.1-i*.75,l=slab(c.word,"#27305a",.55,"#ffffff",.05);l.position.set(CX-l.userData.w/2,y,0);chart.add(l);
    const len=c.percent*.045;
    const b=new THREE.Mesh(new RoundedBoxGeometry(1,.41,.22,2,.065),new THREE.MeshStandardMaterial({color:c.color,emissive:c.color,emissiveIntensity:i?.3:.9,roughness:.4}));
    b.position.set(CX+.3,y,0);chart.add(b);
    const p=textSprite(c.percent+"%",.4,{bg:"rgba(8,12,26,.6)"});p.position.set(CX+.3+len+.75,y,0);chart.add(p);
    chartBars.push({b,len,p});
  });
  capitals.setLabels(ui.capitalExamples);
  layers=predictionLayers(ui,slab,textSprite);
  layers.root.position.y=ROW_Y;
  words.add(layers.root);
}
const dummy=new THREE.Object3D();
function setCells(fn){cellBase.forEach((c,i)=>{const s=fn(c);dummy.position.set(c.x,c.y,0);dummy.scale.setScalar(Math.max(.0001,s));dummy.updateMatrix();cells.setMatrixAt(i,dummy.matrix);});cells.instanceMatrix.needsUpdate=true;}
function distForWidth(w,minD=9){return Math.max(minD,w/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect)*1.1);}
function highlightTok(i){tok.forEach((s,k)=>{s.scale.setScalar(k===i?1.14:1);s.userData.body.material.emissiveIntensity=k===i?.55:.2;});}
function selectFingerprint(i){highlightTok(i);subNote=ui.fpInfo(ui.tokens[i]);renderHUD();}
function selectAttention(f,guided=false){
  focusTok=f;highlightTok(f);
  arcGroup.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});arcGroup.clear();
  ui.relations[f].lines.forEach((ln,i)=>{
    // Information flows from available context into the selected position.
    const inset=ln.from===f?.25:0;
    const a=V(xs[ln.from]-inset,ROW_Y+.46,0),b=V(xs[f]+inset,ROW_Y+.46,0),h=1.2+Math.abs(a.x-b.x)*.6;
    const curve=new THREE.QuadraticBezierCurve3(a,V((a.x+b.x)/2,a.y+h,0),b);
    const radius=.02+ln.w*.011;
    const geo=new THREE.TubeGeometry(curve,48,radius,8);
    const signal=new THREE.Mesh(new THREE.SphereGeometry(radius*1.9,12,8),new THREE.MeshBasicMaterial({color:0xfff3ce}));
    signal.visible=false;arcGroup.add(signal);
    // The signal ends at the position receiving context.
    const terminal=new THREE.Mesh(new THREE.TorusGeometry(.077,.018,6,20),new THREE.MeshBasicMaterial({color:ui.tokens[ln.from].color}));
    terminal.position.copy(b);arcGroup.add(terminal);
    const total=geo.index.count;geo.setDrawRange(0,0);
    arcGroup.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:ui.tokens[ln.from].color,emissive:ui.tokens[ln.from].color,emissiveIntensity:.42,roughness:.26,metalness:.3,envMap:roomEnv,envMapIntensity:.7})));
    tween(i*.12,.8,p=>{
      geo.setDrawRange(0,Math.floor(total*p/3)*3);
      signal.visible=p<1;curve.getPointAt(p,signal.position);
    },ease);
  });
  // Tapping France settles it early: this capital is a city.
  if(f===3 && !guided) at(1,()=>{capitalSettled=true;});
  subNote=ui.attention(ui.tokens[f].word,ui.relations[f].label);renderHUD();
}
let modelPan=0, patternsVisible=false, capitalSettled=false, tokenPhase="say";
function modelCam(lookX,lookY,dist,dur){
  const generation=++modelPan;
  const cam=V(MX+lookX,lookY+.5,dist),look=V(MX+lookX,lookY,0);
  if(!dur||camBase.x<900){camBase.copy(cam);lookGoal.copy(look);lookCur.copy(look);return;}
  const start=camBase.clone(),target=lookGoal.clone();
  tween(0,dur,p=>{
    if(generation!==modelPan) return;
    camBase.lerpVectors(start,cam,p);lookGoal.lerpVectors(target,look,p);
  },ease);
}
function fitModelStage(k,dur){
  const compact=camera.aspect<.82;
  capitals.layout(compact);
  const start=xs[0]-widths[0]/2,promptEnd=xs[4]+widths[4]/2,pw=promptEnd-start;
  if(k===0 && compact){
    // Five word/number pairs read down the page on tall screens.
    modelCam(0,3.6,distForWidth(5.65,8.8),dur);
    return;
  }
  // The two models on screen 14 need headroom below the caption.
  if(k===1 && !compact){modelCam(0,2.75,distForWidth(pw+3,12.4),dur);return;}
  if(k<=1){modelCam(0,1.55,distForWidth(pw+(compact?.5:3),10),dur);return;}
  if(k===2){modelCam(0,3.2,distForWidth(pw+(compact?.55:3),13.5),dur);return;}
  if(k===3){modelCam(0,3.26,distForWidth(compact?9.2:10.5,10.55),dur);return;}
  // Leave room below the layers for the calculation or the growing reply.
  const center=compact ? 4.3 : ROW_Y;
  tok.forEach((piece,i)=>piece.position.set(xs[i],center+(compact ? 3.2 : 1.98),0));
  layers.layout(center,compact);
  modelCam(0,center+.22,distForWidth(pw+(compact ? .28 : 2),10.35),dur);
}
window.addEventListener("resize",()=>{
  if(current===MODEL&&camBase.x>=900&&tok.length) fitModelStage(sub,0);
});
function updatePrediction(seconds){
  const cue=predictionAt(lang,["scores","predict","loop"][sub-3],seconds);
  if(sub>=4) layers.update(cue,sub===5,reducedMotion.matches);
  const note=cue.phase==="say" ? "" : ui.subs[sub][cue.phase];
  if(note!==subNote){subNote=note;renderHUD();}
}
function setSub(k){
  // On a phone the five pairs form a column. Fan it into the next
  // lesson's sentence as the camera backs up, before showing the grids.
  const column=k===1 && sub===0 && camera.aspect<.82 && !reducedMotion.matches
    ? tok.map(piece=>piece.position.clone()) : null;
  clearTasks();
  if((k===3 && sub===2) || (k===4 && sub===3)) dissolveView();
  sub=k;subNote="";busy=false;boost=1;heroScaleOverride=5;
  tok.forEach((s,i)=>{s.visible=k!==3;s.position.set(xs[i],ROW_Y,0);s.scale.setScalar(1);});
  highlightTok(-1);
  layers.root.visible=k>=4;chart.visible=k===3;arcGroup.visible=k===2;
  stamps.forEach(s=>s.visible=k===1||k===2);
  cells.visible=k===1||k===2;setCells(()=>1);
  heroVis=0;
  // Behind a dissolve, or coming from another place, the next structure is already standing.
  chipWorld.show(k,reducedMotion.matches || camBase.x<900 || k===3 || k===4);
  capitalSettled=false;
  capitals.show(k===2?{city:1,money:1}:{},reducedMotion.matches || camBase.x<900 || k>2);
  fitModelStage(k,reducedMotion.matches || k===5 ? 0 : column ? .76 : k>=3 ? .65 : 1.2);
  if(k===0){
    tokenPhase="say";
    showChipLesson(ui,"tokens");
  }
  if(k===1){
    setCells(()=>0);
    patternsVisible=false;
    if(column){
      const row=tok.map(piece=>piece.position.clone());
      cells.visible=false;stamps.forEach(label=>label.visible=false);
      // Clear the adjacent columns before closing the vertical gaps.
      tween(0,.76,p=>tok.forEach((piece,i)=>{
        const x=THREE.MathUtils.lerp(column[i].x,row[i].x,1-(1-p)**1.4);
        const y=THREE.MathUtils.lerp(column[i].y,row[i].y,p**4);
        piece.position.set(x,y,0);
        piece.scale.setScalar((i===1 ? 1.14 : 1)*(1-.14*Math.sin(Math.PI*p)));
      }),ease);
      at(.76,()=>{cells.visible=true;stamps.forEach(label=>label.visible=true);});
    }
    tween(column ? .76 : .05,.85,p=>{setCells(c=>clamp01(p*2.4-c.delay*2));patternsVisible=p>.35;});
    highlightTok(1);
  }
  if(k===2){at(.12,()=>{if(!subNote) selectAttention(3,true);});}
  if(k===3){
    chartBars.forEach(({b,len,p},i)=>{
      b.scale.x=.001;p.visible=false;
      tween(.5+i*.12,.9,t=>{b.scale.x=Math.max(.001,len*t);b.position.x=CX+.3+len*t/2;},ease);
      at(1.4+i*.12,()=>p.visible=true);
    });
  }
  if(k>=4) updatePrediction(0);
  setTimer([.3,2,6,12,15,19.8][k]);
  renderHUD();
}

/* =====================================================================
   CAMERA RIG + TRAVEL
   ===================================================================== */
const camBase=V(1.16,.9,.035),lookGoal=V(1.5,.845,0),lookCur=lookGoal.clone(),lookEff=V(0,0,0);
// Use the die in the middle left sled as the focus for the handoff.
const GPU_FOCUS=chips[4].getWorldPosition(V(0,0,0));
// One soft key light rakes across the board, so every part casts a small shadow.
const gpuLight=new THREE.SpotLight(0xffe6c4,0,2.4,.34,.85,2);
gpuLight.position.copy(GPU_FOCUS).add(V(.42,.52,-.62));gpuLight.target.position.copy(GPU_FOCUS);
gpuLight.castShadow=true;gpuLight.shadow.mapSize.set(2048,2048);gpuLight.shadow.camera.near=.4;gpuLight.shadow.camera.far=1.6;
gpuLight.shadow.bias=-.0004;gpuLight.shadow.normalBias=.0004;gpuLight.shadow.radius=3;
gpuLight.shadow.autoUpdate=false;gpuLight.visible=false;scene.add(gpuLight,gpuLight.target);
const GPU_POSE={hero:[339.74,1.52,3.32],cam:[339.25,1.5,2.15],look:GPU_FOCUS.toArray()};
const sealedAtPhone=[1.46,.975,-.008];
const POSE=[
  {hero:[1.47,.99,0],cam:[1.19,1.02,.008],look:[1.5,.955,.008]},
  {hero:sealedAtPhone,cam:[1.115,1.02,.008],look:[1.5,.955,.044]},
  {hero:[118,3.5,0],cam:[111,6.2,3.4],look:[140,-1,0]},
  {hero:[298,.62,0],cam:[285,4.25,2.75],look:[300,3.32,0]},
  null,
  {hero:[1.475,1.035,-.07],cam:[1.2,1.035,.05],look:[1.5,.975,-.012]}
];
// Match the flying paper to the inline envelope on either handset display.
function replyLanding(){
  const screen=photoGrip.ready?photoGrip.screen:phoneScreen;
  const {width,height,reply}=phoneLayout;
  if(!screen.geometry.boundingBox) screen.geometry.computeBoundingBox();
  const bounds=screen.geometry.boundingBox, size=bounds.getSize(V(0,0,0));
  const target=V(bounds.min.x+size.x*reply.x/width,bounds.max.y-size.y*reply.y/height,0);
  const approach=screen.localToWorld(target.clone().add(V(.012,.018,.041)));
  const aboveHand=screen.localToWorld(target.clone().add(V(.09,.062,.052)));
  const scale=size.x*reply.width/width/.16; // folded paper width
  target.z=.005*scale; // rear face clears the glass until the inline image takes over
  return {contact:screen.localToWorld(target),approach,aboveHand,scale,
    rotation:screen.getWorldQuaternion(new THREE.Quaternion())};
}
let landingPose=null, landingProgress=0;
function receiveReply(delivery){
  landingPose=null;heroScaleOverride=null;
  heroVis=0;
  phoneState.delivery=delivery;
  if(delivery==="read") phoneState.words=[...ui.answer];
  redrawPhone();
}
function landReply(landing,delay,duration){
  tween(delay,duration,p=>{
    landingPose=landing;landingProgress=p;
    hero.position.lerpVectors(landing.approach,landing.contact,p);
  },ease);
  at(delay+duration,()=>receiveReply("sealed"));
}
function homeRoute(){
  const points=[
    ...homeMessagePoints,[65,.59,-1.95],[70,.35,-1.6],[100,.35,0],[118,.6,0],
    [130,.8,0],[150,-8,0],[190,-12.3,0],[230,-8,0],[250,.8,0],[263,3,0],[285,3,0],
    [298,2,0],[306,1.8,0],[313.5,1.6,0],[316,1.6,2.6],[319,1.6,2.6],[339.74,1.52,3.32]];
  return new THREE.CatmullRomCurve3(points.map(v3),false,"centripetal");
}
const messageCable=seaCurves[1], messageCableLength=messageCable.getLength();
const cableTangent=V(0,0,0), cablePoint=V(0,0,0);
const seaRideEnd=.8;
const rideCableU=p=>clamp01(p*.96+.03);
const onSeabed=x=>smooth(130,138,x)*(1-smooth(242,250,x));

// Put the trail and the envelope's lower edge on the armor, including the thicker repeater sleeves.
function cableSurfaceAt(u,point){
  messageCable.getPointAt(u,point);
  messageCable.getTangentAt(u,cableTangent);
  const distance=Math.min(...seaRepeaterStops.map(stop=>Math.abs(u-stop)*messageCableLength));
  // The sleeve has a straight barrel, conical ends and raised rings at its center and either side.
  const taper=clamp01((1.395-distance)/.55);
  const ringDistance=Math.min(distance,Math.abs(distance-.6));
  const radius=seaCableRadius+.15*taper+.045*(1-smooth(.018,.073,ringDistance));
  // Offset along the normal so the point also tracks the armor on a slope.
  point.x-=(radius+.012)*cableTangent.y;
  point.y+=(radius+.012)*cableTangent.x;
}

// Continue from the final seabed frame along the actual cable geometry on both sides of the landing.
let shoreShot=null;
function followCableAshore(fromSeabed){
  const startU=rideCableU(seaRideEnd),waterLength=(1-startU)*messageCableLength;
  const entrance=v3(POSE[3].hero),landLength=entrance.x-campusCable.getPointAt(0).x;
  if(!fromSeabed){
    const start=V(0,0,0);cableSurfaceAt(startU,start);
    const cam=start.clone().add(V(-5.5,2.2,3.3));
    placeAt(3,{hero:start.toArray(),cam:cam.toArray(),look:start.toArray()});
  }
  const cameraStart=camBase.clone(),aimStart=lookCur.clone(),aimEnd=v3(POSE[3].look);
  const offset=V(0,0,0),arrivalOffset=v3(POSE[3].cam).sub(entrance);
  shoreShot=p=>{
    const distance=p*(waterLength+landLength);
    if(distance<=waterLength){
      cableSurfaceAt(startU+distance/messageCableLength,hero.position);
      hero.position.y+=(1-onSeabed(hero.position.x))*.24;
    }else{
      const ashore=distance-waterLength;
      campusCable.getPointAt(ashore/campusCable.getLength(),hero.position);
      hero.position.y+=seaCableRadius+.012+.24+.14*smooth(0,landLength,ashore);
    }
    const land=smooth(245,275,hero.position.x),blend=smooth(0,.16,p);
    offset.set(-5.5,2.2,3.3).lerp(arrivalOffset,land);
    camBase.copy(hero.position).add(offset).lerp(cameraStart,1-blend);
    lookGoal.copy(hero.position);lookGoal.y+=.24;
    lookGoal.lerp(aimEnd,smooth(274,298,hero.position.x)).lerp(aimStart,1-blend);
    if(p===1){shoreShot=null;busy=false;renderHUD();}
  };
}

function followCableHome(point){
  const weight=onSeabed(point.x);
  if(!weight) return;
  // The return trip uses a different spline. Find the same point on the cable by world X.
  let lo=0,hi=1;
  for(let i=0;i<14;i++){
    const mid=(lo+hi)/2;
    messageCable.getPointAt(mid,cablePoint);
    if(cablePoint.x<point.x) lo=mid; else hi=mid;
  }
  cableSurfaceAt((lo+hi)/2,cablePoint);
  point.lerp(cablePoint,weight);
}

function travel(o){
  at(o.delay||0,()=>{
    const ec=o.env&&new THREE.CatmullRomCurve3([hero.position.clone(),...o.env.map(v3)],false,"catmullrom",.35);
    const cc=o.cam&&new THREE.CatmullRomCurve3([camBase.clone(),...o.cam.map(v3)],false,"catmullrom",.35);
    const l0=lookGoal.clone(),l1=o.look?v3(o.look):null;
    tween(0,o.dur,p=>{
      if(ec) ec.getPointAt(p,hero.position);
      if(cc) cc.getPointAt(p,camBase);
      if(o.follow!==false){
        lookGoal.copy(hero.position);
        if(l1) lookGoal.lerp(l1,smooth(.55,1,p));
        // At aisle speed even a short spring delay can put the aim point
        // behind the camera. Pick up the subject smoothly, then track it.
        if(o.track) lookCur.lerpVectors(l0,lookGoal,smooth(0,.22,p));
      }
      else if(l1) lookGoal.lerpVectors(l0,l1,p);
    },o.easing||ease);
  });
}
// Follow the real cable back to the wall. Let the camera rise to the
// office window as the wired signal disappears into the house below it.
function rideHome(dur){
  const path=homeRoute(),length=path.getLength();
  const windowCam=V(2.26,1.52,0),windowAim=V(1.4,1.36,0);
  const aisleCam=V(GX+.65,1.82,ROW_Y);
  tween(0,dur,t=>{
    const u=1-ease(t);
    path.getPointAt(u,hero.position);
    followCableHome(hero.position);
    const s=heroScaleAt(hero.position);
    path.getPointAt(clamp01(u+(2.6*s+.5)/length),camBase);
    // The return spline ends at the GPU, so a clamped chase offset would
    // start directly above the envelope. Pull back along the aisle, then
    // keep the lens below the scanner crossbar as the packet scales up.
    camBase.y=THREE.MathUtils.lerp(camBase.y+.3*s,aisleCam.y,smooth(291,299,camBase.x));
    camBase.lerp(aisleCam,smooth(331,339,hero.position.x));
    // Stay close to the packet when it crosses the surface. At full chase
    // distance the camera sees a reflection instead of the submerged cable.
    // Interpolate the chase distance on dry land. Blending the underwater
    // and inland heights here made the lens dip back under for one frame.
    const sea=smooth(92,126,hero.position.x)*(1-smooth(247,276,hero.position.x));
    if(sea>0){
      const chase=tmpV.set(hero.position.x+5.5,hero.position.y+1.9,hero.position.z+2.9);
      chase.y=Math.max(chase.y,bedHeight(chase.x,chase.z)+1.65);
      camBase.lerp(chase,sea);
    }
    const approach=smooth(.74,1,t);
    camBase.lerp(windowCam,approach);
    lookGoal.copy(hero.position).lerp(windowAim,smooth(.74,.93,t));
    // A spring following a fast packet can point at empty water on the way up.
    lookCur.copy(lookGoal);
    heroS=s;
    heroVis=1-smooth(.84,.93,t);
  });
}

function returnOverWifi(){
  dissolveView();
  placeAt(1);
  const {router,routerSignal}=writingDesk;
  const antenna=router.localToWorld(routerSignal.antennaTip.clone());
  const landing=replyLanding();
  const hop=new THREE.QuadraticBezierCurve3(antenna,landing.aboveHand,landing.approach);
  hero.position.copy(antenna);heroVis=0;heroS=.19;
  for(let i=0;i<TRAIL;i++) antenna.toArray(trailPos,i*3);
  for(let i=0;i<6;i++) at(i*.25,()=>emitWave(hero.position,.047,.53));
  tween(0,1.85,p=>{
    hop.getPointAt(p,hero.position);
    waveOn=smooth(0,.1,p)*(1-smooth(.6,1,p));
    heroVis=smooth(.12,.38,p);
    // A close lens already magnifies the paper. Keep it inside the frame
    // and arrive at the size of the inline envelope, including on phones.
    heroS=heroScaleOverride=THREE.MathUtils.lerp(.19,landing.scale*1.25,p);
  },ease);
  travel({cam:[POSE[HOME].cam],look:POSE[HOME].look,dur:2.55,follow:false});
  landReply(landing,1.85,.7);
  at(2.55,()=>{busy=false;renderHUD();});
}
function placeAt(i,P=POSE[i]){
  heroScaleOverride=null;
  hero.position.set(...P.hero);camBase.set(...P.cam);lookGoal.set(...P.look);lookCur.copy(lookGoal);
  heroS=heroScaleAt(hero.position);heroVis=i===0?0:1;
  lockGoal=lockOn=(i<=3||i===HOME)?1:0;
  for(let k=0;k<TRAIL;k++) hero.position.toArray(trailPos,k*3);
}
/* =====================================================================
   STOP LOGIC
   ===================================================================== */
function resetStop(i){
  if(i===0||i===HOME) thumbPress=tapFx=0;
  if(i===0){phoneState={mode:"draft",bits:null,cipher:null,words:[]};redrawPhone();}

  if(i===2) packets.forEach(p=>{p.visible=false;p.scale.setScalar(1);});
  if(i===3){
    secState="idle";secTex.redraw();laser.visible=false;greenMats.forEach(m=>m.emissiveIntensity=.4);archStrips.emissive.set(0x35d6ff);
    chips.forEach(c=>c.material.emissiveIntensity=0);nums.forEach(n=>n.visible=false);
  }
  if(i===HOME){phoneState={mode:"answer",bits:null,words:[]};redrawPhone();}
}
const bits=()=>Array.from({length:11},()=>Math.random()<.5?"0":"1").join("");
const actions=[
  ()=>{ /* send: the words lift off the phone, become numbers, get locked, fold into the envelope */
    phoneState.mode="sent";redrawPhone();
    travel({cam:[[1.3,1.03,.015]],look:[1.5,.998,.005],dur:.9,follow:false});
    const txt=ui.prompt,N=ui.bytes.length;
    stage={mode:"bits",text:txt,bytes:ui.bytes,lines:ui.promptLines,n:0,ghost:1,scr:0,lock:0,seed:0};stageScale=1;stageTex.redraw();
    stageGoal=1;
    for(let i=1;i<=N;i++) at(.4+1.5*i/N,()=>{stage.n=i;stageTex.redraw();});
    at(6.2,()=>{stage.ghost=0;stageTex.redraw();});
    for(let k=1;k<=18;k++) at(6.3+k*.11,()=>{stage.scr=Math.ceil(N*k/18);stage.seed=k;stageTex.redraw();});
    for(let k=1;k<=6;k++) at(6.2+k*.05,()=>{stage.lock=k/6;stage.seed++;stageTex.redraw();});
    tween(9.4,.55,p=>{stageScale=1-p;},ease);
    at(9.7,()=>{stageGoal=0;lockGoal=1;showHero(1,.6);});
    travel({delay:9.4,env:[sealedAtPhone],cam:[POSE[1].cam],look:POSE[1].look,dur:1.4});
    return 10.95;
  },
  ()=>{ /* The home route: phone to Wi-Fi router, then fiber to the provider. */
    cellularView=false;placeAt(1);
    const {router,routerSignal}=writingDesk;
    const start=hero.position.clone(),view=camBase.clone(),aim=lookGoal.clone();
    const tip=V(0,0,0),closeup=V(0,0,0),cableAim=V(0,0,0);
    const portrait=1-smooth(.43,.8,camera.aspect);
    const front=V(-.146,.235,.365+.07*portrait);
    const side=V(-.31-.055*portrait,.25,-.025);
    const receiver=V(-.04+.035*portrait,.085,0);
    tween(0,.24,p=>{waveOn=p;});
    for(let n=0;n<7;n++) at(n*.25,()=>emitWave(hero.position,.047,.53));
    tween(0,2,p=>{
      router.localToWorld(tip.copy(routerSignal.antennaTip));
      router.localToWorld(closeup.copy(front));
      hero.position.lerpVectors(start,tip,p);
      // The paper represents a radio message. Resolve it into the signal at the antenna.
      heroVis=1-smooth(.63,1,p);
      camBase.lerpVectors(view,closeup,p);
      router.localToWorld(cableAim.copy(receiver));lookGoal.lerpVectors(aim,cableAim,p);
    },ease);
    tween(2,.25,p=>{waveOn=1-p;});
    // Sweep around the side to reveal the wired handoff at the rear jack.
    tween(2,2.3,p=>{
      const turn=smooth(0,.82,p),progress=smooth(.35,1,p);
      router.localToWorld(camBase.lerpVectors(front,side,turn));
      routerSignal.setActivity(Math.sin(Math.PI*Math.min(1,p/.8)),p<1?progress*routerSignal.wallU:0);
      routerSignal.cable.getPointAt(progress*routerSignal.wallU,cableAim);
      lookGoal.copy(receiver).lerp(cableAim,(.76-.24*portrait)*turn);
      router.localToWorld(lookGoal);
    });
    // Cut outside the wall and follow the same service line along the street.
    const track=p=>{
      // Start beyond the garden canopy, then widen out over the service line.
      homeMessagePath.getPointAt(.14+.86*p,hero.position);
      const widen=smooth(0,.25,p);
      camBase.copy(hero.position).add(tmpV.set(-3.2-1.6*widen,3.4,1.9+3.7*widen));
      lookGoal.copy(hero.position);
      const arrival=smooth(.88,1,p);
      lookGoal.x+=(providerX-lookGoal.x)*arrival;
      lookGoal.z+=(providerZ-lookGoal.z)*arrival;
    };
    at(4.35,()=>{dissolveView();heroVis=1;track(0);lookCur.copy(lookGoal);});
    tween(4.35,4.2,track,ease);
    return 9;
  },
  ()=>{ /* Reveal the cable layers, then follow the envelope along the sea floor. */
    const tmp=V(0,0,0);
    hideGlobe();placeAt(2);heroDark=0;setLegend(false);
    let coastCamera;
    const rideTo=p=>{
      coastCamera.getPointAt(p,camBase);
      cableSurfaceAt(rideCableU(p),tmp);
      const contact=onSeabed(tmp.x);
      tmp.y+=(1-contact)*.24;
      hero.position.copy(tmp);
      lookGoal.copy(hero.position);
      lookGoal.y+=.24*contact;
      lookCur.lerp(lookGoal,.5);
    };
    cutFx.reset();
    focusFiber();
    for(let i=0;i<TRAIL;i++) hero.position.toArray(trailPos,i*3);
    at(6.2,()=>{
      // Pull back from the glass to the cable laid on the seabed.
      dissolveView();
      placeAt(2);heroDark=0;setLegend(false);
      coastCamera=new THREE.CatmullRomCurve3([camBase.clone(),...[[124,3.2,2.6],[140,-3.4,2.6],[165,-10.3,3],[190,-11.6,3.4],[215,-10.3,3],[240,-3.4,2.6],[252,2.6,3],[257,4.2,3.6]].map(v3)],false,"catmullrom",.35);
      // Start at the submerged cable and finish on the rising continental slope.
      // The fish and cable remain visible if the viewer stays to listen.
      rideTo(.23);
      tween(0,6.1,p=>rideTo(.23+(seaRideEnd-.23)*p),ease);
      speedLabel.visible=true;
      tween(.1,.4,p=>{speedLabel.material.opacity=p;});
      tween(2.4,.5,p=>{speedLabel.material.opacity=1-p;});
      at(2.9,()=>{speedLabel.visible=false;});
    });
    return 12.45;
  },
  ()=>{ /* data center: the door checks and unlocks, then through the hall to the chips */
    secState="checking";secTex.redraw();
    travel({env:[[310,1.7,0]],cam:[[296,2.5,.65],[300.5,2.12,.08],[303.4,2.45,1.3]],look:[312,2.5,0],track:true,dur:1});
    at(1,()=>{laser.visible=true;});
    tween(1,1.8,p=>{laser.position.y=3-2.7*Math.sin(Math.PI*p);});
    let sp=null,pop=0;
    at(2.8,()=>{laser.visible=false;});
    at(3.65,()=>{
      lockGoal=0;
      sp=textSprite("“"+ui.prompt+"”",.34,{bg:"#2f6fed",color:"#fff",border:"rgba(255,255,255,.75)"});scene.add(sp);temps.push(sp);
      const W=sp.scale.x,Hh=sp.scale.y;sp.scale.set(.001,.001,1);
      tween(.15,.5,p=>{pop=Math.max(.001,p);},outBack);
      tween(inspection-3.65+.2,.4,p=>{pop=Math.max(.001,1-p);},ease);
      tween(0,8.4,()=>{const k=pop*heroS/4;sp.scale.set(W*k,Hh*k,1);sp.position.copy(hero.position);sp.position.y+=.16*heroS;});
    });
    at(6.45,()=>{secState="ok";secTex.redraw();archStrips.emissive.set(0x4ade80);});
    at(inspection,()=>greenMats.forEach(m=>m.emissiveIntensity=3));
    travel({delay:inspection,env:[[313.2,1.7,0],[316,1.6,2.6],[319.5,1.6,2.6],[330,1.7,2.6],GPU_POSE.hero],cam:[[306.5,2.3,-.48],[310.9,1.96,-.16],[313,1.86,.03],[317,1.82,2.55],[326,1.82,2.6],[336,1.68,2.4],GPU_POSE.cam],look:GPU_POSE.look,track:true,dur:2});
    chips.forEach((c,k)=>tween(inspection+1.65+k*.07,.35,p=>{c.material.emissiveIntensity=(k===4?.92:.51)*p;}));
    // The envelope slips into the rack as the camera closes in on one board.
    travel({delay:inspection+2,env:[[GX+.02,1.3,3.5]],dur:1.2,follow:false});
    tween(inspection+2.1,.8,p=>{heroVis=1-p;});
    at(inspection+2,()=>{
      gpuShot.from.copy(camBase);gpuShot.aim.copy(lookGoal);gpuShot.blend=reducedMotion.matches?1:0;
      if(sp) sp.visible=false;
      showChipLesson(ui,"gpu");stageFit();
    });
    if(!reducedMotion.matches) tween(inspection+2,2.1,p=>{gpuShot.blend=p;},ease);
    return inspection+5.75;
  },
  null,
  ()=>{ /* the envelope is unlocked on the phone and the whole answer lands at once */
    receiveReply("sealed");
    if(!reducedMotion.matches){
      travel({cam:[[1.315,1.018,.018]],look:[1.5,1,-.005],dur:2.85,follow:false});
    }
    return 6.1;
  }
];

// Hold the real board in the space between the prompt and the question mark,
// whatever the window's shape, with a slow drift that lets the metal catch the light.
const gpuShot={blend:0,from:V(0,0,0),aim:V(0,0,0),work:0};
function frameGpu(dt){
  const space=current===3 ? boardSpace() : null;
  gpuShot.work+=((space?1:0)-gpuShot.work)*(1-Math.exp(-dt*2.2));
  gpuBoards.tick(amb,gpuShot.work);
  gpuLight.intensity=3.4*gpuShot.work;
  if(!space || !space.width) return;
  const W=window.innerWidth,H=window.innerHeight,world=BOARD.width*BOARD.scale;
  const size=world/space.width,distance=size*H/(2*Math.tan(camera.fov*Math.PI/360));
  // Screen right is toward -x here, because the camera faces +z.
  const x=(space.left+space.width/2-W/2)*size,y=(space.top+space.height/2-H*(.5+VOFF()))*size;
  const calm=reducedMotion.matches?0:1,yaw=.13+.1*calm*Math.sin(amb*.33),pitch=.1+.035*calm*Math.sin(amb*.27);
  const aim=tmpV.set(GPU_FOCUS.x+x,GPU_FOCUS.y+y,GPU_FOCUS.z);
  lookGoal.lerpVectors(gpuShot.aim,aim,gpuShot.blend);
  camBase.set(aim.x+Math.sin(yaw)*distance,aim.y+Math.sin(pitch)*distance,aim.z-Math.cos(yaw)*distance);
  camBase.lerpVectors(gpuShot.from,camBase,gpuShot.blend);
  lookCur.copy(lookGoal);
}
// The next lessons happen inside this chip, so go in through its surface.
function diveIntoChip(){
  const from=camBase.clone(),aim=lookGoal.clone(),end=GPU_FOCUS.clone().add(V(0,0,-.075));
  tween(0,.95,p=>{
    camBase.lerpVectors(from,end,p*p*(3-2*p));
    lookGoal.lerpVectors(aim,GPU_FOCUS,smooth(0,.7,p));lookCur.copy(lookGoal);
  });
  at(.95,()=>{dissolveView(620);lockGoal=lockOn=0;setSub(0);});
}

function go(i,cut){
  if(i<0||i>HOME) return;
  const leavingIntro=introOn;
  introOn=false;
  const cinematic=!cut&&i===current+1,atBoard=!!boardSpace();
  clearTasks();
  if(leavingIntro && i===0) dissolveView();
  done=false;replayed=false;subNote="";sub=0;busy=true;beat=-1;item=0;fin=0;boost=1.5;
  current=i;
  setTimer(T[i]);renderHUD();
  if(cinematic && ((i===3 && globeOn) || i===HOME)) dissolveView();
  hideGlobe();resetStop(i);
  if(i===1){
    if(!cinematic){resetStop(0);phoneState.mode="sent";redrawPhone();}
    placeAt(1);busy=false;renderHUD();return;
  }
  if(i===2 && cinematic && !reducedMotion.matches){
    flyOntoGlobe();
    return;
  }
  if(i===3){
    if(reducedMotion.matches){placeAt(3);busy=false;renderHUD();}
    else followCableAshore(cinematic);
    return;
  }
  if(i===MODEL){
    if(cinematic && atBoard && !reducedMotion.matches){diveIntoChip();return;}
    lockGoal=lockOn=0;setSub(0);return;
  }
  if(!cinematic || i===2){
    placeAt(i);
    if(i===HOME) receiveReply("sealed");
    if(i===2) showGlobe("route");
    busy=false;renderHUD();
    return;
  }
  if(i===HOME){
    if(reducedMotion.matches){
      placeAt(HOME);receiveReply("sealed");busy=false;renderHUD();return;
    }
    placeAt(-1,GPU_POSE);
    lockGoal=lockOn=1;
    const arrival=cues[lang].wifi;
    rideHome(arrival);
    at(arrival,returnOverWifi);
  }
}
// For the overseas example, descend to the departure coastline in Florida.
let fiberZoom=null;
const mapZoom=new FullScreenQuad(new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{image:{value:null},progress:{value:0},viewport:{value:new THREE.Vector2(1,1)},centerY:{value:.5}},
  vertexShader:`
    varying vec2 coord;
    void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader:`
    uniform sampler2D image;
    uniform float progress, centerY;
    uniform vec2 viewport;
    varying vec2 coord;
    void main(){
      vec2 center=vec2(.5,centerY);
      vec2 delta=coord-center;
      vec2 uv=center+delta/(1.+.85*progress);
      float distanceFromRoute=length(delta*viewport)/max(viewport.x,viewport.y);
      float radius=.95*smoothstep(0.,1.,progress);
      float alpha=smoothstep(radius-.18,radius,distanceFromRoute);
      gl_FragColor=vec4(texture2D(image,uv).rgb,alpha);
    }`
}));
function clearFiberZoom(){
  if(!fiberZoom) return;
  fiberZoom=null;
  const image=mapZoom.material.uniforms.image;
  image.value?.dispose();
  image.value=null;
}
function descendToFiber(){
  clearTasks();
  busy=true;renderHUD();
  const start=routeProgress;
  fiberZoom={direction:floridaDirection,progress:0};
  tween(0,.9,t=>{
    const p=t*t*(2-t);
    fiberZoom.progress=p;
    regionZoom=1-.46*p;
    setRoute(THREE.MathUtils.lerp(start,1,smooth(0,.65,p)));
  });
}
function revealFiber(){
  // Copy the already-rendered frame on the GPU without a canvas readback.
  const u=mapZoom.material.uniforms;
  const texture=new THREE.FramebufferTexture(canvas.width,canvas.height);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  renderer.copyFramebufferToTexture(texture);
  u.image.value=texture;
  u.centerY.value=.5-VOFF();
  u.viewport.value.set(canvas.width,canvas.height);
  u.progress.value=0;
  runAction();
  tween(0,.68,p=>{u.progress.value=p;});
  at(.68,clearFiberZoom);
}
function runAction(){
  busy=true;stepping=true;beat=0;item=0;boost=1;
  const tm=TMS[current];
  const rd=READY[current].map(t=>clock+t);openAt=rd[0];
  READY[current].forEach(t=>at(t,()=>renderHUD()));
  beatTimes(current).forEach((t,k)=>{if(k) gate(t,()=>{beat=k;item=0;openAt=rd[k];setTimer(tm[k]);});});
  ITEMS[current].forEach(ts=>ts.forEach((t,j)=>at(t,()=>{item=j+1;renderHUD();})));
  renderHUD();
  const dur=actions[current]();
  endAt=clock+dur;
  setTimer(tm[0]);
  at(dur,()=>{done=true;busy=false;stepping=false;setTimer(tm[tm.length-1]);renderHUD();});
}
function mainAction(){
  if(introOn){if(!busy) narration.startIntro(()=>go(0,true));return;}
  if(waiting){release();return;}
  if(busy){if(clock>=openAt) skipAhead();return;}
  if(current===MODEL){sub<ui.subs.length-1?setSub(sub+1):go(HOME);return;}
  if(!done){
    if(current===0){busy=true;renderHUD();tween(0,.4,p=>setThumb(p),ease);tween(.3,.42,p=>{tapFx=p;redrawPhone();});at(.74,()=>{tapFx=0;runAction();});tween(.8,.4,p=>setThumb(1-p),ease);return;}
    if(current===2 && globeOn && !reducedMotion.matches) descendToFiber(); else runAction();
    return;
  }
  if(current===HOME){if(replayed){showIntro();}else replay();return;}
  go(current+1);
}
function back(){
  if(introOn) return;
  if(current===MODEL){sub>0?setSub(sub-1):go(3,true);return;}
  if(current===0&&beat<0){showIntro();return;}
  go(beat>=0?current:current-1,true);
}
/* the opening screen: only the title, the model of the trip, and Start */
function showIntro(){
  clearTasks();
  introOn=true;current=0;sub=0;subNote="";done=false;replayed=false;busy=false;beat=-1;item=0;fin=0;boost=1;
  hideGlobe();resetStop(0);heroVis=0;heroScaleOverride=null;
  introPhase="phone";
  introCam(true,introAt(lang,0));showTimer(0);renderHUD();
  /* start in the intro's own light and colours straight away, with no fade from the last scene */
  const Z=ZONES.intro;zoneCur.fog.set(Z.fog);["den","sun","hemi","fill","exp","env"].forEach(k=>{zoneCur[k]=Z[k];});
}
function introCam(snap,opening){
  const port=camera.aspect<1;
  /* far enough back that the whole model fits, whatever the window's shape */
  const z=port?Math.max(14,15.5/camera.aspect):Math.max(16,25.5/camera.aspect);
  camBase.set(INTRO_AT.x+.2,7.9+(z-16)*.32,z);lookGoal.set(INTRO_AT.x+.1,port?1.25:2.48,0);
  if(opening && !reducedMotion.matches){
    // Move along the same miniature from handset to shore to server racks.
    // Finish in the wide recap framing as the answer crosses back.
    const {pushIn,overWater,atCenter,pullback}=opening;
    const frame=(phone,water,center,wide)=>{
      const close=phone+(water-phone)*overWater+(center-water)*atCenter;
      return close+(wide-close)*pullback;
    };
    // Widen during the pan so the top of the phone clears the caption.
    const pan=4*overWater*(1-overWater);
    const depth=(landscape,width)=>port?Math.max(landscape*.78,width/camera.aspect):landscape;
    camBase.set(INTRO_AT.x+frame(-4.44+.43*pushIn,.6,4.1,.2),frame(3.3,6.45,4.9,camBase.y),
      frame(depth(6.02-.49*pushIn,2.40-.15*pushIn),depth(6.35,4.65),depth(7.2,5.35),z)+pan);
    lookGoal.set(INTRO_AT.x+frame(port?-6.16:-5.79,.92,5.28,.1),frame(2.03,1.14,1.66,lookGoal.y)+.18*pan, .2*(1-overWater));
    // The pose is already eased on the audio clock. Avoid a second, frame-rate
    // dependent delay that can leave the view behind the traveling envelope.
    snap=true;
  }
  if(snap) lookCur.copy(lookGoal);
}
// Replay on the same tabletop as the introduction. The trip is readable
// at a glance even on a phone, without racing the camera across two oceans.
function replay(){
  clearTasks();
  dissolveView();
  replayed=true;fin=0;heroVis=0;
  introCam(true);showTimer(20);renderHUD();
}
function updateRecap(){
  const time=narration.cueTime;
  const {progress,phase}=recapAt(lang,time);
  introFx.tick(amb,reducedMotion.matches ? .95 : progress);
  introCam(false);
  if(phase!==fin){fin=phase;renderHUD();}
  if(phase===2) showEnding();
}
// Finish where the question began: the answer on the phone, 20 seconds later.
function showEnding(){
  dissolveView();
  placeAt(HOME);
  camBase.set(1.315,1.018,.018);lookGoal.set(1.5,1,-.005);lookCur.copy(lookGoal);
  receiveReply("read");
}

/* =====================================================================
   HUD
   ===================================================================== */
let timerShown=0;
function showTimer(sec){timerShown=sec;$("timerValue").textContent=sec<1?sec.toFixed(2):sec.toFixed(1);}
function setTimer(target){const from=timerShown;tween(0,.6,p=>showTimer(from+(target-from)*p));}
/* auto-play: moves on by itself once there has been time to read what is on screen */
let auto=false,capKey="",capTitle="",capT0=0,capDur=4,enT0=0,wasEn=false,lastP=-1;
const itemHTML=(it,cls="")=>Array.isArray(it)?`<div class="stat"><b>${it[0]}</b><span>${it[1]}</span></div>`:`<p class="ln ${cls}">${it}</p>`;
/* the caption is a title plus ONE short line (or one big number) at a time */
function showProgress(screen){
  const count=screen+"/"+narration.total;
  $("chapter").textContent=count;
  $("stops").setAttribute("aria-label",count+" · "+ui.jump);
}
function renderHUD(){
  $("caption").classList.toggle("intro",introOn);
  document.body.classList.toggle("desk-view",!introOn&&(current===0||current===HOME)&&beat<0);
  document.body.classList.toggle("model-view",current===MODEL);
  wifiLabel.visible=!introOn&&current===1&&beat<0&&!cellularView;
  towerLabel.visible=!cellularView;
  // The fast return camera passes directly through the roadside labels.
  for(const sign of roadLabels) sign.visible=current!==HOME;
  const mb=$("mainBtn"),backButton=$("backBtn");
  backButton.disabled=introOn;
  backButton.setAttribute("aria-label",ui.back);
  if(introOn){
    const line=ui.introSay[introPhase];
    const html=`<h2>${ui.introTitle}</h2>${itemHTML(line)}`;
    if(html!==capKey){
      // Only the changing line needs to be announced by the live region.
      if(capTitle===ui.introTitle) $("caption").querySelector(".ln").innerHTML=line;
      else $("caption").innerHTML=html;
      capKey=html;capTitle=ui.introTitle;
    }
    narration.setScreen(lang,1);
    showProgress(1);
    mb.setAttribute("aria-label",ui.start);mb.disabled=busy;
    stageFit();return;
  }
  const stop=ui.stops[current],isModel=current===MODEL;
  const b=!isModel&&beat>=0?stop.beats[beat]:null;
  const nextName=i=>`${ui.nextStep}: ${ui.stops[i].name}`;
  let title,body,ticks="",labelTxt;
  const g=stepping&&gates[0],open=busy&&!waiting&&clock>=openAt;
  if(g) labelTxt=g.label||ui.cont;
  else if(isModel) labelTxt=sub<ui.subs.length-1?`${ui.nextStep}: ${ui.subs[sub+1].name}`:nextName(HOME);
  else if(!done&&!stepping)labelTxt=stop.action;
  else if(current===HOME)labelTxt=replayed?ui.restart:ui.replay;
  else labelTxt=nextName(current+1);
  if(isModel){
    const lesson=ui.subs[sub];
    title=lesson.title;
    body=itemHTML(sub===0 ? lesson[tokenPhase] : subNote||lesson.say,subNote?"note":"");
    ticks=ui.subs.map((x,i)=>`<i class="${i<=sub?"on":""}" data-sub="${i}" title="${x.name}"></i>`).join("");
  }
  else if(current===HOME&&replayed){title=fin===2?ui.ending:ui.finale[0];body=itemHTML(ui.finale[1][fin]);}
  else if(b){
    title=b[0];
    if(current===2 && beat===0){
      const c=ui.cutaway;
      if(!legendPhase||legendPhase==="shore"){
        title=c.shore;body=itemHTML(c.follow);
      }else if(legendPhase==="inside"||legendPhase==="armor") body=itemHTML(c.inside);
      else body=itemHTML(b[1][legendPhase==="signal"?1:0]);
    }else body=done&&stop.after?itemHTML(stop.after,"note"):itemHTML(b[1][Math.min(item,b[1].length-1)]);
    if(stop.beats.length>1) ticks=stop.beats.map((x,i)=>`<i class="${i<=beat?"on":""}"></i>`).join("");
  }
  else if(current===1&&cellularView){title=ui.cellularTitle;body=itemHTML(ui.cellularSay);}
  else{title=stop.title;body=itemHTML(stop.say);}
  const html=`${ticks?`<div class="beats">${ticks}</div>`:""}<h2 id="lessonHeading">${title}</h2>${body}`;
  if(html!==capKey){
    capKey=html;
    const cap=$("caption");cap.innerHTML=html;
    const words=t=>String(t).replace(/<[^>]+>/g," ").trim().split(/\s+/).length;
    const nw=words((cap.querySelector(".ln,.stat")||cap).textContent)+(title!==capTitle?words(title):0);capTitle=title;
    const need=rate<1?Math.max(3,1+nw/3):Math.max(2.4,.8+nw/3.6);
    capT0=amb;capDur=need+.5;
  }
  /* screen number: 1 is the opening screen, 2 the phone, and every tap of the main button adds one */
  const SCR0=[0,3,5,8,11,17],scr=SCR0[current]+2+(isModel?sub:beat+1+(current===HOME&&replayed?1:0));
  narration.setScreen(lang,scr);
  showProgress(scr);
  mb.setAttribute("aria-label",labelTxt);mb.disabled=busy&&!waiting&&!open;
  if(!mb.disabled&&!wasEn) enT0=amb;
  wasEn=!mb.disabled;
  stageFit();
}
function layoutLabels(){
  // The speed would run off the left edge in a narrow viewport.
  if(camera.aspect<1.25) speedLabel.position.set(0,.32,0);
  else speedLabel.position.set(-.52,.2,0);
  if(wifiLabel.userData.rest) wifiLabel.scale.copy(wifiLabel.userData.rest).multiplyScalar(camera.aspect<1 ? 1.42 : 1);
}
function applyLanguage(){
  ui=appCopy[lang];
  document.documentElement.lang=ui.htmlLang;document.title=ui.documentTitle;
  document.querySelector(".timer").title=ui.timerLabel;
  document.querySelectorAll("[data-lang]").forEach(b=>b.classList.toggle("active",b.dataset.lang===lang));
  const stops=$("stops"), prompt=new Option(ui.jump,"",true,true);
  prompt.disabled=true;
  stops.replaceChildren(prompt,...ui.stops.map((stop,i)=>new Option(stop.name,i)));
  stops.title=ui.jump;
  paintSpeed();
  legendPhase="";
  labels.forEach(l=>l.sp.userData.set(ui.labels[l.key]));
  wifiLabel.userData.rest=wifiLabel.scale.clone();
  layoutLabels();
  introFx.setLanguage(ui);redrawPhone();dnsTex.redraw();secTex.redraw();signTex.redraw();
  rebuildWords();
}
$("mainBtn").addEventListener("click",mainAction);
$("backBtn").addEventListener("click",back);
const speedBtns=[...document.querySelectorAll("[data-speed]")];
const paintSpeed=()=>speedBtns.forEach(b=>{b.classList.toggle("active",+b.dataset.speed===rate);const l=+b.dataset.speed<1?ui.slow:ui.fast;b.title=l;b.setAttribute("aria-label",l);});
speedBtns.forEach(b=>b.addEventListener("click",()=>{rate=+b.dataset.speed;paintSpeed();}));
$("stops").addEventListener("change",e=>{
  const menu=e.currentTarget;
  go(Number(menu.value),true);
  menu.selectedIndex=0;
});
$("caption").addEventListener("click",e=>{const b=e.target.closest("[data-sub]");if(b&&current===MODEL) setSub(+b.dataset.sub);});
document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{
  if(b.dataset.lang===lang) return;
  lang=b.dataset.lang;applyLanguage();
  if(introOn) showIntro(); else if(current===MODEL) setSub(sub); else go(current,true);
}));
document.addEventListener("keydown",e=>{
  if(e.target.closest&&e.target.closest("button, select")) return;
  if(e.key==="ArrowRight"||e.key==="Enter"||e.key===" "){e.preventDefault();mainAction();}
  if(e.key==="ArrowLeft") back();
});

/* pointer: look around a little, tap things in the world */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),mouse={x:0,y:0,sx:0,sy:0};
function pick(e){
  ndc.set(e.clientX/window.innerWidth*2-1,-(e.clientY/window.innerHeight)*2+1);
  ray.setFromCamera(ndc,camera);
  return ray.intersectObjects(tappables,false).find(hit=>hit.object.userData.can(hit.uv))?.object ?? null;
}
let downAt=null;
canvas.addEventListener("pointermove",e=>{
  mouse.x=e.clientX/window.innerWidth*2-1;mouse.y=e.clientY/window.innerHeight*2-1;
  if(e.pointerType==="mouse") canvas.style.cursor=pick(e)?"pointer":"default";
});
canvas.addEventListener("pointerdown",e=>{downAt=[e.clientX,e.clientY];});
canvas.addEventListener("pointerup",e=>{
  if(!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>8) return;
  const o=pick(e);if(o) o.userData.tap();
});

/* what is switched on in each part of the world, from where the camera is.
   Used every frame, and by the warm-up below so it prepares exactly what each screen will draw. */
function lookingOutOfLobby(zn){return current===HOME && zn==="dc" && camera.position.x<317;}
function zoneVis(zn){
  const c=camera.position,Z=ZONES[zn];
  // Each miniature or explanatory stage has its own lights and scenery.
  // Skip the physical world, including its shadow casters, when it is offstage.
  world.visible=zn==="room"||zn==="out"||zn==="dc"||zn==="sea";
  // On the return flight the lens can see the sky through the open
  // doors from inside the lobby, before it reaches the daylight zone.
  const lookingOut=lookingOutOfLobby(zn);
  landscape.visible=zn!=="sea" && (zn!=="dc"||c.x<306||lookingOut);
  introFx.root.visible=zn==="intro";
  if(zn==="room"&&!deskLight.visible){
    deskLight.shadow.needsUpdate=true;
    sun.shadow.needsUpdate=true;
  }
  sun.shadow.autoUpdate=zn!=="room";
  deskLight.visible=zn==="room";
  // Solid rack sleds stay visible down the aisle. Only render individual
  // components when close, including on the reverse journey and in warm-up.
  const boardsInView=zn==="dc" && c.distanceToSquared(GPU_FOCUS)<16*16;
  // The lamp and every component under it stay fixed. Keep the shadow
  // from the rack warm-up even when revisiting the lesson.
  if(boardsInView && !gpuLight.shadow.map) gpuLight.shadow.needsUpdate=true;
  gpuBoards.detail.visible=boardsInView;
  providerStreet.visible=zn==="out" && (c.x<118 || (current===HOME && c.x<160));
  for(const station of landingStations) station.visible=Math.abs(c.x-station.position.x)<92;
  gpuLight.visible=boardsInView;
  sun.castShadow=world.visible && Z.sun>0 || zn==="intro" || zn==="cut";
  ms.visible=zn==="model";
  scene.environment=(zn==="out"||zn==="room"||zn==="sea")&&skyEnv?skyEnv:roomEnv;
  cutFx.show(zn==="cut");
  skyGroup.visible=zn==="out"||zn==="room"||lookingOut;
  // Keep the shadow frustum near the hero during the low street chase.
  const street=zn==="out" && c.x>12 && c.x<115 && c.y<14;
  const shore=zn==="out" && ((c.x>105 && c.x<137) || (c.x>239 && c.x<265));
  const entrance=zn==="out" && c.x>280 && c.x<302;
  const close=zn==="intro" || shore || entrance;
  sun.shadow.bias=close?-.000085:-.0004;
  sun.shadow.normalBias=zn==="intro" ? .006 : close ? .016 : .04;
  setShadowExt(zn==="room"?2.8:zn==="cut"?7:zn==="intro"?10:street?13:shore||entrance?19:45);
  writingDesk.updateView(camera,zn==="room");
  seaLabel.visible=zn==="sea" && current===2 && beat===1;
  campus.visible=c.x>=225 && world.visible;
  roofHardware.visible=c.y>12.35&&c.x>240&&c.x<445&&zn!=="dc";
  dataHallFittings.visible=c.x>249&&c.x<410&&Math.abs(c.z)<45&&c.y<14;
}

// The caption can change before the camera arrives. Arm the recording on
// selection, then start it from the first drawn frame containing its subject.
function showsNarratedSubject(cue,zone){
  switch(cue){
    case "intro": return introFx.root.visible && !$("loading");
    case "send": return zone==="room" && phoneState.mode==="draft" && stageOn<.1;
    case "binary": return stagePlane.visible && stageOn>.7 && stage.n>=3;
    case "lock": return (stagePlane.visible && stage.lock>=.5) || (heroVis>.7 && lockOn>.9 && stageOn<.1);
    case "wireless": return zone==="room" && stageOn<.15;
    case "radio": return (zone==="room" && waveCore.visible) || (zone==="out" && heroVis>.5);
    case "route": return (zone==="out" && heroVis>.5) || (globe.visible && !webOn);
    case "fiber": return zone==="out" && !fiberZoom && heroVis>.5;
    case "seafloor": return zone==="sea" && heroVis>.5;
    case "data-center": return !globe.visible && (zone==="sea" || (zone==="out" && campus.visible) || zone==="dc");
    case "security": return zone==="dc" && secState==="checking";
    case "gpu": return (zone==="dc" && chips.some(chip=>chip.material.emissiveIntensity>.16)) ||
      (!$("chipLesson").hidden && !!$("chipLesson").querySelector(".chip-flow"));
    case "tokens": return ms.visible && !$("chipLesson").hidden && !!$("chipLesson").querySelector(".token-key");
    case "meaning": return ms.visible && cells.visible && patternsVisible;
    case "attention": return ms.visible && arcGroup.visible && arcGroup.children.some(o=>o.geometry?.drawRange.count>0 && o.geometry.type==="TubeGeometry");
    case "scores": return ms.visible && chart.visible && chartBars[1].p.visible;
    case "predict":
    case "loop": return ms.visible && layers.root.visible;
    case "home": return world.visible && (heroVis>.5 || phoneState.delivery==="sealed") && (zone==="dc" || zone==="room" || zone==="out" || zone==="sea");
    case "answer": return zone==="room" && !!phoneState.delivery;
    case "recap": return replayed && (introFx.root.visible || fin===2);
  }
}

/* =====================================================================
   FRAME LOOP
   ===================================================================== */
const rclock=new THREE.Clock(),tmpV=V(0,0,0),blinkers=[];
scene.traverse(o=>{if(o.userData.blink!==undefined) blinkers.push(o);});
let towerRing=0,first=true;
const deskPosition=V(0,0,0),deskRotation=new THREE.Quaternion();
let deskPaint=-Infinity;
function frame(){
  requestAnimationFrame(frame);
  step(Math.min(.1,rclock.getDelta()),true);
}
function step(dt,draw){
  amb+=dt;tickNature(amb);
  if(introOn){
    const opening=introAt(lang,narration.cueTime);
    if(introPhase!==opening.phase){introPhase=opening.phase;renderHUD();}
    if(reducedMotion.matches) introFx.tick(0,.06);
    else introFx.tick(amb,opening.progress,opening);
    introCam(false,opening);
  }
  if(replayed && fin<2) updateRecap();
  tickCaustics(amb);
  if(ms.visible){chipWorld.tick(amb,dt);capitals.tick(amb,dt);}
  if(!waiting && !narration.holdingScene){
    let nc=clock+dt*Math.min(1,rate*boost);
    if(gates.length&&nc>=gates[0].t){nc=gates[0].t;waiting=true;renderHUD();}
    clock=nc;
  }
  runTasks();
  if(shoreShot) shoreShot(shoreAt(lang,narration.cueTime));
  // These cues are painted onto the same phone texture as the message.
  // Redraw only at a change of state, never once per frame.
  const sendTime=narration.cueTime-cues[lang].tap;
  const tap=!introOn && current===0 && beat<0 && !busy && sendTime>=0 && sendTime<1.65;
  const wifi=current===1 && beat<0 && narration.cueTime<cues[lang].router;
  if(!!phoneState.showWifi!==wifi || !!phoneState.showSend!==tap){
    phoneState.showWifi=wifi;
    phoneState.showSend=tap;
    redrawPhone();
  }
  if(current===HOME && beat===0 && !replayed){
    const delivery=replyAt(lang,narration.cueTime);
    if(delivery!==phoneState.delivery){
      receiveReply(delivery);
      if(delivery==="read") setTimer(20);
    }
  }
  frameGpu(dt);
  if(current===2 && beat===0 && !globeOn) focusFiber();
  if(current===MODEL && sub===0){
    const cue=tokensAt(lang,narration.cueTime);
    if(cue.phase!==tokenPhase){tokenPhase=cue.phase;renderHUD();}
    updateTokenLesson(tok,xs,ROW_Y,camera.aspect<.82,cue,reducedMotion.matches);
  }
  if(current===MODEL && sub>=3){
    updatePrediction(narration.cueTime);
  }
  if(current===MODEL && sub===1){
    // Each model rises as the guide names it.
    const time=narration.cueTime;
    capitals.show({city:+(time>=cues[lang].city),money:+(time>=cues[lang].money)},reducedMotion.matches);
  }
  if(current===MODEL && sub===2){
    // Both meanings stay up until the guide says what France tells us.
    const time=narration.cueTime;
    const settled=capitalSettled || time>=cues[lang].settled;
    capitals.show(settled?{city:1,glow:1}:{city:1,money:1},reducedMotion.matches);
  }
  cutFx.tick(amb);
  if(!introOn && current===0 && beat<0 && !busy && camera.aspect>=1 && !reducedMotion.matches){
    // Move close enough to read the sentence before the guide asks for a tap.
    const read=smooth(.26,4.2,narration.cueTime);
    camBase.x=POSE[0].cam[0]+.055*read;
    lookGoal.y=POSE[0].look[1]+.014*read;
  }
  if(current===1 && beat<0){
    // Cut to the tower for the conditional sentence in each saved recording.
    const cellular=narration.waitingForEnd && narration.cueTime >= cues[lang].cellular;
    if(cellular!==cellularView){
      dissolveView();
      cellularView=cellular;
      if(cellular){camBase.set(33.2,26.7,-2.3);lookGoal.set(42,28.4,-8);lookCur.copy(lookGoal);}
      else placeAt(1);
      renderHUD();
    }
  }
  {
    const mb=$("mainBtn");let pr=0;
    if(auto&&!mb.disabled){
      if(current===HOME&&done&&replayed){auto=false;renderHUD();}
      else{pr=Math.min(1,(amb-capT0)/capDur,(amb-enT0)/1.5);if(pr>=1 && !narration.waitingForEnd){pr=0;mainAction();}}
    }
    if(pr!==lastP){lastP=pr;mb.style.setProperty("--p",pr.toFixed(3));}
  }
  // Bring up the map just before the guide points out the red lines.
  if(current===2 && done && !globeOn &&
     narration.cueTime>=cues[lang].cables){
    dissolveView();showGlobe("web");
  }

  /* hero */
  const target=heroScaleOverride??heroScaleAt(hero.position);
  heroS+=(target-heroS)*(1-Math.exp(-dt*6));
  hero.scale.setScalar(Math.max(.0001,heroS*heroVis));
  const contact=onSeabed(hero.position.x);
  lockOn+=(lockGoal-lockOn)*(1-Math.exp(-dt*7));
  lockG.scale.setScalar(Math.max(.0001,lockOn));lockG.rotation.z=(1-lockOn)*1.4;
  lightGoal=hero.position.x>46&&hero.position.x<296?1:0;
  lightOn+=(lightGoal-lightOn)*(1-Math.exp(-dt*5));
  /* the same gold light everywhere: a tinted halo in the open, added light under the sea */
  const onRoute=globeOn&&!webOn&&current===2;
  const hz=zoneOf(hero.position);
  heroDark+=((hz==="out"||hz==="room"?0:1)-heroDark)*(1-Math.exp(-dt*4));
  /* in dark places the paper is only lit enough to be seen; it shines like a light only inside the cables */
  const shine=heroDark*lightOn*(hz==="sea"?.13:.23);
  heroGold+=((hz==="sea"?0:1)-heroGold)*(1-Math.exp(-dt*4));
  const gold=onRoute?1:heroGold;
  heroPaper.color.lerpColors(PAPER_DARK,PAPER_DAY,gold);
  heroPaper.emissive.lerpColors(PAPER_GLOW_DARK,PAPER_GLOW_DAY,gold);
  heroPaper.emissiveIntensity=.24*heroDark+.24*shine+.52*gold;
  // Outdoors the ground would cut the halo off in a straight line.
  heroHalo.material.depthTest=hz!=="out";
  heroHalo.material.opacity=(onRoute?.26:.47+.05*Math.sin(amb*3.1))*gold;
  heroFlap.color.setHex(onRoute?0x704720:0xb56e1b);
  heroFlap.emissiveIntensity=onRoute?.04:.14+.18*heroDark+.62*shine;
  heroGlow.material.opacity=.04*heroDark+.35*shine;
  const paperScale=(1-.3*shine)*(1-.12*contact);
  heroIn.scale.setScalar(paperScale);
  heroIn.rotation.set(-.72*contact,0,Math.sin(amb*1.3)*.06*(1-contact));
  // Pivot the tilted paper about its bottom edge so camera billboarding keeps that edge on the cable.
  heroIn.position.set(0,.054*paperScale*contact,0).applyQuaternion(heroIn.quaternion);
  heroIn.position.y+=Math.sin(amb*2.2)*.012*(1-contact);
  flare.material.opacity=shine*.9;core.material.opacity=shine*.4;
  heroLight.intensity=(hz==="sea"?.075:.135)*heroS*heroS*heroVis*(1+1.3*lightOn)*(.05+.3*heroDark+.65*shine);heroLight.distance=7*heroS;
  for(let k=TRAIL-1;k>0;k--){trailPos[k*3]=trailPos[k*3-3];trailPos[k*3+1]=trailPos[k*3-2];trailPos[k*3+2]=trailPos[k*3-1];}
  hero.position.toArray(trailPos,0);trailGeo.attributes.position.needsUpdate=true;
  trail.material.size=.055*heroS;trail.material.opacity=.5*heroVis*(.15+.85*heroDark);

  /* camera */
  lookEff.copy(lookGoal);
  // Keep the handset legible and the end of the forearm beyond the portrait frame.
  const roomPort=camera.aspect<1&&camBase.x<1.4&&camBase.x>-100&&camBase.y<1.2;
  if(camera.aspect<1&&heroVis>.5&&current!==MODEL&&!roomPort&&!cellularView) lookEff.lerp(hero.position,.45);
  const handset=roomPort?1-smooth(1.18,1.4,camBase.x):0;
  // Widen the Wi-Fi shot to include the router and aim higher to keep the wrist out.
  const wideDesk=1-smooth(1.1,1.19,camBase.x);
  const distance=Math.max(.248+.078*wideDesk,.09/camera.aspect);
  if(handset){
    lookEff.y=THREE.MathUtils.lerp(lookEff.y,Math.max(.948+.038*wideDesk,lookEff.y-.042),handset);
    const halfWidth=distance*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
    const margin=Math.max(0,halfWidth-.054);
    lookEff.z=THREE.MathUtils.lerp(lookEff.z,THREE.MathUtils.clamp(lookEff.z,-margin,margin),handset);
  }
  lookCur.lerp(lookEff,1-Math.exp(-dt*10));
  mouse.sx+=(mouse.x-mouse.sx)*(1-Math.exp(-dt*4));mouse.sy+=(mouse.y-mouse.sy)*(1-Math.exp(-dt*4));
  camera.position.copy(camBase);camera.lookAt(lookCur);
  if(handset){
    camera.translateZ(handset*(distance-Math.hypot(1.5-camBase.x,.96-camBase.y,camBase.z)));
    camera.position.y+=.086*wideDesk*handset;
    camera.lookAt(lookCur);
  }
  // At the last rack, fit the envelope and the highlighted chip side by side.
  if(current===3 && camera.aspect<.8 && !boardSpace()) {
    const atRack=1-smooth(.08,1.8,camBase.distanceTo(tmpV.fromArray(GPU_POSE.cam)));
    camera.translateZ(.4*atRack*(1-smooth(.43,.8,camera.aspect)));
  }
  const a=Math.min(.6,Math.max(.012,camBase.distanceTo(lookCur)*.035));
  camera.translateX(mouse.sx*a);camera.translateY(-mouse.sy*a*.6);camera.lookAt(lookCur);
  camera.up.copy(UP); // The shoreline bank applies only to this frame.
  hero.quaternion.copy(camera.quaternion);
  hero.visible=current!==HOME || !phoneState.delivery;
  if(landingPose){
    hero.quaternion.slerp(landingPose.rotation,landingProgress);
    hero.scale.setScalar(THREE.MathUtils.lerp(heroS,landingPose.scale,landingProgress));
    heroIn.rotation.z*=1-landingProgress;
    heroIn.position.y*=1-landingProgress;
  }
  trail.visible=hero.visible&&!onRoute;mapEnvelopeRim.visible=onRoute;
  globe.visible=globeOn&&stageOn<.6;
  if(globeOn){
    if(webOn) gAng+=dt*.045;
    const overview=camera.aspect<1?(webOn?45:22):(webOn?34:18);
    const gDist=GR+1.2*Math.pow((overview-GR)/1.2,regionZoom),gf=gDist/34;
    routeCurve.getPointAt(routeProgress,flightPoint);
    tmpV.copy(webOn?floridaDirection:flightPoint).normalize().lerp(GDIR,regionZoom).normalize()
      .applyAxisAngle(UP,gAng+Math.sin(amb*.22)*.03*regionZoom);
    if(fiberZoom) tmpV.lerp(fiberZoom.direction,smooth(0,.92,fiberZoom.progress)).normalize();
    camera.position.copy(GC).addScaledVector(tmpV,gDist);camera.lookAt(GC);camera.updateMatrixWorld();
    const reveal=smooth(.28,.86,regionZoom);
    const endpoint=onRoute && !fiberZoom ? routeAt(lang,narration.cueTime) : null;
    const emphasis=endpoint && !reducedMotion.matches
      ? smooth(0,.1,endpoint.age)*(1-smooth(.9,1,endpoint.age)) : 0;
    routePins.forEach((pin,i)=>pin.scale.setScalar((.42+(endpoint?.pin===i ? .20*emphasis : 0))*reveal));
    globeRoute.tick(dt,{quiet:webOn,still:reducedMotion.matches,zoom:regionZoom,endpoint});
    earth.setNight(!webOn);
    if(onRoute){
      // Project the same envelope at a readable size as the trip changes scale.
      hero.position.copy(flightPoint).add(GC);
      camera.worldToLocal(flightView.copy(hero.position));
      const depth=-flightView.z,size=depth*THREE.MathUtils.lerp(.37,flightMatch.z,matchWeight);
      flightView.x=THREE.MathUtils.lerp(flightView.x,flightMatch.x*depth,matchWeight);
      flightView.y=THREE.MathUtils.lerp(flightView.y+(.065+.047*smooth(.84,1,routeProgress))*size,flightMatch.y*depth,matchWeight);
      camera.localToWorld(hero.position.copy(flightView));
      hero.scale.setScalar(size*(fiberZoom?1-smooth(.06,.48,fiberZoom.progress):1));hero.quaternion.copy(camera.quaternion);
      heroIn.rotation.z=0;heroIn.position.y=0;
    }
    gRight.setFromMatrixColumn(camera.matrixWorld,0);
    gUp.setFromMatrixColumn(camera.matrixWorld,1);
    globeLabels.forEach(sp=>{
      sp.scale.copy(sp.userData.nat).multiplyScalar(gf);
      sp.position.copy(sp.userData.anchor);
      if(camera.aspect<1){
        sp.scale.multiplyScalar(.75);
        sp.position.addScaledVector(gUp,-sp.scale.y*.6-.2);
      }else{
        // The route leaves Florida to the right, so its label sits below it.
        sp.position.addScaledVector(gRight,sp.scale.x/2+.3*gf);
        if(sp===globeLabels[0]) sp.position.addScaledVector(gUp,-sp.scale.y*.55);
      }
      const named=endpoint && sp===globeLabels[endpoint.pin];
      sp.material.opacity=smooth(.85,.98,regionZoom)*(named ? 1 : 1-.43*emphasis);
      sp.visible=!webOn&&regionZoom>.85&&gTmp.copy(sp.userData.anchor).normalize().dot(tmpV)>.3;
    });
  }
  const focus=globeOn?GC:lookCur;
  packets.forEach(p=>p.quaternion.copy(camera.quaternion));

  waves.forEach(r=>{
    if(!r.m.visible) return;
    r.life+=dt/r.dur;
    if(r.life>=1){r.m.visible=false;return;}
    r.m.position.copy(hero.position);r.m.quaternion.copy(camera.quaternion);r.m.scale.setScalar(r.max*(.12+.88*r.life));r.m.material.opacity=(1-r.life)*.9;
  });
  waveCore.visible=waveOn>.01;waveCore.position.copy(hero.position);waveCore.material.opacity=waveOn*.75;waveCore.scale.setScalar(heroS*.3);

  /* center stage */
  stageOn+=(stageGoal-stageOn)*(1-Math.exp(-dt*5));
  veil.visible=stageOn>.01;veil.material.opacity=Math.min(1,1.03*stageOn);
  stagePlane.visible=stageOn>.01&&stageScale>.01;stagePlane.material.opacity=Math.min(1,stageOn*1.4);
  const ssc=stageScale*(.55+.45*stageOn);
  stagePlane.scale.set(stageBox.w*ssc,stageBox.h*ssc,1);
  stagePlane.position.y+=(stageBox.y*stageScale-stagePlane.position.y)*(1-Math.exp(-dt*8));

  if(byteLayout) updateByteHardware(stage,byteLayout,stageTex.c.width,stageTex.c.height,stagePlane);

  /* atmosphere by zone */
  const zn=zoneOf(camera.position),Z=ZONES[zn],k=1-Math.exp(-dt*(zn==="sea"?9:4));
  // Each miniature or explanatory stage has its own lights and scenery.
  // Skip the physical world, including its shadow casters, when it is offstage.
  zoneVis(zn);
  // Let the distant skyline brighten in the doorway, while the
  // nearby scanner and racks keep their interior lighting.
  const exitView=lookingOutOfLobby(zn);
  const haze=exitView?ZONES.out.fog:zn==="model"?chipWorld.fog:Z.fog;
  zoneCur.fog.lerp(zoneCol.set(haze),exitView?1-Math.exp(-dt*12):k);
  for(const key of ["den","sun","hemi","fill","exp"]) zoneCur[key]+=(Z[key]-zoneCur[key])*k;
  // Both directions meet at the same teal and extinction at the waterline.
  if(camera.position.x>=126 && camera.position.x<=254){
    const height=camera.position.y+.15;
    const clear=smooth(0,height<0?1.65:1.15,Math.abs(height));
    zoneCur.fog.copy(shallows).lerp(zoneCol,clear);
    zoneCur.den=THREE.MathUtils.lerp(.092,Z.den,clear);
  }
  zoneCur.env+=(Z.env-zoneCur.env)*k;
  scene.environmentIntensity=zoneCur.env;
  updateWater(amb,camera);
  scene.fog.color.copy(zoneCur.fog);bgColor.copy(zoneCur.fog);scene.fog.density=Math.max(zoneCur.den,zn==="out"?.022*smooth(65,115,camera.position.x)*(1-smooth(155,220,camera.position.x)):0);
  scene.background=zn==="intro"?introBg:bgColor;
  // Keep the camera moving, but skip the world behind the opaque lesson.
  const covered=veil.visible && veil.material.opacity===1;
  if(covered){world.visible=skyGroup.visible=sun.castShadow=false;}
  bloom.enabled=!covered && (zn==="intro" || zn==="cut" || zn==="dc" || zn==="sea" || zn==="model");
  bokeh.enabled=zn==="cut";
  if(bokeh.enabled){bokeh.uniforms.focus.value=camera.position.distanceTo(lookGoal);bokeh.uniforms.aspect.value=camera.aspect;}
  /* cable lights are strong in the dark and quiet in daylight, where a bright glow looks painted on */
  dayK+=((zn==="out"||zn==="room"?1:0)-dayK)*k;
  cableMat.emissiveIntensity=1.5-1.15*dayK;pulses.material.emissiveIntensity=3.6-2.5*dayK;
  sun.intensity=zoneCur.sun;hemi.intensity=zoneCur.hemi;fill.intensity=zoneCur.fill;renderer.toneMappingExposure=zoneCur.exp;
  skyGroup.position.copy(camera.position);
  /* Keep the sun aimed at the scene even when its intensity fades to zero at depth. */
  sun.target.position.copy(zn==="room"?deskFocus:focus);sun.position.copy(sun.target.position).addScaledVector(zn==="intro"?INTRO_SUN:zn==="cut"?CUT_SUN:camera.position.x>=250?CAMPUS_SUN:SUN_DIR,140);
  fill.position.copy(focus);
  fill.position.y+=zn==="model"?5:2.6;fill.position.z+=zn==="model"?7:0;
  fill.color.setHex(zn==="sea"?0x99deff:0xcfe0ff);
  if(zn==="sea"){
    // A cool survey light just above the moving camera reveals near-field
    // colour; distance fog absorbs it along the cable.
    fill.position.lerpVectors(camera.position,lookCur,.42);
    fill.position.y+=1.65;fill.position.z+=1.1+.28*Math.sin(amb*.75);
  }

  /* ambient life */
  if(dataHallFittings.visible) tickGate(secState==="ok",dt);
  curves.forEach((c,ci)=>{for(let j=0;j<7;j++){c.getPointAt((amb*(.05+ci*.004)+j/7+ci*.13)%1,tmpV);dummy.position.copy(tmpV);dummy.scale.setScalar(1-.45*dayK);dummy.rotation.set(0,0,0);dummy.updateMatrix();pulses.setMatrixAt(ci*7+j,dummy.matrix);}});
  pulses.instanceMatrix.needsUpdate=true;
  beacon.material.emissiveIntensity=Math.sin(amb*4)>0?4.5:.5;
  blinkers.forEach(b=>{b.material.emissiveIntensity=Math.sin(amb*6+b.userData.blink*1.7)>0?3:.4;});
  towerRing-=dt;
  /* the tower's own idle rings pause while the message is on its way, so only its waves are on screen */
  if(towerRing<0&&!globeOn&&!(current===1&&stepping)&&camera.position.x<120&&camera.position.distanceTo(tmpV.set(42,29,-8))>30){towerRing=1.1;emitRing(V(42,29,-8),UP,16,2.6);}
  rings.forEach(r=>{
    if(!r.m.visible) return;
    r.life+=dt/r.dur;
    if(r.life>=1){r.m.visible=false;return;}
    r.m.scale.setScalar(.3+(r.max-.3)*r.life);r.m.material.opacity=(1-r.life)*.75;
  });

  const revealCable=globeOn && fiberZoom?.progress===1;
  if(!draw && !revealCable) return;
  // On a parked phone shot only ambient details are still moving.
  // Keep the animation and speech clocks live, but refresh that idle
  // background at 30 Hz. Even tiny changes in aim resume full rendering.
  if(zn==="room" && world.visible){
    if(frameReady && !busy && !narration.pendingCue && !tasks.length && !veil.visible &&
       amb-deskPaint<1/30-.001 && camera.position.distanceToSquared(deskPosition)<1e-10 &&
       Math.abs(camera.quaternion.dot(deskRotation))>1-1e-10) return;
    deskPosition.copy(camera.position);
    deskRotation.copy(camera.quaternion);
    deskPaint=amb;
  }else deskPaint=-Infinity;
  if(world.visible){
    camera.updateMatrixWorld();
    seaTick(amb,camera);
    updateScans(camera,renderer.domElement.height,zn==="room");
  }
  if(zn==="out") roadLabels.forEach(keepOnScreen);
  composer.render();frameReady=true;
  if(revealCable) revealFiber();
  else if(fiberZoom && !globeOn){
    const autoClear=renderer.autoClear;
    renderer.autoClear=false;
    mapZoom.render(renderer);
    renderer.autoClear=autoClear;
  }
  if(current===MODEL && sub===0 && !$("chipLesson").hidden) layoutTokenControls(tok,camera);
  const cue=narration.pendingCue;
  if(cue && showsNarratedSubject(cue,zn)) narration.pictureDrawn();
  if(first){first=false;const l=$("loading");l.style.opacity=0;setTimeout(()=>l.remove(),700);}
}

/* boot */
/* Extra detail for the sea floor, data hall and AI (see detail.js). */
const H={scene:world,model,plant,scatter,M,E,bx,cyl,beam,canvasTex,seaY,bedHeight,seaCurves,seaRepeaterStops,GLOW,ms};
hallDetail({...H,scene:dataHallFittings,bx:(x0,x1,y0,y1,z0,z1,mat,opts)=>bx(x0,x1,y0,y1,z0,z1,mat,{parent:dataHallFittings,...opts})});
const seaTick=seaDetail(H);
applyLanguage();
placeAt(0);
showIntro();
/* While the opening screen is up, quietly prepare every place the tour visits (its shaders, shadows and pictures),
   so no screen change freezes on a black or half-drawn picture. Each view is drawn once, tiny and off screen.
   It repeats a few times while models finish loading; later rounds cost almost nothing. */
{
  const warmRT=new THREE.WebGLRenderTarget(64,64),look=V(0,0,0);
  const P=p=>[p.cam,p.look];
  const VIEWS=[
    [CUT_AT.clone().add(CUT_SHOTS.face[0]).toArray(),CUT_AT.clone().add(CUT_SHOTS.face[1]).toArray()], /* the cut cable */
    P(POSE[0]),P(POSE[HOME]),[[1.3,1.5,.1],[2.7,1.7,0]],                    /* the phone, the room */
    [[1.54,.95,.36],[1.87,.8,.34]],[[33.2,26.7,-2.3],[42,28.4,-8]],[[57.2,3.7,2.2],[62,.31,-3.4]], /* desk router, cellular alternative, provider */
    P(POSE[2]),[[140,-3.4,2.6],[160,-10.7,0]],[[190,-11.6,3.4],[193,-13.4,0]],[[252,2.6,3],[262,1,0]], /* the shore, the sea floor */
    [[280,12,18],[306,2,0]],P(POSE[3]),[[303.4,2.6,1.8],[312,2.5,0]],P(GPU_POSE), /* the data center, outside and in */
    [[MX,ROW_Y+1,14],[MX,ROW_Y,0]],                                          /* inside the AI */
    [[GC.x,GC.y+8,GC.z+34],[GC.x,GC.y,GC.z]]                                 /* the planet */
  ];
  const extras=()=>[chart,arcGroup,cells,...stamps].filter(Boolean); /* rebuilt when the language changes */
  const view=([c,l])=>{
    camera.position.set(...c);look.set(...l);camera.lookAt(look);camera.updateMatrixWorld();
    const zn=zoneOf(camera.position);
    zoneVis(zn);updateWater(amb,camera);
    globe.visible=camera.position.x>1900;
    extras().forEach(o=>{o.userData.warmWas??=o.visible;o.visible=zn==="model"||o.userData.warmWas;});
    sun.target.position.copy(look);sun.position.copy(look).addScaledVector(zn==="intro"?INTRO_SUN:zn==="cut"?CUT_SUN:camera.position.x>=250?CAMPUS_SUN:SUN_DIR,140);sun.target.updateMatrixWorld();
  };
  /* Restore the intro immediately after each offscreen preparation view. */
  const restore=()=>{
    extras().forEach(o=>{
      if(o.userData.warmWas===undefined) return;
      o.visible=o.userData.warmWas;delete o.userData.warmWas;
    });
    globe.visible=false;
    camera.position.copy(camBase);camera.lookAt(lookCur);camera.updateMatrixWorld();
    // A first interaction can arrive between a warm-up and the next frame.
    // Never leave the camera or lights pointed at an off-screen location.
    zoneVis("intro");
    sun.target.position.copy(lookCur);sun.position.copy(lookCur).addScaledVector(INTRO_SUN,140);
  };
  /* things the story only shows later (inside a part of the world that is on) are switched on for a moment too.
     Parts switched off for this view stay off, and so does anything holding a light, so the lighting matches the screen. */
  const zoneParts=new Set([world,landscape,introFx.root,ms,skyGroup,campus,roofHardware,dataHallFittings,cutFx.root,globe,seaLabel]);
  const hasLight=o=>{let l=false;o.traverse(c=>{if(c.isLight) l=true;});return l;};
  const unhide=()=>{
    const shown=[];
    const walk=o=>{
      for(const c of o.children){
        if(c.isLight) continue;
        if(!c.visible){if(zoneParts.has(c)||hasLight(c)) continue;c.visible=true;shown.push(c);}
        walk(c);
      }
    };
    walk(scene);
    return ()=>shown.forEach(o=>{o.visible=false;});
  };
  /* send every picture to the graphics card ahead of time, a few at a time */
  const uploadAll=()=>new Promise(done=>{
    const seen=new Set(),list=[];
    scene.traverse(o=>{
      const ms=Array.isArray(o.material)?o.material:o.material?[o.material]:[];
      ms.forEach(m=>Object.values(m).forEach(v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture&&!seen.has(v)&&v.image){seen.add(v);list.push(v);}}));
    });
    let i=0;
    const next=()=>{
      if(!introOn||i>=list.length) return done();
      for(let n=0;n<4&&i<list.length;n++){try{renderer.initTexture(list[i]);}catch(e){}i++;}
      setTimeout(next,30);
    };
    next();
  });
  let busyWarm=false,runs=0;
  const warm=()=>{
    if(!introOn||busyWarm) return;
    busyWarm=true;runs++;
    /* first build every shader in the background (each view has its own lights and shadows), then draw each view once */
    // Yield between views so Start can interrupt preparation immediately.
    const compileView=async()=>{
      for(const v of VIEWS){
        if(!introOn) return;
        view(v);const back=unhide();
        let ready;
        try { ready=renderer.compileAsync(scene,camera); }
        finally { back();restore(); }
        await ready;
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    };
    compileView().catch(()=>{}).then(uploadAll).then(()=>new Promise(done=>{
      let i=0;
      const next=()=>{
        if(!introOn||i>=VIEWS.length) return done();
        view(VIEWS[i++]);
        const rt=renderer.getRenderTarget();renderer.setRenderTarget(warmRT);renderer.render(scene,camera);renderer.setRenderTarget(rt);
        restore();setTimeout(next,60);
      };
      next();
    })).finally(()=>{busyWarm=false;if(introOn&&runs<8) setTimeout(warm,3000);});
  };
  // The cutaway alone uses depth of field. Prepare that pass and its depth
  // buffer before the first painted frame so the zoom never waits for them.
  // Shadow variants on the first cable frame use the previous view's light count.
  zoneVis("space");
  renderer.setRenderTarget(warmRT);
  renderer.render(scene,camera);
  renderer.setRenderTarget(null);
  view(VIEWS[0]);
  bokeh.enabled=true;
  composer.renderToScreen=false;
  composer.render();
  composer.renderToScreen=true;
  mapZoom.render(renderer);
  bokeh.enabled=false;
  restore();
  setTimeout(warm,1200);
}
frame();
window.__journey={intro:()=>introOn,showIntro,setThumb:p=>setThumb(p),tap:p=>{tapFx=p;redrawPhone();},HP,hand:()=>hand?.rig()??photoGrip,showGlobe,hideGlobe,renderer,composer,sky:()=>skyInfo,modelInfo,placed,camBase,lookGoal,lookCur,scene,THREE,go,mainAction,setSub,tick:(sec)=>{for(let t=0;t<sec;t+=.04) step(.04,false);step(.04,true);},state:()=>({auto,capDur,item,fin,globeOn,current,sub,done,busy,replayed,beat,waiting,stepping,gates:gates.length,clock,cam:camBase.toArray(),hero:hero.position.toArray()})};
