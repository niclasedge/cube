// Test the same capture functions used by both photo and palette input.
// The browser's canvas reader supplies 27 values and a confidence per field.
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const elements=new Map();
function element(id){
 if(!elements.has(id))elements.set(id,{style:{},classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []}});
 return elements.get(id);
}
const ctx=vm.createContext({document:{getElementById:element},setTimeout(){},clearTimeout(){},console});
ctx.self=ctx;ctx.window=ctx;
for(const f of ["solver","partial","proof","vision","three"])vm.runInContext(fs.readFileSync("dist/"+f+".js","utf8"),ctx,{filename:f});
const run=code=>vm.runInContext(code,ctx);
run('calculate=(s,cs,v)=>{window.result=s};window.real=Cube.scramble(20);window.conf=Array(27).fill(1)');
for(let k=0;k<24;k++)for(const first of ["front","rear"]){
 ctx.k=k;ctx.first=first;
 run('enterCapture(); window.views={front:P.visible.map(i=>DEMO[real[P.maps[k].map[i]]]),rear:rearIndices.map(i=>DEMO[real[P.maps[k].map[i]]])};selectPhotoSide(first);applyPhotoScan(views[first],conf)');
 assert.ok(run('centerPairs.every(([i])=>sideData(otherSide(first))[i]===views[otherSide(first)][i])'));
 run('selectPhotoSide(otherSide(first));applyPhotoScan(views[photoSide],conf.map((c,i)=>i===4||i===12?.4:c))');
 assert.equal(run('scanMarks(photoSide).length'),2);
 assert.ok(run('sideData(photoSide)[4]===-1&&sideData(photoSide)[12]===-1'));
 assert.ok(run('sideData(first).every((v,i)=>v===views[first][i])'));
 run('editSticker(photoSide,4,views[photoSide][4]);editSticker(photoSide,12,views[photoSide][12]);selectPhotoSide(first);window.result=null;analyzeInput()');
 assert.ok(run('result&&result.every((v,i)=>v===real[i])'));
 run('editSticker(photoSide,4,(views[first][4]+1)%6)');
 assert.equal(run('conflicts(first).length'),1);
 assert.ok(run('sideData(otherSide(first)).every((v,i)=>v===views[otherSide(first)][i])'));
}
console.log("24 orientations × 2 photo orders, uncertain field edits and centre conflicts passed");

// A colour can duplicate any of the three centres in the other photo.
for (const side of ["front","rear"]) for(const i of [4,13,22]) for(const j of [4,13,22]){
 Object.assign(ctx,{side,i,j});
 run('enterCapture();selectPhotoSide(otherSide(side));applyPhotoScan(views[photoSide],conf);selectPhotoSide(side);applyPhotoScan(views[side],conf);tapSticker(i);pickColor(views[otherSide(side)][j])');
 assert.ok(run('issuesFor(side).get(i).includes("schon "+sideWord(otherSide(side))+" "+faceWord(j))'));
 assert.ok(run('issuesFor(otherSide(side)).has(j)&&activeCell===i'));
 assert.ok(element("analyze").disabled);
 run('pickColor(views[side][i])');
 assert.ok(run('!issuesFor(side).size&&!issuesFor(otherSide(side)).size&&activeCell===-1'));
 assert.ok(!element("analyze").disabled);
}
run('enterCapture();selectPhotoSide("front");applyPhotoScan(views.front,conf.map((v,i)=>[0,4,8].includes(i)?.2:v))');
for (const cell of [4,0,8]){
 assert.equal(run("activeCell"),cell);
 run("pickColor(views.front[activeCell])");
}
assert.equal(run("activeCell"),-1);
console.log("18 cross-view centre collisions and guided colour entry passed");
