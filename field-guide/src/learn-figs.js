/* learn-figs.js - the diagrams of the "Understanding photography" tab. Same {ctl, cap, draw} specs as
   figures.js, mounted by PathFigs.mountSpec and drawn with its helpers (PathFigs.lib). Every number
   comes from LearnCalc or the research notes. Chart-style diagrams draw on a fixed dark "camera
   screen" panel, so they read the same in the light and the dark page theme.
   Exposes window.LearnFigs = {build(id, mount), has(id), ids, errors}. */
(function(){
"use strict";
const errors=[];
const PF=window.PathFigs,C=window.LearnCalc;
if(!PF||!PF.mountSpec||!PF.lib||!C){window.LearnFigs={build(){return null;},has(){return false;},ids:[],errors};return;}
const {W,H,cv,X,lerp,clamp,rng,hex,rgb,mixc,pal,city,ground,trees,layer,blurred,noise,cityScene,pixels,exposeLUT,figure}=PF.lib;

/* ---------- shared bits ---------- */
const K={bg:"#12151b",bg2:"#1b1f27",grid:"#272c35",line:"#3a404b",mute:"#99a1ae",ink:"#eceef2",gold:"#f2c46b",orange:"#ef8a4c",green:"#7bd88f",blue:"#8fb0ff",red:"#ff7a66"};
const LCOL=[K.blue,K.green,K.gold];   // 18-55, 28-105, 75-300
const SANS="system-ui,-apple-system,'Segoe UI',sans-serif",MONO="ui-monospace,Menlo,Consolas,monospace";
const FST=[3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,18,20,22];   // Canon's third-stop f-numbers
const SH=C.SHUTTERS,LENS=C.LENSES,T7=C.T7,TZ="America/New_York",LAT=33.75,LON=-84.39;
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONL=["January","February","March","April","May","June","July","August","September","October","November","December"];
const nearest=(arr,v,f)=>{let b=0;arr.forEach((x,i)=>{if(Math.abs(Math.log(f(x)/v))<Math.abs(Math.log(f(arr[b])/v)))b=i;});return b;};
const shIdx=s=>nearest(SH,s,x=>x.s);
const frac=x=>{const w=Math.floor(x),r=x-w,f=Math.abs(r-1/3)<.05?"⅓":Math.abs(r-2/3)<.05?"⅔":Math.abs(r-.5)<.05?"½":"";return f?(w?w:"")+f:x.toFixed(1);};
const sec=x=>/"$/.test(x.label)?x.label.slice(0,-1)+" s":x.label+" s";
const fTxt=n=>"f/"+n;
const short=l=>l.minMm+"–"+l.maxMm;
const widest=(l,mm)=>nearest(FST,l.maxF(mm),x=>x);   // index in FST of LearnCalc's widest sourced stop at this focal length
const mTxt=(m,fine)=>m===Infinity?"infinity":m<1||(fine&&m<10)?m.toFixed(2)+" m":m<10?m.toFixed(1)+" m":Math.round(m)+" m";
const depthTxt=d=>d<1?Math.round(d*100)+" cm":d<10?d.toFixed(1)+" m":Math.round(d)+" m";
function stopsTxt(x){const n=Math.round(Math.abs(x)*3),w=n/3|0,r=n%3;return (w||"")+["","⅓","⅔"][r]+(n>3?" stops":" stop");}
const sentence=a=>a.length?(a.length>1?a.slice(0,-1).join(", ")+" and "+a[a.length-1]:a[0]).replace(/^./,c=>c.toUpperCase())+".":"";
const font=(sz,o)=>((o&&o.w)||600)+" "+sz+"px "+(o&&o.mono?MONO:SANS);
function T(g,s,x,y,sz,col,o){g.font=font(sz,o);g.fillStyle=col||K.ink;g.textAlign=(o&&o.a)||"left";g.textBaseline="alphabetic";g.fillText(s,x,y);const w=g.measureText(s).width;g.textAlign="left";return w;}
function tw(g,s,sz,o){g.font=font(sz,o);return g.measureText(s).width;}
function Tb(g,s,x,y,sz,col){const w=tw(g,s,sz,{w:700});g.fillStyle=K.bg;g.fillRect(x-5,y-sz,w+10,sz*1.3);T(g,s,x,y,sz,col,{w:700});}   // bold label on a dark backing
function rr(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);}
function pill(g,s,x,y,sz,col,o){const w=tw(g,s,sz,{w:700}),pw=w+sz*1.1,ph=sz*1.7,x0=o&&o.right?x-pw:x;g.fillStyle="rgba(10,12,16,.78)";rr(g,x0,y,pw,ph,ph/2);g.fill();
  g.strokeStyle=col;g.lineWidth=2;g.stroke();T(g,s,x0+sz*.55,y+sz*1.2,sz,col,{w:700});}
const panel=g=>{g.fillStyle=K.bg;g.fillRect(0,0,W,H);};
const rgba=(h,a)=>rgb(hex(h),a);
// keep a range control's limits in step with the state (the focal range of the chosen lens, its widest stop...)
function fit(g,s,i,k,min,max,fmt){s[k]=clamp(s[k],min,max);const f=g.canvas.parentNode,r=f&&f.querySelectorAll(".figctl input[type=range]")[i];if(!r)return;
  if(+r.min!==min)r.min=min;if(+r.max!==max)r.max=max;if(+r.value!==s[k])r.value=s[k];
  const t=fmt(s[k]),o=r.nextElementSibling;if(o&&o.textContent!==t)o.textContent=t;r.setAttribute("aria-label",t);}
// motion blur: the average of a sprite drawn at each point (the canvas adds light, so this is an exposure)
function smear(src,w,h,pts){const c=cv(Math.max(1,Math.ceil(w)),Math.max(1,Math.ceil(h))),x=X(c);x.globalCompositeOperation="lighter";x.globalAlpha=1/pts.length;
  for(const p of pts)x.drawImage(src,p[0],p[1]);return c;}
// the camera's information line: shutter, aperture, ISO and, if given, the exposure-level scale
function infoBar(g,shut,N,iso,off){g.fillStyle="rgba(0,0,0,.74)";g.fillRect(0,H-58,W,58);
  T(g,shut.label+"   F"+N.toFixed(1)+"   ISO "+iso,24,H-19,27,K.green,{mono:1});
  if(off==null)return;const x0=W-322,x1=W-40,y=H-31;g.fillStyle=K.green;
  for(let i=-9;i<=9;i++){const x=x0+(i+9)/18*(x1-x0),h=i%3?7:14;g.fillRect(x-1,y-h,2,h);}
  T(g,"−",x0-24,y+1,26,K.green,{mono:1});T(g,"+",x1+10,y+1,26,K.green,{mono:1});
  const q=clamp(Math.round(off*3),-9,9),px=x0+(q+9)/18*(x1-x0);g.beginPath();g.moveTo(px,y+3);g.lineTo(px-8,y+17);g.lineTo(px+8,y+17);g.closePath();g.fill();}
// Atlanta wall-clock helpers (Intl, so the device's own time zone never matters)
const fmtHM=new Intl.DateTimeFormat("en-GB",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const fmtDay=new Intl.DateTimeFormat("en-GB",{timeZone:TZ,weekday:"short",day:"numeric",month:"short"});
const fmtYmd=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"});
const hm=d=>fmtHM.format(d),dayTxt=d=>fmtDay.format(d).replace(",","");
function atlHour(ymd,h){const p=ymd.split("-").map(Number),want=Date.UTC(p[0],p[1]-1,p[2],h);let t=want;
  for(let k=0;k<2;k++){const q={};new Intl.DateTimeFormat("en-US",{timeZone:TZ,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"})
    .formatToParts(new Date(t)).forEach(x=>{q[x.type]=+x.value;});t=want-(Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute)-Math.floor(t/60000)*60000);}
  return t;}

/* ---------- 1. exposure simulator ---------- */
// Scene light levels: Wikipedia "Exposure value", table of typical EV at ISO 100 (research notes, step 8;
// golden hour is EV 14 there, as in the chapter's worked example and the scene card).
const SCN=[{n:"Midday",ev:14,t:0,d:"hazy midday sun (light level EV 14)"},{n:"Golden hour",ev:14,t:.4,d:"golden hour, low sun before sunset (light level EV 14)"},{n:"Blue hour",ev:10,t:.72,d:"blue hour, just after sunset (light level EV 10)"}];
const ISOS=[100,200,400,800,1600,3200,6400];
const CARC=[[178,42,38],[44,82,150],[212,212,216],[40,42,48],[196,150,60]];
function carSprite(len,col,lit,right){const h=len*.36,c=cv(Math.ceil(len+6),Math.ceil(h+6)),g=X(c),x=3,y=h+3;
  g.fillStyle=rgb(col);rr(g,x,y-h*.62,len,h*.4,h*.12);g.fill();
  g.beginPath();g.moveTo(x+len*.2,y-h*.6);g.lineTo(x+len*.32,y-h);g.lineTo(x+len*.68,y-h);g.lineTo(x+len*.8,y-h*.6);g.closePath();g.fill();
  g.fillStyle="rgba(150,180,200,.75)";g.beginPath();g.moveTo(x+len*.26,y-h*.62);g.lineTo(x+len*.35,y-h*.92);g.lineTo(x+len*.65,y-h*.92);g.lineTo(x+len*.74,y-h*.62);g.closePath();g.fill();
  g.fillStyle="#15161a";for(const u of[.22,.78]){g.beginPath();g.arc(x+len*u,y-h*.2,h*.2,0,7);g.fill();}
  if(lit){const fx=right?x+len-4:x,bx=right?x:x+len-4;g.fillStyle="#fff3d0";g.fillRect(fx,y-h*.52,4,h*.12);g.fillStyle="#ff3b2f";g.fillRect(bx,y-h*.5,4,h*.1);}
  return c;}
// cars on a lane during an exposure of T seconds: bodies averaged over time, lights recorded wherever they pass
function lane(g,o,T){const span=W+200,r=rng(o.seed),n=clamp(Math.ceil(Math.abs(o.v)*T/6),1,48),travel=Math.abs(o.v)*T;
  for(let j=0;j<o.cars;j++){const x0=o.at!=null?o.at-o.v*T/2:j*span/o.cars+r()*(span/o.cars-o.len),spr=carSprite(o.len,CARC[(j+o.seed)%CARC.length],o.lit,o.v>0);
    const xs=[];for(let i=0;i<n;i++)xs.push(((x0+o.v*(n>1?i/(n-1):0)*T)%span+span)%span-100);
    if(travel<span*2)g.drawImage(smear(spr,W,spr.height,xs.map(x=>[x,0])),0,o.y-spr.height+3);
    if(o.lit&&n>1){g.save();g.globalCompositeOperation="lighter";g.lineCap="round";const hy=o.y-o.len*.36*.46,f=o.v>0?o.len-1:1,b=o.v>0?1:o.len-1;
      for(const [dx,dy,col] of[[f,0,[255,240,205]],[b,3,[255,52,32]]])for(const [wd,al] of[[3.2,.22],[1,.95]]){g.strokeStyle=rgb(col,al);g.lineWidth=Math.max(3,o.len*.06)*wd;g.beginPath();
        for(let i=0;i<n;i++){const x=xs[i]+3+dx;if(i&&Math.abs(xs[i]-xs[i-1])<span/2)g.lineTo(x,hy+dy);else g.moveTo(x,hy+dy);}g.stroke();}g.restore();}}}
function expoBack(i){return layer(c=>{const sc=SCN[i],p=pal(sc.t);
  cityScene(c,sc.t,{seed:3,horizon:H*.5,scale:.78,haze:.4,sun:i===1?[W*.84,H*.41,16]:null,clouds:i===0?6:0});
  trees(c,H*.57,-20,W+20,{col:mixc(p.tree,p.bot,.2),size:30,gap:19,seed:12});c.fillStyle=rgb(mixc(p.ground,p.bot,.1));c.fillRect(0,H*.565,W,H*.02);});}
function expoFore(g,i,T,back){const sc=SCN[i],p=pal(sc.t),y0=H*.585,y1=H*.73,night=i===2;
  const wg=g.createLinearGradient(0,y0,0,y1);wg.addColorStop(0,rgb(mixc(p.bot,p.top,.3)));wg.addColorStop(1,rgb(mixc(p.top,[10,14,24],.45)));g.fillStyle=wg;g.fillRect(0,y0,W,y1-y0);
  g.save();g.beginPath();g.rect(0,y0,W,y1-y0);g.clip();g.globalAlpha=.42;g.translate(0,y0);g.scale(1,-.55);g.translate(0,-H*.565);g.drawImage(back,0,0);g.restore();
  // ripples drift left; a slow shutter stretches each glint into a faint streak, then into smooth water
  const r=rng(41),drift=T*360,hl=night?[255,206,140]:mixc(p.sun,[255,255,255],.55);g.lineCap="round";
  for(let k=0;k<260;k++){const u=r(),y=lerp(y0+3,y1-3,u),pz=.35+.65*u,len=(5+r()*12)*pz+drift*pz;g.strokeStyle=rgb(hl,clamp(2.2/Math.sqrt(len),.04,.85)*(.5+r()*.5));
    g.lineWidth=1+pz*1.6;const x=r()*(W+len)-len*.2;g.beginPath();g.moveTo(x,y);g.lineTo(x-len,y);g.stroke();}
  const m=clamp((Math.log2(T)+5)/7,0,1);if(m>0){g.globalAlpha=m*.75;g.fillStyle=wg;g.fillRect(0,y0,W,y1-y0);g.globalAlpha=1;}
  g.fillStyle=rgb(mixc([126,120,110],p.side,.5));g.fillRect(0,y1,W,H*.025);
  const ry=y1+H*.025,rg=g.createLinearGradient(0,ry,0,H);rg.addColorStop(0,rgb(mixc([66,68,74],p.ground,.3)));rg.addColorStop(1,rgb(mixc([40,42,48],p.ground,.3)));g.fillStyle=rg;g.fillRect(0,ry,W,H-ry);
  g.fillStyle="rgba(235,235,225,.45)";for(let x=10;x<W;x+=90)g.fillRect(x,ry+8,46,4);
  // the car crosses at about 1500 canvas pixels a second, centred in the frame halfway through the exposure
  lane(g,{y:H-68,v:1500,len:170,cars:1,seed:2,lit:night,at:W*.36},T);}
const expo={ctl:[{k:"sc",type:"seg",opts:SCN.map(x=>x.n),v:0},
  {k:"sh",type:"range",min:0,max:SH.length-1,step:1,v:shIdx(1/250),fmt:i=>sec(SH[i])},
  {k:"ap",type:"range",min:0,max:FST.length-1,step:1,v:FST.indexOf(8),fmt:i=>fTxt(FST[i])},
  {k:"iso",type:"seg",opts:ISOS.map((v,i)=>i?String(v):"ISO 100"),v:0}],
 cap(s,i){const q=Math.round(i.off*3)/3,sc=SCN[s.sc];
  let t=Math.abs(q)<.1?`Correct for ${sc.d}. Change one setting by a stop and another back by a stop, and the brightness stays the same.`:
    stopsTxt(q)+(q<0?" too dark: open up (a smaller f-number), use a slower shutter, or raise ISO.":" too bright: close down (a bigger f-number), use a faster shutter, or lower ISO.");
  const side=[];if(i.T>=1/30)side.push("the slow shutter smears the car and smooths the water");else if(i.T<=1/1000)side.push("the fast shutter freezes the car and every ripple");
  if(i.N<=4.5)side.push("the wide aperture softens the skyline");else if(i.N>=16)side.push("the small aperture keeps the skyline sharp too");
  if(i.iso>=1600)side.push("ISO "+i.iso+" adds grain");return t+(side.length?" "+sentence(side):"");},
 draw(g,s){const sc=SCN[s.sc],sh=SH[s.sh],N=FST[s.ap],iso=ISOS[s.iso],off=C.exposureOffsetStops({shutterS:sh.s,fNumber:N,iso,sceneEv100:sc.ev});
  this.info={off,T:sh.s,N,iso};
  // focus is on the car and the water; the skyline behind softens as the aperture opens
  const bb=Math.round(Math.max(0,8*(4/N)-1.5)*2)/2,key=s.sc+":"+bb,bc=this._bg||(this._bg={}),base=this._base||(this._base=[]);
  if(!bc[key]){const ks=Object.keys(bc);if(ks.length>3)delete bc[ks[0]];bc[key]=blurred(base[s.sc]||(base[s.sc]=expoBack(s.sc)),bb);}
  g.drawImage(bc[key],0,0);expoFore(g,s.sc,sh.s,bc[key]);
  const lut=exposeLUT(clamp(off,-6,6));pixels(g.canvas,d=>{for(let k=0;k<d.length;k+=4){d[k]=lut[d[k]];d[k+1]=lut[d[k+1]];d[k+2]=lut[d[k+2]];}});
  if(iso>100)noise(g.canvas,2.2*Math.pow(iso/100,.62),iso>=1600?Math.pow(iso/1600,1.2)*14:0,iso);
  infoBar(g,sh,N,iso,off);}};

/* ---------- 2. field of view, from above ---------- */
const FOVF=[18,28,55,105,200,300];
function fovMap(lit){return layer(c=>{c.fillStyle=K.bg;c.fillRect(0,0,W,H);const r=rng(77);
  for(let y=-8;y<430;y+=58)for(let x=-24;x<W;x+=62){c.fillStyle=lit?"#2a3240":"#1a1f28";rr(c,x+5,y+5,44+r()*8,40+r()*8,4);c.fill();}
  for(const [x,y,w,h] of[[376,44,40,54],[428,28,44,40],[484,56,36,48],[536,38,40,40],[408,100,30,30],[466,104,44,36],[346,92,26,30],[578,94,30,30]]){
    c.fillStyle=lit?"#66748e":"#323a49";rr(c,x,y,w,h,3);c.fill();c.fillStyle=lit?"#8b98b2":"#3d4657";c.fillRect(x,y,w,5);}});}
const fov={ctl:[{k:"f",type:"seg",opts:FOVF.map(f=>f+" mm"),v:0}],
 cap(s){const f=FOVF[s.f],ls=LENS.filter(l=>f>=l.minMm&&f<=l.maxMm).map(short);
  return `${f} mm takes in ${C.fovDeg(f).toFixed(1)}° across, the view a ${Math.round(f*T7.cropFactor)} mm lens gives on a full-frame camera (the T7's 1.6× crop). `+
   (ls.length>1?`Both the ${ls[0]} and the ${ls[1]} reach it.`:`Only the ${ls[0]} reaches it.`);},
 draw(g,s){const f=FOVF[s.f],cx=W/2,cy=436,R=416,half=a=>C.fovDeg(a)/2*Math.PI/180;
  g.drawImage(this._m0||(this._m0=fovMap(0)),0,0);
  const sector=h=>{g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,-Math.PI/2-h,-Math.PI/2+h);g.closePath();};
  g.save();sector(half(f));g.clip();g.drawImage(this._m1||(this._m1=fovMap(1)),0,0);g.fillStyle="rgba(242,196,107,.15)";g.fillRect(0,0,W,H);g.restore();
  for(const a of FOVF){const h=half(a),on=a===f;g.strokeStyle=on?K.gold:"rgba(153,161,174,.5)";g.lineWidth=on?3.5:1.5;
    for(const sg of[-1,1]){const t=-Math.PI/2+sg*h;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(t)*R,cy+Math.sin(t)*R);g.stroke();}}
  g.strokeStyle=K.gold;g.lineWidth=3;g.beginPath();g.arc(cx,cy,70,-Math.PI/2-half(f),-Math.PI/2+half(f));g.stroke();
  g.fillStyle=K.ink;rr(g,cx-17,cy-8,34,22,4);g.fill();g.fillRect(cx-7,cy-16,14,9);T(g,"You",cx+26,cy+12,24,K.ink,{w:700});
  g.fillStyle="rgba(18,21,27,.88)";rr(g,14,312,300,128,10);g.fill();
  T(g,f+" mm",30,360,44,K.ink,{w:800});T(g,C.fovDeg(f).toFixed(1)+"° across",30,398,30,K.gold,{w:700});T(g,"like "+Math.round(f*T7.cropFactor)+" mm on full frame",30,428,24,K.mute);
  g.fillStyle="rgba(18,21,27,.88)";rr(g,W-222,226,208,214,10);g.fill();
  FOVF.forEach((a,i)=>{const y=262+i*32,on=a===f;T(g,a+" mm",W-210,y,26,on?K.gold:K.mute,{w:on?800:600});T(g,C.fovDeg(a).toFixed(1)+"°",W-28,y,26,on?K.gold:K.mute,{w:on?800:600,a:"right"});});
  // the three zooms as bands on a focal-length scale
  g.fillStyle=K.bg;g.fillRect(0,456,W,H-456);g.fillStyle=K.grid;g.fillRect(0,456,W,2);
  const bx0=112,bx1=852,lx=mm=>bx0+Math.log(mm/18)/Math.log(300/18)*(bx1-bx0);T(g,"Your",14,500,24,K.mute);T(g,"lenses",14,528,24,K.mute);
  LENS.forEach((l,i)=>{const y=468+i*33,x0=lx(l.minMm),x1=lx(l.maxMm),on=f>=l.minMm&&f<=l.maxMm;rr(g,x0,y,x1-x0,26,6);g.fillStyle=on?LCOL[i]:rgba(LCOL[i],.28);g.fill();
    T(g,short(l),x0+10,y+21,22,on?"#12151b":"#d4d9e2",{w:800});});
  FOVF.forEach(a=>{const x=lx(a);g.fillStyle=a===f?K.ink:K.line;g.fillRect(x-1,568,2,8);T(g,a===18?"18 mm":String(a),a===18?x-12:x,597,24,a===f?K.ink:K.mute,{a:a===18?"left":"center",w:a===f?800:600});});
  g.fillStyle=K.ink;g.fillRect(lx(f)-1.5,462,3,106);}};

/* ---------- 3. where you stand: zooming crops, stepping back changes the relationship ---------- */
const PPM=H/T7.sensorHmm;   // canvas pixels per millimetre of sensor (the canvas is the frame)
function standView(g,f,back){   // a level camera 1.5 m up; a lamp post 7 m away at 18 mm, a skyline 2 km off
  const k=f*PPM,d=back?7*f/18:7,zs=2000+(d-7),hz=H/2,p=pal(.42);
  const sg=g.createLinearGradient(0,hz-k*.55,0,hz);sg.addColorStop(0,rgb(p.top));sg.addColorStop(1,rgb(p.bot));g.fillStyle=sg;g.fillRect(0,0,W,hz+1);   // sky by angle
  const base=hz+k*1.5/zs;city(g,{p,baseY:base,seed:1,scale:k*.6/zs,haze:.3});ground(g,base,mixc(p.ground,[104,124,62],.35));
  // a paved path 2.4 m wide runs from your feet toward the skyline, with a joint every 1.5 m
  const ye=hz+k*1.5/(d+200);g.fillStyle=rgb(mixc([196,186,166],p.sun,.22));g.beginPath();g.moveTo(W/2-.8*(ye-hz),ye);g.lineTo(W/2+.8*(ye-hz),ye);g.lineTo(W/2+.8*(H-hz),H);g.lineTo(W/2-.8*(H-hz),H);g.fill();
  g.strokeStyle="rgba(80,70,60,.5)";g.lineWidth=2;let py=1e9;for(let w=200;w>-d;w-=1.5){const z=d+w;if(z<.4)break;const y=hz+k*1.5/z;if(y>H)break;if(py-y<1.6&&py<1e9){py=y;continue;}py=y;g.beginPath();g.moveTo(W/2-.8*(y-hz),y);g.lineTo(W/2+.8*(y-hz),y);g.stroke();}
  const u=k/d,px=W/2-1.6*u,top=hz-2.8*u,bot=hz+1.5*u,pw=Math.max(2,.16*u);
  g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(px,bot,.5*u,.07*u,0,0,7);g.fill();
  g.fillStyle="#1d2026";g.fillRect(px-pw/2,top,pw,bot-top);g.fillRect(px-pw,bot-.4*u,pw*2,.4*u);g.fillRect(px-pw/2,top,.8*u,.06*u);
  g.fillStyle="#2b2e36";g.fillRect(px+.55*u,top+.03*u,.3*u,.14*u);g.fillStyle="#f6e7b8";g.beginPath();g.ellipse(px+.7*u,top+.18*u,.11*u,.04*u,0,0,7);g.fill();}
const stand={ctl:[{k:"m",type:"seg",opts:["Zoom only","Step back and zoom"],v:0},{k:"f",type:"seg",opts:FOVF.map(f=>f+" mm"),v:3}],
 cap(s){const f=FOVF[s.f],r=f/18,rt=r<10?r.toFixed(1):String(Math.round(r));
  if(!s.m)return f===18?"Zoom only, at 18 mm: the post is big and near, the skyline small and far. Pick a longer focal length to zoom from the same spot.":
   `Zoom only, ${f} mm from the same spot: the picture is just the middle of the 18 mm frame (the gold box), enlarged. The post and the towers keep exactly the same relationship; zooming only crops.`;
  return f===18?"Step back and zoom, starting at 18 mm a few steps from the post. Pick a longer focal length to walk back.":
   `Stepped back ${rt} times as far and zoomed to ${f} mm, so the post stays the same size: now the skyline looms behind it. That's compression, and it comes from where you stand, not from the lens.`;},
 draw(g,s){const f=FOVF[s.f],back=!!s.m;standView(g,f,back);
  g.fillStyle="rgba(10,12,16,.72)";rr(g,14,14,250,back?92:62,10);g.fill();T(g,f+" mm",28,56,36,"#fff",{w:800});
  if(back)T(g,f===18?"start here":(f/18<10?(f/18).toFixed(1):Math.round(f/18))+"× as far back",28,88,24,K.gold,{w:700});
  const x=W-260,y=16,w=244,h=163;g.fillStyle="rgba(10,12,16,.8)";rr(g,x-8,y-8,w+16,h+44,10);g.fill();
  if(!back){const th=this._th||(this._th=layer(c=>standView(c,18,false)));g.drawImage(th,x,y,w,h);const cw=w*18/f,ch=h*18/f;
    g.strokeStyle=K.gold;g.lineWidth=3;g.strokeRect(x+(w-cw)/2,y+(h-ch)/2,cw,ch);T(g,"the 18 mm view",x,y+h+27,22,K.ink);}
  else{g.fillStyle="#1d222b";g.fillRect(x,y,w,h);const gy=y+h*.72,px=x+46,dmax=7*300/18,X0=px+12,X1=x+w-18;g.fillStyle=K.line;g.fillRect(x+8,gy,w-16,2);
    g.fillStyle=K.mute;for(const [bx,bh] of[[x+12,40],[x+20,58],[x+28,32]])g.fillRect(bx,gy-bh,7,bh);g.fillStyle=K.ink;g.fillRect(px,gy-56,4,56);g.fillRect(px,gy-56,12,3);
    FOVF.forEach(a=>{const dx=X0+(7*a/18)/dmax*(X1-X0),on=a===f;g.fillStyle=on?K.gold:K.line;g.beginPath();g.arc(dx,gy,on?8:4,0,7);g.fill();});
    T(g,"you",X0+(7*f/18)/dmax*(X1-X0),gy+34,22,K.gold,{a:"center",w:700});T(g,"where you stand",x,y+h+27,22,K.ink);}}};

/* ---------- 4. depth-of-field calculator ---------- */
const DIST=[0.25,0.3,0.4,0.5,0.7,1,1.5,2,3,5,7,10,15,20,30,50];
const DX0=120,DX1=790,GY=420,xd=d=>d===Infinity?840:d<=100?DX0+Math.log(Math.max(d,.2)/.2)/Math.log(500)*(DX1-DX0):DX1+(1-100/d)*50;
function diffTxt(N){return N>=16?" At f/16–f/22, diffraction (light spreading as it squeezes through the small opening) softens the whole frame, enough to see at normal viewing size.":
  N>=11?" From f/11 on, diffraction (light spreading as it squeezes through the small opening) is plain at 100% zoom on the T7's small pixels, though still fine on a phone or a normal print.":"";}
const dofcalc={ctl:[{k:"ln",type:"seg",opts:LENS.map(short),v:0},
  {k:"fl",type:"range",min:18,max:55,step:1,v:35,fmt:v=>v+" mm"},
  {k:"ap",type:"range",min:0,max:FST.length-1,step:1,v:FST.indexOf(8),fmt:i=>fTxt(FST[i])},
  {k:"d",type:"range",min:0,max:DIST.length-1,step:1,v:DIST.indexOf(3),fmt:i=>"subject "+DIST[i]+" m"}],
 cap(s,i){const r=i.r,fine=r.farM-r.nearM<.3;return `${s.fl} mm at f/${i.N}, focused at ${i.sm} m: sharp from ${mTxt(r.nearM,fine)} to ${mTxt(r.farM,fine)}`+(r.farM===Infinity?"":`, a zone ${depthTxt(r.farM-r.nearM)} deep`)+`. Hyperfocal distance ${mTxt(r.hyperfocalM)}: focus there and everything from ${mTxt(i.hn)} to infinity is sharp.`+diffTxt(i.N);},
 draw(g,s){const L=LENS[s.ln];fit(g,s,0,"fl",L.minMm,L.maxMm,v=>v+" mm");fit(g,s,1,"ap",widest(L,s.fl),FST.length-1,i=>fTxt(FST[i]));
  fit(g,s,2,"d",DIST.findIndex(d=>d>=L.minFocusM-1e-9),DIST.length-1,i=>"subject "+DIST[i]+" m");
  const N=FST[s.ap],sm=DIST[s.d],r=C.dof({focalMm:s.fl,fNumber:N,subjectM:sm}),hn=C.dof({focalMm:s.fl,fNumber:N,subjectM:r.hyperfocalM}).nearM;this.info={N,sm,r,hn};
  panel(g);const nx=xd(r.nearM),fx=xd(r.farM),hx=xd(r.hyperfocalM),fine=r.farM-r.nearM<.3;
  T(g,"Sharp from "+mTxt(r.nearM,fine)+" to "+mTxt(r.farM,fine),30,58,36,K.ink,{w:800});T(g,s.fl+" mm · f/"+N+" · focused at "+sm+" m",30,94,24,K.mute);
  if(N>=11)pill(g,"diffraction",W-24,30,22,K.orange,{right:1});
  g.fillStyle="rgba(242,196,107,.17)";g.fillRect(nx,160,fx-nx,GY-160);g.fillStyle=K.gold;g.fillRect(nx-1.5,160,3,GY-160);g.fillRect(fx-1.5,160,3,GY-160);
  // things at known distances, crisp inside the sharp zone and soft outside it
  const thing=(d,fn)=>{if(d<.2)return;const x=xd(d),inz=d>=r.nearM&&d<=r.farM;g.save();if(!inz){g.globalAlpha=.42;g.shadowColor="#c9ced8";g.shadowBlur=12;}fn(x,inz?K.ink:K.mute);g.restore();};
  thing(.4,(x,c)=>{g.fillStyle=c;g.fillRect(x-2,GY-34,4,34);for(let k=0;k<5;k++){g.beginPath();g.ellipse(x+Math.cos(k*1.26)*8,GY-40+Math.sin(k*1.26)*8,7,4,k*1.26,0,7);g.fill();}});
  thing(12,(x,c)=>{g.fillStyle=c;g.fillRect(x-4,GY-50,8,50);g.beginPath();g.arc(x,GY-82,30,0,7);g.arc(x-18,GY-64,20,0,7);g.arc(x+18,GY-64,20,0,7);g.fill();});
  thing(Infinity,(x,c)=>{g.fillStyle=c;for(const [dx,h,w] of[[-36,60,16],[-18,96,14],[-2,74,18],[18,110,12],[32,52,16]])g.fillRect(x+dx-w/2,GY-h,w,h);});
  thing(sm,(x,c)=>figure(g,x,GY,118,hex(c)));
  g.fillStyle="#6b7383";rr(g,22,GY-98,58,44,7);g.fill();g.fillRect(80,GY-90,26,28);g.fillStyle="#3a404b";g.fillRect(36,GY-106,22,10);
  g.fillStyle=K.line;g.fillRect(DX0-14,GY,W-DX0-20,3);
  for(const d of[0.25,0.5,1,2,5,10,20,50,100]){const x=xd(d);g.fillStyle=K.line;g.fillRect(x-1,GY,2,10);T(g,d===100?"100 m":String(d),x,GY+38,24,K.mute,{a:"center"});}
  T(g,"∞",840,GY+40,30,K.mute,{a:"center",w:700});
  g.strokeStyle=K.blue;g.lineWidth=2.5;g.setLineDash([9,7]);g.beginPath();g.moveTo(hx,140);g.lineTo(hx,GY);g.stroke();g.setLineDash([]);
  const hl="hyperfocal "+mTxt(r.hyperfocalM),hw=tw(g,hl,24,{w:700});Tb(g,hl,clamp(hx-hw/2,12,W-12-hw),134,24,K.blue);
  const nl="near "+mTxt(r.nearM,fine),fl=r.farM===Infinity?"far: infinity":"far "+mTxt(r.farM,fine),nw=tw(g,nl,24,{w:700}),fw=tw(g,fl,24,{w:700});
  let nX=nx-12-nw,fX=fx+12,fY=190;if(nX<10)nX=nx+12;if(fX+fw>W-10)fX=fx-12-fw;if(fX<nX+nw+16&&fX+fw>nX-16)fY=220;
  Tb(g,nl,nX,190,24,K.gold);Tb(g,fl,fX,fY,24,K.gold);
  g.fillStyle="rgba(242,196,107,.35)";g.fillRect(30,530,26,18);T(g,"sharp zone",66,547,24,K.mute);
  g.strokeStyle=K.blue;g.setLineDash([9,7]);g.beginPath();g.moveTo(232,539);g.lineTo(262,539);g.stroke();g.setLineDash([]);T(g,"hyperfocal: focus here for the most depth",272,547,24,K.mute);
  T(g,"circle of confusion "+T7.cocMm+" mm (APS-C)",30,588,22,K.mute,{w:500});}};

/* ---------- 5. handheld limit ---------- */
function shakeBase(){return layer(c=>{c.save();c.translate(W/2,H*.95);c.scale(2.2,2.2);c.translate(-W/2,-H*.95);cityScene(c,.5,{seed:9,horizon:H*.95});c.restore();});}
const handheld={ctl:[{k:"ln",type:"seg",opts:LENS.map(short),v:0},{k:"fl",type:"range",min:18,max:55,step:1,v:55,fmt:v=>v+" mm"},{k:"is",type:"toggle",label:"Stabilizer on"}],
 cap(s,i){const f=s.fl,L=i.L;
  if(L.isStops>0&&s.is)return `With the stabilizer on: Canon rates it at up to ${L.isStops} stops; a lab test measured about ${frac(L.isStopsPractical)}, so plan on ${sec(i.safe)} at ${f} mm (Canon's figure would allow ${sec(i.rated)}). It steadies your hands, not a moving subject.`;
  return `At ${f} mm the rule of thumb is 1 ÷ (1.6 × ${f}) = 1/${Math.round(1/i.base)} s, so ${sec(i.plain)} or faster handheld. `+(L.isStops>0?"Turn the stabilizer on to see what it buys.":`The ${short(L)} has no stabilizer, so that's your limit; slower needs a tripod or a solid rest.`);},
 draw(g,s){const L=LENS[s.ln],has=L.isStops>0;fit(g,s,0,"fl",L.minMm,L.maxMm,v=>v+" mm");
  const tg=g.canvas.parentNode&&g.canvas.parentNode.querySelector(".tgl");if(!has)s.is=false;if(tg){tg.disabled=!has;tg.title=has?"":"This lens has no stabilizer";tg.setAttribute("aria-pressed",s.is?"true":"false");}
  const base=C.handheldLimitS(s.fl),lim=C.handheldLimitS(s.fl,s.is?L.isStopsPractical:0),safe=C.safeShutter(lim);
  this.info={L,base,safe,plain:C.safeShutter(base),rated:C.safeShutter(C.handheldLimitS(s.fl,L.isStops))};
  panel(g);T(g,"Slowest safe shutter speed, handheld",40,60,26,K.mute,{w:700});T(g,sec(safe),36,184,116,s.is?K.green:K.ink,{w:800});
  T(g,"1 ÷ (1.6 × "+s.fl+" mm) = 1/"+Math.round(1/base)+" s",40,238,28,K.mute);
  if(s.is)T(g,"+ the stabilizer, about "+frac(L.isStopsPractical)+" stops as measured",40,276,26,K.green,{w:700});T(g,L.name+" at "+s.fl+" mm",40,316,24,K.mute);
  pill(g,has?(s.is?"Stabilizer on":"Stabilizer off"):"No stabilizer",W-30,44,24,has&&s.is?K.green:K.mute,{right:1});
  g.fillStyle=K.grid;g.fillRect(0,336,W,2);
  // the same detail at five speeds around the limit: one stop faster, the limit, then one to three stops slower
  const si=SH.indexOf(safe),bs=this._sb||(this._sb=shakeBase()),tw0=160,th=168,ty=350;
  [-3,0,3,6,9].forEach((d,j)=>{const sh=SH[clamp(si+d,0,SH.length-1)],x=18+j*(tw0+16),ratio=sh.s/lim,b=ratio<=1.0001?0:Math.min(40,(ratio-1)*7);
    const tile=cv(tw0,th);X(tile).drawImage(bs,300,150,300,315,0,0,tw0,th);g.save();rr(g,x,ty,tw0,th,8);g.clip();g.drawImage(tile,x,ty);
    if(b>0){const r=rng(7+j),pts=[];let px=0,py=0;for(let k=0;k<14;k++){px+=(r()-.5)*b;py+=(r()-.45)*b;pts.push([px+50,py+50]);}g.drawImage(smear(tile,tw0+100,th+100,pts),x-50,ty-50);}
    g.restore();const ok=ratio<=1.0001,soft=ratio<=2.0001,col=ok?K.green:soft?K.gold:K.red;
    if(!d){g.strokeStyle=K.green;g.lineWidth=4;rr(g,x,ty,tw0,th,8);g.stroke();}
    T(g,sec(sh),x+tw0/2,ty+th+34,26,d?K.ink:K.green,{a:"center",w:800});T(g,ok?"sharp":soft?"soft at 100%":"shaken",x+tw0/2,ty+th+63,24,col,{a:"center",w:700});});}};

/* ---------- 6. motion: water and traffic at five shutter speeds ---------- */
// Each speed is shown in the light it suits (EV table, research step 8); the aperture is worked out at ISO 100.
const MOT=[{t:1/1000,ev:14,pt:.02,lt:"in hazy midday sun"},{t:1/60,ev:13,pt:.4,lt:"just before sunset"},{t:1/4,ev:10,pt:.62,lt:"just after sunset"},{t:2,ev:5,pt:.95,lt:"with night traffic"},{t:15,ev:5,pt:.95,lt:"with night traffic"}];
const motF=m=>FST.reduce((b,N)=>Math.abs(C.exposureOffsetStops({shutterS:m.t,fNumber:N,iso:100,sceneEv100:m.ev}))<Math.abs(C.exposureOffsetStops({shutterS:m.t,fNumber:b,iso:100,sceneEv100:m.ev}))?N:b,FST[0]);
const MOTCAP=["1/1000 s freezes everything: drops hang in the air and the cars stand still. For birds, sport and splashes.",
 "1/60 s is close to what the eye sees: the water looks busy and moving cars only just smear. A normal handheld speed at short focal lengths.",
 "1/4 s starts to draw motion: the falling water streaks and the cars blur into ghosts. Use a tripod or a solid rest.",
 "2 s turns the water silky and the traffic into streaks of headlight and taillight. Tripod and the 2-second self-timer.",
 "15 s turns the water to mist and the road into lines of light; the cars themselves vanish. Tripod, after dark."];
function water(g,p,T,night){const y0=H*.575,y1=H*.69,y2=H*.785,hl=night?[255,214,160]:mixc(p.sun,[255,255,255],.55),wc=mixc(p.bot,p.top,.35),deep=mixc(p.top,[8,12,22],.5),r=rng(9);
  g.fillStyle=rgb(mixc([118,112,104],p.side,.55));g.fillRect(0,H*.53,W,y0-H*.53);
  let gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,rgb(wc));gr.addColorStop(1,rgb(deep));g.fillStyle=gr;g.fillRect(0,y0,W,y1-y0);
  const drop=clamp(T*70,0,60);for(let i=0;i<180;i++){const x=r()*W,y=lerp(y0+2,y1-6,r()),w=6+r()*24;g.fillStyle=rgb(hl,clamp(1.4/Math.sqrt(3+drop),.05,.6));g.fillRect(x,y,w,2+drop*(y-y0)/(y1-y0));}
  const sm=clamp((Math.log2(T)+5)/7,0,1);if(sm>0){g.globalAlpha=sm*.8;g.fillStyle=gr;g.fillRect(0,y0,W,y1-y0);g.globalAlpha=1;}
  g.fillStyle=rgb(mixc([150,146,136],p.side,.45));g.fillRect(0,y1-4,W,5);
  // the falling sheet: drops a few pixels long at 1/1000 s, streaks at 1/60 s, a smooth veil from 1 s
  const fg=g.createLinearGradient(0,y1,0,y2);fg.addColorStop(0,rgb(mixc(wc,deep,.5)));fg.addColorStop(1,rgb(deep));g.fillStyle=fg;g.fillRect(0,y1+1,W,y2-y1);
  const L=clamp(T*900,2,y2-y1);g.lineCap="round";g.strokeStyle=rgb(mixc(hl,[230,240,250],.5),clamp(1.6/Math.sqrt(L),.05,.85));g.lineWidth=T<.01?2.4:1.6;
  for(let i=0;i<700;i++){const x=r()*W,y=y1+r()*(y2-y1);g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*1.5,Math.min(y2,y+L));g.stroke();}
  if(T>=.25){const v=clamp((T-.1)*.5,0,.55);g.fillStyle=rgb(mixc(hl,[225,235,245],.6),v);g.fillRect(0,y1,W,y2-y1);}
  gr=g.createLinearGradient(0,y2,0,H);gr.addColorStop(0,rgb(mixc(deep,wc,.25)));gr.addColorStop(1,rgb(mixc(deep,[0,0,0],.3)));g.fillStyle=gr;g.fillRect(0,y2,W,H-y2);
  const fb=clamp(T*5,0,26),foam=layer(c=>{const q=rng(23);c.fillStyle=rgb(mixc(hl,[240,244,248],.6),.5);for(let i=0;i<90;i++){c.beginPath();c.ellipse(q()*W,y2+4+Math.pow(q(),2)*70,14+q()*34,4+q()*7,0,0,7);c.fill();}});
  g.drawImage(blurred(foam,fb),0,0);if(T>=2){const m=g.createLinearGradient(0,y2-10,0,y2+120);m.addColorStop(0,rgb([230,236,244],.0));m.addColorStop(.3,rgb([230,236,244],T>5?.42:.25));m.addColorStop(1,rgb([230,236,244],0));g.fillStyle=m;g.fillRect(0,y2-10,W,130);}
  if(T<.1){g.fillStyle=rgb([240,246,250],.85);const q=rng(31);for(let i=0;i<80;i++){const x=q()*W,y=y2-26+q()*30,l=T<.005?0:6+q()*6;g.fillRect(x,y,2.4,2.4+l);}}
  const dr=clamp(T*40,0,50);for(let i=0;i<120;i++){const x=r()*W,y=lerp(y2+40,H-62,r()),w=8+r()*26;g.fillStyle=rgb(hl,clamp(1.2/Math.sqrt(3+dr),.04,.5));g.fillRect(x,y,w,2+dr*.4);}}
