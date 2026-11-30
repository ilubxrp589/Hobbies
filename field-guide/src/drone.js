/* DJI Mini 5 Pro tab: a 3D teardown of the drone, plus guided shots flown over a small city and a mountain valley.
   It starts the first time #drone opens, so a phone that never visits the tab never pays for a second 3D view.
   Texts live in drone-data.js (window.DRONE_DATA). 1 unit = 10 mm on the drone; 1 unit = 1 m in the shot worlds. */
(function(){
'use strict';
const V2=THREE.Vector2, V3=THREE.Vector3;
const $=s=>document.querySelector(s);
const ease=x=>{x=Math.min(1,Math.max(0,x));return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const DEG=Math.PI/180;
let api=null;
window.DroneTab={ start(){ if(!api){ try{ api=init(); }catch(e){ console.error(e); const f=$('#dFail'); if(f) f.hidden=false; api={route(){}}; } } api.route(); } };
const onDrone=()=>document.documentElement.classList.contains('on-drone');

/* ---------- small helpers ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
function std(c,r,m,x){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m,side:THREE.DoubleSide},x||{}));}
function mesh(g,m,p,r){const o=new THREE.Mesh(g,m);if(p)o.position.set(p[0],p[1],p[2]);if(r)o.rotation.set(r[0],r[1],r[2]);return o;}
function grp(){const g=new THREE.Group();for(const k of arguments)g.add(k);return g;}
function at(o,p){o.position.set(p[0],p[1],p[2]);return o;}
function box(w,h,d){return new THREE.BoxGeometry(w,h,d);}
function cylY(r,h,s){return new THREE.CylinderGeometry(r,r,h,s||36);}
function cylZ(r,h,s){const g=new THREE.CylinderGeometry(r,r,h,s||36);g.rotateX(Math.PI/2);return g;}
function cylX(r,h,s){const g=new THREE.CylinderGeometry(r,r,h,s||36);g.rotateZ(Math.PI/2);return g;}
function tubeY(rIn,rOut,h,s){const p=[new V2(rIn,-h/2),new V2(rOut,-h/2),new V2(rOut,h/2),new V2(rIn,h/2),new V2(rIn,-h/2)];return new THREE.LatheGeometry(p,s||48);}
function tubeZ(rIn,rOut,h,s){const g=tubeY(rIn,rOut,h,s);g.rotateX(Math.PI/2);return g;}
function roundedRect(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
// rounded slab: rounded rectangle w×h in XY, d deep along Z, soft edges
function plate(w,h,d,r,bev){const b=bev==null?0.06:bev;const g=new THREE.ExtrudeGeometry(roundedRect(w-2*b,h-2*b,Math.max(0.01,r-b)),{depth:Math.max(0.01,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:18});g.translate(0,0,-(d-2*b)/2);return g;}
function elementGeom(R,t,b1,b2){const n=14,p=[];for(let i=0;i<=n;i++){const r=R*i/n;p.push(new V2(r,t/2+b1*(1-(r/R)*(r/R))));}for(let i=n;i>=0;i--){const r=R*i/n;p.push(new V2(r,-t/2-b2*(1-(r/R)*(r/R))));}const g=new THREE.LatheGeometry(p,48);g.rotateX(Math.PI/2);return g;}
// seeded random + smooth value noise for the worlds
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function hash2(ix,iy){let h=(Math.imul(ix,374761393)+Math.imul(iy,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash2(ix,iy),b=hash2(ix+1,iy),c=hash2(ix,iy+1),d=hash2(ix+1,iy+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,o){let s=0,a=0.5,f=1;for(let i=0;i<o;i++){s+=a*vnoise(x*f+i*17.3,y*f-i*9.1);f*=2;a*=0.5;}return s;}

function init(){
const D=window.DRONE_DATA||{parts:{},tour:[],shots:[],preflight:[]};
const canvas=$('#dgl'), stage=$('#dview');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<840?1.5:2));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;   // only the drone-camera inset renders straight to screen; the main view tone-maps in its last pass
const scene=new THREE.Scene();
const studioBg=canvasTex(1024,512,(x,w,h)=>{const g=x.createRadialGradient(w*0.45,h*0.4,0,w*0.5,h*0.5,w*0.6);g.addColorStop(0,'#2b2f37');g.addColorStop(0.5,'#17191d');g.addColorStop(1,'#0b0c0e');x.fillStyle=g;x.fillRect(0,0,w,h);});
scene.background=studioBg;
let studioEnv=null;
try{ const pm=new THREE.PMREMGenerator(renderer), env=new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(24,14,24),new THREE.MeshBasicMaterial({color:0x2e3036,side:THREE.BackSide})));
  const fp=new THREE.Mesh(new THREE.PlaneGeometry(24,24),new THREE.MeshBasicMaterial({color:0x0e0f11})); fp.rotation.x=-Math.PI/2; fp.position.y=-6.9; env.add(fp);
  [[9,3.2,2.4,[0,6.9,1]],[3.2,7,2.0,[-11.9,1,4]],[3,6,1.1,[11.9,0.5,-5]],[12,1.3,1.4,[0,1.6,-11.9]]].forEach(([w,h,I,p])=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(I,I,I),side:THREE.DoubleSide})); m.position.set(p[0],p[1],p[2]); m.lookAt(0,0,0); env.add(m); });
  studioEnv=pm.fromScene(env,0.03).texture; scene.environment=studioEnv; }catch(e){}
const HOME={pos:new V3(-34,22,40),tgt:new V3(0,-1,0.5)};
const cam=new THREE.PerspectiveCamera(34,1,0.1,6000);
cam.position.copy(HOME.pos);
const controls=new THREE.OrbitControls(cam,canvas);
controls.enableDamping=true; controls.target.copy(HOME.tgt); controls.minDistance=6; controls.maxDistance=160; controls.autoRotateSpeed=0.8;
const key=new THREE.DirectionalLight(0xfff4e6,1.6); key.position.set(-10,16,14); scene.add(key);
const rim=new THREE.DirectionalLight(0xbcd2ff,1.0); rim.position.set(12,6,-16); scene.add(rim);
const hemi=new THREE.HemisphereLight(0xffffff,0x1a1a1a,0.35); scene.add(hemi);
const studio=new THREE.Group(); scene.add(studio);
const FLOOR_Y=-13;
const floorTex=canvasTex(1024,1024,(x,w,h)=>{ const n=44; for(let i=0;i<=n;i++){ const p=Math.round(i*w/n)+0.5; x.strokeStyle=i%4===0?'rgba(255,255,255,.16)':'rgba(255,255,255,.07)'; x.lineWidth=i%4===0?2:1; x.beginPath(); x.moveTo(p,0); x.lineTo(p,h); x.moveTo(0,p); x.lineTo(w,p); x.stroke(); }
  x.globalCompositeOperation='destination-in'; const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(0.55,'rgba(0,0,0,.45)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); });
floorTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
studio.add(mesh(new THREE.PlaneGeometry(150,150),new THREE.MeshBasicMaterial({map:floorTex,transparent:true,depthWrite:false}),[0,FLOOR_Y,0],[-Math.PI/2,0,0]));
const shadowTex=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(0,0,0,.65)');g.addColorStop(0.5,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
const shadow=mesh(new THREE.PlaneGeometry(46,46),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),[0,FLOOR_Y+0.03,0],[-Math.PI/2,0,0]); studio.add(shadow);

// glow: only layer-1 things (sensor beams, radio rings, the photo's light and data, the selection outline, city lights) are bloomed, in their own pass
const GLOW=1, MAINONLY=3;   // MAINONLY: drawn in the big view but not in the drone-camera inset (flight path, the 400 ft sheet, the drone itself)
let composer=null, glowComposer=null;
const OUTPUT_FS=['uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform float exposure; varying vec2 vUv;',
  'vec3 fitRRT(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}',
  'vec3 aces(vec3 c){const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));c*=exposure/0.6;c=I*c;c=fitRRT(c);c=O*c;return clamp(c,0.0,1.0);}',
  'vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}',
  'void main(){vec3 c=texture2D(tDiffuse,vUv).rgb+texture2D(tBloom,vUv).rgb;gl_FragColor=vec4(srgb(aces(c)),1.0);}'].join('\n');
let bloomPass=null;
try{
  if(THREE.EffectComposer&&THREE.UnrealBloomPass&&THREE.ShaderPass&&THREE.RenderPass){
    const hdr=s=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:s});
    glowComposer=new THREE.EffectComposer(renderer,hdr(0)); glowComposer.renderToScreen=false;
    glowComposer.addPass(new THREE.RenderPass(scene,cam));
    bloomPass=new THREE.UnrealBloomPass(new V2(512,512),0.95,0.55,0.0);
    [bloomPass.renderTargetBright].concat(bloomPass.renderTargetsHorizontal,bloomPass.renderTargetsVertical).forEach(t=>{ t.texture.type=THREE.HalfFloatType; });
    glowComposer.addPass(bloomPass);
    composer=new THREE.EffectComposer(renderer,hdr(renderer.capabilities.isWebGL2?4:0));
    composer.addPass(new THREE.RenderPass(scene,cam));
    const out=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},tBloom:{value:null},exposure:{value:1.0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:OUTPUT_FS});
    out.uniforms.tBloom.value=glowComposer.renderTarget2.texture;
    composer.addPass(out);
  }
}catch(e){ composer=glowComposer=null; }

const rig=new THREE.Group(); scene.add(rig);      // the drone
const fx=new THREE.Group(); scene.add(fx);        // light, data and radio effects, in world space

/* ---------- materials ---------- */
const M={
  shell:()=>std(0x505359,0.42,0.22), shellDark:()=>std(0x2b2d31,0.5,0.2), rubber:()=>std(0x141416,0.9,0),
  black:()=>std(0x0d0d0f,0.6,0.1), metal:()=>std(0xa9aeb5,0.3,1), darkMetal:()=>std(0x3c3f45,0.34,0.9),
  chrome:()=>std(0xdfe2e6,0.14,1), copper:()=>std(0xc47b3c,0.32,1), gold:()=>std(0xd8ab4f,0.28,1),
  pcb:()=>std(0x1f5a3d,0.55,0.15), chip:()=>std(0x26282c,0.4,0.4), ceramic:()=>std(0xc9b48a,0.6,0.05),
  battery:()=>std(0x3a3d43,0.48,0.25), prop:()=>std(0x1b1c1f,0.72,0,{envMapIntensity:0.35}), flex:()=>std(0xd08a2c,0.5,0.3),
  white:()=>std(0xd8d6cf,0.55,0), sd:()=>std(0x2b4f9e,0.5,0.1),
  glass:()=>new THREE.MeshPhysicalMaterial({color:0xa9d8e0,roughness:0.04,metalness:0,transparent:true,opacity:0.22,clearcoat:0.3,clearcoatRoughness:0.05,envMapIntensity:0.6,
    iridescence:0.75,iridescenceIOR:1.35,iridescenceThicknessRange:[180,420],side:THREE.DoubleSide,depthWrite:false}),
  dome:()=>new THREE.MeshPhysicalMaterial({color:0x14181d,roughness:0.06,metalness:0.3,clearcoat:1,clearcoatRoughness:0.03,iridescence:0.5,iridescenceIOR:1.4,side:THREE.DoubleSide}),
  sensor:()=>new THREE.MeshPhysicalMaterial({color:0x3b2f63,roughness:0.18,metalness:0.7,iridescence:1,iridescenceIOR:1.6,side:THREE.DoubleSide}),
  led:(c)=>new THREE.MeshBasicMaterial({color:c,toneMapped:false})
};

/* ---------- part registry: a part can be several pieces (four motors are one part) ---------- */
const parts={}, pickables=[], order=[];
function addPart(id,pieces,shell){
  const p={id,objs:[],info:(D.parts&&D.parts[id])||{name:id,what:'',how:''},shell:!!shell,edges:[]};
  pieces.forEach(([parent,obj,ex])=>{
    obj.traverse(o=>{ if(o.isMesh){ o.userData.pid=id; const m=o.material; m.userData.base={op:m.opacity,tr:m.transparent,dw:m.depthWrite}; m.userData.em=m.emissive?m.emissive.clone():null; pickables.push(o);} });
    parent.add(obj);
    p.objs.push({obj,home:obj.position.clone(),ex:new V3(ex[0],ex[1],ex[2]),dyn:new V3()});
    if(shell) p.edges.push(...addEdges(obj,0xc4cad4,0.45,30));
  });
  const o0=p.objs[0].obj; o0.updateWorldMatrix(true,true);
  p.lc=o0.worldToLocal(new THREE.Box3().setFromObject(o0).getCenter(new V3()));
  parts[id]=p; order.push(id); return p;
}
function addEdges(obj,color,op,angle){
  const ms=[], mats=[]; obj.traverse(o=>{ if(o.isMesh&&!o.geometry.userData.noEdges) ms.push(o); });
  ms.forEach(o=>{ const m=new THREE.LineBasicMaterial({color,transparent:true,opacity:op,depthWrite:false}); const l=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,angle),m); l.raycast=()=>{}; o.add(l); mats.push(m); });
  return mats;
}
const SEL_MAT=new THREE.LineBasicMaterial({color:new THREE.Color(1.9,1.1,0.3),transparent:true,depthWrite:false});
let selLines=[];
function setSelOutline(id){
  selLines.forEach(l=>{ if(l.parent) l.parent.remove(l); l.geometry.dispose(); }); selLines=[];
  if(!id||!parts[id]) return;
  parts[id].objs.forEach(e=>e.obj.traverse(o=>{ if(o.isMesh&&o.userData.pid===id&&!o.userData.noOutline){ const l=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,28),SEL_MAT); l.raycast=()=>{}; l.renderOrder=5; l.layers.enable(GLOW); o.add(l); selLines.push(l); } }));
}

/* ---------- build the drone ---------- */
// body outline seen from above, nose (+z) to tail, right side only; mirrored for the left
function outline(half){ const pts=half.concat(half.slice(1,-1).reverse().map(p=>[-p[0],p[1]]));
  const c=new THREE.CatmullRomCurve3(pts.map(p=>new V3(p[0],-p[1],0)),true,'centripetal'); return new THREE.Shape(c.getPoints(150).map(p=>new V2(p.x,p.y))); }
function shellGeo(half,depth,bev,y0){ const g=new THREE.ExtrudeGeometry(outline(half),{depth,bevelEnabled:true,bevelThickness:bev,bevelSize:bev*0.9,bevelSegments:5,curveSegments:8}); g.rotateX(-Math.PI/2); g.translate(0,y0+bev,0); return g; }
const TOP=[[0,6.45],[1.3,6.25],[2.3,5.6],[2.9,4.0],[3.1,1.3],[3.1,-3],[2.9,-5.9],[2.3,-6.8],[0,-7.0]];
const BOT=[[0,4.75],[1.6,4.7],[2.6,4.15],[3.0,2.3],[3.15,-1],[3.05,-4.4],[2.8,-6.3],[2.1,-6.9],[0,-7.0]];

