(function(root){
"use strict";
const C=root.Cube, faces=C.FACE;
const COR=["URF","UFL","ULB","UBR","DFR","DLF","DBL","DRB"],EDG=["UR","UF","UL","UB","DR","DF","DL","DB","FR","FL","BL","BR"];
const coords=names=>names.map(name=>{const f=[...name].map(x=>faces.indexOf(x)),g=C.cubies.find(g=>g.length===f.length&&f.every(k=>g.some(i=>C.solved[i]===k)));return f.map(k=>g.find(i=>C.solved[i]===k))});
const cf=coords(COR),ef=coords(EDG),cc=cf.map(g=>g.map(i=>C.solved[i])),ec=ef.map(g=>g.map(i=>C.solved[i]));
const mvs=C.allMoves,opp=[3,4,5,0,1,2],fOf=mvs.map(m=>faces.indexOf(m[0])),m2=mvs.map((m,i)=>[0,3].includes(fOf[i])||m.endsWith("2")?i:-1).filter(i=>i>=0);
const fact=[1,1,2,6,24,120,720,5040,40320];
function parity(p){let k=0;for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)if(p[i]>p[j])k^=1;return k}
function read(s){
 C.locate(s);
 let cp=[],co=[],ep=[],eo=[];
 for(const g of cf){
  const colors=g.map(i=>s[i]),o=colors.findIndex(c=>c===0||c===3);
  if(o<0)throw Error("Ungültige Ecke.");
  const piece=cc.findIndex(p=>p.every((v,k)=>v===colors[(o+k)%3]));
  if(piece<0)throw Error("Eine Ecke ist gespiegelt oder falsch erfasst.");cp.push(piece);co.push(o)
 }
 for(const g of ef){
  const colors=g.map(i=>s[i]),piece=ec.findIndex(p=>p.every(v=>colors.includes(v)));if(piece<0)throw Error("Ungültige Kante.");ep.push(piece);eo.push(colors[0]===ec[piece][0]?0:1)
 }
 if(new Set(cp).size!==8||new Set(ep).size!==12||co.reduce((a,b)=>a+b,0)%3||eo.reduce((a,b)=>a+b,0)%2||parity(cp)!==parity(ep))throw Error("Der erfasste Würfel ist mechanisch nicht lösbar. Prüfe vertauschte oder verdrehte Steine.");
 return {cp,co,ep,eo};
}
const move=mvs.map(m=>read(C.apply(C.solved,m)));
function turn(s,m){let q=move[m];return {cp:q.cp.map(i=>s.cp[i]),co:q.cp.map((i,j)=>(s.co[i]+q.co[j])%3),ep:q.ep.map(i=>s.ep[i]),eo:q.ep.map((i,j)=>s.eo[i]^q.eo[j])}}
function rankOri(p,base){let n=0;for(let i=0;i<p.length-1;i++)n=n*base+p[i];return n}
function unrankOri(n,len,base){let a=Array(len).fill(0),sum=0;for(let i=len-2;i>=0;i--){a[i]=n%base;n=Math.floor(n/base);sum+=a[i]}a[len-1]=(base-sum%base)%base;return a}
function rankPerm(p){let r=0;for(let i=0;i<p.length;i++){let c=0;for(let j=i+1;j<p.length;j++)if(p[j]<p[i])c++;r=r*(p.length-i)+c}return r}
function unrankPerm(n,len){let a=Array.from({length:len},(_,i)=>i),out=[];for(let i=len-1;i>=0;i--){let d=Math.floor(n/fact[i]);n%=fact[i];out.push(a.splice(d,1)[0])}return out}
const masks=[],maskIndex=new Int16Array(4096).fill(-1);
for(let m=0;m<4096;m++){let n=m,c=0;while(n){n&=n-1;c++}if(c===4){maskIndex[m]=masks.length;masks.push(m)}}
const sliceGoal=maskIndex[3840];
function sliceCoord(s){return maskIndex[s.ep.reduce((m,p,i)=>p>=8?m|(1<<i):m,0)]}
let tables=null;
function transitions(n,ms,step){let t=new Uint16Array(n*ms.length);for(let i=0;i<n;i++)for(let j=0;j<ms.length;j++)t[i*ms.length+j]=step(i,ms[j]);return t}
function prune(a,b,na,nb,nm,ga,gb){
 let size=na*nb,d=new Int8Array(size).fill(-1),q=new Int32Array(size),head=0,tail=0,goal=ga*nb+gb;d[goal]=0;q[tail++]=goal;
 while(head<tail){let k=q[head++],x=(k/nb)|0,y=k%nb,depth=d[k]+1;
  for(let m=0;m<nm;m++){let nk=a[x*nm+m]*nb+b[y*nm+m];if(d[nk]<0){d[nk]=depth;q[tail++]=nk}}
 }return d;
}
function makeTables(){
 if(tables)return tables;const all=mvs.map((_,i)=>i);
 const tw=transitions(2187,all,(i,m)=>{let a=unrankOri(i,8,3),q=move[m];return rankOri(q.cp.map((k,j)=>(a[k]+q.co[j])%3),3)});
 const fl=transitions(2048,all,(i,m)=>{let a=unrankOri(i,12,2),q=move[m];return rankOri(q.ep.map((k,j)=>a[k]^q.eo[j]),2)});
 const sl=transitions(495,all,(i,m)=>{let mask=masks[i],p=move[m].ep;return maskIndex[p.reduce((v,k,j)=>mask&(1<<k)?v|(1<<j):v,0)]});
 const cp=transitions(40320,m2,(i,m)=>{let a=unrankPerm(i,8);return rankPerm(move[m].cp.map(k=>a[k]))});
 const ep=transitions(40320,m2,(i,m)=>{let a=unrankPerm(i,8);return rankPerm(move[m].ep.slice(0,8).map(k=>a[k]))});
 const sp=transitions(24,m2,(i,m)=>{let a=unrankPerm(i,4);return rankPerm(move[m].ep.slice(8).map(k=>a[k-8]))});
 tables={tw,fl,sl,cp,ep,sp,pa:prune(tw,sl,2187,495,18,0,sliceGoal),pb:prune(fl,sl,2048,495,18,0,sliceGoal),pc:prune(cp,sp,40320,24,10,0,0),pd:prune(ep,sp,40320,24,10,0,0)};return tables
}
function simplify(seq){let out=[];for(let m of seq){let prev=out.at(-1),pow=x=>x.endsWith("2")?2:x.endsWith("'")?3:1;
 if(prev&&prev[0]===m[0]){out.pop();let n=(pow(m)+pow(prev))%4;if(n)out.push(m[0]+["","","2","'"][n])}else out.push(m)
 }return out}
function solve(state,opts={}){
 let init=read(state);if(state.every((v,i)=>v===C.solved[i]))return {moves:[],optimal:true,method:"two-phase"};
 let T=makeTables(),nodes=0,best=null,deadline=Date.now()+Math.max(3000,opts.firstMs||20000),timedOut=false,exact=false,doneDepth=-1;
 const path1=[],path2=[];const tw=rankOri(init.co,3),fl=rankOri(init.eo,2),sl=sliceCoord(init);
 const h1=(a,b,c)=>Math.max(T.pa[a*495+c],T.pb[b*495+c]);
 const h2=(a,b,c)=>Math.max(T.pc[a*24+c],T.pd[b*24+c]);
 const skip=(f,last)=>f===last||(last>=0&&opp[last]===f&&f<last);
 function check(){if((++nodes&2047)===0&&Date.now()>deadline){timedOut=true;return true}return timedOut}
 function dfs2(a,b,c,left,last){
  if(check())return false;
  if(h2(a,b,c)>left)return false;
  if(!left)return a===0&&b===0&&c===0;
  for(let j=0;j<m2.length;j++){let m=m2[j],f=fOf[m];if(skip(f,last))continue;
   path2.push(m);if(dfs2(T.cp[a*10+j],T.ep[b*10+j],T.sp[c*10+j],left-1,f))return true;path2.pop();if(timedOut)return false;
  }return false;
 }
 function endpoint(){
  let s=init;for(let m of path1)s=turn(s,m);
  let a=rankPerm(s.cp),b=rankPerm(s.ep.slice(0,8)),c=rankPerm(s.ep.slice(8).map(p=>p-8)),lower=h2(a,b,c);
  let max=Math.min(18,best?best.length-path1.length-1:18);
  if(max<lower)return;for(let d=lower;d<=max;d++){path2.length=0;if(dfs2(a,b,c,d,-1)){
    let seq=simplify([...path1,...path2].map(m=>mvs[m]));
    if(!best||seq.length<best.length){
      if(!best)deadline=Date.now()+(opts.optimizeMs??4500);
      best=seq;
    }return
   }if(timedOut)return}
 }
 function dfs1(a,b,c,left,last){
  if(check())return;
  if(h1(a,b,c)>left||best&&path1.length+left>=best.length)return;
  if(!left){if(a===0&&b===0&&c===sliceGoal)endpoint();return}
  for(let m=0;m<18;m++){let f=fOf[m];if(skip(f,last))continue;path1.push(m);dfs1(T.tw[a*18+m],T.fl[b*18+m],T.sl[c*18+m],left-1,f);path1.pop();if(timedOut)return}
 }
 for(let d=h1(tw,fl,sl);d<=12;d++){
  if(best&&d>=best.length){exact=doneDepth>=best.length-1||h1(tw,fl,sl)>=best.length;break}
  dfs1(tw,fl,sl,d,-1);if(timedOut)break;doneDepth=d;
  if(best&&doneDepth>=best.length-1){exact=true;break}
 }
 if(!best){
  // Verified fall-back: retain a valid, simplified layer solution if the
  // time budget is exhausted before a two-phase result is found.
  best=simplify(C.solve(state).flatMap(x=>x.seq));
  if(C.run(state,best).some((v,i)=>v!==C.solved[i]))throw Error("Keine korrekte Lösung gefunden.");
  return {moves:best,optimal:false,method:"fallback",nodes};
 }
 if(C.run(state,best).some((v,i)=>v!==C.solved[i]))throw Error("Die Schnelllösung konnte nicht verifiziert werden.");
 return {moves:best,optimal:exact,method:"two-phase",nodes};
}
root.FastCube={solve,read,turn,makeTables,rankPerm,unrankPerm,mvs};
})(typeof self!=="undefined"?self:globalThis);
