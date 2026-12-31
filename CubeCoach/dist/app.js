"use strict";
const $=id=>document.getElementById(id);
const COLORS=["#f8f8ef","#f4d328","#d83e39","#f48b32","#31a469","#3679d6"];
const CN=["Weiß","Gelb","Rot","Orange","Grün","Blau"];
const FACE_NAMES=["Oben","Rechts","Vorne","Unten","Links","Hinten"];
const FACE_LONG=["Oberseite","Rechte Seite","Vorderseite","Unterseite","Linke Seite","Rückseite"];
const CENTER_DEMO=[1,3,4,0,2,5], order=[2,1,5,4,0,3], EMPTY="#a5afb2";
let raw=Array(54).fill(-1), face=2, paint=0, photo=null, points=[], photoScale=1, tab="scan";
let centers=CENTER_DEMO, initial=null, steps=[], flat=[], states=[], cursor=0, previewAfter=false, worker=null, request=0;
try{let stored=JSON.parse(localStorage.getItem("cube-coach-stickers-v1"));if(Array.isArray(stored)&&stored.length===54&&stored.every(n=>Number.isInteger(n)&&n>=-1&&n<6))raw=stored}catch(e){}
function save(){try{localStorage.setItem("cube-coach-stickers-v1",JSON.stringify(raw))}catch(e){}}
function col(v){return COLORS[v]||EMPTY}
function name(v){return CN[v]||"unbekannt"}
function faceCount(f){return raw.slice(f*9,f*9+9).filter(v=>v>=0).length}
function setTab(t){tab=t;document.querySelectorAll(".tab").forEach(el=>{el.classList.toggle("active",el.dataset.tab===t);el.setAttribute("aria-selected",el.dataset.tab===t)});document.querySelectorAll(".view").forEach(el=>el.hidden=el.id!==t);if(t==="coach")renderCoach()}
document.querySelectorAll(".tab").forEach(el=>el.onclick=()=>setTab(el.dataset.tab));
$("home").onclick=e=>{e.preventDefault();setTab("scan");window.scrollTo({top:0,behavior:"smooth"})};
function sideHint(f){const top=raw[4]>=0?name(raw[4]):"Gelb",front=raw[22]>=0?name(raw[22]):"Grün",back=raw[49]>=0?name(raw[49]):"gegenüber von Grün";
 return [
  "Kippe den Würfel so, dass die gelbe Fläche zu dir schaut. Die Rückseite ("+back+") zeigt nach oben, "+front+" liegt unten.",
  "Drehe den gesamten Würfel von der grünen Vorderseite aus nach links, bis die rechte Seite zu dir zeigt. "+top+" bleibt oben.",
  "Halte den Würfel mit gelbem Mittelstein oben und grünem Mittelstein zu dir. Fotografiere die grüne Vorderseite.",
  "Kippe den Würfel so, dass die weiße Fläche zu dir schaut. "+front+" liegt oben, die Rückseite unten.",
  "Drehe den gesamten Würfel nach rechts, bis die linke Seite der grünen Vorderseite zu dir zeigt. "+top+" bleibt oben.",
  "Drehe den Würfel um 180° von der grünen Vorderseite aus. "+top+" bleibt oben."
 ][f]}
