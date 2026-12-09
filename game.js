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
for (const batch of buildingBatches) {
  batch.material.transparent = false;
  batch.material.opacity = 1;
  batch.material.depthWrite = true;
  batch.material.depthTest = true;
}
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

function box(w, h, d, material, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(unitBox, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
function makePerson(x, z, color = 0x2d7777) {
  const g = new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const shirt = mat(color), torso = new THREE.Group(); torso.position.y=1.28; g.add(torso);
  box(.68,.9,.38,shirt,0,0,0,torso);
  const head = new THREE.Group(); head.position.set(0,1.92,0); g.add(head);
  box(.4,.43,.4,mats.skin,0,0,0,head); box(.42,.13,.42,mat(0x26343b),0,.22,0,head);
  const limb=(x,y,w,h,d,m)=>{const p=new THREE.Group();p.position.set(x,y,0);g.add(p);box(w,h,d,m,0,-h/2,0,p);return p;};
  const leftLeg=limb(-.19,.88,.22,.82,.24,mats.pants), rightLeg=limb(.19,.88,.22,.82,.24,mats.pants);
  const leftArm=limb(-.43,1.62,.2,.72,.22,shirt), rightArm=limb(.43,1.62,.2,.72,.22,shirt);
  box(.2,.2,.24,mats.skin,0,-.72,0,leftArm); box(.2,.2,.24,mats.skin,0,-.72,0,rightArm);
  g.userData={legs:[leftLeg,rightLeg],arms:[leftArm,rightArm],torso,head}; return g;
}
const player = makePerson(0, 4, 0x287f82);
player.rotation.y = Math.PI;

// Original low-poly arcade equipment props (non-functional visual models).
const gearNames = ['ПИСТОЛЕТ', 'ДРОБОВИК', 'АВТОМАТ', 'ВИНТОВКА', 'ДЛИННЫЙ КЛИНОК'];
const gearColors = [0x9db0b5, 0x87989c, 0x6f858b, 0x9aa9ad, 0x65d9ce];
const gear = new THREE.Group();
camera.add(gear);
gear.position.set(.42, -.34, -.72);
gear.rotation.set(-.04, -.12, -.04);
const gearDark = mat(0x26343b), gearMetal = mat(0x87999e), gearAccent = mat(0x65d9ce);
function propBox(w,h,d,m,x,y,z){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); gear.add(o); return o; }
const propParts = [];
// Five distinct, deliberately simplified game silhouettes. No moving mechanisms or real-world specifications.
const base = propBox(.15,.14,.5,gearDark,0,0,0); propParts.push(base);
const top = propBox(.11,.055,.32,gearMetal,0,.1,-.04); propParts.push(top);
const grip = propBox(.12,.22,.14,gearDark,0,-.16,.13); propParts.push(grip);
const muzzle = propBox(.09,.09,.16,gearMetal,0,.015,-.31); propParts.push(muzzle);
const accent = propBox(.07,.07,.07,gearAccent,0,.02,.08); propParts.push(accent);
const blade = propBox(.055,.055,.62,gearMetal,0,.015,-.12); propParts.push(blade);
const gearBarrel = new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.34,8), gearMetal); gearBarrel.rotation.x=Math.PI/2; gearBarrel.position.set(0,.015,-.39); gear.add(gearBarrel);
const gearMagazine = propBox(.11,.25,.16,gearDark,0,-.19,-.02);
const gearStock = propBox(.16,.12,.25,mat(0x34464b),0,-.015,.34);
const gearScope = new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.22,8),gearDark); gearScope.rotation.x=Math.PI/2; gearScope.position.set(0,.15,-.04); gear.add(gearScope);
const gearBladeTip = new THREE.Mesh(new THREE.ConeGeometry(.075,.3,4),gearMetal); gearBladeTip.rotation.x=-Math.PI/2; gearBladeTip.position.set(0,.015,-.57); gear.add(gearBladeTip);
const sleeveL = propBox(.14,.16,.42,mat(0x287f82),-.22,-.18,.18); sleeveL.rotation.z=-.35;
const sleeveR = propBox(.14,.16,.42,mat(0x287f82),.2,-.2,.22); sleeveR.rotation.z=.3;
const handL = propBox(.13,.11,.14,mats.skin,-.17,-.09,-.02);
const handR = propBox(.13,.11,.14,mats.skin,.15,-.1,.02);
let selectedGear = 2, wheelOpen = false, equipTime = 0, walkPhase = 0;
let yaw = 0, pitch = -.12, locked = false, inCar = false, velocity = 0, carYaw = 0;
let crouched = false, verticalVelocity = 0, onGround = true, jumpBlend = 0;
const wheel = document.getElementById('weapon-wheel');
function updateGear() {
  propParts.forEach(p => { p.visible = false; });
  const show = (...ids) => ids.forEach(i => propParts[i].visible = true);
  if (selectedGear === 0) { show(0,2,3,4); base.scale.set(.8,.85,.78); grip.scale.set(.9,1,.9); }
  if (selectedGear === 1) { show(0,1,2,3); base.scale.set(1.05,1,1.3); top.scale.set(1.1,1,1.35); }
  if (selectedGear === 2) { show(0,1,2,3,4); base.scale.set(1,1,1.45); top.scale.set(1,1,1.35); }
  if (selectedGear === 3) { show(0,1,3,4); base.scale.set(.8,.9,1.8); top.scale.set(.85,1,1.8); }
  if (selectedGear === 4) { show(2,5,4); blade.scale.set(1,1,1.4); }
  gearBarrel.visible = selectedGear !== 4;
  gearMagazine.visible = selectedGear === 1 || selectedGear === 2;
  gearStock.visible = selectedGear === 1 || selectedGear === 2 || selectedGear === 3;
  gearScope.visible = selectedGear === 3;
  gearBladeTip.visible = selectedGear === 4;
  sleeveL.visible = selectedGear !== 4; sleeveR.visible = selectedGear !== 4;
  handL.visible = selectedGear !== 4; handR.visible = selectedGear !== 4;
  document.getElementById('gear-name').textContent = gearNames[selectedGear];
  document.querySelectorAll('.wheel-slot').forEach((el,i)=>el.classList.toggle('selected',i===selectedGear));
  gear.visible = !inCar;
  equipTime = .28;
}
function setWheel(open) {
  wheelOpen = open;
  wheel.classList.toggle('visible',open);
  if (open && document.pointerLockElement) document.exitPointerLock();
}
function chooseGear(index) {
  selectedGear = (index + gearNames.length) % gearNames.length;
  updateGear();
}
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
  if (e.code === 'KeyE' && !e.repeat) toggleCar();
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
  ctx.fillStyle = '#66f0df';
  ctx.beginPath(); ctx.arc(80 + pos.x * .3, 80 + pos.z * .3, 4, 0, Math.PI * 2); ctx.fill();
}
updateMap();

