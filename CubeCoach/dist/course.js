"use strict";
// Courses: case data and rules, no DOM. Cases use the solver's fixed frame:
// yellow on top, green in front, orange right. Every sequence starts from the
// state it solves, so start() is the inverse sequence on a solved cube.
const Course=(()=>{
 const S=C.stickers,DIRS=["","U","U2","U'"];
 const list=[{
  id:"gelb-oben",title:"Gelb nach oben",
  intro:"Die unteren zwei Reihen stimmen schon. Du bringst Gelb nach oben: erst das Kreuz, dann die Ecken.",
  groups:[
   {title:"1 · Gelbes Kreuz",goal:"cross",done:"Das gelbe Kreuz steht.",cases:[
    {id:"linie",name:"Linie",seq:"F R U R' U' F'",tip:"Gelb bildet eine Linie mit der Mitte. Halte sie waagerecht, von links nach rechts."},
    {id:"winkel",name:"Winkel",seq:"F R U R' U' R U R' U' F'",tip:"Zwei gelbe Kanten bilden mit der Mitte einen Winkel. Halte ihn hinten und links."},
    {id:"punkt",name:"Punkt",seq:"F R U R' U' F' U2 F R U R' U' R U R' U' F'",tip:"Keine Kante ist gelb. Erst die Folge der Linie, dann oben halb drehen, dann die Folge des Winkels."}]},
   {title:"2 · Gelbe Ecken",goal:"top",done:"Oben ist alles gelb.",cases:[
    {id:"sune",name:"Sune",seq:"R U R' U R U2 R'",tip:"Nur eine Ecke ist gelb. Halte sie vorne links. Rechts daneben zeigt Gelb nach vorne."},
    {id:"anti-sune",name:"Anti-Sune",seq:"R U2 R' U' R U' R'",tip:"Nur eine Ecke ist gelb. Halte sie hinten rechts. Vorne rechts zeigt Gelb nach rechts."},
    {id:"chamaeleon",name:"Chamäleon",seq:"L F R' F' L' F R F'",tip:"Zwei gelbe Ecken liegen rechts. Links zeigt Gelb nach vorne und nach hinten."},
    {id:"scheinwerfer",name:"Scheinwerfer",seq:"R2 D R' U2 R D' R' U2 R'",tip:"Zwei gelbe Ecken liegen hinten. Die anderen beiden leuchten wie Scheinwerfer nach vorne."},
    {id:"fliege",name:"Fliege",seq:"F' L F R' F' L' F R",tip:"Zwei gelbe Ecken liegen schräg gegenüber. Vorne rechts zeigt Gelb nach vorne."},
    {id:"doppel-sune",name:"Doppel-Sune",seq:"R U R' U R U' R' U R U2 R'",tip:"Keine Ecke ist gelb. Links und rechts leuchten je zwei Scheinwerfer."},
    {id:"pi",name:"Pi",seq:"R U2 R2 U' R2 U' R2 U2 R",tip:"Keine Ecke ist gelb. Nur links leuchten zwei Scheinwerfer."}]}]
 }];
 const split=s=>s.split(" "),back=m=>m.endsWith("2")?m:m.endsWith("'")?m[0]:m+"'";
 const cases=course=>course.groups.flatMap(g=>g.cases.map(c=>({...c,goal:g.goal,done:g.done})));
 // turned: quarter turns of the top layer before the learner sees the case.
 function start(item,turned=0){
  const s=C.run(C.solved,split(item.seq).reverse().map(back));
  return turned?C.apply(s,DIRS[turned]):s;
 }
 const moves=(item,turned=0)=>[...(turned?[back(DIRS[turned])]:[]),...split(item.seq)];
 const below=S.map((s,i)=>i).filter(i=>S[i].p[1]<1);
 const ringed=[1,3,5,7];
 function solved(state,goal){
  return below.every(i=>state[i]===C.solved[i])&&(goal==="cross"?ringed:[0,1,2,...ringed.slice(1),6,8]).every(i=>state[i]===0);
 }
 // A half turn may be entered as two equal quarter turns, in either direction.
 // Returns null for a wrong turn, otherwise the open half and whether the move is complete.
 function enter(expected,half,turn){
  if(!expected||turn[0]!==expected[0])return null;
  if(!expected.endsWith("2"))return turn===expected?{half:null,complete:true}:null;
  if(turn.endsWith("2"))return half?null:{half:null,complete:true};
  return half?(turn===half?{half:null,complete:true}:{half:null,complete:false}):{half:turn,complete:false};
 }
 // Which outer layer follows a swipe (dx,dy in picture coordinates) on sticker i?
 function swipe(i,dx,dy,project){
  const {p,n,f}=S[i],c=p.map((x,k)=>x+n[k]/2),from=project(c),l=Math.hypot(dx,dy);
  let best=null,score=.72;
  for(const face of C.FACE)for(const m of [face,face+"'"]){
   if(C.FACE.indexOf(face)===f||!Tutor.moving(p,m))continue;
   const to=project(Tutor.rotate(c,m,.05)),x=to[0]-from[0],y=to[1]-from[1],match=(x*dx+y*dy)/(Math.hypot(x,y)*l);
   if(match>score){score=match;best=m}
  }
  return best;
 }
 return {list,cases,start,moves,solved,enter,swipe,back};
})();
