import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// GTA9 low-end preset: low pixel ratio, no shadows, batched static city geometry.
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc4cf);
scene.fog = new THREE.Fog(0x9bc4cf, 130, 420);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .1, 300);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power', stencil: false, depth: true });
renderer.setPixelRatio(0.85);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff, 0x59604b, 1.8));
const sun = new THREE.DirectionalLight(0xffedcf, 1.35);
sun.position.set(-80, 120, 60);
scene.add(sun);

const mat = (color) => new THREE.MeshLambertMaterial({ color, transparent: false, opacity: 1, depthWrite: true, depthTest: true, side: THREE.DoubleSide });
const mats = {
  road: mat(0x30383b), side: mat(0x858b85), grass: mat(0x657d58),
  yellow: mat(0xd7b34d), glass: mat(0x31535b), dark: mat(0x20292c),
  skin: mat(0xc58c67), pants: mat(0x343b50), car: mat(0x2e596a),
  carGlass: mat(0x9ac4c8), lamp: mat(0xf8e8ad), tail: mat(0x9c3030)
};
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const dummy = new THREE.Object3D();

function makeBatch(geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  let count = 0;
  return {
    add(x, y, z, sx, sy, sz, ry = 0) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(count++, dummy.matrix);
    },
    finish() {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  };
}

// Batch almost all city objects into a handful of GPU draw calls.
const roads = makeBatch(unitBox, mats.road, 20);
const sidewalks = makeBatch(unitBox, mats.side, 120);
const laneMarks = makeBatch(unitBox, mats.yellow, 500);
const windows = makeBatch(unitBox, mats.glass, 12000);
const trunks = makeBatch(unitBox, mat(0x604a31), 300);
const crowns = makeBatch(new THREE.IcosahedronGeometry(1, 0), mat(0x47724d), 300);
const buildingColors = [0xb8aa91, 0x9babb0, 0xc0bcae, 0x8c9b9b, 0xb7a18f];
const buildingBatches = buildingColors.map(c => makeBatch(unitBox, mat(c), 100));
const roofs = makeBatch(unitBox, mats.dark, 100);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), mats.grass);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.28;
scene.add(ground);

for (let i = -4; i <= 4; i++) {
  roads.add(i * 48, 0, 0, 13, .08, 500);
  roads.add(0, .005, i * 48, 500, .08, 13);
  for (let z = -230; z < 240; z += 18) laneMarks.add(i * 48, .06, z, .22, .035, 5.5);
  for (let x = -230; x < 240; x += 18) laneMarks.add(x, .06, i * 48, 5.5, .035, .22);
}
for (let x = -216; x <= 216; x += 48) {
  for (let z = -216; z <= 216; z += 48) {
    sidewalks.add(x, .12, z, 30, .35, 30);
    const height = 12 + Math.random() * 34;
    const width = 13 + Math.random() * 8;
    const depth = 13 + Math.random() * 8;
    const colorIndex = Math.floor(Math.random() * buildingBatches.length);
    buildingBatches[colorIndex].add(x, .3 + height / 2, z, width, height, depth);
    roofs.add(x, .3 + height, z, width + .3, .5, depth + .3);
    for (let yy = 3; yy < height - 2; yy += 4.5) {
      for (let xx = -width / 2 + 1.5; xx < width / 2 - 1; xx += 4.5) {
        windows.add(x + xx, yy, z + depth / 2 + .05, 1.2, 1.4, .08);
        windows.add(x + xx, yy, z - depth / 2 - .05, 1.2, 1.4, .08);
      }
    }
    for (let t = 0; t < 2; t++) {
      const tx = x - 10 + t * 20, tz = z - 12;
      trunks.add(tx, 1.5, tz, .5, 3, .5);
      crowns.add(tx, 4, tz, 2.2, 2.2, 2.2);
    }
  }
}
roads.finish(); sidewalks.finish(); laneMarks.finish(); windows.finish();
trunks.finish(); crowns.finish(); roofs.finish();
buildingBatches.forEach(b => b.finish());
const stores=[];
let playerHealth=100, playerArmor=100, playerCash=2500, contactDamageTimer=0;
function makeStore(x,z) {
  const group=new THREE.Group(); group.position.set(x,0,z); scene.add(group);
  const wall=mat(0x46575a), glassStore=mat(0x75aeb2), signMat=new THREE.MeshBasicMaterial({color:0xffffff});
  box(11,5.4,8,wall,0,2.7,0,group);
  box(8.8,2.6,.16,glassStore,0,1.65,4.08,group);
  box(11.2,.7,.22,mat(0x172b32),0,4.9,4.12,group);
  const signCanvas=document.createElement('canvas'); signCanvas.width=512; signCanvas.height=128;
  const c=signCanvas.getContext('2d'); c.fillStyle='#10252b'; c.fillRect(0,0,512,128);
  c.fillStyle='#8cf0d0'; c.font='bold 76px Arial'; c.textAlign='center'; c.fillText('24/7',256,88);
  const texture=new THREE.CanvasTexture(signCanvas); texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.8),new THREE.MeshBasicMaterial({map:texture,transparent:false}));
  sign.position.set(0,4.9,4.25); group.add(sign);
  stores.push(group);
}
makeStore(24,24); makeStore(-24,24); makeStore(24,-24); makeStore(-24,-24);

