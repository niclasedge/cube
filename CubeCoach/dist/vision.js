/* Local, dependency-free 3-face cube detection. The detector proposes the
 * seven real corners only if the image supports a coherent 3x3 lattice. */
(function(root){
"use strict";
const faces=[[0,3,2,1],[1,2,5,4],[2,3,6,5]],opp=[1,0,3,2,5,4];
function color(r,g,b){
 const rn=r/255,gn=g/255,bn=b/255,m=Math.max(rn,gn,bn),lo=Math.min(rn,gn,bn),d=m-lo,s=m?d/m:0;
 if(m<.30)return -1;
 if(s<.29)return m>.53?0:-2;
 let h=m===rn?((gn-bn)/d)%6:m===gn?(bn-rn)/d+2:(rn-gn)/d+4;h=(h*60+360)%360;
 if(h<12||h>=335)return 2;if(h<41)return 3;if(h<75)return 1;if(h<175)return 4;if(h<285)return 5;return -2;
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function hull(points){
 const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),a=[],b=[];
 for(const q of p){while(a.length>=2&&cross(a.at(-2),a.at(-1),q)<=0)a.pop();a.push(q)}
 for(const q of p.slice().reverse()){while(b.length>=2&&cross(b.at(-2),b.at(-1),q)<=0)b.pop();b.push(q)}
 return a.slice(0,-1).concat(b.slice(0,-1));
}
function hex(points){
 const h=hull(points);if(h.length<6)return null;
 while(h.length>6){
  let k=0,best=Infinity;
  for(let i=0;i<h.length;i++){let a=h[(i+h.length-1)%h.length],b=h[i],c=h[(i+1)%h.length],n=Math.abs(cross(a,b,c));if(n<best){best=n;k=i}}
  h.splice(k,1);
 }
 const min=h.reduce((best,p,i)=>p[1]<h[best][1]?i:best,0);
 let q=h.slice(min).concat(h.slice(0,min));
 if(q[1][0]<q[5][0])q=[q[0],...q.slice(1).reverse()];
 return q;
}
function components(mask,w,h){
 const visited=new Uint8Array(w*h),queue=new Int32Array(w*h),found=[];
 const dirs=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
 for(let i=0;i<mask.length;i++){
  const kind=mask[i];if(visited[i]||kind===-2)continue;
  let head=0,tail=1;queue[0]=i;visited[i]=1;
  let xmin=w,xmax=0,ymin=h,ymax=0,sx=0,sy=0,ext=dirs.map(()=>[-Infinity,0,0]);
  while(head<tail){
   const j=queue[head++],x=j%w,y=(j/w)|0;
   xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);sx+=x;sy+=y;
   for(let k=0;k<dirs.length;k++){const a=dirs[k][0]*x+dirs[k][1]*y;if(a>ext[k][0])ext[k]=[a,x,y]}
   const add=k=>{if(!visited[k]&&mask[k]===kind){visited[k]=1;queue[tail++]=k}};
   if(x>0)add(j-1);if(x+1<w)add(j+1);if(y>0)add(j-w);if(y+1<h)add(j+w);
  }
  if(tail>=12){let bw=xmax-xmin+1,bh=ymax-ymin+1;found.push({kind,area:tail,bw,bh,fill:tail/(bw*bh),x:sx/tail,y:sy/tail,points:ext.map(a=>a.slice(1))})}
 }
 return found;
}
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],hp=p=>[...p,1],line=(a,b)=>cross3(hp(a),hp(b));
function fromHex(h,expand){
 if(!h)return null;
 const mx=h.reduce((s,p)=>s+p[0],0)/6,my=h.reduce((s,p)=>s+p[1],0)/6;
 const [p0,p3,p6,p5,p4,p1]=h.map(p=>[mx+(p[0]-mx)*expand,my+(p[1]-my)*expand]);
 const vx=cross3(line(p0,p3),line(p4,p5)),vy=cross3(line(p0,p1),line(p6,p5));
 const k=cross3(cross3(hp(p1),vx),cross3(hp(p3),vy));
 const affine=[(p1[0]+p3[0]-p0[0]+p1[0]+p5[0]-p4[0]+p3[0]+p5[0]-p6[0])/3,(p1[1]+p3[1]-p0[1]+p1[1]+p5[1]-p4[1]+p3[1]+p5[1]-p6[1])/3];
 let p2=Math.abs(k[2])>1e-8?[k[0]/k[2],k[1]/k[2]]:affine;
 if(!p2.every(Number.isFinite)||Math.hypot(p2[0]-affine[0],p2[1]-affine[1])>Math.hypot(p6[0]-p1[0],p6[1]-p1[1])*.35)p2=affine;
 return [p0,p1,p2,p3,p4,p5,p6];
}
// Projective mapping of a unit square to arbitrary quadrilateral.
function project(q){
 const [a,b,c,d]=q,dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],den=dx1*dy2-dx2*dy1;
 if(Math.abs(den)<1e-6)return null;
 const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den,A=b[0]-a[0]+g*b[0],B=d[0]-a[0]+h*d[0],D=b[1]-a[1]+g*b[1],E=d[1]-a[1]+h*d[1];
 return (u,v)=>{const k=g*u+h*v+1;return [(A*u+B*v+a[0])/k,(D*u+E*v+a[1])/k]}
}
// Read stickers, not background. A neutral sticker in a shadow is still white.
function stickerColor(r,g,b){
 const m=Math.max(r,g,b),d=m-Math.min(r,g,b),sat=m?d/m:0;
 if(m<27)return -1;
 // Dark blue plastic can lose saturation in a shadow, unlike a neutral
 // white sticker: retain clear blue chroma rather than treating it as white.
 if(sat<.31){
  if(m<=170&&sat>=.16&&b-r>=12&&b-g>=7)return 5;
  return m>=45?0:-1;
 }
 if(m<34)return -1;
 const h=(360+60*(m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4))%360;
 if(h>=330||h<5)return 2;
 if(h<12)return h>=7&&sat>=.77?3:2;
 if(h<39)return 3;
 if(h<88)return 1;
 if(h<175)return 4;
 if(h<285)return 5;
 return -1;
}
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
// Bright glare reduces saturation and can push yellow toward white.
// Retain chromatic highlights, but request review for washed-out pink/red.
function patchColor(r,g,b){
 const m=Math.max(r,g,b);
 if(m>190&&r>g*.72&&g>r+6&&g-b>40&&r-b>20)return 1;
 if(m>220&&r===m&&g>b+10&&r-g>45&&b>110)return 3;
 return stickerColor(r,g,b);
}
function readColors(rgba,w,h,points){
 const raw=[],confidence=[];
 for(const face of faces){
  const H=project(face.map(i=>points[i]));if(!H)throw Error("Ecken liegen zu nah beieinander.");
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){
   const samples=[],votes=Array(6).fill(0);
   // Wide inner patch: avoids rounded sticker corners, and outvotes a centre logo.
   for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
    let [x,y]=H((c+.5+dx*.075)/3,(r+.5+dy*.075)/3);
    x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)continue;
    const i=(y*w+x)*4,rgb=[rgba[i],rgba[i+1],rgba[i+2]];
    samples.push(rgb);const k=patchColor(...rgb);if(k>=0)votes[k]++;
   }
   if(!samples.length){raw.push(-1);confidence.push(0);continue}
   const rgb=[0,1,2].map(k=>median(samples.map(v=>v[k]))),mid=patchColor(...rgb),best=votes.indexOf(Math.max(...votes));
   // Select the median colour unless a better-supported majority disagrees.
   const chosen=mid>=0&&votes[mid]>=votes[best]*.78?mid:votes[best]>0?best:mid;
   const [red,green,blue]=rgb;
   const paleMagenta=chosen===0&&red>175&&red-green>=10&&blue-green>=8;
   const washedWarm=red>230&&blue>110&&red-green>40&&green-blue<28;
   raw.push(chosen);
   confidence.push(chosen<0?0:Math.min(votes[chosen]/49,(paleMagenta||washedWarm) ? .55 : 1));
  }
 }
 return {raw,confidence};
}
function assess(p,mask,w,h){
 if(!p||p.some(q=>!q.every(Number.isFinite)||q[0]<-2||q[0]>w+1||q[1]<-2||q[1]>h+1))return {score:-Infinity};
 const sample=q=>{const x=Math.round(q[0]),y=Math.round(q[1]);return x<0||y<0||x>=w||y>=h?-2:mask[y*w+x]};
 let quality=0,strong=0,gap=0,gaps=0,colors=[];
 for(const f of faces){
  const q=f.map(i=>p[i]);let signs=q.map((a,i)=>cross(a,q[(i+1)%4],q[(i+2)%4]));
  if(!(signs.every(v=>v>12)||signs.every(v=>v< -12)))return {score:-Infinity};
  const H=project(q);if(!H)return {score:-Infinity};
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){
   const votes=[0,0,0,0,0,0];
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const v=sample(H((c+.5+i*.20)/3,(r+.5+j*.20)/3));if(v>=0)votes[v]++
   }
   const best=Math.max(...votes),v=best?votes.indexOf(best):-1;
   colors.push(v);quality+=best/9;strong+=best>=7?1:0;
  }
  for(const k of [1/3,2/3])for(const t of [1/6,.5,5/6])for(const axis of [0,1]){
   const at=u=>sample(axis?H(t,u):H(u,t)),c=at(k),a=at(k-.04),b=at(k+.04);
   gap+=(c===-1?1:a>=0&&b>=0&&a!==b?.8:0);gaps++;
  }
 }
 const ctr=[colors[4],colors[13],colors[22]],centers=ctr.every(v=>v>=0)&&new Set(ctr).size===3&&ctr.every(v=>!ctr.includes(opp[v]));
 return {score:quality/27+.28*gap/gaps+(centers?.12:0),quality:quality/27,strong,boundary:gap/gaps,centers,colors};
}
function detectPass(rgba,w,h,shadow=false){
 if(w<30||h<30)return null;
 const n=w*h,mask=new Int8Array(n);for(let i=0,k=0;i<n;i++,k+=4){
 const r=rgba[k],g=rgba[k+1],b=rgba[k+2],m=Math.max(r,g,b);
 const v=stickerColor(r,g,b);
 mask[i]=shadow&&v>0?v:color(r,g,b);
 if(shadow&&v===0&&m>85)mask[i]=0;
 }
 const cc=components(mask,w,h),cand=[];
 const add=(pts,exp)=>{const p=fromHex(hex(pts),exp);if(p)cand.push(p)};
 for(const c of cc.filter(c=>c.kind===-1&&c.bw>w*.18&&c.bh>h*.18&&c.bw<w*.98&&c.bh<h*.98&&c.area>n*.009&&c.area<n*.65&&c.bw/c.bh>.45&&c.bw/c.bh<2.1).sort((a,b)=>b.area-a.area).slice(0,5))for(const e of [1,1.025,.98])add(c.points,e);
 const stickers=cc.filter(c=>c.kind>=0&&c.area>=n*.00012&&c.area<n*.06&&c.bw>=4&&c.bh>=4&&c.fill>.20&&c.bw/c.bh>.22&&c.bw/c.bh<4.5);
 if(stickers.length>=8){
  const sizes=stickers.map(c=>c.area).sort((a,b)=>a-b),med=sizes[Math.floor(sizes.length*.60)];
  const groups=[stickers.filter(c=>c.area>=med*.20&&c.area<=med*5),stickers.filter(c=>c.area>=med*.45&&c.area<=med*3)];
  const dist=Math.sqrt(med)*4.3;
  let unvisited=new Set(groups[0]);while(unvisited.size){let first=unvisited.values().next().value,cluster=[first];unvisited.delete(first);for(let i=0;i<cluster.length;i++){for(const c of [...unvisited])if(Math.hypot(c.x-cluster[i].x,c.y-cluster[i].y)<dist){unvisited.delete(c);cluster.push(c)}}if(cluster.length>=8)groups.push(cluster)}
  for(const g of groups.filter(g=>g.length>=8).slice(0,6))for(const e of [1.035,1.07,1.105,1.15])add(g.flatMap(c=>c.points),e);
 }
 // Stickerless cubes and near-solved faces can merge into larger
 // colour regions; use those regions as another geometric proposal.
 const regions=cc.filter(c=>c.kind>=0&&c.area>=n*.002&&c.area<n*.42&&c.bw>=8&&c.bh>=8&&c.fill>.20).sort((a,b)=>b.area-a.area);
 if(regions.length>=3){
  for(const size of [3,6,12]){
   const g=regions.slice(0,size);
   if(new Set(g.map(c=>c.kind)).size>=3)for(const e of [1.01,1.045,1.08])add(g.flatMap(c=>c.points),e);
  }
 }
 return refineCandidates(cand,mask,w,h);
}
function refineCandidates(cand,mask,w,h,allowReview=false){
 const ranked=cand.map(p=>({p,...assess(p,mask,w,h)})).sort((a,b)=>b.score-a.score).slice(0,4);
 let best=null;
 for(let r of ranked){
  if(!Number.isFinite(r.score))continue;
  let p=r.p.map(a=>a.slice()),res=r;
  const span=Math.max(...p.map(a=>a[0]))-Math.min(...p.map(a=>a[0]));
  for(const step of [Math.max(1,span*.025),Math.max(1,span*.012),Math.max(.7,span*.005)]){
   for(let pass=0;pass<2;pass++)for(let i=0;i<7;i++)for(let axis=0;axis<2;axis++){
    let old=p[i][axis],qbest=old,rb=res;
    for(const delta of [-step,step]){p[i][axis]=old+delta;let q=assess(p,mask,w,h);if(q.score>rb.score+.0001){rb=q;qbest=p[i][axis]}}
    p[i][axis]=qbest;res=rb;
   }
  }
  if(!best||res.score>best.score)best={points:p,...res};
 }
 const solid=best&&[0,9,18].every(i=>best.colors.slice(i,i+9).every(c=>c===best.colors[i]&&c>=0));
 if(!best)return null;
 if(!best.centers||best.quality<.86||best.strong<24||best.boundary<.19&&!(solid&&best.quality>.97)){
  // A plausible lattice with a few unreadable cells is useful as an
  // editable draft. Never pass this reduced threshold as automatic proof.
  if(allowReview&&best.strong>=17&&best.quality>=.74&&best.boundary>=.25&&
     best.colors.filter((v,i)=>i%9===4&&v>=0).length>=2)return {...best,review:true};
  return null;
 }
 return best;
}
// Stickerless cubes have large connected blocks of strongly saturated
// plastic. Segment the whole coloured object instead of grouping stickers
// with unrelated skin/background pixels. Multiple thresholds handle shadows.
function silhouettePass(rgba,w,h){
 const n=w*h,mask=new Int8Array(n),saturation=new Float32Array(n),chroma=new Float32Array(n);
 for(let i=0,k=0;i<n;i++,k+=4){
  const r=rgba[k],g=rgba[k+1],b=rgba[k+2],m=Math.max(r,g,b),delta=m-Math.min(r,g,b);
  saturation[i]=m&&m>42?delta/m:0;chroma[i]=delta;
  const v=stickerColor(r,g,b);mask[i]=v>=0?v:m<80?-1:-2;
 }
 // A hand in coloured light can have high relative saturation. Also
 // segment by absolute colour contrast, scaled to the photo's exposure.
 const hist=new Uint32Array(256);
 for(let i=0;i<n;i++)hist[chroma[i]]++;
 let peak=255,area=0;
 while(peak>0&&(area+=hist[peak])<n*.025)peak--;
 const cand=[],seen=new Set();
 function propose(minSat,minChroma){
  const vivid=new Int8Array(n).fill(-2);
  for(let i=0;i<n;i++)if(saturation[i]>=minSat&&chroma[i]>minChroma&&mask[i]>0)vivid[i]=1;
  const regions=components(vivid,w,h).filter(c=>c.area>n*.018&&c.area<n*.72&&c.bw>w*.18&&c.bh>h*.17&&c.bw/c.bh>.45&&c.bw/c.bh<2.1).sort((a,b)=>b.area-a.area);
  for(const c of regions.slice(0,3)){
   const h6=hex(c.points);if(!h6)continue;
   const key=h6.flat().join(",");if(seen.has(key))continue;seen.add(key);
   for(const e of [1,1.025,1.05,1.075]){const p=fromHex(h6,e);if(p)cand.push(p)}
  }
 }
 for(const factor of [.20,.22,.23,.24,.25,.26,.28,.30,.34])propose(.16,Math.max(20,peak*factor));
 for(const threshold of [.48,.54,.57,.60,.63,.66])propose(threshold,34);
 return refineCandidates(cand,mask,w,h,true);
}
// A foreshortened top often disappears from saturation-only masks.
// Include bright highlights and smooth small holes before estimating the rim.
function brightRim(rgba,w,h){
 const n=w*h,mask=new Int8Array(n),contrast=new Uint8Array(n),bright=new Uint8Array(n);
 const candidates=[],hist=new Uint32Array(256);
 for(let i=0,k=0;i<n;i++,k+=4){
  const r=rgba[k],g=rgba[k+1],b=rgba[k+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
  mask[i]=patchColor(r,g,b);
  contrast[i]=d>hi*.52&&mask[i]>0?d:0;hist[d]++;
  bright[i]=hi>193&&lo>75?1:0;
 }
 let peak=255,area=0;
 while(peak>0&&(area+=hist[peak])<n*.025)peak--;
 if(peak<42)return null;
 const sum=new Int32Array(n),binary=new Int8Array(n),seen=new Set();
 for(const ratio of [.27,.30,.32,.34,.36,.38,.4,.44]){
  const threshold=Math.max(32,peak*ratio);
  // A 5x5 majority filter joins thin gaps without joining the hand.
  binary.fill(-2);
  for(let y=0;y<h;y++){
   let row=0;
   for(let x=0,i=y*w;x<w;x++,i++){
    row+=bright[i]||contrast[i]>threshold?1:0;
    sum[i]=row+(y?sum[i-w]:0);
    if(x>=5&&y>=5&&sum[i]-sum[i-5]-sum[i-5*w]+sum[i-5*w-5]>=14)binary[i-2*w-2]=1;
   }
  }
  for(const region of components(binary,w,h).filter(c=>c.area>n*.05&&c.area<n*.75&&c.bw>w*.2&&c.bh>h*.2&&c.fill>.4)){
   const rim=hex(region.points);if(!rim)continue;
   const key=rim.flat().join(",");if(seen.has(key))continue;seen.add(key);
   for(const e of [1,1.025,1.05]){
    const p=fromHex(rim,e);if(!p)continue;
    const span=p[3][0]-p[1][0],rise=p[2][1]-p[0][1];
    if(rise>span*.12&&rise<span*.48&&p[5][1]-p[2][1]>span*.32)candidates.push(p);
   }
  }
 }
 return refineCandidates(candidates,mask,w,h,true);
}
// Recognize our own seven-point overlay too, e.g. when a user imports a
// screenshot of an earlier scan. Require seven small, similarly sized
// teal discs arranged as the actual cube vertices; never infer colours from
// the marks themselves.
function markedView(rgba,w,h){
 const mask=new Int8Array(w*h).fill(-2);
 for(let i=0,k=0;i<mask.length;i++,k+=4){
  const r=rgba[k],g=rgba[k+1],b=rgba[k+2];
  if(r<65&&g>72&&g<136&&b>46&&b<112&&g-b>8&&g-b<47&&b-r>15)mask[i]=1;
 }
 const dots=components(mask,w,h).filter(c=>c.area<=w*h*.003&&c.bw/c.bh>.6&&c.bw/c.bh<1.6&&c.fill>.3);
 if(dots.length!==7||Math.max(...dots.map(c=>c.area))>2.2*Math.min(...dots.map(c=>c.area)))return null;
 const sorted=dots.map(c=>[c.x,c.y]).sort((a,b)=>a[1]-b[1]);
 const [p0,a,b,p2,c,d,p5]=sorted;
 const [p1,p3]=[a,b].sort((a,b)=>a[0]-b[0]),[p4,p6]=[c,d].sort((a,b)=>a[0]-b[0]);
 const p=[p0,p1,p2,p3,p4,p5,p6],span=p3[0]-p1[0];
 if(span<w*.20||p2[0]<=p1[0]||p2[0]>=p3[0]||p0[0]<=p1[0]||p0[0]>=p3[0]||p5[0]<=p4[0]||p5[0]>=p6[0]||p6[0]-p4[0]<span*.45)return null;
 if(faces.some(f=>{let q=f.map(i=>p[i]),v=q.map((a,i)=>cross(a,q[(i+1)%4],q[(i+2)%4]));return !(v.every(n=>n>12)||v.every(n=>n< -12))}))return null;
 const {raw,confidence}=readColors(rgba,w,h,p),ctr=[raw[4],raw[13],raw[22]],quality=confidence.reduce((a,b)=>a+b,0)/27,strong=confidence.filter(v=>v>=.68).length;
 if(ctr.some(x=>x<0||ctr.includes(opp[x]))||new Set(ctr).size!==3||quality<.86||strong<24)return null;
 return {points:p,colors:raw,quality,strong,centers:true,boundary:1,score:quality,marked:true};
}
function detect(rgba,w,h){
 const marked=markedView(rgba,w,h);
 const shallow=p=>p&&p.points[2][1]-p.points[0][1]<(p.points[3][0]-p.points[1][0])*.42;
 if(marked&&!shallow(marked))return marked;
 const standard=marked||detectPass(rgba,w,h);
 if(standard&&!shallow(standard))return standard;
 const outline=standard?null:silhouettePass(rgba,w,h);
 if(outline&&!outline.review&&!shallow(outline)&&outline.quality>=.975)return outline;
 const rim=brightRim(rgba,w,h);
 if(rim&&!rim.review&&rim.quality>.91&&(!outline||outline.review||rim.quality>=outline.quality-.01))return rim;
 if(standard)return standard;
 if(outline&&!outline.review)return outline;
 return detectPass(rgba,w,h,true)||rim||outline;
}
root.CubeVision={detect,color,project,readColors,stickerColor};
})(typeof self!=="undefined"?self:globalThis);
