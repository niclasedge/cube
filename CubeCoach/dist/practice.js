"use strict";
// Practice page: a virtual cube the learner turns by swiping or with buttons.
(()=>{
 const by=id=>document.getElementById(id),KEY="cube-coach-courses-v1";
 const WORDS={R:"rechte Seite",L:"linke Seite",U:"obere Schicht",D:"untere Schicht",F:"vordere Seite",B:"hintere Seite"};
 const spoken=m=>WORDS[m[0]]+" "+(m.endsWith("2")?"halb drehen":m.endsWith("'")?"gegen den Uhrzeigersinn":"im Uhrzeigersinn");
 const colors=s=>s.map(v=>DEMO[v]),scrollHome=()=>{document.querySelector("main").scrollTop=0};
 const done=new Map(Course.list.map(c=>[c.id,new Set()]));
 try{
  const d=JSON.parse(localStorage.getItem(KEY));
  for(const c of Course.list)if(Array.isArray(d?.[c.id]))done.set(c.id,new Set(d[c.id].filter(id=>Course.cases(c).some(x=>x.id===id))));
 }catch(e){}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries([...done].map(([id,set])=>[id,[...set]]))))}catch(e){}};
 const openCourse=()=>Course.list.find(c=>done.get(c.id).size<Course.cases(c).length);
 let course,items,learned;
 const select=c=>{course=c;items=Course.cases(c);learned=done.get(c.id)};
 select(openCourse()||Course.list[0]);
 let item=null,turned=0,mixed=false,kind="guided",look="3d",state=null,list=[],pos=0,half=null,trail=[],finished=false,raf=0;

 function card(c){
  const s=Course.start(c);
  return Flat.draw(colors(s),0,{show:i=>Course.shown(c.goal,s[i],i),links:Course.swaps(s,c.goal),label:""});
 }
 function renderHome(){
  by("courseIntro").textContent=course.intro;
  by("coursePick").innerHTML=Course.list.map(c=>'<button type="button" data-course="'+c.id+'" aria-pressed="'+(c===course)+'"'+(c===course?' class="active"':'')+'>'+c.title+'</button>').join("");
  by("coursePick").querySelectorAll("button").forEach(b=>b.onclick=()=>{select(Course.list.find(c=>c.id===b.dataset.course));renderHome();by("coursePick").querySelector(".active").focus({preventScroll:true})});
  by("courseCount").textContent=learned.size+" / "+items.length+" geschafft";
  const later=openCourse();
  by("courseNext").textContent=!learned.size?"Kurs starten":learned.size<items.length?"Weiter: "+items.find(c=>!learned.has(c.id)).name:later?"Nächster Kurs":"Von vorne üben";
  by("courseGroups").innerHTML=course.groups.map(g=>'<h3>'+g.title+'</h3><div class="case-grid">'+g.cases.map(c=>items.find(x=>x.id===c.id)).map(c=>'<button type="button" class="case-card'+(learned.has(c.id)?' learned':'')+'" data-case="'+c.id+'">'+card(c).replace('role="img" aria-label=""','aria-hidden="true"')+'<span>'+c.name+(learned.has(c.id)?' <b>✓<span class="sr-only"> geschafft</span></b>':'')+'</span></button>').join("")+'</div>').join("");
  by("courseGroups").querySelectorAll("[data-case]").forEach(b=>b.onclick=()=>open(items.find(c=>c.id===b.dataset.case)));
 }
 function home(){
  stop();const last=item;item=null;by("practice").hidden=true;by("courseHome").hidden=false;window.mobileTitleRow();renderHome();scrollHome();
  (by("courseGroups").querySelector('[data-case="'+last?.id+'"]')||by("courseTitle")).focus({preventScroll:true});
 }
 function open(next,mix=false){
  item=next;mixed=mix;turned=mix?Math.floor(Math.random()*4):0;kind=mix?"solo":"guided";
  by("courseHome").hidden=true;by("practice").hidden=false;window.mobileTitleRow();reset();scrollHome();
  by("practiceTitle").focus({preventScroll:true});
 }
 function shuffle(){const rest=items.filter(c=>c.id!==item?.id);open(rest[Math.floor(Math.random()*rest.length)],true)}
 function reset(){stop();state=Course.start(item,turned);list=Course.moves(item,turned);pos=0;half=null;trail=[];finished=false;render();say()}

 // The turn that is still missing: for half turns this may be the second quarter.
 const expected=()=>kind==="guided"&&!finished?half||list[pos]:null;
 function say(text){
  const m=expected();
  by("practiceSay").textContent=text||(finished?"✓ "+item.done+(mixed?" Das war: "+item.name+".":""):
   m?(half?"Noch einmal: ":"Jetzt: ")+spoken(m)+".":"Wische über den Würfel oder nutze die Tasten.");
  by("practiceSay").classList.toggle("good",finished);
 }
 // Turned layers on hidden sides get an arrow on the row that stays visible.
 function hiddenArrow(m){
  const t=C.FACE.indexOf(m[0]);if(visibleFaces.includes(t))return "";
  const on=m[0]==="B"?0:2,row=[1,3,5,7].map(i=>on*9+i).find(i=>Tutor.moving(C.stickers[i].p,m)),{p,n}=C.stickers[row],c=p.map((x,k)=>x+n[k]/2);
  const d=Tutor.rotate(c,m,.05).map((x,k)=>Math.sign(Math.round(1e3*(x-c[k])))*(n[k]?0:1));
  return Flat.arrow(...[-1,1].map(s=>Tutor.project(c.map((x,k)=>x+s*d[k]*1.25))),m.endsWith("2"));
 }
 function drawCube(arr=colors(state),m=expected(),t=0){
  const label="Würfel zum Drehen, Fall "+(mixed&&kind==="solo"&&!finished?"unbekannt":item.name);
  by("practiceCube").innerHTML=look==="flat"?Flat.draw(arr,0,{swipe:true,move:m,label}):
   Tutor.frame(arr,m,t,{swipe:true,label}).replace("</svg>",(m&&!t?hiddenArrow(m):"")+"</svg>");
 }
 function render(){
  const focused=document.activeElement;
  by("practiceTitle").textContent=mixed&&kind==="solo"&&!finished?"Welcher Fall?":item.name;
  by("practiceCount").textContent=mixed?"Gemischt":items.findIndex(c=>c.id===item.id)+1+" / "+items.length;
  const unknown=mixed&&kind==="solo"&&!finished;
  by("practiceTip").textContent=unknown?"Drehe zuerst die obere Schicht, bis du den Fall erkennst.":item.tip;
  document.querySelectorAll("[data-practice-mode]").forEach(b=>{const on=b.dataset.practiceMode===kind;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  document.querySelectorAll("[data-practice-view]").forEach(b=>{const on=b.dataset.practiceView===look;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  by("practiceSeq").innerHTML=kind==="guided"?list.map((m,i)=>'<span class="'+(i<pos?"past":i===pos&&!finished?"now":"")+'">'+notation(m)+'</span>').join(""):'<em>'+trail.length+(trail.length===1?" Zug":" Züge")+'</em>';
  const next=expected(),hot=next&&(next.endsWith("2")?[next[0],next[0]+"'"]:[next]);
  by("practicePad").querySelectorAll("button").forEach(b=>{b.classList.toggle("next",!!hot?.includes(b.dataset.turn));b.disabled=finished});
  by("practiceUndo").disabled=!trail.length;by("practiceReset").disabled=!trail.length;
  by("practiceMain").textContent=!finished?(kind==="guided"?"Zug zeigen ▶":mixed?"Lösung zeigen":"Anleitung"):kind==="guided"&&!mixed?"Jetzt ohne Hilfe":"Nächster Fall";
  // A button that just became unavailable must not swallow the keyboard focus.
  if(focused?.disabled)by("practiceMain").focus({preventScroll:true});
  drawCube();
 }
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
 // State changes at once; only the picture catches up. A new turn may interrupt it.
 function animate(before,m){
  stop();
  if(look==="flat"||matchMedia("(prefers-reduced-motion: reduce)").matches){drawCube();return}
  const arr=colors(before),time=m.endsWith("2")?420:260;let from;
  const tick=now=>{from??=now;const t=Math.min(1,(now-from)/time);if(t<1){drawCube(arr,m,t*t*(3-2*t)||.001);raf=requestAnimationFrame(tick)}else{raf=0;drawCube()}};
  raf=requestAnimationFrame(tick);
 }
 function turn(m){
  if(!item||finished)return;
  if(kind==="guided"){
   const step=Course.enter(list[pos],half,m);
   if(!step){stop();drawCube();say("Das war "+notation(m)+". Gesucht: "+spoken(expected())+".");return}
   trail.push({state,pos,half,m});half=step.half;if(step.complete)pos++;
  }else trail.push({state,pos,half,m});
  const before=state;state=C.apply(state,m);
  if(Course.solved(state,item.goal)&&(kind==="solo"||pos===list.length)){
   finished=true;half=null;
   if(kind==="solo"){learned.add(item.id);save()}
  }
  render();say(!finished&&kind==="solo"&&Course.almost(state,item.goal)?"Fast fertig: Drehe noch die obere Schicht.":"");animate(before,m);
 }
 function undo(){
  if(!trail.length)return;
  const last=trail.pop(),before=state;({state,pos,half}=last);finished=false;render();say();animate(before,Course.back(last.m));
 }
 function choose(next){if(next===kind&&!finished)return;kind=next;reset()}
 by("practiceMain").onclick=()=>{
  if(!finished){if(kind==="guided")turn(expected());else choose("guided");return}
  if(mixed){shuffle();return}
  if(kind==="guided"){choose("solo");return}
  const i=items.findIndex(c=>c.id===item.id),later=[...items.slice(i+1),...items.slice(0,i)];
  const next=later.find(c=>!learned.has(c.id));
  if(next)open(next);else home();
 };
 by("practiceUndo").onclick=undo;by("practiceReset").onclick=reset;by("practiceBack").onclick=home;
 by("courseNext").onclick=()=>{
  const next=items.find(c=>!learned.has(c.id)),other=openCourse();
  if(!next&&other){select(other);renderHome();scrollHome()}else open(next||items[0]);
 };by("courseMixed").onclick=shuffle;
 document.querySelectorAll("[data-practice-mode]").forEach(b=>b.onclick=()=>choose(b.dataset.practiceMode));
 document.querySelectorAll("[data-practice-view]").forEach(b=>b.onclick=()=>{look=b.dataset.practiceView;stop();render()});
 by("practicePad").innerHTML=["","'"].map(s=>[..."RUFLDB"].map(f=>'<button type="button" data-turn="'+f+s+'" aria-label="'+notation(f+s)+", "+spoken(f+s)+'"><i style="background:'+col(DEMO[C.FACE.indexOf(f)])+'"></i>'+notation(f+s)+'</button>').join("")).join("");
 by("practicePad").querySelectorAll("button").forEach(b=>b.onclick=()=>turn(b.dataset.turn));

 // Swipes: the container keeps the pointer, because every frame replaces the SVG.
 const box=by("practiceCube");let grip=null;
 box.addEventListener("pointerdown",e=>{
  const hit=e.target.closest?.("[data-i]");
  if(e.button!==0||!hit||finished)return;
  grip={id:e.pointerId,i:+hit.dataset.i,x:e.clientX,y:e.clientY};box.setPointerCapture(e.pointerId);
 });
 box.addEventListener("pointermove",e=>{
  if(!grip||e.pointerId!==grip.id)return;
  const dx=e.clientX-grip.x,dy=e.clientY-grip.y;if(Math.hypot(dx,dy)<22)return;
  const m=look==="flat"?Course.swipe(grip.i,dx,dy,Flat.project):Course.swipe(grip.i,dx,dy,Tutor.project);
  grip=null;
  if(m)turn(m);else say("Wische am Rand einer Seite entlang, in Richtung der Schicht.");
 });
 box.addEventListener("lostpointercapture",()=>{grip=null});
 // Letter keys work while the focus is inside the practice area.
 by("practice").addEventListener("keydown",e=>{
  const f=e.key.toUpperCase();
  if(e.ctrlKey||e.metaKey||e.altKey||f.length!==1||!C.FACE.includes(f))return;
  e.preventDefault();turn(f+(e.shiftKey?"'":""));
 });
 renderHome();
})();
