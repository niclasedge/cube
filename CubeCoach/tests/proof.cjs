const vm=require('vm'),fs=require('fs'),assert=require('assert');const ctx=vm.createContext({console});ctx.self=ctx;vm.runInContext("let randomSeed=72129;Math.random=()=>((randomSeed=(randomSeed*1664525+1013904223)>>>0)/4294967296)",ctx);
for(const f of ['solver.js','partial.js','fast.js','proof.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx,{filename:f});
const {Cube:C,Partial:P,Proof}=ctx;let tasks=0,photos=0,failures=0,two=0,stages=new Set();const centers=[1,3,4,0,2,5];
function verifyTask(state,actual,lesson){
 const moves=lesson.segments.flatMap(s=>s.seq),after=C.run(actual,moves),plan=Proof.plan(lesson.state,moves,lesson.task,lesson.task.view);
 assert.ok(plan.shots.length>=1&&plan.shots.length<=2);stages.add(lesson.stage);if(plan.shots.length===2)two++;
 let evidence=Array(54).fill(-1);
 for(let j=0;j<plan.shots.length;j++){
  const indices=Proof.visible(plan.shots[j]),raw=indices.map(i=>centers[after[i]]),confidence=Array(27).fill(1);
  // A deliberately wrong facelet and low-confidence center cannot earn a pass.
  const compared=indices.findIndex((i,k)=>plan.expected[i]>=0&&k%9!==4);
  if(compared>=0){let wrong=raw.slice();wrong[compared]=(wrong[compared]+1)%6;assert.equal(Proof.verify(plan,j,wrong,confidence,centers,evidence).ok,false);failures++}
  let unclear=confidence.slice();unclear[4]=.4;assert.equal(Proof.verify(plan,j,raw,unclear,centers,evidence).ok,false);
  const old=indices.map(i=>centers[actual[i]]);
  if(old.some((v,i)=>v!==raw[i]&&plan.expected[indices[i]]>=0))assert.equal(Proof.verify(plan,j,old,confidence,centers,evidence).ok,false);
  const r=Proof.verify(plan,j,raw,confidence,centers,evidence);
  assert.equal(r.ok,true,JSON.stringify({stage:lesson.stage,reason:r.reason,task:lesson.task,expected:plan.expected,actual:after}));
  assert.equal(r.complete,j===plan.shots.length-1);evidence=r.evidence;photos++;
 }
 assert.ok(plan.required.every(i=>evidence[i]===after[i]));if(lesson.stage===6)assert.equal(evidence.filter(v=>v>=0).length,54);
 tasks++;return {after,evidence};
}
for(let n=0;n<10;n++){
 let actual=C.scramble(20),state=n%2===0?actual.slice():Array(54).fill(-1);
 if(n%2)for(const i of Proof.visible(P.maps[n]))state[i]=actual[i];
 for(let k=0;k<70;k++){
  const lesson=P.teach(state);if(lesson.complete)break;
  if(lesson.scan){for(const i of Proof.visible(lesson.scan))state[i]=actual[i];continue}
  let {after,evidence}=verifyTask(state,actual,lesson);
  state=C.run(state,lesson.segments.flatMap(s=>s.seq)).map((v,i)=>evidence[i]>=0?evidence[i]:v);actual=after;
  assert.ok(k<69);
 }
 assert.ok(actual.every((x,i)=>x===C.solved[i]));
}
console.log(JSON.stringify({tasks,photos,wrongPhotosRejected:failures,twoPhotoTasks:two,stages:[...stages].sort()}));
