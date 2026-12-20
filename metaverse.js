import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const canvas=document.querySelector('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x07101f);scene.fog=new THREE.Fog(0x07101f,18,48);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,80);camera.position.set(0,1.65,7.2);
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;
scene.add(new THREE.HemisphereLight(0xb9e5ff,0x101629,2.1));
const light=new THREE.DirectionalLight(0xffdfad,1.4);light.position.set(-5,9,6);scene.add(light);
const floor=new THREE.Mesh(new THREE.CircleGeometry(24,40),new THREE.MeshStandardMaterial({color:0x0b1b30,metalness:.3,roughness:.7}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;scene.add(floor);
const grid=new THREE.GridHelper(34,24,0x286080,0x142c42);grid.position.y=.01;scene.add(grid);
const mat=(color,metalness=.35,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const gold=mat(0xd8b66e,.65,.32),blue=mat(0x1b4262,.65,.3);
function add(mesh,x,y,z,parent=scene){mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
const platform=add(new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.5,.25,40),mat(0x132b46,.65,.42)),0,.12,-1);
add(new THREE.Mesh(new THREE.TorusGeometry(4.9,.055,8,48),new THREE.MeshStandardMaterial({color:0x55c8ed,emissive:0x1a779c,emissiveIntensity:.55})),0,.28,-1);
const portal=new THREE.Group();portal.position.set(0,2.15,-9);scene.add(portal);
add(new THREE.Mesh(new THREE.TorusGeometry(2,.1,10,48),new THREE.MeshStandardMaterial({color:0x7bdfff,emissive:0x2aa9e9,emissiveIntensity:.8})),0,0,0,portal);
add(new THREE.Mesh(new THREE.CircleGeometry(1.9,40),new THREE.MeshBasicMaterial({color:0x173d66,transparent:true,opacity:.48,side:THREE.DoubleSide})),0,0,-.02,portal);
for(const x of [-3,3]){add(new THREE.Mesh(new THREE.BoxGeometry(.32,4,.38),blue),x,2,-9);add(new THREE.Mesh(new THREE.TorusGeometry(.3,.04,8,20),gold),x,4,-9);}
const stars=new THREE.Group();scene.add(stars);for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),new THREE.MeshBasicMaterial({color:i%3?0x8bdfff:0xffd88a}));m.position.set(Math.sin(i*8.2)*13,2+(i%5)*1.3,-4-(i%7)*3);stars.add(m);}
const arash=new THREE.Group();scene.add(arash);
function part(geo,material,x,y,z){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);arash.add(m);return m;}
part(new THREE.CapsuleGeometry(.4,.65,4,8),blue,0,1.05,0);
part(new THREE.SphereGeometry(.4,14,10),blue,0,1.9,0);
const eyes=mat(0x9cecff,.1,.2);eyes.emissive=new THREE.Color(0x4bcfff);eyes.emissiveIntensity=1.6;
part(new THREE.SphereGeometry(.065,8,6),eyes,-.15,1.94,.34);part(new THREE.SphereGeometry(.065,8,6),eyes,.15,1.94,.34);
part(new THREE.BoxGeometry(.46,.09,.13),mat(0x081525),0,1.38,.35);
part(new THREE.CylinderGeometry(.055,.07,.55,7),gold,-.48,1.05,0).rotation.z=-.22;part(new THREE.CylinderGeometry(.055,.07,.55,7),gold,.48,1.05,0).rotation.z=.22;
part(new THREE.CylinderGeometry(.1,.12,.38,8),blue,-.19,.25,0);part(new THREE.CylinderGeometry(.1,.12,.38,8),blue,.19,.25,0);
arash.position.set(1.55,0,3.8);
const player={yaw:0};let drag=false,lastX=0;
canvas.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('pointermove',e=>{if(drag){player.yaw-=(e.clientX-lastX)*.004;lastX=e.clientX;}});
const status=document.querySelector('#companionStatus'),desc=document.querySelector('#modeDescription');
let recalled=false,strollUntil=0,elapsed=0;
document.querySelector('#returnButton').addEventListener('click',()=>{recalled=true;strollUntil=0;status.textContent='آرش نزدیک توست';});
document.querySelector('#wanderButton').addEventListener('click',()=>{recalled=false;strollUntil=performance.now()+7000;status.textContent='آرش کمی در لابی قدم می‌زند؛ نزدیک تو می‌ماند';});
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;
 camera.rotation.order='YXZ';camera.rotation.y=player.yaw;
 const side=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));const front=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 let target=new THREE.Vector3(camera.position.x+side.x*1.65+front.x*1.7,0,camera.position.z+side.z*1.65+front.z*1.7);
 if(!recalled&&performance.now()<strollUntil){const a=elapsed*.8;target.add(new THREE.Vector3(Math.cos(a)*1.1,0,Math.sin(a)*1.1));}
 const delta=target.sub(arash.position);const distance=delta.length();if(distance>.12){delta.normalize();arash.position.addScaledVector(delta,Math.min(distance,dt*(distance>3?3.5:1.8)));arash.rotation.y=Math.atan2(-delta.x,-delta.z);}
 arash.position.y=Math.sin(elapsed*2)*.025;portal.rotation.z=Math.sin(elapsed*.25)*.025;
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));});
const dot=document.querySelector('#connectionDot'),txt=document.querySelector('#connectionText'),notice=document.querySelector('#worldNotice');
function connection(){dot.style.background=navigator.onLine?'#6de0ad':'#ffb36b';txt.textContent=navigator.onLine?'آماده':'بدون اینترنت';notice.textContent='محیط محلی؛ هنوز به سرور ابری متصل نیست.';}
addEventListener('online',connection);addEventListener('offline',connection);connection();
desc.textContent='آرش مستقل است و در محدوده نزدیک تو می‌ماند.';
