(function(root){
const FACE="URFDLB", N=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const stickers=[];
for(let f=0;f<6;f++) for(let r=0;r<3;r++) for(let c=0;c<3;c++){
 let a=c-1,b=1-r;
 let p=[[a,1,-b],[1,b,-a],[a,b,1],[a,-1,b],[-1,b,a],[-a,b,-1]][f];
 stickers.push({p,n:N[f],f,r,c});
}
const key=(p,n)=>p.join(',')+'|'+n.join(',');
const idx=new Map(stickers.map((s,i)=>[key(s.p,s.n),i]));
const pieces=new Map();
stickers.forEach((s,i)=>{const k=s.p.join(',');if(!pieces.has(k))pieces.set(k,[]);pieces.get(k).push(i)});
const cubies=[...pieces.values()], pieceId=Array(54);
cubies.forEach((g,i)=>g.forEach(j=>pieceId[j]=i));
const solved=Array.from({length:54},(_,i)=>Math.floor(i/9));
function rot(v,axis,d){let out=v.slice(),b=(axis+1)%3,c=(axis+2)%3;out[b]=-d*v[c];out[c]=d*v[b];return out}
const perms={};
for(let f=0;f<6;f++)for(let q=1;q<=3;q++){
 let axis=N[f].findIndex(x=>x),sign=N[f][axis],d=-sign;
 let p=stickers.map((s,i)=>{if(s.p[axis]!==sign)return i;let pos=s.p,n=s.n;for(let t=0;t<q;t++){pos=rot(pos,axis,d);n=rot(n,axis,d)}return idx.get(key(pos,n))});
 perms[FACE[f]+['','', '2',"'"][q]]=p;
}
const allMoves=Object.keys(perms);
const apply=(state,m)=>{let o=Array(54);perms[m].forEach((j,i)=>o[j]=state[i]);return o};
const run=(state,seq)=>seq.reduce(apply,state);
const isSolved=s=>s.every((v,i)=>v===solved[i]);
const parse=s=>s.trim().split(/\s+/).filter(Boolean);
const inv=m=>m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'";
const invert=seq=>seq.slice().reverse().map(inv);
const yaw=(seq,num)=>seq.map(m=>{const a="FRBL",i=a.indexOf(m[0]);return i<0?m:a[(i+num)%4]+m.slice(1)});
const right=parse("U R U' R'"),left=parse("U' L' U L");
const u=["U","U'","U2"].map(x=>[x]);
function rotations(seq, inverse=true){let out=[];for(let n=0;n<4;n++){const q=yaw(seq,n);out.push(q);if(inverse)out.push(invert(q))}return out}
function macroPerm(seq){let a=Array.from({length:54},(_,i)=>i);for(const m of seq)a=a.map(i=>perms[m][i]);return a}
function rep(g,f){return g.find(i=>stickers[i].f===f)??g[0]}
const edges=cubies.filter(g=>g.length===2),corners=cubies.filter(g=>g.length===3);
const downEdges=edges.filter(g=>g.some(i=>stickers[i].f===3)),downCorners=corners.filter(g=>g.some(i=>stickers[i].f===3));
const midEdges=edges.filter(g=>g.every(i=>![0,3].includes(stickers[i].f)));
const upEdges=edges.filter(g=>g.some(i=>stickers[i].f===0)),upCorners=corners.filter(g=>g.some(i=>stickers[i].f===0));
const eD=downEdges.map(g=>rep(g,3)),cD=downCorners.map(g=>rep(g,3)),eM=midEdges.map(g=>g[0]),eU=upEdges.map(g=>rep(g,0)),cU=upCorners.map(g=>rep(g,0));
const canon=i=>cubies[pieceId[i]][0];
function locate(state){
 if(state.length!==54||state.some(x=>x<0||x>5)||Array.from({length:6},(_,f)=>state.filter(x=>x===f).length).some(n=>n!==9))throw Error("Jede der sechs Farben muss genau neunmal vorhanden sein.");
 const groups=new Map(cubies.map(g=>[g.map(i=>solved[i]).sort().join(''),g]));
 const pos=Array(54), used=new Set();
 for(const g of cubies){
  const k=g.map(i=>state[i]).sort().join(''), h=groups.get(k);
  if(!h||used.has(k))throw Error("Die Farbkombinationen der Steine sind nicht möglich. Prüfe Fotos, Ausrichtung und Eingabe.");
  used.add(k);for(const i of h)pos[i]=g.find(j=>state[j]===solved[i]);
 }
 return pos;
}
const pack=a=>a.reduce((k,v,i)=>k|(v<<(6*i)),0);
function search(state,targets,macros,kind="exact"){
 const pos=locate(state), canonical=kind==="position"?canon:x=>x;
 return searchPositions(targets,targets.map(i=>pos[i]),macros,kind);
}
function searchPositions(targets,startPositions,macros,kind="exact"){
 const canonical=kind==="position"?canon:x=>x;
 const target=targets.map(canonical), initial=startPositions.map(canonical);
 const goal=kind==="up"?a=>a.every(i=>i<9):a=>pack(a)===pack(target);
 if(goal(initial))return [];
 const maps=macros.map(seq=>macroPerm(seq).map(canonical)), start=pack(initial);
 const visited=new Map([[start,0]]), queue=[start];let end=null;
 for(let h=0;h<queue.length && end===null;h++){
  let k=queue[h],a=targets.map((_,i)=>(k>>>(6*i))&63);
  for(let m=0;m<maps.length;m++){
   let b=a.map(v=>maps[m][v]), nk=pack(b);if(visited.has(nk))continue;
   visited.set(nk,h*64+m+1);queue.push(nk);
   if(goal(b)){end=nk;break}
  }
 }
 if(end===null)throw Error("Dieser Zustand passt nicht zur Lösungsphase. Überprüfe die Farben und die Ausrichtung aller Fotos.");
 const path=[];while(end!==start){let code=visited.get(end)-1;path.unshift(macros[code%64]);end=queue[Math.floor(code/64)]}
 return path;
}
const middleRight=[...right,...yaw(left,1)],middleLeft=[...left,...yaw(right,3)];
const cornerMacros=[...u,...rotations(right),...rotations(left)];
const middleMacros=[...u,...rotations(middleRight),...rotations(middleLeft)];
const yellowMacros=[...u,...rotations(["F",...right,"F'"])];
const edgeMacros=[...u,...rotations(parse("R U R' U R U2 R'"))];
const thrice=s=>[...s,...s,...s];
const standardCorners=parse("U R U' L' U R' U' L");
let videoCorners=[];
for(let n=0;n<4;n++){const q=[...thrice(right),...yaw(thrice(left),n)],p=macroPerm(q);if([...eD,...cD,...eM,...eU].every(i=>p[i]===i)&&cU.some(i=>canon(p[i])!==canon(i)))videoCorners.push(...rotations(q));}
const cornerPermMacros=videoCorners.length?videoCorners:rotations(standardCorners);
const names=["Weißes Kreuz","Erste Schicht","Zweite Schicht","Gelbes Kreuz","Gelbes Kreuz ausrichten","Ecken positionieren","Ecken drehen"];
const times=[41,138,256,343,406,486,579];
const descriptions=["Setze die vier weißen Kanten an ihre passenden Mittelpunkte.","Bringe die weißen Ecken zwischen die drei passenden Farben. Die Grundbewegung setzt sie ein.","Setze die Kanten ohne Gelb zwischen die beiden passenden Seitenmitten.","Bilde oben ein gelbes Kreuz. Die Ecken sind noch egal.","Richte die seitlichen Farben der gelben Kanten an ihren Mitten aus.","Bringe jede gelbe Ecke an den richtigen Platz. Ihre Drehung ist noch unwichtig.","Drehe die gelben Ecken vollständig aus. Halte den Würfel fest; die anderen Steine können zwischendurch ungeordnet aussehen."];
function stageStatus(state){
 const p=locate(state), exact=arr=>arr.every(i=>p[i]===i);
 return [exact(eD),exact(cD),exact(eM),eU.every(i=>p[i]<9),exact(eU),cU.every(i=>canon(p[i])===canon(i)),isSolved(state)];
}
function solve(state){
 let curr=state.slice(), segments=[];
 locate(curr);
 function add(stage,seq){if(!seq.length)return;segments.push({stage,seq});curr=run(curr,seq)}
 const plans=[[eD,allMoves.map(m=>[m]),"exact"],[cD,cornerMacros,"exact"],[eM,middleMacros,"exact"],[eU,yellowMacros,"up"],[eU,edgeMacros,"exact"],[cU,cornerPermMacros,"position"]];
 for(let i=0;i<plans.length;i++){
  const path=search(curr,...plans[i]);for(const seq of path)add(i,seq);
  if(!stageStatus(curr).slice(0,i+1).every(Boolean))throw Error("Würfelzustand nicht lösbar. Bitte prüfe die Eingabe.");
 }
 // Final corner twists: fixed orientation, rotate only upper layer between corners.
 // R' D' R D works at the upper-front-right corner.
 const target=stickers.findIndex(s=>s.f===0&&s.p.join(',')==="1,1,-1");
 const twist=parse("D R D' R'");
 if(isSolved(curr))return segments;
 for(let i=0;i<4;i++){
   let count=0;
   while(curr[target]!==0&&count<3){add(6,[...twist,...twist]);count++}
   if(curr[target]!==0)throw Error("Eine Ecke ist falsch gedreht. Prüfe den Würfel auf einen mechanisch verdrehten Stein.");
   add(6,["U"]);
 }
 if(!isSolved(curr))throw Error("Der eingegebene Würfelzustand ist nicht lösbar. Prüfe Farbzuordnung, einzelne verdrehte Ecken oder vertauschte Kanten.");
 return segments;
}
function scramble(n=22){let seq=[];for(let i=0;i<n;i++){let choices=allMoves.filter(m=>m[0]!==seq.at(-1)?.[0]);seq.push(choices[Math.floor(Math.random()*choices.length)])}return run(solved,seq)}
root.Cube={FACE,stickers,solved,apply,run,solve,stageStatus,scramble,names,times,descriptions,locate,perms,allMoves,videoCorners,cornerPermMacros,midEdges,pieceId,cubies,searchPositions,plans:[[eD,allMoves.map(m=>[m]),"exact"],[cD,cornerMacros,"exact"],[eM,middleMacros,"exact"],[eU,yellowMacros,"up"],[eU,edgeMacros,"exact"],[cU,cornerPermMacros,"position"]]};
})(typeof self!=='undefined'?self:globalThis);
