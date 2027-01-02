"use strict";
// Coordinates, face order and turns are shared with the solver. A turn is two
// solids separated by a cutting plane. The front solid occludes the far one.
const Tutor=(()=>{
 const S=C.stickers, normals=Array.from({length:6},(_,f)=>S[f*9].n);
 const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
 const sign=m=>m.endsWith("'")?-1:m.endsWith("2")?2:1;
 const arrow=m=>sign(m)===2?"180°":sign(m)<0?"↺":"↻";
 function rotate(v,m,t){
  if(!m||!t)return v;
  const n=normals[C.FACE.indexOf(m[0])],a=n.findIndex(Boolean),b=(a+1)%3,c=(a+2)%3;
  const phi=-n[a]*sign(m)*t*Math.PI/2,x=Math.cos(phi),y=Math.sin(phi),w=v.slice();
  w[b]=x*v[b]-y*v[c];w[c]=y*v[b]+x*v[c];return w;
 }
 const moving=(p,m)=>m&&normals[C.FACE.indexOf(m[0])].some((v,k)=>v&&p[k]===v);
 const project=([x,y,z])=>[120+31.1*(x-z),120+15.4*(x+z)-38.2*y];
 const points=q=>q.map(p=>p.map(x=>x.toFixed(2)).join(",")).join(" ");
 const coords=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const basis=normals.map((_,f)=>[1,3].map(d=>add(S[f*9+d].p,S[f*9].p,-1)));
 function square(f,center,r,turn,t){
  const [u,v]=basis[f];
  return coords.map(([x,y])=>project(rotate(add(add(center,u,r*x),v,r*y),turn,t)));
 }
 function frame(arr,m=null,t=0,opt={}){
  const f=m?C.FACE.indexOf(m[0]):-1,base=[],layer=[],ink="#172933";
  const poly=(q,fill,line,width,attrs="")=>'<polygon points="'+points(q)+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+width+'" stroke-linejoin="round" '+attrs+'/>';
  if(m&&!opt.whole){
   // Both surfaces lie on the same axial plane, even mid-turn.
   const cap=visibleFaces.includes(f)?base:layer;
   cap.push(poly(square(f,normals[f].map(a=>a*.5),1.5,cap===layer?m:null,t),"#233944",ink,1));
  }
  S.forEach(({p,n,f:side},i)=>{
   const turn=opt.whole||moving(p,m)?m:null,a=rotate(n,turn,t);
   if(a[0]+a[2]+a[1]*.806<.00001)return;
   const dest=turn?layer:base,center=add(p,n,.5),marked=opt.mark?.includes(i),mid=i%9===4;
   const bg=square(side,center,.5,turn,t),sticker=square(side,center,.409,turn,t);
   dest.push(poly(bg,ink,ink,1.05,opt.swipe?'data-i="'+i+'"':""));
   const color=opt.show&&!opt.show(i)?"#8d989b":opt.isolate&&!marked&&!mid?"#dce4e4":col(arr[i]);
   const attrs=opt.pick?'data-pick="'+opt.pick[i]+'" tabindex="0" role="button" aria-label="'+name(arr[i])+', '+labels[side]+', Feld '+(i%9+1)+'"':opt.swipe?'data-i="'+i+'"':"";
   dest.push(poly(sticker,color,color,2.4,attrs));
   if(marked){
    dest.push('<g pointer-events="none">'+poly(sticker,"none","#fff",3.3)+poly(sticker,"none","#172933",1.3));
    const [x,y]=project(rotate(center,turn,t));
    dest.push('<circle cx="'+x+'" cy="'+y+'" r="4.3" fill="#132c35" stroke="white" stroke-width="1.7"/></g>');
   }
   if(mid&&opt.isolate){
    const [x,y]=project(center);
    dest.push('<circle cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="#1b3444" stroke-width="1.6"/>');
   }
  });
  const panels=visibleFaces.includes(f)?base.concat(layer):layer.concat(base);
  if(m&&!opt.whole&&t===0&&visibleFaces.includes(f)){
   const rim=square(f,normals[f].map(x=>x*1.5),1.49);
   panels.push(poly(rim,"none","#ffe39c",3.1),faceArrow(rim,m));
  }
  return '<svg viewBox="'+(opt.still?"21 7 198 226":"0 0 240 240")+'" role="'+(opt.pick?"group":"img")+'" aria-label="'+(opt.label||"Dein Würfel")+'" xmlns="http://www.w3.org/2000/svg">'+panels.join("")+'</svg>';
 }
 function icon(colors,below=false){
  if(!colors.length)return '<svg viewBox="0 0 60 60" aria-hidden="true">'+Array.from({length:9},(_,i)=>'<rect x="'+(i%3*19+2)+'" y="'+(Math.floor(i/3)*19+2)+'" width="17" height="17" rx="3" fill="'+(i===4||i%2?col(1):"#d7e2db")+'"/>').join("")+'</svg>';
  const swatches=colors.length===3?colors:[colors[0],colors[1],-1];
  return '<svg viewBox="0 0 64 68" role="img" aria-label="'+(colors.length===3?"Ecke":"Kante")+' mit '+colors.map(name).join(", ")+'"><g'+(below?' transform="translate(0 68) scale(1 -1)"':'')+'>'+["32,3 61,18 32,33 3,18","3,18 32,33 32,65 3,49","32,33 61,18 61,49 32,65"].map((p,i)=>'<polygon points="'+p+'" stroke="#19303a" stroke-linejoin="round" stroke-width="3" fill="'+(swatches[i]===-1?"#253d45":col(swatches[i]))+'"/>').join("")+'</g></svg>';
 }
 function camera(indices,prefer=view){
  const count=v=>indices.filter(i=>P.visible.includes(v.map.indexOf(i))).length;
  return P.maps.reduce((best,v)=>count(v)>count(best)?v:best,prefer);
 }
 function locate(task,moves,num){
  let index=task?.current;
  if(index==null)return [];
  for(let k=0;k<num;k++)index=C.perms[moves[k]][index];
  return pieceIndices(index);
 }
 function story(task,stage,moves){
  const colors=pieceColors(task.target),sides=colors.filter(c=>c!==0&&c!==1).map(name);
  const a=sides[0],b=sides[1],pair=sides.join(" und ");
  const front=task.target==null?"":name(centers[C.stickers[task.target].f]);
  const end=C.run(knowledge,moves),target=task.target!=null?pieceIndices(task.target):
   task.kind==="pattern"?C.plans[3][0]:C.plans[5][0];
  const cam=stage===1?view:camera(target),marks=target.map(i=>cam.map.indexOf(i));
  const order=[stage===1?3:cam.top,cam.front,cam.right].map(f=>centers[f]).filter(c=>colors.includes(c));
  const steps=[
   ["Finde die Kante mit Weiß und "+a+".","Weiß gehört ans Kreuz. Die zweite Farbe muss zur Mitte in "+a+" passen.","Unter der passenden Mitte lässt sich die Kante mit einer halben Drehung direkt nach oben bringen.","Weiß liegt oben am Kreuz und "+a+" passt zur Mitte darunter."],
   ["Finde die Ecke mit "+a+", "+b+" und Weiß.","Nur hier passen alle drei Farben zu ihren Mitten. Weiß zeigt nach unten.","Die Mitten bleiben fest. Bringe die Ecke über die Lücke zwischen "+pair+". Dann öffnest du die Seite kurz, schiebst die Ecke hinein und schließt die Seite wieder. So bleibt das weiße Kreuz am Ende ganz.","Weiß zeigt nach unten. "+a+" und "+b+" passen zu ihren Mitten."],
   ["Finde die Kante mit "+pair+".","Ohne Weiß oder Gelb gehört diese Kante in die mittlere Reihe zwischen "+pair+".","Richte zuerst "+front+" an seiner Mitte aus. Dann schiebst du die Kante zur anderen Farbe und stellst die weiße Schicht wieder her.","Beide Seiten der Kante passen zu ihren Mitten."],
   ["Schau auf die vier Kanten um Gelb.","Sie sollen ein Kreuz bilden. Die Ecken dürfen noch anders aussehen.","Die Folge kippt Kanten so, dass Gelb oben liegt. Die zwei unteren Reihen stimmen danach wieder.","Vier gelbe Kanten bilden mit der Mitte ein Kreuz."],
   ["Finde die Kante mit Gelb und "+a+".","Gelb liegt schon oben. Jetzt muss "+a+" noch über die passende Mitte.","Die Folge verschiebt Kanten im Kreuz. Am Ende zeigt Gelb wieder nach oben.","Gelb liegt oben und "+a+" passt zur Mitte darunter."],
   ["Finde die Ecke mit "+a+", "+b+" und Gelb.","Diese drei Farben treffen sich nur an einer Ecke. Wo Gelb hinzeigt, ist noch egal.","Bringe die Ecke zu den drei passenden Mitten. Erst im nächsten Abschnitt drehen wir Gelb nach oben.","Die drei Farben sind am richtigen Platz. Die Ecke darf noch verdreht sein."],
   ["Halte Weiß oben und Gelb unten.","Die Ecken sind am richtigen Platz. Jetzt muss ihr gelbes Feld nach unten zeigen.","Behalte die Haltung bei. Drehe zwischen den Wiederholungen nur die angezeigte Ebene zur nächsten Ecke. Die übrigen Farben ordnen sich erst am Schluss wieder.","Jede Seite hat jetzt eine Farbe."]
  ][stage];
  const picture=frame(viewState(end,cam),null,0,{mark:marks,isolate:true,still:true,label:"Zielstein und zugehörige Mittelfarben"});
  const sample=colors.length?icon(order,stage===1):stage===3?icon([]):frame(viewState(end,cam),null,0,{still:true});
  return {steps,colors,sample,picture,cam,end,marks};
 }
 function lesson(task,stage,moves){
  const info=story(task,stage,moves);
  $("lessonTitle").textContent=info.steps[0];
  $("lessonInstruction").textContent=info.steps[1];
  $("lessonRoute").innerHTML='<div class="stone-example">'+info.sample+'</div><div class="stone-copy"><strong>'+info.steps[0]+'</strong><p>'+info.steps[1]+'</p></div><button type="button" id="peekGoal" aria-label="Zielplatz vergrößern">'+info.picture+'Ziel ↗</button>';
  $("lessonSchema").innerHTML='<span>▶ Ersten Zug zeigen</span><span>'+moves.length+' '+(moves.length===1?"Zug":"Züge")+' ›</span>';
  $("lessonSchema").setAttribute("aria-label","Ersten Zug in 3D zeigen");
  $("lessonGoal").textContent=info.steps[3];
  $("goalCube").innerHTML=frame(viewState(info.end,info.cam),null,0,{mark:info.marks,still:true,label:"So sieht dein Würfel nach der Folge aus"})+'<p class="goal-cube-label">'+name(centers[info.cam.top])+' oben · '+name(centers[info.cam.front])+' links · '+name(centers[info.cam.right])+' rechts</p>';
  $("rewardPreview").textContent=demoActual?"Demo":"+"+(10+(task.phaseDone?20:0)+(quizFound?(quizWrong||hintShown?2:5):0))+" XP";
  $("findArea").hidden=task.target==null;$("showHint").hidden=task.target==null||hintShown||quizFound;
  $("findFeedback").textContent=quizFound?"✓ Gefunden! Jetzt kannst du losdrehen.":hintShown?"Die Punkte zeigen deinen Stein.":quizWrong?"Schau auf alle Farben des Steins.":"Tippe den gesuchten Stein an.";
 }
 function moveView(m){return visibleFaces.includes(C.FACE.indexOf(displayMove(m)[0]))?view:backView(view)}
 function turnName(m){return name(centers[C.FACE.indexOf(m[0])])}
 function side(m,v){
  const f=C.FACE.indexOf(displayMove(m,v)[0]);
  return ["Oben","Rechts im Bild","Links im Bild","Unten","Links verdeckt","Hinten verdeckt"][f];
 }
 function purpose(task,stage,moves,i){
  if(!task)return "Drehe nur die Ebene mit dieser Mitte.";
  if(task.current==null)return stage===3?"Achte auf die gelben Kanten. Die Ecken kommen später.":"Halte Weiß oben. Die anderen Farben stimmen am Ende wieder.";
  const from=locate(task,moves,i),to=locate(task,moves,i+1),goal=pieceIndices(task.target);
  const aligned=task.alignCount,matched=to.every(j=>goal.includes(j));
  const changed=from.some(j=>C.perms[moves[i]][j]!==j);
  const after=C.run(knowledge,moves.slice(0,i+1));
  if(matched&&goal.every(j=>after[j]===C.solved[j]))return "Jetzt stimmen die Farben des Steins mit ihren Mitten überein.";
  if(matched&&stage===5)return "Die Ecke sitzt richtig. Gelb drehen wir später.";
  if(i+1===aligned)return ["Die Kante liegt jetzt unter ihrer Mitte.","Die Ecke ist jetzt direkt über ihrem Platz.","Die Kante steht jetzt über der passenden Mitte."][stage];
  if(stage===1&&aligned!=null&&i>=aligned){
   const slot=S[task.target].p,over=j=>S[j].p[0]===slot[0]&&S[j].p[2]===slot[2]&&S[j].p[1]===1;
   const opens=goal.some(j=>C.perms[moves[i]][j]!==j);
   if(!changed&&opens)return "Öffne die Lücke. Die Ecke wartet daneben, während du die Seite hochdrehst.";
   if(over(from[0])&&!over(to[0])&&i+1<moves.length&&goal.some(j=>C.perms[moves[i+1]][j]!==j))return "Schiebe die Ecke kurz zur Seite. So kannst du die Lücke öffnen, ohne sie mitzudrehen.";
   if(over(to[0])&&changed)return "Schiebe die Ecke über die offene Lücke. Beim Zurückdrehen wandert sie mit.";
  }
  if(!changed){
   const before=C.run(knowledge,moves.slice(0,i)),regained=C.cubies.some(g=>g.length>1&&g.some(j=>before[j]!==C.solved[j])&&g.every(j=>after[j]===C.solved[j]));
   return regained?"Dein Stein bleibt stehen. Ein anderer Stein kommt wieder an seinen Platz.":"Dein Stein bleibt stehen. Du bewegst die Nachbarsteine für den nächsten Zug.";
  }
  if(matched)return "Der Platz stimmt schon. Die Farben müssen noch zur Mitte zeigen.";
  if(stage===1)return i<aligned?"Bringe die Ecke über die Lücke zwischen ihren beiden Seitenfarben.":"Die Ecke wandert mit. Weiß soll am Schluss unten liegen.";
  if(stage===0)return "Die weiße Kante soll zuerst unter ihre Seitenfarbe.";
  if(stage===2)return i<aligned?"Richte die Kante oben an der passenden Mitte aus.":"Setze die Kante zwischen ihre beiden Mitten.";
  return stage===4?"Die gelbe Kante wandert zur passenden Seitenmitte.":"Die Ecke wandert zu ihren drei Mittelfarben.";
 }
 function before(all,index){
  return index<cursor?C.run(knowledge,all.slice(index,cursor).reverse().map(inverse)):C.run(knowledge,all.slice(cursor,index));
 }
 return {frame,rotate,moving,project,story,lesson,moveView,turnName,side,arrow,locate,purpose,before};
})();
