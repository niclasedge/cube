"use strict";
const $=id=>document.getElementById(id),C=Cube,P=Partial;
const COLORS=["#f8f8ef","#f4d328","#d83e39","#f48b32","#31a469","#3679d6"],CN=["Weiß","Gelb","Rot","Orange","Grün","Blau"],DEMO=[1,3,4,0,2,5];
const visibleFaces=[0,2,1],labels=["Oben","Rechts sichtbar","Links sichtbar","Unten","Gegenüber rechts","Gegenüber links"];
const markerPoints=[[120,10],[18,64],[120,118],[222,64],[18,168],[120,222],[222,168]];
const markerLabels=["oberste hintere Ecke","linke obere Außenecke","gemeinsame Mitte der drei Seiten","rechte obere Außenecke","linke untere Ecke","untere mittlere Ecke","rechte untere Ecke"];
const backRelative=P.maps.find(v=>v.top===3&&v.front===4&&v.right===5),rearIndices=P.visible.map(i=>backRelative.map[i]);
let input=Array(27).fill(-1),backInput=Array(27).fill(-1),paint=0,photo=null,points=[],drag=-1,editMode=false,mode="video",observed=null,history=[];
function backView(v){return P.maps.find(r=>r.map.every((i,j)=>i===v.map[backRelative.map[j]]))}
// A scan is local to one of the two opposite corner views. Keep the
// source image and its geometry available while comparing the two editors.
const centerPairs=[[4,4],[13,22],[22,13]];
const emptyScan=()=>({image:null,corners:[],unclear:new Set(),fixed:new Set()});
let photoSide="front",scans={front:emptyScan(),rear:emptyScan()};
const sideData=side=>side==="rear"?backInput:input;
const otherSide=side=>side==="rear"?"front":"rear";
function syncCenters(side){
 const src=sideData(side),other=otherSide(side),dst=sideData(other);
 for(const [i,j] of centerPairs){
  if(!scans[other].fixed.has(j)&&!scans[other].unclear.has(j))
   dst[j]=src[i]>=0?P.colorOpp[src[i]]:-1;
 }
}
function syncRearCenters(){syncCenters("front")}
const middle=[4,13,22],sideWord=s=>s==="front"?"vorne":"hinten";
const faceWord=i=>["oben","links","rechts"][Math.floor(i/9)];
const fieldWord=i=>faceWord(i)+" · "+(i%9===4?"Mitte":"Reihe "+(1+Math.floor(i%9/3))+", Feld "+(1+i%3));
function centerIssues(a,b=null,other="andere Ansicht"){
 const issues=new Map();
 for(const [i,j] of centerPairs){
  const v=a[i];if(v<0)continue;
  const duplicate=b?middle.find(k=>b[k]===v):undefined;
  const local=middle.find(k=>i!==k&&a[k]===v);
  const opposite=middle.find(k=>i!==k&&a[k]===P.colorOpp[v]);
  const expected=b&&b[j]>=0?P.colorOpp[b[j]]:-1;
  let why="";
  if(duplicate!==undefined)why=name(v)+" ist schon "+other+" "+faceWord(duplicate)+" in der Mitte.";
  else if(local!==undefined&&expected!==v)why=name(v)+" ist auch "+faceWord(local)+" in der Mitte.";
  else if(opposite!==undefined&&expected!==v)why=name(v)+" und "+name(a[opposite])+" müssen gegenüberliegen.";
  else if(expected>=0&&expected!==v)why=name(v)+" passt nicht zur Mitte "+other+" "+faceWord(j)+".";
  if(why)issues.set(i,why+(expected>=0&&expected!==v?" Prüfe hier "+name(expected)+".":""));
 }
 return issues;
}
function issuesFor(side){
 const other=otherSide(side),a=sideData(side),b=sideData(other);
 // Only a photographed or manually entered centre is independent evidence.
 const known=b.map((v,i)=>scans[other].fixed.has(i)?v:-1);
 return centerIssues(a,known,sideWord(other));
}
function conflicts(side){return Array.from(issuesFor(side).keys())}
function scanMarks(side){return [...new Set([...conflicts(side),...scans[side].unclear])]}
function proofIssues(){
 const prior=proofSession.evidence.filter(c=>c>=0).length===27&&proofSession.flexible;
 if(!prior)return centerIssues(proofDraft.raw);
 const v=Proof.nextView(proofSession.evidence),prev=backView(v);
 const other=Proof.visible(prev).map(i=>proofSession.evidence[i]<0?-1:centers[proofSession.evidence[i]]);
 // A different rotation is also valid. Compare sets instead of guessing its orientation.
 const issues=centerIssues(proofDraft.raw);
 for(const i of middle){
  const c=proofDraft.raw[i];
  if(c>=0&&middle.some(k=>other[k]===c))issues.set(i,name(c)+" war schon im ersten Foto in der Mitte. Zeige die drei übrigen Seiten.");
 }
 return issues;
}
let guided=true,activeCell=-1;
function currentEdit(){
 const proof=!!(proofSession&&proofDraft),a=proof?proofDraft.raw:sideData(photoSide);
 const issues=proof?proofIssues():issuesFor(photoSide);
 const pending=proof?a.flatMap((v,i)=>v<0?[i]:[]):Array.from(scans[photoSide].unclear);
 const queue=[...new Set([...issues.keys(),...middle.filter(i=>a[i]<0),...pending,...a.flatMap((v,i)=>v<0?[i]:[])])];
 return {proof,a,issues,queue};
}
function focusNext(){
 const {queue}=currentEdit();
 activeCell=queue[0]??-1;
}
function tapSticker(i){
 if(worker)return;
 if(guided){activeCell=i;renderInput();return}
 if(proofSession)paintProofCell(i,paint);else editSticker(photoSide,i,paint);
}
function pickColor(value){
 if(worker)return;
 paint=value;
 if(guided&&activeCell>=0){
  const i=activeCell;
  if(proofSession)paintProofCell(i,value);else editSticker(photoSide,i,value);
 }else renderPalette();
}
function resetGuide(){activeCell=-1;focusNext();renderInput()}
function updatePhotoPose(){
 if(proofSession)return;
 const side=photoSide,a=sideData(side),b=sideData(otherSide(side));
 const pose=centerPairs.map(([i,j])=>b[j]>=0?P.colorOpp[b[j]]:a[i]);
 const guided=pose.some(c=>c>=0);
 $("requestPose").hidden=!guided;
 $("requestPose").innerHTML=guided?'<div class="hold-colors">'+pose.map((v,k)=>'<span><i style="background:'+col(v)+'"></i>'+["Oben","Links","Rechts"][k]+': '+(v<0?"?":name(v))+'</span>').join("")+'</div>':"";
 const demo=sampleCube();
 const display=guided?inputArr(a):side==="rear"?backRelative.map.map(i=>DEMO[Math.floor(i/9)]):demo;
 if(guided)centerPairs.forEach(([i],k)=>display[P.visible[i]]=pose[k]);
 $("example").innerHTML=drawCube(display);
 $("photoPrompt").textContent=side==="rear"?"Rückseite fotografieren":"Vorderseite fotografieren";
 $("photoPromptText").textContent=guided?"Drehe den ganzen Würfel passend zu den Mittelfarben.":"Zeige oben, links und rechts je neun Felder.";
}
function selectPhotoSide(side){
 if(proofSession||worker)return;
 if(side!==photoSide){
  Object.assign(scans[photoSide],{image:photo,corners:points});
  photoSide=side;photoLoadToken++;visionAttempt++;drag=-1;
  photo=scans[side].image;points=scans[side].corners;
  $("approx").disabled=false;$("markerGuide").hidden=points.length===7;
  showPhoto();
 }
 updatePhotoPose();
}
function editSticker(side,i,value){
 if(proofSession||worker)return;
 const scan=scans[side];
 sideData(side)[i]=value;
 if(value<0)scan.unclear.add(i);else scan.unclear.delete(i);
 if(i%9===4){scan.fixed.add(i);syncCenters(side)}
 if(guided){focusNext();if(issuesFor(side).has(i))activeCell=i}
 renderInput();window.mobileScanStatus?.();
}
function applyPhotoScan(raw,confidence){
 const side=photoSide,a=sideData(side),scan=scans[side];
 scan.unclear.clear();scan.fixed.clear();
 raw.forEach((value,i)=>{
  const unsure=value<0||!(confidence[i]>=.68);
  a[i]=unsure?-1:value;
  if(unsure)scan.unclear.add(i);
  if(i%9===4)scan.fixed.add(i);
 });
 syncCenters(side);guided=true;resetGuide();window.mobileRecognized?.(side);
}
function turnText(m){return m.endsWith("2")?"180°":m.endsWith("'")?"90° gegen den Uhrzeigersinn":"90° im Uhrzeigersinn"}
function inverse(m){return m.endsWith("2")?m:m.endsWith("'")?m[0]:m+"'"}
let centers=null,view=null,knowledge=null,analysis=null,flat=[],cursor=0,worker=null,token=0,demoActual=null;
let proofSession=null,proofDraft=null,photoLoadToken=0,visionAttempt=0,paidGoals=[],dismissedEarned=null,dismissedAnalysis=null;
let fastUnlocked=false,playHead=0,playing=false,playTimer=null,quizFound=false,hintShown=false,quizWrong=false,earned="";
let stats={xp:0,completed:0,series:0,days:0,lastDay:""};
try{const data=JSON.parse(localStorage.getItem("cube-coach-learning-v1"));if(data&&Number.isFinite(data.xp)&&data.xp>=0)stats={...stats,...data}}catch(e){}
const SESSION_KEY="cube-coach-state-v2";
function saveSession(state=observed,cs=centers,v=view){
 try{
  if(demoActual||!state||!cs||!v)return;
  localStorage.setItem(SESSION_KEY,JSON.stringify({state,centers:cs,top:v.top,front:v.front,paidGoals}));
 }catch(e){}
}
function restoreSession(){
 try{
  const d=JSON.parse(localStorage.getItem(SESSION_KEY));
  if(!d||!Array.isArray(d.state)||d.state.length!==54||!d.state.every(x=>Number.isInteger(x)&&x>=-1&&x<6)||!Array.isArray(d.centers)||d.centers.length!==6||new Set(d.centers).size!==6||!d.centers.every(x=>Number.isInteger(x)&&x>=0&&x<6))return;
  const v=P.maps.find(v=>v.top===d.top&&v.front===d.front);if(!v)return;
  paidGoals=Array.isArray(d.paidGoals)?d.paidGoals.filter(x=>typeof x==="string"):[];calculate(d.state,d.centers,v,true);
 }catch(e){}
}
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function dayDiff(a,b){return Math.round((Date.parse(a+"T00:00:00Z")-Date.parse(b+"T00:00:00Z"))/86400000)}
function saveStats(){try{localStorage.setItem("cube-coach-learning-v1",JSON.stringify(stats))}catch(e){}}
function renderStats(){
 const level=Math.floor(stats.xp/100)+1,levels=["Würfel-Entdecker","Kantenfinder","Eckenspezialist","Schicht-Profi","Würfel-Meister"];
 $("levelBadge").textContent=level;$("levelTitle").textContent="Level "+level+" · "+levels[Math.min(level-1,levels.length-1)];$("xpTotal").textContent=stats.xp+" XP";$("xpBar").style.width=(stats.xp%100)+"%";$("xpNext").textContent=(100-(stats.xp%100))+" XP bis Level "+(level+1);
 $("dayStreak").textContent=stats.lastDay&&dayDiff(today(),stats.lastDay)<=1?stats.days:0;$("taskStreak").textContent=stats.series;window.mobileStats?.();
}
function awardVerified(state,evidence,task,advanced=false){
 const result=Proof.credits(state,evidence,paidGoals),count=result.goals.length,phaseCount=result.phases.length;
 const assignedId=task?.target!=null?analysis.stage+":"+task.target:task?.kind==="pattern"?"3:cross":task?.kind==="finish"?"6:solved":null;
 const recognition=result.goals.some(g=>g.id===assignedId)&&quizFound?(quizWrong||hintShown?2:5):0;
 const points=count*10+phaseCount*20+recognition,oldLevel=Math.floor(stats.xp/100);
 paidGoals=result.paid;
 if(!points){earned="✓ Würfelstand aktualisiert · keine neuen bestätigten Ziele";return}
 let now=today();if(stats.lastDay!==now){stats.days=stats.lastDay&&dayDiff(now,stats.lastDay)===1?stats.days+1:1;stats.lastDay=now}
 stats.xp+=points;stats.completed+=count;stats.series+=count;saveStats();renderStats();
 earned="✓ "+(count>1?count+" Lernziele erkannt":"Lernziel bestätigt")+" · +"+points+" XP"+(phaseCount?" · "+(phaseCount===1?"Phase geschafft":phaseCount+" Phasen geschafft"):"")+(Math.floor(stats.xp/100)>oldLevel?" · Neues Level!":"");
}
function stopPlayback(){window.cancelTutorMotion?.();if(playTimer!==null){clearTimeout(playTimer);playTimer=null}playing=false}
function resetPlayback(){stopPlayback();playHead=0;quizFound=false;hintShown=false;quizWrong=false}
function groupEnd(){if(!flat[cursor])return cursor;if(mode==="video")return flat.length;let n=cursor;while(n<flat.length&&flat[n].seg===flat[cursor].seg)n++;return n}
function groupMoves(){return flat.slice(cursor,groupEnd()).map(x=>x.move)}
function setHead(i){stopPlayback();playHead=Math.max(0,Math.min(groupMoves().length,i));renderCoach()}
function schedulePlay(){
 if(!playing)return;
 window.playTutorMove(()=>{
  if(!playing)return;
  playTimer=setTimeout(()=>{
   if(!playing)return;
   if(++playHead>=groupMoves().length)stopPlayback();
   renderCoach();schedulePlay();
  },Math.max(260,Number($("playSpeed").value)*.26));
 });
}

