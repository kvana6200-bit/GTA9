import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc4cf);
scene.fog = new THREE.Fog(0x9bc4cf, 90, 330);
const camera = new THREE.PerspectiveCamera(72, innerWidth/innerHeight, .1, 500);
const renderer = new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.shadowMap.enabled=false; renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff,0x59604b,2.1));
const sun = new THREE.DirectionalLight(0xffedcf,2.2); sun.position.set(-80,120,60); scene.add(sun);
const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const mats={road:mat(0x30383b),side:mat(0x858b85),grass:mat(0x657d58),white:mat(0xe4e1d5),yellow:mat(0xd7b34d),glass:mat(0x31535b),dark:mat(0x20292c),skin:mat(0xc58c67),shirt:mat(0x2d7777),pants:mat(0x343b50)};
function box(w,h,d,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
const ground=box(500,.2,500,mats.grass,0,-.16,0);
const roadLines=[];
for(let i=-4;i<=4;i++){
  box(13,.08,500,mats.road,i*48,.0,0);
  box(500,.08,13,mats.road,0,.005,i*48);
  for(let z=-230;z<240;z+=18) box(.22,.035,5.5,mats.yellow,i*48,.06,z);
  for(let x=-230;x<240;x+=18) box(5.5,.035,.22,mats.yellow,x,.06,i*48);
}
for(let x=-216;x<=216;x+=48) for(let z=-216;z<=216;z+=48){
  box(30,.35,30,mats.side,x,.12,z);
  const height=12+Math.random()*34, width=13+Math.random()*8, depth=13+Math.random()*8;
  const colors=[0xb8aa91,0x9babb0,0xc0bcae,0x8c9b9b,0xb7a18f];
  const building=box(width,height,depth,mat(colors[Math.floor(Math.random()*colors.length)]),x,.3+height/2,z);
  box(width+.3,.5,depth+.3,mats.dark,x,.3+height,z);
  for(let yy=3;yy<height-2;yy+=3.2) for(let xx=-width/2+1.5;xx<width/2-1;xx+=3){
    box(1.2,1.4,.08,mats.glass,x+xx,yy,z+depth/2+.05);
    box(1.2,1.4,.08,mats.glass,x+xx,yy,z-depth/2-.05);
  }
  // street trees
  for(let t=0;t<3;t++){const tx=x-12+t*12,tz=z-12;box(.5,3,.5,mat(0x604a31),tx,1.5,tz);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,0),mat(0x47724d));crown.position.set(tx,4,tz);scene.add(crown);}
}
function makePerson(x,z,color=0x2d7777){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const torso=box(.65,.9,.36,mat(color),0,1.25,0,g);
 box(.4,.42,.4,mats.skin,0,1.95,0,g);
 box(.2,.8,.22,mats.pants,-.19,.42,0,g);box(.2,.8,.22,mats.pants,.19,.42,0,g);
 box(.18,.75,.2,mat(color),-.43,1.25,0,g);box(.18,.75,.2,mat(color),.43,1.25,0,g);
 return {group:g,torso};
}
const player=makePerson(0,4,0x287f82); player.group.rotation.y=Math.PI;
let yaw=0,pitch=-.12,locked=false,vehicle=null,velocity=0,carYaw=0;
const car=new THREE.Group();scene.add(car);car.position.set(4,0,0);
box(2.1,.65,4.2,mat(0x2e596a),0,.7,0,car);box(1.65,.85,1.9,mat(0x263e48),0,1.35,-.25,car);box(1.75,.12,1.3,mat(0x9ac4c8),0,1.8,-.25,car);
for(const x of [-1.08,1.08])for(const z of [-1.35,1.35]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.22,10),mats.dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.43,z);car.add(wheel);}
for(const x of [-.7,.7]){box(.35,.18,.08,mat(0xf8e8ad),x,.78,2.13,car);box(.35,.18,.08,mat(0x9c3030),x,.78,-2.13,car);}
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')toggleCar();});addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{renderer.domElement.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=Math.max(-.8,Math.min(.45,pitch));});
function toast(t){const el=document.getElementById('toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1500);}
function toggleCar(){if(vehicle){vehicle=false;player.group.visible=true;player.group.position.copy(car.position).add(new THREE.Vector3(2.5,0,0));toast('Вы вышли из машины');}else if(player.group.position.distanceTo(car.position)<4){vehicle=true;player.group.visible=false;toast('Вы за рулём');}else toast('Подойдите ближе к машине');}
function updateMap(){const c=document.getElementById('mapcanvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,160,160);ctx.fillStyle='#182a2b';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#647c79';ctx.lineWidth=7;for(let i=0;i<9;i++){let p=12+i*18;ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,160);ctx.stroke();ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(160,p);ctx.stroke();}const p=vehicle?car.position:player.group.position;ctx.fillStyle='#66f0df';ctx.beginPath();ctx.arc(80+p.x*.3,80+p.z*.3,4,0,Math.PI*2);ctx.fill();}
const clock=new THREE.Clock();let mapTimer=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 const target=vehicle?car:player.group;
 if(vehicle){const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0);velocity+=forward*16*dt;velocity*=Math.pow(.985,dt*60);if(keys.Space)velocity*=Math.pow(.90,dt*60);velocity=THREE.MathUtils.clamp(velocity,-10,28);carYaw+=((keys.KeyA?1:0)-(keys.KeyD?1:0))*dt*1.65*(Math.abs(velocity)/12);car.rotation.y=carYaw;car.position.x+=Math.sin(carYaw)*velocity*dt;car.position.z+=Math.cos(carYaw)*velocity*dt;}
 else {let f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);const speed=keys.ShiftLeft?10:6;const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const side=new THREE.Vector3(dir.z,0,-dir.x);player.group.position.addScaledVector(dir,f*speed*dt);player.group.position.addScaledVector(side,s*speed*dt);if(f||s)player.group.rotation.y=Math.atan2(dir.x*f+side.x*s,dir.z*f+side.z*s);}
 const camYaw=vehicle?carYaw:yaw;const focus=target.position.clone().add(new THREE.Vector3(0,vehicle?1.2:1.55,0));
 const dist=vehicle?8:6;const desired=focus.clone().add(new THREE.Vector3(-Math.sin(camYaw)*dist,vehicle?3.5:2.4,-Math.cos(camYaw)*dist));
 if(!vehicle){desired.y+=pitch*5;}else desired.y+=pitch*3;
 camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(focus);
 mapTimer+=dt;if(mapTimer>.2){updateMap();mapTimer=0;}
 document.getElementById('mode').textContent=vehicle?'ЗА РУЛЁМ':'ПЕШКОМ';
 renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
document.getElementById('loading').style.opacity='0';setTimeout(()=>document.getElementById('loading').remove(),600);
animate();
