"use strict";
(() => {
 const by=id=>document.getElementById(id), body=document.body;
 const move=(id,to)=>by(to).append(by(id));
 const el=(tag,cls,html="")=>{let e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
 // Reuse the solver's actual interactive elements, not copies.
 const capture=by("capture"),coach=by("coach"),turn=by("turnLayout"),content=by("lessonContent"),scrollArea=document.querySelector("main");
 const scrollHome=()=>{if(scrollArea)scrollArea.scrollTop=0};
 const captureFooter=el("div","capture-footer");capture.append(captureFooter);
 captureFooter.append(by("captureNotice"));
 const capActions=el("div","capture-bottom");captureFooter.append(capActions);capActions.append(by("analyze"));
 const manual=el("button","btn secondary manual-jump","Farben manuell eingeben");manual.type="button";capActions.append(manual);
 const proofBack=el("button","btn secondary proof-back","Zurück zur Aufgabe");proofBack.type="button";proofBack.id="proofBack";capActions.append(proofBack);proofBack.onclick=()=>cancelProof();
 const proofEdit=el("button","btn secondary proof-edit","Farben bearbeiten");proofEdit.type="button";proofEdit.id="proofEdit";capActions.append(proofEdit);proofEdit.onclick=reviewProofPhoto;
 const proofConfirm=el("button","btn primary proof-confirm","Farben bestätigen · weiter");proofConfirm.type="button";proofConfirm.id="proofConfirm";capActions.append(proofConfirm);proofConfirm.onclick=confirmProofColors;
 const proofOther=el("div","proof-other");capActions.append(proofOther);
 const proofPhoto=el("button","btn secondary","Foto ansehen");proofPhoto.type="button";proofPhoto.id="proofPhoto";proofOther.append(proofPhoto);proofPhoto.onclick=returnProofPhoto;
 const proofSkip=el("button","btn secondary","Ohne XP weiter");proofSkip.type="button";proofSkip.id="proofSkip";proofOther.append(proofSkip);proofSkip.onclick=continueProofWithoutXP;
 const guide=el("div","editor-controls");document.querySelector(".editor").prepend(guide);
 guide.append(by("palette"));
 const top=el("div","editor-top");top.append(document.querySelector(".editor .cardtop"),document.querySelector(".editor > .muted"));guide.prepend(top);
 const goal=el("div","card goal-panel");goal.id="goalPanel";
 goal.append(el("h3","","Dein Teilziel"),by("goalCube"),by("lessonGoal"),by("poseHint"),by("knowledge"));
 const milestones=el("div","segmented milestones");
 goal.prepend(milestones);
 function showMilestone(interim){
  const task=analysis.task,stage=flat[cursor].stage,list=groupMoves(),count=task?.alignCount;
  milestones.hidden=!count||count>=list.length;
  if(milestones.hidden)return;
  milestones.innerHTML='<button data-goal="align" aria-pressed="'+interim+'" class="'+(interim?'active':'')+'">1 · Ausrichten</button><button data-goal="end" aria-pressed="'+(!interim)+'" class="'+(interim?'':'active')+'">2 · Einsetzen</button>';
  milestones.querySelectorAll("[data-goal]").forEach(b=>b.onclick=()=>showMilestone(b.dataset.goal==="align"));
  const info=Tutor.story(task,stage,list),n=interim?count:list.length,v=info.cam;
  const marks=Tutor.locate(task,list,n).map(k=>v.map.indexOf(k)),arr=viewState(C.run(knowledge,list.slice(0,n)),v);
  by("goalCube").innerHTML=Tutor.frame(arr,null,0,{mark:marks,still:true,label:"Nach Zug "+n})+'<p class="goal-cube-label">'+name(centers[v.top])+' oben · '+name(centers[v.front])+' links · '+name(centers[v.right])+' rechts</p>';
  const why=["Die Kante liegt unter der passenden Mitte. Eine halbe Drehung bringt Weiß nach oben.","Die Ecke steht über ihrem Platz. So kannst du sie einsetzen und das weiße Kreuz wieder schließen.","Die obere Kante bildet mit ihrer Mitte einen Streifen. Jetzt kann sie in die mittlere Reihe."][stage];
  by("lessonGoal").textContent="Nach Zug "+n+" · "+(interim?why:info.steps[3]);
 }
 const sequence=el("div","card seq-panel");sequence.id="sequencePanel";
 sequence.innerHTML='<div class="seq-head"><h3>Tippe auf einen Zug</h3><button class="linkbtn" id="sequenceScope" type="button">Gesamtfolge</button></div><p id="mobileBlockText" class="muted"></p><div id="mobileMoves" class="move-grid"></div><div class="pager"><button class="btn secondary" id="seqPrev">‹</button><span id="seqPage"></span><button class="btn secondary" id="seqNext">›</button></div><p class="seq-legend">Jedes Bild zeigt deinen Würfel vor dem Zug.</p>';
 const lesson=by("lessonCard"),cube=document.querySelector(".cube-card"),moves=document.querySelector(".move-card");
 content.append(lesson,cube,moves,goal,sequence);
 const footer=by("lessonFooter");footer.append(document.querySelector(".step-controls"));
 const footerLinks=el("div","lesson-links");footer.append(footerLinks);footerLinks.append(by("editColors"),by("checkPhoto"),by("videoJump"));
 const profileMenu=by("profileMenu");move("gameStats","profileStats");profileMenu.append(document.querySelector(".mode-switch"));
 const toolsCard=el("div","card profile-actions");toolsCard.append(by("demo"),by("restart"));
 const video=el("a","profile-link","Video-Anleitung ↗");video.href="https://youtu.be/HYyrneUsJ88";video.target="_blank";video.rel="noopener";toolsCard.append(video);profileMenu.append(toolsCard);
 const help=el("div","profile-help","XP nur mit Foto-Check. Fotos bleiben auf deinem Gerät.");profileMenu.append(help);
 by("emptyArt").innerHTML=by("hero").innerHTML;
 let screen="cube",captureTab="photo",lessonTab="task",isoTab="front",scope="task",page=0,lastTask=null;
 const sidePicker=el("div","segmented photo-sides");
 sidePicker.setAttribute("role","group");sidePicker.setAttribute("aria-label","Fotoansicht wählen");
 document.querySelector(".scanner").prepend(sidePicker);
 const sideButtons={};
 for(const side of ["front","rear"]){
  const button=el("button","");button.type="button";button.id=side==="front"?"photoFront":"photoRear";
  button.onclick=()=>openSide(side);sideButtons[side]=button;sidePicker.append(button);
 }
 const otherPhoto=el("button","linkbtn other-photo");otherPhoto.type="button";otherPhoto.id="otherPhoto";
 document.querySelector(".editor .actions").append(otherPhoto);
 otherPhoto.onclick=()=>openSide(otherSide(photoSide));
 const guideBar=el("div","field-guide"),guideText=el("div","guide-text"),toggle=el("button","linkbtn guide-mode");
 toggle.type="button";toggle.id="toggleGuide";guideText.id="guideText";guideText.setAttribute("role","status");
 guideBar.append(guideText,toggle);guide.prepend(guideBar);
 const photoAlert=el("button","photo-alert");photoAlert.id="photoConflict";photoAlert.type="button";
 document.querySelector(".scanner").prepend(photoAlert);
 photoAlert.onclick=()=>{if(proofSession)reviewProofPhoto();else capTab(photoSide)};
 toggle.onclick=()=>{guided=!guided;resetGuide();msg("")};
 function refreshGuide(state=currentEdit()){
  const {issues}=state;
  const i=issues.has(activeCell)?activeCell:issues.keys().next().value;
  const why=i==null?"":issues.get(i);
  const position=k=>fieldWord(k).replace(/^./,x=>x.toUpperCase());
  const showError=!!why&&(!guided||activeCell===i);
  guideBar.classList.toggle("warning",showError);
  const pair=!proofSession&&centerPairs.find(([k])=>k===activeCell);
  const other=otherSide(photoSide);
  const opposite=pair&&scans[other].fixed.has(pair[1])?sideData(other)[pair[1]]:-1;
  const prompt=opposite>=0&&state.a[activeCell]<0?"Passt "+name(P.colorOpp[opposite])+"?":"Farbe wählen";
  guideText.textContent=showError?position(i)+" · "+why:
   guided?(activeCell>=0?position(activeCell)+" · "+prompt:"Feld antippen, dann Farbe wählen."):"Farbe wählen, dann Felder antippen.";
  toggle.textContent=guided?"Frei malen":"Geführt";
  toggle.setAttribute("aria-label",guided?"Zu freiem Malen wechseln":"Felder nacheinander ausfüllen");
  photoAlert.hidden=!why;photoAlert.textContent=why?why+" Mitte bearbeiten":"";
  const label=by("scanPill");
  label.classList.toggle("invalid",!!why);
  if(!proofSession){
   for(const b of document.querySelectorAll("[data-capture-tab]")){
    const side=b.dataset.captureTab;
    b.classList.toggle("center-error",side!=="photo"&&conflicts(side).length>0);
   }
  }
 }
 window.updateGuide=refreshGuide;
 function updateSideControls(){
  sidePicker.hidden=!!proofSession;otherPhoto.hidden=!!proofSession;
  if(!proofSession||proofDraft)refreshGuide();else photoAlert.hidden=true;
  if(proofSession){by("clearColors").textContent="Farben leeren";return}
  for(const [side,button] of Object.entries(sideButtons)){
   const current=side===photoSide,count=sideData(side).filter(c=>c>=0).length;
   const label=side==="front"?"Foto vorne":"Foto hinten";
   button.classList.toggle("center-error",conflicts(side).length>0);
   button.textContent=label+(conflicts(side).length?" · !":count===27&&!scanMarks(side).length?" ✓":scanMarks(side).length?" · ?":"");
   button.setAttribute("aria-pressed",current);button.classList.toggle("active",current);button.disabled=!!worker;
  }
  otherPhoto.textContent=photoSide==="front"?"Foto hinten":"Foto vorne";
  by("clearColors").textContent=photoSide==="front"?"Vorne leeren":"Hinten leeren";
  otherPhoto.disabled=by("clearColors").disabled=!!worker;
  by("file").disabled=by("camera").disabled=by("replacePhoto").disabled=!!worker;
 }
 function sideStatus(){
  if(proofSession||worker)return;
  const n=scanMarks(photoSide).length,m=scanMarks(otherSide(photoSide)).length;
  if(conflicts(photoSide).length)msg("");
  else if(n)msg(n===1?"Noch ein Feld mit ? prüfen.":"Noch "+n+" Felder mit ? prüfen.");
  else if(m)msg((photoSide==="front"?"Hinten":"Vorne")+" noch "+m+(m===1?" Feld":" Felder")+" mit ? ergänzen.");
  else if(sideData(photoSide).every(c=>c>=0))msg((photoSide==="front"?"Vorne":"Hinten")+" vollständig · 27/27","success");
  else msg("");
 }
 function openSide(side){
  if(proofSession||worker)return;
  selectPhotoSide(side);captureTab="photo";sync();scrollHome();msg("");
 }
 window.mobileScanStatus=sideStatus;
 window.mobileScanRefresh=updateSideControls;
 // The XP badge sits at the end of whichever title row is on screen. The
 // profile shows the full statistics instead.
 function placeXP(){
  const badge=by("headerXP"),row=[...document.querySelectorAll("[data-title-row]")].find(r=>r.offsetParent);
  if(row&&badge.parentNode!==row)row.append(badge);
 }
 window.mobileTitleRow=placeXP;
 // The small cube turns the lesson cube to any side, on top of the tab's view.
 let look=Spin.home;
 const seen=v=>{if(Spin.isHome(look))return v;const map=Spin.colors(v.map,look);return P.maps.find(r=>Spin.same(r.map,map))};
 window.mobileLook=seen;
 function shownView(){
  const m=lessonTab==="turn"&&groupMoves()[playHead];
  return seen(isoTab==="direct"&&m?Tutor.moveView(m):isoTab==="rear"?backView(view):view);
 }
 function drawKnob(){
  const home=Spin.isHome(look);
  by("lessonSpinCube").innerHTML=Tutor.frame(viewState(C.run(knowledge,lessonTab==="turn"?groupMoves().slice(0,playHead+(afterTurn?1:0)):[]),shownView()),null,0,{still:true});
  by("lessonSpinText").textContent=home?"Drehen":"↺ Zurück";
  by("lessonSpin").setAttribute("aria-label",(home?"Würfel von der anderen Seite ansehen":"Zurück zur ersten Ansicht")+". Ziehen oder Pfeiltasten drehen den ganzen Würfel.");
 }
 const knob=Knob(by("lessonSpin"),{
  start(){if(playing||raf){stopPlayback();renderCoach()}},
  live(axis,t){
   if(!axis){renderCoach();return}
   const arr=viewState(C.run(knowledge,lessonTab==="turn"?groupMoves().slice(0,playHead+(afterTurn?1:0)):[]),shownView());
   by(isoTab==="direct"?"moveGraphic":isoTab==="rear"?"rearCube":"cube").innerHTML=Tutor.frame(arr,axis,t,{whole:true,still:lessonTab!=="turn"});
   by("lessonSpinCube").innerHTML=Tutor.frame(arr,axis,t,{whole:true,still:true});
  },
  land(axis,quarters){look=Spin.rotate(look,axis,quarters)},
  tap(settle){if(Spin.isHome(look))settle("U",2);else{look=Spin.home;renderCoach()}}
 });
 function sync(){
  const capturing=!capture.hidden, hasCoach=!coach.hidden;
  by("profile").hidden=screen!=="profile";by("cubeHub").hidden=screen!=="cube"||capturing;
  by("learningEmpty").hidden=screen!=="lesson"||hasCoach;by("courses").hidden=screen!=="course";
  body.dataset.screen=screen;body.dataset.capture=captureTab;body.dataset.lesson=lessonTab;body.dataset.iso=isoTab;
  body.dataset.hasCoach=hasCoach?"yes":"no";body.dataset.capturing=capturing?"yes":"no";
  body.dataset.hasPhoto=by("photoBox").hidden?"no":"yes";
  body.dataset.proof=proofSession?"yes":"no";
  body.dataset.fast=mode==="fast"?"yes":"no";body.dataset.lessonActive=turn.hidden?"no":"yes";
  document.querySelectorAll("[data-screen-tab]").forEach(b=>{const on=b.dataset.screenTab===screen;b.classList.toggle("active",on);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  document.querySelectorAll("[data-capture-tab]").forEach(b=>{const on=b.dataset.captureTab===captureTab;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  document.querySelectorAll("[data-lesson-tab]").forEach(b=>{const on=b.dataset.lessonTab===lessonTab;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on);b.hidden=mode==="fast"&&(b.dataset.lessonTab==="task"||b.dataset.lessonTab==="goal")});
  document.querySelectorAll("[data-iso-tab]").forEach(b=>{const on=b.dataset.isoTab===isoTab;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on);b.hidden=lessonTab!=="turn"&&b.dataset.isoTab==="direct"});
  by("headerXPValue").textContent=by("xpTotal").textContent;
  document.querySelectorAll("[data-flat-face]").forEach(b=>{const on=+b.dataset.flatFace===Flat.face;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
  if(view&&centers&&!coach.hidden&&!turn.hidden)by("poseColors").innerHTML=isoTab==="flat"?flatPose():poseHtml(shownView());
  if(view&&centers&&!coach.hidden&&!turn.hidden)drawKnob();
  by("hubCube").innerHTML=(!by("finished").hidden?by("solvedCube"):!by("scanRequest").hidden?by("nextCube"):by("cube")).innerHTML||by("hero").innerHTML;
  by("hubEdit").disabled=by("editColors").hidden;by("hubPhoto").disabled=by("checkPhoto").hidden;
  const review=!!proofSession&&!!proofDraft&&captureTab==="front";
  body.dataset.review=review?"yes":"no";
  manual.hidden=!!proofSession||captureTab!=="photo";
  manual.textContent=photo?"Farben bearbeiten":"Farben manuell eingeben";
  proofBack.hidden=!proofSession||review;
  proofEdit.hidden=!proofSession||review||!photo;proofConfirm.hidden=!review;proofOther.hidden=!review;
  proofConfirm.disabled=review&&(proofDraft.raw.some(c=>c<0)||proofIssues().size>0);
  by("clearPoints").textContent="Ecken setzen";updateSideControls();

  placeXP();
 }
 function navigate(next){if(proofSession&&next==="lesson"){if(confirm("Foto-Check abbrechen? Die Aufgabe bleibt offen; es werden noch keine XP vergeben."))cancelProof();return}if(next!==screen&&screen==="lesson"&&(playing||raf)){stopPlayback();renderCoach()}screen=next;sync();scrollHome()}
 function capTab(next){
  if(proofSession||worker)return;
  if(next!=="photo"){
   selectPhotoSide(next);resetGuide();visionAttempt++;photoLoadToken++;by("approx").disabled=false;
  }
  captureTab=next;sync();scrollHome();
  if(next==="photo")msg("");else sideStatus();
 }
 // A preview never changes knowledge, the photo session or earned points.
 let raf=0,animationId=0,afterTurn=false;
 window.cancelTutorMotion=()=>{
  ++animationId;
  if(raf)window.cancelAnimationFrame?.(raf);
  raf=0;afterTurn=false;
 };
 function animate(draw,done,duration){
  window.cancelTutorMotion();
  const id=animationId;
  draw(0);
  if(!window.requestAnimationFrame){draw(1);done();return}
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let start;
  function tick(time){
   if(id!==animationId)return;
   if(start==null)start=time;
   const t=Math.max(0,Math.min(1,(time-start-duration*.24)/(duration*.76)));
   if(t>0&&(!reduced||t===1))draw(t*t*(3-2*t));
   if(t<1)raf=window.requestAnimationFrame(tick);
   else{raf=0;done()}
  }
  raf=window.requestAnimationFrame(tick);
 }
 // From the yellow cross to placing the corners, the top layer and all four
 // neighbours matter at once. The last phase holds yellow at the bottom.
 const taskView=()=>mode!=="fast"&&[3,4,5].includes(flat[cursor]?.stage)?"flat":"front";
 function flatPose(){
  const around=Flat.face===0?[["Fläche",0],["Unten",2],["Rechts",1]]:[["Fläche",2],["Oben",0],["Rechts",1]];
  return around.map(([label,f])=>{const c=centers[Math.floor(view.map[f*9+4]/9)];return '<span><i style="background:'+col(c)+'"></i>'+label+': '+name(c)+'</span>'}).join("");
 }
 function snapshot(){
  const list=groupMoves(),i=playHead,m=list[i],state=C.run(knowledge,list.slice(0,i));
  const auto=m?Tutor.moveView(m):view;
  const v=isoTab==="flat"?view:seen(isoTab==="direct"?auto:isoTab==="rear"?backView(view):view);
  const target=Tutor.locate(analysis.task,list,i).map(j=>v.map.indexOf(j));
  const local=m?displayMove(m,v):null,arr=viewState(state,v);
  if(isoTab==="flat"){
   // Flat pictures show the turn as an arrow and then its result.
   const after=m?C.apply(state,m):state,next=m?Tutor.locate(analysis.task,list,i+1).map(j=>v.map.indexOf(j)):target;
   const frame=t=>{const done=m&&t>=.5;by("flatCube").innerHTML=Flat.draw(done?viewState(after,v):arr,Flat.face,{mark:done?next:target,move:done?null:local,label:m?(done?"Nach Zug ":"Vor Zug ")+(i+1)+" mit "+Tutor.turnName(m):"Dein Teilziel"})};
   return {list,i,m,v,frame,local};
  }
  const el=by(isoTab==="direct"?"moveGraphic":isoTab==="rear"?"rearCube":"cube");
  const frame=t=>{el.innerHTML=Tutor.frame(arr,local,t,{mark:target,label:m?"Zug "+(i+1)+" mit "+Tutor.turnName(m):"Dein Teilziel"})};
  return {list,i,m,v,frame,local};
 }
 function turnCaption(s,after){
  const {m,i,list}=s;
  by("playPosition").textContent=m?(after?"Nach Zug ":"Zug ")+(i+1)+" / "+list.length:"Ziel";
  by("playProgress").style.width=Math.min(100,(i+(after?1:0))/list.length*100)+"%";
  by("playReset").textContent=m?"↻ Zeigen":"Zum Start";
  by("playReset").disabled=playing;
  by("playToggle").textContent=playing?"Ⅱ Pause":after&&i+1<list.length?"▶ Weiter":i&&!after&&m?"▶ Ab hier":"▶ Alle Züge";
 }
 function present(s){
  const {list,m,i,v,local}=s;
  const onFlat=isoTab==="flat";
  by("poseColors").innerHTML=onFlat?flatPose():poseHtml(v);
  by("moveNotation").textContent=m?Tutor.arrow(m):"✓";
  by("moveNotation").classList.toggle("half",!!m&&m.endsWith("2"));
  by("moveNotation").style.background=m?col(centers[C.FACE.indexOf(m[0])]):"#def3e3";
  by("moveNotation").style.color=m&&[2,5].includes(centers[C.FACE.indexOf(m[0])])?"white":"#132a25";
  const hidden=m&&(onFlat?Flat.hides(Flat.face,local):!visibleFaces.includes(C.FACE.indexOf(local[0])));
  const rear=v===backView(view);
  by("moveTitle").textContent=m?(onFlat?Flat.side(Flat.face,local):Tutor.side(m,v))+" · "+Tutor.turnName(m)+" "+(m.endsWith("2")?"halb drehen":m.endsWith("'")?"gegen den Uhrzeigersinn":"im Uhrzeigersinn"):"Vergleiche mit deinem Würfel";
  by("moveText").textContent=!m?(analysis.task?by("lessonGoal").textContent:"Der Block ist fertig."):hidden?(Spin.isHome(look)?"Die Drehseite ist verdeckt. Tippe auf „3D-Zug“.":"Die Drehseite ist verdeckt. Drehe den kleinen Würfel."):(rear?"Blick von hinten. ":"")+Tutor.purpose(analysis.task,flat[cursor].stage,list,i);
  s.frame(afterTurn?1:0);turnCaption(s,afterTurn);
 }
 window.playTutorMove=(done=()=>{})=>{
  if(lessonTab!=="turn"||!flat[cursor]||proofSession||worker)return;
  const s=snapshot();if(!s.m)return;
  afterTurn=false;present(s);
  animate(s.frame,()=>{afterTurn=true;turnCaption(s,true);done()},(Number(by("playSpeed").value)||1500)*.82);
 };
 function single(index){
  if(worker||proofSession||!flat[cursor])return;
  look=Spin.home;isoTab=lessonTab==="turn"&&isoTab==="flat"?"flat":"direct";lessonTab="turn";
  setHead(index);scrollHome();
  if(playHead<groupMoves().length)window.playTutorMove();
 }
 function lessonView(next){
  if(!flat[cursor])return;
  if(mode==="fast"&&(next==="task"||next==="goal"))next="turn";
  if(next==="turn"){single(playHead===groupMoves().length?0:playHead);return}
  stopPlayback();look=Spin.home;lessonTab=next;
  if(next==="task"){isoTab=taskView();playHead=0}
  if(next==="sequence")page=Math.floor(((scope==="task"?0:cursor)+Math.min(playHead,groupMoves().length-1))/9);
  renderCoach();scrollHome();
 }
 function renderSequence(){
  if(!flat[cursor])return;
  const all=flat.map(f=>f.move),total=scope==="task"?groupMoves():all,offset=scope==="task"?cursor:0;
  let pages=Math.ceil(total.length/9);page=Math.max(0,Math.min(pages-1,page));
  by("sequenceScope").hidden=mode!=="fast";by("sequenceScope").textContent=scope==="task"?"Gesamtfolge":"Aktueller Block";
  by("mobileMoves").innerHTML=total.slice(page*9,page*9+9).map((m,i)=>{
   const idx=page*9+i,absolute=idx+offset,v=Tutor.moveView(m),state=Tutor.before(all,absolute);
   const mini=Tutor.frame(viewState(state,v),displayMove(m,v),0,{still:true,label:"Vor Zug "+(idx+1)});
   const color=Tutor.turnName(m),selected=absolute===cursor+playHead;
   return '<button type="button" class="move-tile '+(selected?'current':'')+'" data-mobile-head="'+absolute+'" aria-label="Zug '+(idx+1)+' zeigen, '+color+', '+turnText(m)+'"><small>'+(idx+1)+' · '+(v!==view?'Rückansicht':Tutor.side(m,v).replace(" im Bild",""))+'</small>'+mini+'<strong>'+color+' '+Tutor.arrow(m)+'</strong></button>';
  }).join("");
  by("mobileMoves").querySelectorAll("[data-mobile-head]").forEach(b=>b.onclick=()=>{
   const n=+b.dataset.mobileHead;
   if(n>=cursor&&n<groupEnd())single(n-cursor);
   else{
    // A speed-mode preview outside the current block must not skip the block.
    const m=all[n],v=Tutor.moveView(m),arr=viewState(Tutor.before(all,n),v);
    showDetails("Zug "+(n+1)+" · "+Tutor.turnName(m),[turnText(m)+". Diese Vorschau verändert deinen aktuellen Block nicht."]);
    const pic=el("div","wide-preview");by("detailContent").prepend(pic);
    animate(t=>{pic.innerHTML=Tutor.frame(arr,displayMove(m,v),t)},()=>{},1350);
   }
  });
  by("seqPage").textContent=(page+1)+" / "+pages+" · "+total.length+(total.length===1?" Zug":" Züge");
  by("seqPrev").disabled=page===0;by("seqNext").disabled=page>=pages-1;
 }
 window.mobileStats=()=>{by("headerXPValue").textContent=by("xpTotal").textContent};
 window.mobileCapture=(correction=false)=>{screen="cube";captureTab=correction?"front":"photo";sync();scrollHome()};
 window.mobilePhoto=()=>sync();
 window.mobileRecognized=side=>{if(!proofSession)capTab(side||photoSide)};
 window.mobileProofReview=()=>{screen="cube";captureTab="front";sync();scrollHome()};
 window.mobileProofPhoto=()=>{screen="cube";captureTab="photo";sync();scrollHome()};
 window.mobileProofDraftChanged=(n,bad)=>{proofConfirm.disabled=n<27||bad>0};
 window.mobileProofReturn=()=>{screen="lesson";lessonTab="task";isoTab=taskView();sync();scrollHome()};
 window.mobileCoach=()=>{
  if(analysis!==lastTask){
   lastTask=analysis;look=Spin.home;lessonTab=mode==="fast"?"turn":"task";isoTab=mode==="fast"?"direct":taskView();
   scope="task";page=0;screen="lesson";scrollHome();
  }
  if(!coach.hidden&&!turn.hidden){
   if(mode==="fast"&&lessonTab!=="sequence")lessonTab="turn";
   if(by("peekGoal"))by("peekGoal").onclick=()=>lessonView("goal");
   if(lessonTab==="sequence")renderSequence();
   if(lessonTab==="goal")showMilestone(false);
  }
  sync();
  if(!turn.hidden&&lessonTab==="turn")present(snapshot());
 };
 document.querySelectorAll("[data-screen-tab]").forEach(b=>b.onclick=()=>navigate(b.dataset.screenTab));
 document.querySelectorAll("[data-capture-tab]").forEach(b=>b.onclick=()=>capTab(b.dataset.captureTab));
 document.querySelectorAll("[data-lesson-tab]").forEach(b=>b.onclick=()=>lessonView(b.dataset.lessonTab));
 document.querySelectorAll("[data-iso-tab]").forEach(b=>b.onclick=()=>{
  look=Spin.home;isoTab=b.dataset.isoTab;sync();
  if(lessonTab==="turn"){stopPlayback();renderCoach();window.playTutorMove()}
 });
 document.querySelectorAll("[data-flat-face]").forEach(b=>b.onclick=()=>{
  Flat.face=+b.dataset.flatFace;
  if(playing)stopPlayback();
  renderCoach();
 });
 by("lessonSchema").onclick=()=>single(0);
 by("showHint").onclick=()=>{
  hintShown=true;
  const piece=localPiece(analysis.task.current,view);
  if(isoTab==="flat"&&piece.some(j=>Flat.cells(Flat.face).includes(j))){renderCoach();return}
  const count=v=>localPiece(analysis.task.current,v).filter(j=>P.visible.includes(j)).length;
  isoTab=count(backView(view))>count(view)?"rear":"front";renderCoach();
 };
 by("alignPreview").onclick=()=>{lessonView("goal");showMilestone(true)};
 by("playPrev").onclick=()=>single(playHead-1);
 by("playNext").onclick=()=>single(playHead+1);
 by("playReset").onclick=()=>single(playHead>=groupMoves().length?0:playHead);
 by("playToggle").onclick=()=>{
  if(worker||!flat[cursor])return;
  if(playing){stopPlayback();renderCoach();return}
  const next=playHead+(afterTurn?1:0);
  stopPlayback();playHead=next>=groupMoves().length?0:next;
  if(isoTab!=="flat")isoTab="direct";playing=true;renderCoach();schedulePlay();
 };
 const details=by("detailDialog");
 function showDetails(title,parts){
  by("detailTitle").textContent=title;
  by("detailContent").textContent="";
  parts.filter(Boolean).forEach(part=>{const p=el("p","");p.textContent=part;by("detailContent").append(p)});
  details.showModal();
 }
 by("detailClose").onclick=()=>details.close();
 by("captureInfo").onclick=()=>{
  const pose=by("captureSub").textContent;
  if(proofSession)showDetails("Foto-Check",[pose,"Fotografiere drei sichtbare Seiten. Die App erkennt den Würfel automatisch. Tippe auf „Farben bearbeiten“ und wähle für jedes pulsierende Feld die richtige Farbe. Zum Ändern eines anderen Feldes tippst du es zuerst an. Bestätige dann die Farben. Wenn die Prüfung nicht möglich ist, kannst du ohne XP vom korrigierten Würfelstand weiterlernen."]);
  else if(captureTab==="photo")showDetails("Foto vorne und hinten",["Wähle die Ansicht und fotografiere drei Seiten. Du kannst mit jeder Ansicht beginnen.","Für das zweite Foto drehst du den ganzen Würfel, bis die drei Mittelfarben wie angezeigt liegen. Drehe keine einzelne Ebene.","Wähle für jedes pulsierende Feld die passende Farbe. Ein Ausrufezeichen zeigt widersprüchliche Mittelfarben. Über Foto kannst du die Aufnahme wieder ansehen."]);
  else showDetails("Farben bearbeiten",["Im geführten Modus wählst du nur die Farbe für das pulsierende Feld. Das nächste Feld wird automatisch markiert. Tippe auf ein beliebiges Feld, um es direkt auszuwählen. Mit „Frei malen“ kannst du mehrere Felder derselben Farbe antippen.","Wende für „Hinten“ den ganzen Würfel, ohne eine Schicht zu drehen. Orientiere dich an den angezeigten drei Mittelfarben.","Sobald genug Farben bekannt sind, starte die Lernaufgabe."]);
 };
 by("coachInfo").onclick=()=>{
  if(!flat[cursor])return;
  if(playing){stopPlayback();renderCoach()}
  const list=groupMoves(),i=Math.min(playHead,list.length-1),m=list[i],v=Tutor.moveView(m),stage=flat[cursor].stage;
  const info=analysis.task?Tutor.story(analysis.task,stage,list):null;
  const step=lessonTab==="turn"||!info;
  const why=step?Tutor.purpose(analysis.task,stage,list,i):info.steps[1];
  showDetails(step?"Was macht Zug "+(i+1)+"?":"Warum genau hier?",[
   why,
   step?"Schau direkt auf die Mitte in "+Tutor.turnName(m)+". Drehe nur diese Schicht um "+turnText(m)+". Die beiden anderen Schichten hältst du fest.":info.steps[2],
   step?"In der Kurzschrift heißt dieser Zug "+notation(displayMove(m))+". Der kleine Strich bedeutet rückwärts, die 2 eine halbe Drehung.":info.colors.length?"Im Zielbild markieren Punkte den Stein und Ringe die Mitten. Eine Kante hat zwei farbige Flächen, eine Ecke drei. Alle Farben eines Steins bewegen sich gemeinsam.":"Die markierten Felder zeigen, worauf du jetzt achten sollst.",
   by("knowledge").textContent
  ]);
  const strip=el("div","how-strip"),state=C.run(knowledge,list.slice(0,i));
  const mini=(state,index)=>Tutor.frame(viewState(state,v),null,0,{still:true,mark:Tutor.locate(analysis.task,list,index).map(k=>v.map.indexOf(k))});
  strip.innerHTML='<div>'+(step?mini(state,i):info.sample)+(step?'Vorher':'Gesucht')+'</div><b>→</b><div>'+(step?mini(C.apply(state,m),i+1):info.picture)+(step?'Nachher':'Ziel')+'</div>';
  by("detailContent").prepend(strip);
 };
 by("headerXP").onclick=()=>navigate("profile");manual.onclick=()=>capTab(photoSide);
 by("resumeLesson").onclick=()=>navigate("lesson");by("hubEdit").onclick=()=>by("editColors").click();by("hubPhoto").onclick=()=>by("checkPhoto").click();by("hubRestart").onclick=()=>by("restart").click();
 by("emptyCapture").onclick=()=>navigate("cube");by("emptyDemo").onclick=()=>by("demo").click();
 by("seqPrev").onclick=()=>{page--;renderSequence()};by("seqNext").onclick=()=>{page++;renderSequence()};by("sequenceScope").onclick=()=>{scope=scope==="task"?"all":"task";page=0;renderSequence()};
 // Photo is already auto-recognized at the seventh point; users can return to Foto
 // to adjust corners, then explicitly sample again.
 updatePhotoPose();sync();setTimeout(restoreSession,0);
})();
