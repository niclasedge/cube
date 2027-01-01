const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const el=()=>({style:{},classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []}});
const ctx=vm.createContext({document:{getElementById:el},setTimeout(){},clearTimeout(){},assert,console});
ctx.self=ctx;ctx.window=ctx;
for(const f of ["solver","partial","proof","vision","three","tutor","flat","spin","course"])vm.runInContext(fs.readFileSync("dist/"+f+".js","utf8"),ctx,{filename:f});
vm.runInContext(`
const S=C.stickers,items=Course.list.flatMap(Course.cases),turns=[0,1,2,3];
assert.equal(items.length,16);assert.equal(new Set(items.map(c=>c.id)).size,16);
const lower=S.map((s,i)=>i).filter(i=>S[i].p[1]<1),yellow=s=>s.map((v,i)=>v===0?i:-1).filter(i=>i>=0).join();
// Side colours as the learner compares them: steps around the cube from the
// left corner to the other corner, and for edges also to the middle.
const ring=[2,1,5,4],rows=["0,0,1","1,0,0","0,0,-1","-1,0,0"].map(n=>S.map((s,i)=>i).filter(i=>S[i].n.join()===n&&S[i].p[1]===1).sort((a,b)=>{const f=S[a].n,x=p=>p[0]*f[2]-p[2]*f[0];return x(S[a].p)-x(S[b].p)}));
const sides=(s,goal)=>rows.map(([a,m,b])=>{const d=i=>(ring.indexOf(s[i])-ring.indexOf(s[a])+4)%4;return d(b)+(goal==="all"?"/"+d(m):"")}).join();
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
 const look=item.goal+":"+(item.goal==="cross"?[1,3,5,7].filter(i=>s[i]===0).join():item.goal==="top"?yellow(s):sides(s,item.goal));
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
// Last layer: top stays yellow, and the hints name the right swaps.
const last=id=>{const c=items.find(c=>c.id===id),s=Course.start(c);assert.ok([0,1,2,3,4,5,6,7,8].every(i=>s[i]===0));return Course.swaps(s,c.goal).map(x=>x.join(">")).sort().join(" ")};
const [BLc,Be,BRc,Le,,Re,FLc,Fe,FRc]=[0,1,2,3,4,5,6,7,8],way=(...x)=>x.map(y=>y.join(">")).sort().join(" ");
assert.equal(last("ecken-neben"),way([BRc,FRc],[FRc,BRc]));
assert.ok([way([BLc,FRc],[FRc,BLc]),way([BRc,FLc],[FLc,BRc])].includes(last("ecken-kreuz")));
assert.equal(last("kanten-rechts"),way([Fe,Re],[Re,Le],[Le,Fe]));assert.equal(last("kanten-links"),way([Fe,Le],[Le,Re],[Re,Fe]));
assert.equal(last("kanten-gegenueber"),way([Fe,Be],[Be,Fe],[Le,Re],[Re,Le]));assert.equal(last("kanten-eck"),way([Fe,Le],[Le,Fe],[Be,Re],[Re,Be]));
const nb=Course.start(items.find(c=>c.id==="ecken-neben"));
assert.deepEqual(rows.map(([a,,b])=>nb[a]===nb[b]),[false,false,false,true]);
assert.ok(Course.solved(C.apply(C.solved,"U"),"corners"));assert.ok(!Course.solved(C.apply(C.solved,"U"),"all"));
assert.ok(Course.almost(C.apply(C.solved,"U"),"all"));assert.ok(!Course.almost(C.solved,"all"));assert.ok(!Course.almost(C.apply(C.solved,"R"),"all"));
console.log("16 course cases in 64 positions passed");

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

// Whole-cube views: 24 in all, and a move looks the same from each of them.
const views=new Map([[Spin.home.join(),Spin.home]]);
for(const v of views.values())for(const axis of "URF"){const w=Spin.rotate(v,axis,1);views.set(w.join(),w)}
assert.equal(views.size,24);
const mixed=C.run(C.solved.map((x,i)=>i),["R","U","F'","L2","D"]);
for(const v of views.values())for(const m of C.allMoves){
 const local=Spin.toView(m,v);
 assert.equal(Spin.toCube(local,v),m);
 assert.deepEqual(Spin.colors(C.apply(mixed,m),v),C.apply(Spin.colors(mixed,v),local));
}
for(const axis of "URF"){
 assert.ok(Spin.isHome(Spin.rotate(Spin.rotate(Spin.home,axis,3),axis,1)));
 assert.deepEqual(Spin.rotate(Spin.home,axis,-1),Spin.rotate(Spin.home,axis,3));
}
// Half a spin keeps yellow up and shows the two hidden sides.
assert.deepEqual([0,1,2].map(f=>S[Spin.rotate(Spin.home,"U",2)[f*9+4]].f),[0,4,5]);
// The side under the finger follows it; short drags spring back.
for(const [f,dx,dy] of [[1,9,1],[2,-9,1],[2,1,9],[2,1,-9],[1,1,9],[1,1,-9]]){
 const {axis,way}=Spin.drag(dx,dy,f===2),c=S[f*9+4].n.map(x=>x*1.5),a=Tutor.project(c),b=Tutor.project(Tutor.rotate(c,axis,(dx*way[0]+dy*way[1])/90));
 assert.ok((b[0]-a[0])*dx+(b[1]-a[1])*dy>0,f+" "+dx+" "+dy);
}
assert.deepEqual([.2,-.2,.4,-.4,1.4,1.6,-2.2].map(t=>Spin.snap(t)+0),[0,0,1,-1,1,2,-2]);
for(const axis of "URF")for(const t of [-.7,0,.3,1.5]){
 const svg=Tutor.frame(C.solved,axis,t,{whole:true});assert.doesNotMatch(svg,/NaN|undefined/);
 assert.ok([27*2,18*2].includes((svg.match(/<polygon/g)||[]).length));
}
console.log("24 cube views passed");
`,ctx);