const motion={ctl:[{k:"t",type:"seg",opts:["1/1000 s","1/60 s","1/4 s","2 s","15 s"],v:1}],
 cap(s){const m=MOT[s.t],N=motF(m);return MOTCAP[s.t]+` Shown ${m.lt}: about f/${N} at ISO 100.`+
  (N>=16?` At f/${N} diffraction softens the whole frame, so a darker scene, or an ND filter (grey glass that cuts the light), is the better way to ${sec(SH[shIdx(m.t)])}.`:"");},
 draw(g,s){const m=MOT[s.t],p=pal(m.pt),night=m.pt>.5,bk=this._bk||(this._bk={});
  g.drawImage(bk[m.pt]||(bk[m.pt]=layer(c=>cityScene(c,m.pt,{seed:2,horizon:H*.44,scale:.6,haze:.45,sun:s.t===1?[W*.82,H*.36,14]:null,clouds:s.t===0?5:0}))),0,0);
  const rg=g.createLinearGradient(0,H*.44,0,H*.53);rg.addColorStop(0,rgb(mixc([70,72,78],p.ground,.35)));rg.addColorStop(1,rgb(mixc([48,50,56],p.ground,.35)));g.fillStyle=rg;g.fillRect(0,H*.44,W,H*.09);
  g.fillStyle="rgba(235,235,225,.4)";for(let x=0;x<W;x+=70)g.fillRect(x,H*.488,34,3);
  lane(g,{y:H*.478,v:-420,len:60,cars:4,seed:3,lit:night},m.t);lane(g,{y:H*.526,v:520,len:74,cars:4,seed:8,lit:night},m.t);
  water(g,p,m.t,night);infoBar(g,SH[shIdx(m.t)],motF(m),100,null);}};

