import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas=document.querySelector('#world');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x07101f);
scene.fog=new THREE.FogExp2(0x07101f,.022);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,250);
camera.position.set(0,1.68,7);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.1;

scene.add(new THREE.HemisphereLight(0xb8e5ff,0x101629,2.1));
const keyLight=new THREE.DirectionalLight(0xffdfad,2.2);keyLight.position.set(-7,12,8);keyLight.castShadow=true;scene.add(keyLight);
const rimLight=new THREE.PointLight(0x48bfff,32,28);rimLight.position.set(5,5,-5);scene.add(rimLight);
const floor=new THREE.Mesh(new THREE.CircleGeometry(36,96),new THREE.MeshStandardMaterial({color:0x0b1b30,metalness:.42,roughness:.62}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(70,70,0x2b7396,0x18334c);grid.position.y=.005;scene.add(grid);
function box(w,h,d,color,x,y,z,material={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,...material}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
function torus(radius,tube,color,x,y,z){const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,12,72),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,metalness:.55,roughness:.28}));m.position.set(x,y,z);scene.add(m);return m}
// A calm circular home base and a visible return portal.
const platform=new THREE.Mesh(new THREE.CylinderGeometry(5.8,6.2,.28,80),new THREE.MeshStandardMaterial({color:0x132b46,metalness:.7,roughness:.35}));platform.position.set(0,.12,0);platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
torus(5.25,.055,0x55c8ed,0,.29,0);torus(4.7,.018,0xd8b66e,0,.30,0);
for(let i=0;i<16;i++){const a=i*Math.PI/8;const p=box(.13,.55,.13,0x244c70,Math.cos(a)*5.35,.55,Math.sin(a)*5.35,{metalness:.6,roughness:.35});p.rotation.y=-a;}
const portalGroup=new THREE.Group();portalGroup.position.set(0,2.1,-10);scene.add(portalGroup);
const portalRing=new THREE.Mesh(new THREE.TorusGeometry(2.15,.12,18,80),new THREE.MeshStandardMaterial({color:0x7bdfff,emissive:0x2aa9e9,emissiveIntensity:1.2,metalness:.45,roughness:.25}));portalGroup.add(portalRing);
const portalInner=new THREE.Mesh(new THREE.CircleGeometry(2.03,64),new THREE.MeshBasicMaterial({color:0x173d66,transparent:true,opacity:.58,side:THREE.DoubleSide}));portalGroup.add(portalInner);
for(let y=-2;y<=2;y+=1){const s=new THREE.Mesh(new THREE.BoxGeometry(5,.035,.035),new THREE.MeshBasicMaterial({color:0x6acff5,transparent:true,opacity:.4}));s.position.y=y;portalGroup.add(s);}
box(5,.28,.7,0x19334d,0,0,-12);
const pillars=[-3.2,3.2];for(const x of pillars){box(.35,4,.4,0x254b69,x,2,-10,{metalness:.65});torus(.35,.045,0xd8b66e,x,4.15,-10);}
for(let i=0;i<24;i++){const a=i*Math.PI*2/24;const star=new THREE.Mesh(new THREE.SphereGeometry(.025+Math.random()*.035,8,8),new THREE.MeshBasicMaterial({color:i%3?0x8bdfff:0xffd88a}));star.position.set(Math.cos(a)*(12+Math.random()*15),2+Math.random()*9,Math.sin(a)*(12+Math.random()*15));scene.add(star);}