// arms: pivot points on the body, unfolded and folded headings (radians about the vertical), rear arms tilt up a little
// DJI: 157×95×68 mm folded, 304×380×91 mm unfolded with props, so motors sit about 152 mm apart side to side and 228 mm front to back
const ARM={ front:{piv:[3.75,1.3,4.05],L:7.6,unf:-1.039,fold:Math.PI/2,elev:0}, rear:{piv:[3.45,-1.2,-5.35],L:8.4,unf:1.026,fold:-Math.PI/2,elev:0.3} };
const arms=[];   // {side,kind,g,tip,unf,fold,blades,hub}
const gim={};    // gimbal pivots
let blurDiscs=[], ledMats=[];
function buildDrone(){
  const R=rig;
  // covers
  const top=grp(mesh(shellGeo(TOP,0.85,0.6,0.5),M.shell()));
  for(let i=0;i<6;i++) top.add(mesh(box(2.3,0.06,0.16),M.black(),[0,2.57,-1.6+i*0.42]));                 // vent slots
  addPart('topShell',[[R,top,[0,8.2,0]]],true);
  const bot=grp(mesh(shellGeo(BOT,1.9,0.5,-2.4),M.shell()));
  addPart('bottomShell',[[R,bot,[0,-6.4,0]]],true);

  // battery: 86 × 55 × 25 mm, slides in from the back until it clicks; its end cap, with the power button and four level lights, is the tail
  const bat=grp(mesh(box(5.4,2.4,8.1),M.battery(),[0,-1.15,-3.3]), mesh(plate(5.7,2.6,0.5,0.75),M.shellDark(),[0,-1.1,-7.5]),
    mesh(box(4.0,0.02,4.0),M.white(),[0,0.06,-3.0]), mesh(box(0.2,1.2,1.0),M.black(),[2.75,-1.1,-6.6]), mesh(box(0.2,1.2,1.0),M.black(),[-2.75,-1.1,-6.6]));
  for(let i=0;i<4;i++){ const m=M.led(0x4dff8a); ledMats.push(m); bat.add(mesh(box(0.3,0.12,0.05),m,[-1.2+i*0.45,-0.6,-7.77])); }
  bat.add(mesh(cylZ(0.26,0.08),M.black(),[1.4,-0.6,-7.77]));
  addPart('battery',[[R,bat,[0,-1.2,-10.5]]]);

  // core board: processor, memory, radio and storage share it
  const board=grp(mesh(box(5.4,0.12,8.6),M.pcb(),[0,0.35,0.4]),
    mesh(box(1.6,0.14,1.6),M.chip(),[0,0.48,1.7]), mesh(box(1.0,0.1,0.75),M.chip(),[1.5,0.46,1.7]), mesh(box(1.0,0.1,0.75),M.chip(),[-1.5,0.46,1.7]),
    mesh(box(2.2,0.1,1.6),M.chip(),[-1.2,0.45,-1.9]), mesh(box(1.2,0.16,0.4),M.black(),[1.4,0.5,-3.4]), mesh(box(0.9,0.06,0.5),M.copper(),[-1.7,0.44,-3.4]));
  addPart('board',[[R,board,[0,3.3,0]]]);
  // heatsink pressed onto the processor with thermal paste
  const hs=grp(mesh(box(4.4,0.12,4.2),M.metal(),[0,0.62,1.5]));
  for(let i=0;i<7;i++) hs.add(mesh(box(0.08,0.5,3.8),M.metal(),[-1.8+i*0.6,0.93,1.5]));
  addPart('heatsink',[[R,hs,[0,4.8,0.4]]]);
  // IMU: its own small module, cushioned from motor vibration
  const imu=grp(mesh(box(1.1,0.16,1.1),M.black(),[0,0,0]), mesh(box(0.8,0.22,0.8),M.chip(),[0,0.19,0]), mesh(box(0.5,0.05,0.5),M.metal(),[0,0.32,0]));
  at(imu,[1.55,0.55,-1.4]); addPart('imu',[[R,imu,[2.2,5.6,-0.6]]]);
  // satellite antenna: a thin flexible strip under the top cover
  const gn=grp(mesh(box(2.8,0.03,0.75),M.flex(),[0,0,0]), mesh(box(0.9,0.12,0.6),M.pcb(),[0,0.07,0]), mesh(box(0.5,0.12,0.4),M.chip(),[0,0.15,0]));
  at(gn,[0,1.95,-4.6]); addPart('gnss',[[R,gn,[0,6.2,-2.6]]]);
  // ESC board: turns battery power into the three-phase pulses that spin each motor
  const esc=grp(mesh(box(4.2,0.1,3.2),M.pcb(),[0,0,0]));
  for(let i=0;i<4;i++) esc.add(mesh(box(0.7,0.14,0.7),M.chip(),[(i%2?1:-1)*1.2,0.11,(i<2?1:-1)*0.8]));
  esc.add(mesh(box(0.9,0.2,0.5),M.black(),[0,0.12,0]));
  at(esc,[0,-1.55,3.1]); addPart('esc',[[R,esc,[0,-3.4,2.2]]]);
  // ports at the back, above the battery: USB-C and the microSD slot
  const ports=grp(mesh(plate(0.95,0.36,0.6,0.16,0.03),M.metal(),[0.8,0,0]), mesh(box(1.25,0.12,0.1),M.black(),[-0.9,0,-0.02]), mesh(box(1.05,0.06,0.04),M.sd(),[-0.9,0,0.02]));
  at(ports,[0,0.75,-7.05]); addPart('ports',[[R,ports,[0,1.2,-5.0]]]);

  // arms with motors, propellers, legs, LEDs and antennas
  const armPieces={front:[],rear:[]}, motorP=[], propP=[], antP=[];
  for(const kind of ['front','rear']){ const A=ARM[kind];
    for(const side of [1,-1]){
      const g=new THREE.Group(); g.position.set(A.piv[0]*side,A.piv[1],A.piv[2]); g.rotation.order='YZX';
      const unf=side>0?A.unf:Math.PI-A.unf, fold=side>0?A.fold:(kind==='front'?Math.PI/2:Math.PI*1.5);
      const beam=mesh(plate(A.L+0.8,1.0,0.8,0.45,0.08),M.shell()); beam.geometry.rotateX(Math.PI/2); beam.position.set(A.L/2,0,0);
      const mount=mesh(cylY(1.05,0.75),M.shell(),[A.L,0.05,0]);
      const armObj=grp(beam,mount);
      // front: long landing legs under the motors (the antennas are inside); rear: feet with the two status lights
      if(kind==='front') armObj.add(mesh(plate(0.6,4.1,0.5,0.24,0.05),M.shell(),[A.L-0.3,-2.0,0]), mesh(cylY(0.3,0.16),M.rubber(),[A.L-0.3,-4.08,0]));
      else { armObj.add(mesh(plate(0.5,2.2,0.45,0.2,0.05),M.shell(),[2.6,-1.35,0]));
        const lm=M.led(0x35ff6a); ledMats.push(lm); const led=mesh(box(0.34,0.16,0.34),lm,[2.6,-2.48,0]); led.layers.enable(GLOW); armObj.add(led); }
      g.add(armObj);
      const tip=new THREE.Group(); tip.position.set(A.L,0,0); g.add(tip);   // keeps the motor upright while the rear arm is tilted
      const dir=new V3(Math.cos(unf),0,-Math.sin(unf));
      armPieces[kind].push([R,g,[dir.x*4.6,kind==='rear'?-0.8:0,dir.z*4.6]]);
      arms.push({kind,side,g,tip,unf,fold,elev:A.elev,L:A.L});
    } }
  addPart('frontArms',armPieces.front); addPart('rearArms',armPieces.rear);
  // pieces that ride on the arms are added once the arms are registered
  arms.forEach((a,i)=>{
    const L=a.L;
    const mo=grp(mesh(cylY(0.95,0.2),M.darkMetal(),[0,0.1,0]), mesh(tubeY(0.32,0.72,0.45),M.copper(),[0,0.42,0]), mesh(tubeY(0.8,0.93,0.6),M.darkMetal(),[0,0.52,0]),
      mesh(cylY(0.28,0.12),M.darkMetal(),[0,0.82,0]), mesh(cylY(0.1,0.35),M.chrome(),[0,0.98,0]));
    for(let k=0;k<3;k++) mo.add(mesh(box(1.72,0.08,0.16),M.darkMetal(),[0,0.82,0],[0,k*Math.PI/3,0]));
    mo.scale.set(1,1.15,1); at(mo,[0,0.42,0]); motorP.push([a.tip,mo,[0,2.4,0]]);
    // propeller: hub and two blades on hinges, so they can swing back when folded
    const cw=(i===0||i===3)?1:-1;          // diagonal pairs spin the same way
    const pr=new THREE.Group(), hub=new THREE.Group(); pr.add(hub);
    hub.add(mesh(cylY(0.46,0.26),M.prop()), mesh(cylY(0.3,0.08),M.darkMetal(),[0,0.16,0]));      // press on and twist to lock: no screws
    if(cw>0) hub.add(mesh(tubeY(0.3,0.47,0.27,24),M.white(),[0,0,0]));      // the A pair carries a mark; B pairs don't
    const blades=[];
    for(let b=0;b<2;b++){ const piv=new THREE.Group(); piv.position.set(b?-0.3:0.3,0,0); piv.rotation.y=b?Math.PI:0;
      const bl=mesh(bladeGeo(cw),M.prop()); piv.add(bl); hub.add(piv); blades.push(piv); }
    at(pr,[0,1.55,0]); propP.push([a.tip,pr,[0,5.2,0]]);
    a.hub=hub; a.blades=blades; a.cw=cw;
    // antennas inside the front landing legs
    if(a.kind==='front') antP.push([a.g,grp(mesh(box(0.1,3.5,0.3),M.gold(),[L-0.3,-2.0,0]),mesh(box(0.1,0.3,1.6),M.copper(),[L-0.3,-0.1,-0.9])),[0,-2.4,0]]);
  });
  addPart('motors',motorP); addPart('props',propP); addPart('antennas',antP);
  arms.forEach(a=>{ const d=mesh(new THREE.CircleGeometry(7.62,56),new THREE.MeshBasicMaterial({color:0x8a9099,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),[0,0.05,0],[-Math.PI/2,0,0]);
    d.raycast=()=>{}; a.hub.parent.add(d); blurDiscs.push(d); });

  // gimbal: yaw motor under the visor, roll motor behind the camera, pitch motor on its side
  const gRoot=new THREE.Group(); R.add(gRoot);
  const yawP=new THREE.Group(); yawP.position.set(0,0.55,5.95); gRoot.add(yawP);
  const rollP=new THREE.Group(); rollP.position.set(0,-1.55,-0.6); yawP.add(rollP);
  const pitchP=new THREE.Group(); pitchP.position.set(0,0,1.5); rollP.add(pitchP);
  Object.assign(gim,{yawP,rollP,pitchP});
  const yawObj=grp(mesh(box(2.6,0.12,1.3),M.darkMetal(),[0,0.2,0]), mesh(cylY(0.6,0.32),M.darkMetal(),[0,0,0]), mesh(box(0.45,1.5,0.4),M.darkMetal(),[0,-0.85,-0.45]),
    mesh(new THREE.TorusGeometry(2.2,0.04,6,48,0.9),M.flex(),[0,-0.9,1.4],[0,Math.PI/2,Math.PI/2]));
  for(const sx of [-1,1]) for(const sz of [-1,1]) yawObj.add(mesh(new THREE.SphereGeometry(0.17,14,10),M.rubber(),[sx*1.05,0.35,sz*0.45]));
  const rollObj=grp(mesh(cylZ(0.6,0.36),M.darkMetal()), mesh(box(1.95,0.38,0.38),M.darkMetal(),[1.0,0,0]), mesh(box(0.38,0.38,1.5),M.darkMetal(),[1.95,0,0.75]));
  const pitchObj=grp(mesh(cylX(0.55,0.36),M.darkMetal(),[1.95,0,0]));
  addPart('gimbal',[[yawP,yawObj,[0,-0.4,2.6]],[rollP,rollObj,[0,-0.2,2.2]],[pitchP,pitchObj,[1.6,0,1.8]]]);
  const head=grp(mesh(plate(3.0,2.7,2.3,0.9,0.18),M.shellDark()), mesh(tubeZ(0.95,1.18,0.32),M.black(),[0,0,1.27]));
  addPart('camHead',[[pitchP,head,[0,0,5.4]]],true);
  const lens=grp(); [[1.28,0.92,0.06,0.12,0.12],[0.85,0.78,0.08,0.06,0.04],[0.4,0.66,0.07,0.03,0.07],[-0.05,0.6,0.07,0.06,0.02]].forEach(e=>lens.add(mesh(elementGeom(e[1],e[2],e[3],e[4]),M.glass(),[0,0,e[0]])));
  lens.add(mesh(tubeZ(0.88,0.98,1.5),M.black(),[0,0,0.6]));
  addPart('lens',[[pitchP,lens,[0,0,9.0]]]);
  const sens=grp(mesh(box(1.85,1.45,0.1),M.ceramic(),[0,0,-0.72]), mesh(new THREE.PlaneGeometry(1.32,0.88),M.sensor(),[0,0,-0.665]), mesh(box(2.4,1.9,0.08),M.pcb(),[0,0,-0.84]));
  addPart('camSensor',[[pitchP,sens,[0,0,3.7]]]);

  // sensing: two fisheye cameras at the front and two at the back, LiDAR in the nose, downward sensors underneath
  const eye=(p,d)=>{ const e=grp(mesh(cylZ(0.48,0.5),M.black()), mesh(new THREE.SphereGeometry(0.4,24,12,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),M.dome(),[0,0,0.25]));
    e.position.set(p[0],p[1],p[2]); e.quaternion.setFromUnitVectors(new V3(0,0,1),new V3(d[0],d[1],d[2]).normalize()); return e; };
  const VF=[[1.85,1.75,6.15],[0.55,0.28,0.79]], VR=[[2.05,1.55,-6.75],[0.55,0.3,-0.78]];
  addPart('visionFront',[1,-1].map(s=>[R,eye([VF[0][0]*s,VF[0][1],VF[0][2]],[VF[1][0]*s,VF[1][1],VF[1][2]]),[VF[1][0]*s*3.6,VF[1][1]*3.6+1.6,VF[1][2]*3.6]]));
  addPart('visionRear',[1,-1].map(s=>[R,eye([VR[0][0]*s,VR[0][1],VR[0][2]],[VR[1][0]*s,VR[1][1],VR[1][2]]),[VR[1][0]*s*3.6,VR[1][1]*3.6+1.6,VR[1][2]*3.6]]));
  const lid=grp(mesh(plate(1.5,0.62,0.6,0.22,0.05),M.black()), mesh(new THREE.PlaneGeometry(1.2,0.4),new THREE.MeshPhysicalMaterial({color:0x101a14,roughness:0.05,metalness:0.4,clearcoat:1,emissive:0x0a2a14}),[0,0,0.31]));
  at(lid,[0,1.45,6.85]); addPart('lidar',[[R,lid,[0,1.4,4.6]]]);
  const dn=grp(mesh(cylY(0.36,0.28),M.black(),[0.9,0,0.8]), mesh(cylY(0.36,0.28),M.black(),[-0.9,0,0.8]), mesh(new THREE.CircleGeometry(0.3,24),M.dome(),[0.9,-0.15,0.8],[Math.PI/2,0,0]), mesh(new THREE.CircleGeometry(0.3,24),M.dome(),[-0.9,-0.15,0.8],[Math.PI/2,0,0]),
    mesh(box(0.85,0.22,0.5),M.black(),[0,0,-0.35]), mesh(new THREE.PlaneGeometry(0.6,0.3),M.dome(),[0,-0.12,-0.35],[Math.PI/2,0,0]),
    mesh(cylY(0.3,0.12),std(0xffffff,0.3,0,{emissive:0x666666}),[0,0,-1.3]));
  at(dn,[0,-2.5,3.4]); addPart('down',[[R,dn,[0,-9.4,0.6]]]);
}
function bladeGeo(cw){
  const s=new THREE.Shape(); const L=[[0.15,0.32],[1.2,0.78],[2.8,0.86],[4.8,0.68],[6.6,0.44],[7.3,0.16]], T=[[7.3,-0.08],[6.6,-0.28],[4.8,-0.46],[2.8,-0.56],[1.2,-0.48],[0.15,-0.28]];
  s.moveTo(L[0][0],L[0][1]); s.splineThru(L.slice(1).map(p=>new V2(p[0],p[1]))); s.lineTo(T[0][0],T[0][1]); s.splineThru(T.slice(1).map(p=>new V2(p[0],p[1]))); s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:0.07,bevelEnabled:false,curveSegments:10}); g.translate(0,0,-0.035); g.rotateX(Math.PI/2);
  // a twist, steeper at the root: the pitch that pushes air down
  const pos=g.attributes.position, v=new V3();
  for(let i=0;i<pos.count;i++){ v.fromBufferAttribute(pos,i); const tw=cw*(0.32-0.03*v.x); const y=v.y, z=v.z; pos.setXYZ(i,v.x,y*Math.cos(tw)-z*Math.sin(tw),y*Math.sin(tw)+z*Math.cos(tw)); }
  g.computeVertexNormals(); return g;
}

/* ---------- state ---------- */
const st={mode:'parts',explode:0,explodeTarget:0,slow:false,xray:true,labels:true,spin:true,motors:true,sensors:false,radio:false,
  fold:0,foldTarget:0,tilt:0,tiltNow:0,vertical:false,rollNow:0,selected:null,hover:null,propSpeed:0,lift:0,photo:null,shot:null,playing:true,shotT:0,bigPip:false};
let introAt=0;
const reduceMotion=(()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();

/* ---------- effects: vision cones, LiDAR, ToF, radio, the photo's light and data ---------- */
const dotTex=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
function points(n,color,size,parent){ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const p=new THREE.Points(geo,new THREE.PointsMaterial({color,size,map:dotTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));
  p.frustumCulled=false; p.layers.enable(GLOW); (parent||fx).add(p); return p; }
const C_VIS=new THREE.Color(0.35,0.75,1.6), C_LID=new THREE.Color(0.5,2.6,1.0), C_TOF=new THREE.Color(1.5,0.6,2.4), C_RAD=new THREE.Color(2.4,1.4,0.35), C_LIGHT=new THREE.Color(4,2.2,0.66), C_DATA=new THREE.Color(0.9,2.6,4.2);
const cones=new THREE.Group(); rig.add(cones);
function addCone(p,d,len,half){ const g=new THREE.ConeGeometry(len*Math.tan(half),len,40,1,true); g.translate(0,-len/2,0); g.rotateX(-Math.PI/2);
  const c=mesh(g,new THREE.MeshBasicMaterial({color:C_VIS,transparent:true,opacity:0.03,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  const ring=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:49},(_,i)=>new V3(Math.cos(i/48*Math.PI*2)*len*Math.tan(half),Math.sin(i/48*Math.PI*2)*len*Math.tan(half),len))),new THREE.LineBasicMaterial({color:C_VIS,transparent:true,opacity:0.28,depthWrite:false,blending:THREE.AdditiveBlending}));
  ring.layers.enable(GLOW);
  const o=grp(c,ring); o.position.set(p[0],p[1],p[2]); o.quaternion.setFromUnitVectors(new V3(0,0,1),new V3(d[0],d[1],d[2]).normalize()); cones.add(o); }
const lidarPts=points(90,C_LID,0.36), tofPts=points(48,C_TOF,0.3), dataPts=points(40,C_DATA,0.42), lightPts=points(60,C_LIGHT,0.4);
const ringMat=()=>{ const m=new THREE.LineBasicMaterial({color:C_RAD,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}); return m; };
const radioRings=[]; for(let i=0;i<8;i++){ const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:65},(_,k)=>new V3(Math.cos(k/64*Math.PI*2),0,Math.sin(k/64*Math.PI*2)))),ringMat()); l.layers.enable(GLOW); l.visible=false; fx.add(l); radioRings.push(l); }
const lidRng=rng(7), lidDirs=Array.from({length:90},()=>({h:(lidRng()-0.5)*1.1,v:(lidRng()-0.5)*0.45,ph:lidRng()}));
const tofRng=rng(9), tofDirs=Array.from({length:48},()=>({a:tofRng()*Math.PI*2,r:tofRng(),ph:tofRng()}));
const tmp=new V3(), tmp2=new V3(), tmpQ=new THREE.Quaternion();
function wp(id,local,k){ const p=parts[id]; if(!p) return new V3(); const o=p.objs[k||0].obj; return o.localToWorld((local?new V3(local[0],local[1],local[2]):p.lc.clone())); }
function along(pts,f){ let total=0; const seg=[]; for(let i=1;i<pts.length;i++){ const d=pts[i].distanceTo(pts[i-1]); seg.push(d); total+=d; } let d=f*total; for(let i=0;i<seg.length;i++){ if(d<=seg[i]||i===seg.length-1) return pts[i].clone().lerp(pts[i+1],clamp(d/(seg[i]||1),0,1)); d-=seg[i]; } return pts[pts.length-1].clone(); }
function setPts(P,list){ const a=P.geometry.attributes.position.array; let k=0; for(const v of list){ if(k>=a.length) break; a[k++]=v.x; a[k++]=v.y; a[k++]=v.z; } P.geometry.setDrawRange(0,k/3); P.geometry.attributes.position.needsUpdate=true; P.visible=k>0; }

