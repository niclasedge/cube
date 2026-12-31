const vm=require("vm"),fs=require("fs"),assert=require("assert");
const ctx=vm.createContext({});ctx.self=ctx;for(const f of ["solver.js","partial.js","fast.js","proof.js"])vm.runInContext(fs.readFileSync("dist/"+f,"utf8"),ctx);
vm.runInContext("let randomSeed=72129;Math.random=()=>((randomSeed=(randomSeed*1664525+1013904223)>>>0)/4294967296)",ctx);
const {Cube:C,Partial:P,Proof}=ctx,centers=[1,3,4,0,2,5];
let verified=0,photos=0;
for(let trial=0;trial<20;trial++){
 let before=C.scramble(22),first=P.teach(before);
 if(first.stage!==0)continue;
 const old=Proof.progress(before);
 let state=before.slice();const seq=first.segments.flatMap(s=>s.seq),plan=Proof.plan(first.state,seq,first.task,first.task.view);
 // Solve the current task and two or more additional individual cross edges.
 for(let i=0;i<3;i++){const t=P.teach(state);if(t.stage!==0)break;state=C.run(state,t.segments.flatMap(s=>s.seq))}
 const actual=Proof.progress(state),paid=old.goals.map(g=>g.id);
 const expectedNew=actual.goals.filter(g=>!paid.includes(g.id)).length;if(expectedNew<2)continue;
 // Deliberately use a different physical orientation from the proposed one.
 let v=P.maps.find(v=>v!==plan.shots[0]),raw=Proof.visible(v).map(i=>centers[state[i]]),conf=Array(27).fill(1);
 const strict=Proof.verify(plan,0,raw,conf,centers);assert.equal(strict.ok,false);
 const shot1=Proof.readShot(raw,conf,centers);assert.equal(shot1.ok,true);assert.equal(shot1.complete,false);
 const v2=Proof.nextView(shot1.evidence),shot2=Proof.readShot(Proof.visible(v2).map(i=>centers[state[i]]),conf,centers,shot1.evidence);
 assert.equal(shot2.ok,true);assert.equal(shot2.complete,true);assert.deepEqual(Array.from(shot2.evidence),Array.from(state));photos+=2;
 const result=Proof.credits(shot2.evidence,shot2.evidence,paid);
 assert.equal(result.goals.length,expectedNew);const again=Proof.credits(state,state,result.paid);assert.equal(again.goals.length,0);assert.equal(again.phases.length,0);
 // Cannot credit a target not visible in photo evidence.
 const none=Proof.credits(state,Array(54).fill(-1),[]);assert.equal(none.goals.length,0);
 verified++;
}
assert.ok(verified>=10);console.log({advancedScenarios:verified,photos});