function box(w, h, d, material, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(unitBox, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
// Shared low-poly character geometry keeps the improved models lightweight.
const personGeo = {
  torso: new THREE.CylinderGeometry(.34,.39,.9,8,1),
  head: new THREE.SphereGeometry(.245,10,8),
  hair: new THREE.SphereGeometry(.252,10,6,0,Math.PI*2,0,Math.PI*.52),
  ear: new THREE.SphereGeometry(.075,7,5),
  eye: new THREE.SphereGeometry(.035,7,5),
  iris: new THREE.SphereGeometry(.018,6,4),
  nose: new THREE.ConeGeometry(.045,.11,5),
  limb: new THREE.CylinderGeometry(.105,.14,.72,7),
  leg: new THREE.CylinderGeometry(.115,.15,.82,7),
  hand: new THREE.SphereGeometry(.105,7,5)
};
function personMesh(parent,geometry,material,x,y,z,scaleX=1,scaleY=1,scaleZ=1) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z); mesh.scale.set(scaleX,scaleY,scaleZ); parent.add(mesh); return mesh;
}
function makePerson(x, z, color = 0x2d7777) {
  const g = new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  g.userData.actorRoot = g; g.userData.health = 100; g.userData.spawn = new THREE.Vector3(x,0,z); g.userData.respawnAt = 0;
  const shirt=mat(color), pants=mat(0x303b4b), shoes=mat(0x20272a), hair=mat(0x26343b);
  const torso=new THREE.Group(); torso.position.y=1.28; g.add(torso);
  personMesh(torso,personGeo.torso,shirt,0,0,0,1,1,1);
  // Collar, pockets, seams and belt give the outfit readable layered detail.
  box(.24,.09,.38,mat(0xc5d0ca),0,.385,.015,torso);
  box(.19,.22,.035,mat(0x263c43),-.19,.06,.205,torso);
  box(.19,.22,.035,mat(0x263c43),.19,.06,.205,torso);
  box(.78,.09,.41,mat(0x252d32),0,-.34,0,torso);
  box(.12,.1,.035,mat(0xb9a36a),0,-.34,.22,torso);
  const head=new THREE.Group(); head.position.set(0,1.94,0); g.add(head);
  personMesh(head,personGeo.head,mats.skin,0,0,0,1,.98,.92);
  personMesh(head,personGeo.hair,hair,0,.105,-.005,1,1,.98);
  personMesh(head,personGeo.ear,mats.skin,-.235,-.015,0);
  personMesh(head,personGeo.ear,mats.skin,.235,-.015,0);
  const eyeWhite=mat(0xf0eee4), iris=mat(0x263b45), faceDark=mat(0x342c2b);
  personMesh(head,personGeo.eye,eyeWhite,-.09,.035,.205,1,1,.55);
  personMesh(head,personGeo.eye,eyeWhite,.09,.035,.205,1,1,.55);
  personMesh(head,personGeo.iris,iris,-.09,.035,.229);
  personMesh(head,personGeo.iris,iris,.09,.035,.229);
  personMesh(head,personGeo.eye,mats.skin,0,-.035,.225,1.2,1.4,1.8);
  box(.13,.025,.025,faceDark,0,-.135,.207,head);
  const limb=(x,y,geometry,material)=>{const p=new THREE.Group();p.position.set(x,y,0);g.add(p);personMesh(p,geometry,material,0,-.36,0);return p;};
  const leftLeg=limb(-.19,.88,personGeo.leg,pants), rightLeg=limb(.19,.88,personGeo.leg,pants);
  box(.24,.16,.38,shoes,0,-.76,.075,leftLeg); box(.24,.16,.38,shoes,0,-.76,.075,rightLeg);
  const leftArm=limb(-.43,1.62,personGeo.limb,shirt), rightArm=limb(.43,1.62,personGeo.limb,shirt);
  personMesh(leftArm,personGeo.hand,mats.skin,0,-.72,.015);
  personMesh(rightArm,personGeo.hand,mats.skin,0,-.72,.015);
  Object.assign(g.userData,{legs:[leftLeg,rightLeg],arms:[leftArm,rightArm],torso,head}); return g;
}
const player = makePerson(0, 4, 0x287f82);
player.rotation.y = Math.PI;

