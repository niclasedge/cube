(function(root){
"use strict";
const C=root.Cube,S=C.stickers,G=C.cubies,F=C.FACE;
const normals=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const opp=[3,4,5,0,1,2], colorOpp=[1,0,3,2,5,4];
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const id=(p,n)=>p.join(',')+'|'+n.join(',');
const ids=new Map(S.map((s,i)=>[id(s.p,s.n),i]));
const maps=[];
for(let top=0;top<6;top++)for(let front=0;front<6;front++){
 if(dot(normals[top],normals[front]))continue;
 let x=cross(normals[top],normals[front]),y=normals[top],z=normals[front];
 let transform=v=>[0,1,2].map(i=>v[0]*x[i]+v[1]*y[i]+v[2]*z[i]);
 let map=S.map(s=>ids.get(id(transform(s.p),transform(s.n))));
 maps.push({top,front,right:normals.findIndex(n=>same(n,x)),map});
}
const visible=[0,2,1].flatMap(f=>Array.from({length:9},(_,i)=>f*9+i));
function initialFrame(top,front,right){
 let colors=Array(6).fill(-1);for(const [f,v] of [[0,top],[2,front],[1,right]]){if(v<0||v>5)throw Error("Bitte setze alle drei Mittelfarben.");colors[f]=v;colors[opp[f]]=colorOpp[v]}
 if(new Set(colors).size!==6)throw Error("Die drei Mittelfarben müssen verschieden sein und dürfen nicht gegenüberliegen. Prüfe das Foto.");
 const y=normals[colors.indexOf(1)],z=normals[colors.indexOf(4)],x=cross(y,z);
 const transform=v=>[dot(v,x),dot(v,y),dot(v,z)];
 const faceMap=normals.map(n=>normals.findIndex(m=>same(m,transform(n))));
 const centers=Array(6);faceMap.forEach((f,i)=>centers[f]=colors[i]);
 const view=maps.find(m=>m.top===faceMap[0]&&m.front===faceMap[2]&&m.right===faceMap[1]);return {centers,view}
}
function frameFor(centers,top,front,right){return maps.find(m=>centers[m.top]===top&&centers[m.front]===front&&centers[m.right]===right)}
const canon=i=>G[C.pieceId[i]][0];
const types=[2,3].map(size=>{
 const groups=G.filter(g=>g.length===size);
 const patterns=groups.map(slot=>groups.flatMap((source,piece)=>{
 let list=[], seen=new Set();
 for(const v of maps){const pos=source.map(i=>v.map[i]);if(!pos.every(i=>slot.includes(i)))continue;
 let colors=slot.map(i=>C.solved[source[pos.indexOf(i)]]),k=colors.join("");
 if(!seen.has(k)){seen.add(k);list.push({piece,colors,pos,source})}
 }return list;
 }));return {groups,patterns};
});
function infer(input){
 const state=input.slice(), possiblePos=Array.from({length:54},()=>new Set());
 for(let f=0;f<6;f++){let i=f*9+4;if(state[i]!==-1&&state[i]!==f)throw Error("Mittelfarben sind widersprüchlich.");state[i]=f;possiblePos[i].add(i)}
 for(const {groups,patterns} of types){
  let options=patterns.map((list,j)=>list.filter(o=>groups[j].every((i,k)=>state[i]===-1||state[i]===o.colors[k])));
  let choices=options.map(list=>[...new Set(list.map(o=>o.piece))]);
  const n=groups.length;
  function canMatch(fixedSlot=-1,fixedPiece=-1){
   const assigned=Array(n).fill(-1);if(fixedSlot>=0)assigned[fixedPiece]=fixedSlot;
   const visit=(slot,seen)=>{for(const p of choices[slot]){if(seen[p]||p===fixedPiece)continue;seen[p]=true;if(assigned[p]===-1||visit(assigned[p],seen)){assigned[p]=slot;return true}}return false};
   const slots=Array.from({length:n},(_,i)=>i).filter(i=>i!==fixedSlot).sort((a,b)=>choices[a].length-choices[b].length);
   return slots.every(i=>visit(i,Array(n).fill(false)));
  }
  if(!canMatch())throw Error("Die erfassten Farben ergeben keine mögliche Verteilung der Würfelsteine. Prüfe die drei Seiten und ihre Ausrichtung.");
  options=options.map((list,j)=>{let ok=new Set(choices[j].filter(p=>canMatch(j,p)));return list.filter(o=>ok.has(o.piece))});
  options.forEach((list,j)=>{
   const slot=groups[j];slot.forEach((i,k)=>{if(list.every(o=>o.colors[k]===list[0].colors[k]))state[i]=list[0].colors[k]});
   list.forEach(o=>o.source.forEach((i,k)=>possiblePos[i].add(o.pos[k])));
  });
 }
 let sure=possiblePos.map(s=>s.size===1?[...s][0]:-1),slot=possiblePos.map(s=>{let p=new Set([...s].map(canon));return p.size===1?[...p][0]:-1});
 return {state,sure,slot};
}
function scanView(state){return maps.map(v=>({v,score:visible.reduce((n,i)=>n+(state[v.map[i]]===-1),0)})).sort((a,b)=>b.score-a.score)[0].v}
function analyze(input){
 let {state,sure,slot}=infer(input);
 if(state.every(x=>x>=0)){let segments=C.solve(state);return {state,segments,complete:!segments.length,stage:segments[0]?.stage??6,full:true}}
 for(let stage=0;stage<6;stage++){
  let [targets,macros,kind]=C.plans[stage];
  if(kind==="up"){
   // After the first two layers, all four U-layer edges contain yellow.
   let start=targets.map(i=>{let g=G[C.pieceId[i]],other=g.find(k=>k!==i);return state[i]===0?i:state[i]>=0?other:state[other]===0?other:state[other]>=0?i:-1});
   if(start.every(i=>i>=0&&i<9))continue;
   if(start.every(i=>i>=0)){let path=C.searchPositions(targets,start,macros,"up");return {state,stage,segments:path.map(seq=>({stage,seq})),full:false}}
   return {state,stage,scan:scanView(state),segments:[],full:false};
  }
  let pos=t=>kind==="position"?slot[t]:sure[t],goal=t=>kind==="position"?canon(t):t;
  if(targets.every(t=>pos(t)===goal(t)))continue;
  const locked=targets.filter(t=>pos(t)===goal(t)),known=targets.filter(t=>pos(t)>=0&&pos(t)!==goal(t));
  if(!known.length)return {state,stage,scan:scanView(state),segments:[],full:false};
  // Place one visible or uniquely inferred piece, preserving the already confirmed pieces.
  let winner;
  for(let t of known){
   let selected=[...locked,t],path=C.searchPositions(selected,selected.map(pos),macros,kind);
   let count=path.flat().length;if(!winner||count<winner.count)winner={path,count,target:t};
  }
  return {state,stage,segments:winner.path.map(seq=>({stage,seq})),full:false,target:winner.target};
 }
 return {state,stage:6,scan:scanView(state),segments:[],full:false};
}
function locationGoal(stage,inferred){
 const {state,sure,slot}=inferred;
 if(stage===6)return state.every((v,i)=>v===C.solved[i]);
 const [targets,,kind]=C.plans[stage];
 if(kind==="up")return targets.every(i=>state[i]===0);
 return targets.every(t=>kind==="position"?slot[t]===canon(t):sure[t]===t);
}
function faceOf(i){return S[i].f}
function piece(i){return G[C.pieceId[i]]}
function teachingView(stage,t,seq){
 if(stage===0){const side=piece(t).map(faceOf).find(f=>f!==3);return maps.find(v=>v.top===3&&v.front===side)}
 if(stage===1||stage===5){const side=piece(t).map(faceOf).filter(f=>f!==0&&f!==3);return maps.find(v=>v.top===0&&side.includes(v.front)&&side.includes(v.right))}
 if(stage===2){return maps.find(v=>v.top===0&&v.front===faceOf(t))}
 if(stage===4){const side=piece(t).map(faceOf).find(f=>f!==0);return maps.find(v=>v.top===0&&v.front===side)}
 if(stage===6)return maps.find(v=>v.top===3&&v.front===5);
 const front=seq?.map(m=>C.FACE.indexOf(m[0])).find(f=>f!==0&&f!==3)??2;
 return maps.find(v=>v.top===0&&v.front===front);
}
function teach(input){
 const inf=infer(input),{state,sure,slot}=inf,full=state.every(x=>x>=0);
 if(full&&state.every((v,i)=>v===C.solved[i]))return {state,segments:[],complete:true,stage:6,full:true,mode:"video"};
 const result=(stage,path,task)=>{
   let seq=path.flat(),after=infer(C.run(state,seq));task.view=teachingView(stage,task.target,seq);task.phaseDone=locationGoal(stage,after);
   return {state,stage,segments:path.map(seq=>({stage,seq})),full,task,mode:"video"};
 };
 for(let stage=0;stage<6;stage++){
  const [targets,macros,kind]=C.plans[stage];
  if(locationGoal(stage,inf))continue;
  if(kind==="up"){
   const locations=targets.map(i=>{let other=piece(i).find(k=>k!==i);return state[i]===0?i:state[i]>=0?other:state[other]===0?other:state[other]>=0?i:-1});
   if(locations.some(i=>i<0))return {state,stage,scan:scanView(state),segments:[],full:false,mode:"video"};
   const path=C.searchPositions(targets,locations,macros,"up"),onTop=locations.filter(i=>i<9);
   const pattern=onTop.length===0?"Punkt":onTop.length===2?(S[onTop[0]].p.every((v,j)=>j===1||v===-S[onTop[1]].p[j])?"Linie":"L-Form"):"Kreuz";
   return result(stage,path,{kind:"pattern",pattern,target:null});
  }
  const pos=t=>kind==="position"?slot[t]:sure[t],goal=t=>kind==="position"?canon(t):t;
  const locked=targets.filter(t=>pos(t)===goal(t)),known=targets.filter(t=>pos(t)>=0&&pos(t)!==goal(t));
  if(!known.length)return {state,stage,scan:scanView(state),segments:[],full:false,mode:"video"};
  let best;
  // Choose an identifiable stone with a short route that keeps the earlier targets in place.
  for(let t of known){
   const selected=[...locked,t],path=C.searchPositions(selected,selected.map(pos),macros,kind),count=path.flat().length;
   if(!best||count<best.count)best={t,path,count}
  }
  let t=best.t,path=best.path,align=null,alignCount=null,current=pos(t),targetGroup=piece(t);
  if(stage===0||stage===1||stage===2){
   // Find a genuine intermediate position, then insert the piece from there.
   let interim=[];
   if(stage===0){let side=targetGroup.map(faceOf).find(f=>f!==3);interim=S.map((s,i)=>i).filter(i=>S[i].f===0&&piece(i).length===2&&piece(i).some(j=>S[j].f===side));}
   if(stage===1){const p=S[t].p;interim=S.map((s,i)=>i).filter(i=>S[i].p[0]===p[0]&&S[i].p[1]===1&&S[i].p[2]===p[2]);}
   if(stage===2){let side=faceOf(t);interim=S.map((s,i)=>i).filter(i=>S[i].f===side&&S[i].p[1]===1&&piece(i).length===2);}
   let winner;
   for(let q of interim){
    const pre=C.searchPositions([...locked,q],[...locked,current],macros,"exact");
    const post=stage===0?[[C.FACE[targetGroup.map(faceOf).find(f=>f!==3)]+"2"]]:C.searchPositions([...locked,t],[...locked,q],macros,"exact");
    const length=[...pre,...post].flat().length;
    if(!winner||length<winner.length)winner={pre,post,q,length};
   }
   if(winner){path=[...winner.pre,...winner.post];align=winner.q;alignCount=winner.pre.flat().length}
  }
  return result(stage,path,{kind:targetGroup.length===2?"edge":"corner",target:t,current,align,alignCount,locked:locked.length,required:targets.length});
 }
 if(!full)return {state,stage:6,scan:scanView(state),segments:[],full:false,mode:"video"};
 const path=C.solve(state).filter(s=>s.stage===6).map(s=>s.seq);
 if(!path.length)throw Error("Der letzte Zustand kann nicht eindeutig gelöst werden. Prüfe die Farben.");
 return result(6,path,{kind:"finish",target:null});
}
root.Partial={maps,visible,initialFrame,frameFor,infer,analyze,teach,scanView,colorOpp,normals};
})(typeof self!=="undefined"?self:globalThis);