/* ---------- look: x-ray, ghosting, highlight ---------- */
function applyLook(){
  const sel=st.selected, hov=st.hover;
  for(const m of pickables){ const p=parts[m.userData.pid]; if(!p) continue; const mat=m.material, b=mat.userData.base; if(!b) continue; let op=b.op, tr=b.tr;
    if(sel!==p.id){ if(p.shell&&st.xray){op=Math.min(op,0.14);tr=true;} if(sel){op*=p.shell?0.4:0.16;tr=true;} }
    const ch=tr!==mat.transparent; mat.transparent=tr; mat.opacity=op; mat.depthWrite=tr?false:b.dw; if(ch) mat.needsUpdate=true;
    if(mat.emissive){ if(sel===p.id) mat.emissive.setHex(0x8a5a10); else if(hov===p.id&&!sel) mat.emissive.setHex(0x3a3226); else if(mat.userData.em) mat.emissive.copy(mat.userData.em); }
  }
  for(const id of order){ const p=parts[id]; if(!p.edges.length) continue; const o=(st.xray?0.45:0.2)*(sel&&sel!==id?0.3:1); for(const e of p.edges) e.opacity=o; }
}

/* ---------- parts UI ---------- */
function tourList(){ const seq=(D.tour||[]).concat(order); return seq.filter((id,i)=>parts[id]&&seq.indexOf(id)===i); }
const GROUP_NAME={flight:'How it flies',camera:'How it films',sensing:'How it sees',power:'Power and cooling',body:'Body'};
function renderParts(){
  const el=$('#dPartList'); el.replaceChildren();
  tourList().forEach((id,i)=>{ const p=parts[id]; const b=document.createElement('button'); b.className='part'; b.type='button'; b.dataset.id=id;
    b.innerHTML='<span class="n"></span><span></span><span class="tag"></span>';
    b.children[0].textContent=String(i+1).padStart(2,'0'); b.children[1].textContent=p.info.name; b.children[2].textContent=p.shell?'cover':(p.info.group==='sensing'?'sensor':'');
    b.setAttribute('aria-current',st.selected===id?'true':'false'); b.onclick=()=>select(st.selected===id?null:id,true); el.appendChild(b); });
}
const labelsEl=$('#dlabels'); let labelEls={};
function buildLabels(){
  labelsEl.replaceChildren(); labelEls={};
  tourList().forEach((id,i)=>{ const p=parts[id], b=document.createElement('button'); b.type='button'; b.className='lb';
    b.innerHTML='<b></b><span class="nm"></span>'; b.firstChild.textContent=i+1; b.lastChild.textContent=p.info.name; b.setAttribute('aria-label',(i+1)+'. '+p.info.name);
    b.onclick=()=>select(id,true); labelsEl.appendChild(b); labelEls[id]=b; });
}
const card=$('#dcard');
function renderInfo(){
  const sel=st.selected; card.hidden=!sel||st.mode!=='parts'; if(!sel) return;
  const list=tourList(), i=list.indexOf(sel), p=parts[sel], inf=p.info;
  const k=$('#dcardKicker'); k.replaceChildren(); const b=document.createElement('b'); b.textContent=String(i+1).padStart(2,'0'); k.append(b,' · '+(GROUP_NAME[inf.group]||'Drone')+(p.shell?' · cover':''));
  $('#dcardTitle').textContent=inf.name; $('#dcardWhat').textContent=inf.what||''; $('#dcardHow').textContent=inf.how||'';
  $('#dcardSpec').textContent=inf.spec||''; $('#dcardSpec').hidden=!inf.spec;
  const tryEl=$('#dcardTry'); tryEl.hidden=!inf.tryIt; if(inf.tryIt){ tryEl.replaceChildren(); const bb=document.createElement('button'); bb.type='button'; bb.className='plain'; bb.textContent=inf.tryIt[0]; bb.onclick=()=>doTry(inf.tryIt[1]); tryEl.append(bb); }
  $('#dcardCount').textContent=(i+1)+' of '+list.length;
  $('#dcardNext').textContent=i<list.length-1?'Next part →':'Start over →';
  card.scrollTop=0;
}
function doTry(what){
  if(what==='fold'){ toggleFold(); }
  else if(what==='sensors'){ setSensors(true); assemble(); }
  else if(what==='radio'){ setRadio(true); assemble(); }
  else if(what==='spin'){ setMotors(true); }
  else if(what==='vertical'){ setVertical(!st.vertical); }
  else if(what==='tiltdown'){ setTilt(st.tilt<-60?0:-90); }
  else if(what==='photo'){ takePhoto(); }
}
function step(d){ const list=tourList(); let i=list.indexOf(st.selected); i=(i+d+list.length)%list.length; select(list[i],true); }
let camAnim=null;
function flyTo(tgt,pos,ms){ camAnim={from:controls.target.clone(),to:tgt.clone(),camFrom:cam.position.clone(),camTo:pos.clone(),t0:performance.now(),ms:ms||900}; }
function frameOn(id){
  const p=parts[id], bb=new THREE.Box3(); p.objs.forEach(e=>bb.expandByObject(e.obj)); const sph=bb.getBoundingSphere(new THREE.Sphere());
  const dir=cam.position.clone().sub(controls.target).normalize(), narrow=stage.clientWidth<700?1.35:1;
  const dist=Math.min(70,Math.max(13,sph.radius*3.4*narrow)), off=new V3();
  if(stage.clientWidth>=840){ const left=new V3().crossVectors(dir,cam.up).normalize(); off.addScaledVector(left,dist*0.16); off.y-=dist*0.06; }
  camAnim={from:controls.target.clone(),camFrom:cam.position.clone(),id,off,dir,dist,t0:performance.now(),ms:1000};
}
function partCenter(id){ const p=parts[id]; if(p.objs.length===1) return p.objs[0].obj.localToWorld(p.lc.clone()); const bb=new THREE.Box3(); p.objs.forEach(e=>bb.expandByObject(e.obj)); return bb.getCenter(new V3()); }
function select(id,frame){
  st.selected=id; st.hover=null; applyLook(); setSelOutline(id); renderInfo();
  document.querySelectorAll('#dPartList .part').forEach(b=>b.setAttribute('aria-current',b.dataset.id===id?'true':'false'));
  for(const k in labelEls) labelEls[k].classList.toggle('on',k===id);
  if(id&&frame){ stopSpin(); frameOn(id); }
}
function stopSpin(){ introAt=0; if(st.spin){ st.spin=false; $('#dSpin').setAttribute('aria-pressed','false'); } }
function assemble(){ introAt=0; if(st.explodeTarget>0){ st.slow=true; st.explodeTarget=0; renderExplode(); } }
function renderExplode(){ $('#dExplodeOut').textContent=Math.round(st.explodeTarget*100)+'%'; $('#dExplode').value=st.explodeTarget; }
function setMotors(on){ st.motors=on; if(on&&st.foldTarget>0){ st.foldTarget=0; renderFold(); } $('#dMotors').setAttribute('aria-pressed',on); }
function setSensors(on){ st.sensors=on; $('#dSensors').setAttribute('aria-pressed',on); }
function setRadio(on){ st.radio=on; $('#dRadio').setAttribute('aria-pressed',on); }
function toggleFold(){ st.foldTarget=st.foldTarget>0?0:1; if(st.foldTarget>0) setMotors(false); renderFold(); }
function renderFold(){ $('#dFold').textContent=st.foldTarget>0?'Unfold the arms':'Fold the arms'; }
function setTilt(v){ st.tilt=clamp(v,-90,D.tiltUp||60); $('#dTilt').value=st.tilt; $('#dTiltOut').textContent=(st.tilt>0?'+':st.tilt<0?'−':'')+Math.abs(Math.round(st.tilt))+'°'; }
function setVertical(on){ st.vertical=on; $('#dVert').setAttribute('aria-pressed',on); }
function homeView(){ return {tgt:HOME.tgt.clone(),pos:HOME.pos.clone()}; }

$('#dExplode').oninput=e=>{introAt=0;st.slow=false;st.explodeTarget=+e.target.value;renderExplode();};
$('#dAssemble').onclick=assemble;
$('#dXray').onclick=e=>{st.xray=!st.xray;e.currentTarget.setAttribute('aria-pressed',st.xray);applyLook();};
$('#dLabelsBtn').onclick=e=>{st.labels=!st.labels;e.currentTarget.setAttribute('aria-pressed',st.labels);};
$('#dSpin').onclick=e=>{st.spin=!st.spin;e.currentTarget.setAttribute('aria-pressed',st.spin);};
$('#dMotors').onclick=()=>setMotors(!st.motors);
$('#dSensors').onclick=()=>setSensors(!st.sensors);
$('#dRadio').onclick=()=>setRadio(!st.radio);
$('#dFold').onclick=toggleFold;
$('#dTilt').oninput=e=>setTilt(+e.target.value);
$('#dVert').onclick=()=>setVertical(!st.vertical);
$('#dPhoto').onclick=()=>takePhoto();
function startTour(){ introAt=0; if(st.explodeTarget<0.45){ st.explodeTarget=0.6; st.slow=true; renderExplode(); } select(tourList()[0],true); }
$('#dTour').onclick=startTour; $('#dTour2').onclick=startTour;
$('#dcardNext').onclick=()=>step(1); $('#dcardPrev').onclick=()=>step(-1);
$('#dcardClose').onclick=()=>{ select(null); const hv=homeView(); flyTo(hv.tgt,hv.pos); };
document.addEventListener('keydown',e=>{ if(!onDrone()||(e.target&&e.target.matches&&e.target.matches('input,textarea,select'))) return;
  if(st.mode==='parts'&&st.selected){ if(e.key==='ArrowRight'){step(1);e.preventDefault();} else if(e.key==='ArrowLeft'){step(-1);e.preventDefault();} else if(e.key==='Escape') $('#dcardClose').click(); }
  else if(st.mode==='shots'&&st.shot){ if(e.key==='ArrowRight'){stepShot(1);e.preventDefault();} else if(e.key==='ArrowLeft'){stepShot(-1);e.preventDefault();} }
});

/* the photo, in slow motion: light into the lens, data down the gimbal cable, to the card and out the antennas */
function takePhoto(){ if(st.photo) return; if(st.mode!=='parts') return; select(null); assemble(); st.photo={wait:true,t0:0}; $('#dPhoto').disabled=true; }

/* picking + hover */
const ray=new THREE.Raycaster(), ndc=new V2(); let downXY=null;
function pick(ev){
  if(st.mode!=='parts') return null;
  const r=canvas.getBoundingClientRect(); ndc.set(((ev.clientX-r.left)/r.width)*2-1,-((ev.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,cam);
  const hits=ray.intersectObjects(pickables,false);
  for(const h of hits){ const p=parts[h.object.userData.pid]; if(!p) continue; if(p.shell&&st.xray&&st.selected!==p.id) continue; return p; }
  return null;
}
canvas.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY]; stopSpin(); camAnim=null;});
canvas.addEventListener('pointerup',e=>{ if(!downXY) return; const moved=Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1]); downXY=null; if(moved>5||st.mode!=='parts') return; const p=pick(e); select(p?p.id:null,!!p); });
const tip=$('#dtip'); let hoverEv=null;
canvas.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') hoverEv=e; });
canvas.addEventListener('pointerleave',()=>{hoverEv=null;tip.hidden=true; if(st.hover){st.hover=null;applyLook();}});

/* ======================================================================
   SHOT WORLDS: a small city and a mountain valley, 1 unit = 1 m
   ====================================================================== */
const world=new THREE.Group(); world.visible=false; scene.add(world);
const W={city:null,nature:null,built:{}};
const sun=new THREE.DirectionalLight(0xffffff,1.0); sun.visible=false; scene.add(sun); scene.add(sun.target);
const TOD={
  day:   {sky:['#5f93d3','#9fc2e6','#e3ecf2'],fog:'#c9d8e6',fogN:700,fogF:3600,sun:[0xfff3e0,1.5],sunDir:[-0.5,0.8,0.35],hemi:[0xcfe3ff,0x4a4436,0.45],win:0.0,lights:0},
  golden:{sky:['#4a6ea3','#e9b07a','#ffcf8f'],fog:'#e8c29c',fogN:700,fogF:3800,sun:[0xffb066,1.9],sunDir:[-0.85,0.24,0.4],hemi:[0xffe0bd,0x3a2e2a,0.4],win:0.25,lights:0.2},
  blue:  {sky:['#0b1a3a','#263f78','#c26f6a'],fog:'#34466f',fogN:350,fogF:2600,sun:[0x9fb4ff,0.55],sunDir:[-0.6,0.18,-0.5],hemi:[0x7d93d6,0x1c1a24,0.75],win:1.25,lights:1},
  fog:   {sky:['#9aa8b8','#e7c9b5','#f4e3d2'],fog:'#e9e0d8',fogN:200,fogF:2000,sun:[0xffd2a6,1.2],sunDir:[0.7,0.16,-0.55],hemi:[0xf1e6dc,0x4a4a46,0.55],win:0.1,lights:0},
  fall:  {sky:['#5d8fcf','#a8c6e6','#e8eef2'],fog:'#cfdbe4',fogN:700,fogF:3600,sun:[0xffe2b8,1.6],sunDir:[-0.4,0.6,0.55],hemi:[0xd9e6ff,0x4a3a2a,0.45],win:0,lights:0}
};
const skyTex={};
// sky as a wrap-around panorama: zenith at the top, the glow at the horizon (the middle); also lights and reflects in the scene.
// three sizes the reflection map from the width (width/4), so the strip has to be wide even though every column is the same
function skyFor(k){ if(skyTex[k]) return skyTex[k]; const s=TOD[k].sky; skyTex[k]=canvasTex(1024,512,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,s[0]); g.addColorStop(0.36,s[1]); g.addColorStop(0.5,s[2]); g.addColorStop(1,s[1]); x.fillStyle=g; x.fillRect(0,0,w,h); });
  skyTex[k].mapping=THREE.EquirectangularReflectionMapping; return skyTex[k]; }
const envCache={}; let pmrem=null;
function envFor(k){ if(k in envCache) return envCache[k]; try{ pmrem=pmrem||new THREE.PMREMGenerator(renderer); envCache[k]=pmrem.fromEquirectangular(skyFor(k)).texture; }catch(e){ envCache[k]=null; } return envCache[k]; }
const CEIL=121.9;   // 400 ft
let ceilSheet=null, ceilLabel=$('#dCeil');
const winMats=[], cityLightMats=[];

// ---- the city: towers in the middle, a park with a lake to the south-west, a highway to the east
const CITY={core:new V3(0,0,-150),park:{x0:-460,x1:-170,z0:190,z1:440},hwyX:z=>330+40*Math.sin(z/260)};
function windowTex(seed,lit){ const r=rng(seed); return canvasTex(256,256,(x,w,h)=>{
  if(!lit){ x.fillStyle='#c8c8c8'; x.fillRect(0,0,w,h); }
  else { x.fillStyle='#000'; x.fillRect(0,0,w,h); }
  for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const on=r(); if(!lit){ x.fillStyle=on<0.5?'#3b4654':'#4b5868'; x.fillRect(i*32+4,j*32+6,24,18); }
    else if(on<0.42){ const c=['#ffd9a0','#ffe9c4','#ffc878','#d8e6ff'][Math.floor(r()*4)]; x.fillStyle=c; x.globalAlpha=0.55+r()*0.45; x.fillRect(i*32+4,j*32+6,24,18); x.globalAlpha=1; } } }); }
