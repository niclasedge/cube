const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const elements=new Map();
function element(id){
 if(!elements.has(id))elements.set(id,{style:{},classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []}});
 return elements.get(id);
}
const ctx=vm.createContext({document:{getElementById:element},setTimeout(){},clearTimeout(){},assert,console});
ctx.self=ctx;ctx.window=ctx;
for(const f of ["solver","partial","proof","vision","three","tutor"])vm.runInContext(fs.readFileSync("dist/"+f+".js","utf8"),ctx,{filename:f});
vm.runInContext(`
centers=DEMO.slice();
// Animation endpoints must land on the solver's exact positions and normals.
for(const m of C.allMoves){
 C.stickers.forEach((s,i)=>{
  const dest=C.stickers[C.perms[m][i]];
  for(const key of ["p","n"]){
   const end=Tutor.moving(s.p,m)?Tutor.rotate(s[key],m,1):s[key];
   assert.ok(end.every((x,j)=>Math.abs(x-dest[key][j])<1e-8),m+" sticker "+i);
  }
 });
}
const start=C.run(C.solved,"R D B' U2 L2 F D2 L' U B2 F2".split(" "));
for(const v of P.maps)for(const m of C.allMoves){
 const local=displayMove(m,v);
 assert.deepEqual(viewState(C.apply(start,m),v),C.apply(viewState(start,v),local));
}
console.log("18 layer rotations and 432 camera/turn combinations passed");
const stages=new Set();
for(const initial of [start,C.run(C.solved,C.cornerPermMacros[0])])for(let turn=0,actual=initial;turn<40;turn++){
 analysis=P.teach(actual);
 if(analysis.complete)break;
 const {task,stage,state}=analysis;
 knowledge=state;view=task.view;
 const list=analysis.segments.flatMap(s=>s.seq);
 stages.add(stage);
 const info=Tutor.story(task,stage,list);
 assert.doesNotMatch(info.steps.join(" ")+info.sample+info.picture,/undefined|NaN/);
 if(task.target!=null){
  assert.ok(info.sample.includes("aria-label"));
  assert.ok(Tutor.locate(task,list,list.length).every(j=>pieceIndices(task.target).includes(j)));
 }
 for(let i=0;i<list.length;i++){
  const m=list[i],v=Tutor.moveView(m),local=displayMove(m,v);
  assert.ok(visibleFaces.includes(C.FACE.indexOf(local[0])));
  assert.doesNotMatch(Tutor.purpose(task,stage,list,i),/undefined|NaN/);
  const a=Tutor.before(list,i);
  assert.deepEqual(a,C.run(actual,list.slice(0,i)));
  const svg=Tutor.frame(viewState(a,v),local,.5);
  assert.doesNotMatch(svg,/NaN|undefined/);
 }
 actual=C.run(actual,list);
}
console.log("tested",Array.from(stages));assert.equal(stages.size,7);
console.log("All seven learning phases, target tracking and move explanations passed");
`,ctx);
