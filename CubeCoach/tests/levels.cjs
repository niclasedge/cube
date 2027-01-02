const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const el=()=>({style:{},classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []}});
const ctx=vm.createContext({document:{getElementById:el},setTimeout(){},clearTimeout(){},assert,console});
ctx.self=ctx;ctx.window=ctx;
for(const f of ["solver","partial","proof","vision","three","tutor","flat","spin","course","levels"])vm.runInContext(fs.readFileSync("dist/"+f+".js","utf8"),ctx,{filename:f});
vm.runInContext(`(()=>{
const S=C.stickers,play=(ids,blocks)=>blocks.reduce((s,b)=>C.run(s,b.moves.map(m=>Spin.toCube(m,b.hold))),ids);
assert.deepEqual(Levels.list.map(c=>c.level),[1,2,3,4,5,6,7,8,9]);
const cases=Levels.list.flatMap(Course.cases),ids=[...cases,...Course.list.flatMap(Course.cases)].map(c=>c.id);
assert.equal(new Set(ids).size,ids.length);assert.equal(cases.length,30);
const seen={};
for(const c of cases.filter(c=>!c.free)){
 const {start,blocks}=Levels.plan(c);
 assert.ok(!Levels.reached(start,c.stage),c.id+" starts unsolved");assert.ok(Levels.reached(play(start,blocks),c.stage),c.id+" reaches its goal");
 // Only the lesson's own step is open; everything before it is done.
 if(c.show<7&&c.stage)assert.ok(Levels.reached(start,c.stage-1),c.id+" keeps earlier steps");
 for(const text of [c.tip,...blocks.map(b=>b.why)])assert.ok(text&&text.length<=105,c.id+": "+text);
 seen[c.id]=Spin.colors(start,c.hold);
}
// The hints name places and colours. at(): colour of a sticker, by stone and side.
const at=(id,p,n)=>name(DEMO[Math.floor(seen[id][S.findIndex(s=>s.p.join()===p&&s.n.join()===n)]/9)]),up="0,1,0",down="0,-1,0",front="0,0,1",right="1,0,0",left="-1,0,0";
for(const [id,p,...facts] of [
 ["kreuz-unten","1,-1,0",[down,"Weiß"],[right,"Blau"]],["kreuz-direkt","1,0,1",[front,"Blau"],[right,"Weiß"]],["kreuz-mitte","1,0,1",[front,"Weiß"],[right,"Blau"]],["kreuz-falsch","0,1,1",[front,"Weiß"],[up,"Blau"]],
 ["ecke-vorne","1,1,1",[front,"Weiß"]],["ecke-oben","1,1,1",[up,"Weiß"]],["ecke-rechts","1,1,1",[right,"Weiß"]],["ecke-suchen","-1,1,1",[left,"Weiß"],[up,"Grün"],[front,"Orange"]],["ecke-verdreht","1,-1,1",[front,"Weiß"]],
 ["kante-rechts","0,1,1",[front,"Grün"],[up,"Orange"]],["kante-links","0,1,1",[front,"Grün"],[up,"Rot"]],["kante-suchen","1,1,0",[up,"Orange"],[right,"Grün"]],["kante-falsch","1,0,1",[front,"Orange"],[right,"Grün"]]])
 for(const [n,colour] of facts)assert.equal(at(id,p,n),colour,id+" "+n);
// Patterns on top, as back right front left.
const ring=[1,5,7,3],yellow=id=>ring.map(i=>+(seen[id][i]<9)).join(""),fits=id=>ring.map(i=>+(seen[id][i]===Spin.home[i])).join(""),placed=id=>[0,2,8,6].map(i=>+(C.pieceId[seen[id][i]]===C.pieceId[i])).join("");
assert.deepEqual(["gelb-winkel","gelb-strich","gelb-punkt"].map(yellow),["1001","0101","0000"]);
assert.deepEqual(["kreuz-nachbarn","kreuz-drehen"].map(fits),["1100","0000"]);assert.ok(["1010","0101"].includes(fits("kreuz-gegenueber")));
assert.deepEqual(["platz-eine","platz-zweimal","platz-keine"].map(placed),["0010","0010","0000"]);
const twisted=id=>C.cubies.filter(g=>g.length===3&&g.some(i=>seen[id][i]!==Levels.WHITE[i])).length;
assert.deepEqual(["drehen-zwei","drehen-drei","drehen-vier"].map(twisted),[2,3,4]);
// Between blocks the named hold shows the same pattern that the text promises.
const mid=(id,n)=>{const c=cases.find(c=>c.id===id),p=Levels.plan(c);return Spin.colors(play(p.start,p.blocks.slice(0,n)),p.blocks[n].hold)};
assert.equal(ring.map(i=>+(mid("gelb-punkt",1)[i]<9)).join(""),"0101");assert.equal(ring.map(i=>+(mid("gelb-punkt",2)[i]<9)).join(""),"1001");assert.equal(ring.map(i=>+(mid("gelb-strich",1)[i]<9)).join(""),"1001");
// Six equal grips undo themselves.
for(const g of ["U R U' R'","U' L' U L"])assert.ok(C.run(Spin.home,Array(6).fill(g).join(" ").split(" ")).every((v,i)=>v===i));
console.log("29 level cases passed");

// Any cube is solved with the grips of the video only.
const GRIPS={"Griff rechts":"U R U' R'","Griff links":"U' L' U L","Kreuz-Folge":"F U R U' R' F'","Kanten-Folge":"R U R' U R U2 R'"};
for(let n=0;n<200;n++){
 const from=Levels.scramble(),blocks=Levels.full(from);let now=from;
 blocks.forEach((b,i)=>{
  if(GRIPS[b.title])assert.equal(b.moves.join(" "),GRIPS[b.title]);
  else if(b.stage)assert.ok(b.moves.length===1&&b.moves[0][0]===(b.stage===6?"D":"U"),b.title);
  // Inside a step finished parts open for a moment; each step starts clean.
  if(b.stage&&blocks[i-1]?.stage!==b.stage)assert.ok(Levels.reached(now,b.stage-1),"steps stay in order");assert.ok(b.why.length<=105,b.why);
  now=play(now,[b]);
 });
 assert.ok(Levels.reached(now,6));
}
assert.equal(Levels.full(Spin.home).length,0);
console.log("200 whole solutions passed");

// Re-gripping: one or two rolls lead between all views a lesson uses.
const views=[Spin.home,Levels.WHITE].flatMap(v=>[0,1,2,3].map(n=>n?Spin.rotate(v,"U",n):v));
for(const a of views)for(const b of views){
 const path=Spin.path(a,b);assert.equal(!path.length,Spin.same(a,b));
 assert.ok(Spin.same(path.reduce((v,r)=>Spin.rotate(v,...r),a),b));
}
// Lesson views exist for every way of turning the small cube.
for(const v of P.maps)for(const look of views)assert.ok(P.maps.some(r=>Spin.same(r.map,Spin.colors(v.map,look))));
assert.ok(Levels.almost(C.apply(Spin.home,"U"),6)&&!Levels.almost(Spin.home,6)&&!Levels.almost(C.apply(Spin.home,"U"),3));
// Grey stickers: the first step shows centres and white edges only.
assert.equal(Spin.home.filter(i=>Levels.shown(0,i)).length,14);assert.equal(Spin.home.filter(i=>Levels.shown(6,i)).length,54);
console.log("holds and views passed");
})()`,ctx);