// Police and civilian NPC actors use simple arcade health; no graphic effects.
const cops = [], civilians = [], actors = [];
function addCop(x,z,route) {
  const cop=makePerson(x,z,0x172b43);
  cop.userData.route=route.map(p=>new THREE.Vector3(p[0],0,p[1]));
  cop.userData.routeIndex=0;
  cop.userData.patrolPhase=Math.random()*Math.PI*2;
  cop.userData.toPlayer=new THREE.Vector3();
  cop.userData.delta=new THREE.Vector3();
  const uniformBadge=mat(0xe0c56c), uniformDark=mat(0x101c2a), capMat=mat(0x101c2a);
  box(.44,.12,.44,capMat,0,.255,0,cop.userData.head);
  box(.19,.035,.025,uniformBadge,-.18,.13,.205,cop.userData.torso);
  box(.08,.08,.025,uniformBadge,.19,.12,.205,cop.userData.torso);
  box(.7,.12,.4,uniformDark,0,-.32,0,cop.userData.torso);
  box(.08,.1,.04,uniformBadge,.27,-.32,.21,cop.userData.torso);
  cop.userData.isCop=true;
  cops.push(cop); actors.push(cop);
}
addCop(22,2,[[22,2],[22,22],[2,22],[2,2]]);
addCop(-22,-2,[[-22,-2],[-22,-22],[-2,-22],[-2,-2]]);
addCop(2,26,[[2,26],[26,26],[26,2],[2,2]]);
addCop(-26,-26,[[-26,-26],[-26,-2],[-2,-2],[-2,-26]]);
// Pedestrians wander around the city blocks and move away when the player is wanted.
for(let i=0;i<12;i++) {
  const x=(Math.floor(Math.random()*7)-3)*48 + (Math.random()-.5)*18;
  const z=(Math.floor(Math.random()*7)-3)*48 + (Math.random()-.5)*18;
  const person=makePerson(x,z,[0x8c6652,0x476d8a,0x927c42,0x6d557f,0x47715d][i%5]);
  person.userData.isCivilian=true;
  person.userData.walkDir=new THREE.Vector3(Math.random()-.5,0,Math.random()-.5).normalize();
  person.userData.walkTimer=2+Math.random()*5;
  civilians.push(person); actors.push(person);
}
let wantedLevel=0, wantedDecay=0;

// Reusable short-lived visual tracer; it is an arcade effect only.
const tracerMaterial=new THREE.LineBasicMaterial({color:0xffe5a0,transparent:true,opacity:.95,depthTest:false});
const tracerGeometry=new THREE.BufferGeometry();
tracerGeometry.setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
const tracer=new THREE.Line(tracerGeometry,tracerMaterial);
tracer.visible=false;
tracer.renderOrder=10;
scene.add(tracer);
let tracerLife=0, shotCooldown=0;
const shotStart=new THREE.Vector3(), shotDirection=new THREE.Vector3(), shotEnd=new THREE.Vector3();
const actorRaycaster = new THREE.Raycaster();
function fireVisualTracer() {
  if(!locked || wheelOpen || inCar || shotCooldown>0) return;
  camera.getWorldPosition(shotStart);
  camera.getWorldDirection(shotDirection);
  shotStart.addScaledVector(shotDirection,.65);
  shotEnd.copy(shotStart).addScaledVector(shotDirection,72);
  actorRaycaster.set(shotStart,shotDirection);
  const hits=actorRaycaster.intersectObjects(actors.filter(a=>a.visible),true);
  if(hits.length && hits[0].distance<=72) {
    let actor=hits[0].object;
    while(actor && !actor.userData.actorRoot) actor=actor.parent;
    if(actor && actor.userData.actorRoot) {
      actor.userData.health=Math.max(0,actor.userData.health-50);
      if(actor.userData.health===0) {
        actor.visible=false;
        actor.userData.respawnAt=clock.elapsedTime+12;
        toast(actor.userData.isCop?'ПАТРУЛЬ ВЫВЕДЕН ИЗ ИГРЫ':'ЖИТЕЛЬ ПОКИНУЛ УЛИЦУ');
      } else toast('ПОПАДАНИЕ');
    }
  }
  tracer.geometry.setFromPoints([shotStart,shotEnd]);
  tracer.visible=true;
  tracerLife=.075;
  shotCooldown=.18;
  if(wantedLevel===0) { wantedLevel=1; wantedDecay=0; toast('ПОЛИЦИЯ ПОЛУЧИЛА СИГНАЛ'); }
}
renderer.domElement.addEventListener('mousedown',e=>{
  if(e.button===2 && !inCar && !wheelOpen) {
    e.preventDefault(); aiming=true;
    document.getElementById('crosshair').classList.add('aiming');
  }
  if(e.button===0) fireVisualTracer();
});
addEventListener('mouseup',e=>{
  if(e.button===2) {
    aiming=false;
    document.getElementById('crosshair').classList.toggle('aiming',shoulderMode);
  }
});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());

