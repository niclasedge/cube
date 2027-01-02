"use strict";
// Courses and practice page: a virtual cube the learner turns by swiping or
// with buttons. Stickers are tracked one by one, so pieces can be followed.
(()=>{
 const by=id=>document.getElementById(id),KEY="cube-coach-courses-v1",ALL=[...Levels.list,...Course.list];
 const WORDS={R:"rechte Seite",L:"linke Seite",U:"obere Schicht",D:"untere Schicht",F:"vordere Seite",B:"hintere Seite"};
 // "Right" and "front" only fit how the cube is held; otherwise name the centre.
 const spoken=m=>(Spin.isHome(view)?WORDS[m[0]]:name(DEMO[Math.floor(state[C.FACE.indexOf(m[0])*9+4]/9)]))+" "+(m.endsWith("2")?"halb drehen":m.endsWith("'")?"gegen den Uhrzeigersinn":"im Uhrzeigersinn");
 const colors=ids=>ids.map(v=>DEMO[Math.floor(v/9)]),scrollHome=()=>{document.querySelector("main").scrollTop=0};
 const done=new Map(ALL.map(c=>[c.id,new Set()]));
 try{
  const d=JSON.parse(localStorage.getItem(KEY));
  for(const c of ALL)if(Array.isArray(d?.[c.id]))done.set(c.id,new Set(d[c.id].filter(id=>Course.cases(c).some(x=>x.id===id))));
 }catch(e){}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries([...done].map(([id,set])=>[id,[...set]]))))}catch(e){}};
 const isDone=c=>done.get(c.id).size>=Course.cases(c).length,openCourse=()=>ALL.find(c=>!isDone(c));
 let course,items,learned;
 const select=c=>{course=c;items=Course.cases(c);learned=done.get(c.id)};
 select(openCourse()||ALL[0]);
 // hold: how the cube is held, and what the letters refer to. view: a look
 // from elsewhere that leaves the letters alone. spin: the angle still to go.
 let item=null,turned=0,mixed=false,kind="guided",look="3d",state=null,hold=Spin.home,view=Spin.home,spin=null;
 let origin=null,blocks=[],steps=[],pos=0,half=null,trail=[],finished=false,raf=0,playing=0,rolling=null;
 const cube=(ids=state,h=hold)=>{const c=[];h.forEach((x,i)=>{c[x]=ids[i]});return c};
 const block=()=>blocks[Math.min(steps[pos]?.k??blocks.length-1,blocks.length-1)];
 const reached=()=>item.blocks||item.free?Levels.reached(cube(),item.stage):Course.solved(cube().map(v=>C.solved[v]),item.goal);
 const almost=()=>item.blocks||item.free?Levels.almost(cube(),item.stage):Course.almost(cube().map(v=>C.solved[v]),item.goal);

 const plain=svg=>svg.replace(/role="img" aria-label="[^"]*"/,'aria-hidden="true"');
 function card(c){
  if(c.free)return plain(Tutor.frame(colors(Spin.colors(C.run(Spin.home,["R","U'","F2","L","D","B'","U"]),c.hold)),null,0,{still:true}));
  if(c.blocks){
   const s=Spin.colors(Levels.plan(c).start,c.hold),show=i=>Levels.shown(c.show,s[i]);
   return plain(c.flat?Flat.draw(colors(s),0,{show}):Tutor.frame(colors(s),null,0,{still:true,show}));
  }
  const s=Course.start(c);
  return plain(Flat.draw(s.map(v=>DEMO[v]),0,{show:i=>Course.shown(c.goal,s[i],i),links:Course.swaps(s,c.goal)}));
 }
 function picture(c){
  if(!c.level)return card(Course.cases(c)[0]);
  if(c.level===1||c.free)return card(Course.cases(c)[0]);
  return plain(Tutor.frame(colors(c.hold),null,0,{still:true,show:i=>Levels.shown(c.stage,c.hold[i])}));
 }
 const screen=id=>{for(const x of ["courseList","courseHome","practice"])by(x).hidden=x!==id;window.mobileTitleRow();scrollHome()};
 function renderList(){
  const next=openCourse(),row=c=>{
   const n=done.get(c.id).size,all=Course.cases(c).length;
   return '<li><button type="button" class="level-row'+(isDone(c)?" learned":"")+(c===next?" next":"")+'" data-course="'+c.id+'">'+picture(c)+'<span><small>'+(c.level?"Level "+c.level:"Zusatzkurs")+'</small><strong>'+c.title+'</strong></span><em>'+(isDone(c)?"✓":n+" / "+all)+'</em></button></li>';
  };
  by("listCount").textContent=Levels.list.filter(isDone).length+" / "+Levels.list.length+" Level";
  by("listNext").textContent=!next?"Alles geschafft ✓":(ALL.some(c=>done.get(c.id).size)?"Weiter: ":"Start: ")+(next.level?"Level "+next.level+" · ":"")+next.title;
  by("listNext").onclick=()=>enter(next||Levels.list.at(-1));
  by("listRows").innerHTML='<h3>Schritt für Schritt wie im Video</h3><ol>'+Levels.list.map(row).join("")+'</ol><h3>Danach: schneller werden</h3><ol>'+Course.list.map(row).join("")+'</ol>';
  by("listRows").querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>enter(ALL.find(c=>c.id===b.dataset.course)));
 }
 function overview(){const last=course.id;renderList();screen("courseList");by("listRows").querySelector('[data-course="'+last+'"]').focus({preventScroll:true})}
 function enter(c){select(c);renderHome();screen("courseHome");by("courseTitle").focus({preventScroll:true})}
 function renderHome(){
  by("courseTitle").textContent=(course.level?course.level+" · ":"")+course.title;
  by("courseIntro").textContent=course.intro;
  by("courseWhy").hidden=!course.why;by("courseReason").textContent=course.why||"";
  if(course.level){by("courseVideo").href="https://youtu.be/HYyrneUsJ88?t="+course.time;by("courseVideo").textContent=course.free?"Ganzes Video ansehen ↗":"Im Video ab "+Math.floor(course.time/60)+":"+String(course.time%60).padStart(2,"0")+" ansehen ↗"}
  by("courseCount").textContent=learned.size+" / "+items.length;
  by("courseCount").setAttribute("aria-label",learned.size+" von "+items.length+" geschafft");
  const later=openCourse(),open1=items.find(c=>!learned.has(c.id));
  by("courseMixed").hidden=!!course.free;
  by("courseNext").textContent=course.free?"Neuen Würfel lösen":!learned.size?"Starten":open1?"Weiter: "+open1.name:later?(later.level?"Level "+later.level:"Nächster Kurs")+" →":"Von vorne üben";
  by("courseGroups").innerHTML=course.groups.map(g=>'<h3>'+g.title+'</h3><div class="case-grid">'+g.cases.map(c=>items.find(x=>x.id===c.id)).map(c=>'<button type="button" class="case-card'+(learned.has(c.id)?' learned':'')+'" data-case="'+c.id+'">'+card(c)+'<span>'+c.name+(learned.has(c.id)?' <b>✓<span class="sr-only"> geschafft</span></b>':'')+'</span></button>').join("")+'</div>').join("");
  by("courseGroups").querySelectorAll("[data-case]").forEach(b=>b.onclick=()=>open(items.find(c=>c.id===b.dataset.case)));
 }
 function home(){
  halt();const last=item;item=null;renderHome();screen("courseHome");
  (by("courseGroups").querySelector('[data-case="'+last?.id+'"]')||by("courseTitle")).focus({preventScroll:true});
 }
 function open(next,mix=false){
  item=next;mixed=mix;turned=mix?Math.floor(Math.random()*4):0;kind=mix?"solo":"guided";look=item.flat&&item.blocks?"flat":"3d";
  origin=item.free?Levels.scramble():null;
  reset();screen("practice");by("practiceTitle").focus({preventScroll:true});
 }
 function shuffle(){const rest=items.filter(c=>c.id!==item?.id);open(rest[Math.floor(Math.random()*rest.length)],true)}
 // from: continue with this cube instead of the start of the case.
 function begin(from=null){
  halt();
  if(item.free){blocks=Levels.full(from||origin);state=from||origin}
  else if(item.blocks){const p=Levels.plan(item);blocks=p.blocks;state=p.start}
  else{blocks=[{title:"",count:"",hold:Spin.home,moves:Course.moves(item,turned)}];state=Course.ids(item,turned)}
  steps=blocks.flatMap((b,k)=>b.moves.map(m=>({m,k})));
  hold=kind==="guided"?blocks[0]?.hold||Levels.WHITE:firstHold();
  state=Spin.colors(state,hold);view=Spin.home;pos=0;half=null;trail=[];finished=false;render();say();
 }
 // Without help a mixed case may start from any side.
 const firstHold=()=>item.free?item.hold:item.blocks?(turned?Spin.rotate(item.hold,"U",turned):item.hold):Spin.home;
 const reset=()=>begin();

 // The turn that is still missing: for half turns this may be the second quarter.
 const expected=()=>kind==="guided"&&!finished?half||steps[pos]?.m:null;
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
 const unnamed=()=>mixed&&kind==="solo"&&!finished;
 // ids: stickers in the current hold. Everything drawn goes through the view.
 function drawCube(ids=state,m=expected(),t=0,from=view){
  const label="Würfel zum Drehen, Fall "+(unnamed()?"unbekannt":item.name),seen=Spin.colors(ids,from),arr=colors(seen),b=block();
  const show=item.blocks?i=>Levels.shown(item.show,seen[i]):null;
  const mark=kind==="guided"&&!finished&&b?.target!=null?seen.flatMap((v,i)=>C.pieceId[v]===b.target?[i]:[]):[];
  if(look==="flat"&&!spin){by("practiceCube").innerHTML=Flat.draw(arr,0,{swipe:true,move:t?null:m,show,mark:mark.filter(i=>Flat.cells(0).includes(i)),label});return}
  const local=m?Spin.toView(m,from):null;
  by("practiceCube").innerHTML=spin?Tutor.frame(arr,spin.axis,spin.t,{whole:true,show,mark,label}):
   Tutor.frame(arr,local,t,{swipe:true,show,mark,label}).replace("</svg>",(m&&!t?hiddenArrow(local):"")+"</svg>");
  by("spinCube").innerHTML=spin?Tutor.frame(arr,spin.axis,spin.t,{show,whole:true}):Tutor.frame(arr,t?local:null,t,{show});
 }
 const atStart=()=>kind==="guided"?Spin.isHome(view):Spin.same(hold,firstHold());
 function tip(){
  if(unnamed())return item.blocks?"Schau dir die Farben an: Welcher Fall ist das?":"Drehe zuerst die obere Schicht, bis du den Fall erkennst.";
  if(item.free&&kind==="solo"){const n=C.stageStatus(cube().map(v=>C.solved[v])).indexOf(false);return n<0?item.tip:"Schritt "+(n+1)+": "+C.names[n]+". "+Levels.list[n+1].goal}
  const why=kind==="guided"&&!finished&&(trail.length||item.free)&&block()?.why;
  return why||item.tip;
 }
 function render(){
  const focused=document.activeElement,b=block();
  by("practiceTitle").textContent=unnamed()?"Welcher Fall?":item.free?course.title:item.name;
  by("practiceCount").textContent=mixed?"Gemischt":item.free?(finished?7:kind==="guided"?(b?.stage??6)+1:C.stageStatus(cube().map(v=>C.solved[v])).indexOf(false)+1)+" / 7":items.findIndex(c=>c.id===item.id)+1+" / "+items.length;
  by("practiceTip").textContent=tip();
  document.querySelectorAll("[data-practice-mode]").forEach(b=>{const on=b.dataset.practiceMode===kind;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  document.querySelectorAll("[data-practice-view]").forEach(b=>{const on=b.dataset.practiceView===look;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  const at=steps[pos]?.k??blocks.length-1,first=steps.findIndex(s=>s.k===at);
  by("practiceSeq").innerHTML=kind==="guided"&&b?(b.title?'<b>'+b.title+(b.count?" · "+b.count:"")+'</b>':"")+b.moves.map((m,i)=>'<span class="'+(first+i<pos?"past":first+i===pos&&!finished?"now":"")+'">'+notation(m)+'</span>').join(""):'<em>'+trail.length+(trail.length===1?" Zug":" Züge")+'</em>';
  const next=expected(),hot=next&&(next.endsWith("2")?[next[0],next[0]+"'"]:[next]);
  by("practicePad").querySelectorAll("button").forEach(b=>{
   const m=b.dataset.turn;b.classList.toggle("next",!!hot?.includes(m));b.disabled=finished;b.setAttribute("aria-label",notation(m)+", "+spoken(m));
   b.firstChild.style.background=col(DEMO[Math.floor(state[C.FACE.indexOf(m[0])*9+4]/9)]);
  });
  by("practiceSpin").hidden=look==="flat"&&!spin;by("spinText").textContent=atStart()?"Drehen":"↺ Vorne";
  by("practiceSpin").setAttribute("aria-label",(atStart()?"Würfel von hinten ansehen":"Würfel wieder von vorne ansehen")+". Ziehen oder Pfeiltasten drehen den ganzen Würfel.");
  by("practiceUndo").disabled=!trail.length;by("practiceReset").disabled=!trail.length;
  const guide=kind==="guided"&&!finished;
  by("practicePlay").hidden=!guide;by("practiceFooter").classList.toggle("has-play",guide);by("practicePlay").textContent=playing?"Pause Ⅱ":"Folge ▶▶";
  by("practiceMain").textContent=!finished?(kind==="guided"?"Zug ▶":mixed?"Lösung zeigen":"Anleitung"):kind==="guided"&&!mixed?"Jetzt ohne Hilfe":item.free?"Neuer Würfel":"Nächster Fall";
  // A button that just became unavailable must not swallow the keyboard focus.
  if(focused?.disabled||focused?.hidden)by("practiceMain").focus({preventScroll:true});
  drawCube();
 }
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;rolling=null;if(spin)knob.cancel();spin=null}
 function halt(){stop();clearTimeout(playing);playing=0}
 // State changes at once; only the picture catches up, first the turn and then
 // the whole cube if it is held differently afterwards. A new turn interrupts.
 function animate(before,m,was=hold,after=()=>{}){
  stop();
  const from=Spin.same(was,hold)?view:Spin.home;
  const rolls=()=>{
   const list=Spin.path(was,hold),run=(h,[r,...more])=>{
    if(!r){spin=null;drawCube();after();return}
    const to=Spin.rotate(h,...r),ids=Spin.colors(cube(),to);
    rolling=ids;knob.roll(r[0],-r[1],()=>{rolling=null;run(to,more)});
   };
   run(was,look==="flat"?[]:list);
  };
  if(look==="flat"||matchMedia("(prefers-reduced-motion: reduce)").matches){rolls();return}
  const time=m.endsWith("2")?420:260;let start;
  const tick=now=>{start??=now;const t=Math.min(1,(now-start)/time);if(t<1){drawCube(before,m,t*t*(3-2*t)||.001,from);raf=requestAnimationFrame(tick)}else{raf=0;rolls()}};
  raf=requestAnimationFrame(tick);
 }
 function turn(m,after){
  if(!item||finished)return;
  if(!after){clearTimeout(playing);playing=0}
  const before=state,was=hold;
  if(kind==="guided"){
   const step=Course.enter(steps[pos]?.m,half,m);
   if(!step){stop();render();say("Das war "+notation(m)+". Gesucht: "+spoken(expected())+".");return}
   trail.push({state,hold,pos,half,m});half=step.half;if(step.complete)pos++;
  }else trail.push({state,hold,pos,half,m});
  state=C.apply(state,m);
  // The next block may ask to hold the cube another way.
  const to=kind==="guided"&&pos<steps.length?blocks[steps[pos].k].hold:hold;
  if(!Spin.same(to,hold)){state=Spin.colors(cube(),to);hold=to;view=Spin.home}
  if(kind==="solo"?reached():pos===steps.length){
   finished=true;half=null;
   if(kind==="solo"){learned.add(item.id);save()}
  }
  render();say(!finished&&kind==="solo"&&almost()?(item.blocks||item.free?"Fast fertig: Drehe noch die gelbe Schicht.":"Fast fertig: Drehe noch die obere Schicht."):"");animate(before,m,was,after);
 }
 // Play the rest of the current block, one turn after the other.
 function play(){
  if(playing){halt();render();say();return}
  const k=steps[pos]?.k;if(k==null)return;
  const go=()=>{
   if(finished||steps[pos]?.k!==k){playing=0;render();say();return}
   turn(expected(),()=>{if(playing)playing=setTimeout(go,matchMedia("(prefers-reduced-motion: reduce)").matches||look==="flat"?650:230)});
  };
  playing=-1;go();
 }
 function undo(){
  if(!trail.length)return;
  halt();
  const last=trail.pop(),now=cube(),to=kind==="guided"?last.hold:hold,c=cube(last.state,last.hold),move=Spin.toView(Spin.toCube(Course.back(last.m),last.hold),to);
  if(!Spin.same(to,hold))view=Spin.home;
  state=Spin.colors(c,to);hold=to;({pos,half}=last);finished=false;render();say();animate(Spin.colors(now,to),move);
 }
 function choose(next){
  if(next===kind&&!finished)return;
  const go=item.free&&next==="guided"&&!finished&&trail.length?cube():null;
  kind=next;begin(go);
 }
 by("practiceMain").onclick=()=>{
  if(!finished){if(kind==="guided")turn(expected());else choose("guided");return}
  if(mixed){shuffle();return}
  if(kind==="guided"){choose("solo");return}
  if(item.free){open(item);return}
  const i=items.findIndex(c=>c.id===item.id),later=[...items.slice(i+1),...items.slice(0,i)];
  const next=later.find(c=>!learned.has(c.id));
  if(next)open(next);else home();
 };
 by("practicePlay").onclick=play;
 by("practiceUndo").onclick=undo;by("practiceReset").onclick=reset;by("practiceBack").onclick=home;by("courseBack").onclick=overview;
 by("courseNext").onclick=()=>{
  const next=items.find(c=>!learned.has(c.id)),other=openCourse();
  if(!next&&other&&!course.free)enter(other);else open(next||items[0]);
 };by("courseMixed").onclick=shuffle;
 document.querySelectorAll("[data-practice-mode]").forEach(b=>b.onclick=()=>choose(b.dataset.practiceMode));
 document.querySelectorAll("[data-practice-view]").forEach(b=>b.onclick=()=>{look=b.dataset.practiceView;halt();view=Spin.home;render();say()});
 by("practicePad").innerHTML=["","'"].map(s=>[..."RUFLDB"].map(f=>'<button type="button" data-turn="'+f+s+'"><i></i>'+notation(f+s)+'</button>').join("")).join("");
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
  const m=Course.swipe(grip.i,dx,dy,look==="flat"?Flat.project:Tutor.project);
  grip=null;
  if(m)turn(look==="flat"?m:Spin.toCube(m,view));else say("Wische am Rand einer Seite entlang, in Richtung der Schicht.");
 });
 box.addEventListener("lostpointercapture",()=>{grip=null});
 // With guidance the small cube is only a look around: letters keep their
 // meaning. Without help it re-grips the cube, so R is always on the right.
 const regrip=next=>{if(kind==="guided")view=next(view);else{const c=cube();hold=next(hold);state=Spin.colors(c,hold)}};
 const settled=()=>{render();if(kind==="guided"&&!finished)say()};
 const knob=Knob(by("practiceSpin"),{
  start(){halt();drawCube()},
  live(axis,t){spin=axis?{axis,t}:null;if(!item)return;if(rolling)drawCube(rolling,null,0,Spin.home);else drawCube()},
  land(axis,quarters){if(item){regrip(v=>Spin.rotate(v,axis,quarters));settled()}},
  tap(settle){if(atStart())settle("U",2);else{regrip(()=>kind==="guided"?Spin.home:firstHold());settled()}}
 });
 // Letter keys work while the focus is inside the practice area.
 by("practice").addEventListener("keydown",e=>{
  const f=e.key.toUpperCase();
  if(e.ctrlKey||e.metaKey||e.altKey||f.length!==1||!C.FACE.includes(f))return;
  e.preventDefault();turn(f+(e.shiftKey?"'":""));
 });
 renderList();
})();