const col=c=>COLORS[c]||"#a2adb0",name=c=>CN[c]||"Unbekannt",notation=m=>m.replaceAll("'","′");
function msg(text,kind=""){
 const el=$("captureMessage"),wrap=$("captureNotice");
 el.textContent=text;el.className="notice "+kind;el.setAttribute("role",kind==="error"?"alert":"status");
 wrap.hidden=!text;
 if(kind==="error"&&text&&!proofDraft)setTimeout(()=>{if(!wrap.hidden&&el.textContent.startsWith(text))wrap.scrollIntoView?.({block:"nearest",behavior:"smooth"})},40);
}
function bilinear(a,b,c,d,u,v){return [a[0]*(1-u)*(1-v)+b[0]*u*(1-v)+c[0]*u*v+d[0]*(1-u)*v,a[1]*(1-u)*(1-v)+b[1]*u*(1-v)+c[1]*u*v+d[1]*(1-u)*v]}
function faceArrow(pts,m){
 const is2=m.endsWith("2"),counter=m.endsWith("'");
 const ring=[[.20,.16],[.52,.12],[.82,.20],[.88,.5],[.82,.82],[.5,.88],[.18,.82],[.12,.5]];
 let order=is2?[0,1,2,3,4]:counter?[2,1,0,7]:[0,1,2,3];
 const p=order.map(i=>bilinear(...pts,...ring[i])),d=p.map((q,i)=>(i?"L":"M")+q.join(" ")).join(" ");
 const z=p.at(-1),prev=p.at(-2),dx=z[0]-prev[0],dy=z[1]-prev[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,arrow=[z,[z[0]-12*ux-7*uy,z[1]-12*uy+7*ux],[z[0]-12*ux+7*uy,z[1]-12*uy-7*ux]].map(x=>x.join(",")).join(" ");
 return '<path d="'+d+'" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="'+d+'" stroke="#172735" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="'+arrow+'" fill="#172735" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>';
}
function drawCube(arr,highlight=-1,marks=false,options={}){
 let panels=[{f:0,pts:[[120,10],[222,64],[120,118],[18,64]]},{f:2,pts:[[18,64],[120,118],[120,222],[18,168]]},{f:1,pts:[[120,118],[222,64],[222,168],[120,222]]}];
 return '<svg viewBox="'+(marks?'0 0 240 235':'10 3 220 225')+'" role="'+((options.edit||options.pickMap)?'group':'img')+'" aria-label="Würfel: Oberseite, links und rechts sichtbar">'+panels.map(({f,pts})=>{
 let outline=pts.map(p=>p.join(",")).join(" "),s='<polygon points="'+outline+'" fill="#202c31" stroke="#202c31" stroke-width="8" stroke-linejoin="round"/>';
 for(let r=0;r<3;r++)for(let c=0;c<3;c++){
 const corners=[[c+.065,r+.065],[c+.935,r+.065],[c+.935,r+.935],[c+.065,r+.935]].map(([u,v])=>bilinear(...pts,u/3,v/3).join(",")).join(" "),v=arr[f*9+r*3+c],i=visibleFaces.indexOf(f)*9+r*3+c;
 let attrs=options.edit?' data-idx="'+i+'" role="button" tabindex="0" aria-label="'+labels[f]+', Feld '+(r*3+c+1)+', '+name(v)+'"':'';
 const local=f*9+r*3+c,selected=options.mark?.includes(local);
 const issue=options.issues?.has(i),active=options.active===i;
 if(options.edit&&(issue||active))attrs+=' class="'+(issue?'center-conflict':'next-field')+'"';
 if(options.pickMap)attrs+=' data-pick="'+options.pickMap[local]+'" role="button" tabindex="0" aria-label="'+labels[f]+', Feld '+(r*3+c+1)+', '+name(v)+'"';
 s+='<polygon points="'+corners+'" fill="'+col(v)+'" stroke="'+(selected?'#172735':'#0000000c')+'" stroke-width="'+(selected?'3.5':'.6')+'" stroke-linejoin="round"'+attrs+'/>';
 if(options.edit&&(issue||active)){
  const [x,y]=bilinear(...pts,(c+.5)/3,(r+.5)/3);
  s+='<g pointer-events="none" aria-hidden="true"><circle cx="'+x+'" cy="'+y+'" r="7" fill="'+(issue?'#a02117':'#074f3c')+'" stroke="white" stroke-width="1.5"/><text x="'+x+'" y="'+(y+4)+'" fill="white" text-anchor="middle" font-size="11" font-weight="850">'+(issue?'!':'?')+'</text></g>';
 }else if(selected&&options.edit){
  const [x,y]=bilinear(...pts,(c+.5)/3,(r+.5)/3);
  s+='<g pointer-events="none" aria-hidden="true"><circle cx="'+x+'" cy="'+y+'" r="7" fill="#172735" stroke="#fff" stroke-width="1"/><text x="'+x+'" y="'+(y+4)+'" fill="white" text-anchor="middle" font-size="11" font-weight="850">?</text></g>';
 }else if(selected){const p=bilinear(...pts,(c+.5)/3,(r+.5)/3);s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="5.8" fill="#ffffff" stroke="#172735" stroke-width="2" pointer-events="none"/>'}
 if(options.edit&&!active&&!issue&&!selected&&r===1&&c===1){const p=bilinear(...pts,.5,.5);s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="none" stroke="#182a35" stroke-width="1.5" opacity=".8" pointer-events="none"/>'}
 }if(highlight===f){s+='<polygon points="'+outline+'" fill="none" stroke="#ffe0a2" stroke-width="5" stroke-linejoin="round"/>';if(options.move)s+=faceArrow(pts,options.move)}return s;
 }).join("")+(marks?markerPoints.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(i===points.length?'#17694e':i<points.length?'#8ead9d':'#fff')+'" stroke="#17694e" stroke-width="2"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="'+(i===points.length?'white':'#172735')+'" font-size="15" font-weight="800">'+(i+1)+'</text>').join(""):"")+'</svg>';
}
function sampleCube(){let arr=Array(54).fill(-1);for(let f of visibleFaces)arr.fill(DEMO[f],f*9,f*9+9);return arr}
$("hero").innerHTML=drawCube(C.run(C.solved,["R","U","F","R'","U2"]).map(v=>DEMO[v]));
$("example").innerHTML=drawCube(sampleCube());
function poseHtml(v){return visibleFaces.map(f=>{let color=centers[Math.floor(v.map[f*9+4]/9)];return '<span><i style="background:'+col(color)+'"></i>'+(["Oben","Rechts","Links"][f]||labels[f])+': '+name(color)+'</span>'}).join("")}
function viewState(s,v=view){return v.map.map(i=>s[i]<0?-1:centers[s[i]])}
function renderPalette(){
 const colors=[...CN,"Leer"];
 const selected=guided?(currentEdit().a[activeCell]??-1):paint;
 const isSelected=i=>guided?i<6&&i===selected:(i===6?-1:i)===selected;
 $("palette").innerHTML=colors.map((n,i)=>'<button class="swatch '+(isSelected(i)?'selected':'')+'" data-color="'+(i===6?-1:i)+'" aria-label="'+n+'" aria-pressed="'+isSelected(i)+'"><i style="background:'+col(i===6?-1:i)+'"></i>'+n+'</button>').join("");
 $("palette").querySelectorAll("button").forEach(b=>b.onclick=()=>pickColor(+b.dataset.color))
}
function inputArr(a){let arr=Array(54).fill(-1);P.visible.forEach((i,j)=>arr[i]=a[j]);return arr}
function isoPose(a){return "Oben: "+name(a[4])+" · Links: "+name(a[13])+" · Rechts: "+name(a[22])}
function paintProofCell(i,color){
 if(!proofSession||!proofDraft||i<0||i>=27)return;
 proofDraft.raw[i]=color;proofDraft.confidence[i]=color>=0?1:0;proofDraft.edited=true;msg("");
 if(guided){focusNext();if(proofIssues().has(i))activeCell=i}renderInput();
}
function renderInput(){
 if(!proofSession||proofDraft){
  const state=currentEdit();
  if(guided&&activeCell<0)activeCell=state.queue[0]??-1;
  window.updateGuide?.(state);
 }
 if(proofSession&&proofDraft){
  const a=proofDraft.raw,n=a.filter(v=>v>=0).length,unclear=a.filter((v,i)=>v<0||proofDraft.confidence[i]<.68).length;
  $("scanPill").textContent=n+"/27";
  $("frontCount").textContent=n+"/27";$("frontPose").textContent=isoPose(a);
  $("inputProgress").textContent=unclear?unclear+" Felder prüfen":"Alle Felder eingetragen";
  $("editFront").innerHTML=drawCube(inputArr(a),-1,false,{edit:true,issues:proofIssues(),active:guided?activeCell:-1,mark:P.visible.filter((_,j)=>a[j]<0||proofDraft.confidence[j]<.68)});
  $("editFront").querySelectorAll("[data-idx]").forEach(poly=>{let i=+poly.dataset.idx,fn=()=>tapSticker(i);poly.onclick=fn;poly.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}}});
  $("analyze").disabled=true;renderPalette();window.mobileProofDraftChanged?.(n,proofIssues().size);return;
 }
 let n=input.filter(v=>v>=0).length,b=backInput.filter(v=>v>=0).length;
 $("scanPill").textContent=(n+b)+"/54";$("inputProgress").textContent=(n+b===54?"Alle sechs Seiten erfasst":n===27?"Vorderansicht komplett":(n+b)+" Farbflächen erfasst");
 $("frontCount").textContent=n+"/27";$("backCount").textContent=b+"/27";
 $("frontPose").textContent=isoPose(input);$("backPose").textContent=isoPose(backInput);
 for(let [el,a,front] of [[$("editFront"),input,true],[$("editBack"),backInput,false]]){
  const side=front?"front":"rear",marks=scanMarks(side);
  el.innerHTML=drawCube(inputArr(a),-1,false,{edit:true,issues:issuesFor(side),active:guided&&side===photoSide?activeCell:-1,mark:marks.map(i=>P.visible[i])});
  el.querySelectorAll("[data-idx]").forEach(poly=>{let i=+poly.dataset.idx,fn=()=>tapSticker(i);poly.onclick=fn;poly.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}}})
 }
 const invalid=conflicts("front").length||conflicts("rear").length;
 if(invalid)$("scanPill").textContent="Mitte prüfen";
 $("analyze").disabled=!!invalid||!!proofSession||!!worker||[input[4],input[13],input[22]].some(x=>x<0)||n+b<27;
 renderPalette();updatePhotoPose();window.mobileScanRefresh?.();
}
function renderMode(){
 $("modeVideo").classList.toggle("selected",mode==="video");$("modeFast").classList.toggle("selected",mode==="fast");
 $("modeVideo").setAttribute("aria-pressed",mode==="video");$("modeFast").setAttribute("aria-pressed",mode==="fast");
 $("modeVideo").disabled=$("modeFast").disabled=!!worker||!!proofSession;
 $("modeFast").textContent=fastUnlocked?"Schnelllösung":"🔒 Schnelllösung";
 $("modeFast").setAttribute("aria-label",fastUnlocked?"Schnelllösung":"Schnelllösung gesperrt – PIN eingeben");
 $("lockFast").hidden=!fastUnlocked;$("lockFast").disabled=!!worker||!!proofSession;$("demo").disabled=!!worker||!!proofSession;
 $("modeDescription").textContent=proofSession?"Schließe zuerst den Foto-Check ab.":worker?"Berechnung läuft …":mode==="fast"?"Möglichst wenige Züge. Lernpunkte gibt es nur im Lernmodus.":"Finde Steine, erkenne ihre Zielplätze und löse Lernaufgaben.";
 if(!worker)$("analyze").textContent=mode==="fast"?"Schnelllösung berechnen":"Lernen starten";
 renderStats();
}
function openPin(){
 $("pinInput").value="";$("pinError").textContent="";$("pinDialog").showModal();$("pinInput").focus();
}
function setMode(m){
 if(worker||proofSession||mode===m)return;
 if(m==="fast"&&!fastUnlocked){openPin();return}
 stopPlayback();mode=m;if(m==="video")fastUnlocked=false;renderMode();
 if(!$("coach").hidden&&observed&&view){history=[];calculate(observed,centers,view)}
}
$("pinForm").onsubmit=e=>{e.preventDefault();if($("pinInput").value!=="999"){$("pinError").textContent="PIN ist nicht richtig. Bitte erneut versuchen.";$("pinInput").value="";$("pinInput").focus();return}fastUnlocked=true;$("pinInput").value="";$("pinDialog").close();setMode("fast")};
$("dismissCapture").onclick=()=>{$("captureNotice").hidden=true};
 $("dismissEarned").onclick=()=>{dismissedEarned=earned;dismissedAnalysis=analysis;$("earnedNotice").hidden=true};
 $("dismissPin").onclick=()=>{$("pinError").textContent=""};
 $("pinCancel").onclick=()=>{$("pinInput").value="";$("pinDialog").close()};