function buildCity(){
  const g=new THREE.Group(), r=rng(42);
  const ground=mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshStandardMaterial({color:0x34363b,roughness:0.95,metalness:0}),[0,0,0],[-Math.PI/2,0,0]); g.add(ground);
  const dayTex=[windowTex(1,false),windowTex(2,false)], litTex=[windowTex(3,true),windowTex(4,true)];
  [dayTex,litTex].flat().forEach(t=>{ t.wrapS=t.wrapT=THREE.RepeatWrapping; });
  const COLORS=[0xbfb6a3,0x8fa3b8,0x5a6674,0xd8d6cf,0x9b6a52,0x6f7f8f];
  const wallMats=COLORS.map((c,i)=>{ const m=new THREE.MeshStandardMaterial({color:c,roughness:0.6,metalness:0.2,map:dayTex[i%2],emissive:0xffffff,emissiveMap:litTex[i%2],emissiveIntensity:0}); winMats.push(m); return m; });
  const roofMat=new THREE.MeshStandardMaterial({color:0x55575c,roughness:0.9});
  const walkMat=new THREE.MeshStandardMaterial({color:0x4a4c52,roughness:0.95});
  const BLOCK=72, STREET=18, PITCH=BLOCK+STREET, P=CITY.park;
  const towerH=(x,z)=>{ const d1=Math.hypot(x-CITY.core.x,z-CITY.core.z), d2=Math.hypot(x-160,z+520);
    return 18+210*Math.exp(-d1*d1/(2*150*150))+150*Math.exp(-d2*d2/(2*130*130))+20*fbm(x/200,z/200,2); };
  const lightPos=[];
  for(let bx=-7;bx<=6;bx++) for(let bz=-9;bz<=4;bz++){
    const cx=bx*PITCH, cz=bz*PITCH;
    if(cx>P.x0-60&&cx<P.x1+40&&cz>P.z0-50&&cz<P.z1+60) continue;     // the park
    if(Math.abs(cx-CITY.hwyX(cz))<82) continue;                       // the highway
    if(Math.hypot(cx,cz+100)>760) continue;
    g.add(mesh(box(BLOCK,0.4,BLOCK),walkMat,[cx,0.2,cz]));
    lightPos.push(new V3(cx-BLOCK/2-STREET/2,7,cz-BLOCK/2-STREET/2));
    if(bx===-1&&bz===2){   // the parking deck the top-down climbs from
      const deck=mesh(box(BLOCK*0.86,12,BLOCK*0.86),new THREE.MeshStandardMaterial({color:0x8d8f93,roughness:0.9}),[cx,6.4,cz]); g.add(deck);
      const stripes=canvasTex(256,256,(x,w,h)=>{ x.fillStyle='#606268'; x.fillRect(0,0,w,h); x.strokeStyle='#e8e6df'; x.lineWidth=3; for(let i=0;i<14;i++){ x.beginPath(); x.moveTo(20+i*16,30); x.lineTo(20+i*16,90); x.moveTo(20+i*16,166); x.lineTo(20+i*16,226); x.stroke(); } });
      g.add(mesh(new THREE.PlaneGeometry(BLOCK*0.86,BLOCK*0.86),new THREE.MeshStandardMaterial({map:stripes,roughness:0.9}),[cx,12.45,cz],[-Math.PI/2,0,0])); continue; }
    if(bx===0&&bz===3){   // a rooftop terrace for the people shot: a friend at the north rail, the skyline rising beyond
      const RH=52, F=60, geo=box(F,RH,F), uv=geo.attributes.uv;
      for(let f=0;f<6;f++){ const fh=(f===2||f===3)?F:RH; for(let v=0;v<4;v++){ const i=f*4+v; uv.setXY(i,uv.getX(i)*F/32,uv.getY(i)*fh/29); } }
      geo.translate(0,RH/2,0); const wm=wallMats[3], b=new THREE.Mesh(geo,[wm,wm,roofMat,roofMat,wm,wm]); b.position.set(cx,0.4,cz); g.add(b);
      const top=RH+0.4, planks=canvasTex(256,256,(x,w,h)=>{ const rr=rng(9); for(let i=0;i<16;i++){ x.fillStyle=`hsl(28,${28+rr()*10}%,${34+rr()*9}%)`; x.fillRect(0,i*16,w,15); x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,i*16+15,w,1); } });
      planks.wrapS=planks.wrapT=THREE.RepeatWrapping; planks.repeat.set(6,6);
      g.add(mesh(new THREE.PlaneGeometry(F-8,F-8),new THREE.MeshStandardMaterial({map:planks,roughness:0.85}),[cx,top+0.06,cz],[-Math.PI/2,0,0]));
      const rail=new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:0.5,metalness:0.6});
      [[0,-1],[0,1],[-1,0],[1,0]].forEach(([sx,sz])=>g.add(mesh(box(sx?0.35:F,1.1,sz?0.35:F),rail,[cx+sx*(F/2-0.2),top+0.55,cz+sz*(F/2-0.2)])));
      const planter=new THREE.MeshStandardMaterial({color:0x3b3f45,roughness:0.9}), leaf=new THREE.MeshStandardMaterial({color:0x3f6b2e,roughness:1,flatShading:true});
      for(let i=0;i<5;i++){ const px=cx-24+i*12; g.add(mesh(box(4,0.9,1.4),planter,[px,top+0.45,cz+F/2-3])); g.add(mesh(new THREE.IcosahedronGeometry(1.1,0),leaf,[px,top+1.5,cz+F/2-3])); }
      const bulbs=[]; for(let i=0;i<=30;i++){ const u=i/30; bulbs.push(new V3(cx-27+54*u,top+3.0-0.8*Math.abs(Math.sin(u*Math.PI*2)),cz-F/2+5)); }   // string lights along the north rail, behind the friend
      const sl=points(bulbs.length,new THREE.Color(2.4,1.6,0.6),0.4,g); setPts(sl,bulbs); sl.layers.enable(GLOW); cityLightMats.push(sl.material);
      const pm=new THREE.MeshStandardMaterial({color:0xd0532c,roughness:0.7}), skin=new THREE.MeshStandardMaterial({color:0xc9a27e,roughness:0.8});
      const friend=grp(mesh(new THREE.CapsuleGeometry(0.26,0.95,4,10),pm,[0,0.85,0]),mesh(new THREE.SphereGeometry(0.17,12,8),skin,[0,1.62,0]));
      friend.position.set(cx-8,top,cz-F/2+2.2); friend.scale.setScalar(1.15); g.add(friend);
      CITY.roof={person:friend.position.clone(),head:friend.position.clone().add(new V3(0,1.9,0)),y:top}; continue; }
    const base=towerH(cx,cz), n=base>110?1:(r()<0.5?2:4);
    for(let k=0;k<n;k++){
      const w=n===1?BLOCK*(0.5+r()*0.3):n===2?BLOCK*0.42:BLOCK*0.4, d=n===1?w*(0.8+r()*0.4):n===2?BLOCK*0.8:BLOCK*0.4;
      const ox=n===1?0:n===2?(k?1:-1)*BLOCK*0.25:((k&1)?1:-1)*BLOCK*0.25, oz=n===4?((k&2)?1:-1)*BLOCK*0.25:0;
      const h=Math.max(10,base*(n===1?0.85+r()*0.25:0.35+r()*0.5));
      const geo=box(w,h,d); const uv=geo.attributes.uv;
      // windows stay the same size on every building: scale each face's texture to its real size (8 windows per tile)
      for(let f=0;f<6;f++){ const fw=(f<2)?d:(f<4?w:w), fh=(f===2||f===3)?d:h; for(let v=0;v<4;v++){ const i=f*4+v; uv.setXY(i,uv.getX(i)*fw/32,uv.getY(i)*fh/29); } }
      geo.translate(0,h/2,0);
      const wm=wallMats[Math.floor(r()*wallMats.length)];
      const b=new THREE.Mesh(geo,[wm,wm,roofMat,roofMat,wm,wm]); b.position.set(cx+ox,0.4,cz+oz); g.add(b);
      if(!CITY.tall||h>CITY.tall.h) CITY.tall={x:cx+ox,z:cz+oz,h};   // the Hyperlapse Circle orbits the tallest tower
      if(h>150){ const sp=mesh(new THREE.ConeGeometry(Math.min(w,d)*0.42,h*0.12,4),new THREE.MeshStandardMaterial({color:0xd8ab4f,roughness:0.35,metalness:0.8,emissive:0xffb347,emissiveIntensity:0}),[cx+ox,0.4+h+h*0.06,cz+oz],[0,Math.PI/4,0]); winMats.push(sp.material); g.add(sp); }
      if(h>90){ const bm=new THREE.MeshBasicMaterial({color:new THREE.Color(3,0.4,0.3)}); cityLightMats.push(bm); const be=mesh(new THREE.SphereGeometry(1.2,8,6),bm,[cx+ox,0.4+h+(h>150?h*0.12:0)+1,cz+oz]); be.layers.enable(GLOW); g.add(be); }
    }
  }
  // park: lawn, lake, a line of big trees along its north edge (the reveal climbs over them)
  const lawn=mesh(new THREE.PlaneGeometry(P.x1-P.x0+80,P.z1-P.z0+90),new THREE.MeshStandardMaterial({color:0x3f5a32,roughness:1}),[(P.x0+P.x1)/2,0.3,(P.z0+P.z1)/2+10],[-Math.PI/2,0,0]); g.add(lawn);
  const lake=mesh(new THREE.CircleGeometry(70,48),new THREE.MeshStandardMaterial({color:0x2c4a5e,roughness:0.08,metalness:0.6}),[-300,0.45,370],[-Math.PI/2,0,0]); lake.scale.set(1.5,1,1); g.add(lake); CITY.lake=lake.position.clone();
  const tp=[]; for(let i=0;i<520;i++){ const x=P.x0-30+r()*(P.x1-P.x0+60), z=P.z0-40+r()*(P.z1-P.z0+80);
    if(Math.hypot((x+300)/1.5,z-370)<78) continue; const edge=z<P.z0+70; if(!edge&&r()<0.45) continue; tp.push([x,z,(edge?16:11)+r()*7]); }
  g.add(treeField(tp,'summer',r));
  // highway: a dark ribbon with streams of head- and tail-lights
  const hw=[]; for(let z=-900;z<=700;z+=20) hw.push(new V3(CITY.hwyX(z),0.5,z));
  const road=new THREE.Mesh(ribbon(hw,26),new THREE.MeshStandardMaterial({color:0x232427,roughness:0.85})); g.add(road);
  CITY.hwy=hw;
  const nCars=180, cars=[]; for(let i=0;i<nCars;i++) cars.push({f:r(),lane:i%2,sp:0.012+r()*0.006,off:(r()-0.5)*4});
  const head=points(nCars,new THREE.Color(2.2,2.0,1.6),2.6,g), tail=points(nCars,new THREE.Color(2.4,0.25,0.15),2.6,g);
  [head,tail].forEach(pp=>{ pp.material.sizeAttenuation=true; cityLightMats.push(pp.material); pp.layers.enable(0); });
  CITY.cars=cars; CITY.head=head; CITY.tail=tail;
  // street lights: warm points at the corners, only lit at dusk
  const sl=points(lightPos.length,new THREE.Color(2.0,1.3,0.55),3.2,g); setPts(sl,lightPos); cityLightMats.push(sl.material); CITY.street=sl;
  return g;
}
function ribbon(pts,w){ const pos=[],idx=[]; for(let i=0;i<pts.length;i++){ const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)]; const t=b.clone().sub(a).normalize(); const n=new V3(-t.z,0,t.x).multiplyScalar(w/2);
    pos.push(pts[i].x+n.x,pts[i].y,pts[i].z+n.z, pts[i].x-n.x,pts[i].y,pts[i].z-n.z); if(i) idx.push(2*i-2,2*i-1,2*i, 2*i-1,2*i+1,2*i); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const FALL=[0xd2691e,0xe39a2d,0xb8371f,0xd9b23a,0x8a2a1e,0x7a8a2e,0xc75a28];
function treeField(list,season,r,heights){
  const g=new THREE.Group(), n=list.length;
  const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({roughness:0.95,flatShading:true}),n);
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12,0.18,1,5),new THREE.MeshStandardMaterial({color:0x3d2b1f,roughness:1}),n);
  const m=new THREE.Matrix4(), q=new THREE.Quaternion(), s=new V3(), p=new V3(), c=new THREE.Color();
  list.forEach((t,i)=>{ const h=t[2], y0=t[3]||0;
    p.set(t[0],y0+h*0.62,t[1]); s.set(h*0.36,h*0.42,h*0.36); q.setFromAxisAngle(new V3(0,1,0),r()*6); m.compose(p,q,s); crown.setMatrixAt(i,m);
    p.set(t[0],y0+h*0.25,t[1]); s.set(h*0.5,h*0.5,h*0.5); m.compose(p,q,s); trunk.setMatrixAt(i,m);
    c.setHex(0x3f6b2e).offsetHSL((r()-0.5)*0.04,0,(r()-0.5)*0.08); crown.setColorAt(i,c); });
  crown.userData.fall=list.map(()=>FALL[Math.floor(r()*FALL.length)]); crown.userData.summer=list.map(()=>0x3f6b2e+Math.floor(r()*3)*0x020200);
  g.add(crown,trunk); g.userData.crown=crown; return g;
}
function setSeason(tf,season){ const cr=tf.userData.crown, c=new THREE.Color(), r=rng(5);
  for(let i=0;i<cr.count;i++){ c.setHex(season==='fall'&&r()>0.18?cr.userData.fall[i]:0x3f6b2e).offsetHSL((r()-0.5)*0.03,0,(r()-0.5)*0.08); cr.setColorAt(i,c); }
  cr.instanceColor.needsUpdate=true; }

// ---- the valley: ridges, a river winding north to south, a lake, forest, morning fog
const NAT={rx:z=>90*Math.sin(z/230)+40*Math.sin(z/97+1), lake:new V3(-300,0,140)};
function natH(x,z){
  const d=Math.abs(x-NAT.rx(z));
  const r=fbm(x/420+3,z/420+7,5), ridge=1-Math.abs(2*fbm(x/300-5,z/300+2,4)-1);
  let h=270*Math.pow(r,1.7)+70*ridge*ridge+130*smooth(350,900,-z);
  h*=smooth(28,300,d);
  const dl=Math.hypot((x-NAT.lake.x)/1.4,z-NAT.lake.z); h=Math.min(h,lerp(-3,h,smooth(70,160,dl)));
  h=Math.max(h,9*smooth(24,6,Math.hypot(x-NAT.lake.x,z-NAT.lake.z))-1);     // a small island
  return d<24?-2:h+0.5;
}
function buildNature(){
  const g=new THREE.Group(), r=rng(11), S=2600, N=220;
  const geo=new THREE.PlaneGeometry(S,S,N,N); geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position; for(let i=0;i<pos.count;i++){ pos.setY(i,natH(pos.getX(i),pos.getZ(i))); }
  geo.computeVertexNormals();
  const nrm=geo.attributes.normal, col=new Float32Array(pos.count*3), c=new THREE.Color();
  for(let i=0;i<pos.count;i++){ const y=pos.getY(i), sl=1-nrm.getY(i);
    if(y<1) c.setHex(0x3a3a30); else if(sl>0.35) c.setHex(0x6d6a62).lerp(new THREE.Color(0x3d4a2f),clamp(1-(sl-0.35)*3,0,1)); else c.setHex(0x3d5530).offsetHSL(0,0,(vnoise(pos.getX(i)/40,pos.getZ(i)/40)-0.5)*0.08);
    col[3*i]=c.r; col[3*i+1]=c.g; col[3*i+2]=c.b; }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.97,metalness:0})));
  const water=mesh(new THREE.PlaneGeometry(S,S),new THREE.MeshStandardMaterial({color:0x2f4c5c,roughness:0.06,metalness:0.55}),[0,0.9,0],[-Math.PI/2,0,0]); g.add(water);
  // forest: thousands of trees on the gentle slopes
  const tl=[]; for(let i=0;i<5200;i++){ const x=(r()-0.5)*1900, z=(r()-0.5)*1900-150, y=natH(x,z); if(y<3||y>330) continue;
    const e=2, sl=Math.abs(natH(x+e,z)-natH(x-e,z))+Math.abs(natH(x,z+e)-natH(x,z-e)); if(sl>3.2) continue; tl.push([x,z,12+r()*10,y-1]); }
  for(let i=0;i<14;i++){ const a=r()*6.28, d=r()*13, x=NAT.lake.x+Math.cos(a)*d, z=NAT.lake.z+Math.sin(a)*d; tl.push([x,z,11+r()*8,natH(x,z)-0.5]); }
  NAT.island=new V3(NAT.lake.x,natH(NAT.lake.x,NAT.lake.z),NAT.lake.z);
  const forest=treeField(tl,'summer',r); g.add(forest); NAT.forest=forest;
  // the 400 ft limit is measured from the ground under the drone, so in the hills it follows the terrain
  const cg=new THREE.PlaneGeometry(S,S,110,110); cg.rotateX(-Math.PI/2); const cp=cg.attributes.position;
  for(let i=0;i<cp.count;i++) cp.setY(i,Math.max(0.9,natH(cp.getX(i),cp.getZ(i)))+CEIL);
  const cs=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:new THREE.Color(1.0,0.62,0.2),transparent:true,opacity:0.07,depthWrite:false,side:THREE.DoubleSide})); onlyMain(cs); g.add(cs);
  // overlook rock with a person on it (for the pull-back)
  const ox=NAT.rx(330)+150, oz=330, oy=natH(ox,oz); NAT.look=new V3(ox,oy,oz);
  g.add(mesh(new THREE.DodecahedronGeometry(9,0),new THREE.MeshStandardMaterial({color:0x7d7a72,roughness:0.9,flatShading:true}),[ox,oy-2,oz]));
  const person=grp(mesh(new THREE.CapsuleGeometry(0.32,1.05,4,10),new THREE.MeshStandardMaterial({color:0xd0532c,roughness:0.7}),[0,1.0,0]),mesh(new THREE.SphereGeometry(0.24,12,8),new THREE.MeshStandardMaterial({color:0xc9a27e}),[0,1.85,0]));
  person.position.set(ox,oy+5.4,oz); person.scale.setScalar(1.6); g.add(person); NAT.person=person;
  // a kayak that crosses the lake north of the island during the people shot
  const kay=new THREE.Group(), hull=mesh(new THREE.SphereGeometry(1,22,10),new THREE.MeshStandardMaterial({color:0xe2572a,roughness:0.45}),[0,0.05,0]); hull.scale.set(0.4,0.2,2.3); kay.add(hull);
  kay.add(mesh(new THREE.CapsuleGeometry(0.22,0.45,4,8),new THREE.MeshStandardMaterial({color:0x2d5d8a,roughness:0.7}),[0,0.55,0.15]));
  kay.add(mesh(new THREE.SphereGeometry(0.15,10,8),new THREE.MeshStandardMaterial({color:0xc9a27e}),[0,1.0,0.15]));
  const pmat=new THREE.MeshStandardMaterial({color:0x1d1f22,roughness:0.4}), paddle=grp(mesh(cylX(0.025,2.3,6),pmat),mesh(box(0.36,0.02,0.17),pmat,[1.15,0,0]),mesh(box(0.36,0.02,0.17),pmat,[-1.15,0,0]));
  paddle.position.set(0,0.62,0.35); kay.add(paddle); kay.userData.paddle=paddle;
  const wk=new THREE.BufferGeometry(); wk.setAttribute('position',new THREE.Float32BufferAttribute([0,0.06,-2.2, 3.2,0.06,-16, -3.2,0.06,-16],3));
  const wake=new THREE.Mesh(wk,new THREE.MeshBasicMaterial({color:0xdfe9ee,transparent:true,opacity:0.16,depthWrite:false,side:THREE.DoubleSide})); kay.add(wake);
  kay.rotation.y=Math.PI/2; kay.visible=false; g.add(kay); NAT.kayak=kay;
  // fog: soft sheets lying in the valley
  const fogTex=canvasTex(512,512,(x,w,h)=>{ const rr=rng(3); for(let i=0;i<260;i++){ const px=rr()*w, py=rr()*h, rad=30+rr()*90; const gg=x.createRadialGradient(px,py,0,px,py,rad); gg.addColorStop(0,'rgba(255,255,255,.35)'); gg.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=gg; x.fillRect(0,0,w,h); } });
  const fogG=new THREE.Group(); [14,24,36,50].forEach((y,i)=>{ const f=mesh(new THREE.PlaneGeometry(2400,2400),new THREE.MeshBasicMaterial({map:fogTex,color:0xfff6ee,transparent:true,opacity:0.75-i*0.12,depthWrite:false,side:THREE.DoubleSide}),[i*40,y,0],[-Math.PI/2,0,i]); fogG.add(f); });
  g.add(fogG); NAT.fog=fogG;
  return g;
}
// where a person on the overlook rock reads as small against the valley: the drone needs open air, a clear line to them, and low ground behind them
function ridgeSetup(){
  if(NAT.ridge) return NAT.ridge;
  const H=NAT.person.position.clone().add(new V3(0,2.6,0)); let best=null;
  for(let i=0;i<36;i++){ const a=i/36*Math.PI*2, d=new V3(Math.sin(a),0,Math.cos(a)), p=H.clone().addScaledVector(d,110); p.y=H.y+6;
    if(natH(p.x,p.z)>p.y-20) continue;
    let ok=true; for(let s=8;s<=110;s+=6){ const q=H.clone().addScaledVector(d,s); if(natH(q.x,q.z)>lerp(H.y,p.y,s/110)-2.5){ ok=false; break; } } if(!ok) continue;
    let bg=0; for(let s=80;s<=640;s+=40){ const q=H.clone().addScaledVector(d,-s); bg+=Math.max(0,natH(q.x,q.z)); }
    if(!best||bg<best.bg) best={d,bg}; }
  const d=best?best.d:new V3(1,0,0);
  NAT.ridge={H,d,side:new V3(d.z,0,-d.x)}; return NAT.ridge;
}

