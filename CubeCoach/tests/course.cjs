const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const el=()=>({style:{},classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []}});
const ctx=vm.createContext({document:{getElementById:el},setTimeout(){},clearTimeout(){},assert,console});
ctx.self=ctx;ctx.window=ctx;
for(const f of ["solver","partial","proof","vision","three","tutor","flat","course"])vm.runInContext(fs.readFileSync("dist/"+f+".js","utf8"),ctx,{filename:f});
vm.runInContext(`
const S=C.stickers,items=Course.list.flatMap(Course.cases),turns=[0,1,2,3];
assert.equal(items.length,10);assert.equal(new Set(items.map(c=>c.id)).size,10);
const lower=S.map((s,i)=>i).filter(i=>S[i].p[1]<1),yellow=s=>s.map((v,i)=>v===0?i:-1).filter(i=>i>=0).join();
const seen=new Map();
for(const item of items)for(const t of turns){
 const s=Course.start(item,t);
 assert.ok(lower.every(i=>s[i]===C.solved[i]),item.id+" keeps the lower two layers");
 assert.ok(!Course.solved(s,item.goal),item.id+" starts unsolved");
 const list=Course.moves(item,t);
 assert.ok(list.every(m=>C.allMoves.includes(m)));
 assert.ok(Course.solved(C.run(s,list),item.goal),item.id+" reaches its goal");
 // Every rotation of a pattern belongs to one case only. Only the cross
 // matters in the first group, so corners are left out there.
 const look=item.goal+":"+(item.goal==="cross"?[1,3,5,7].filter(i=>s[i]===0).join():yellow(s));
 assert.ok(!seen.has(look)||seen.get(look)===item.id,look);seen.set(look,item.id);
}
assert.ok(!Course.solved(C.apply(C.solved,"R"),"top"));assert.ok(Course.solved(C.apply(C.solved,"U"),"top"));
// The hints name exact places: p/n of every yellow sticker that they mention.
const has=(id,p,n)=>Course.start(items.find(c=>c.id===id))[S.findIndex(s=>s.p.join()===p&&s.n.join()===n)]===0;
const up="0,1,0",front="0,0,1",right="1,0,0",left="-1,0,0",rear="0,0,-1";
const FL="-1,1,1",FR="1,1,1",BL="-1,1,-1",BR="1,1,-1";
for(const [id,...facts] of [
 ["linie",["-1,1,0",up],["1,1,0",up]],["winkel",["0,1,-1",up],["-1,1,0",up]],
 ["sune",[FL,up],[FR,front]],["anti-sune",[BR,up],[FR,right]],
 ["chamaeleon",[BR,up],[FR,up],[FL,front],[BL,rear]],["scheinwerfer",[BL,up],[BR,up],[FL,front],[FR,front]],
 ["fliege",[BR,up],[FL,up],[FR,front]],["doppel-sune",[FR,right],[BR,right],[FL,left],[BL,left]],["pi",[FL,left],[BL,left],[FR,front],[BR,rear]]])
 for(const f of facts)assert.ok(has(id,...f),id+" "+f);
console.log("10 course cases in 40 positions passed");

// Guided input: half turns accept two equal quarters, nothing else.
assert.deepEqual(Course.enter("R",null,"R"),{half:null,complete:true});
assert.equal(Course.enter("R",null,"R'"),null);assert.equal(Course.enter("R",null,"L"),null);
for(const q of ["U","U'"]){
 assert.deepEqual(Course.enter("U2",null,q),{half:q,complete:false});
 assert.deepEqual(Course.enter("U2",q,q),{half:null,complete:true});
 assert.deepEqual(Course.enter("U2",q,Course.back(q)),{half:null,complete:false});
}

// Flat view: 9 stickers plus 12 neighbours, each on the stone it touches.
for(let f=0;f<6;f++){
 const cells=Flat.cells(f);
 assert.equal(new Set(cells).size,21);
 cells.slice(9).forEach((i,k)=>{
  const cell=[0,1,2,6,7,8,0,3,6,2,5,8][k];
  assert.equal(S[i].p.join(),S[f*9+cell].p.join());assert.notEqual(S[i].f,f);assert.notEqual(S[i].f,(f+3)%6);
 });
 for(const m of C.allMoves){
  const face=C.FACE.indexOf(m[0]),t=Flat.track(f,m);
  assert.equal(!!t,face%3!==f%3);
  assert.doesNotMatch(Flat.draw(C.solved,f,{move:m,mark:cells,pick:S.map((s,i)=>i)}),/NaN|undefined/);
 }
}
// Turning the right layer clockwise carries its front stickers up, seen from the front.
const dir=(f,m)=>{const [a,b]=Flat.track(f,m);return [b[0]-a[0],b[1]-a[1]].map(x=>Math.sign(Math.round(x))).join()};
assert.equal(dir(2,"R"),"0,-1");assert.equal(dir(2,"L"),"0,1");assert.equal(dir(2,"U"),"-1,0");assert.equal(dir(0,"F"),"1,0");assert.equal(dir(0,"R"),"0,-1");
assert.equal(Flat.side(0,"F"),"Unten im Bild");assert.equal(Flat.side(0,"R"),"Rechts im Bild");assert.ok(Flat.hides(0,"D"));

// Swipes: dragging a sticker along its path picks the layer that moves it there.
for(const [project,shown] of [[Tutor.project,S.map((s,i)=>i).filter(i=>visibleFaces.includes(S[i].f))],[c=>Flat.project(c),Flat.cells(0)]]){
 let checked=0;
 for(const i of shown){
  const {p,n,f}=S[i],c=p.map((x,k)=>x+n[k]/2),a=project(c);
  const possible=[...C.FACE].flatMap(x=>[x,x+"'"]).filter(m=>C.FACE.indexOf(m[0])!==f&&Tutor.moving(p,m));
  for(const m of possible){
   const b=project(Tutor.rotate(c,m,.05));
   assert.equal(Course.swipe(i,b[0]-a[0],b[1]-a[1],project),m,i+" "+m);checked++;
  }
  if(!possible.length)assert.equal(Course.swipe(i,30,0,project),null);
 }
 assert.ok(checked>=48);console.log(checked+" swipes passed");
}
`,ctx);