$("pinDialog").addEventListener("close",()=>{$("pinInput").value="";$("pinError").textContent=""});
$("modeVideo").onclick=()=>setMode("video");$("modeFast").onclick=()=>setMode("fast");
$("lockFast").onclick=()=>{if(worker||proofSession)return;fastUnlocked=false;if(mode==="fast")setMode("video");else renderMode()};
function resetPhoto(){proofDraft=null;photoLoadToken++;visionAttempt++;$("approx").disabled=false;photo=null;points=[];drag=-1;showPhoto()}
function showPhoto(){ $("photoEmpty").hidden=!!photo;$("photoBox").hidden=!photo;drawPhoto();window.mobilePhoto?.()}
function setProofAppearance(active){
 $("photoPrompt").textContent=active?"Fotografiere dein Ergebnis":"3 Seiten fotografieren";
 $("photoPromptText").textContent=active?"Alle 27 Felder sichtbar.":"Alle 27 Felder sichtbar.";
 $("photoManualHint").hidden=active;
 if(active)$("replacePhoto").setAttribute("capture","environment");else $("replacePhoto").removeAttribute("capture");
 $("sample").textContent=active?"Foto prüfen":"Farben erkennen";
 $("capture").classList.toggle("proof-capture",active);
}
function startProof(){
 if(worker||proofSession||mode!=="video"||!analysis?.task||demoActual)return;
 stopPlayback();
 try{
  const plan=Proof.plan(knowledge,groupMoves(),analysis.task,view);
  proofSession={plan,index:0,evidence:Array(54).fill(-1),matched:0,flexible:false,manual:false};
  showProofShot();
 }catch(e){earned="Foto-Check konnte nicht gestartet werden: "+e.message;renderCoach()}
}
function showProofShot(){
 const p=proofSession;if(!p)return;const v=p.flexible?Proof.nextView(p.evidence):p.plan.shots[p.index];
 $("coach").hidden=true;$("capture").hidden=false;
 setProofAppearance(true);$("captureTitle").textContent="Foto-Check";
 $("captureSub").textContent=p.index?"Drehe nur den ganzen Würfel zur nächsten Ansicht.":"Zeige dein Ergebnis in der angegebenen Haltung.";
 $("scanPill").textContent=p.flexible?p.evidence.filter(c=>c>=0).length+"/54":(p.index+1)+" / "+p.plan.shots.length+" Fotos";
 $("requestPose").hidden=false;
 $("requestPose").innerHTML="<strong>Halte den Würfel genau so:</strong><div class='hold-colors'>"+poseHtml(v)+"</div>";
 const arr=viewState(p.flexible?P.infer(p.evidence).state:p.plan.expected,v);
 $("example").innerHTML=drawCube(arr,-1,false,{mark:p.plan.required.map(i=>v.map.indexOf(i)).filter(i=>i>=0)});
 resetPhoto();renderMode();
 msg(p.flexible?"Du hast anders oder weiter gedreht. Fotografiere die übrigen drei Seiten für deine XP.":p.index?"Weitere Ansicht fotografieren.":"Würfel fotografieren. Die App erkennt die Farben automatisch.");
 window.mobileCapture?.(false);
}
function cancelProof(){
 if(!proofSession)return;
 proofSession=null;setProofAppearance(false);resetPhoto();$("example").innerHTML=drawCube(sampleCube());$("capture").hidden=true;$("coach").hidden=false;renderMode();renderCoach();window.mobileProofReturn?.();
}
function endProof(){
 proofSession=null;setProofAppearance(false);resetPhoto();$("example").innerHTML=drawCube(sampleCube());
 $("capture").hidden=true;$("coach").hidden=false;renderMode();window.mobileProofReturn?.();
}
function openProofReview(raw,confidence,message="Vergleiche die Farben mit deinem Foto und korrigiere bei Bedarf einzelne Felder."){
 if(!proofSession||!photo)return;
 proofDraft={raw:raw.map((v,i)=>confidence[i]>=.68?v:-1),confidence:confidence.slice(),edited:false};
 $("captureTitle").textContent="Farben prüfen";$("requestPose").hidden=true;
 guided=true;resetGuide();window.mobileProofReview?.();
 msg(message,"");
}
function reviewProofPhoto(){
 if(!proofSession||!photo)return;
 visionAttempt++;$("approx").disabled=false;
 if(proofDraft){$("captureTitle").textContent="Farben prüfen";$("requestPose").hidden=true;renderInput();window.mobileProofReview?.();return}
 if(points.length===7){samplePhoto(true);return}
 openProofReview(Array(27).fill(-1),Array(27).fill(0),"Wähle die Farbe des markierten Feldes. Das Foto bleibt erhalten.");
}
function returnProofPhoto(){
 if(!proofSession)return;
 $("captureTitle").textContent="Foto-Check";$("requestPose").hidden=false;
 const p=proofSession;$("scanPill").textContent=p.flexible?p.evidence.filter(c=>c>=0).length+"/54":(p.index+1)+" / "+p.plan.shots.length+" Fotos";
 window.mobileProofPhoto?.();msg("Foto ansehen oder Farben erneut bearbeiten.");
}
function confirmProofColors(){
 if(!proofSession||!proofDraft||!photo)return;
 if(proofIssues().size){msg("Prüfe zuerst die markierten Mittelfarben.","error");return}
 if(proofDraft.raw.some(c=>c<0)){msg("Ergänze die fehlenden grauen Felder oder wähle Ohne XP weiter.","error");return}
 proofSession.manual=true;proofDraft.confidence=Array(27).fill(1);
 verifyProofPhoto(proofDraft.raw.slice(),proofDraft.confidence.slice());
}
function continueProofWithoutXP(){
 if(!proofSession||!proofDraft||!photo)return;
 const raw=proofDraft.raw,v=P.frameFor(centers,raw[4],raw[13],raw[22]);
 if(!v){msg("Bitte zuerst die drei Mittelfarben richtig eintragen.","error");return}
 let fresh=Array(54).fill(-1);
 Proof.visible(v).forEach((i,j)=>{if(raw[j]>=0)fresh[i]=centers.indexOf(raw[j])});
 const validate=s=>{const inferred=P.infer(s).state;if(inferred.every(c=>c>=0)&&window.FastCube)FastCube.read(inferred)};
 try{validate(fresh)}
 catch(e){msg("Einige Farben widersprechen sich. Korrigiere sie oder setze unsichere Felder auf Leer; danach geht es ohne XP weiter.","error");return}
 // Preserve the previous proof photo if both observations are compatible.
 const prior=proofSession.evidence;
 if(prior.some(c=>c>=0)){
  const merged=fresh.map((c,i)=>c<0?prior[i]:c);
  try{
   if(prior.some((c,i)=>c>=0&&merged[i]!==c))throw Error();
   validate(merged);fresh=merged;
  }catch(e){
   if(!confirm("Die Fotos widersprechen sich. Nur mit dem aktuellen Foto ohne XP weiterlernen?"))return;
  }
 }
 history=[];earned="Würfelstand manuell aktualisiert · ohne neue XP";saveSession(fresh,centers,v);endProof();resetPlayback();calculate(fresh,centers,v);
}
function verifyProofPhoto(raw,confidence){
 const p=proofSession;if(!p)return;
 if(photo&&raw.some((c,j)=>c<0||confidence[j]<.68)){
  openProofReview(raw,confidence,"Ergänze die Felder mit ? und bestätige das Foto.");return;
 }
 if(!p.flexible){
  const strict=Proof.verify(p.plan,p.index,raw,confidence,centers,p.evidence);
  if(strict.ok){
   p.evidence=strict.evidence;p.matched+=strict.matched;
   if(!strict.complete){p.index++;showProofShot();return}
   const evidence=p.evidence,manual=p.manual;endProof();completeTask(evidence,manual);return;
  }
 }
 // The predicted moves are only one possible route. Read the actual state
 // and ask for the remaining sides before rewarding an alternate outcome.
 const actual=Proof.readShot(raw,confidence,centers,p.evidence);
 if(!actual.ok){
  if(photo&&!proofDraft){openProofReview(raw,confidence,"Die Farben passen noch nicht zusammen. Vergleiche und korrigiere sie direkt am Würfel.")}
  else if(photo&&proofDraft){$("captureTitle").textContent="Farben prüfen";$("requestPose").hidden=true;window.mobileProofReview?.();msg(actual.reason+" Korrigiere die angezeigten Felder oder wähle Ohne XP weiter.","error")}
  else msg(actual.reason,"error");
  return;
 }
 p.flexible=true;p.evidence=actual.evidence;p.index++;
 if(!actual.complete){showProofShot();return}
 const fresh=actual.evidence.slice(),task=analysis.task,newView=actual.view;
 // There is no trustworthy inverse move sequence for an independently changed cube.
 history=[];awardVerified(fresh,fresh,task,true);if(p.manual)earned+=" · Foto manuell bestätigt";saveSession(fresh,centers,newView);endProof();resetPlayback();
 calculate(fresh,centers,newView);
}
function enterCapture(v=null,requested=false,correction=false){
 stopPlayback();proofSession=null;proofDraft=null;setProofAppearance(false);$("example").innerHTML=drawCube(sampleCube());editMode=correction;
 $("coach").hidden=true;$("capture").hidden=false;
 $("captureTitle").textContent=correction?"Aktuellen Würfel korrigieren":requested?"Drei neue sichtbare Seiten erfassen":"Drei sichtbare Seiten erfassen";
 $("captureSub").textContent=correction?"Korrigiere Vorder- und Rückansicht. Graue Felder kannst du ergänzen.":requested?"Drehe nur den ganzen Würfel in die angezeigte Lage.":"Halte den Würfel schräg vor die Kamera. Welche Farbe oben liegt, ist egal.";
 $("requestPose").hidden=!v;
 if(v){$("requestPose").innerHTML="<strong>Halte den Würfel so:</strong><div class='hold-colors'>"+poseHtml(v)+"</div>";let data=demoActual||observed||knowledge;input=P.visible.map(i=>{let c=data[v.map[i]];return c<0?-1:centers[c]});backInput=rearIndices.map(i=>{let c=data[v.map[i]];return c<0?-1:centers[c]})}
 else{input=Array(27).fill(-1);backInput=Array(27).fill(-1)}
 scans={front:emptyScan(),rear:emptyScan()};photoSide="front";guided=true;activeCell=-1;
 for(const side of ["front","rear"])for(const [i] of centerPairs)if(sideData(side)[i]>=0)scans[side].fixed.add(i);
 syncRearCenters();syncCenters("rear");resetPhoto();renderInput();msg(correction?"Falsche Felder korrigieren.":demoActual?"Demo: Die sichtbaren Farben sind bereits eingetragen.":"Foto wählen oder Farben antippen.");
 window.mobileCapture?.(correction);
}
function restart(force=false,keepMode=false){if(!force&&(knowledge||input.some(x=>x>=0)||backInput.some(x=>x>=0))&&!confirm("Möchtest du die aktuelle Erfassung löschen?"))return;if(worker){worker.terminate();worker=null;token++}proofSession=null;paidGoals=[];try{localStorage.removeItem(SESSION_KEY)}catch(e){}resetPlayback();centers=null;view=null;knowledge=null;observed=null;analysis=null;flat=[];cursor=0;demoActual=null;history=[];earned="";stats.series=0;saveStats();if(!keepMode){fastUnlocked=false;mode="video"}$("analyze").textContent="Lernen starten";enterCapture();renderMode()}
$("restart").onclick=()=>restart();$("newCube").onclick=()=>restart(true);$("clearColors").onclick=()=>{if(proofSession&&proofDraft){proofDraft.raw.fill(-1);proofDraft.confidence.fill(0);resetGuide();return}sideData(photoSide).fill(-1);scans[photoSide].unclear.clear();scans[photoSide].fixed.clear();
 syncCenters(photoSide);syncCenters(otherSide(photoSide));resetGuide();window.mobileScanStatus?.()};