function faceSelect(f){face=f;points=[];drawPhoto();renderScan()}
function renderPalette(){ $("palette").innerHTML=CN.map((n,i)=>'<button class="swatch '+(i===paint?'selected':'')+'" data-color="'+i+'" aria-label="'+n+'" aria-pressed="'+(i===paint)+'"><i style="background:'+COLORS[i]+'"></i>'+n+'</button>').join("");$("palette").querySelectorAll("button").forEach(b=>b.onclick=()=>{paint=+b.dataset.color;renderPalette()})}
function renderNet(el,arr,clickable=false,selected=-1,highlight=-1){
 const coords=[[2,1],[3,2],[2,2],[2,3],[1,2],[4,2]];
 el.innerHTML=FACE_LONG.map((n,f)=>'<div class="net-face '+(f===selected||f===highlight?'selected':'')+'" style="grid-column:'+coords[f][0]+';grid-row:'+coords[f][1]+'"><div class="net-grid '+(clickable?'clickable':'')+'" '+(clickable?'role="button" tabindex="0"':'')+' data-face="'+f+'" aria-label="'+n+'">'+arr.slice(f*9,f*9+9).map(v=>'<i style="background:'+col(v)+'"></i>').join("")+'</div>'+FACE_NAMES[f]+'</div>').join("");
 if(clickable)el.querySelectorAll(".net-grid").forEach(b=>{b.onclick=()=>faceSelect(+b.dataset.face);b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();faceSelect(+b.dataset.face)}}})
}
function message(s,kind=""){let el=$("scanMessage");el.textContent=s;el.className="notice "+kind}
function renderScan(){
 const n=raw.filter(v=>v>=0).length,done=order.filter(f=>faceCount(f)===9).length,pos=order.indexOf(face);
 $("filledCount").textContent=n+" von 54 Farben erfasst";$("faceCount").textContent=done+" / 6 Seiten";$("progressFill").style.width=(n/54*100)+"%";
 $("faceTitle").textContent=FACE_LONG[face];$("editTitle").textContent=FACE_LONG[face];$("faceNumber").textContent=(pos+1)+" von 6";
 $("faceTabs").innerHTML=order.map(f=>'<button class="face-tab '+(f===face?'active ':'')+(faceCount(f)===9?'complete':'')+'" data-face="'+f+'">'+FACE_NAMES[f]+'<b>'+(faceCount(f)===9?'✓':faceCount(f)+"/9")+'</b></button>').join("");$("faceTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>faceSelect(+b.dataset.face));
 $("orientation").textContent=sideHint(face);
 $("faceDone").textContent=faceCount(face)+" / 9";
 const t=face===0?5:face===3?2:0,b=face===0?2:face===3?5:3;
 $("topNeighbor").textContent="Obere Kante: "+(raw[t*9+4]>=0?name(raw[t*9+4]):(t===0?"Gelb":t===2?"Grün":"Rückseite"));
 $("bottomNeighbor").textContent="Untere Kante: "+(raw[b*9+4]>=0?name(raw[b*9+4]):(b===3?"Weiß":b===2?"Grün":"Rückseite"));
 $("faceGrid").innerHTML=raw.slice(face*9,face*9+9).map((v,i)=>'<button aria-label="Feld '+(i+1)+', '+name(v)+'" class="sticker '+(v<0?'blank ':'')+(i===4?'center':'')+'" data-idx="'+i+'" style="background:'+col(v)+'">'+(v<0?"?":"")+'</button>').join("");
 $("faceGrid").querySelectorAll("button").forEach(b=>b.onclick=()=>{raw[face*9+(+b.dataset.idx)]=paint;save();renderScan();message("Farbe geändert. Prüfe jede Seite, bevor du die Lösung berechnest.")});
 renderPalette();renderNet($("scanNet"),raw,true,face);
 const counts=CN.map((_,i)=>raw.filter(v=>v===i).length);
 $("colorCounts").innerHTML=CN.map((n,i)=>'<div class="count '+(counts[i]===9?'good':counts[i]>9?'bad':'')+'"><i style="background:'+col(i)+'"></i>'+n+'<strong>'+counts[i]+'/9</strong></div>').join("");
 $("calculate").disabled=n!==54||counts.some(c=>c!==9)||worker!==null;
 $("nextFace").textContent=pos===5?"Zur ersten Seite":"Nächste Seite";
 if(n===54&&counts.some(c=>c!==9))message("Die Farbanzahlen stimmen noch nicht. Jede Farbe muss genau neunmal vorkommen.","error");
}
$("nextFace").onclick=()=>faceSelect(order[(order.indexOf(face)+1)%6]);
$("clearFace").onclick=()=>{raw.fill(-1,face*9,face*9+9);save();renderScan();message("Seiteneingabe geleert.")};
function reset(){if(raw.some(v=>v>=0)&&!confirm("Möchtest du alle erfassten Farben und die aktuelle Lösung löschen?"))return;clearAll()}
function clearAll(){if(worker){worker.terminate();worker=null;request++}raw=Array(54).fill(-1);initial=null;flat=[];states=[];steps=[];cursor=0;photo=null;points=[];face=2;save();showPhoto();renderScan();message("Für eine exakte Lösung benötigt die App alle 54 Farben. Unbekannte Seiten werden nicht geraten.");setTab("scan")}
$("reset").onclick=reset;$("newCube").onclick=clearAll;
function showPhoto(){ $("photoEmpty").hidden=!!photo;$("photoBox").hidden=!photo;drawPhoto()}
for(const id of ["photoFile","cameraFile","replacePhoto"]){$(id).onchange=e=>{let file=e.target.files[0];if(!file)return;let url=URL.createObjectURL(file),img=new Image();img.onload=()=>{photo=img;points=[];showPhoto();message("Foto geladen. Markiere die vier Außenecken der gewünschten Seite.");URL.revokeObjectURL(url)};img.onerror=()=>{message("Dieses Bildformat konnte nicht geladen werden. Bitte verwende JPG, PNG oder WebP.","error");URL.revokeObjectURL(url)};img.src=url;e.target.value=""}}
function drawPhoto(){
 if(!photo)return;const cvs=$("photoCanvas"),ctx=cvs.getContext("2d");photoScale=Math.min(1,900/Math.max(photo.width,photo.height));cvs.width=Math.round(photo.width*photoScale);cvs.height=Math.round(photo.height*photoScale);
 ctx.drawImage(photo,0,0,cvs.width,cvs.height);
 if(points.length){ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));if(points.length===4)ctx.closePath();ctx.stroke();points.forEach((p,i)=>{ctx.beginPath();ctx.fillStyle="#17694e";ctx.arc(...p,13,0,Math.PI*2);ctx.fill();ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";ctx.fillText(String(i+1),...p)})}
 $("sample").disabled=points.length!==4;$("photoHint").textContent=points.length===4?"Vier Ecken markiert – Farben erkennen":("Ecke "+(points.length+1)+" / 4 markieren");
}
$("photoCanvas").onclick=e=>{if(!photo)return;const r=e.currentTarget.getBoundingClientRect(),c=e.currentTarget;
 // Account for object-fit:contain when portrait images are constrained by max-height.
 const scale=Math.min(r.width/c.width,r.height/c.height),w=c.width*scale,h=c.height*scale,x=(e.clientX-r.left-(r.width-w)/2)/scale,y=(e.clientY-r.top-(r.height-h)/2)/scale;
 if(x<0||y<0||x>=c.width||y>=c.height)return;
 if(points.length===4)points=[];points.push([x,y]);drawPhoto()};
$("clearPoints").onclick=()=>{points=[];drawPhoto()};
function classify(r,g,b){
 const rn=r/255,gn=g/255,bn=b/255,m=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),d=m-min,s=m===0?0:d/m;let h=0;
 if(d){h=m===rn?((gn-bn)/d)%6:m===gn?(bn-rn)/d+2:(rn-gn)/d+4;h=(h*60+360)%360}
 if(s<.26)return 0;
 if(h<12||h>=335)return 2;if(h<41)return 3;if(h<75)return 1;if(h<175)return 4;if(h<285)return 5;return 2;
}
function homography(pts){
 let a=[];[[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{let [x,y]=pts[i];a.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});
 for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;if(Math.abs(a[p][i])<1e-8)throw Error("Ecken liegen zu nah beieinander.");[a[p],a[i]]=[a[i],a[p]];const q=a[i][i];a[i]=a[i].map(v=>v/q);for(let j=0;j<8;j++)if(j!==i){let k=a[j][i];a[j]=a[j].map((v,l)=>v-k*a[i][l])}}
 const k=a.map(x=>x[8]);return (u,v)=>{let den=k[6]*u+k[7]*v+1;return [(k[0]*u+k[1]*v+k[2])/den,(k[3]*u+k[4]*v+k[5])/den]};
}
function samplePhoto(){
 if(!photo||points.length!==4)return;try{
 const project=homography(points),tmp=document.createElement("canvas"),c=$("photoCanvas");tmp.width=c.width;tmp.height=c.height;const ctx=tmp.getContext("2d",{willReadFrequently:true});ctx.drawImage(photo,0,0,tmp.width,tmp.height);let pixels=ctx.getImageData(0,0,tmp.width,tmp.height).data;
 let recognized=[];
 for(let r=0;r<3;r++)for(let c=0;c<3;c++){
 let votes=Array(6).fill(0);
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
 let [x,y]=project((c+.5+dx*.055)/3,(r+.5+dy*.055)/3);x=Math.max(0,Math.min(tmp.width-1,Math.round(x)));y=Math.max(0,Math.min(tmp.height-1,Math.round(y)));
 const i=(y*tmp.width+x)*4;votes[classify(pixels[i],pixels[i+1],pixels[i+2])]++;
 }recognized.push(votes.indexOf(Math.max(...votes)));
 }
 raw.splice(face*9,9,...recognized);save();renderScan();message("Neun Farben aus dem Foto geschätzt. Vergleiche die Farbfelder mit deinem Würfel und korrigiere Abweichungen.", "success");
 }catch(e){message("Foto konnte nicht ausgewertet werden: "+e.message,"error")}
}
$("sample").onclick=samplePhoto;$("centerSample").onclick=()=>{if(!photo)return;let c=$("photoCanvas"),size=Math.min(c.width,c.height)*.88,x=(c.width-size)/2,y=(c.height-size)/2;points=[[x,y],[x+size,y],[x+size,y+size],[x,y+size]];drawPhoto();samplePhoto()};
function startSolver(){
 if(worker)return;try{centers=Array.from({length:6},(_,f)=>raw[f*9+4]);if(new Set(centers).size!==6)throw Error("Die sechs Mittelfarben müssen verschieden sein.");if(centers[0]!==1||centers[3]!==0||centers[2]!==4)throw Error("Bei der Erfassung muss Gelb oben, Weiß unten und Grün vorne sein. Prüfe die Seiten und ihre Ausrichtung.");
 const input=raw.map(v=>centers.indexOf(v));Cube.locate(input);const id=++request;
 $("calculate").disabled=true;$("calculate").textContent="Lösung wird berechnet …";message("Analysiere die einzelnen Steine und berechne die Züge für jede Phase.");
 worker=new Worker("worker.js");worker.onmessage=e=>{if(id!==request)return;worker.terminate();worker=null;$("calculate").textContent="Lösung berechnen";renderScan();if(!e.data.ok){message(e.data.error,"error");return}initial=input;steps=e.data.segments;buildTimeline();message("Lösung berechnet.","success");setTab("coach");window.scrollTo({top:0,behavior:"smooth"})};
 worker.onerror=()=>{worker?.terminate();worker=null;$("calculate").textContent="Lösung berechnen";renderScan();message("Die Berechnung wurde unterbrochen. Versuche es erneut.","error")};worker.postMessage(input)
 }catch(e){message(e.message,"error")}
}
$("calculate").onclick=startSolver;
function demo(){if(worker){worker.terminate();worker=null;request++}centers=CENTER_DEMO.slice();raw=Cube.scramble(20).map(v=>centers[v]);save();face=2;renderScan();setTab("scan");startSolver()}
$("demo").onclick=demo;$("coachDemo").onclick=demo;$("startScan").onclick=()=>setTab("scan");$("rescan").onclick=()=>{setTab("scan");message("Korrigiere bei Bedarf die Farben. Für eine neue aktuelle Position erfasse den Würfel entsprechend neu.")};
const flipFaces=[3,1,5,0,4,2],geomKey=(p,n)=>p.join(",")+"|"+n.join(","),geomMap=new Map(Cube.stickers.map((s,i)=>[geomKey(s.p,s.n),i]));
const flipIdx=Cube.stickers.map(s=>geomMap.get(geomKey([s.p[0],-s.p[1],-s.p[2]],[s.n[0],-s.n[1],-s.n[2]])));
function isFlip(stage){return stage===0||stage===6}
function orientState(state,stage){let a=state.map(c=>centers[c]);if(!isFlip(stage))return a;let out=Array(54);flipIdx.forEach((j,i)=>out[j]=a[i]);return out}
function orientMove(m,stage){let f=Cube.FACE.indexOf(m[0]);return isFlip(stage)?Cube.FACE[flipFaces[f]]+m.slice(1):m}
function notation(m){return m.replaceAll("'","′")}
function buildTimeline(){flat=[];states=[initial.slice()];steps.forEach((seg,j)=>seg.seq.forEach((m,k)=>{flat.push({stage:seg.stage,move:m,seg:j,index:k});states.push(Cube.apply(states.at(-1),m))}));cursor=0;previewAfter=false}
function bilinear(a,b,c,d,u,v){return [a[0]*(1-u)*(1-v)+b[0]*u*(1-v)+c[0]*u*v+d[0]*(1-u)*v,a[1]*(1-u)*(1-v)+b[1]*u*(1-v)+c[1]*u*v+d[1]*(1-u)*v]}
function drawCube(arr,highlight=-1){
 let panels=[{f:0,pts:[[120,10],[222,64],[120,118],[18,64]]},{f:2,pts:[[18,64],[120,118],[120,222],[18,168]]},{f:1,pts:[[120,118],[222,64],[222,168],[120,222]]}];
 return '<svg viewBox="0 0 240 230" role="img" aria-label="Dreidimensionale Würfelansicht von oben, vorne und rechts">'+panels.map(({f,pts})=>{
 let outline=pts.map(p=>p.join(",")).join(" "),s='<polygon points="'+outline+'" fill="#202c31" stroke="#202c31" stroke-width="8" stroke-linejoin="round"/>';
 for(let r=0;r<3;r++)for(let c=0;c<3;c++){
 const corners=[[c+.065,r+.065],[c+.935,r+.065],[c+.935,r+.935],[c+.065,r+.935]].map(([u,v])=>bilinear(...pts,u/3,v/3).join(",")).join(" ");
 s+='<polygon points="'+corners+'" fill="'+col(arr[f*9+r*3+c])+'" stroke="#0000000c" stroke-width=".6" stroke-linejoin="round"/>';
 }if(highlight===f)s+='<polygon points="'+outline+'" fill="none" stroke="#ffe0a2" stroke-width="3" stroke-linejoin="round"/>';return s;
 }).join("")+'</svg>';
}
function moveGraphic(arr,f,m){const is2=m.endsWith("2"),counter=m.endsWith("'"),d=counter?"M 88 16 A 72 72 0 0 0 16 88":"M 88 16 A 72 72 0 0 1 160 88",arrow=counter?"16,88 8,72 25,73":"160,88 151,73 168,72";return '<svg viewBox="0 0 176 174" role="img" aria-label="Drehung '+FACE_NAMES[f]+'"><rect x="30" y="34" width="116" height="116" rx="9" fill="#24333a"/>'+arr.slice(f*9,f*9+9).map((v,i)=>'<rect x="'+(35+i%3*37)+'" y="'+(39+Math.floor(i/3)*37)+'" width="32" height="32" rx="4" fill="'+col(v)+'"/>').join("")+'<path d="'+d+'" stroke="#17694e" stroke-width="5" fill="none" stroke-linecap="round"/><polygon points="'+arrow+'" fill="#17694e"/><rect x="66" y="1" width="44" height="22" rx="11" fill="#eaf4ed"/><text x="88" y="16" text-anchor="middle" fill="#17694e" font-size="12" font-weight="800">'+(is2?"180°":"90°")+'</text></svg>'}
function renderCoach(){
 $("coachEmpty").hidden=!!initial;$("coachActive").hidden=!initial;if(!initial)return;
 let complete=cursor>=flat.length, item=flat[cursor], stage=complete?6:item.stage;
 $("doneCard").hidden=!complete;document.querySelector(".move-card").hidden=complete;
 let actual=orientState(states[Math.min(cursor+(previewAfter&&!complete?1:0),states.length-1)],stage);
 $("coachLabel").textContent=complete?"LÖSUNG ABGESCHLOSSEN":"DEIN NÄCHSTER ZUG";
 $("coachTitle").textContent=complete?"Würfel gelöst":Cube.names[stage];$("phaseDescription").textContent=complete?"Dein virtueller Würfel ist vollständig gelöst.":Cube.descriptions[stage];
 $("stageProgress").innerHTML=Cube.names.map((n,i)=>'<div class="stage-item '+(i<stage||complete?'complete':i===stage?'active':'')+'"><i></i>'+n+'</div>').join("");
 let currentMove=complete?"":orientMove(item.move,stage), f=complete?-1:Cube.FACE.indexOf(currentMove[0]);
 $("coachCube").innerHTML=drawCube(actual,previewAfter?-1:f);renderNet($("coachNet"),actual,false,-1,f);
 $("holdTitle").textContent=name(actual[4])+" oben, "+name(actual[22])+" vorne";$("holdColors").innerHTML=[0,2,1].map(f=>'<span><i style="background:'+col(actual[f*9+4])+'"></i>'+FACE_NAMES[f]+": "+name(actual[f*9+4])+'</span>').join("");
 let changed=cursor===0||flat[cursor-1]?.stage!==stage;
 $("holdNotice").textContent=complete?"Vergleiche die Mittelfarben und alle Steine.":(changed?"Wichtig: Richte den ganzen Würfel wie gezeigt aus. ":"Halte den gesamten Würfel unverändert. ")+(stage===6?"Nur die angezeigten Schichten drehen. Zwischendurch wirkt der Würfel durcheinander.":"Die Drehrichtung gilt beim direkten Blick auf die gewählte Seite.")+(previewAfter?" · Ansicht nach dem Zug.":"");
 $("toggleView").hidden=complete;$("toggleView").textContent=previewAfter?"Aktuelle Ansicht":"Vorschau danach";
 if(complete)return;
 $("moveCount").textContent="ZUG "+(cursor+1)+" VON "+flat.length;$("stagePill").textContent="Phase "+(stage+1)+"/7";$("moveNotation").textContent=notation(currentMove);
 const turn=currentMove.endsWith("2")?"180°":currentMove.endsWith("'")?"90° gegen den Uhrzeigersinn":"90° im Uhrzeigersinn";
 $("moveTitle").textContent=FACE_LONG[f]+" drehen";$("moveText").textContent="Drehe diese Seite (Mitte: "+name(actual[f*9+4])+") "+turn+". Nur diese Ebene bewegen.";
 $("moveGraphic").innerHTML=moveGraphic(orientState(states[cursor],stage),f,currentMove);
 $("sequence").innerHTML=steps[item.seg].seq.map((m,i)=>'<span class="seq '+(i===item.index?'current':i<item.index?'past':'')+'">'+notation(orientMove(m,stage))+'</span>').join("");
 $("blockExplanation").textContent=stage===6?"Führe die vollständige Folge aus, auch wenn zwischenzeitlich andere Steine falsch aussehen.": "Beende die gesamte Zugfolge, bevor du zur nächsten übergehst.";
 $("prevMove").disabled=cursor===0;$("nextMove").textContent=cursor===flat.length-1?"Lösung abschließen":"Zug ausgeführt";
 $("videoJump").href="https://youtu.be/HYyrneUsJ88?t="+Cube.times[stage];
}
$("prevMove").onclick=()=>{if(cursor>0){cursor--;previewAfter=false;renderCoach()}};$("nextMove").onclick=()=>{if(cursor<flat.length){cursor++;previewAfter=false;renderCoach()}};$("toggleView").onclick=()=>{previewAfter=!previewAfter;renderCoach()};
const time=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
$("guideStages").innerHTML=Cube.names.map((n,i)=>'<article class="guide-row"><div class="guide-number">'+(i+1)+'</div><div><h3>'+n+'</h3><p>'+Cube.descriptions[i]+'</p><a href="https://youtu.be/HYyrneUsJ88?t='+Cube.times[i]+'" target="_blank" rel="noopener">Video ab '+time(Cube.times[i])+'</a></div></article>').join("");
$("notationList").innerHTML=FACE_NAMES.map((n,i)=>'<div><b>'+Cube.FACE[i]+'</b>'+n+'</div>').join("");
$("heroCube").innerHTML=drawCube(Cube.run(Cube.solved,["R","U","F","R'","U2"]).map(v=>CENTER_DEMO[v]));
showPhoto();renderScan();renderCoach();

if(location.hash==="#guide")setTab("guide");