// Five distinct original low-poly game props with camera-attached hands.
const gearNames = ['ПИСТОЛЕТ','ДРОБОВИК','АВТОМАТ','ВИНТОВКА','КЛИНОК'];
const gear = new THREE.Group(); camera.add(gear);
gear.position.set(.39,-.34,-.72); gear.rotation.set(-.04,-.12,-.04);
const weaponModels = [];
const metal = mat(0x687b82), dark = mat(0x202c32), polymer = mat(0x35494e), trim = mat(0x9aadb0), accent = mat(0x58cfc4), sleeve = mat(0x287f82), glove = mat(0xb98768);
function piece(parent, geo, material, x, y, z, rx=0, ry=0, rz=0) {
  const m = new THREE.Mesh(geo, material); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); parent.add(m); return m;
}
function block(parent,w,h,d,material,x,y,z,rx=0,ry=0,rz=0) {
  return piece(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z,rx,ry,rz);
}
function makeWeapon(index) {
  const root = new THREE.Group();
  if (index === 4) {
    block(root,.11,.13,.3,dark,0,-.08,.12);
    block(root,.075,.075,.55,metal,0,.015,-.22);
    piece(root,new THREE.ConeGeometry(.085,.38,5),accent,0,.015,-.66,Math.PI/2,0,0);
    block(root,.16,.045,.12,trim,0,.015,-.02);
  } else if (index === 0) {
    // Distinct compact sidearm: slide, frame, barrel, sights and angled grip.
    block(root,.19,.145,.43,dark,0,.015,-.015);
    block(root,.155,.075,.42,metal,0,.105,-.045);
    piece(root,new THREE.CylinderGeometry(.035,.035,.23,8),dark,0,.11,-.31,Math.PI/2,0,0);
    block(root,.055,.035,.17,trim,0,.145,-.12);
    block(root,.075,.045,.055,trim,0,.16,-.22);
    block(root,.125,.23,.16,polymer,0,-.145,.105,-.2);
    block(root,.105,.18,.11,dark,0,-.285,.12,-.2);
    block(root,.055,.055,.09,accent,0,.105,.115);
    block(root,.13,.025,.13,trim,0,-.045,.02);
  } else {
    const len = [.44,.78,.9,1.18][index];
    block(root,.2,.16,len,dark,0,0,0);
    block(root,.15,.055,len*.94,metal,0,.105,-.015);
    block(root,.12,.19,.15,polymer,0,-.145,len*.18,-.12);
    block(root,.085,.085,.12,trim,0,.015,-len*.56);
    block(root,.075,.045,.1,accent,0,.09,len*.12);
    if (index===1) {
      block(root,.105,.24,.14,polymer,0,-.18,-.08);
      block(root,.22,.14,.24,polymer,0,-.015,.53);
      block(root,.09,.07,.45,metal,0,.16,-.03);
    }
    if (index===2) {
      block(root,.105,.28,.13,polymer,0,-.2,-.08);
      block(root,.22,.13,.25,polymer,0,-.01,.57);
      block(root,.075,.07,.36,metal,0,.16,-.04);
      block(root,.08,.08,.24,accent,0,.19,-.06);
    }
    if (index===3) {
      block(root,.22,.13,.3,polymer,0,-.01,.65);
      block(root,.09,.07,.44,metal,0,.16,-.08);
      piece(root,new THREE.CylinderGeometry(.055,.055,.25,8),dark,0,.23,-.04,Math.PI/2,0,0);
      block(root,.13,.12,.22,polymer,0,-.14,-.2);
    }
    if (index===0) {
      block(root,.1,.08,.14,accent,0,.1,.04);
      block(root,.13,.1,.1,polymer,0,-.18,.08);
    }
  }
  // Visible support palm under long guns, paired with the character's forward left arm.
  if(index===1 || index===2 || index===3) {
    block(root,.14,.12,.18,glove,.13,-.09,-.18,.18,0,-.12);
  }
  block(root,.025,.1,.22,trim,.105,.015,-.03);
  return root;
}
for (let i=0;i<5;i++) { const model=makeWeapon(i); gear.add(model); weaponModels.push(model); }
const arms = new THREE.Group(); gear.add(arms);
block(arms,.14,.17,.43,sleeve,-.22,-.19,.2,0,0,-.32);
block(arms,.14,.17,.43,sleeve,.2,-.21,.25,0,0,.3);
// Palms sit over the pistol grip and support the front of longer props.
block(arms,.14,.105,.16,glove,.015,-.16,.145,0,0,-.08);
block(arms,.13,.105,.16,glove,-.105,-.145,-.16,0,0,.12);
// Third-person props are parented to the right hand, so they follow the arm while running/crouching.
const carriedWeapons = [];
for (let i=0;i<5;i++) {
  const held = makeWeapon(i);
  // The grip is aligned with the right palm; the muzzle points forward.
  held.position.set(0, i===4 ? -.662 : -.616, i===0 ? .076 : i===4 ? .086 : -.058);
  held.rotation.set(.72,Math.PI,0);
  held.scale.setScalar(.72);
  player.userData.arms[1].add(held);
  carriedWeapons.push(held);
}
let selectedGear=0, wheelOpen=false, equipTime=0, walkPhase=0;
let yaw=0, pitch=-.12, locked=false, inCar=false, velocity=0, carYaw=0, shoulderMode=false, aiming=false;
let crouched=false, verticalVelocity=0, onGround=true, jumpBlend=0;
const wheel=document.getElementById('weapon-wheel');
function updateGear() {
  weaponModels.forEach((m,i)=>m.visible=i===selectedGear);
  carriedWeapons.forEach((m,i)=>m.visible=i===selectedGear);
  document.getElementById('gear-name').textContent=gearNames[selectedGear];
  document.getElementById('weapon-label').textContent=gearNames[selectedGear];
  document.querySelectorAll('.wheel-slot').forEach((el,i)=>el.classList.toggle('selected',i===selectedGear));
  gear.visible=!inCar; equipTime=.42;
}
function setWheel(open) {
  wheelOpen=open; wheel.classList.toggle('visible',open);
  if (open && document.pointerLockElement) document.exitPointerLock();
}
function chooseGear(index) { selectedGear=(index+gearNames.length)%gearNames.length; updateGear(); }
updateGear();

