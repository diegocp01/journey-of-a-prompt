// Fine details belong directly to the thing the learner is comparing. These
// sockets, contact pads and meter tracks follow their parent through the tour.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const alloy = color => new THREE.MeshStandardMaterial({color,roughness:.49,metalness:.42,envMapIntensity:.75});

function repeat(geometry,material,items) {
  const mesh = new THREE.InstancedMesh(geometry,material,items.length);
  const pose = new THREE.Object3D();
  items.forEach(([x,y,z,w=1,h=1,d=1],i)=>{
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix);
  });
  return mesh;
}

export function tokenHousing(group,w,h,color) {
  const base=new THREE.Mesh(new RoundedBoxGeometry(w+.025,h+.025,.16,1,.075*h),alloy(0x34424e));
  base.position.z=-.105;
  group.add(base);
  const pads=[];
  for(let i=0;i<5;i++) pads.push([(i-2)*.080*h,-h*.395,.148,.049*h,.019*h,.009]);
  const inset=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(.47)});
  group.add(repeat(new THREE.BoxGeometry(),inset,pads));
}

// An octagonal face and a single bevel read at phone size. A tessellated
// rounded box would repeat hundreds of triangles for each little cell.
export function displayCell() {
  const half=.088,corner=.014;
  const corners=[
    [-half+corner,-half],[half-corner,-half],[half,-half+corner],[half,half-corner],
    [half-corner,half],[-half+corner,half],[-half,half-corner],[-half,-half+corner],
  ];
  const outline=new THREE.Shape(corners.map(([x,y])=>new THREE.Vector2(x,y)));
  return new THREE.ExtrudeGeometry(outline,{
    depth:.046,bevelSegments:1,bevelSize:.007,bevelThickness:.009,steps:1,
  }).translate(0,0,-.023);
}

export function fingerprintSockets(cells,xs) {
  const board=repeat(new RoundedBoxGeometry(1.22,1.41,.12,3,.07),alloy(0x353b49),
    xs.map(x=>[x,1.15,-.112]));
  const contacts=[], pins=[];
  for(const x of xs) {
    for(let i=0;i<5;i++) {
      contacts.push([x+(i-2)*.165,1.987,-.1,.039,.28,.029]);
    }
    for(const sx of [-1,1])for(const sy of [-1,1])pins.push([x+sx*.564,1.15+sy*.64,-.036]);
  }
  cells.add(board,repeat(new THREE.BoxGeometry(),alloy(0xbfa477),contacts),
    repeat(new THREE.CylinderGeometry(.023,.023,.01,8).rotateX(Math.PI/2),alloy(0xa7acb3),pins));
}

export function scoreTracks(chart,x,choices) {
  const full=4.5;
  const parts=[],ticks=[];
  choices.forEach((_,i)=>{
    const y=4.1-i*.75;
    parts.push([x+full/2,y,-.145,full,.495,.08]);
    for(let mark=1;mark<10;mark++) ticks.push([x+full*mark/10,y-.198,-.092,.012,.07,.008]);
  });
  chart.add(repeat(new RoundedBoxGeometry(1,1,1,2,.08),alloy(0x283644),parts),
    repeat(new THREE.BoxGeometry(),alloy(0x687e88),ticks));
}