// ---- farm country, for the patterns from above: a patchwork of fields, an orchard, round hay bales, a tree line and a winding creek.
// Every farm shot is at golden hour, so the long shadows are painted into the ground from that sun. The hay field and the creek
// get their own sharper ground sheets, so a bale's or a person's shadow still reads from 60 m up.
const FARM={S:1400, creekZ:x=>-470+30*Math.sin(x/32)+10*Math.sin(x/13+1.3)};
function buildFarm(){
  const g=new THREE.Group(), r=rng(77), S=FARM.S, TS=2048, k=TS/S;
  const sd=new V3(...TOD.golden.sunDir).normalize(), sl=1/Math.tan(Math.asin(sd.y)), dir=new V2(-sd.x,-sd.z).normalize(), ang=Math.atan2(dir.y,dir.x);
  const A={x0:-330,z0:-300,x1:-30,z1:-25}, B={x0:30,z0:-300,x1:330,z1:-25}, C={x0:-330,z0:30,x1:-30,z1:300}, Dd={x0:30,z0:30,x1:330,z1:300};
  const CR={x0:-360,x1:360,z0:-545,z1:-395}, cz=FARM.creekZ, CW=7;
  const trees=[], bales=[], boxes=[];
  for(let x=Dd.x0+10;x<=Dd.x1-8;x+=14) for(let z=Dd.z0+10;z<=Dd.z1-8;z+=14) if(r()>0.03) trees.push([x+(r()-0.5)*0.8,z+(r()-0.5)*0.8,10.5+r()*2]);   // the orchard grid
  for(let z=C.z0-6;z<=C.z1+6;z+=4.5+r()*3) trees.push([C.x0-12+(r()-0.5)*6,z,14+r()*8]);   // tree line west of the hay field: its shadows stripe the stubble
  for(let x=-330;x<=330;x+=6+r()*6) if(Math.abs(x)>14) trees.push([x,-312-r()*6,11+r()*7]);   // hedgerow north of the crops
  for(let x=CR.x0-300;x<=CR.x1+300;x+=5+r()*7){ if(r()<0.28) continue; const z=cz(x), dz=(cz(x+1)-cz(x-1))/2, n=Math.hypot(1,dz), side=r()<0.5?1:-1, off=CW/2+3+r()*7;   // trees along both banks of the creek
    trees.push([x-side*dz/n*off,z+side*off/n,12+r()*9]); }
  for(let i=0;i<40;i++){ const x=(r()-0.5)*1250, z=(r()-0.5)*1250; if(Math.abs(x)<350&&Math.abs(z)<330) continue; if(Math.abs(x)<10||Math.abs(z-2)<10||Math.abs(z-cz(x))<40) continue; trees.push([x,z,12+r()*8]); }
  const woods=[]; for(let i=0;i<2400;i++){ const a=r()*6.283, d=690+r()*520, x=Math.cos(a)*d, z=Math.sin(a)*d; if(Math.abs(x)<14||Math.abs(z-2)<14||Math.abs(z-cz(x))<30) continue; woods.push([x,z,13+r()*9]); }
  for(let x=C.x0+16;x<C.x1-6;x+=21) for(let z=C.z0+14+r()*10;z<C.z1-8;z+=17+r()*12) bales.push([x+(r()-0.5)*3,z,(r()-0.5)*0.5]);   // round bales along the mowing stripes
  const friend=new V3(-226,0,186);   // standing among the bales: their long shadow is part of the pattern
  boxes.push([-150,412,26,15,11],[-112,384,13,11,8]);   // the barn and the house: [x,z,w(x),d(z),h]
  const all=trees.concat(woods);
  // every shadow, solid black on one sheet (so overlaps don't double up), then laid on the ground at half strength
  function shadows(ctx,P,kk,W2,H2){
    const sc=document.createElement('canvas'); sc.width=W2; sc.height=H2; const s=sc.getContext('2d'); s.fillStyle=s.strokeStyle='#000'; s.lineCap='round';
    const ell=(cx,cz2,along,across)=>{ const [px,py]=P(cx,cz2); if(px<-200||py<-200||px>W2+200||py>H2+200) return; s.save(); s.translate(px,py); s.rotate(ang); s.beginPath(); s.ellipse(0,0,along*kk,Math.max(0.6,across*kk),0,0,7); s.fill(); s.restore(); };
    const line=(x0,z0,x1,z1,w)=>{ const [a0,b0]=P(x0,z0), [a1,b1]=P(x1,z1); if(Math.max(a0,a1)<-200||Math.min(a0,a1)>W2+200||Math.max(b0,b1)<-200||Math.min(b0,b1)>H2+200) return; s.lineWidth=Math.max(0.8,w*kk); s.beginPath(); s.moveTo(a0,b0); s.lineTo(a1,b1); s.stroke(); };
    all.forEach(([tx,tz,h])=>{ const ch=h*0.62, cr=h*0.37, off=ch*sl; ell(tx+dir.x*off,tz+dir.y*off,cr*1.9,cr); line(tx,tz,tx+dir.x*(off-cr),tz+dir.y*(off-cr),h*0.07); });
    bales.forEach(([bx,bz])=>ell(bx+dir.x*0.85*sl,bz+dir.y*0.85*sl,0.85*sl+0.5,0.72));
    { const h=1.8*1.25; line(friend.x,friend.z,friend.x+dir.x*h*sl*0.88,friend.z+dir.y*h*sl*0.88,0.42); ell(friend.x+dir.x*h*sl*0.93,friend.z+dir.y*h*sl*0.93,0.55,0.3); }
    boxes.forEach(([bx,bz,w,d,h])=>{ const c=[[bx-w/2,bz-d/2],[bx+w/2,bz-d/2],[bx+w/2,bz+d/2],[bx-w/2,bz+d/2]], o=[dir.x*h*sl,dir.y*h*sl];
      for(let i=0;i<4;i++){ const a0=c[i], a1=c[(i+1)%4]; s.beginPath(); [[a0[0],a0[1]],[a1[0],a1[1]],[a1[0]+o[0],a1[1]+o[1]],[a0[0]+o[0],a0[1]+o[1]]].forEach((q,j)=>{ const [px,py]=P(q[0],q[1]); j?s.lineTo(px,py):s.moveTo(px,py); }); s.fill(); } });
    ctx.save(); ctx.globalAlpha=0.5; try{ ctx.filter='blur('+Math.max(1,kk*0.35).toFixed(1)+'px)'; }catch(e){} ctx.drawImage(sc,0,0); ctx.restore();
  }
  function hay(x,P,kk){ for(let i=0;i*7<C.x1-C.x0;i++){ const [px,py]=P(C.x0+i*7,C.z0); x.fillStyle=i%2?'#bea86a':'#ad9757'; x.fillRect(px,py,7*kk+1,(C.z1-C.z0)*kk); }
    for(let i=0;i<900;i++){ const [px,py]=P(C.x0+r()*(C.x1-C.x0),C.z0+r()*(C.z1-C.z0)); x.fillStyle=r()<0.5?'rgba(90,70,30,.08)':'rgba(240,220,160,.08)'; x.beginPath(); x.ellipse(px,py,(1+r()*3)*kk,(0.5+r()*1.5)*kk,0,0,7); x.fill(); } }
  function creek(x,P,kk){ const path=w=>{ x.beginPath(); for(let xx=CR.x0-400;xx<=CR.x1+400;xx+=2){ const [px,py]=P(xx,cz(xx)); xx===CR.x0-400?x.moveTo(px,py):x.lineTo(px,py); } x.lineWidth=w*kk; x.stroke(); };
    x.lineCap=x.lineJoin='round'; x.strokeStyle='#4f5b33'; path(CW+6); x.strokeStyle='#8f7b55'; path(CW+2.5); x.strokeStyle='#3c5a58'; path(CW); x.strokeStyle='rgba(150,180,170,.25)'; path(CW*0.35);
    for(let xx=CR.x0-400;xx<=CR.x1+400;xx+=3){ const c2=(cz(xx+3)-2*cz(xx)+cz(xx-3))/9; if(Math.abs(c2)<0.05) continue; const [px,py]=P(xx,cz(xx)+Math.sign(c2)*CW*0.42); x.fillStyle='rgba(214,196,150,.35)'; x.beginPath(); x.ellipse(px,py,3.4*kk,1.1*kk,Math.atan((cz(xx+1)-cz(xx-1))/2),0,7); x.fill(); } }   // pale sandbars on the inside of each bend
  const tex=canvasTex(TS,TS,(x)=>{
    const P=(xx,zz)=>[(xx+S/2)*k,(zz+S/2)*k];
    x.fillStyle='#5f6b3b'; x.fillRect(0,0,TS,TS);
    for(let i=0;i<2200;i++){ const px=r()*TS, py=r()*TS; x.fillStyle=r()<0.5?`rgba(38,48,22,${0.05+r()*0.08})`:`rgba(132,140,78,${0.05+r()*0.07})`; x.beginPath(); x.ellipse(px,py,6+r()*34,4+r()*22,r()*3,0,7); x.fill(); }
    const field=(F,fill,fn)=>{ const [a,b]=P(F.x0,F.z0); x.save(); x.beginPath(); x.rect(a,b,(F.x1-F.x0)*k,(F.z1-F.z0)*k); x.clip(); x.fillStyle=fill; x.fillRect(a,b,(F.x1-F.x0)*k,(F.z1-F.z0)*k); fn(); x.restore(); };
    // A: contour rows of a green crop on red Georgia clay, curving with the land
    field(A,'#9a5a3d',()=>{ x.strokeStyle='#5d7c35'; x.lineWidth=2.1*k; x.lineCap='round';
      for(let i=-8;i<80;i++){ x.beginPath(); for(let xx=A.x0-10;xx<=A.x1+10;xx+=5){ const zz=A.z0+i*4+13*Math.sin(xx/74+i*0.025)+5*Math.sin(xx/27+0.7); const [px,py]=P(xx,zz); if(xx===A.x0-10) x.moveTo(px,py); else x.lineTo(px,py); } x.stroke(); } });
    // B: straight rows at an angle (cotton or peanuts)
    field(B,'#a8724e',()=>{ const [cx,cy]=P((B.x0+B.x1)/2,(B.z0+B.z1)/2); x.translate(cx,cy); x.rotate(-0.62); x.strokeStyle='#7d9046'; x.lineWidth=1.9*k;
      for(let i=-70;i<=70;i++){ x.beginPath(); x.moveTo(-400*k,i*3.6*k); x.lineTo(400*k,i*3.6*k); x.stroke(); } });
    field(C,'#b7a15f',()=>hay(x,P,k));
    field(Dd,'#61733e',()=>{ for(let xx=Dd.x0+3;xx<Dd.x1;xx+=14){ const [px,py]=P(xx,Dd.z0); x.fillStyle='#738650'; x.fillRect(px,py,8*k,(Dd.z1-Dd.z0)*k); } });
    creek(x,P,k);
    x.fillStyle='#c4a378'; let [a,b]=P(-4,-700); x.fillRect(a,b,8*k,S*k); [a,b]=P(-700,-2); x.fillRect(a,b,S*k,8*k);
    [a,b]=P(-180,370); x.fillStyle='#a79a86'; x.fillRect(a,b,110*k,70*k);
    [a,b]=P(230,430); x.fillStyle='#4a5a3a'; x.beginPath(); x.ellipse(a,b,44*k,34*k,0.3,0,7); x.fill(); x.fillStyle='#2e4654'; x.beginPath(); x.ellipse(a,b,39*k,29*k,0.3,0,7); x.fill();
    shadows(x,P,k,TS,TS);
  });
  // sharper sheets laid just above the ground where the camera looks closest
  const sheet=(R,W2,draw)=>{ const kk=W2/(R.x1-R.x0), H2=Math.round((R.z1-R.z0)*kk), P=(xx,zz)=>[(xx-R.x0)*kk,(zz-R.z0)*kk];
    const t=canvasTex(W2,H2,(x)=>{ draw(x,P,kk); shadows(x,P,kk,W2,H2); }); t.anisotropy=renderer.capabilities.getMaxAnisotropy();
    g.add(mesh(new THREE.PlaneGeometry(R.x1-R.x0,R.z1-R.z0),new THREE.MeshStandardMaterial({map:t,roughness:0.97,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),[(R.x0+R.x1)/2,0.05,(R.z0+R.z1)/2],[-Math.PI/2,0,0])); };
  sheet(C,2048,(x,P,kk)=>{ x.fillStyle='#b7a15f'; x.fillRect(0,0,x.canvas.width,x.canvas.height); hay(x,P,kk); });
  sheet(CR,4096,(x,P,kk)=>{ x.fillStyle='#5f6b3b'; x.fillRect(0,0,x.canvas.width,x.canvas.height);
    for(let i=0;i<1600;i++){ const px=r()*x.canvas.width, py=r()*x.canvas.height; x.fillStyle=r()<0.5?`rgba(38,48,22,${0.05+r()*0.08})`:`rgba(132,140,78,${0.05+r()*0.07})`; x.beginPath(); x.ellipse(px,py,(3+r()*14)*kk,(2+r()*9)*kk,r()*3,0,7); x.fill(); }
    creek(x,P,kk); });
  tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  g.add(mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({color:0x485a30,roughness:1}),[0,-0.08,0],[-Math.PI/2,0,0]));
  g.add(mesh(new THREE.PlaneGeometry(S,S),new THREE.MeshStandardMaterial({map:tex,roughness:0.97,metalness:0}),[0,0,0],[-Math.PI/2,0,0]));
  const pond=mesh(new THREE.CircleGeometry(1,40),new THREE.MeshStandardMaterial({color:0x2f4c5c,roughness:0.06,metalness:0.55}),[230,0.12,430],[-Math.PI/2,0,-0.3]); pond.scale.set(39,29,1); g.add(pond);
  g.add(treeField(all.map(t=>[t[0],t[1],t[2],0]),'summer',r));
  const bg=new THREE.CylinderGeometry(0.8,0.8,1.35,16); bg.rotateZ(Math.PI/2);
  const bm=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({color:0xc6a65a,roughness:1}),bales.length), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), one=new V3(1,1,1);
  bales.forEach(([bx,bz,yaw],i)=>{ q.setFromAxisAngle(new V3(0,1,0),yaw+Math.PI/2); m4.compose(new V3(bx,0.8,bz),q,one); bm.setMatrixAt(i,m4); }); g.add(bm);
  const red=new THREE.MeshStandardMaterial({color:0x8e2f24,roughness:0.85}), tin=new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.45,metalness:0.6}), white=new THREE.MeshStandardMaterial({color:0xe7e2d6,roughness:0.8});
  const gable=(w,d,h,rise,mat,roof,x0,z0)=>{ g.add(mesh(box(w,h,d),mat,[x0,h/2,z0])); const sh=new THREE.Shape(); sh.moveTo(-d/2-0.6,0); sh.lineTo(d/2+0.6,0); sh.lineTo(0,rise); sh.lineTo(-d/2-0.6,0);
    const rg=new THREE.ExtrudeGeometry(sh,{depth:w+1,bevelEnabled:false}); rg.translate(0,0,-(w+1)/2); rg.rotateY(Math.PI/2); g.add(mesh(rg,roof,[x0,h,z0])); };
  gable(26,15,8,4.5,red,tin,-150,412); gable(13,11,5.5,3,white,new THREE.MeshStandardMaterial({color:0x3d4148,roughness:0.7}),-112,384);
  g.add(mesh(cylY(3.2,15,20),tin,[-130,7.5,426])); g.add(mesh(new THREE.SphereGeometry(3.2,20,10,0,Math.PI*2,0,Math.PI/2),tin,[-130,15,426]));
  const pm=new THREE.MeshStandardMaterial({color:0x2f6f8e,roughness:0.75}), skin=new THREE.MeshStandardMaterial({color:0xc9a27e,roughness:0.8});
  const person=grp(mesh(new THREE.CapsuleGeometry(0.26,0.95,4,10),pm,[0,0.85,0]),mesh(new THREE.SphereGeometry(0.17,12,8),skin,[0,1.62,0]));
  person.position.copy(friend); person.scale.setScalar(1.25); g.add(person);
  FARM.A=A; FARM.B=B; FARM.C=C; FARM.D=Dd; FARM.friend=friend;
  return g;
}