// Stylized robot companion. It is intentionally a prototype model made from primitives.
const arash=new THREE.Group();scene.add(arash);
const cyan=new THREE.MeshStandardMaterial({color:0x1b4262,metalness:.72,roughness:.27});
const gold=new THREE.MeshStandardMaterial({color:0xd9b66e,metalness:.65,roughness:.3});
const dark=new THREE.MeshStandardMaterial({color:0x081525,metalness:.35,roughness:.28});
const eyeMat=new THREE.MeshStandardMaterial({color:0x9cecff,emissive:0x4bcfff,emissiveIntensity:2});
function part(parent,geometry,mat,x,y,z){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
part(arash,new THREE.CapsuleGeometry(.48,.85,6,12),cyan,0,1.15,0);
part(arash,new THREE.SphereGeometry(.48,24,18),cyan,0,2.15,0);
part(arash,new THREE.BoxGeometry(.58,.12,.16),dark,0,1.55,.42);
part(arash,new THREE.SphereGeometry(.075,16,12),eyeMat,-.18,2.18,.405);
part(arash,new THREE.SphereGeometry(.075,16,12),eyeMat,.18,2.18,.405);
part(arash,new THREE.TorusGeometry(.22,.035,8,24),gold,0,2.62,0).rotation.x=Math.PI/2;
part(arash,new THREE.CylinderGeometry(.06,.08,.72,10),gold,-.58,1.18,0).rotation.z=-.2;
part(arash,new THREE.CylinderGeometry(.06,.08,.72,10),gold,.58,1.18,0).rotation.z=.2;
part(arash,new THREE.CylinderGeometry(.11,.14,.5,10),cyan,-.22,.2,0);
part(arash,new THREE.CylinderGeometry(.11,.14,.5,10),cyan,.22,.2,0);
const chest=part(arash,new THREE.SphereGeometry(.16,16,12),eyeMat,0,1.3,.46);
const arashShadow=new THREE.Mesh(new THREE.CircleGeometry(.65,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3}));arashShadow.rotation.x=-Math.PI/2;arashShadow.position.y=.025;arash.add(arashShadow);
arash.position.set(1.35,0,1.3);

