(function(root){
"use strict";
const C=root.Cube,P=root.Partial;
const visible=v=>P.visible.map(i=>v.map[i]);
const piece=i=>i==null?[]:C.cubies[C.pieceId[i]];
function plan(before,moves,task,preferred){
 if(!task||!moves.length)throw Error("Es gibt keine offene Lernaufgabe.");
 const expected=P.infer(C.run(before,moves)).state;
 const required=task.kind==="finish"?Array.from({length:54},(_,i)=>i):task.kind==="pattern"?C.plans[3][0].slice():piece(task.target);
 if(!required.length)throw Error("Das Lernziel ist nicht eindeutig.");
 // Each required sticker must be photographed, not inferred. Prefer views
 // that also show changed and otherwise predictable facelets.
 const shots=[],unseen=new Set(required),covered=new Set();
 while(unseen.size){
  let best=null,score=-Infinity;
  for(const v of P.maps){
   const indices=visible(v);let n=indices.filter(i=>unseen.has(i)).length;
   if(!n)continue;
   const changed=indices.filter(i=>before[i]>=0&&expected[i]>=0&&before[i]!==expected[i]&&!covered.has(i)).length;
   const known=indices.filter(i=>expected[i]>=0&&!covered.has(i)).length;
   const rank=n*10000+changed*40+known*2+(v===preferred?1:0);
   if(rank>score){best=v;score=rank}
  }
  if(!best)throw Error("Keine prüfbare Ansicht gefunden.");
  shots.push(best);for(const i of visible(best)){unseen.delete(i);covered.add(i)}
 }
 return {expected,required,shots,kind:task.kind,target:task.target};
}
function verify(plan,index,raw,confidence,centers,prior=Array(54).fill(-1)){
 const v=plan.shots[index];if(!v||raw.length!==27||confidence.length!==27)return {ok:false,reason:"Das Foto enthält nicht drei vollständig erkannte Seiten."};
 const indices=visible(v),evidence=prior.slice(),required=new Set(plan.required);
 const actual=raw.map(c=>centers.indexOf(c));
 for(let j of [4,13,22]){
  if(actual[j]!==C.stickers[indices[j]].f||confidence[j]<.68)return {ok:false,reason:"Die Mittelfarben passen nicht zur angezeigten Haltung. Drehe nur den ganzen Würfel und fotografiere erneut."};
 }
 const mismatches=[],unclear=[];
 for(let j=0;j<27;j++){
  const i=indices[j],want=plan.expected[i],got=actual[j];
  if(confidence[j]<.68||got<0){if(want>=0||required.has(i))unclear.push(j);continue}
  if((want>=0&&want!==got)||(prior[i]>=0&&prior[i]!==got)){mismatches.push({j,i,want:want>=0?want:prior[i],got});continue}
  evidence[i]=got;
 }
 if(unclear.length)return {ok:false,reason:"Einige Farben sind nicht eindeutig erkennbar. Verbessere das Licht oder markiere die Ecken genauer.",unclear};
 if(mismatches.length)return {ok:false,reason:"Das Foto stimmt noch nicht mit dem berechneten Ziel überein.",mismatches};
 const merged=plan.expected.map((v,i)=>evidence[i]>=0?evidence[i]:v);
 let inferred;
 try{
  inferred=P.infer(merged).state;
  if(inferred.every(v=>v>=0)&&root.FastCube)root.FastCube.read(inferred);
 }catch(e){return {ok:false,reason:"Die erkannten Farben ergeben keinen stimmigen Würfel. Bitte fotografiere erneut."}}
 const complete=index===plan.shots.length-1;
 if(complete){
  if(plan.required.some(i=>evidence[i]<0))return {ok:false,reason:"Das Ziel ist auf den Fotos noch nicht vollständig sichtbar."};
  if(plan.kind==="finish"&&!evidence.every((v,i)=>v===C.solved[i]))return {ok:false,reason:"Noch nicht alle sechs Seiten sind gelöst."};
  if(plan.kind==="pattern"&&!plan.required.every(i=>evidence[i]===0))return {ok:false,reason:"Das gelbe Kreuz ist noch nicht vollständig."};
  if(plan.target!=null){
   const pos=piece(plan.target);
   if(pos.map(i=>evidence[i]).sort().join(",")!==pos.map(i=>C.solved[i]).sort().join(","))return {ok:false,reason:"Der Zielstein befindet sich noch nicht an der richtigen Stelle."};
  }
 }
 return {ok:true,evidence,inferred,complete,matched:indices.filter(i=>plan.expected[i]>=0&&evidence[i]===plan.expected[i]).length};
}
// A fresh photo is evidence about the real cube, independent of the prescribed moves.
function readShot(raw,confidence,centers,prior=Array(54).fill(-1)){
 if(raw.length!==27||confidence.length!==27||raw.some((c,j)=>centers.indexOf(c)<0||confidence[j]<.68))return {ok:false,reason:"Nicht alle 27 Farben sind eindeutig. Bitte die markierten Felder kontrollieren."};
 const v=P.frameFor(centers,raw[4],raw[13],raw[22]);
 if(!v)return {ok:false,reason:"Die drei Mittelfarben passen nicht zusammen. Bitte die Farben der Mittelfelder prüfen."};
 const evidence=prior.slice(),indices=visible(v);
 for(let j=0;j<27;j++){
  const i=indices[j],color=centers.indexOf(raw[j]);
  if(evidence[i]>=0&&evidence[i]!==color)return {ok:false,reason:"Die beiden Ansichten zeigen unterschiedliche Farben am selben Feld. Prüfe die Farben oder berechne vom aktuellen Foto neu."};
  evidence[i]=color;
 }
 try{
  const inf=P.infer(evidence),complete=evidence.every(c=>c>=0);
  if(complete&&root.FastCube)root.FastCube.read(evidence);
  return {ok:true,evidence,view:v,inferred:inf.state,complete};
 }catch(e){return {ok:false,reason:"Die Farbkombination ist noch nicht stimmig. Bitte die Farben prüfen."}}
}
function nextView(evidence){
 return P.maps.reduce((best,v)=>visible(v).filter(i=>evidence[i]<0).length>visible(best).filter(i=>evidence[i]<0).length?v:best,P.maps[0]);
}
// Cumulative teaching goals: individual stones and complete phases. No credit
// for a later phase while a prerequisite remains unsolved.
function progress(state){
 const inf=P.infer(state),goals=[],phases=[];
 for(let stage=0;stage<7;stage++){
  let items;
  if(stage===6){items=[{id:"6:solved",stage,indices:Array.from({length:54},(_,i)=>i),done:inf.state.every((c,i)=>c===C.solved[i])}]}
  else{
   const [targets,,kind]=C.plans[stage];
   if(kind==="up")items=[{id:stage+":cross",stage,indices:targets.slice(),done:targets.every(i=>inf.state[i]===0)}];
   else items=targets.map(t=>({id:stage+":"+t,stage,indices:piece(t),done:kind==="position"?inf.slot[t]===piece(t)[0]:inf.sure[t]===t}));
  }
  goals.push(...items.filter(x=>x.done));
  if(items.every(x=>x.done))phases.push({stage,ids:items.map(x=>x.id)});else break;
 }
 return {goals,phases};
}
function credits(state,evidence,paid=[]){
 const all=progress(state),seen=new Set(paid);
 const goals=all.goals.filter(x=>!seen.has(x.id)&&x.indices.every(i=>evidence[i]>=0));
 goals.forEach(x=>seen.add(x.id));
 const phases=all.phases.filter(x=>!seen.has("phase:"+x.stage)&&x.ids.every(id=>seen.has(id)));
 phases.forEach(x=>seen.add("phase:"+x.stage));
 return {goals,phases,paid:[...seen]};
}
root.Proof={plan,verify,visible,readShot,nextView,progress,credits};
})(typeof self!=="undefined"?self:globalThis);