// ---- the drone as seen in the worlds (larger than life so you can find it), its flight path and view cone
const proxy=new THREE.Group(); world.add(proxy);
(function(){ const m=new THREE.MeshStandardMaterial({color:0x8a8e95,roughness:0.4,metalness:0.4}), pm=new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:0.35,depthWrite:false});
  proxy.add(mesh(box(1.1,0.5,2.2),m)); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz])=>{ proxy.add(mesh(box(1.6,0.18,0.25),m,[sx*0.9,0,sz*0.95],[0,sx*sz*0.6,0])); proxy.add(mesh(new THREE.CircleGeometry(0.85,24),pm,[sx*1.6,0.18,sz*1.5],[-Math.PI/2,0,0])); });
  const bm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.5,1.4,0.4)}); const b=mesh(new THREE.SphereGeometry(0.35,10,8),bm,[0,0.4,0]); b.layers.enable(GLOW); proxy.add(b);
  proxy.add(mesh(new THREE.SphereGeometry(0.32,12,8),new THREE.MeshStandardMaterial({color:0x222,roughness:0.2}),[0,-0.3,1.15]));
})();
proxy.scale.setScalar(2.4);
const pathLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:new THREE.Color(2.2,1.3,0.4),dashSize:6,gapSize:4,transparent:true,opacity:0.9,depthWrite:false}));
world.add(pathLine);
const viewCone=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:new THREE.Color(0.6,1.4,2.2),transparent:true,opacity:0.65,depthWrite:false}));
world.add(viewCone);
const pipCam=new THREE.PerspectiveCamera(44.1,16/9,0.5,6000);
function onlyMain(o){ o.traverse(c=>{ c.layers.set(MAINONLY); }); }
onlyMain(proxy); onlyMain(pathLine); onlyMain(viewCone); pathLine.layers.enable(GLOW);

// ---- flight moves: each returns where the drone is, which way it faces (yaw, 0 = north/−z) and the gimbal angle, for t in 0..1
const LOOK=(from,to)=>{ const d=to.clone().sub(from); return {yaw:Math.atan2(-d.x,-d.z),pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))}; };
const MOVES={
  reveal(t){ const k=ease(t), p=new V3(-300,lerp(5,96,k),lerp(318,282,k)); const l=LOOK(p,new V3(0,70,-150)); return {p,yaw:l.yaw,pitch:lerp(0,-5,k)*DEG}; },
  // straight up over the parking deck it took off from, turning slowly
  topdown(t){ const k=ease(t); return {p:new V3(-90,lerp(18,112,k),180),yaw:lerp(0,45,k)*DEG,pitch:-90*DEG}; },
  trails(t){ const p=new V3(CITY.hwyX(150)-50+Math.sin(t*6.28)*0.8,74,150); const l=LOOK(p,new V3(150,30,-300)); return {p,yaw:l.yaw,pitch:-12*DEG}; },
  vertical(t){ const p=new V3(lerp(-150,-40,t),100,300); const l=LOOK(p,new V3(0,110,-150)); return {p,yaw:l.yaw,pitch:3*DEG}; },
  fogrise(t){ const k=ease(t), z=lerp(230,200,k), p=new V3(NAT.rx(z),lerp(30,112,k),z); return {p,yaw:0,pitch:lerp(-3,-9,k)*DEG}; },
  skim(t){ const z=lerp(470,150,t), y=t<0.6?5:lerp(5,26,ease((t-0.6)/0.4)), x=NAT.rx(z), dx=NAT.rx(z-5)-x; return {p:new V3(x,y,z),yaw:Math.atan2(-dx,5),pitch:(t<0.55?-24:lerp(-24,-2,ease((t-0.55)/0.45)))*DEG}; },
  canopy(t){ const z=lerp(-60,-140,t), x=NAT.rx(z)+42; return {p:new V3(x,Math.max(0.9,natH(x,z))+110,z),yaw:lerp(0,70,t)*DEG,pitch:-90*DEG}; },
  pano(t){ const x=NAT.rx(-260)+230, z=-260; return {p:new V3(x,Math.max(natH(x,z),0)+110,z),yaw:lerp(-80,100,ease(t))*DEG,pitch:-6*DEG}; },
  dronie(t){ const k=ease(t), L=NAT.look, head=L.clone().add(new V3(0,8,0)), away=new V3(-0.75,0,-0.66).normalize();
    const p=head.clone().addScaledVector(away,lerp(7,140,k)); p.y=head.y+lerp(2,74,k); const l=LOOK(p,head); return {p,yaw:l.yaw,pitch:l.pitch}; },
  orbit(t){ const c=NAT.island, a=lerp(150,330,t)*DEG, p=new V3(c.x+Math.sin(a)*105,c.y+40,c.z+Math.cos(a)*105); const l=LOOK(p,c.clone().add(new V3(0,6,0))); return {p,yaw:l.yaw,pitch:l.pitch}; },
  // people: an arc around a friend on a rooftop, over the roof and never over them, so the skyline slides behind
  rooftop(t){ const R=CITY.roof, a=lerp(-30,30,ease(t))*DEG, p=R.head.clone().add(new V3(Math.sin(a)*21,0,Math.cos(a)*21)); p.y=R.y+5.5; const l=LOOK(p,R.head); return {p,yaw:l.yaw,pitch:l.pitch+5*DEG}; },
  // people: alongside a kayak, off to one side, matching its speed
  kayak(t){ const k=KAYAK(t), p=new V3(k.x-9+18*t,12,k.z+19); const l=LOOK(p,k.clone().add(new V3(4,0.6,0))); return {p,yaw:l.yaw,pitch:l.pitch}; },
  // people: far out from a friend on the overlook, so they're a speck on the left third against the valley
  ridge(t){ const R=ridgeSetup(), s=lerp(-28,28,t), p=R.H.clone().addScaledVector(R.d,110).addScaledVector(R.side,s); p.y=Math.max(R.H.y+6,natH(p.x,p.z)+20);
    const l=LOOK(p,R.H.clone().addScaledVector(R.side,s-27).add(new V3(0,-5,0))); return {p,yaw:l.yaw,pitch:l.pitch}; },
  // patterns: straight down over contour rows, drifting across the road into straight rows
  rows(t){ return {p:new V3(lerp(-170,170,t),90,lerp(-110,-210,t)),yaw:lerp(28,40,t)*DEG,pitch:-90*DEG}; },
  // patterns: straight down where a tree line's shadows stripe a hay field full of round bales (and one friend)
  shadows(t){ return {p:new V3(lerp(-300,-165,t),62,162),yaw:-90*DEG,pitch:-90*DEG}; },   // 24 m to one side of the friend, never above them
  // patterns: straight down over a winding creek, flying along it so it snakes through the frame
  ribbon(t){ const x=lerp(-230,230,t); return {p:new V3(x,105,-470+6*Math.sin(t*3)),yaw:-90*DEG,pitch:-90*DEG}; },
  // timelapse: a Hyperlapse Circle round the tallest Midtown tower. At a very low speed it flies only a short arc of a wide circle, so it stays over the park lake
  tlcircle(t){ const c=tlCircle(), a=c.a0+lerp(-7,7,t)*DEG, p=new V3(c.x+Math.sin(a)*c.R,88,c.z+Math.cos(a)*c.R); const l=LOOK(p,c.look); return {p,yaw:l.yaw,pitch:l.pitch}; },
  // timelapse: a still hover in Free mode above the fog, looking up the valley
  tlhover(){ const z=205; return {p:new V3(NAT.rx(z),100,z),yaw:0,pitch:-4*DEG}; },
  // timelapse: one saved Waypoint route up the valley, flown in summer and again in fall
  tlroute(t){ const z=lerp(80,-100,t), x=NAT.rx(z)+18, dx=NAT.rx(z-5)-NAT.rx(z); return {p:new V3(x,Math.max(0.9,natH(x,z))+95,z),yaw:Math.atan2(-dx,5),pitch:-10*DEG}; }
};
function KAYAK(t){ return new V3(lerp(-372,-228,t),0.9,170); }
// the Circle: centred on the tallest tower, its radius reaching the park lake
function tlCircle(){ if(CITY.circle) return CITY.circle; const T=CITY.tall, L=CITY.lake, dx=L.x-T.x, dz=L.z-T.z;
  return CITY.circle={x:T.x,z:T.z,R:Math.hypot(dx,dz),a0:Math.atan2(dx,dz),look:new V3(T.x,T.h*0.45,T.z)}; }
// where the big view watches each move from: [camera, target]
const VIEWS={
  reveal:()=>[[-600,190,600],[-220,50,120]],
  trails:()=>[[CITY.hwyX(400)-170,170,520],[230,40,-60]],
  vertical:()=>[[-430,240,640],[-70,80,90]],
  topdown:()=>[[-360,220,450],[-90,55,180]],
  fogrise:()=>{ const x=NAT.rx(215); return [[x+360,200,560],[x,55,170]]; },
  skim:()=>{ const x=NAT.rx(320); return [[x+330,170,560],[x,15,300]]; },
  canopy:()=>{ const x=NAT.rx(-100)+42, y=Math.max(0.9,natH(x,-100)); return [[x+330,y+300,240],[x,y+50,-100]]; },
  pano:()=>{ const x=NAT.rx(-260)+230, y=Math.max(0,natH(x,-260))+110; return [[x+300,y+140,80],[x,y-30,-260]]; },
  dronie:()=>{ const L=NAT.look; return [[L.x+260,L.y+140,L.z+180],[L.x-60,L.y+30,L.z-50]]; },
  orbit:()=>{ const c=NAT.island; return [[c.x+340,c.y+230,c.z+360],[c.x,c.y+15,c.z]]; },
  rooftop:()=>{ const R=CITY.roof.head; return [[R.x-130,R.y+70,R.z+190],[R.x,R.y+12,R.z-20]]; },
  kayak:()=>[[-180,90,420],[-300,5,180]],
  ridge:()=>{ const R=ridgeSetup(), c=R.H.clone().addScaledVector(R.d,55), p=c.clone().addScaledVector(R.side,230).addScaledVector(R.d,60); p.y=R.H.y+90; return [[p.x,p.y,p.z],[c.x,R.H.y,c.z]]; },
  rows:()=>[[80,300,230],[-30,40,-165]],
  shadows:()=>[[-40,230,430],[-235,25,180]],
  ribbon:()=>[[60,250,-160],[0,30,-470]],
  tlcircle:()=>{ const c=tlCircle(), ux=Math.sin(c.a0), uz=Math.cos(c.a0), d=c.R+340, m=c.R*0.5; return [[c.x+ux*d-uz*170,240,c.z+uz*d+ux*170],[c.x+ux*m,70,c.z+uz*m]]; },
  tlhover:()=>{ const x=NAT.rx(215); return [[x+360,200,560],[x,55,170]]; },
  tlroute:()=>{ const x=NAT.rx(-10)+18; return [[x+340,330,250],[x,40,-10]]; }
};
function camDir(yaw,pitch){ return new V3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)); }

function ensureWorld(kind){
  if(!W.built[kind]){ const g=(kind==='city'?buildCity:kind==='farm'?buildFarm:buildNature)(); W[kind]=g; world.add(g); W.built[kind]=true; }
  if(!ceilSheet){ ceilSheet=mesh(new THREE.PlaneGeometry(5000,5000),new THREE.MeshBasicMaterial({color:new THREE.Color(1.0,0.62,0.2),transparent:true,opacity:0.07,depthWrite:false,side:THREE.DoubleSide}),[0,CEIL,0],[-Math.PI/2,0,0]); onlyMain(ceilSheet); world.add(ceilSheet); }
  ['city','nature','farm'].forEach(w=>{ if(W[w]) W[w].visible=kind===w; }); ceilSheet.visible=kind!=='nature';   // flat ground: one flat 400 ft sheet
}
let todNow=null;
function applyTod(k,shot){
  const T=TOD[k]; todNow=k;
  scene.background=skyFor(k); scene.environment=envFor(k); scene.fog=new THREE.Fog(T.fog,T.fogN,T.fogF);
  sun.color.setHex(T.sun[0]); sun.intensity=T.sun[1]; sun.position.set(T.sunDir[0],T.sunDir[1],T.sunDir[2]).multiplyScalar(1000);
  hemi.color.setHex(T.hemi[0]); hemi.groundColor.setHex(T.hemi[1]); hemi.intensity=T.hemi[2];
  winMats.forEach(m=>m.emissiveIntensity=T.win);
  cityLightMats.forEach(m=>{ m.opacity=T.lights; m.transparent=true; m.visible=T.lights>0.01; });
  if(NAT.fog){ NAT.fog.visible=k==='fog'; NAT.fog.position.y=0;   // a timelapse shot sinks and thins the fog sheets: put them back
    NAT.fog.children.forEach(f=>{ const u=f.userData; if(u.op0==null) u.op0=f.material.opacity; else f.material.opacity=u.op0; }); }
  if(NAT.forest) setSeason(NAT.forest,k==='fall'?'fall':'summer');
}
function setStudio(on){
  studio.visible=on; rig.visible=on; fx.visible=on; world.visible=!on; sun.visible=!on; key.visible=on; rim.visible=on;
  if(on){ scene.background=studioBg; scene.fog=null; scene.environment=studioEnv; hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0x1a1a1a); hemi.intensity=0.35; if(bloomPass){ bloomPass.strength=0.95; } }
  else { scene.environment=null; if(bloomPass){ bloomPass.strength=0.8; } }
}

/* ---------- Hyperlapse shots: time passes while the drone flies ----------
   applyTodMix(a,b,k) blends two TOD presets, k from 0 to 1 over the shot. A texture set as scene.background is turned into
   a cube map once and cached, so it can't be repainted; instead the blended sky is painted into one small CanvasTexture on a
   dome that follows whichever camera is drawing, and repainted only when k has moved more than 0.01. Reflections stay on
   the first preset's PMREM map until halfway, then switch to the second's: both are built when the shot is picked, never
   per frame. Nothing in the per-frame path allocates. Leaving the shot runs the plain applyTod, so no blend survives. */
const TL_FPS=24, TL_TRAFFIC=8;   // the app's clip in the Mini 5 Pro tutorial is 24 fps; traffic runs 8× on these shots
const TL={on:false,a:null,b:null,k:-1,skyK:-1,speed:1,cloudT:0,fog:new THREE.Fog(0xffffff,1,2),cloudCol:new THREE.Color(),cloudOp:0,fs:null,ff:null};
const CLOUD_TINT={day:['#f2f3f6',0.85],golden:['#fff3e6',0.8],blue:['#4e4b6c',0.6],fog:['#e6e1e2',0.8],fall:['#f2f3f6',0.85]};   // lit and light by day, dark against a blue-hour sky
const PRE={};
function pre(k){ if(PRE[k]) return PRE[k]; const T=TOD[k], C=CLOUD_TINT[k]||CLOUD_TINT.day, sk=skyFor(k).image;
  return PRE[k]={rows:sk.getContext('2d').getImageData(0,0,1,sk.height).data,   // the plain sky's own pixels, zenith to nadir
    fog:new THREE.Color(T.fog),sun:new THREE.Color(T.sun[0]),dir:new V3(T.sunDir[0],T.sunDir[1],T.sunDir[2]),hemi:new THREE.Color(T.hemi[0]),ground:new THREE.Color(T.hemi[1]),cloud:new THREE.Color(C[0]),cloudOp:C[1]}; }
