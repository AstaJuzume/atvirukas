"use strict";
const globe=document.querySelector("#globe"), artifact=document.querySelector("#artifact"), canvas=document.querySelector("#snow"), ctx=canvas.getContext("2d"), motion=document.querySelector("#motion"), press=document.querySelector("#shake"), status=document.querySelector("#announcement");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let w=0,h=0,flakes=[], raf=0, last=0, agitation=0, gust=0, drag=null, ignoreClick=0, lastDrag=0, lastMotion=0, listening=false, hadMotion=false, motionWait=0, announcementTimer=0;
function resize(){const r=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2.25);w=r.width;h=r.height;canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr)); if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);draw(0,performance.now());}}
const gold=["#ffd879","#ffe8b1","#f7b95e","#fff6dc"];
const accents=Array.from({length:17},(_,i)=>{const a=i*2.39996323,r=.72+((i*7)%11)*.021;return [.5+Math.cos(a)*r*.46,.5+Math.sin(a)*r*.46,1.05+(i%4)*.36,i%4];});
function diamond(x,y,r){ctx.beginPath();ctx.moveTo(x,y-r*1.35);ctx.quadraticCurveTo(x+r*.18,y-r*.18,x+r,y);ctx.quadraticCurveTo(x+r*.18,y+r*.18,x,y+r*1.35);ctx.quadraticCurveTo(x-r*.18,y+r*.18,x-r,y);ctx.quadraticCurveTo(x-r*.18,y-r*.18,x,y-r*1.35);ctx.fill();}
function add(count,intensity,sparkle=false){
 for(let i=0;i<count;i++){
  const rand=Math.random(), front=Math.random()>.7;
  flakes.push({x:w*(.03+.94*Math.random()),y:h*(.04+Math.random()*.83),vx:(Math.random()-.5)*intensity,vy:-(18+Math.random()*190)*intensity/140,r:(front?1.8:0.65)+rand*(front?1.65:1.55),sparkle,color:gold[i%gold.length],fall:(sparkle?17+Math.random()*31:25+Math.random()*44)*(front?1.19:1),a:.36+Math.random()*.60,phase:Math.random()*6.28,age:0,life:5+Math.random()*3});
 }
 if(flakes.length>340)flakes.splice(0,flakes.length-340);
}
function notify(text){status.textContent="";clearTimeout(announcementTimer);announcementTimer=setTimeout(()=>{status.textContent=text;},30);}
function shake(power=1,direction=1,announce=true){
 if(!ctx||!w)return;
 const r=reduced.matches;
 add(r?28:Math.round(105*power),r?26:115*power);
 if(!r)add(Math.round(68*power),105*power,true);
 gust=(r?9:60)*power*direction;
 if(!r)agitation=Math.min(1.7,agitation+power);
 if(!raf)raf=requestAnimationFrame(run);
 if(announce)notify("Gaublyje sninga ir žiba blizgučiai.");
}
function draw(dt,t){
 if(!ctx)return;
 ctx.clearRect(0,0,w,h);
 for(const [x,y,r,c] of accents){ctx.globalAlpha=.72;ctx.fillStyle=gold[c];diamond(x*w,y*h,r);}
 for(const p of flakes){
  p.age+=dt;
  const sway=Math.sin(t/680+p.phase);
  p.vx+=(gust*.58-p.vx)*dt*.95;p.x+=(p.vx+8*sway)*dt;
  p.vy+=(p.fall-p.vy)*dt*1.6;p.y+=p.vy*dt;
  const f=Math.min(1,Math.max(0,(p.life-p.age)/1.2),Math.min(1,(h*.96-p.y)/(h*.08)));
  if(f>0){
   if(p.sparkle){const tw=.58+.42*(.5+.5*Math.sin(t/520+p.phase));ctx.globalAlpha=Math.min(1,(p.a+.18)*f*tw);ctx.fillStyle=p.color;diamond(p.x,p.y,p.r*(.75+tw*.48));}
   else {ctx.globalAlpha=p.a*f;ctx.fillStyle=p.r>2?"#fff0d6":"#f2faff";ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,2*Math.PI);ctx.fill();}
  }
 }
 ctx.globalAlpha=1;
}
function run(t){
 raf=0;const dt=Math.min(.045,(t-(last||t))/1000);last=t;
 gust*=Math.exp(-dt*2);agitation*=Math.exp(-dt*2.7);
 draw(dt,t);flakes=flakes.filter(p=>p.age<p.life&&p.y<h*1.07);
 if(!reduced.matches){const tilt=Math.sin(t/68)*agitation*2.7;artifact.style.transform="rotate("+tilt.toFixed(2)+"deg)";}
 if(flakes.length||agitation>.002)raf=requestAnimationFrame(run);
 else {draw(0,t);artifact.style.transform="";last=0;}
}
globe.addEventListener("pointerdown",e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{globe.setPointerCapture(e.pointerId)}catch{}});
globe.addEventListener("pointermove",e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;const t=performance.now();
 if(Math.hypot(dx,dy)>13&&t-lastDrag>190){
  shake(drag.moved?.63:1.07,dx<0?-1:1,!drag.moved);drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;lastDrag=t;
 }
});
function finish(e){if(!drag||e.pointerId!==drag.id)return;if(drag.moved)ignoreClick=performance.now()+400;drag=null;}
globe.addEventListener("pointerup",finish);globe.addEventListener("pointercancel",finish);
globe.addEventListener("click",()=>{if(performance.now()>=ignoreClick)shake();});
press.addEventListener("click",()=>shake());
function onMotion(e){
 if(!listening)return;
 const a=e.acceleration;if(!a||![a.x,a.y,a.z].some(Number.isFinite))return;
 hadMotion=true;const t=performance.now();
 if(t-lastMotion>700&&Math.hypot(a.x||0,a.y||0,a.z||0)>11){lastMotion=t;shake(1.08,(a.x||0)<0?-1:1,false);}
}
if("DeviceMotionEvent" in window&&(matchMedia("(pointer: coarse)").matches||navigator.maxTouchPoints>0)){
 motion.classList.add("supported");
 motion.addEventListener("click",async()=>{
  if(listening){listening=false;window.removeEventListener("devicemotion",onMotion);clearTimeout(motionWait);motion.setAttribute("aria-pressed","false");motion.textContent="Įjungti purtymą telefonu";return;}
  try{
   if(typeof DeviceMotionEvent.requestPermission==="function"&&await DeviceMotionEvent.requestPermission()!=="granted")throw new Error();
   hadMotion=false;listening=true;window.addEventListener("devicemotion",onMotion,{passive:true});motion.setAttribute("aria-pressed","true");motion.textContent="Išjungti purtymą telefonu";notify("Gali lengvai papurtyti telefoną.");
   motionWait=setTimeout(()=>{if(listening&&!hadMotion){listening=false;window.removeEventListener("devicemotion",onMotion);motion.setAttribute("aria-pressed","false");motion.textContent="Įjungti purtymą telefonu";document.querySelector("#instruction").textContent="Telefonas neperduoda judesio. Spustelėk gaublį arba pajudink jį pirštu."; }},3500);
  }catch{document.querySelector("#instruction").textContent="Judesio prieiga neįjungta. Spustelėk gaublį arba pajudink jį pirštu.";notify("Gaublį galima pajudinti pirštu.");}
 });
}
if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener("resize",resize);
resize();