/* ---------- 7. star trails: the 500 rule and NPF ---------- */
const STF=[18,24,28,75,105,300],I1=SH.findIndex(x=>x.label==='1"'),I15=SH.findIndex(x=>x.label==='15"');
// the lens that opens widest at this focal length (LearnCalc only gives sourced stops; a tie goes to the later lens)
function bestLens(mm){let l=null,i=99;LENS.forEach(x=>{if(mm>=x.minMm&&mm<=x.maxMm){const w=widest(x,mm);if(w<=i){i=w;l=x;}}});return {l,i};}
const OMEGA=7.2921e-5;   // the Earth's turn, radians per second
const startrail={ctl:[{k:"f",type:"seg",opts:STF.map(f=>f+" mm"),v:0},
  {k:"ap",type:"range",min:0,max:FST.indexOf(8),step:1,v:0,fmt:i=>fTxt(FST[i])},
  {k:"sh",type:"range",min:I1,max:SH.length-1,step:1,v:I15,fmt:i=>sec(SH[i])}],
 cap(s,i){const t=sec(i.sh);let v=i.T<=i.np*1.0001?`At ${t} the stars stay round points, even at 100%.`:i.T<=i.r5?`${t} is past the NPF time, so the stars begin to trail.`:`${t} is past the 500-rule time too: the trails keep growing and show on a big print.`;
  return `${i.f} mm at f/${i.N} on the ${short(i.l)}: the NPF rule allows ${i.np.toFixed(1)} s and the 500 rule ${i.r5.toFixed(1)} s. ${v} On the T7's 24 MP sensor, NPF is the better guide.`;},
 draw(g,s){const f=STF[s.f],bl=bestLens(f);fit(g,s,0,"ap",bl.i,FST.indexOf(8),i=>fTxt(FST[i]));
  const N=FST[s.ap],sh=SH[s.sh],T_=sh.s,np=C.npf({focalMm:f,fNumber:N}),r5=C.rule500(f);this.info={f,N,T:T_,np,r5,l:bl.l,sh};
  panel(g);const sy=392,sg=g.createLinearGradient(0,0,0,sy);sg.addColorStop(0,"#04060d");sg.addColorStop(1,"#0f1730");g.fillStyle=sg;g.fillRect(0,0,W,sy);
  g.save();g.translate(W*.55,sy*.5);g.rotate(-.5);const mw=g.createLinearGradient(0,-120,0,120);mw.addColorStop(0,"rgba(190,200,255,0)");mw.addColorStop(.5,"rgba(190,200,255,.07)");mw.addColorStop(1,"rgba(190,200,255,0)");g.fillStyle=mw;g.fillRect(-700,-120,1400,240);g.restore();
  // each star moves (Earth's turn) × cos(declination) × focal length ÷ pixel pitch pixels; shown at 4 canvas px per sensor pixel,
  // with star spots about 1-3 sensor pixels across (Airy disk plus lens blur)
  const len=T_*OMEGA*Math.cos(29*Math.PI/180)*f/(T7.pixelPitchUm/1000)*4,ang=-.14,ca=Math.cos(ang),sa=Math.sin(ang),r=rng(5);g.lineCap="round";
  for(let i=0;i<95;i++){const x=r()*W,y=r()*sy,m=r(),sz=4+m*m*9,tint=r(),col=tint<.15?[255,214,170]:tint<.3?[190,210,255]:[245,246,255];
    g.strokeStyle=rgb(col,(.4+.6*m)*clamp(1.8*sz/(sz+len),.22,1));g.lineWidth=sz;g.beginPath();g.moveTo(x-ca*len/2,y-sa*len/2);g.lineTo(x+ca*len/2+.01,y+sa*len/2);g.stroke();}
  pill(g,"100% view, enlarged",18,16,22,K.mute);const ok=T_<=np*1.0001,soft=T_<=r5;pill(g,ok?"Round stars":soft?"Trails begin":"Trails on big prints",W-18,16,24,ok?K.green:soft?K.gold:K.red,{right:1});
  T(g,f+" mm on the "+short(bl.l)+", widest f/"+FST[bl.i],20,sy-16,24,K.mute);
  g.fillStyle=K.grid;g.fillRect(0,sy,W,2);const tx=t=>60+Math.log(clamp(t,.5,30)/.5)/Math.log(60)*780,b0=452,b1=488;
  const zone=(a,b,col,lab)=>{const x0=tx(a),x1=tx(b);if(x1-x0<1)return;g.fillStyle=col;g.fillRect(x0,b0,x1-x0,b1-b0);if(x1-x0>tw(g,lab,22,{w:700})+16)T(g,lab,x0+8,b1-10,22,"#12151b",{w:700});};
  zone(.5,np,K.green,"round");zone(np,Math.max(np,r5),K.gold,"trails begin");zone(Math.max(np,r5),30,K.red,"trails on big prints");
  for(const t of[.5,1,2,5,10,20,30]){const x=tx(t);g.fillStyle=K.line;g.fillRect(x-1,b1+50,2,8);T(g,t===30?"30 s":String(t),x,586,24,K.mute,{a:t===30?"right":t===.5?"left":"center"});}
  const nX=tx(np),rX=tx(r5);g.fillStyle=K.green;g.fillRect(nX-1.5,b0-6,3,b1-b0+12);g.fillStyle=K.ink;g.fillRect(rX-1.5,b0-6,3,b1-b0+12);
  const nl="NPF "+np.toFixed(1)+" s",rl="500 rule "+r5.toFixed(1)+" s",lf=np<=r5,nw=tw(g,nl,24,{w:700}),rw=tw(g,rl,24,{w:700});
  const nx0=clamp(lf?nX-8-nw:nX+8,8,W-8-nw),rx0=clamp(lf?rX+8:rX-8-rw,8,W-8-rw),clash=nx0<rx0+rw+12&&rx0<nx0+nw+12;
  T(g,nl,nx0,522,24,K.green,{w:700});T(g,rl,rx0,clash?552:522,24,K.ink,{w:700});
  const sx=tx(T_),lab=sec(sh),lw=tw(g,lab,26,{w:800});g.fillStyle="#fff";g.beginPath();g.moveTo(sx,b0-2);g.lineTo(sx-9,b0-16);g.lineTo(sx+9,b0-16);g.closePath();g.fill();
  T(g,lab,clamp(sx-lw/2,8,W-8-lw),b0-24,26,"#fff",{w:800});}};