const skyCanvas=document.createElement('canvas'); skyCanvas.width=2; skyCanvas.height=512;
const skyCtx=skyCanvas.getContext('2d'), skyImg=skyCtx.createImageData(2,512);
const skyMix=new THREE.CanvasTexture(skyCanvas); skyMix.encoding=THREE.sRGBEncoding; skyMix.generateMipmaps=false; skyMix.minFilter=THREE.LinearFilter;
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(3000,24,48),new THREE.MeshBasicMaterial({map:skyMix,side:THREE.BackSide,fog:false,depthTest:false,depthWrite:false}));
skyDome.renderOrder=-10; skyDome.frustumCulled=false; skyDome.visible=false; world.add(skyDome);
// clouds: a few soft sprites high above the ridges, ahead of the drone camera, racing across its view. Shaded undersides keep them readable on a pale sky
const cloudTex=canvasTex(256,128,(x,w,h)=>{ const rr=rng(23); for(let i=0;i<30;i++){ const px=w*(0.2+0.6*rr()), py=h*(0.46+0.18*rr()), rad=h*(0.14+0.2*rr());
  const g=x.createRadialGradient(px,py,0,px,py,rad); g.addColorStop(0,'rgba(255,255,255,.36)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }
  x.globalCompositeOperation='source-atop'; const sh=x.createLinearGradient(0,h*0.3,0,h*0.85); sh.addColorStop(0,'rgba(150,156,170,0)'); sh.addColorStop(1,'rgba(140,146,162,.72)'); x.fillStyle=sh; x.fillRect(0,0,w,h); });
const clouds=new THREE.Group(); clouds.visible=false; world.add(clouds);
{ const rr=rng(31); for(let i=0;i<7;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,opacity:0})), w=480+rr()*320;
  s.scale.set(w,w*0.42,1); s.userData={s:i/7+rr()*0.08,v:0.8+rr()*0.4,h:rr(),e:rr(),op:0.75+rr()*0.25}; clouds.add(s); } }
const CL={c:new V3(),fwd:new V3(),side:new V3(),top:20,span:5600,speed:220};
const badgeEl=$('#dTlBadge'), badgeK=$('#dTlBadgeK'), badgeV=$('#dTlBadgeV');
function setTl(s){
  const on=!!(s&&s.tlTo&&TOD[s.tlTo]&&TOD[s.tod]);
  TL.on=on; TL.a=on?s.tod:null; TL.b=on?s.tlTo:null; TL.k=-1; TL.skyK=-1; TL.speed=on?TL_TRAFFIC:1; TL.cloudT=0;
  skyDome.visible=clouds.visible=on; if(badgeEl) badgeEl.hidden=!on;
  if(!on) return;
  pre(s.tod); pre(s.tlTo); envFor(s.tod); envFor(s.tlTo);
  // the clouds sit ahead of the drone camera's mid-flight view, at heights inside its frame, drifting across it
  const m=MOVES[s.move](0.5); CL.c.copy(m.p); CL.fwd.set(-Math.sin(m.yaw),0,-Math.cos(m.yaw)); CL.side.set(Math.cos(m.yaw),0,-Math.sin(m.yaw)); CL.top=m.pitch/DEG+44.1/2;
  if(badgeEl){ badgeK.textContent=s.tlSpan?'Same route · ':'Hyperlapse · '; badgeV.textContent=s.tlSpan||(s.tlGap+' s gap · 1 s = '+s.tlGap*TL_FPS+' s'); }
}
function paintSky(ra,rb,k){ const d=skyImg.data, W=skyCanvas.width, H=skyCanvas.height;
  for(let y=0;y<H;y++){ const j=y*4, r=ra[j]+(rb[j]-ra[j])*k, g=ra[j+1]+(rb[j+1]-ra[j+1])*k, b=ra[j+2]+(rb[j+2]-ra[j+2])*k;
    for(let x=0;x<W;x++){ const o=(y*W+x)*4; d[o]=r; d[o+1]=g; d[o+2]=b; d[o+3]=255; } }
  skyCtx.putImageData(skyImg,0,0); skyMix.needsUpdate=true; }
// summer into fall: crossfade every tree's colour between the two exact sets setSeason paints
function fadeForest(k){ const cr=NAT.forest.userData.crown;
  if(!TL.fs){ setSeason(NAT.forest,'summer'); TL.fs=cr.instanceColor.array.slice(); setSeason(NAT.forest,'fall'); TL.ff=cr.instanceColor.array.slice(); }
  const a=cr.instanceColor.array, s=TL.fs, f=TL.ff, j=1-k; for(let i=0;i<a.length;i++) a[i]=s[i]*j+f[i]*k; cr.instanceColor.needsUpdate=true; }   // exact summer at 0, exact fall at 1
function applyTodMix(a,b,k){
  const A=pre(a), B=pre(b), TA=TOD[a], TB=TOD[b]; k=clamp(k,0,1); TL.k=k; todNow=k<0.5?a:b;
  if(TL.skyK<0||Math.abs(k-TL.skyK)>0.01||((k===0||k===1)&&k!==TL.skyK)){ TL.skyK=k; paintSky(A.rows,B.rows,k); if(NAT.forest&&a!=='fall'&&b==='fall') fadeForest(k); }
  scene.background=null; scene.environment=envFor(k>0.5?b:a);
  TL.fog.color.lerpColors(A.fog,B.fog,k); TL.fog.near=lerp(TA.fogN,TB.fogN,k); TL.fog.far=lerp(TA.fogF,TB.fogF,k); scene.fog=TL.fog;
  sun.color.lerpColors(A.sun,B.sun,k); sun.intensity=lerp(TA.sun[1],TB.sun[1],k); sun.position.lerpVectors(A.dir,B.dir,k).multiplyScalar(1000);
  hemi.color.lerpColors(A.hemi,B.hemi,k); hemi.groundColor.lerpColors(A.ground,B.ground,k); hemi.intensity=lerp(TA.hemi[2],TB.hemi[2],k);
  const win=lerp(TA.win,TB.win,k), li=lerp(TA.lights,TB.lights,k);
  for(let i=0;i<winMats.length;i++) winMats[i].emissiveIntensity=win;
  for(let i=0;i<cityLightMats.length;i++){ const m=cityLightMats[i]; m.opacity=li; m.visible=li>0.01; }
  if(NAT.fog&&a==='fog'){ const f=NAT.fog, n=f.children.length; f.visible=k<0.99; f.position.y=-24*k;   // sunrise: the fog sinks and thins
    for(let i=0;i<n;i++){ const c=f.children[i]; c.material.opacity=c.userData.op0*(1-k)*(1-0.4*k); } }
  TL.cloudCol.lerpColors(A.cloud,B.cloud,k); TL.cloudOp=lerp(A.cloudOp,B.cloudOp,k);
}
function placeClouds(dt){
  if(st.playing) TL.cloudT+=dt;
  const n=clouds.children.length, span=CL.span;
  for(let i=0;i<n;i++){ const sp=clouds.children[i], u=sp.userData;
    const s=((u.s*span+TL.cloudT*CL.speed*u.v)%span+span)%span, fade=smooth(0,900,s)*smooth(span,span-900,s);
    const e=Math.max(4,CL.top-2.5-9.5*u.e)*DEG, h=320+180*u.h, d=Math.min(4500,h/Math.tan(e));   // 320–500 m above the drone, inside the top of its frame
    sp.position.copy(CL.c).addScaledVector(CL.fwd,d).addScaledVector(CL.side,s-span/2); sp.position.y=CL.c.y+h;
    sp.material.opacity=TL.cloudOp*u.op*fade; sp.material.color.copy(TL.cloudCol); }
}

/* ---------- shots UI ---------- */
const SHOTS=(D.shots||[]).filter(s=>MOVES[s.move]);
const KIND_NAME={city:'City',nature:'Nature',people:'People in places',pattern:'Patterns from above',timelapse:'Hyperlapse'};
const KIND_SHORT={city:'City',nature:'Nature',people:'People',pattern:'Patterns',timelapse:'Timelapse'};
const shotCard=$('#dshot'), pipEl=$('#dpip');
let progress={}, canTick=()=>false;
function syncProgress(){ const fg=window.FieldGuide; if(fg){ progress=fg.progress; canTick=fg.canTick; } renderShotList(); if(st.shot) renderShotCard(); }
window.addEventListener('fg-progress',syncProgress);
function renderShotList(){
  const el=$('#dShotList'); if(!el) return; el.replaceChildren();
  Object.keys(KIND_NAME).forEach(kind=>{
    if(!SHOTS.some(s=>s.kind===kind)) return;
    const h=document.createElement('div'); h.className='label'; h.textContent=KIND_NAME[kind]; el.append(h);
    SHOTS.filter(s=>s.kind===kind).forEach(s=>{ const i=SHOTS.indexOf(s), b=document.createElement('button'); b.type='button'; b.className='part shotitem'; b.dataset.id=s.id;
      const done=!!progress[s.id];
      b.innerHTML='<span class="n"></span><span></span><span class="tag"></span>'; b.children[0].textContent=String(i+1).padStart(2,'0'); b.children[1].textContent=s.title; b.children[2].textContent=done?'flown ✓':s.tag||'';
      if(done) b.classList.add('done');
      b.setAttribute('aria-current',st.shot&&st.shot.id===s.id?'true':'false'); b.onclick=()=>pickShot(s.id); el.append(b); }); });
  const n=SHOTS.filter(s=>progress[s.id]).length; const c=$('#dShotCount'); if(c) c.textContent=n+' of '+SHOTS.length+' flown';
  const s=st.shot; if(s){ const k=$('#dShotBtnK'), done=!!progress[s.id];
    $('#dShotBtnN').textContent=String(SHOTS.indexOf(s)+1).padStart(2,'0'); $('#dShotBtnT').textContent=s.title;
    k.textContent=done?'flown ✓':KIND_SHORT[s.kind]||''; k.classList.toggle('ok',done); }
}
/* the dropdown: open it, pick a shot, it closes and the drone flies it */
const ddBtn=$('#dShotBtn'), ddList=$('#dShotList'), ddWrap=$('#dShotDD');
function openDD(on,focusItem){
  ddList.hidden=!on; ddBtn.setAttribute('aria-expanded',on?'true':'false'); if(!on) return;
  // fit the open list on screen: if the button sits low, bring it up first, then cap the list at the space left below it
  ddList.style.maxHeight='';
  if(innerHeight-ddList.getBoundingClientRect().top<320) ddBtn.scrollIntoView({block:'start'});
  ddList.style.maxHeight=Math.max(220,Math.min(560,innerHeight-ddList.getBoundingClientRect().top-12))+'px';
  const cur=ddList.querySelector('[aria-current=true]')||ddList.querySelector('.shotitem');
  if(cur){ ddList.scrollTop=Math.max(0,cur.offsetTop-ddList.clientHeight/2+cur.offsetHeight/2); if(focusItem) cur.focus({preventScroll:true}); }
}
function pickShot(id){
  openDD(false); selectShot(id,true); ddBtn.focus({preventScroll:true});
  // on a phone the 3D view is above the panel: bring it back into sight so the flight is seen
  if(matchMedia('(max-width:840px)').matches) stage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
}
ddBtn.onclick=()=>openDD(ddList.hidden,false);
ddBtn.addEventListener('keydown',e=>{ if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); openDD(true,true); } });
ddList.addEventListener('keydown',e=>{
  const items=[...ddList.querySelectorAll('.shotitem')], i=items.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); const j=Math.min(items.length-1,Math.max(0,i+(e.key==='ArrowDown'?1:-1))); items[j]&&items[j].focus(); }
  else if(e.key==='Home'||e.key==='End'){ e.preventDefault(); (e.key==='Home'?items[0]:items[items.length-1]).focus(); }
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight') e.stopPropagation();
  else if(e.key==='Escape'||e.key==='Tab'){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); ddBtn.focus(); } openDD(false); }
});
document.addEventListener('pointerdown',e=>{ if(!ddList.hidden&&!ddWrap.contains(e.target)) openDD(false); });
function li(t){ const e=document.createElement('li'); e.textContent=t; return e; }
function renderShotCard(){
  const s=st.shot; shotCard.hidden=!s||st.mode!=='shots'; if(!s) return;
  const i=SHOTS.indexOf(s), k=$('#dshotKicker'); k.replaceChildren(); const b=document.createElement('b'); b.textContent=String(i+1).padStart(2,'0');
  // the timelapse group's own modes start "Hyperlapse" or "Waypoint", so its kicker names the group "Timelapse"
  k.append(b,' · '+((s.kind==='timelapse'?KIND_SHORT:KIND_NAME)[s.kind]||'')+' · '+s.mode);
  $('#dshotTitle').textContent=s.title; $('#dshotWhy').textContent=s.why;
  $('#dshotWhere').textContent=s.where; $('#dshotWhen').textContent=s.when;
  $('#dshotSet').textContent=s.settings;
  $('#dshotSteps').replaceChildren(...s.steps.map(li));
  $('#dshotWatch').textContent=s.watch; $('#dshotWatch').parentElement.hidden=!s.watch;
  const done=!!progress[s.id], tb=$('#dshotTick'); tb.textContent=done?'Flown ✓':'Mark as flown'; tb.setAttribute('aria-pressed',done?'true':'false'); tb.disabled=!canTick(s.id);
  tb.title=canTick(s.id)?'':'Saving needs the page opened in Claude, signed in';
  $('#dshotCount').textContent=(i+1)+' of '+SHOTS.length;
  $('#dshotPlay').textContent=st.playing?'Pause':'Play';
  shotCard.scrollTop=0;
}
$('#dshotTick').onclick=()=>{ const s=st.shot; if(s&&window.FieldGuide&&canTick(s.id)) window.FieldGuide.toggle(s.id); };
$('#dshotPlay').onclick=()=>{ st.playing=!st.playing; renderShotCard(); };
$('#dshotNext').onclick=()=>stepShot(1); $('#dshotPrev').onclick=()=>stepShot(-1);
$('#dshotBig').onclick=e=>{ st.bigPip=!st.bigPip; e.currentTarget.setAttribute('aria-pressed',st.bigPip); };
function stepShot(d){ const i=SHOTS.indexOf(st.shot); selectShot(SHOTS[(i+d+SHOTS.length)%SHOTS.length].id,true); }
function selectShot(id,fly){
  const s=SHOTS.find(x=>x.id===id)||SHOTS[0]; if(!s) return;
  // a Hyperlapse shot under reduced motion opens halfway through its time and holds there until Play
  const still=!!s.tlTo&&reduceMotion;
  st.shot=s; st.shotT=still?0.5:0; st.playing=!still; st.spin=false; $('#dSpin').setAttribute('aria-pressed','false');
  ensureWorld(s.world); applyTod(s.tod,s); setTl(s); if(TL.on) applyTodMix(TL.a,TL.b,st.shotT);
  if(NAT.kayak) NAT.kayak.visible=s.move==='kayak';
  ceilLabel.textContent=s.world!=='nature'?'400 ft ceiling (122 m)':'400 ft above the ground below';
  // the whole route, as a dashed line
  const pts=[]; for(let i=0;i<=120;i++) pts.push(MOVES[s.move](i/120).p);
  pathLine.geometry.dispose(); pathLine.geometry=new THREE.BufferGeometry().setFromPoints(pts); pathLine.computeLineDistances();
  const bb=new THREE.Box3().setFromPoints(pts), c=bb.getCenter(new V3()), size=bb.getSize(new V3()).length();
  const vw=VIEWS[s.move]&&VIEWS[s.move](), tgt=vw?new V3(...vw[1]):c, pos=vw?new V3(...vw[0]):c.clone().add(new V3(-0.7,0.55,0.75).normalize().multiplyScalar(Math.max(260,size*1.7)));
  if(s.world==='nature') pos.y=Math.max(pos.y,Math.max(0.9,natH(pos.x,pos.z))+110);   // never park the camera inside a hill
  if(fly){ flyTo(tgt,pos,1100); } else { controls.target.copy(tgt); cam.position.copy(pos); }
  renderShotList(); renderShotCard();
}
function pipRect(){ const w=stage.clientWidth, h=stage.clientHeight, vert=st.shot&&st.shot.vertical, narrow=w<700;
  let pw=st.bigPip?Math.min(w*0.62,vert?h*0.5:900):(narrow?w*0.42:Math.min(330,w*0.3)); let ph=vert?pw*16/9:pw*9/16;
  const maxH=h*(st.bigPip?0.86:0.5); if(ph>maxH){ ph=maxH; pw=vert?ph*9/16:ph*16/9; }
  return {x:w-pw-16,y:16,w:pw,h:ph}; }   // y measured from the bottom
function placePip(){ const r=pipRect(); pipEl.style.width=r.w+'px'; pipEl.style.height=r.h+'px'; pipEl.style.right='16px'; pipEl.style.bottom='16px'; return r; }