const car = new THREE.Group();
scene.add(car);
car.position.set(4, 0, 0);
box(2.1, .65, 4.2, mats.car, 0, .7, 0, car);
box(1.65, .85, 1.9, mat(0x263e48), 0, 1.35, -.25, car);
box(1.75, .12, 1.3, mats.carGlass, 0, 1.8, -.25, car);
const wheelGeometry = new THREE.CylinderGeometry(.42, .42, .22, 8);
for (const x of [-1.08, 1.08]) for (const z of [-1.35, 1.35]) {
  const wheel = new THREE.Mesh(wheelGeometry, mats.dark);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(x, .43, z);
  car.add(wheel);
}
for (const x of [-.7, .7]) {
  box(.35, .18, .08, mats.lamp, x, .78, 2.13, car);
  box(.35, .18, .08, mats.tail, x, .78, -2.13, car);
}

const keys = Object.create(null);
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyE' && !e.repeat) { if (!useNearbyStore()) toggleCar(); }
  if (e.code === 'KeyV' && !e.repeat) { shoulderMode=!shoulderMode; toast(shoulderMode?'КАМЕРА ОТ ПЛЕЧА':'КАМЕРА СЗАДИ'); document.getElementById('crosshair').classList.toggle('aiming',shoulderMode||aiming); }
  if (e.code === 'KeyQ' && !e.repeat) setWheel(true);
  if (e.code === 'Digit1') chooseGear(0);
  if (e.code === 'Digit2') chooseGear(1);
  if (e.code === 'Digit3') chooseGear(2);
  if (e.code === 'Digit4') chooseGear(3);
  if (e.code === 'Digit5') chooseGear(4);
  if ((e.code === 'ControlLeft' || e.code === 'KeyC') && !inCar) crouched = true;
  if (e.code === 'Space' && !inCar && onGround && !crouched) { verticalVelocity = 7.2; onGround = false; }
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyQ') setWheel(false);
  if (e.code === 'ControlLeft' || e.code === 'KeyC') crouched = false;
});
document.addEventListener('mousemove', e => {
  if (!wheelOpen) return;
  const dx = e.clientX - innerWidth/2, dy = e.clientY - innerHeight/2;
  if (Math.hypot(dx,dy) < 28) return;
  const angle = Math.atan2(dy,dx);
  chooseGear(Math.round((angle + Math.PI/2) / (Math.PI*2/5)) % 5);
});
document.querySelectorAll('.wheel-slot').forEach((el,i)=>el.addEventListener('click',()=>{chooseGear(i);setWheel(false);}));