// Player is represented by the first-person camera; no body is rendered.
const player={x:0,z:3.5,yaw:0};
let lookPitch=0,dragging=false,lastPointerX=0,lastPointerY=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastPointerX=e.clientX;lastPointerY=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
canvas.addEventListener('pointerup',()=>{dragging=false;});
canvas.addEventListener('pointercancel',()=>{dragging=false;});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastPointerX,dy=e.clientY-lastPointerY;lastPointerX=e.clientX;lastPointerY=e.clientY;player.yaw-=dx*.004;lookPitch=THREE.MathUtils.clamp(lookPitch-dy*.003,-.65,.65);});
const keys=new Set();
const playerHeld=new Set(),companionHeld=new Set();
let mode='auto',wander=false;
const statusEl=document.querySelector('#companionStatus');
const descEl=document.querySelector('#modeDescription');
const modeButton=document.querySelector('#modeButton');
const companionControls=document.querySelector('#companionControls');
function updateMode(){modeButton.textContent=mode==='auto'?'حالت آرش: مستقل':'حالت آرش: کنترل دستی';companionControls.style.opacity=mode==='auto'?'.42':'1';descEl.textContent=mode==='auto'?'آرش می‌تواند در لابی حرکت و گشت کند؛ مأموریت‌های بیرونی هنوز متصل نیستند.':'حرکت آرش با دکمه‌های کنترل دستی انجام می‌شود.';statusEl.textContent=mode==='auto'?'آرش در حالت مستقل است':'کنترل مستقیم آرش فعال است';}
modeButton.addEventListener('click',()=>{mode=mode==='auto'?'manual':'auto';wander=false;updateMode();});
document.querySelector('#wanderButton').addEventListener('click',()=>{mode='auto';wander=true;updateMode();statusEl.textContent='آرش در حال گشت در لابی است';});
document.querySelector('#returnButton').addEventListener('click',()=>{mode='auto';wander=false;arash.position.set(player.x+Math.cos(player.yaw)*1.35-Math.sin(player.yaw)*2.2,0,player.z+Math.sin(player.yaw)*1.35+Math.cos(player.yaw)*2.2);updateMode();statusEl.textContent='آرش کنار تو برگشت';});
function bindPad(id,set){const root=document.getElementById(id);root.querySelectorAll('button').forEach(btn=>{const key=btn.dataset.move;const down=e=>{e.preventDefault();set.add(key);};const up=e=>{e.preventDefault();set.delete(key);};btn.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,up));});}
bindPad('playerPad',playerHeld);bindPad('companionPad',companionHeld);
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();playerHeld.clear();companionHeld.clear();});
function pressed(set,word){return set.has(word);}
function moveVector(set,isKeyboard=false){let f=0,s=0;if(isKeyboard){if(set.has('w')||set.has('arrowup'))f+=1;if(set.has('s')||set.has('arrowdown'))f-=1;if(set.has('a')||set.has('arrowleft'))s-=1;if(set.has('d')||set.has('arrowright'))s+=1;}else{if(pressed(set,'forward'))f+=1;if(pressed(set,'back'))f-=1;if(pressed(set,'left'))s-=1;if(pressed(set,'right'))s+=1;}const v=new THREE.Vector2(s,f);if(v.length()>1)v.normalize();return v;}
function clampWorld(o){o.x=THREE.MathUtils.clamp(o.x,-17,17);o.z=THREE.MathUtils.clamp(o.z,-18,18);}
const clock=new THREE.Clock();
let elapsed=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
 const pMove=moveVector(keys,true);const padMove=moveVector(playerHeld);pMove.add(padMove);if(pMove.length()>1)pMove.normalize();
 const forward=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));const right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
 player.x+=(right.x*pMove.x+forward.x*pMove.y)*dt*4.3;player.z+=(right.z*pMove.x+forward.z*pMove.y)*dt*4.3;clampWorld(player);
 camera.position.set(player.x,1.68,player.z);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=lookPitch;
 const desired=new THREE.Vector3(player.x+right.x*1.35+forward.x*2.2,0,player.z+right.z*1.35+forward.z*2.2);
 if(mode==='manual'){const m=moveVector(companionHeld);const fwd=new THREE.Vector3(-Math.sin(arash.rotation.y),0,-Math.cos(arash.rotation.y));const rgt=new THREE.Vector3(Math.cos(arash.rotation.y),0,-Math.sin(arash.rotation.y));arash.position.x+=(rgt.x*m.x+fwd.x*m.y)*dt*3.2;arash.position.z+=(rgt.z*m.x+fwd.z*m.y)*dt*3.2;clampWorld(arash.position);if(m.lengthSq()>.01)arash.rotation.y=Math.atan2(-m.x,-m.y);}
 else if(wander){const t=elapsed*.22;const target=new THREE.Vector3(Math.cos(t)*5,0,Math.sin(t)*5-1);const delta=target.clone().sub(arash.position);if(delta.length()>.25){delta.normalize();arash.position.addScaledVector(delta,dt*1.45);arash.rotation.y=Math.atan2(-delta.x,-delta.z);}else if(elapsed%28>23)wander=false;}
 else{const delta=desired.clone().sub(arash.position);if(delta.length()>.55){delta.normalize();arash.position.addScaledVector(delta,dt*3.1);arash.rotation.y=Math.atan2(-delta.x,-delta.z);}else if(delta.lengthSq()>.01){arash.rotation.y+=(Math.atan2(-delta.x,-delta.z)-arash.rotation.y)*dt*2;}}
 arash.position.y=Math.sin(elapsed*2.5)*.045;arash.children[4].rotation.z=Math.sin(elapsed*3)*.08;chest.material.emissiveIntensity=1.5+Math.sin(elapsed*2)*.5;
 portalRing.rotation.z=Math.sin(elapsed*.35)*.035;portalInner.material.opacity=.48+Math.sin(elapsed*1.4)*.1;
 renderer.render(scene,camera);
}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});
const connectionDot=document.querySelector('#connectionDot'),connectionText=document.querySelector('#connectionText'),notice=document.querySelector('#worldNotice');
function connectionState(){const online=navigator.onLine;connectionDot.style.background=online?'#6de0ad':'#ffb36b';connectionDot.style.boxShadow=online?'0 0 12px #6de0ad':'0 0 12px #ffb36b';connectionText.textContent=online?'مرورگر آنلاین است':'اتصال اینترنت قطع است';notice.textContent=online?'این نسخه هنوز به سرور ابری متصل نیست؛ وضعیت سه‌بعدی در همین صفحه اجرا می‌شود.':'اینترنت قطع شده؛ محیط محلی تا وقتی صفحه باز است می‌تواند نمایش داده شود.';}
window.addEventListener('online',connectionState);window.addEventListener('offline',connectionState);connectionState();updateMode();