/* ---------- 8. Milky Way calendar for Atlanta ---------- */
const GRID={},WIN={},NIGHT={};
const grid=y=>GRID[y]||(GRID[y]=C.monthGrid(y));   // about 365 scans: once per year, then cached
const win=ymd=>WIN[ymd]!==undefined?WIN[ymd]:(WIN[ymd]=C.coreWindow(ymd));
function night(ymd){if(NIGHT[ymd])return NIGHT[ymd];const t0=atlHour(ymd,18),out=[];   // 18:00 to 07:00, every 10 minutes
  for(let i=0;i<=78;i++){const d=new Date(t0+i*600000);out.push([C.sunAltDeg(d,LAT,LON)<-18,C.coreAltDeg(d,LAT,LON)>10,C.moonAltDeg(d,LAT,LON)>0]);}return NIGHT[ymd]={t0,out};}
function nextGood(today,y0){for(const y of[y0,y0+1])for(const c of grid(y))if(c.bestYmd&&c.bestYmd>=today)return {y,m:c.month,ymd:c.bestYmd};return null;}
const dur=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+String(m%60).padStart(2,"0"):"");
// a night is named by its evening, as monthGrid's bestYmd is; a window that starts after midnight also names that morning
const nightTxt=(ymd,w,yr)=>dayTxt(new Date(atlHour(ymd,18)))+(yr?" "+yr:"")+(fmtYmd.format(w.start)!==ymd?` (early ${dayTxt(w.start)})`:"");
const moonTxt=w=>`the moon is ${Math.round(w.moonIllum*100)}% lit and `+(w.moonUpMinutes===0?"below the horizon throughout":w.moonUpMinutes>=w.minutes?"up throughout":`up for ${w.moonUpMinutes} of the ${w.minutes} minutes`);
const CX0=34,CW=(W-68)/12;
const skycal={ctl:[{k:"y",type:"seg",opts:["",""],v:0},{k:"mo",type:"range",min:0,max:11,step:1,v:0,fmt:v=>MONL[v]}],
 prep(){const today=fmtYmd.format(new Date()),y0=+today.slice(0,4);this._today={ymd:today,y:y0,m:+today.slice(5,7)};
  this.ctl[0].opts=[String(y0),String(y0+1)];const nx=this._next=nextGood(today,y0);this.ctl[0].v=nx?nx.y-y0:0;this.ctl[1].v=nx?nx.m-1:this._today.m-1;},
 cap(s,i){const nx=this._next,nw=nx&&win(nx.ymd),w=i.w;
  const sel=w?`${MONL[s.mo]} ${i.yr}: the best night is the night of ${nightTxt(i.c.bestYmd,w)}, with the core up in a dark sky from ${hm(w.start)} to ${hm(w.end)} Atlanta time; ${moonTxt(w)}.`:
   `${MONL[s.mo]} ${i.yr}: no good night. The core is only up in daylight or twilight, or the moon is too bright.`;
  const next=!nw?" No good window in the next two years.":nx.ymd===(i.c.bestYmd||"")?" That's the next good window from today.":` Next good window from today: the night of ${nightTxt(nx.ymd,nw,nx.y)}, ${hm(nw.start)}–${hm(nw.end)}.`;
  return sel+next;},
 draw(g,s){const td=this._today||(this.prep(),this._today),yr=td.y+s.y,cells=grid(yr),c=cells[s.mo],w=c.bestYmd?win(c.bestYmd):null;this.info={yr,c,w};
  if(!g.canvas._lnClick){g.canvas._lnClick=1;g.canvas.style.cursor="pointer";g.canvas.addEventListener("click",e=>{const b=g.canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H,i=Math.floor((x-CX0)/CW);
    if(y>392||i<0||i>11)return;const rg=g.canvas.parentNode&&g.canvas.parentNode.querySelector(".figctl input[type=range]");if(rg){rg.value=i;rg.dispatchEvent(new Event("input"));}});}
  panel(g);T(g,"Milky Way core from Atlanta, "+yr,CX0,52,30,K.ink,{w:800});T(g,"Best night each month (core above 10°, dark sky, moon down or thin)",CX0,84,22,K.mute);
  cells.forEach((m,i)=>{const x=CX0+i*CW,on=i===s.mo,h=m.minutes/400*180,isT=yr===td.y&&i===td.m-1;
    if(on){g.fillStyle="#1f2430";rr(g,x+2,100,CW-4,270,8);g.fill();g.strokeStyle=K.ink;g.lineWidth=2;g.stroke();}
    if(m.minutes){g.fillStyle=on?K.gold:rgba(K.gold,.62);rr(g,x+CW/2-21,322-h,42,h,5);g.fill();if(on)T(g,dur(m.minutes),x+CW/2,314-h,21,K.gold,{a:"center",w:800});}
    else{g.fillStyle=K.line;g.fillRect(x+CW/2-10,320,20,3);}
    T(g,MON[i],x+CW/2,354,24,on?K.ink:K.mute,{a:"center",w:on?800:600});if(isT){g.fillStyle=K.blue;g.beginPath();g.arc(x+CW/2,368,4,0,7);g.fill();T(g,"today",x+CW/2,390,19,K.blue,{a:"center",w:700});}});
  // the chosen night, 18:00 to 07:00 Atlanta time
  g.fillStyle=K.bg2;rr(g,16,402,W-32,190,10);g.fill();
  const ymd=c.bestYmd||(yr+"-"+String(s.mo+1).padStart(2,"0")+"-15"),nt=night(ymd),L0=150,L1=W-40,txh=t=>L0+(t-nt.t0)/(78*600000)*(L1-L0);
  const ttl=w?`Best night: ${nightTxt(c.bestYmd,w)}, ${hm(w.start)}–${hm(w.end)}`:`No good night in ${MONL[s.mo]}`;
  T(g,ttl,36,440,Math.min(28,Math.floor(28*(W-72)/tw(g,ttl,28,{w:800}))),w?K.ink:K.mute,{w:800});
  T(g,w?moonTxt(w).replace(/^t/,"T"):`The night of 15 ${MONL[s.mo]}, for comparison:`,36,472,22,K.mute);
  [["dark sky",0,"#6f8ee6"],["core up",1,K.gold],["moon up",2,"#c9ced8"]].forEach(([lab,k,col],j)=>{const y=484+j*23;T(g,lab,30,y+18,23,K.mute,{w:700});
    g.fillStyle=K.grid;g.fillRect(L0,y+2,L1-L0,18);nt.out.forEach((o,i)=>{if(o[k]&&i<78){g.fillStyle=col;g.fillRect(txh(nt.t0+i*600000),y+2,(L1-L0)/78+.5,18);}});});
  if(w){g.strokeStyle="#fff";g.lineWidth=3;const a=txh(w.start.getTime()),b=txh(w.end.getTime());g.strokeRect(a-1,480,Math.max(4,b-a+2),73);}
  for(let h=0;h<=13;h+=3){const x=L0+h/13*(L1-L0);g.fillStyle=K.line;g.fillRect(x-1,556,2,6);T(g,String((18+h)%24).padStart(2,"0")+":00",x,585,23,K.mute,{a:"center"});}}};

/* ---------- mounting ---------- */
const SPECS={expo,fov,stand,dofcalc,handheld,motion,startrail,skycal},IDS=Object.keys(SPECS);
IDS.forEach(id=>{const sp=SPECS[id],d=sp.draw;sp.draw=function(g,s,h){try{return d.call(this,g,s,h);}catch(e){errors.push(id+": "+((e&&e.message)||e));throw e;}};});
function build(id,mount){const sp=SPECS[id];if(!sp||!mount)return null;if(sp.prep)sp.prep();const fig=PF.mountSpec(sp,mount,id);if(fig)fig.classList.add("lnf-"+id);return fig||null;}
window.LearnFigs={build,has:id=>Object.prototype.hasOwnProperty.call(SPECS,id),ids:IDS,errors};
})();