/* ---------- modes ---------- */
let partsCam=null;
function setMode(m){
  if(m===st.mode) return;
  if(m==='shots'){ partsCam={pos:cam.position.clone(),tgt:controls.target.clone()}; select(null); labelsEl.hidden=true; tip.hidden=true; cap.hidden=true; st.photo=null; $('#dPhoto').disabled=false; setStudio(false);
    controls.minDistance=20; controls.maxDistance=1800; cam.near=1; cam.far=8000; cam.updateProjectionMatrix(); controls.autoRotate=false; st.mode='shots'; selectShot((st.shot&&st.shot.id)||(SHOTS[0]&&SHOTS[0].id),false); }
  else { if(TL.on&&st.shot){ setTl(null); applyTod(st.shot.tod,st.shot); }   // leave no blended sky, light or fog behind
    setStudio(true); st.mode='parts'; controls.minDistance=6; controls.maxDistance=160; cam.near=0.1; cam.far=6000; cam.updateProjectionMatrix();
    const v=partsCam||homeView(); controls.target.copy(v.tgt); cam.position.copy(v.pos); shotCard.hidden=true; renderInfo(); }
  document.querySelectorAll('#dMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===st.mode?'true':'false'));
  $('#dParts').hidden=st.mode!=='parts'; $('#dShots').hidden=st.mode!=='shots';
  $('#dTitle').textContent=st.mode==='parts'?'Inside your drone':'Fly it in Atlanta';
  $('#dLede').textContent=st.mode==='parts'?'Drag to spin, scroll or pinch to zoom, right-drag to pan. Tap any part or number.':SHOTS.length+' shots to learn, each flown for you in 3D. Drag to look around; the inset shows what the drone camera sees.';
  pipEl.hidden=st.mode!=='shots'; ceilLabel.hidden=st.mode!=='shots';
  $('#dlegend').hidden=true; $('#dTourPill').hidden=st.mode!=='parts';
}
document.querySelectorAll('#dMode button').forEach(b=>b.onclick=()=>{ location.hash=b.dataset.m==='shots'?'drone-shots':'drone'; });
function route(){ const m=/^#drone-shots/.test(location.hash)?'shots':'parts'; setMode(m); requestAnimationFrame(resize); }

/* ---------- loop ---------- */
function resize(){ const w=Math.max(1,stage.clientWidth), h=Math.max(1,stage.clientHeight); renderer.setSize(w,h,false); if(composer){ for(const c of [composer,glowComposer]){ c.setPixelRatio(renderer.getPixelRatio()); c.setSize(w,h); } } cam.aspect=w/h; cam.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();
function draw(dt){
  if(skyDome.visible) skyDome.position.copy(cam.position);   // the sky dome is centred on whichever camera draws
  if(!composer){ cam.layers.set(0); cam.layers.enable(MAINONLY); renderer.render(scene,cam); }
  else { const bg=scene.background; scene.background=null; cam.layers.set(GLOW); glowComposer.render(dt); scene.background=bg; cam.layers.set(0); cam.layers.enable(MAINONLY); composer.render(dt); }
  if(st.mode==='shots'&&st.shot){ const r=placePip(), H=stage.clientHeight;
    pipCam.aspect=r.w/r.h; pipCam.fov=st.shot.vertical?71.5:44.1; pipCam.updateProjectionMatrix(); pipCam.layers.set(0);
    renderer.setScissorTest(true); renderer.setScissor(r.x,r.y,r.w,r.h); renderer.setViewport(r.x,r.y,r.w,r.h);
    if(skyDome.visible) skyDome.position.copy(pipCam.position);
    renderer.render(scene,pipCam);
    renderer.setScissorTest(false); renderer.setViewport(0,0,stage.clientWidth,H); }
}
const clock=new THREE.Clock(); let T=0;
const cap=$('#dcap'), hint=$('#dhint'), legend=$('#dlegend'), tourPill=$('#dTourPill'), tmpV=new V3(), telem=$('#dTelem');
function frame(){
  if(!onDrone()){ clock.getDelta(); requestAnimationFrame(frame); return; }
  const dt=Math.min(clock.getDelta(),0.05), now=performance.now(); T+=dt;
  if(st.mode==='parts') frameParts(dt,now); else frameShots(dt,now);
  if(camAnim){ const k=ease((now-camAnim.t0)/camAnim.ms); let to=camAnim.to, camTo=camAnim.camTo;
    if(camAnim.id){ const p=parts[camAnim.id]; if(!p){ camAnim=null; } else { to=partCenter(camAnim.id).add(camAnim.off); camTo=to.clone().addScaledVector(camAnim.dir,camAnim.dist); } }
    if(camAnim){ controls.target.lerpVectors(camAnim.from,to,k); cam.position.lerpVectors(camAnim.camFrom,camTo,k); if(k>=1) camAnim=null; } }
  controls.autoRotate=st.spin&&!camAnim&&st.mode==='parts';
  controls.update();
  draw(dt);
  requestAnimationFrame(frame);
}
function frameParts(dt,now){
  if(introAt&&now>introAt){ introAt=0; st.slow=true; st.explodeTarget=0.6; renderExplode(); }
  st.explode+=(st.explodeTarget-st.explode)*Math.min(1,dt*(st.slow?2.2:7));
  if(Math.abs(st.explodeTarget-st.explode)<0.003) st.slow=false;
  const assembled=st.explode<0.025;
  // arms fold and unfold: front arms first, then the rear; the blades swing back first
  st.fold+=(st.foldTarget-st.fold)*Math.min(1,dt*2.4); if(Math.abs(st.fold-st.foldTarget)<0.002) st.fold=st.foldTarget;
  const f=st.fold;
  arms.forEach(a=>{ const k=a.kind==='front'?ease(f/0.7):ease((f-0.3)/0.7); a.g.rotation.y=lerp(a.unf,a.fold,k); a.g.rotation.z=lerp(a.elev,0,k); a.tip.rotation.z=-a.g.rotation.z;
    const kb=ease(f/0.35); a.blades[0].rotation.y=lerp(0,Math.PI-0.14,kb); a.blades[1].rotation.y=lerp(Math.PI,Math.PI+0.14,kb); });
  // motors: spin up only unfolded
  const want=st.motors&&st.fold<0.01?(assembled?30:12):0;
  st.propSpeed+=(want-st.propSpeed)*Math.min(1,dt*(want>st.propSpeed?1.6:1.1));
  if(st.fold>0.001){ arms.forEach(a=>{ a.hub.rotation.y*=Math.max(0,1-dt*8); }); }
  else arms.forEach(a=>{ a.hub.rotation.y+=a.cw*st.propSpeed*dt; });
  const blur=clamp((st.propSpeed-10)/20,0,1); blurDiscs.forEach(d=>{ d.material.opacity=0.07*blur; d.visible=blur>0.01; });
  // hovering: when assembled and the motors are up to speed the drone lifts and rocks gently; the gimbal holds the camera level
  const hov=assembled&&st.propSpeed>20?1:0;
  st.lift+=(hov*1.8-st.lift)*Math.min(1,dt*1.5);
  const rock=st.lift/1.8;
  rig.position.y=st.lift+rock*0.22*Math.sin(T*1.3);
  rig.rotation.set(rock*0.05*Math.sin(T*0.9),0,rock*0.06*Math.sin(T*0.7+1));
  // gimbal: tilt and the vertical turn, plus cancelling the body's rocking
  st.tiltNow+=(st.tilt-st.tiltNow)*Math.min(1,dt*4); st.rollNow+=((st.vertical?90:0)-st.rollNow)*Math.min(1,dt*3.5);
  gim.rollP.rotation.z=st.rollNow*DEG-rig.rotation.z;
  gim.pitchP.rotation.x=-st.tiltNow*DEG-rig.rotation.x;
  if(st.fold>0.5){ gim.pitchP.rotation.x=lerp(gim.pitchP.rotation.x,0,Math.min(1,(st.fold-0.5)*2)); }
  // explode
  for(const id of order){ const p=parts[id]; for(const e of p.objs) e.obj.position.copy(e.home).add(e.dyn).addScaledVector(e.ex,st.explode); }
  shadow.material.opacity=1-clamp(st.lift/6,0,0.4);

  // sensing overlays (assembled only)
  const showS=st.sensors&&assembled&&!st.photo, showR=(st.radio&&assembled)||false;
  cones.visible=showS;
  if(showS){
    const o=wp('lidar',[0,0,0.32]), list=[]; const fw=new V3(0,0,1).applyQuaternion(rig.quaternion);
    lidDirs.forEach(d=>{ const s=((T*0.55+d.ph)%1); const dir=new V3(Math.sin(d.h),Math.sin(d.v),Math.cos(d.h)).applyQuaternion(rig.quaternion).normalize(); list.push(o.clone().addScaledVector(dir,1+s*22)); });
    setPts(lidarPts,list);
    const ob=wp('down',[0,-0.2,-0.35]), tl=[]; tofDirs.forEach(d=>{ const s=((T*0.7+d.ph)%1); const rad=d.r*s*6.5; tl.push(new V3(ob.x+Math.cos(d.a)*rad,ob.y-s*(ob.y-FLOOR_Y-0.2),ob.z+Math.sin(d.a)*rad)); });
    setPts(tofPts,tl);
  } else { lidarPts.visible=false; tofPts.visible=false; }
  // radio: rings spreading from the front legs (and, during the photo, a burst to show the preview going out)
  const ph=st.photo; let burst=0;
  if(ph&&ph.t>=4.4&&ph.t<5.6) burst=1;
  radioRings.forEach((l,i)=>{ const on=showR||burst; l.visible=!!on; if(!on) return; const a=arms[i%2]; if(!a) return;
    const src=a.g.localToWorld(new V3(a.L-0.3,-2.0,0)); const s=((T*(burst?0.9:0.45)+i/8*2)%1); const rad=0.6+s*(burst?26:18);
    l.position.copy(src); l.scale.setScalar(rad); l.material.opacity=(1-s)*0.85; });
  // the photo sequence
  let caption='';
  if(ph){
    if(ph.wait){ if(assembled){ ph.wait=false; ph.t0=now; } else caption='Putting it back together first…'; }
    if(!ph.wait){ const t=(now-ph.t0)/1000; ph.t=t;
      const lens0=wp('lens',[0,0,1.3]), sens=wp('camSensor',[0,0,-0.6]), roll=wp('gimbal',[0,0,0],1), yaw=wp('gimbal',[0,0,0],0), soc=wp('board',[0,0.6,1.7]), sd=wp('ports',[-0.9,0,0]);
      const fwd=new V3(0,0,1).applyQuaternion(gim.pitchP.getWorldQuaternion(tmpQ));
      lightPts.visible=false; dataPts.visible=false;
      if(t<0.9){ caption='<b>1</b> The gimbal steadies the camera while the body moves'; }
      else if(t<2.2){ caption='<b>2</b> Light comes through the lens and lands on the 1-inch sensor'; const k=(t-0.9)/1.3, l=[];
        for(let i=0;i<60;i++){ const s=((k*1.6+i/60)%1), lat=new V3(((i*7)%9-4)*0.18,((i*5)%7-3)*0.18,0).applyQuaternion(tmpQ); const a=lens0.clone().addScaledVector(fwd,9).add(lat.clone().multiplyScalar(2.2)), b=lens0.clone().add(lat), c=sens.clone().add(lat.clone().multiplyScalar(0.35));
          l.push(s<0.7?a.lerp(b,s/0.7):b.lerp(c,(s-0.7)/0.3)); } setPts(lightPts,l); }
      else if(t<3.4){ caption='<b>3</b> The sensor is read out and the data runs down the gimbal cable to the processor'; const k=(t-2.2)/1.2, route=[sens,roll,yaw,soc], l=[];
        for(let i=0;i<40;i++){ const s=clamp(k*1.25-i*0.012,0,1); if(s>0&&s<1) l.push(along(route,s)); } setPts(dataPts,l); }
      else if(t<4.4){ caption='<b>4</b> The processor builds the photo and saves it to the microSD card'; const k=(t-3.4)/1.0, l=[];
        for(let i=0;i<30;i++){ const s=clamp(k*1.3-i*0.014,0,1); if(s>0&&s<1) l.push(soc.clone().lerp(sd,s)); } setPts(dataPts,l); }
      else if(t<5.6){ caption='<b>5</b> A preview goes out through the antennas to your controller'; }
      else { st.photo=null; $('#dPhoto').disabled=false; lightPts.visible=false; dataPts.visible=false; }
      if(st.photo) caption+='<br><span style="color:var(--muted)">Slowed way down. The real thing takes a fraction of a second.</span>';
    }
  } else { lightPts.visible=false; dataPts.visible=false; }
  cap.hidden=!caption; if(caption&&cap.innerHTML!==caption) cap.innerHTML=caption;
  hint.hidden=!((st.sensors||st.radio)&&!assembled&&!introAt&&st.explodeTarget>0&&!st.photo);
  legend.hidden=!((showS||showR)&&!st.photo);
  tourPill.hidden=!!st.selected||!!st.photo;
  // hover tint
  if(hoverEv){ const p=pick(hoverEv), hid=p?p.id:null; if(hid!==st.hover){ st.hover=hid; applyLook(); }
    if(p){ const r=canvas.getBoundingClientRect(); tip.hidden=false; tip.textContent=p.info.name; tip.style.left=(hoverEv.clientX-r.left)+'px'; tip.style.top=(hoverEv.clientY-r.top)+'px'; } else tip.hidden=true; }
  // numbered callouts follow their parts
  const showLabels=st.labels&&st.explode>0.2&&!st.photo;
  labelsEl.hidden=!showLabels;
  if(showLabels){ const w=stage.clientWidth, h=stage.clientHeight, placed=[];
    for(const id in labelEls){ const p=parts[id], el=labelEls[id];
      if(!p||(st.selected&&st.selected!==id)){ el.style.display='none'; continue; }
      tmpV.copy(p.lc); p.objs[0].obj.localToWorld(tmpV); tmpV.project(cam);
      if(tmpV.z>1||tmpV.z<-1){ el.style.display='none'; continue; }
      let x=(tmpV.x*0.5+0.5)*w-10, y=(-tmpV.y*0.5+0.5)*h-10;
      for(let k=0;k<5;k++){ const q=placed.find(q=>Math.abs(q[0]-x)<21&&Math.abs(q[1]-y)<21); if(!q) break; x=q[0]+22; y=q[1]; }
      placed.push([x,y]); el.style.display=''; el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'; } }
}
function frameShots(dt,now){
  const s=st.shot; if(!s) return;
  if(st.playing) st.shotT+=dt/(s.dur||10);
  const loopT=st.shotT%1.12, t=clamp(loopT,0,1);     // a short hold at the end of each pass
  const m=MOVES[s.move](t), dir=camDir(m.yaw,m.pitch);
  proxy.position.copy(m.p); proxy.rotation.set(0,m.yaw,0);
  pipCam.position.copy(m.p); pipCam.up.set(0,1,0); pipCam.lookAt(m.p.clone().add(dir));
  // view cone: where the camera is looking
  const fovV=(s.vertical?71.5:44.1)*DEG, asp=s.vertical?9/16:16/9, L=60, hh=Math.tan(fovV/2)*L, hw=hh*asp;
  const right=new V3().crossVectors(dir,new V3(0,1,0)); if(right.lengthSq()<1e-6) right.set(Math.cos(m.yaw),0,-Math.sin(m.yaw)); right.normalize();
  const up=new V3().crossVectors(right,dir).normalize(), cen=m.p.clone().addScaledVector(dir,L);
  const cs=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>cen.clone().addScaledVector(right,a*hw).addScaledVector(up,b*hh)), seg=[];
  cs.forEach((c,i)=>{ seg.push(m.p,c,c,cs[(i+1)%4]); });
  viewCone.geometry.dispose(); viewCone.geometry=new THREE.BufferGeometry().setFromPoints(seg);
  // Hyperlapse: time passes with the shot
  if(TL.on){ applyTodMix(TL.a,TL.b,t); placeClouds(dt); }
  // city life
  if(s.world==='city'&&CITY.cars){ const hp=[], tp=[], hw=CITY.hwy;
    CITY.cars.forEach(c=>{ c.f=(c.f+c.sp*dt*(st.playing?TL.speed:0))%1; const f=c.lane?c.f:1-c.f, q=along(hw,f), n=c.lane?1:-1; q.x+=n*(5+c.off*0.6); q.y=1.6; (c.lane?hp:tp).push(q); });
    setPts(CITY.head,hp); setPts(CITY.tail,tp); CITY.head.visible=CITY.tail.visible=todNow==='blue'||todNow==='golden'; }
  // the kayak paddles across the lake in step with the shot
  if(s.move==='kayak'&&NAT.kayak){ NAT.kayak.position.copy(KAYAK(t)); const pd=NAT.kayak.userData.paddle; pd.rotation.z=0.55*Math.sin(now*0.0042); pd.rotation.y=0.25*Math.cos(now*0.0042); }
  // telemetry over the inset: height above the ground below, and the gimbal angle
  const g=s.world!=='nature'?0:Math.max(0,natH(m.p.x,m.p.z)), agl=Math.max(0,m.p.y-g);
  const txt='H '+Math.round(agl)+' m · '+Math.round(agl*3.281)+' ft   ·   gimbal '+Math.round(m.pitch/DEG)+'°';
  if(telem.textContent!==txt) telem.textContent=txt;
  // label for the 400 ft sheet
  tmpV.set(controls.target.x,(s.world!=='nature'?0:Math.max(0.9,natH(controls.target.x,controls.target.z)))+CEIL,controls.target.z).project(cam);
  if(tmpV.z<1&&Math.abs(tmpV.x)<1.2&&Math.abs(tmpV.y)<1.2){ ceilLabel.style.display=''; ceilLabel.style.transform='translate('+((tmpV.x*0.5+0.5)*stage.clientWidth+8).toFixed(0)+'px,'+((-tmpV.y*0.5+0.5)*stage.clientHeight-22).toFixed(0)+'px)'; } else ceilLabel.style.display='none';
}

/* ---------- start ---------- */
buildDrone();
[[1],[-1]].forEach(([s])=>{ addCone([1.85*s,1.75,6.15],[0.55*s,0.28,0.79],7,55*DEG); addCone([2.05*s,1.55,-6.75],[0.55*s,0.3,-0.78],7,55*DEG); });
cones.visible=false;
applyLook();
if(reduceMotion){ st.spin=false; st.explode=st.explodeTarget=0.6; st.motors=false; } else introAt=performance.now()+3200;
$('#dSpin').setAttribute('aria-pressed',st.spin); $('#dMotors').setAttribute('aria-pressed',st.motors);
setTilt(0); renderExplode(); renderParts(); buildLabels(); renderInfo(); renderFold(); syncProgress();
const pf=$('#dPreflight'); if(pf&&D.preflight) pf.replaceChildren(...D.preflight.map(li));
requestAnimationFrame(frame);
return {route};
}
})();
