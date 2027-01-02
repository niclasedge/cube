"use strict";
// The small cube that turns the whole cube. It only reports: live(axis,t)
// while the picture is between two views (null when it rests), land(axis,q)
// once a quarter turn counts, tap() for a tap. Returns {roll,cancel}.
const Knob=(button,{start=()=>{},live,land,tap})=>{
 const QUARTER=56;let hold=null,dragged=false,raf=0;
 function cancel(){if(raf){cancelAnimationFrame(raf);raf=0;live(null)}}
 // Play the rest of a turn that already counts: from t back to zero.
 function roll(axis,t,done=()=>{}){
  cancel();
  if(!t||matchMedia("(prefers-reduced-motion: reduce)").matches){live(null);done();return}
  const time=140+110*Math.abs(t);let from;live(axis,t);
  const tick=now=>{from??=now;const k=Math.min(1,(now-from)/time);if(k<1){raf=requestAnimationFrame(tick);live(axis,t*(1-k)**2)}else{raf=0;live(null);done()}};
  raf=requestAnimationFrame(tick);
 }
 const settle=(axis,quarters,t=0)=>{cancel();if(quarters)land(axis,quarters);roll(axis,t-quarters)};
 button.addEventListener("pointerdown",e=>{
  if(e.button!==0||hold)return;
  const r=button.getBoundingClientRect();cancel();start();dragged=false;
  hold={id:e.pointerId,x:e.clientX,y:e.clientY,left:e.clientX<r.left+r.width/2,way:null,t:0};button.setPointerCapture(e.pointerId);
 });
 button.addEventListener("pointermove",e=>{
  if(!hold||e.pointerId!==hold.id)return;
  const dx=e.clientX-hold.x,dy=e.clientY-hold.y;
  if(!hold.way){if(Math.hypot(dx,dy)<7)return;Object.assign(hold,Spin.drag(dx,dy,hold.left));dragged=true}
  hold.t=(dx*hold.way[0]+dy*hold.way[1])/QUARTER;live(hold.axis,hold.t);
 });
 button.addEventListener("lostpointercapture",()=>{const h=hold;hold=null;if(h?.way)settle(h.axis,Spin.snap(h.t),h.t)});
 button.addEventListener("click",e=>{if(dragged&&e.detail)return;cancel();start();tap(settle)});
 button.addEventListener("keydown",e=>{
  const [axis,quarters]={ArrowLeft:["U",1],ArrowRight:["U",-1],ArrowUp:["R",1],ArrowDown:["R",-1]}[e.key]||[];
  if(axis){e.preventDefault();start();settle(axis,quarters)}
 });
 return {roll,cancel};
};