for(const id of ["file","camera","replacePhoto"]){$(id).onchange=e=>{let file=e.target.files[0];if(!file)return;let url=URL.createObjectURL(file),img=new Image(),loadId=++photoLoadToken;img.onload=()=>{if(loadId!==photoLoadToken){URL.revokeObjectURL(url);return}photo=img;proofDraft=null;points=[];drag=-1;showPhoto();URL.revokeObjectURL(url);autoDetectPhoto()};img.onerror=()=>{if(loadId!==photoLoadToken){URL.revokeObjectURL(url);return}msg("Das Foto konnte nicht geladen werden. Verwende JPG, PNG oder WebP.","error");URL.revokeObjectURL(url)};img.src=url;e.target.value=""}}
function drawPhoto(){
 if(!photo)return;const cvs=$("canvas"),ctx=cvs.getContext("2d");let scale=Math.min(1,1000/Math.max(photo.width,photo.height));cvs.width=Math.round(photo.width*scale);cvs.height=Math.round(photo.height*scale);ctx.drawImage(photo,0,0,cvs.width,cvs.height);
 const paths=[[0,3,2,1],[1,2,5,4],[2,3,6,5]];ctx.strokeStyle="#fff";ctx.lineWidth=3;for(let path of paths){ctx.beginPath();path.filter(i=>i<points.length).forEach((i,j)=>j?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]));if(path.every(i=>i<points.length))ctx.closePath();ctx.stroke()}
 points.forEach((p,i)=>{ctx.beginPath();ctx.fillStyle="#17694e";ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.arc(...p,13,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";ctx.fillText(String(i+1),...p)});
 $("sample").disabled=points.length!==7;$("photoHint").textContent=points.length===7?"Sieben Punkte markiert":("Punkt "+(points.length+1)+" / 7");
 $("markerGuide").innerHTML=drawCube(sampleCube(),-1,true)+"<span>"+(points.length===7?"Automatisch erkannt. Bei Bedarf Ecken korrigieren.":("<strong>Punkt "+(points.length+1)+"</strong><br>"+markerLabels[points.length]))+"</span>";
}
function canvasPoint(e){const c=$("canvas"),r=c.getBoundingClientRect(),scale=Math.min(r.width/c.width,r.height/c.height);return [(e.clientX-r.left-(r.width-c.width*scale)/2)/scale,(e.clientY-r.top-(r.height-c.height*scale)/2)/scale]}
$("canvas").addEventListener("pointerdown",e=>{if(!photo)return;visionAttempt++;$("approx").disabled=false;$("markerGuide").hidden=false;let c=$("canvas"),p=canvasPoint(e);if(p[0]<0||p[1]<0||p[0]>=c.width||p[1]>=c.height)return;
 if(points.length===7){let ds=points.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1])),i=ds.indexOf(Math.min(...ds));drag=i;c.setPointerCapture(e.pointerId);points[i]=p;drawPhoto();return}
 points.push(p);drawPhoto();if(points.length===7)samplePhoto();
});
$("canvas").addEventListener("pointermove",e=>{if(drag<0)return;let p=canvasPoint(e),c=$("canvas");points[drag]=[Math.max(0,Math.min(c.width-1,p[0])),Math.max(0,Math.min(c.height-1,p[1]))];drawPhoto()});
$("canvas").addEventListener("pointerup",()=>{drag=-1});$("canvas").addEventListener("pointercancel",()=>{drag=-1});
$("clearPoints").onclick=()=>{visionAttempt++;$("approx").disabled=false;$("markerGuide").hidden=false;proofDraft=null;points=[];drawPhoto();msg("Tippe die 7 Eckpunkte nacheinander an.")};
function autoDetectPhoto(){
 if(!photo)return;
 const image=photo,loadId=photoLoadToken,attempt=++visionAttempt;
 $("markerGuide").hidden=true;$("approx").disabled=true;$("photoHint").textContent="Würfel wird erkannt …";
 msg("Suche den Würfel automatisch …");
 setTimeout(()=>{
  if(loadId!==photoLoadToken||photo!==image||attempt!==visionAttempt)return;
  try{
   const tmp=document.createElement("canvas"),ctx=tmp.getContext("2d",{willReadFrequently:true});
   const longest=Math.max(image.width,image.height);
   let candidate=null;
   // Resampling changes how the thin boundaries between facelets connect.
   // If the first scale is ambiguous, retry independently at another scale.
   for(const size of [420,320]){
    const scale=Math.min(1,size/longest);
    tmp.width=Math.round(image.width*scale);tmp.height=Math.round(image.height*scale);
    ctx.drawImage(image,0,0,tmp.width,tmp.height);
    const found=CubeVision.detect(ctx.getImageData(0,0,tmp.width,tmp.height).data,tmp.width,tmp.height);
    if(found&&(!candidate||!found.review||found.quality>candidate.quality))
     candidate={...found,width:tmp.width,height:tmp.height};
    if(candidate&&!candidate.review||longest<=320)break;
   }
   if(!candidate){
    $("photoHint").textContent="Ecken nicht eindeutig erkannt";$("markerGuide").hidden=false;
    if(proofSession)reviewProofPhoto();else msg("Würfel nicht eindeutig erkannt. Du kannst die Ecken oder Farben manuell eingeben.","error");
    return;
   }
   const c=$("canvas");points=candidate.points.map(([x,y])=>[x*c.width/candidate.width,y*c.height/candidate.height]);
   drawPhoto();$("photoHint").textContent=candidate.review?"Ecken prüfen":"Würfel automatisch erkannt";
   samplePhoto(candidate.review===true);
  }catch(e){if(proofSession)reviewProofPhoto();else msg("Automatische Erkennung unsicher. Bitte Ecken oder Farben manuell eingeben.","error")}
  finally{$("approx").disabled=false}
 },30);
}
$("approx").onclick=autoDetectPhoto;
function classify(r,g,b){
 const rn=r/255,gn=g/255,bn=b/255,m=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),d=m-min,s=m===0?0:d/m;let h=0;
 if(d){h=m===rn?((gn-bn)/d)%6:m===gn?(bn-rn)/d+2:(rn-gn)/d+4;h=(h*60+360)%360}
 if(m<.23||s<.26&&m<.48)return -1;if(s<.26)return 0;if(h<12||h>=335)return 2;if(h<41)return 3;if(h<75)return 1;if(h<175)return 4;if(h<285)return 5;return 2;
}
function homography(pts){
 let a=[];[[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{let [x,y]=pts[i];a.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});
 for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;if(Math.abs(a[p][i])<1e-8)throw Error("Ecken liegen zu nah beieinander.");[a[p],a[i]]=[a[i],a[p]];const q=a[i][i];a[i]=a[i].map(v=>v/q);for(let j=0;j<8;j++)if(j!==i){let k=a[j][i];a[j]=a[j].map((v,l)=>v-k*a[i][l])}}
 const k=a.map(x=>x[8]);return (u,v)=>{let den=k[6]*u+k[7]*v+1;return [(k[0]*u+k[1]*v+k[2])/den,(k[3]*u+k[4]*v+k[5])/den]};
}
function samplePhoto(review=false){
 if(!photo||points.length!==7)return;try{
 const tmp=document.createElement("canvas"),c=$("canvas");tmp.width=c.width;tmp.height=c.height;const ctx=tmp.getContext("2d",{willReadFrequently:true});ctx.drawImage(photo,0,0,tmp.width,tmp.height);
 const {raw:recognized,confidence}=CubeVision.readColors(ctx.getImageData(0,0,tmp.width,tmp.height).data,tmp.width,tmp.height,points);
 if(proofSession){
  proofDraft=null;
  if(review===true)openProofReview(recognized,confidence,"Prüfe die erkannten Farben. Ergänze Felder mit ? und bestätige das Foto.");
  else verifyProofPhoto(recognized,confidence);
  return;
 }
 applyPhotoScan(recognized,confidence);
 }catch(e){if(proofSession&&photo)openProofReview(Array(27).fill(-1),Array(27).fill(0),"Foto konnte nicht automatisch gelesen werden. Trage die Farben direkt ein.");else msg("Foto konnte nicht ausgewertet werden: "+e.message,"error")}
}
$("sample").onclick=samplePhoto;
function analyzeInput(fresh=false){
 if(proofSession||worker||[input[4],input[13],input[22]].some(x=>x<0))return;let candidateCenters=centers,candidateView=view,known=observed,replace=fresh||editMode||!known;
 try{
 if(conflicts("front").length||conflicts("rear").length)throw Error("Prüfe die markierten Mittelfarben vorne und hinten. Sie müssen gegenüberliegen.");
 if(replace){let frame=P.initialFrame(input[4],input[13],input[22]);candidateCenters=frame.centers;candidateView=frame.view;known=Array(54).fill(-1)}
 else{candidateView=P.frameFor(centers,input[4],input[13],input[22]);if(!candidateView)throw Error("Die drei Mittelfarben passen nicht zum bisherigen Würfel. Prüfe sie oder starte mit dieser Aufnahme neu.");known=observed.slice()}
 for(let [values,indices] of [[input,P.visible],[backInput,rearIndices]])for(let j=0;j<27;j++){
  if(values[j]<0)continue;let i=candidateView.map[indices[j]],color=candidateCenters.indexOf(values[j]);
  if(C.stickers[i].r===1&&C.stickers[i].c===1&&color!==C.stickers[i].f)throw Error("Die Mittelfarben der Rückansicht stimmen nicht mit der Vorderansicht überein. Prüfe die Gegenfarben.");
  if(!replace&&knowledge[i]>=0&&knowledge[i]!==color)throw Error("Das Foto widerspricht dem bisher erfassten Zustand. Prüfe Farben und ausgeführte Züge oder berechne den korrigierten Zustand neu.");
  known[i]=color;
 }
 if(replace&&observed)history=[];
 calculate(known,candidateCenters,candidateView,true);
 }catch(e){msg(e.message,"error");if(knowledge){let b=document.createElement("button");b.className="btn secondary";b.textContent="Korrigierten Zustand neu berechnen";b.style.marginTop="8px";b.onclick=()=>{demoActual=null;analyzeInput(true)};$("captureMessage").appendChild(b)}}
}
$("analyze").onclick=()=>analyzeInput();
function calculate(known,cs,v,fromCapture=false){
 if(worker)return;stopPlayback();if(mode==="fast"&&!fastUnlocked)mode="video";const id=++token;
 if(fromCapture){$("analyze").textContent=mode==="fast"?"Suche kurze Lösung …":"Analysiere Würfel …";msg(mode==="fast"?"Ich prüfe, ob der Würfel vollständig bestimmt ist, und suche kurze Zugfolgen.":"Ich suche am eigenen Würfel eine passende Lernaufgabe.")}
 else{$("doneMove").disabled=true;$("prevMove").disabled=true;$("doneMove").textContent="Berechne nächste Aufgabe …"}
 worker=new Worker("partial-worker.js");renderMode();renderInput();
 function finish(){worker?.terminate();worker=null;$("analyze").textContent=mode==="fast"?"Schnelllösung berechnen":"Lernen starten";$("doneMove").textContent="Aufgabe erledigt";$("doneMove").disabled=false;renderMode();renderInput()}
 worker.onmessage=e=>{if(id!==token)return;finish();if(!e.data.ok){
 if(fromCapture)msg(e.data.error,"error");
 else{enterCapture(v,true,true);msg(e.data.error+" Prüfe den aktuellen Würfel.","error")}
 return}
 centers=cs;observed=known.slice();analysis=e.data.result;view=analysis.task?.view||v;knowledge=analysis.state;flat=[];cursor=0;resetPlayback();editMode=false;
 analysis.segments.forEach((seg,j)=>seg.seq.forEach((m,k)=>flat.push({move:m,stage:seg.stage,seg:j,index:k})));
 $("capture").hidden=true;$("coach").hidden=false;saveSession();renderCoach();
 };
 worker.onerror=()=>{if(id!==token)return;finish();if(fromCapture)msg("Die Analyse wurde unterbrochen. Versuche es erneut.","error");else {enterCapture(v,true,true);msg("Die Analyse wurde unterbrochen. Prüfe die Farben erneut.","error")}};
 worker.postMessage({state:known,mode});
}
function setDemo(){
 if(worker||proofSession)return;if(knowledge&&!confirm("Möchtest du die aktuelle Erfassung durch einen Demo-Würfel ersetzen?"))return;
 restart(true,true);demoActual=C.scramble(20);centers=DEMO.slice();view=P.maps.find(v=>v.top===0&&v.front===2);input=P.visible.map(i=>centers[demoActual[view.map[i]]]);if(mode==="fast")backInput=rearIndices.map(i=>centers[demoActual[view.map[i]]]);syncRearCenters();renderInput();msg("Demo-Würfel: Die drei sichtbaren Seiten sind bereits eingetragen.","success");analyzeInput()
}
$("demo").onclick=setDemo;
function displayMove(m,v=view){const cf=C.FACE.indexOf(m[0]),f=Math.floor(v.map.indexOf(cf*9+4)/9);return C.FACE[f]+m.slice(1)}
function pieceIndices(i){return i==null?[]:C.cubies[C.pieceId[i]]}
function localPiece(i,v){return pieceIndices(i).map(j=>v.map.indexOf(j))}
function pieceColors(t){return pieceIndices(t).map(i=>centers[C.solved[i]])}
function renderCoach(){
 if(!analysis)return;let first=flat[cursor],complete=analysis.complete,needScan=!!analysis.scan&&!first,stage=first?.stage??analysis.stage??6,fast=mode==="fast";
 $("turnLayout").hidden=!first;$("scanRequest").hidden=!needScan;$("finished").hidden=!complete;$("checkPhoto").hidden=complete||needScan;$("editColors").hidden=complete;
 $("lessonCard").hidden=!first||fast||!analysis.task;$("earnedBanner").hidden=!earned;$("earnedBanner").textContent=earned;$("earnedNotice").hidden=!earned||(dismissedEarned===earned&&dismissedAnalysis===analysis);
 $("coachLabel").textContent=demoActual?"DEMO-ÜBUNG":complete?"LÖSUNG ABGESCHLOSSEN":needScan?"ZUSTAND ERGÄNZEN":fast?"SCHNELLLÖSUNG":"DEINE LERNAUFGABE";
 $("phaseTitle").textContent=complete?"Geschafft!":fast?"Direkte Lösung":C.names[stage];
 $("phaseText").textContent=complete?"Alle sechs Seiten sind gelöst!":fast?needScan?"Für eine kurze, verifizierbare Gesamtlösung brauche ich den vollständigen Würfelzustand.":analysis.method==="fallback"?"Die Kurzsuche erreichte ihr Zeitlimit. Eine gültige Ersatzlösung steht bereit.":analysis.optimal?"Kürzeste Zugfolge mathematisch nachgewiesen.":"Berechnete kurze Zugfolge. Ein globales Minimum ist nicht garantiert.":C.descriptions[stage];
 $("stageProgress").classList.toggle("fast-mode",fast);
 $("stageProgress").innerHTML=fast?'<div class="fast-progress"><span>'+(needScan?"Vollständigen Zustand ergänzen":complete?"Alle Züge abgeschlossen":(cursor+" / "+flat.length+" Züge ausgeführt"))+'</span><span>'+(analysis.optimal?"Optimum nachgewiesen":analysis.full?flat.length+" Züge":"")+'</span></div>':C.names.map((n,i)=>'<div class="stage-item '+(i<stage||complete?'complete':i===stage?'active':'')+'"><i></i>'+n+'</div>').join("");
 $("prevMove").disabled=!history.length||!!worker;$("scanBack").disabled=!history.length||!!worker;$("doneBack").disabled=!history.length||!!worker;
 if(needScan){$("nextPose").innerHTML=poseHtml(analysis.scan);$("nextCube").innerHTML=drawCube(viewState(knowledge,analysis.scan));$("scanReason").textContent=fast?"Fehlende Farben erfassen.":"Ganzen Würfel wie gezeigt drehen.";window.mobileCoach?.();return}
 if(complete){$("solvedCube").innerHTML=drawCube(viewState(knowledge));window.mobileCoach?.();return}
 if(!first)return;
 const moves=groupMoves(),len=moves.length,ended=playHead>=len,task=analysis.task;
 const arr=viewState(knowledge),rear=backView(view);
 const pick=task?.current!=null&&playHead===0&&!quizFound&&!playing;
 const turned=v=>window.mobileLook?.(v)??v;
 for(const [id,v] of [["cube",turned(view)],["rearCube",turned(rear)]]){
  const marks=hintShown||quizFound?localPiece(task?.current,v):[];
  $(id).innerHTML=Tutor.frame(viewState(knowledge,v),null,0,{mark:marks,pick:pick?v.map:null,still:true});
  if(id==="cube")$("flatCube").innerHTML=Flat.draw(arr,Flat.face,{mark:hintShown||quizFound?localPiece(task?.current,view):[],pick:pick?v.map:null});
 }
 if(pick)for(let el of [$("cube"),$("rearCube"),$("flatCube")])el.querySelectorAll("[data-pick]").forEach(poly=>{let fn=()=>{if(C.pieceId[+poly.dataset.pick]===C.pieceId[task.current]){quizFound=true}else{quizWrong=true}renderCoach()};poly.onclick=fn;poly.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}}});
 $("poseTitle").textContent=name(arr[4])+" oben, "+name(arr[22])+" links";$("poseColors").innerHTML=poseHtml(view);$("preview").textContent=ended?"Start":"Ziel";$("preview").setAttribute("aria-label",ended?"Startansicht anzeigen":"Zielansicht anzeigen");
 $("poseHint").textContent="Orientiere dich an den drei gezeigten Mitten. "+(ended?"Das ist die Vorschau des Ziels – vergleiche mit deinem echten Würfel.":"Beim Drehen bleibt der restliche Würfel in deiner Hand stehen.");
 const n=knowledge.filter(v=>v>=0).length;$("knowledge").textContent=analysis.full?"Vollständiger Zustand eindeutig bestätigt.":n+" von 54 Farbflächen bekannt oder eindeutig abgeleitet. Graue Felder sind unbekannt.";
 $("playToggle").textContent=playing?"Ⅱ Pause":playHead&&!ended?"▶ Ab hier":"▶ Alle Züge";
 $("playPrev").disabled=playHead===0||playing;$("playNext").disabled=ended||playing;
 $("playPosition").textContent=ended?"Ziel":("Zug "+(playHead+1)+" / "+len);$("playProgress").style.width=(playHead/len*100)+"%";
 $("alignPreview").hidden=!task?.alignCount;$("alignPreview").textContent="Zwischenziel ansehen";
 $("videoJump").hidden=fast;$("videoJump").href="https://youtu.be/HYyrneUsJ88?t="+(C.times[stage]||0);
 $("doneMove").disabled=!!worker;$("doneMove").textContent=fast?"Zugfolge erledigt":demoActual?"Demo-Aufgabe beenden":"Foto-Check · XP";
 if(task&&!fast)Tutor.lesson(task,stage,moves);window.mobileCoach?.();
}
$("playSpeed").onchange=()=>{if(playing){clearTimeout(playTimer);window.cancelTutorMotion?.();schedulePlay()}};
$("preview").onclick=()=>setHead(playHead>=groupMoves().length?0:groupMoves().length);
function back(){
 if(worker||!history.length)return;let h=history.at(-1),undo=h.moves.slice().reverse().map(inverse),undoText=undo.map(m=>notation(displayMove(m,h.view))).join(" ");
 if(!confirm("Falls du die letzte Aufgabe bereits am echten Würfel ausgeführt hast, halte ihn wie zuvor ("+name(h.centers[h.view.top])+" oben, "+name(h.centers[h.view.front])+" vorne links) und führe die umgekehrte Zugfolge aus: "+undoText+". Möchtest du dann zur vorherigen Aufgabe zurückkehren?"))return;
 history.pop();({centers,view,knowledge,observed,analysis,flat,cursor,demoActual,mode}=h);if(h.stats){stats=h.stats;saveStats()}if(h.paidGoals)paidGoals=h.paidGoals;saveSession();earned="";resetPlayback();renderMode();$("coach").hidden=false;$("capture").hidden=true;renderCoach()
}
$("prevMove").onclick=back;$("scanBack").onclick=back;$("doneBack").onclick=back;
function completeTask(evidence=null,manual=false){
 if(!flat[cursor]||worker)return;
 const seq=groupMoves(),end=groupEnd();stopPlayback();
 if(mode==="video"&&!demoActual&&!evidence)return; // Only the photo verifier can complete a real learning task.
 history.push({moves:seq,centers:centers.slice(),view,knowledge:knowledge.slice(),observed:observed.slice(),analysis,flat,cursor,demoActual:demoActual?.slice()||null,mode,stats:{...stats},paidGoals:paidGoals.slice()});
 knowledge=C.run(knowledge,seq);observed=C.run(observed,seq);if(demoActual)demoActual=C.run(demoActual,seq);
 if(evidence){observed=observed.map((v,i)=>evidence[i]>=0?evidence[i]:v);awardVerified(P.infer(observed).state,evidence,analysis.task);if(manual)earned+=" · Foto manuell bestätigt";saveSession()}
 else if(mode==="video"&&demoActual)earned="✓ Demo-Aufgabe geschafft · keine XP ohne echtes Foto";
 if(mode==="fast")saveSession();
 cursor=end;resetPlayback();
 if(mode==="fast"&&cursor<flat.length){renderCoach();return}
 if(mode==="fast"&&analysis.full){analysis={...analysis,complete:true,scan:null,stage:-1};renderCoach();return}
 calculate(observed,centers,view);
}
$("doneMove").onclick=()=>{
 if(!flat[cursor]||worker||proofSession)return;
 if(mode==="video"&&!demoActual)startProof();else completeTask();
};
$("takeNext").onclick=()=>{if(!worker)enterCapture(analysis.scan,true)};$("checkPhoto").onclick=()=>{if(worker||proofSession)return;if(mode==="video"&&!demoActual&&analysis?.task&&flat[cursor])startProof();else enterCapture(view,false)};
$("editColors").onclick=()=>{if(worker||proofSession)return;enterCapture(view,false,true)};
$("canvas").style.touchAction="none";
renderInput();showPhoto();renderMode();
