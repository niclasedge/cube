"use strict";
// One side seen straight on, the touching row of each neighbour folded out as
// a narrow strip. Indices are local to the given view, as in Tutor.frame.
const Flat=(()=>{
 const S=C.stickers,ink="#172933",grey="#8d989b",A=54,Z=186,W=(Z-A)/3,D=25,T=13;
 const key=(p,n)=>p.map(x=>x||0)+"|"+n.map(x=>x||0),at=new Map(S.map((s,i)=>[key(s.p,s.n),i]));
 const axes=f=>[1,3].map(d=>S[f*9+d].p.map((x,k)=>x-S[f*9].p[k]));
 const dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0),neg=a=>a.map(x=>-x),opposite=f=>(f+3)%6;
 // Strips in the order above, below, left, right of the picture.
 const sides=f=>{const [u,v]=axes(f);return [["Oben im Bild",neg(v),k=>k,([a,d])=>[a,A-d*D]],["Unten im Bild",v,k=>6+k,([a,d])=>[a,Z+d*D]],["Links im Bild",neg(u),k=>k*3,([a,d])=>[A-d*D,a]],["Rechts im Bild",u,k=>k*3+2,([a,d])=>[Z+d*D,a]]]};
 const layout=Array.from({length:6},(_,f)=>{
  const cells=Array.from({length:9},(_,i)=>{const x=A+i%3*W,y=A+Math.floor(i/3)*W,g=4;return {i:f*9+i,q:[[x+g,y+g],[x+W-g,y+g],[x+W-g,y+W-g],[x+g,y+W-g]]}});
  const line=(k,t)=>{const a=A+k*W,b=A+T+k*(Z-A-2*T)/3;return a+(b-a)*t};
  for(const [,n,cell,place] of sides(f))for(let k=0;k<3;k++)
   cells.push({i:at.get(key(S[f*9+cell(k)].p,n)),q:[[line(k,.14)+3,.14],[line(k+1,.14)-3,.14],[line(k+1,1)-3,1],[line(k,1)+3,1]].map(place)});
  return cells;
 });
 // Picture position of a point on the surface. Neighbour stickers lean outwards
 // with their depth, so a swipe over an edge keeps its direction.
 function project(c,f=0){
  const [u,v]=axes(f),depth=1.5-dot(c,S[f*9+4].n);
  return [u,v].map(a=>dot(c,a)).map(x=>A+(x+1.5)*W+x/1.5*depth*D);
 }
 const pts=q=>q.map(p=>p.map(x=>x.toFixed(1)).join(",")).join(" ");
 const poly=(q,fill,attrs="",line=fill,width=4)=>'<polygon points="'+pts(q)+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+width+'" stroke-linejoin="round" '+attrs+'/>';
 // Straight arrow from a to b; two heads stand for a half turn.
 function arrow(a,b,twice=false){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;
  const head=s=>poly([[b[0]-s*x,b[1]-s*y],[b[0]-(s+15)*x-9*y,b[1]-(s+15)*y+9*x],[b[0]-(s+15)*x+9*y,b[1]-(s+15)*y-9*x]],ink,"","#fff",2);
  const shaft=(c,w)=>'<path d="M'+pts([a])+'L'+pts([[b[0]-12*x,b[1]-12*y]])+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
  return '<g pointer-events="none">'+shaft("#fff",10)+shaft(ink,5.5)+(twice?head(13):"")+head(0)+'</g>';
 }
 // Piece swaps between cells of the shown side; a pair gets one line with two heads.
 const middle=k=>[A+(k%3+.5)*W,A+(Math.floor(k/3)+.5)*W];
 function links(pairs){
  return pairs.filter(([a,b])=>a<b||!pairs.some(([c,d])=>c===b&&d===a)).map(([a,b])=>{
   const from=middle(a),to=middle(b),both=pairs.some(([c,d])=>c===b&&d===a);
   return arrow(from,to)+(both?arrow([0,1].map(k=>(from[k]+to[k])/2),from):"");
  }).join("");
 }
 // Row of the front side that travels with a neighbouring layer, in turn direction.
 function track(f,m){
  const turned=C.FACE.indexOf(m[0]),side=sides(f).find(([,n])=>dot(n,S[turned*9+4].n)===1);
  if(!side)return null;
  const mid=S[f*9+side[2](1)],from=mid.p.map((x,k)=>x+mid.n[k]/2),to=Tutor.rotate(from,m,.05),[u,v]=axes(f);
  const d=[u,v].map(a=>Math.sign(Math.round(1e3*dot(to.map((x,k)=>x-from[k]),a))));
  const c=[dot(mid.p,u),dot(mid.p,v)].map(x=>A+(x+1.5)*W);
  return [-1,1].map(s=>c.map((x,k)=>x+s*d[k]*W*1.25));
 }
 function draw(arr,f,opt={}){
  let out='<polygon points="76,22 164,22 198,54 218,76 218,164 198,186 164,218 76,218 42,186 22,164 22,76 42,54" fill="'+ink+'" stroke="'+ink+'" stroke-width="10" stroke-linejoin="round"/>',over="";
  for(const {i,q} of layout[f]){
   const color=opt.show&&!opt.show(i)?grey:col(arr[i]);
   out+=poly(q,color,opt.pick?'data-pick="'+opt.pick[i]+'" tabindex="0" role="button" aria-label="'+name(arr[i])+(Math.floor(i/9)===f?", Fläche":", Kante")+'"':opt.swipe?'data-i="'+i+'"':"");
   if(opt.mark?.includes(i)){const [x,y]=[0,1].map(k=>q.reduce((s,p)=>s+p[k],0)/4);over+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="#132c35" stroke="#fff" stroke-width="2" pointer-events="none"/>'}
  }
  if(opt.links)over+=links(opt.links);
  if(opt.move){
   if(C.FACE.indexOf(opt.move[0])===f)over+='<g pointer-events="none">'+faceArrow([[A,A],[Z,A],[Z,Z],[A,Z]],opt.move)+'</g>';
   else{const t=track(f,opt.move);if(t)over+=arrow(...t,opt.move.endsWith("2"))}
  }
  return '<svg viewBox="14 14 212 212" role="'+(opt.pick?"group":"img")+'" aria-label="'+(opt.label||"Seite flach, Nachbarseiten als Streifen")+'" xmlns="http://www.w3.org/2000/svg">'+out+over+'</svg>';
 }
 const hides=(f,m)=>C.FACE.indexOf(m[0])===opposite(f);
 function side(f,m){
  const t=C.FACE.indexOf(m[0]);
  return t===f?"Diese Fläche":t===opposite(f)?"Rückseite verdeckt":sides(f).find(([,n])=>dot(n,S[t*9+4].n)===1)[0];
 }
 return {draw,project,arrow,track,side,hides,cells:f=>layout[f].map(c=>c.i),face:0};
})();