// Three representative layers. The arithmetic symbols share one mesh,
// and their column colors follow the token through the model.
export function predictionLayers(ui, slab, textSprite) {
  const root = new THREE.Group();
  const input = slab("Paris", "#ffbf4e", .86);
  const output = slab("Paris", "#78eacb", .86);
  input.position.x=-3.37;
  output.position.x=3.37;
  root.add(input,output);
  for (const [i,x] of [-3.37,0,3.37].entries()) {
    const label=textSprite(ui.layerLabels[i],.53,{plain:true});
    label.position.set(x,.92,0);
    root.add(label);
  }

  const columns=[-1,0,1], pins=[], signs=[];
  root.add(repeat(new RoundedBoxGeometry(.91,1.19,.19,2,.082),alloy(0x314567),
    columns.map(x=>[x,0,0])));
  for (const x of columns) {
    for (const side of [-1,1]) {
      for (let i=-2;i<=2;i++) pins.push([x+i*.145,side*.608,0,.065,.094,.086]);
    }
    // Plus signs alternate with multiplication signs on each layer.
    for(let i=0;i<3;i++) for(let j=0;j<4;j++){
      for(const angle of [0,Math.PI/2]) {
        signs.push([x+(i-1)*.26,(j-1.5)*.26,angle+(i+j)%2*Math.PI/4]);
      }
    }
  }
  root.add(repeat(new THREE.BoxGeometry(),alloy(0xe4b75b),pins));
  const symbols=new THREE.InstancedMesh(new THREE.BoxGeometry(.162,.042,.02),
    new THREE.MeshBasicMaterial({toneMapped:false}),signs.length);
  root.add(symbols);
  const pose=new THREE.Object3D();
  signs.forEach(([x,y,angle],i)=>{
    pose.position.set(x,y,.105);
    pose.rotation.z=angle;
    pose.updateMatrix();
    symbols.setMatrixAt(i,pose.matrix);
  });
  // Two arrows remain legible at rest, including with reduced motion.
  const arrows=new THREE.Shape();
  arrows.moveTo(-.29,-.04);arrows.lineTo(.04,-.04);arrows.lineTo(.04,-.155);
  arrows.lineTo(.29,0);arrows.lineTo(.04,.155);arrows.lineTo(.04,.04);arrows.lineTo(-.29,.04);
  root.add(repeat(new THREE.ShapeGeometry(arrows),new THREE.MeshBasicMaterial({color:0xafceef}),
    [[-1.89,0,.05],[1.89,0,.05]]));

  // A prediction travels back to the input before the next pass starts.
  const path=new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.37,-.43,0),new THREE.Vector3(3.16,-.9,0),
    new THREE.Vector3(0,-1.01,0),new THREE.Vector3(-3.16,-.9,0),new THREE.Vector3(-3.37,-.43,0)
  ]);
  const wire=new THREE.Mesh(new THREE.TubeGeometry(path,48,.017,5),
    new THREE.MeshBasicMaterial({color:0x7193ae}));
  const signal=new THREE.Mesh(new THREE.SphereGeometry(.089,12,8),new THREE.MeshBasicMaterial({color:0xffd22a}));
  const footer=textSprite("",.72,{plain:true});
  root.add(wire,signal,footer);
  function layout(center,compact) {
    root.position.y=center;
    root.scale.setScalar(compact ? 1.07 : 1);
    footer.position.y=compact ? -2.48 : -1.84;
  }

  const dim=new THREE.Color(0x71839a),lit=new THREE.Color(0x52ffca);
  let previous=-1, lastText="";
  function update(cue,loop,still) {
    const {input:i,count,progress}=cue;
    const predicted=i+1<count;
    const tokens=ui.replyTokens;
    input.userData.setText(tokens[i].trim());
    output.userData.setText(predicted ? tokens[i+1].trim() : "?");
    output.userData.body.material.emissiveIntensity=predicted ? .55 : .06;
    wire.visible=loop && count<tokens.length;
    signal.visible=!still && cue.feedback>0;
    if(signal.visible) path.getPointAt(cue.feedback,signal.position);

    // This example demonstrates multiply-and-add, separate from the odds.
    const math=progress<.67 ? "2 × 3 + 4 × 2" : progress<.86 ? "6 + 8" : "6 + 8 = 14";
    const text=loop ? tokens.slice(0,count).join("").trim()+"|"+ui.replySoFar : math+"|"+ui.mathExample;
    footer.visible=loop || cue.phase==="math";
    if(footer.visible && text!==lastText){
      footer.userData.set(text);
      lastText=text;
    }
    const column=still ? 9 : Math.floor(progress*9);
    if(previous===column) return;
    previous=column;
    for(let k=0;k<signs.length;k++){
      symbols.setColorAt(k, Math.floor(k/8) < column ? lit : dim);
    }
    symbols.instanceColor.needsUpdate=true;
  }
  return {root,layout,update};
}