renderer.domElement.addEventListener('click', () => renderer.domElement.requestPointerLock?.());
document.addEventListener('pointerlockchange', () => locked = document.pointerLockElement === renderer.domElement);
document.addEventListener('mousemove', e => {
  if (!locked) return;
  yaw -= e.movementX * .0022;
  pitch = THREE.MathUtils.clamp(pitch - e.movementY * .0018, -.8, .45);
});
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 1300);
}
function useNearbyStore() {
  if(inCar) return false;
  let nearestDistance=Infinity;
  for(const store of stores) nearestDistance=Math.min(nearestDistance,player.position.distanceTo(store.position));
  if(nearestDistance>9.5) return false;
  if(playerHealth<100) {
    if(playerCash<100) { toast('НЕДОСТАТОЧНО НАЛИЧНЫХ'); return true; }
    playerCash-=100; playerHealth=Math.min(100,playerHealth+35);
    toast('АПТЕЧКА КУПЛЕНА · +35 ЗДОРОВЬЯ');
  } else if(playerArmor<100) {
    if(playerCash<150) { toast('НЕДОСТАТОЧНО НАЛИЧНЫХ'); return true; }
    playerCash-=150; playerArmor=Math.min(100,playerArmor+50);
    toast('БРОНЯ ВОССТАНОВЛЕНА');
  } else toast('ЗДОРОВЬЕ И БРОНЯ УЖЕ ПОЛНЫЕ');
  return true;
}
function toggleCar() {
  if (inCar) {
    inCar = false;
    player.visible = true;
    player.position.copy(car.position).add(new THREE.Vector3(2.5, 0, 0));
    toast('Вы вышли из машины');
  } else if (player.position.distanceTo(car.position) < 4) {
    inCar = true;
    player.visible = false;
    toast('Вы за рулём');
  } else toast('Подойдите ближе к машине');
}