const clock = new THREE.Clock();
let mapTimer = 0, hudTimer = 0;
const moveDir = new THREE.Vector3();
const sideDir = new THREE.Vector3();
const cameraFocus = new THREE.Vector3();
const desiredCamera = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  const target = inCar ? car : player;
  const moving = inCar ? Math.abs(velocity) > .25 : (keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
  const movingKeys = !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD);
  const running = movingKeys && keys.ShiftLeft && !crouched;
  if (movingKeys && !inCar) walkPhase += dt * (running ? 15 : crouched ? 5 : 9);
  const swing = movingKeys && !inCar ? Math.sin(walkPhase) : 0;
  const legSwing = running ? .72 : .48;
  player.userData.legs[0].rotation.x = crouched ? -.85 : swing * legSwing - jumpBlend * .5;
  player.userData.legs[1].rotation.x = crouched ? -.85 : -swing * legSwing - jumpBlend * .5;
  player.userData.arms[0].rotation.x = crouched ? -.55 : -swing * .32 - jumpBlend * .4;
  player.userData.arms[1].rotation.x = crouched ? -.55 : swing * .32 - jumpBlend * .4;
  player.userData.torso.position.y = crouched ? 1.05 : 1.28;
  player.userData.head.position.y = crouched ? 1.58 : 1.92;
  player.userData.legs[0].position.y = crouched ? .72 : .88;
  player.userData.legs[1].position.y = crouched ? .72 : .88;
  player.userData.arms[0].position.y = crouched ? 1.28 : 1.62;
  player.userData.arms[1].position.y = crouched ? 1.28 : 1.62;
  if (!inCar && !onGround) { verticalVelocity -= 18 * dt; player.position.y += verticalVelocity * dt; if (player.position.y <= 0) { player.position.y = 0; verticalVelocity = 0; onGround = true; } }
  jumpBlend = THREE.MathUtils.clamp(Math.abs(verticalVelocity) / 7.2, 0, 1);
  if (equipTime > 0) equipTime = Math.max(0, equipTime - dt);
  const equipProgress = 1 - equipTime / .28;
  const equipDip = equipTime > 0 ? Math.sin(equipProgress * Math.PI) * .2 : 0;
  const bob = movingKeys && !inCar ? Math.sin(walkPhase * 2) * (running ? .035 : crouched ? .008 : .018) : Math.sin(clock.elapsedTime * 1.5) * .006;
  gear.position.y = -.34 + bob - equipDip - jumpBlend * .045;
  gear.position.x = .42 + (running ? Math.sin(walkPhase) * .018 : 0);
  gear.rotation.x = -.04 + (movingKeys && !inCar ? Math.sin(walkPhase) * .035 : 0) + jumpBlend * .06;
  gear.rotation.z = (running ? Math.sin(walkPhase) * .025 : 0) + (equipTime > 0 ? Math.sin(equipProgress * Math.PI) * .12 : 0);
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
    if (f || s) player.rotation.y = Math.atan2(moveDir.x * f + sideDir.x * s, moveDir.z * f + sideDir.z * s);
  }

  const camYaw = inCar ? carYaw : yaw;
  cameraFocus.copy(target.position);
  cameraFocus.y += inCar ? 1.2 : (crouched ? 1.05 : 1.55);
  const distance = inCar ? 8 : 6;
  desiredCamera.set(-Math.sin(camYaw) * distance, inCar ? 3.5 : 2.4, -Math.cos(camYaw) * distance);
  desiredCamera.add(cameraFocus);
  desiredCamera.y += pitch * (inCar ? 3 : 5);
  camera.position.lerp(desiredCamera, 1 - Math.pow(.001, dt));
  camera.lookAt(cameraFocus);
  if (wheelOpen) camera.position.y += 0;

  mapTimer += dt;
  if (mapTimer > .5) { updateMap(); mapTimer = 0; }
  hudTimer += dt;
  if (hudTimer > .25) {
    document.getElementById('mode').textContent = inCar ? 'ЗА РУЛЁМ' : 'ПЕШКОМ';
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
