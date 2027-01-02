"use strict";
// Looking at the cube from other sides. A view maps each drawn sticker to the
// sticker of the cube; moves keep their letters from the starting position.
const Spin=(()=>{
 const S=C.stickers,home=S.map((s,i)=>i),key=(p,n)=>p.map(Math.round)+"|"+n.map(Math.round),at=new Map(S.map((s,i)=>[key(s.p,s.n),i]));
 const isHome=view=>view.every((x,i)=>x===i);
 // Rotate the whole cube by quarter turns, in the direction of the face "axis".
 function rotate(view,axis,quarters){
  const next=Array(54);
  S.forEach(({p,n},i)=>{next[at.get(key(Tutor.rotate(p,axis,quarters),Tutor.rotate(n,axis,quarters)))]=view[i]});
  return next;
 }
 // Up to two rolls of the whole cube that lead from one view to another.
 const ROLLS=["U","R","F"].flatMap(axis=>[1,-1,2].map(q=>[axis,q])),same=(a,b)=>a.every((x,i)=>x===b[i]);
 function path(from,to){
  if(same(from,to))return [];
  const one=ROLLS.find(([a,q])=>same(rotate(from,a,q),to));if(one)return [one];
  for(const r of ROLLS){const mid=rotate(from,...r),two=ROLLS.find(([a,q])=>same(rotate(mid,a,q),to));if(two)return [r,two]}
  return [];
 }
 const colors=(arr,view)=>view.map(i=>arr[i]);
 const toCube=(m,view)=>C.FACE[S[view[C.FACE.indexOf(m[0])*9+4]].f]+m.slice(1);
 const toView=(m,view)=>C.FACE[S[view.indexOf(C.FACE.indexOf(m[0])*9+4)].f]+m.slice(1);
 // Sideways drags spin the cube, upright drags tip the side under the finger.
 function drag(dx,dy,left){
  return Math.abs(dx)>=Math.abs(dy)?{axis:"U",way:[-1,0]}:left?{axis:"R",way:[0,-1]}:{axis:"F",way:[0,1]};
 }
 // A short but clear drag already counts as a quarter turn.
 const snap=t=>Math.abs(t)>.3?Math.sign(t)*Math.max(1,Math.round(Math.abs(t))):0;
 return {home,isHome,rotate,path,same,colors,toCube,toView,drag,snap};
})();
