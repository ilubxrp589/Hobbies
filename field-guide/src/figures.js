/* Lesson figures for the Atlanta photo path: small canvas illustrations, drawn procedurally
   (no photos), each with a control so the idea can be tried. Exposes window.PathFigs.build(id, mount). */
(function(){
const W=900, H=600;   // 3:2, the T7's own frame shape
const cv=(w=W,h=H)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
const X=c=>c.getContext("2d");
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];};
const rgb=(c,a)=>a==null?`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`:`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const mixc=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));

/* ---------- light through the day: 0 midday · .4 golden · .55 sunset · .72 blue hour · 1 night ---------- */
const KEYS=[
 {t:0,   top:"#4f86d1",bot:"#d3e5f5",face:"#c3c9d3",side:"#848fa2",ground:"#5f6e4c",win:0,   sun:"#fffbe8",tree:"#3f5a35"},
 {t:.4,  top:"#6a8acb",bot:"#f5cb8c",face:"#e2ae78",side:"#6a6c86",ground:"#6a5a35",win:.08, sun:"#ffd27a",tree:"#3b4a2c"},
 {t:.55, top:"#3e4889",bot:"#f08c4e",face:"#a8705c",side:"#3a3d61",ground:"#3e3230",win:.35, sun:"#ff8a3d",tree:"#262a26"},
 {t:.72, top:"#15235a",bot:"#4f70b3",face:"#28315a",side:"#181e40",ground:"#181e33",win:.92, sun:"#4f70b3",tree:"#121628"},
 {t:1,   top:"#04060e",bot:"#131a31",face:"#0b0e1b",side:"#070912",ground:"#090b14",win:1,   sun:"#131a31",tree:"#06070d"}];
function pal(t){t=clamp(t,0,1);let i=0;while(i<KEYS.length-2&&t>KEYS[i+1].t)i++;const a=KEYS[i],b=KEYS[i+1],k=(t-a.t)/(b.t-a.t);
  const o={};for(const n of["top","bot","face","side","ground","sun","tree"])o[n]=mixc(hex(a[n]),hex(b[n]),k);o.win=lerp(a.win,b.win,k);return o;}

function sky(g,p,horizon,opts={}){
  const gr=g.createLinearGradient(0,0,0,horizon);gr.addColorStop(0,rgb(p.top));gr.addColorStop(1,rgb(p.bot));g.fillStyle=gr;g.fillRect(0,0,W,horizon+2);
  if(opts.sun){const [sx,sy,sr]=opts.sun;const gl=g.createRadialGradient(sx,sy,0,sx,sy,sr*7);gl.addColorStop(0,rgb(p.sun,.85));gl.addColorStop(1,rgb(p.sun,0));g.fillStyle=gl;g.fillRect(0,0,W,horizon);
    g.fillStyle=rgb(mixc(p.sun,[255,255,255],.6));g.beginPath();g.arc(sx,sy,sr,0,7);g.fill();}
}
function clouds(g,seed,y0,y1,col,alpha,n=7,soft=1){const r=rng(seed);for(let i=0;i<n;i++){const x=r()*W,y=lerp(y0,y1,r()),w=120+r()*220;g.fillStyle=rgb(col,alpha*(.5+r()*.5));
  for(let j=0;j<6;j++){g.beginPath();g.ellipse(x+(j-3)*w*.14,y+(r()-.5)*14*soft,w*.18,w*.07*soft,0,0,7);g.fill();}}}

/* a skyline in the Atlanta manner: a tall spire, a round tower, stepped tops; two rows, the back one hazier */
const cityCache={};
function cityModel(seed){
  if(cityCache[seed])return cityCache[seed];const r=rng(seed);const rows=[[],[]];
  for(const row of[0,1]){let x=-30;while(x<W+30){const w=row?24+r()*40:30+r()*60;const c=Math.pow(Math.max(0,1-Math.abs((x+w/2)/W-.52)*2.3),1.3);
      const h=(row?55:32)+c*(row?330:150)*(.55+r()*.6)+r()*(row?40:26);const k=r();
      if(!row&&r()<.18){x+=w*.6;continue;}   // gaps in the low front row let the towers behind show
      rows[row].push({x,w,h,kind:k<.1?"spire":k<.2?"cyl":k<.38?"step":"flat",s:Math.floor(r()*1e9)});x+=w+(r()<.35?2+r()*10:-r()*6);}}
  // a landmark spire near the centre of the back row
  rows[1].push({x:W*.47,w:44,h:370,kind:"spire",s:7});
  rows[1].sort((a,b)=>a.x-b.x);
  return cityCache[seed]=rows;}
function building(g,b,baseY,p,haze,skyBot,winMul,P){
  const face=mixc(p.face,skyBot,haze),side=mixc(p.side,skyBot,haze*.8);
  const top=baseY-b.h,x0=b.x,x1=b.x+b.w,sw=Math.min(10,b.w*.16);
  const poly=(pts,fill)=>{g.fillStyle=fill;g.beginPath();pts.forEach((q,i)=>{const [a,c]=P?P(q[0],q[1]):q;i?g.lineTo(a,c):g.moveTo(a,c);});g.closePath();g.fill();};
  if(b.kind==="cyl"){const gr=g.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,rgb(mixc(face,[255,255,255],.12)));gr.addColorStop(.7,rgb(face));gr.addColorStop(1,rgb(side));
    poly([[x0,baseY],[x0,top],[x1,top],[x1,baseY]],gr);poly([[x0,top],[x0+b.w*.5,top-b.w*.18],[x1,top]],rgb(side));}
  else{poly([[x0,baseY],[x0,top],[x1-sw,top],[x1-sw,baseY]],rgb(face));poly([[x1-sw,baseY],[x1-sw,top],[x1,top+4],[x1,baseY]],rgb(side));}
  if(b.kind==="step")poly([[x0+b.w*.2,top],[x0+b.w*.2,top-26],[x1-b.w*.25,top-26],[x1-b.w*.25,top]],rgb(face));
  if(b.kind==="spire"){const gold=mixc([214,170,80],skyBot,haze);poly([[x0+b.w*.12,top],[x0+b.w*.5,top-b.w*1.15],[x1-b.w*.12,top]],rgb(mixc(gold,p.side,.35+.5*p.win)));
    g.strokeStyle=rgb(side);g.lineWidth=2;g.beginPath();const a=P?P(x0+b.w*.5,top-b.w*1.15):[x0+b.w*.5,top-b.w*1.15],c=P?P(x0+b.w*.5,top-b.w*1.15-26):[x0+b.w*.5,top-b.w*1.15-26];g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.stroke();}
  // windows: dark glass by day, lit at blue hour and night
  const r=rng(b.s),lit=p.win*winMul;
  for(let y=top+8;y<baseY-8;y+=10)for(let x=x0+5;x<x1-sw-4;x+=8){const q=r();
    if(lit>.05&&q<lit*.85){g.fillStyle=`rgba(255,${200+((q*400)|0)%40},${120+((q*900)|0)%60},${(.45+q*.55)*Math.min(1,lit*1.2)*(1-haze*.5)})`;}
    else if(lit<.3){g.fillStyle=`rgba(20,35,60,${.18*(1-haze)})`;}else continue;
    if(P){const a=P(x,y),c=P(x+4,y+5);g.fillRect(a[0],a[1],Math.max(1,c[0]-a[0]),Math.max(1,c[1]-a[1]));}else g.fillRect(x,y,4,5);}
}
function city(g,o){
  const p=o.p||pal(o.t),rows=cityModel(o.seed||1),baseY=o.baseY,s=o.scale||1,cx=o.cx==null?W/2:o.cx;
  g.save();g.translate(cx,baseY);g.scale(s,s);g.translate(-W/2,-baseY);
  for(const b of rows[1])building(g,b,baseY,p,o.haze==null?.35:o.haze,p.bot,1,o.P);
  for(const b of rows[0])building(g,b,baseY,p,(o.haze==null?.35:o.haze)*.25,p.bot,1,o.P);
  g.restore();}
function trees(g,y,x0,x1,o){const r=rng(o.seed||5),col=o.col;g.fillStyle=rgb(col);
  for(let x=x0;x<x1;x+=o.gap||14){const s=(o.size||30)*(.7+r()*.6);
    if(o.pine){g.beginPath();g.moveTo(x-s*.32,y);g.lineTo(x,y-s*1.5);g.lineTo(x+s*.32,y);g.fill();}
    else{g.beginPath();g.arc(x,y-s*.55,s*.5,0,7);g.arc(x+s*.3,y-s*.4,s*.38,0,7);g.arc(x-s*.3,y-s*.35,s*.36,0,7);g.fill();g.fillRect(x-s*.5,y-s*.3,s,s*.3);}}}
function pine(g,x,baseY,h,col){g.fillStyle=rgb(mixc(col,[40,30,20],.4));g.fillRect(x-h*.025,baseY-h*.3,h*.05,h*.3);g.fillStyle=rgb(col);
  for(let i=0;i<4;i++){const y=baseY-h*.22-i*h*.2,w=h*(.36-i*.07);g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h*.34);g.lineTo(x+w,y);g.closePath();g.fill();}}
function ground(g,y,col,col2){const gr=g.createLinearGradient(0,y,0,H);gr.addColorStop(0,rgb(col));gr.addColorStop(1,rgb(col2||mixc(col,[0,0,0],.4)));g.fillStyle=gr;g.fillRect(0,y,W,H-y);}
function granite(g,o){ // a granite dome, lit from one side; low sun brings out its streaks
  const {cx,baseY,rw,rh,p,side,rake}=o;g.save();g.beginPath();g.moveTo(cx-rw,baseY);
  for(let i=0;i<=40;i++){const u=i/40*2-1;g.lineTo(cx+u*rw,baseY-rh*Math.pow(1-u*u,.55));}g.closePath();g.clip();
  const lit=mixc([196,190,180],p.sun,.35+.4*rake),shade=mixc([96,96,104],p.side,.5);
  const gr=g.createLinearGradient(cx-rw*side,0,cx+rw*side,0);gr.addColorStop(0,rgb(mixc(lit,[255,255,255],.1)));gr.addColorStop(.55,rgb(mixc(lit,shade,.35+.3*rake)));gr.addColorStop(1,rgb(mixc(shade,[20,20,30],.25*rake)));
  g.fillStyle=gr;g.fillRect(cx-rw,baseY-rh,rw*2,rh);
  const r=rng(11);for(let i=0;i<60;i++){const x=cx-rw+r()*rw*2,len=rh*(.2+r()*.7);g.strokeStyle=`rgba(30,30,40,${(.05+.22*rake)*r()})`;g.lineWidth=1+r()*3;g.beginPath();g.moveTo(x,baseY-rh*1.05);g.bezierCurveTo(x+r()*8,baseY-rh*.6,x-r()*8,baseY-rh*.4,x+(r()-.5)*10,baseY-rh+len);g.stroke();}
  g.restore();}
// soft blur by shrinking and re-enlarging (works in every browser)
function blurred(src,r){if(r<.6)return src;const s=Math.max(1,r*.9),w=Math.max(8,Math.round(src.width/s)),h=Math.max(8,Math.round(src.height/s));
  const a=cv(w,h),ga=X(a);ga.imageSmoothingQuality="high";ga.drawImage(src,0,0,w,h);const b=cv(src.width,src.height),gb=X(b);gb.imageSmoothingQuality="high";gb.drawImage(a,0,0,src.width,src.height);return b;}
function layer(fn){const c=cv();fn(X(c));return c;}

/* ---------- pixel tools ---------- */
const S2L=new Float32Array(256);for(let i=0;i<256;i++){const v=i/255;S2L[i]=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
const l2s=v=>{v=clamp(v,0,1);return 255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055);};
function pixels(c,fn){const g=X(c),im=g.getImageData(0,0,c.width,c.height),d=im.data;fn(d);g.putImageData(im,0,0);}
function exposeLUT(ev){const m=Math.pow(2,ev),t=new Uint8ClampedArray(256);for(let i=0;i<256;i++)t[i]=l2s(S2L[i]*m);return t;}
function noise(c,sigma,chroma,seed){const r=rng(seed);pixels(c,d=>{for(let i=0;i<d.length;i+=4){const n=(r()+r()+r()-1.5)*sigma;const cn=chroma?(r()-.5)*chroma:0;d[i]+=n+cn;d[i+1]+=n-cn*.5;d[i+2]+=n+cn*.8;}});}

/* ---------- reusable scenes ---------- */
function cityScene(g,t,o={}){const p=pal(t),hz=o.horizon||H*.66;sky(g,p,hz,{sun:o.sun});if(o.clouds)clouds(g,o.clouds,40,hz*.6,mixc(p.bot,[255,255,255],.3),.35);
  city(g,{p,baseY:hz,seed:o.seed||1,scale:o.scale||1,cx:o.cx,haze:o.haze});ground(g,hz,p.ground);if(o.trees)trees(g,hz+6,-10,W+10,{col:p.tree,size:26,gap:22,seed:4});}

/* a standing person, h tall, feet at baseY. lit = [skin, jacket] colours, or null for a silhouette in col */
function figure(g,x,baseY,h,col,lit){const sk=lit?lit[0]:col,jk=lit?lit[1]:col,lg=lit?mixc(lit[1],[20,22,30],.6):col;
  g.fillStyle=rgb(lg);g.fillRect(x-h*.075,baseY-h*.46,h*.065,h*.46);g.fillRect(x+h*.01,baseY-h*.46,h*.065,h*.46);
  g.fillStyle=rgb(jk);g.beginPath();g.moveTo(x-h*.125,baseY-h*.44);g.lineTo(x-h*.11,baseY-h*.8);g.quadraticCurveTo(x,baseY-h*.83,x+h*.11,baseY-h*.8);g.lineTo(x+h*.125,baseY-h*.44);g.fill();
  g.fillRect(x-h*.16,baseY-h*.79,h*.05,h*.35);g.fillRect(x+h*.11,baseY-h*.79,h*.05,h*.35);
  g.fillStyle=rgb(sk);g.beginPath();g.arc(x,baseY-h*.9,h*.08,0,7);g.fill();}
/* a head and shoulders, for the light-on-a-face and lens figures */
function face(g,cx,cy,hr,o){const sk=o.skin||[201,162,126];
  g.fillStyle=rgb(o.jacket||[47,77,110]);g.beginPath();g.ellipse(cx,cy+hr*2.25,hr*2.1*(o.narrow||1),hr*1.35,0,Math.PI,0);g.fill();
  g.fillStyle=rgb(mixc(sk,[0,0,0],.12));g.fillRect(cx-hr*.3,cy+hr*.7,hr*.6,hr*.7);
  if(!o.noEars){g.fillStyle=rgb(sk);g.beginPath();g.ellipse(cx-hr*.79,cy+hr*.05,hr*.12,hr*.2,0,0,7);g.ellipse(cx+hr*.79,cy+hr*.05,hr*.12,hr*.2,0,0,7);g.fill();}
  g.save();g.beginPath();g.ellipse(cx,cy,hr*(o.wide||.78),hr,0,0,7);g.clip();g.fillStyle=rgb(sk);g.fillRect(cx-hr,cy-hr,hr*2,hr*2);
  if(o.shade)o.shade(g,cx,cy,hr);g.restore();
  g.fillStyle=o.sil?rgb(sk):"#2b2018";g.beginPath();g.ellipse(cx,cy-hr*.52,hr*.84,hr*.56,0,Math.PI,0);g.fill();
  if(o.sil)return;
  const ex=o.eyeX||.3;g.fillStyle=o.sockets?"rgba(40,26,20,.55)":"rgba(0,0,0,0)";[-1,1].forEach(sd=>{g.beginPath();g.ellipse(cx+sd*hr*ex,cy-hr*.06,hr*.17,hr*.11,0,0,7);g.fill();});
  g.fillStyle="#2a2a2a";[-1,1].forEach(sd=>{g.beginPath();g.ellipse(cx+sd*hr*ex,cy-hr*.07,hr*.07,hr*(o.squint?.025:.045),0,0,7);g.fill();});
  if(o.catch){g.fillStyle="#fff";[-1,1].forEach(sd=>{g.beginPath();g.arc(cx+sd*hr*ex+hr*.02,cy-hr*.09,hr*.018,0,7);g.fill();});}
  g.fillStyle=rgb(mixc(sk,[120,60,40],.25));g.beginPath();g.ellipse(cx,cy+hr*.2,hr*(o.nose||.1),hr*(o.nose?o.nose*1.2:.16),0,0,7);g.fill();
  g.strokeStyle="#8a4b3c";g.lineWidth=Math.max(2,hr*.035);g.beginPath();g.arc(cx,cy+hr*.36,hr*.17,.25,Math.PI-.25);g.stroke();
  if(o.rim){g.strokeStyle=o.rim;g.lineWidth=hr*.06;g.beginPath();g.ellipse(cx,cy-hr*.06,hr*.86,hr*1.06,0,Math.PI*1.03,Math.PI*1.97);g.stroke();}}

/* ---------- figures ---------- */
const FIGS={
 dof:{ctl:[{k:"f",type:"seg",opts:["f/4","f/5.6","f/8","f/11","f/16","f/22"],v:2}],
  cap:s=>["Only the middle is sharp: the flowers and the skyline both blur. Good for one detail, not a landscape.","Still shallow: the near flowers are soft.","Nearly everything sharp, and the best all-round stop on your lenses (the 75–300 stays soft at 300 mm).","Near to far looks sharp. Diffraction has begun trimming fine detail, which you would only see zoomed to 100%.","Still deep, but diffraction now softens every edge a little.","Diffraction: the whole frame is softer. Use it only when you need the depth or a long exposure."][s.f],
  draw(g,s){const f=[4,5.6,8,11,16,22][s.f],t=.36,p=pal(t);
   const bg=layer(c=>{sky(c,p,H*.52,{sun:[W*.82,H*.2,16]});city(c,{p,baseY:H*.52,seed:2,scale:.62,haze:.45});});
   const mid=layer(c=>{c.fillStyle=rgb(mixc(p.ground,[120,150,80],.4));c.fillRect(0,H*.5,W,H*.5);trees(c,H*.56,-20,W+20,{col:mixc(p.tree,[90,110,60],.25),size:48,gap:30,seed:8});
     c.fillStyle=rgb(mixc(p.ground,[150,170,90],.5));c.fillRect(0,H*.56,W,H);});
   const fg=layer(c=>{const r=rng(3);for(let i=0;i<70;i++){const x=r()*W*.55-30,y=H*.78+r()*H*.3,sz=10+r()*16;c.strokeStyle="rgba(60,100,40,.9)";c.lineWidth=3;c.beginPath();c.moveTo(x,y+40);c.lineTo(x+(r()-.5)*10,y);c.stroke();
     c.fillStyle=r()<.5?"#f2d34b":"#e9eef2";for(let k=0;k<6;k++){c.beginPath();c.ellipse(x+Math.cos(k)*sz*.5,y+Math.sin(k)*sz*.5,sz*.36,sz*.2,k,0,7);c.fill();}c.fillStyle="#c98a1b";c.beginPath();c.arc(x,y,sz*.22,0,7);c.fill();}});
   const fb=Math.max(0,16*(4/f)-4),bb=Math.max(0,8*(4/f)-1.5),diff=f>=16?(f-12)/8*1.6:f>=11?.5:0;
   const out=layer(c=>{c.drawImage(blurred(bg,bb),0,0);c.drawImage(mid,0,0);c.drawImage(blurred(fg,fb),0,0);});
   g.drawImage(blurred(out,diff),0,0);}},

 iso:{ctl:[{k:"i",type:"seg",opts:["100","400","800","1600","3200","6400"],v:0}],
  cap:s=>["ISO 100: clean. Use it whenever the camera is steady.","ISO 400: still clean.","ISO 800: grain appears in the dark sky if you look closely.","ISO 1600: visible grain. Judge it at the size you will print.","ISO 3200: grain and some colour speckle.","ISO 6400: heavy grain and colour noise. Better a tripod at ISO 100."][s.i],
  draw(g,s){const iso=[100,400,800,1600,3200,6400][s.i];cityScene(g,.93,{seed:3,horizon:H*.7});
   for(let i=0;i<9;i++){const x=40+i*105,y=H*.7;const gl=g.createRadialGradient(x,y-60,0,x,y-60,70);gl.addColorStop(0,"rgba(255,200,120,.55)");gl.addColorStop(1,"rgba(255,200,120,0)");g.fillStyle=gl;g.fillRect(x-80,y-140,160,160);g.fillStyle="#222";g.fillRect(x-2,y-60,4,60);}
   const c=g.canvas;if(iso>100)noise(c,2.2*Math.pow(iso/100,.62),iso>=1600?Math.pow(iso/1600,1.2)*14:0,iso);}},

 histo:{extra:150,ctl:[{k:"ev",type:"range",min:-2,max:2,step:1/3,v:0,fmt:v=>(v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(1)+" EV"}],
  cap:(s,info)=>info.clip>3?"Too bright: the right wall is hit, and the red areas are pure white with no detail left. Dial it down.":info.clip>.8?"Just touching the right wall. Some sky around the sun is lost; try a third of a stop less.":info.mean<.22?"Dark and safe. Nothing is lost, but lifting this much later adds noise.":"Good: only the sun itself touches the right wall, and the sky keeps its detail.",
  draw(g,s,hg){const base=this._base||(this._base=layer(c=>{cityScene(c,.42,{seed:5,sun:[W*.7,H*.38,22],clouds:9});}));g.drawImage(base,0,0);
   const lut=exposeLUT(s.ev),bins=new Float32Array(64);let clip=0,sum=0,n=0;
   pixels(g.canvas,d=>{for(let i=0;i<d.length;i+=4){const r=lut[d[i]],gg=lut[d[i+1]],b=lut[d[i+2]];const y=.299*r+.587*gg+.114*b;bins[Math.min(63,y/4|0)]++;sum+=y;n++;
     if(r>=254||gg>=254||b>=254){clip++;d[i]=235;d[i+1]=40;d[i+2]=50;}else{d[i]=r;d[i+1]=gg;d[i+2]=b;}}});
   this.info={clip:clip/n*100,mean:sum/n/255};
   const hw=hg.canvas.width,hh=hg.canvas.height;hg.fillStyle="#101216";hg.fillRect(0,0,hw,hh);const mx=Math.max(...bins);
   for(let i=0;i<64;i++){const bh=Math.sqrt(bins[i]/mx)*(hh-28);hg.fillStyle=i===63&&bins[i]>n*.0005?"#eb2832":"#d9dde3";hg.fillRect(12+i*(hw-24)/64,hh-12-bh,(hw-24)/64-2,bh);}
   hg.fillStyle="#8b93a0";hg.font="500 15px ui-monospace,Menlo,monospace";hg.fillText("darks",14,18);hg.fillText("brights",hw-74,18);
   hg.strokeStyle="#8b93a0";hg.setLineDash([4,4]);hg.beginPath();hg.moveTo(hw-12,6);hg.lineTo(hw-12,hh-10);hg.stroke();hg.setLineDash([]);}},

 af:{ctl:[{k:"st",type:"seg",opts:["1 · Aim the centre","2 · Half-press, hold","3 · Recompose"],v:0}],
  cap:s=>["Put the centre AF point on the subject. It's the cross-type point, the most reliable of the nine.","Half-press: the point lights red and focus locks. Keep holding.","Still holding, move the camera to your real framing, then press all the way."][s.st],
  draw(g,s){const shift=s.st===2?-W*.18:0;g.save();g.translate(shift,0);cityScene(g,.38,{seed:6});g.restore();
   g.fillStyle="rgba(0,0,0,.55)";g.fillRect(0,0,W,40);g.fillRect(0,H-40,W,40);g.fillRect(0,0,40,H);g.fillRect(W-40,0,40,H);
   const pts=[[0,0],[0,-1],[0,1],[-1,0],[1,0],[-.55,-.55],[.55,-.55],[-.55,.55],[.55,.55]];
   pts.forEach(([a,b],i)=>{const x=W/2+a*210,y=H/2+b*130;g.lineWidth=2.5;g.strokeStyle=i===0&&s.st===1?"#ff3b30":"rgba(255,255,255,.85)";if(i===0&&s.st===1){g.fillStyle="rgba(255,59,48,.35)";g.fillRect(x-13,y-9,26,18);}g.strokeRect(x-13,y-9,26,18);});
   g.fillStyle="rgba(0,0,0,.7)";g.fillRect(40,H-40,W-80,40);g.fillStyle="#7bd88f";g.font="600 20px ui-monospace,Menlo,monospace";g.fillText(s.st===0?"Av  1/250  F8.0  ISO 100":s.st===1?"●  1/250  F8.0  ISO 100   focus locked":"●  1/250  F8.0  ISO 100   recomposed",60,H-13);}},

 shake:{ctl:[{k:"sh",type:"seg",opts:["1/500","1/250","1/125","1/60","1/30","1/15","1/8","1/4"],v:3},{k:"is",type:"toggle",label:"Stabilizer on"}],
  cap:(s,info)=>(info.b<1?"Sharp.":info.b<4?"Soft at 100%: fine for a phone screen, not for a print.":"Visibly shaken.")+" At 55 mm your handheld limit is about 1/100 s"+(s.is?", and about 1/40 s with the stabilizer (Canon rates it higher; a lab test measured about 1⅓ stops).":"."),
  draw(g,s){const t=[1/500,1/250,1/125,1/60,1/30,1/15,1/8,1/4][s.sh],eff=s.is?t/2.5:t,b=Math.min(36,Math.max(0,eff/(1/90)-.55)*3.2);this.info={b};
   const base=this._base||(this._base=layer(c=>{c.save();c.translate(W/2,H*.95);c.scale(1.9,1.9);c.translate(-W/2,-H*.95);cityScene(c,.5,{seed:9,horizon:H*.95});c.restore();}));
   if(b<.6){g.drawImage(base,0,0);return;}const r=rng(12),n=12;let x=0,y=0;g.globalAlpha=1;g.drawImage(base,0,0);g.globalAlpha=1/n*1.6;
   for(let i=0;i<n;i++){x+=(r()-.5)*b*.7;y+=(r()-.45)*b*.7;g.drawImage(base,x,y);}g.globalAlpha=1;}},

 layers:{ctl:[{k:"m",type:"seg",opts:["Without a foreground","With a foreground","Show the layers"],v:1}],
  cap:s=>["Flat: the slope and the sky, and nothing to step into.","A rock pool and a pine up close give the eye a way in, and the frame gets depth.","Foreground, middle, background: three distances, three sizes."][s.m],
  draw(g,s){const p=pal(.42);sky(g,p,H*.5,{sun:[W*.18,H*.32,18]});clouds(g,21,60,200,[255,240,220],.35);
   trees(g,H*.5,-10,W+10,{col:mixc(p.tree,p.bot,.45),size:22,gap:16,seed:2,pine:true});
   g.fillStyle=rgb(mixc([168,164,156],p.sun,.2));g.beginPath();g.moveTo(0,H*.62);g.bezierCurveTo(W*.3,H*.5,W*.6,H*.52,W,H*.6);g.lineTo(W,H);g.lineTo(0,H);g.fill();
   const r=rng(4);for(let i=0;i<40;i++){g.fillStyle=`rgba(70,70,80,${.08+r()*.12})`;g.beginPath();g.ellipse(r()*W,H*.62+r()*H*.38,10+r()*50,3+r()*10,0,0,7);g.fill();}
   if(s.m>0){g.fillStyle="#5d6f8c";g.beginPath();g.ellipse(W*.3,H*.88,190,52,0,0,7);g.fill();g.fillStyle="rgba(255,220,170,.5)";g.beginPath();g.ellipse(W*.26,H*.86,120,22,0,0,7);g.fill();
     g.fillStyle="#b3271f";for(let i=0;i<30;i++){g.beginPath();g.arc(W*.08+r()*W*.4,H*.8+r()*H*.18,3+r()*3,0,7);g.fill();}
     pine(g,W*.8,H*.9,H*.62,p.tree);}
   if(s.m===2){const lab=(y0,y1,col,txt)=>{g.fillStyle=col;g.fillRect(0,y0,W,y1-y0);g.fillStyle="#fff";g.font="700 22px system-ui,sans-serif";g.fillText(txt,18,y0+30);};
     lab(H*.76,H,"rgba(201,138,27,.32)","Foreground");lab(H*.53,H*.76,"rgba(43,71,160,.28)","Middle");lab(0,H*.53,"rgba(91,75,138,.25)","Background");}}},

 lines:{ctl:[{k:"m",type:"seg",opts:["The photo","Show the lines"],v:0}],
  cap:s=>s.m?"The trail edges and the rail run in from the bottom corners and meet at the skyline: the eye follows them in.":"A trail shot from low down, with the skyline at the end of it.",
  draw(g,s){cityScene(g,.4,{seed:4,horizon:H*.48,scale:.7,haze:.5});const vx=W*.56,vy=H*.48;
   g.fillStyle="#6b6458";g.beginPath();g.moveTo(W*.08,H);g.lineTo(vx-6,vy);g.lineTo(vx+6,vy);g.lineTo(W*.92,H);g.fill();
   g.fillStyle="#4f6b3a";g.beginPath();g.moveTo(0,H);g.lineTo(0,H*.55);g.lineTo(vx-6,vy);g.lineTo(W*.08,H);g.fill();g.beginPath();g.moveTo(W,H);g.lineTo(W,H*.55);g.lineTo(vx+6,vy);g.lineTo(W*.92,H);g.fill();
   g.strokeStyle="#c9c2b4";g.lineWidth=3;for(const a of[.35,.65]){g.beginPath();g.moveTo(lerp(W*.08,W*.92,a),H);g.lineTo(vx+(a-.5)*8,vy);g.stroke();}
   trees(g,H*.52,0,W*.42,{col:[50,70,40],size:40,gap:34,seed:3});trees(g,H*.52,W*.68,W,{col:[50,70,40],size:40,gap:34,seed:6});
   const r=rng(2);for(let i=0;i<5;i++){const d=Math.pow(r(),1.5),x=lerp(W*.45,vx,1-d*.9)+r()*40,y=lerp(H*.98,vy,1-d)+0;g.fillStyle="#2c2c34";g.fillRect(x,y-40*d-4,8*d+2,40*d+4);}
   if(s.m){g.strokeStyle="#ffb44c";g.lineWidth=5;g.setLineDash([14,10]);for(const [x0,y0] of[[W*.08,H],[W*.92,H],[W*.5,H]]){g.beginPath();g.moveTo(x0,y0);g.lineTo(vx,vy);g.stroke();}g.setLineDash([]);
     g.fillStyle="#ffb44c";g.beginPath();g.arc(vx,vy,10,0,7);g.fill();}}},

 compress:{ctl:[{k:"f",type:"seg",opts:["18 mm","35 mm","55 mm","105 mm","200 mm","300 mm"],v:0}],
  cap:s=>s.f<2?"Wide: you stand close to the lamp post, and the skyline behind is small and far away.":s.f<4?"You've stepped back and zoomed to keep the lamp post the same size. The skyline grows.":"Long lens from far back: the towers stack up behind the post. That's compression.",
  draw(g,s){const f=[18,35,55,105,200,300][s.f],k=Math.pow(f/18,.82),p=pal(.45),hz=H*.72;sky(g,p,hz,{sun:[W*.15,H*.5,14]});
   city(g,{p,baseY:hz,seed:8,scale:Math.min(6.5,k*.55),haze:.3});ground(g,hz,p.ground);
   g.fillStyle="#1d2026";g.fillRect(W*.74,H*.22,12,H*.78);g.fillRect(W*.7,H*.22,60,10);g.fillStyle="#f6e7b8";g.beginPath();g.arc(W*.72,H*.25,9,0,7);g.fill();
   g.fillStyle="rgba(0,0,0,.6)";g.fillRect(16,16,150,34);g.fillStyle="#fff";g.font="600 19px ui-monospace,Menlo,monospace";g.fillText(f+" mm",30,40);}},

 edges:{ctl:[{k:"m",type:"seg",opts:["As shot","Edges walked"],v:0}],
  cap:s=>s.m?"Two steps right and a little lower: the pole, the sign and the half car are gone, and the skyline has the frame to itself.":"Three things pull your eye out of the picture: a pole cut at the left edge, a bright sign in the corner, and half a car on the right.",
  draw(g,s){cityScene(g,.62,{seed:10,horizon:H*.68});if(!s.m){g.fillStyle="#15161a";g.fillRect(6,0,22,H);g.fillStyle="#fff2b0";g.fillRect(W-170,H-80,150,58);g.fillStyle="#d43f2f";g.font="800 30px system-ui,sans-serif";g.fillText("OPEN",W-140,H-40);
    g.fillStyle="#7a1f1f";g.beginPath();g.roundRect?g.roundRect(W-90,H*.72,140,70,18):g.rect(W-90,H*.72,140,70);g.fill();
    g.strokeStyle="#ff3b30";g.lineWidth=4;for(const [x,y,r] of[[17,H*.45,60],[W-95,H-50,78],[W-30,H*.78,70]]){g.beginPath();g.arc(x,y,r,0,7);g.stroke();}}}},

 verticals:{ctl:[{k:"tl",type:"range",min:0,max:15,step:1,v:9,fmt:v=>v+"° tilt up"}],
  cap:s=>s.tl<2?"Camera level: walls stay vertical, the way your eye expects.":"Tilted up "+s.tl+"°: the towers lean inward, as if falling back.",
  draw(g,s){const k=s.tl/15*.42;const P=(x,y)=>[W/2+(x-W/2)*(1-k*(1-y/H)),y];const p=pal(.3);sky(g,p,H);city(g,{p,baseY:H*1.02,seed:12,haze:.1,P:(x,y)=>{const sx=W/2+(x-W/2)*1.55,sy=H*1.02+(y-H*1.02)*1.55;return P(sx,sy);}});}},
 fixlean:{ctl:[{k:"fx",type:"range",min:0,max:100,step:5,v:0,fmt:v=>v+"% corrected"}],
  cap:s=>s.fx<90?"Drag right: the editor's vertical perspective correction stands the towers back up.":"Corrected. Crop away the empty edges it leaves at the top.",
  draw(g,s){FIGS.verticals.draw(g,{tl:Math.round(10*(1-s.fx/100))});}},

 golden:{ctl:[{k:"tm",type:"range",min:0,max:100,step:5,v:85,fmt:v=>v<15?"Midday":v<60?"Afternoon":"Golden hour"}],
  cap:s=>s.tm<40?"High sun: flat light, short shadows, and the granite looks pale and smooth.":"Low, warm side light: long shadows and every streak in the rock shows.",
  draw(g,s){const u=s.tm/100,t=lerp(0,.42,u),p=pal(t),hz=H*.55;sky(g,p,hz,{sun:[lerp(W*.5,W*.1,u),lerp(H*.08,H*.42,u),16]});clouds(g,3,50,170,[255,255,255],.25);
   trees(g,hz+4,-10,W+10,{col:mixc(p.tree,p.bot,.35),size:20,gap:14,seed:5,pine:true});ground(g,hz,mixc(p.ground,p.bot,.2));
   granite(g,{cx:W*.55,baseY:H*1.02,rw:W*.62,rh:H*.5,p,side:lerp(.1,1,u),rake:u});
   const sl=lerp(.15,3.2,u);g.fillStyle=`rgba(30,30,45,${lerp(.25,.45,u)})`;for(const x of[W*.66,W*.8]){g.beginPath();g.moveTo(x-6,H*.86);g.lineTo(x+6,H*.86);g.lineTo(x+6+90*sl,H*.9);g.lineTo(x-6+90*sl,H*.9);g.fill();}
   for(const x of[W*.66,W*.8]){pine(g,x,H*.87,150,p.tree);}}},

 bluehour:{ctl:[{k:"m",type:"range",min:0,max:60,step:5,v:25,fmt:v=>v+" min after sunset"}],
  cap:s=>s.m<12?"Just after sunset: the sky is still far brighter than the city lights.":s.m<=35?"Blue hour: the sky and the lights are about equally bright. This is the shot.":"Night: the sky has gone black, and the towers merge into it.",
  draw(g,s){const t=s.m<=25?lerp(.55,.72,s.m/25):lerp(.72,1,(s.m-25)/35);cityScene(g,t,{seed:1,horizon:H*.7});
   const p=pal(t);g.fillStyle=rgb(mixc(p.ground,[0,0,0],.2));g.fillRect(0,H*.7,W,H*.3);g.globalAlpha=.55;g.save();g.translate(0,H*1.4);g.scale(1,-1);g.drawImage(g.canvas,0,0,W,H*.7,0,0,W,H*.7);g.restore();g.globalAlpha=1;
   g.fillStyle=`rgba(10,14,28,${.35})`;g.fillRect(0,H*.7,W,H*.3);}},

 weather:{ctl:[{k:"w",type:"seg",opts:["Clear midday","Overcast","Storm clearing","Fog"],v:3}],
  cap:s=>["Harsh: bright highlights, black shadows, a plain sky.","A giant softbox: even light, rich greens, no hot spots. Ideal for forests and waterfalls.","Dark clouds behind, sun breaking through in front: drama.","Layers of trees fading into the mist: depth with almost no contrast."][s.w],
  draw(g,s){const w=s.w,p=pal(w===0?0:.15),hz=H*.5;
   const top=[[79,134,209],[150,156,166],[48,54,72],[200,204,208]][w],bot=[[211,229,245],[190,194,200],[120,130,150],[226,228,230]][w];
   const gr=g.createLinearGradient(0,0,0,hz);gr.addColorStop(0,rgb(top));gr.addColorStop(1,rgb(bot));g.fillStyle=gr;g.fillRect(0,0,W,hz+2);
   if(w===2)clouds(g,5,40,200,[40,44,60],.8,9,1.6);if(w===1)clouds(g,6,30,220,[170,174,182],.5,10,1.4);
   const rowsN=w===3?5:3;for(let i=0;i<rowsN;i++){const y=hz+i*28,fog=w===3?1-i/(rowsN):0;
     const col=w===0?mixc([40,70,35],[10,20,10],i/3):w===2?mixc([70,100,40],[160,170,60],i/3):mixc([60,85,55],[40,55,40],i/3);trees(g,y+30,-20,W+20,{col:mixc(col,[226,228,230],fog*.85),size:60-i*4,gap:26,seed:20+i});}
   const wy=hz+rowsN*28+20;const wg=g.createLinearGradient(0,wy,0,H);wg.addColorStop(0,rgb(mixc(bot,[90,110,120],.3)));wg.addColorStop(1,rgb(mixc(top,[20,30,40],.5)));g.fillStyle=wg;g.fillRect(0,wy,W,H-wy);
   const r=rng(7);g.fillStyle=w===0?"rgba(255,255,255,.75)":"rgba(255,255,255,.25)";for(let i=0;i<60;i++)g.fillRect(r()*W,wy+r()*(H-wy),20+r()*60,2);
   if(w===0){g.fillStyle="rgba(0,0,0,.35)";g.fillRect(0,hz+40,W,50);}}},

 sunplan:{ctl:[{k:"mo",type:"range",min:0,max:11,step:1,v:(new Date()).getMonth(),fmt:v=>["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][v]+" 15"}],
  cap:(s,info)=>`Mid-${["January","February","March","April","May","June","July","August","September","October","November","December"][s.mo]} in Atlanta: the sun rises about ${info.rise}° and sets about ${info.set}° (compass bearings), with ${info.day} hours of daylight. A planning app shows the same for any date and spot.`,
  draw(g,s){g.fillStyle="#12151b";g.fillRect(0,0,W,H);const cx=W/2,cy=H/2+10,R=230,lat=33.75*Math.PI/180;
   const N=[15,46,74,105,135,166,196,227,258,288,319,349][s.mo],dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(284+N)/365);
   const az=Math.acos(clamp(Math.sin(dec)/Math.cos(lat),-1,1)),rise=Math.round(az*180/Math.PI),set=360-rise,day=(2*Math.acos(clamp(-Math.tan(lat)*Math.tan(dec),-1,1))*180/Math.PI/15).toFixed(1);this.info={rise,set,day};
   g.strokeStyle="#3a404b";g.lineWidth=2;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();g.fillStyle="#8b93a0";g.font="700 32px system-ui,sans-serif";g.textAlign="center";
   [["N",0],["E",90],["S",180],["W",270]].forEach(([l,a])=>{const r=a*Math.PI/180;g.fillText(l,cx+Math.sin(r)*(R+34),cy-Math.cos(r)*(R+34)+11);});
   for(let a=0;a<360;a+=15){const r=a*Math.PI/180;g.beginPath();g.moveTo(cx+Math.sin(r)*(R-8),cy-Math.cos(r)*(R-8));g.lineTo(cx+Math.sin(r)*R,cy-Math.cos(r)*R);g.stroke();}
   g.strokeStyle="rgba(242,196,107,.35)";g.lineWidth=14;g.beginPath();const a0=(rise-90)*Math.PI/180,a1=(set-90)*Math.PI/180;g.arc(cx,cy,R*.72,a0,a1);g.stroke();
   const ray=(deg,col)=>{const r=deg*Math.PI/180;g.strokeStyle=col;g.lineWidth=5;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.sin(r)*R,cy-Math.cos(r)*R);g.stroke();g.fillStyle=col;g.beginPath();g.arc(cx+Math.sin(r)*R,cy-Math.cos(r)*R,12,0,7);g.fill();};
   ray(rise,"#f2c46b");ray(set,"#e0703a");g.fillStyle="#eceef2";g.beginPath();g.arc(cx,cy,6,0,7);g.fill();
   g.font="700 30px system-ui,sans-serif";g.textAlign="left";g.fillStyle="#e0703a";g.fillText("Sunset "+set+"°",30,H-30);g.textAlign="right";g.fillStyle="#f2c46b";g.fillText("Sunrise "+rise+"°",W-30,H-30);
   g.fillStyle="#8b93a0";g.font="600 26px system-ui,sans-serif";g.fillText(day+" h of daylight",W-30,46);g.textAlign="left";}},

 wb:{ctl:[{k:"wb",type:"seg",opts:["Auto","Daylight","Shade"],v:1}],
  cap:s=>["Auto white balance 'corrects' the blue away: the sky turns a dull grey-violet.","Daylight keeps what you saw: a deep blue sky against warm windows.","Shade warms everything: the blue hour starts to look like dusk."][s.wb],
  draw(g,s){const base=this._base||(this._base=layer(c=>cityScene(c,.74,{seed:1,horizon:H*.72})));g.drawImage(base,0,0);
   if(s.wb===1)return;pixels(g.canvas,d=>{let r=0,gg=0,b=0;const n=d.length/4;if(s.wb===0){for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2];}const m=(r+gg+b)/3;var fr=m/(r||1)*.92,fg=m/(gg||1),fb=m/(b||1)*1.05;}else{var fr=1.25,fg=1.04,fb=.72;}
     for(let i=0;i<d.length;i+=4){d[i]*=fr;d[i+1]*=fg;d[i+2]*=fb;}});}},

 trails:{ctl:[{k:"t",type:"seg",opts:["1/60 s","1/4 s","1 s","4 s","15 s","30 s"],v:4}],
  cap:s=>["Frozen: you see cars, not light.","The headlights begin to smear.","Short streaks with ghosts of cars.","Streaks run most of the road; the cars have vanished.","Rivers of light: white coming, red going.","Full trails, and the sky is starting to over-brighten. About 4 s is enough for night traffic at f/11."][s.t],
  draw(g,s){const t=[1/60,1/4,1,4,15,30][s.t];cityScene(g,.72+(s.t>=5?-.03:0),{seed:2,horizon:H*.42,scale:.72,haze:.4});
   const B=(u,lane)=>{const p0=[W*.05,H],p1=[W*.35,H*.62],p2=[W*.6,H*.5],p3=[W*.92,H*.44];const v=1-u;const x=v*v*v*p0[0]+3*v*v*u*p1[0]+3*v*u*u*p2[0]+u*u*u*p3[0],y=v*v*v*p0[1]+3*v*v*u*p1[1]+3*v*u*u*p2[1]+u*u*u*p3[1];const w=lerp(1,.12,u);return[x+lane*80*w*.6,y+lane*70*w,w];};
   g.fillStyle="#1d2030";g.beginPath();for(let i=0;i<=40;i++){const [x,y]=B(i/40,-1.6);i?g.lineTo(x,y):g.moveTo(x,y);}for(let i=40;i>=0;i--){const [x,y]=B(i/40,1.6);g.lineTo(x,y);}g.fill();
   g.globalCompositeOperation="lighter";const r=rng(31),len=Math.min(1,t*.06+.002);
   for(let lane=-1.2;lane<=1.25;lane+=.8){const coming=lane<0;g.globalCompositeOperation=coming?"lighter":"source-over";/* red drawn normally: added up, overlapping cars turn white */for(let c=0;c<9;c++){const u0=r();const n=Math.max(2,Math.round(len*60));g.lineCap="round";
     for(let i=0;i<n;i++){const ua=(u0+len*i/n)%1,ub=(u0+len*(i+1)/n)%1;if(ub<ua)continue;const [x0,y0,w0]=B(ua,lane),[x1,y1]=B(ub,lane);g.strokeStyle=coming?`rgba(255,245,220,${t<.1?.9:.55})`:`rgba(255,60,40,${t<.1?.9:.6})`;g.lineWidth=Math.max(1,7*w0);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();}}}
   g.globalCompositeOperation="source-over";if(t<2){g.globalAlpha=clamp(1-t/2,0,1);const r2=rng(31);for(let lane=-1.2;lane<=1.25;lane+=.8)for(let c=0;c<9;c++){const [x,y,w]=B(r2(),lane);g.fillStyle="#2b2f3a";g.fillRect(x-22*w,y-14*w,44*w,16*w);}g.globalAlpha=1;}}},

 silky:{ctl:[{k:"t",type:"seg",opts:["1/500 s","1/60 s","1/8 s","1/2 s","2 s"],v:3}],
  cap:s=>["Every drop frozen: busy and harsh.","Water still looks gritty.","Starting to flow.","Silky water, sharp rocks. The usual sweet spot.","A smooth veil. Any longer and it loses all texture."][s.t],
  draw(g,s){const t=[1/500,1/60,1/8,1/2,2][s.t];g.fillStyle="#2a3326";g.fillRect(0,0,W,H);trees(g,H*.32,-20,W+20,{col:[44,66,38],size:90,gap:40,seed:13});
   g.fillStyle="#4b4a52";g.beginPath();g.moveTo(0,H*.28);g.lineTo(W*.33,H*.3);g.lineTo(W*.34,H*.9);g.lineTo(0,H);g.fill();g.beginPath();g.moveTo(W,H*.26);g.lineTo(W*.66,H*.3);g.lineTo(W*.65,H*.9);g.lineTo(W,H);g.fill();
   g.fillStyle="#353843";g.fillRect(W*.33,H*.26,W*.34,H*.06);
   const pool=g.createLinearGradient(0,H*.82,0,H);pool.addColorStop(0,"#5d7280");pool.addColorStop(1,"#26323a");g.fillStyle=pool;g.fillRect(0,H*.82,W,H*.18);
   const r=rng(17),L=clamp(t*900,2,520);g.globalCompositeOperation="lighter";
   if(t>=1){const v=g.createLinearGradient(W*.34,0,W*.66,0);v.addColorStop(0,"rgba(220,235,245,0)");v.addColorStop(.2,"rgba(220,235,245,.55)");v.addColorStop(.8,"rgba(220,235,245,.55)");v.addColorStop(1,"rgba(220,235,245,0)");g.fillStyle=v;g.fillRect(W*.34,H*.32,W*.32,H*.52);}
   const n=t<.01?900:t<.2?700:500;for(let i=0;i<n;i++){const x=W*.345+r()*W*.31,y=H*.31+r()*H*.52;g.strokeStyle=`rgba(220,235,245,${clamp(1.8/Math.sqrt(L),.04,.8)})`;g.lineWidth=t<.01?2.4:1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*2,Math.min(H*.84,y+L));g.stroke();}
   g.fillStyle=`rgba(230,240,245,${clamp(t,.15,.5)})`;for(let i=0;i<40;i++){g.beginPath();g.ellipse(W*.35+r()*W*.3,H*.84+r()*20,30+r()*40,6+r()*8,0,0,7);g.fill();}g.globalCompositeOperation="source-over";}},

 bracket:{ctl:[{k:"b",type:"seg",opts:["−2 EV","0 EV","+2 EV","Merged"],v:3}],
  cap:s=>["−2: the sky and sun keep their colour; the land is black.","0: the camera's middle guess. The sky is half blown and the land still dark.","+2: the land shows its trees; the sky is gone.","Merged: the sky from the dark frame, the land from the bright one. One image the camera can't take in a single shot."][s.b],
  draw(g,s){const sk=this._sky||(this._sky=layer(c=>{const p=pal(.5);sky(c,p,H*.62,{sun:[W*.62,H*.55,20]});clouds(c,8,90,260,[255,190,140],.45);city(c,{p,baseY:H*.62,seed:6,scale:.35,cx:W*.4,haze:.6});}));
   const ld=this._land||(this._land=layer(c=>{c.fillStyle="#3c5a2e";c.beginPath();c.moveTo(0,H*.6);c.bezierCurveTo(W*.3,H*.58,W*.5,H*.66,W,H*.62);c.lineTo(W,H);c.lineTo(0,H);c.fill();trees(c,H*.7,-20,W+20,{col:[48,80,36],size:60,gap:30,seed:9,pine:true});trees(c,H*.95,-20,W+20,{col:[60,95,44],size:120,gap:60,seed:3});}));
   const a=X(sk).getImageData(0,0,W,H).data,b=X(ld).getImageData(0,0,W,H),bd=b.data,out=g.createImageData(W,H),o=out.data;const ev=[-2,0,2][s.b];const m=s.b<3?Math.pow(2,ev):1;
   for(let i=0;i<bd.length;i+=4){const al=bd[i+3]/255;for(let ch=0;ch<3;ch++){const v=S2L[a[i+ch]]*3.2*(1-al)+S2L[bd[i+ch]]*.16*al;
       o[i+ch]=s.b<3?l2s(v*m*.55):l2s(Math.pow(v/(1+v),.8)*1.15);}o[i+3]=255;}g.putImageData(out,0,0);}},

 editorder:{ctl:[{k:"st",type:"range",min:0,max:6,step:1,v:0,fmt:v=>["As shot (RAW)","1 Crop & straighten","2 White balance","3 Exposure","4 Highlights & shadows","5 Local adjustments","6 Colour"][v]}],
  cap:s=>["Straight off the card: crooked, cold, dark and flat. RAW files always start dull.","Level the horizon and trim the edges.","Remove the blue cast so the light looks like golden hour again.","Brighten the whole frame to where it should be.","Pull the bright sky down and lift the shadows.","Darken the top of the sky and lighten the towers to lead the eye.","A touch more colour and contrast. Done, and still believable."][s.st],
  draw(g,s){const st=s.st,base=this._base||(this._base=layer(c=>cityScene(c,.42,{seed:5,sun:[W*.78,H*.36,18],clouds:4})));
   g.save();if(st<1){g.translate(W/2,H/2);g.rotate(-.045);g.translate(-W/2,-H/2);}else{g.translate(W/2,H/2);g.scale(1.06,1.06);g.translate(-W/2,-H/2);}g.drawImage(base,0,0);g.restore();
   pixels(g.canvas,d=>{for(let i=0;i<d.length;i+=4){const y=(i/4/W|0)/H,x=(i/4%W)/W;let r=S2L[d[i]],gg=S2L[d[i+1]],b=S2L[d[i+2]];
     if(st<2){r*=.82;b*=1.25;}
     const e=st<3?.55:1;r*=e;gg*=e;b*=e;
     const lum=.3*r+.6*gg+.1*b,flat=st<4?.6:1;r=lum+(r-lum)*1;
     if(st>=4){const tm=v=>v>.6?.6+(v-.6)*.55:v<.08?v*1.5+.0:v;r=tm(r);gg=tm(gg);b=tm(b);}
     if(st>=5){const sky=clamp(.45-y,0,.45)*.9,lift=Math.exp(-((x-.5)**2*6+(y-.5)**2*8))*.25;const f=(1-sky)*(1+lift);r*=f;gg*=f;b*=f;}
     let R=l2s(r),G=l2s(gg),Bb=l2s(b);
     if(st<4){R=128+(R-128)*flat;G=128+(G-128)*flat;Bb=128+(Bb-128)*flat;}
     if(st>=6){const m=(R+G+Bb)/3;R=m+(R-m)*1.18;G=m+(G-m)*1.18;Bb=m+(Bb-m)*1.18;R=128+(R-128)*1.06;G=128+(G-128)*1.06;Bb=128+(Bb-128)*1.06;}
     d[i]=R;d[i+1]=G;d[i+2]=Bb;}});}},

 hdr:{ctl:[{k:"m",type:"seg",opts:["Natural","Overdone"],v:0}],
  cap:s=>s.m?"Overdone: glowing halos around the ridge, a grey sky, crunchy detail and neon greens. The classic HDR look to avoid.":"Natural: bright sky, open shadows, and it still looks like a sunrise.",
  draw(g,s){FIGS.bracket.draw.call(FIGS.bracket,g,{b:3});if(!s.m)return;const c=g.canvas,bl=blurred(c,40),bd=X(bl).getImageData(0,0,W,H).data;
   pixels(c,d=>{for(let i=0;i<d.length;i+=4){for(let ch=0;ch<3;ch++){d[i+ch]=d[i+ch]+(d[i+ch]-bd[i+ch])*1.6;}const m=(d[i]+d[i+1]+d[i+2])/3;for(let ch=0;ch<3;ch++)d[i+ch]=m+(d[i+ch]-m)*1.7;}});}},

 look:{ctl:[{k:"m",type:"seg",opts:["Edited one by one","One look across the set"],v:1}],
  cap:s=>s.m?"The same white balance approach, contrast and colour on every frame: it reads as one body of work.":"Each frame edited on its own mood: cold, warm, punchy, faded. Good shots that don't belong together.",
  draw(g,s){const scenes=[c=>cityScene(c,.42,{seed:1}),c=>{const p=pal(.4);sky(c,p,H*.55);granite(c,{cx:W*.5,baseY:H*1.02,rw:W*.6,rh:H*.5,p,side:1,rake:.8});},c=>cityScene(c,.7,{seed:3,horizon:H*.7}),c=>FIGS.weather.draw(c,{w:1})];
   const grades=s.m?[[1.05,1,.94,1.08,1.05]]:[[.85,.98,1.25,1.25,.7],[1.3,1.05,.75,.9,1.4],[1,1,1,1.4,1.6],[1.05,1.1,1.1,.7,.5]];
   scenes.forEach((fn,i)=>{const c=layer(fn),gr=grades[s.m?0:i];pixels(c,d=>{for(let j=0;j<d.length;j+=4){let r=d[j]*gr[0],gg=d[j+1]*gr[1],b=d[j+2]*gr[2];const m=(r+gg+b)/3;r=m+(r-m)*gr[4];gg=m+(gg-m)*gr[4];b=m+(b-m)*gr[4];d[j]=128+(r-128)*gr[3];d[j+1]=128+(gg-128)*gr[3];d[j+2]=128+(b-128)*gr[3];}});
     g.drawImage(c,(i%2)*W/2+6,(i/2|0)*H/2+6,W/2-12,H/2-12);});}},

 sequence:{h:280,ctl:[],cap:()=>"Wide, medium, detail: set the place, move in on one tower, end on a texture. The same rhythm as an establishing shot, a medium and a close-up.",
  draw(g){g.fillStyle="#12151b";g.fillRect(0,0,W,280);const w=268,h=179,y=22;
   const shots=[c=>cityScene(c,.68,{seed:1,horizon:H*.7}),c=>{c.save();c.translate(W/2,H*.95);c.scale(2.6,2.6);c.translate(-W*.47,-H*.66);cityScene(c,.68,{seed:1,horizon:H*.7});c.restore();},c=>{c.save();c.scale(9,9);c.translate(-W*.45,-H*.4);cityScene(c,.68,{seed:1,horizon:H*.7});c.restore();}];
   shots.forEach((fn,i)=>{const c=layer(fn);const x=24+i*(w+22);g.drawImage(c,x,y,w,h);g.fillStyle="#8b93a0";g.font="600 18px system-ui,sans-serif";g.fillText(["Wide","Medium","Detail"][i],x,y+h+30);
     if(i<2){g.fillStyle="#ffb44c";g.beginPath();g.moveTo(x+w+6,y+h/2-8);g.lineTo(x+w+16,y+h/2);g.lineTo(x+w+6,y+h/2+8);g.fill();}});}},

 print:{ctl:[{k:"p",type:"seg",opts:["4×6","8×10","11×14","12×18"],v:1}],
  cap:s=>["4×6 matches your camera's 3:2 frame: nothing is cut.","8×10 is squarer than your frame: about a sixth of the width is cut away.","11×14: about 15% of the width is cut away.","12×18 is 3:2 again: the whole frame prints."][s.p],
  draw(g,s){const base=this._base||(this._base=layer(c=>cityScene(c,.66,{seed:7,horizon:H*.7})));g.drawImage(base,0,0);
   const ratio=[1.5,1.25,14/11,1.5][s.p],kw=H*ratio,x0=(W-kw)/2;g.fillStyle="rgba(10,12,16,.72)";g.fillRect(0,0,x0,H);g.fillRect(W-x0,0,x0,H);
   g.strokeStyle="#ffb44c";g.lineWidth=4;g.strokeRect(x0+2,2,kw-4,H-4);g.fillStyle="#ffb44c";g.font="700 24px system-ui,sans-serif";g.fillText(["4×6","8×10","11×14","12×18"][s.p]+" print",x0+18,40);}},

 /* ---------- people in places ---------- */
 portrait:{ctl:[{k:"f",type:"seg",opts:["18 mm, close","55 mm","105 mm, stepped back"],v:2}],
  cap:s=>["Close with the wide end: the nose and forehead swell, the ears disappear, and the background is a wide, busy, sharp strip.","55 mm from a couple of metres: a natural face, and the background starts to soften.","Stepped back at 105 mm: a flattering face, and the background is big, simple and soft. The classic portrait setting on your 28–105."][s.f],
  draw(g,s){const p=pal(.4),bg=layer(c=>{sky(c,p,H*.6,{sun:[W*.86,H*.3,14]});city(c,{p,baseY:H*.6,seed:3,scale:[.34,.95,1.8][s.f],haze:.4});ground(c,H*.6,p.ground);trees(c,H*.64,-20,W+20,{col:p.tree,size:[16,42,84][s.f],gap:[14,36,70][s.f],seed:6});});
   g.drawImage(blurred(bg,[0,5,15][s.f]),0,0);const w=s.f===0;
   face(g,W*.42,H*.52,H*.2,{wide:w?.84:.78,noEars:w,nose:w?.2:0,eyeX:w?.36:.3,narrow:w?.82:1,catch:true});
   g.fillStyle="rgba(0,0,0,.6)";g.fillRect(16,16,150,34);g.fillStyle="#fff";g.font="600 19px ui-monospace,Menlo,monospace";g.fillText([18,55,105][s.f]+" mm",30,40);}},

 scale:{ctl:[{k:"m",type:"seg",opts:["No one","A figure on the third","Too big"],v:1}],
  cap:s=>["Empty granite: you can't tell whether the slope is 5 m tall or 500 m.","One person, small, on the right third: now the slope has a size, and the frame has a subject.","Too big: it's a snapshot of a friend now, and the place has become a backdrop."][s.m],
  draw(g,s){const p=pal(.4),cx=W*.5,baseY=H*1.06,rw=W*.8,rh=H*.56;sky(g,p,H*.62,{sun:[W*.15,H*.36,16]});clouds(g,5,40,190,[255,236,214],.35);
   trees(g,H*.63,-10,W+10,{col:mixc(p.tree,p.bot,.5),size:14,gap:10,seed:7,pine:true});granite(g,{cx,baseY,rw,rh,p,side:-1,rake:.7});
   if(s.m===1){const x=W*.67,u=(x-cx)/rw,y=baseY-rh*Math.pow(1-u*u,.55);figure(g,x,y+2,H*.075,null,[[200,160,124],[196,58,42]]);}
   if(s.m===2)figure(g,W*.5,H*1.12,H*.95,null,[[200,160,124],[196,58,42]]);}},

 facelight:{ctl:[{k:"l",type:"seg",opts:["Midday sun","Open shade","Golden side light","Backlit"],v:1}],
  cap:s=>["Sun straight overhead: a hot forehead and nose, dark eye sockets, a squint. Move into shade.","Open shade, facing the open sky: soft, even light, and a sparkle in the eyes. The easy win.","Low sun from one side: shape and warmth, with one side of the face falling into shadow.","Sun behind them: glowing hair and a dark face. Add +1 to +1.7 exposure compensation, or bounce light back with a white card."][s.l],
  draw(g,s){const L=s.l,bgc=[["#6f9a4a","#cfe4f2"],["#4d6a52","#9fb6c4"],["#8a6a3a","#f2c58a"],["#c9a46e","#fff1d2"]][L];
   const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,bgc[1]);gr.addColorStop(1,bgc[0]);g.fillStyle=gr;g.fillRect(0,0,W,H);
   trees(g,H*.8,-20,W+20,{col:hex(bgc[0]).map(v=>v*.7),size:120,gap:90,seed:4});const bl=blurred(g.canvas,10);g.drawImage(bl,0,0);
   const skin=[[214,176,140],[196,160,128],[222,168,118],[120,92,72]][L];
   const shade=[(c,x,y,r)=>{const q=c.createLinearGradient(0,y-r,0,y+r);q.addColorStop(0,"rgba(255,250,235,.55)");q.addColorStop(.45,"rgba(255,250,235,0)");q.addColorStop(1,"rgba(60,30,20,.45)");c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);},
     null,(c,x,y,r)=>{const q=c.createLinearGradient(x-r,0,x+r,0);q.addColorStop(0,"rgba(255,214,150,.45)");q.addColorStop(.55,"rgba(0,0,0,0)");q.addColorStop(1,"rgba(40,20,20,.55)");c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);},null][L];
   face(g,W*.5,H*.47,H*.22,{skin,shade,sockets:L===0,squint:L===0,catch:L===1||L===2,rim:L===3?"rgba(255,236,190,.95)":null,jacket:L===3?[30,44,62]:[47,77,110]});}},

 flashamb:{ctl:[{k:"t",type:"seg",opts:["1/200 s","1/30 s","1/4 s","1 s"],v:2},{k:"fl",type:"toggle",label:"Flash on"}],
  cap:s=>["At 1/200 s the dusk barely registers: sky and city go nearly black.","At 1/30 s the city is dim and the sky dark navy.","At 1/4 s the sky is deep blue and the windows glow: right for the scene.","At 1 s the sky turns pale and the lights bloom."][s.t]+(s.fl?" The flash lights your friend the same in every frame. Only the shutter changes the background.":" Without the flash, your friend is a dark shape against it."),
  draw(g,s){const base=this._base||(this._base=layer(c=>cityScene(c,.72,{seed:2,horizon:H*.72,scale:.9})));g.drawImage(base,0,0);
   const ev=[-5.6,-2.9,0,2][s.t],lut=exposeLUT(ev);pixels(g.canvas,d=>{for(let i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]];}});
   g.fillStyle="#15171f";g.fillRect(0,H*.84,W,H*.16);g.fillStyle="#2a2d36";for(let x=10;x<W;x+=46)g.fillRect(x,H*.76,6,H*.1);g.fillRect(0,H*.75,W,8);
   const sil=mixc([10,12,20],[70,82,118],clamp(Math.pow(2,ev)/4,0,1));
   const lit=s.fl;face(g,W*.28,H*.5,H*.19,{skin:lit?[222,178,140]:sil,jacket:lit?[196,62,46]:sil,sil:!lit,catch:lit});}},

 /* ---------- patterns ---------- */
 squareup:{ctl:[{k:"a",type:"range",min:0,max:24,step:2,v:12,fmt:v=>v?v+"° off square":"Square to the wall"}],
  cap:s=>s.a===0?"Square: the back of the camera is parallel to the wall, so every line runs parallel to the frame's edges and the repeat reads as a pattern.":s.a<10?"A little off: the lines start to converge, and the far side shrinks.":"Well off square: the grid runs away to one side. Fine if it's on purpose; a pattern usually wants square.",
  draw(g,s){const a=s.a*Math.PI/180,f=W*1.05,Z0=2.2,pr=(X,Y)=>{const xr=X*Math.cos(a),zr=Z0+X*Math.sin(a);return[W/2+f*xr/zr,H/2-f*Y/zr];};
   g.fillStyle="#1d2028";g.fillRect(0,0,W,H);
   const quad=(x0,y0,x1,y1,col)=>{g.fillStyle=col;g.beginPath();[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].forEach((q,i)=>{const [px,py]=pr(q[0],q[1]);i?g.lineTo(px,py):g.moveTo(px,py);});g.fill();};
   quad(-1.4,-1,1.4,1,"#9a5a44");const r=rng(3);
   for(let i=0;i<9;i++)for(let j=0;j<6;j++){const x0=-1.35+i*.3,y0=-.95+j*.32;quad(x0+.06,y0+.06,x0+.24,y0+.27,"#d9d2c3");quad(x0+.075,y0+.075,x0+.225,y0+.255,r()<.15?"#e8b36a":"#2d3a4c");}
   g.strokeStyle="rgba(255,180,76,.85)";g.lineWidth=2;g.setLineDash([8,8]);g.strokeRect(1,1,W-2,H-2);g.setLineDash([]);}},

 repeat:{ctl:[{k:"m",type:"seg",opts:["Just the repeat","One thing breaks it","Not filling the frame"],v:1}],
  cap:s=>["Arches in a row: pleasant, but the eye has nowhere to land. It's wallpaper.","One lit window and one person in an arch: now the pattern has a subject, and the eye goes straight to it.","Pulled back, the roofline, sky and street show, and it reads as a building, not a pattern. Fill the frame so the repeat seems to go on."][s.m],
  draw(g,s){const fac=layer(c=>{c.fillStyle="#b9a68a";c.fillRect(0,0,W,H);const cols=7,rows=4,cw=W/cols,rh=H/rows;
     for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=i*cw+cw*.22,y=j*rh+rh*.18,w=cw*.56,h=rh*.66;c.fillStyle="#8e7b62";c.beginPath();c.moveTo(x-5,y+h+5);c.lineTo(x-5,y+w/2);c.arc(x+w/2,y+w/2,w/2+5,Math.PI,0);c.lineTo(x+w+5,y+h+5);c.fill();
       const lit=s.m>0&&i===4&&j===1;c.fillStyle=lit?"#f0b862":"#26303d";c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.fill();
       if(lit){const q=c.createRadialGradient(x+w/2,y+h*.6,0,x+w/2,y+h*.6,w);q.addColorStop(0,"rgba(255,210,140,.55)");q.addColorStop(1,"rgba(255,210,140,0)");c.fillStyle=q;c.fillRect(x-w,y-w,w*3,h+w*2);}
       if(s.m>0&&i===1&&j===3)figure(c,x+w/2,y+h,h*.8,[24,26,32]);}});
   if(s.m<2){g.drawImage(fac,0,0);return;}
   const p=pal(.2);sky(g,p,H*.4);g.fillStyle="#3a3c42";g.fillRect(0,H*.84,W,H*.16);g.drawImage(fac,W*.2,H*.18,W*.6,H*.66);
   g.fillStyle="#7d6b55";g.fillRect(W*.18,H*.14,W*.64,H*.05);g.fillStyle="#22252c";g.fillRect(W*.1,H*.3,10,H*.56);g.fillRect(W*.86,H*.5,70,H*.36);}},

 icm:{ctl:[{k:"m",type:"seg",opts:["Still · 1/250 s","Smooth swipe · 1/2 s","Jerky swipe · 1/2 s"],v:1}],
  cap:s=>["Sharp pines: a nice forest, but not an abstract.","One smooth upward swipe during the exposure: the trunks become brushstrokes of light and shade.","A jerky move: zig-zags and doubled trunks. Start moving before you press, and keep going after the click."][s.m],
  draw(g,s){const base=this._base||(this._base=layer(c=>{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,"#f6c77d");q.addColorStop(.6,"#d98a4a");q.addColorStop(1,"#5a3a24");c.fillStyle=q;c.fillRect(0,0,W,H);
     const r=rng(8);for(let i=0;i<46;i++){const x=r()*W,w=6+r()*26,sh=r();c.fillStyle=rgb(mixc([40,26,18],[110,70,40],sh*.5));c.fillRect(x,0,w,H);c.fillStyle="rgba(255,200,120,.35)";c.fillRect(x+w*.65,0,w*.25,H);}
     c.fillStyle="rgba(40,60,30,.85)";for(let i=0;i<30;i++){c.beginPath();c.ellipse(r()*W,r()*H*.18,60+r()*80,30+r()*30,0,0,7);c.fill();}
     c.fillStyle="rgba(70,90,40,.9)";for(let i=0;i<40;i++){c.beginPath();c.ellipse(r()*W,H*.86+r()*H*.14,30+r()*50,10+r()*16,0,0,7);c.fill();}}));
   g.drawImage(base,0,0);if(s.m===0)return;const n=30;
   for(let i=1;i<n;i++){const u=i/(n-1),dy=lerp(-110,110,u),dx=s.m===2?(Math.floor(u*6)%2?1:-1)*22*Math.sin(u*Math.PI):0;g.globalAlpha=1/(i+1);g.drawImage(base,dx,dy);}g.globalAlpha=1;}}
};

/* ---------- mounting ---------- */
/* An animated spec (anim:true) gets a Play/Pause button as its first control (data-state = playing|paused) and st.t, the seconds
   played, advanced by the real time between frames (at most 0.1 s a step). Its draw runs once per animation frame,
   only while playing, on screen and in a visible tab; fig.dataset.frames counts those draws. The caption follows
   the controls, not the frames. It starts paused when the reader prefers reduced motion. */
function animate(F,fig,g,st,hg,play,id){
  let playing=!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches),seen=!("IntersectionObserver" in window),raf=0,last=0;
  fig.dataset.frames="0";
  const want=()=>playing&&seen&&!document.hidden&&fig.isConnected;
  const tick=now=>{raf=0;if(!want())return;st.t+=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;last=now;
    try{F.draw(g,st,hg);}catch(e){console.warn("figure "+(id||"?")+" failed to draw:",e);}
    fig.dataset.frames=String(+fig.dataset.frames+1);raf=requestAnimationFrame(tick);};
  const kick=()=>{if(want()){if(!raf){last=0;raf=requestAnimationFrame(tick);}}else if(raf){cancelAnimationFrame(raf);raf=0;}};
  // the label says what a press does, so the button carries no aria-pressed (a reader would hear "Pause, pressed");
  // data-state tells the tests whether it plays
  const show=()=>{play.dataset.state=playing?"playing":"paused";
    play.innerHTML=playing?'<span aria-hidden="true">❚❚ </span>Pause':'<span aria-hidden="true">▶ </span>Play';};
  play.onclick=()=>{playing=!playing;show();kick();};show();
  // once the figure has been on the page and is taken off it (a new chapter), let go of the observer and the listener
  let io=null,was=false;const gone=()=>{if(!(was&&!fig.isConnected))return false;if(io)io.disconnect();document.removeEventListener("visibilitychange",vis);return true;};
  const vis=()=>{if(!gone())kick();};
  if(!seen){io=new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;if(!gone()){was=was||fig.isConnected;kick();}});io.observe(fig);}
  document.addEventListener("visibilitychange",vis);was=fig.isConnected;kick();
}
/* mountSpec(spec, mount, id) draws any {ctl, cap, draw} spec (the Learn tab's diagrams use it too); id only names it in a warning */
function mountSpec(F,mount,id){
  if(!F)return;
  const fig=document.createElement("figure");fig.className="fig";
  const c=cv(W,F.h||H);c.setAttribute("role","img");const g=X(c);fig.append(c);
  let hc=null,hg=null;if(F.extra){hc=cv(W,F.extra);hc.className="hist";hc.setAttribute("aria-hidden","true");hg=X(hc);fig.append(hc);}
  const ctl=document.createElement("div");ctl.className="figctl";const cap=document.createElement("figcaption");
  const st={};F.info={};
  const draw=()=>{try{F.draw(g,st,hg);}catch(e){console.warn("figure "+(id||"?")+" failed to draw:",e);}const txt=F.cap(st,F.info||{});cap.textContent=txt;c.setAttribute("aria-label",txt);};
  let play=null;if(F.anim){st.t=0;play=document.createElement("button");play.type="button";play.className="tgl play";
    play.innerHTML='<span aria-hidden="true">▶ </span>Play';ctl.append(play);}
  for(const k of F.ctl){
    if(k.type==="seg"){st[k.k]=k.v;const row=document.createElement("div");row.className="segs";row.setAttribute("role","group");
      k.opts.forEach((o,i)=>{const b=document.createElement("button");b.type="button";b.textContent=o;b.setAttribute("aria-pressed",i===k.v?"true":"false");
        b.onclick=()=>{st[k.k]=i;row.querySelectorAll("button").forEach((x,j)=>x.setAttribute("aria-pressed",j===i?"true":"false"));draw();};row.append(b);});ctl.append(row);}
    else if(k.type==="toggle"){st[k.k]=false;const b=document.createElement("button");b.type="button";b.className="tgl";b.textContent=k.label;b.setAttribute("aria-pressed","false");
      b.onclick=()=>{st[k.k]=!st[k.k];b.setAttribute("aria-pressed",st[k.k]?"true":"false");draw();};ctl.append(b);}
    else{st[k.k]=k.v;const lab=document.createElement("label");const r=document.createElement("input");r.type="range";r.min=k.min;r.max=k.max;r.step=k.step;r.value=k.v;
      const out=document.createElement("output");out.textContent=k.fmt(k.v);r.setAttribute("aria-label",k.fmt(k.v));
      let pend=false;r.oninput=()=>{st[k.k]=+r.value;out.textContent=k.fmt(+r.value);r.setAttribute("aria-label",k.fmt(+r.value));if(!pend){pend=true;requestAnimationFrame(()=>{pend=false;draw();});}};
      lab.append(r,out);ctl.append(lab);}}
  if(F.ctl.length||play)fig.append(ctl);fig.append(cap);mount.append(fig);draw();
  if(play)animate(F,fig,g,st,hg,play,id);
  return fig;
}
const build=(id,m)=>mountSpec(FIGS[id],m,id);
window.PathFigs={build,has:id=>!!FIGS[id],mountSpec,
  lib:{W,H,cv,X,lerp,clamp,rng,hex,rgb,mixc,pal,sky,city,ground,trees,pine,clouds,layer,blurred,noise,cityScene,pixels,exposeLUT,figure,granite}};
})();