const mapCanvas = document.getElementById('mapcanvas');
const mapCtx = mapCanvas.getContext('2d');
function updateMap() {
  const ctx = mapCtx;
  ctx.clearRect(0, 0, 160, 160);
  ctx.fillStyle = '#182a2b';
  ctx.fillRect(0, 0, 160, 160);
  ctx.strokeStyle = '#647c79';
  ctx.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    const p = 12 + i * 18;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 160); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(160, p); ctx.stroke();
  }
  const pos = inCar ? car.position : player.position;
  for(const person of civilians) { if(person.visible) { ctx.fillStyle='#f0c36b'; ctx.beginPath(); ctx.arc(80+(person.position.x-pos.x)*.9,80+(person.position.z-pos.z)*.9,1.8,0,Math.PI*2); ctx.fill(); } }
  for(const cop of cops) {
    if(!cop.visible) continue;
    ctx.fillStyle='#73a9ff';
    ctx.beginPath(); ctx.arc(80+(cop.position.x-pos.x)*.9,80+(cop.position.z-pos.z)*.9,2.7,0,Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = '#66f0df';
  ctx.beginPath(); ctx.arc(80,80,4,0,Math.PI*2); ctx.fill();
}
updateMap();

const clock = new THREE.Clock();
let mapTimer = 0, hudTimer = 0;
const moveDir = new THREE.Vector3();
const sideDir = new THREE.Vector3();
const cameraFocus = new THREE.Vector3();
const desiredCamera = new THREE.Vector3();
const cameraLookTarget = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  const target = inCar ? car : player;
  shotCooldown=Math.max(0,shotCooldown-dt);
  if(tracerLife>0) { tracerLife=Math.max(0,tracerLife-dt); if(tracerLife===0) tracer.visible=false; }
  if(wantedLevel>0) { wantedDecay+=dt; if(wantedDecay>28) { wantedLevel=0; wantedDecay=0; toast('РОЗЫСК СНЯТ'); } }
  for(const actor of actors) {
    if(!actor.visible && actor.userData.respawnAt && clock.elapsedTime>=actor.userData.respawnAt) {
      actor.visible=true; actor.userData.health=100; actor.position.copy(actor.userData.spawn); actor.userData.respawnAt=0;
    }
  }
  for(const person of civilians) {
    if(!person.visible) continue;
    const away=person.userData.walkDir;
    if(wantedLevel>0 && person.position.distanceTo(player.position)<24) {
      away.subVectors(person.position,player.position); away.y=0; if(away.lengthSq()>.01) away.normalize();
    } else {
      person.userData.walkTimer-=dt;
      if(person.userData.walkTimer<=0) { away.set(Math.random()-.5,0,Math.random()-.5).normalize(); person.userData.walkTimer=2+Math.random()*5; }
    }
    person.position.addScaledVector(away,(wantedLevel>0?2.8:0.75)*dt);
    if(away.lengthSq()>.01) person.rotation.y=Math.atan2(away.x,away.z);
    const step=clock.elapsedTime*5+person.id;
    person.userData.legs[0].rotation.x=Math.sin(step)*.18;
    person.userData.legs[1].rotation.x=-Math.sin(step)*.18;
  }
  for(const cop of cops) {
    if(!cop.visible) continue;
    const route=cop.userData.route;
    const toPlayer=cop.userData.toPlayer.subVectors(player.position,cop.position); toPlayer.y=0;
    let direction, speed;
    if(wantedLevel>0 && toPlayer.length()<95) {
      direction=toPlayer.normalize(); speed=3.1;
    } else {
      const waypoint=route[cop.userData.routeIndex];
      const delta=cop.userData.delta.subVectors(waypoint,cop.position); delta.y=0;
      if(delta.length()<1.8) cop.userData.routeIndex=(cop.userData.routeIndex+1)%route.length;
      direction=delta.lengthSq()>.01?delta.normalize():delta.set(0,0,0);
      speed=1.35;
    }
    cop.position.addScaledVector(direction,speed*dt);
    if(direction.lengthSq()>.01) cop.rotation.y=Math.atan2(direction.x,direction.z);
    const phase=clock.elapsedTime*5+cop.userData.patrolPhase;
    cop.userData.legs[0].rotation.x=Math.sin(phase)*.24;
    cop.userData.legs[1].rotation.x=-Math.sin(phase)*.24;
    cop.userData.arms[0].rotation.x=-.12;
    cop.userData.arms[1].rotation.x=-.12;
  }
  contactDamageTimer=Math.max(0,contactDamageTimer-dt);
  if(!inCar && wantedLevel>0 && contactDamageTimer===0 && cops.some(cop=>cop.visible && cop.position.distanceTo(player.position)<2.25)) {
    const damage=8, absorbed=Math.min(playerArmor,damage);
    playerArmor-=absorbed; playerHealth=Math.max(0,playerHealth-(damage-absorbed)); contactDamageTimer=1.1;
    if(playerHealth<=0) {
      player.position.copy(player.userData.spawn); playerHealth=100; playerArmor=50; wantedLevel=0; wantedDecay=0;
      toast('ВОЗВРАЩЕНИЕ В БЕЗОПАСНУЮ ЗОНУ');
    }
  }
  const moving = inCar ? Math.abs(velocity) > .25 : (keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
  const movingKeys = !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD);
  const running = movingKeys && keys.ShiftLeft && !crouched;
  if (movingKeys && !inCar) walkPhase += dt * (running ? 15 : crouched ? 5 : 9);
  const swing = movingKeys && !inCar ? Math.sin(walkPhase) : 0;
  const legSwing = running ? .72 : .48;
  player.userData.legs[0].rotation.x = crouched ? -.85 : swing * legSwing - jumpBlend * .5;
  player.userData.legs[1].rotation.x = crouched ? -.85 : -swing * legSwing - jumpBlend * .5;
  // Keep both forearms raised in a two-handed carry pose.
  player.userData.arms[0].rotation.x = aiming ? -1.28 : crouched ? -.92 : -.82 - swing * .06 - jumpBlend * .18;
  player.userData.arms[0].rotation.z = aiming ? .28 : .72;
  player.userData.arms[1].rotation.x = aiming ? -1.28 : crouched ? -.92 : -.82 + swing * .045 - jumpBlend * .18;
  player.userData.arms[1].rotation.z = aiming ? -.08 : -.16;
  player.userData.torso.position.y = crouched ? 1.05 : 1.28;
  player.userData.head.position.y = crouched ? 1.58 : 1.92;
  player.userData.legs[0].position.y = crouched ? .72 : .88;
  player.userData.legs[1].position.y = crouched ? .72 : .88;
  player.userData.arms[0].position.y = crouched ? 1.28 : 1.62;
  player.userData.arms[1].position.y = crouched ? 1.28 : 1.62;
  if (!inCar && !onGround) { verticalVelocity -= 18 * dt; player.position.y += verticalVelocity * dt; if (player.position.y <= 0) { player.position.y = 0; verticalVelocity = 0; onGround = true; } }
  jumpBlend = THREE.MathUtils.clamp(Math.abs(verticalVelocity) / 7.2, 0, 1);
  if (equipTime > 0) equipTime = Math.max(0, equipTime - dt);
  const equipProgress = 1 - equipTime / .42;
  const equipDip = equipTime > 0 ? Math.sin(equipProgress * Math.PI) * .24 : 0;
  const bob = movingKeys && !inCar ? Math.sin(walkPhase * 2) * (running ? .038 : crouched ? .007 : .016) : Math.sin(clock.elapsedTime * 1.5) * .005;
  const crouchDrop = crouched ? -.095 : 0;
  gear.position.y = (aiming ? -.29 : -.34) + bob + crouchDrop - equipDip - jumpBlend * .05;
  gear.position.x = (aiming ? .29 : .39) + (running ? Math.sin(walkPhase) * .022 : 0);
  gear.rotation.x = (aiming ? -.015 : -.04) + (movingKeys && !inCar ? Math.sin(walkPhase) * (running ? .045 : .025) : 0) + jumpBlend * .08 + (crouched ? .08 : 0);
  gear.rotation.y = aiming ? 0 : -.12 + (running ? Math.cos(walkPhase) * .018 : 0);
  gear.rotation.z = (aiming ? -.015 : 0) + (running ? Math.sin(walkPhase) * .03 : 0) + (equipTime > 0 ? Math.sin(equipProgress * Math.PI) * .16 : 0) + (crouched ? -.025 : 0);
  arms.rotation.x = crouched ? -.12 : running ? .045 : 0;
  arms.rotation.z = running ? Math.sin(walkPhase) * .025 : 0;
  gear.visible = !inCar;

  if (inCar) {
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    velocity += forward * 16 * dt;
    velocity *= Math.pow(keys.Space ? .88 : .985, dt * 60);
    velocity = THREE.MathUtils.clamp(velocity, -10, 28);
    carYaw += ((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0)) * dt * 1.5 * (Math.abs(velocity) / 12);
    car.rotation.y = carYaw;
    car.position.x += Math.sin(carYaw) * velocity * dt;
    car.position.z += Math.cos(carYaw) * velocity * dt;
  } else {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const speed = crouched ? 2.4 : keys.ShiftLeft ? 9 : 5.5;
    moveDir.set(Math.sin(yaw), 0, Math.cos(yaw));
    sideDir.set(moveDir.z, 0, -moveDir.x);
    player.position.addScaledVector(moveDir, f * speed * dt);
    player.position.addScaledVector(sideDir, s * speed * dt);
    if (aiming) player.rotation.y = yaw;
    else if (f || s) player.rotation.y = Math.atan2(moveDir.x * f + sideDir.x * s, moveDir.z * f + sideDir.z * s);
  }

  const camYaw = inCar ? carYaw : yaw;
  cameraFocus.copy(target.position);
  cameraFocus.y += inCar ? 1.2 : (crouched ? 1.05 : 1.55);
  const shoulderActive = shoulderMode || aiming;
  // Right-shoulder view: camera sits beside and just above the player's right shoulder.
  const distance = inCar ? 8 : aiming ? 3.25 : shoulderMode ? 4.05 : 6;
  desiredCamera.set(-Math.sin(camYaw) * distance, inCar ? 3.5 : shoulderActive ? (aiming ? 1.02 : 1.12) : 2.4, -Math.cos(camYaw) * distance);
  desiredCamera.add(cameraFocus);
  if(shoulderActive && !inCar) {
    const shoulderOffset = aiming ? 1.02 : 1.08;
    desiredCamera.x += Math.cos(camYaw) * shoulderOffset;
    desiredCamera.z -= Math.sin(camYaw) * shoulderOffset;
  }
  desiredCamera.y += pitch * (inCar ? 3 : shoulderActive ? 1.35 : 5);
  camera.position.lerp(desiredCamera, 1 - Math.pow(.001, dt));
  cameraLookTarget.copy(cameraFocus);
  if(shoulderActive && !inCar) {
    const forwardX=Math.sin(camYaw), forwardZ=Math.cos(camYaw);
    const lookAhead=aiming ? 11 : 8;
    cameraLookTarget.x += forwardX * lookAhead;
    cameraLookTarget.z += forwardZ * lookAhead;
    cameraLookTarget.y += aiming ? .95 : .85;
  }
  camera.lookAt(cameraLookTarget);
  camera.fov = aiming ? 56 : 68; camera.updateProjectionMatrix();
  if (wheelOpen) camera.position.y += 0;

  mapTimer += dt;
  if (mapTimer > .5) { updateMap(); mapTimer = 0; }
  hudTimer += dt;
  if (hudTimer > .25) {
    document.getElementById('mode').textContent = inCar ? 'ЗА РУЛЁМ' : crouched ? 'ПРИСЕД' : running ? 'БЕГ' : 'ПЕШКОМ';
    document.getElementById('wanted').innerHTML = Array.from({length:5},(_,i)=>'<span class="'+(i<wantedLevel?'active':'')+'">★</span>').join('');
    document.getElementById('health').textContent = String(Math.ceil(playerHealth));
    document.getElementById('armor').textContent = String(Math.ceil(playerArmor));
    document.getElementById('health-fill').style.width = playerHealth + '%';
    document.getElementById('armor-fill').style.width = playerArmor + '%';
    document.getElementById('money').textContent = '$' + playerCash.toLocaleString('en-US');
    const nearStore = !inCar && stores.some(store => player.position.distanceTo(store.position) < 9.5);
    const interaction = document.getElementById('interaction');
    interaction.classList.toggle('visible', nearStore);
    interaction.textContent = nearStore ? 'E — МАГАЗИН 24/7 · АПТЕЧКА $100 / БРОНЯ $150' : '';
    hudTimer = 0;
  }
  renderer.render(scene, camera);
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
document.getElementById('loading').style.opacity = '0';
setTimeout(() => document.getElementById('loading')?.remove(), 500);
animate();
