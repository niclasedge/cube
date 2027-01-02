"use strict";
// The beginner method in nine levels, no DOM. Each case is a list of blocks:
// how the cube is held, and the turns as seen from there. Two four-turn grips
// do nearly all the work. A "hold" maps drawn stickers to the solver's fixed
// frame (yellow up, green front, orange right), exactly like a Spin view.
const Levels=(()=>{
 const S=C.stickers,UP=Spin.home,WHITE=Spin.rotate(UP,"R",2);
 const R="U R U' R'",L="U' L' U L",CROSS="F U R U' R' F'",EDGES="R U R' U R U2 R'";
 const split=s=>s.split(" "),times=(s,n)=>Array(n).fill(s).join(" ");
 const turn=(hold,n)=>n&3?Spin.rotate(hold,"U",n&3):hold;
 const right=(n,why,hold=0)=>({title:"Griff rechts",seq:R,n,hold,why}),left=(n,why,hold=0)=>({title:"Griff links",seq:L,n,hold,why});
 const place=(seq,why,hold=0)=>({title:"Hinstellen",seq,hold,why}),free=(title,seq,why,hold=0)=>({title,seq,hold,why});
 const over="Die Ecke wartet jetzt über ihrer Lücke.",again="Derselbe Griff dreht die Ecke jedes Mal ein Stück weiter.";
 const opened="Der erste Griff holt die weiße Ecke hoch und stellt sie neben die Kante.",closed="Der zweite Griff setzt Ecke und Kante zusammen zurück. Weiß ist wieder ganz.";
 const cross="Vorne auf, Griff rechts, vorne zu. So kippen Kanten nach oben, und unten bleibt alles heil.";
 const edges="Die Folge tauscht drei Kanten oben im Kreis. Die hintere bleibt dabei an ihrem Platz.";
 const swap="Dreimal rechts und dreimal links tauscht drei Ecken. Die Ecke vorne rechts bleibt.";
 const twist="Zwei Griffe drehen die Ecke unten rechts um ein Drittel. Der Rest sieht kurz kaputt aus.";
 const more="Diese Ecke ist andersherum verdreht. Darum brauchst du hier vier Griffe statt zwei.";
 const next="Drehe nur die untere Schicht, bis die nächste falsche Ecke unten rechts liegt. Halte den Würfel fest.";
 const list=[{
  id:"level-griffe",level:1,title:"Zwei Griffe",stage:6,show:9,time:138,goal:"Lerne die zwei Griffe, aus denen fast alles besteht.",
  intro:"Mitten haben eine Farbe, Kanten zwei, Ecken drei. Die Mitten bleiben immer an ihrem Platz. Sie sagen dir, welche Farbe eine Seite bekommt.",
  why:"Jeder Griff hat vier Züge: oben schieben, Seite hoch, oben zurück, Seite runter. Er holt einen Stein heraus und setzt ihn gedreht wieder ein. Nach sechs gleichen Griffen ist alles wie vorher.",
  groups:[{title:"Langsam",done:"Der Griff sitzt.",cases:[
   {id:"griff-rechts",name:"Rechts",tip:"Die rechte Hand arbeitet: oben schieben, rechts hoch, oben zurück, rechts runter.",blocks:[right(1,"Oben und rechts wechseln sich ab. Die linke Hand hält nur fest.")]},
   {id:"griff-links",name:"Links",tip:"Dasselbe im Spiegel: oben schieben, links hoch, oben zurück, links runter.",blocks:[left(1,"Oben und links wechseln sich ab. Die rechte Hand hält nur fest.")]}]},
   {title:"Im Fluss",done:"Drei Griffe ohne Pause. Stark!",cases:[
   {id:"fluss-rechts",name:"Dreimal rechts",tip:"Dreimal derselbe Griff rechts. Zähle mit: 1, 2, 3, 4.",blocks:[right(3,"Nach jedem vierten Zug beginnt der Griff von vorne.")]},
   {id:"fluss-links",name:"Dreimal links",tip:"Dreimal derselbe Griff links. Zähle mit: 1, 2, 3, 4.",blocks:[left(3,"Nach jedem vierten Zug beginnt der Griff von vorne.")]}]}]
 },{
  id:"level-kreuz",level:2,title:"Weißes Kreuz",stage:0,base:WHITE,goal:"Vier weiße Kanten sitzen oben und passen zu ihren Mitten.",
  intro:"Halte Weiß oben. Suche eine Kante mit Weiß. Ihre zweite Farbe sagt dir, zu welcher Mitte sie gehört. Graue Steine sind jetzt egal.",
  why:"Wir bauen auf den Mitten auf, weil sie sich nie bewegen. Die Kante kommt erst unter ihre Mitte, dann hebt eine halbe Drehung sie hoch. Unten stört sie das fertige Kreuz nicht.",
  groups:[{title:"Wo ist die weiße Kante?",done:"Die Kante sitzt. Weiß ist oben, Blau passt zur Mitte.",cases:[
   {id:"kreuz-unten",name:"Ganz unten",tip:"Die Kante Weiß-Blau liegt unten rechts. Weiß zeigt nach unten.",blocks:[place("D'","Erst kommt Blau unter die blaue Mitte."),free("Hochdrehen","F2","Blau passt. Eine halbe Drehung bringt Weiß nach oben.")]},
   {id:"kreuz-direkt",name:"Mitte, passt",tip:"Die Kante steckt in der mittleren Reihe. Blau liegt schon neben der blauen Mitte.",blocks:[free("Hochdrehen","F'","Ein Zug genügt, weil Blau schon auf der blauen Seite liegt.")]},
   {id:"kreuz-mitte",name:"Mitte, falsch",tip:"Die Kante steckt in der mittleren Reihe. Weiß liegt neben der blauen Mitte.",blocks:[free("Herausholen","R' D' R","Kante nach unten, aus dem Weg schieben, Seite zurück. So bleibt das Kreuz ganz."),free("Hochdrehen","F2","Jetzt liegt die Kante unter Blau. Eine halbe Drehung setzt sie ein.")]},
   {id:"kreuz-falsch",name:"Falsch herum",tip:"Die Kante ist am richtigen Platz, aber Weiß zeigt nach vorne.",blocks:[free("Umdrehen","F U' R U","Kante zur Seite, Kreuz darüberdrehen, Kante hoch, Kreuz zurück. Sie kommt gekippt an.")]}]}]
 },{
  id:"level-schicht-1",level:3,title:"Erste Schicht",stage:1,goal:"Die vier weißen Ecken sitzen. Die untere Schicht ist fertig.",
  intro:"Jetzt kommt Weiß nach unten. Suche oben eine Ecke mit Weiß. Ihre zwei anderen Farben zeigen, zwischen welche Mitten sie gehört.",
  why:"Die Ecke kommt über ihre Lücke. Der Griff rechts holt sie hinein und dreht sie dabei. Passt sie noch nicht, machst du einfach weiter, bis Weiß unten liegt. Das Kreuz ist nach jedem Griff wieder ganz.",
  groups:[{title:"Die Ecke liegt über der Lücke",done:"Die Ecke sitzt. Weiß liegt unten.",cases:[
   {id:"ecke-vorne",name:"Weiß vorne",tip:"Die Ecke liegt über ihrer Lücke. Weiß zeigt nach vorne.",blocks:[right(1,over+" Ein Griff setzt sie ein.")]},
   {id:"ecke-oben",name:"Weiß oben",tip:"Die Ecke liegt über ihrer Lücke. Weiß zeigt nach oben.",blocks:[right(3,again+" Hier brauchst du drei.")]},
   {id:"ecke-rechts",name:"Weiß rechts",tip:"Die Ecke liegt über ihrer Lücke. Weiß zeigt nach rechts.",blocks:[right(5,again+" Hier brauchst du fünf.")]}]},
   {title:"Die Ecke liegt woanders",done:"Die Ecke sitzt. Weiß liegt unten.",cases:[
   {id:"ecke-suchen",name:"Erst hinstellen",tip:"Die Ecke Weiß-Grün-Orange liegt oben links. Sie gehört nach rechts.",blocks:[place("U'","Drehe oben, bis die Ecke zwischen Grün und Orange liegt."),right(1,over+" Ein Griff setzt sie ein.")]},
   {id:"ecke-verdreht",name:"Steckt falsch",tip:"Die Ecke steckt schon in ihrer Lücke. Weiß zeigt aber nach vorne.",blocks:[right(2,"Der Griff holt sie heraus und setzt sie gedreht wieder ein.")]}]}]
 },{
  id:"level-schicht-2",level:4,title:"Zweite Schicht",stage:2,goal:"Die vier Kanten der mittleren Reihe sitzen.",
  intro:"Suche oben eine Kante ohne Gelb. Drehe oben, bis ihre vordere Farbe zur Mitte passt. Die Farbe oben zeigt, ob sie nach rechts oder links gehört.",
  why:"Ein Griff öffnet die fertige Ecke und stellt sie neben die Kante. Dann schaut dich die neue Seite an, und die andere Hand setzt beide zusammen ein. Deshalb gehören immer zwei Griffe zusammen.",
  groups:[{title:"Kante einsetzen",done:"Die Kante sitzt zwischen ihren Mitten.",cases:[
   {id:"kante-rechts",name:"Nach rechts",tip:"Vorne passt Grün. Oben ist Orange, also gehört die Kante nach rechts.",blocks:[right(1,opened),left(1,closed,1)]},
   {id:"kante-links",name:"Nach links",tip:"Vorne passt Grün. Oben ist Rot, also gehört die Kante nach links.",blocks:[left(1,opened),right(1,closed,-1)]},
   {id:"kante-suchen",name:"Erst hinstellen",tip:"Die Kante Grün-Orange liegt oben rechts. Grün gehört zur grünen Mitte.",blocks:[place("U","Drehe oben, bis Grün über der grünen Mitte liegt."),right(1,opened),left(1,closed,1)]},
   {id:"kante-falsch",name:"Falsch herum",tip:"Die Kante steckt an ihrem Platz, aber die Farben sind vertauscht.",blocks:[right(1,"Setze irgendeine Kante ein. Das schiebt die falsche nach oben."),left(1,"Jetzt ist die Kante wieder frei.",1),place("U2","Stelle Grün wieder über die grüne Mitte."),right(1,opened),left(1,closed,1)]}]}]
 },{
  id:"level-gelb",level:5,title:"Gelbes Kreuz",stage:3,flat:true,goal:"Oben liegt ein gelbes Kreuz.",
  intro:"Schau nur auf die gelben Felder oben. Du siehst einen Punkt, einen Strich oder einen Winkel. Die Ecken sind noch egal.",
  why:"Es ist immer dieselbe Folge. Sie macht aus dem Punkt einen Strich, aus dem Strich einen Winkel und aus dem Winkel das Kreuz. Nur wie du den Würfel hältst, entscheidet.",
  groups:[{title:"Welches Muster siehst du?",done:"Das gelbe Kreuz steht.",cases:[
   {id:"gelb-winkel",name:"Winkel",tip:"Zwei gelbe Kanten bilden einen Winkel. Halte ihn hinten und links.",blocks:[free("Kreuz-Folge",CROSS,cross)]},
   {id:"gelb-strich",name:"Strich",tip:"Zwei gelbe Kanten bilden einen Strich. Halte ihn quer, von links nach rechts.",blocks:[free("Kreuz-Folge",CROSS,cross),free("Kreuz-Folge",CROSS,"Aus dem Strich ist ein Winkel geworden. Er liegt schon hinten und links.")]},
   {id:"gelb-punkt",name:"Punkt",tip:"Nur die Mitte ist gelb. Die Haltung ist egal.",blocks:[free("Kreuz-Folge",CROSS,cross),free("Kreuz-Folge",CROSS,"Aus dem Punkt ist ein Strich geworden. Er liegt jetzt quer.",1),free("Kreuz-Folge",CROSS,"Der Winkel liegt hinten und links. Noch einmal, dann steht das Kreuz.",1)]}]}]
 },{
  id:"level-ausrichten",level:6,title:"Kreuz ausrichten",stage:4,flat:true,goal:"Die gelben Kanten passen auch an den Seiten.",
  intro:"Drehe oben, bis möglichst viele gelbe Kanten zu ihren Mitten passen. Es sind am Ende immer zwei oder alle vier.",
  why:"Die Kanten sind schon gelb, aber noch vertauscht. Die Folge lässt das Kreuz gelb und tauscht nur Plätze. Darum hältst du die zwei passenden hinten und rechts.",
  groups:[{title:"Welche Kanten passen?",done:"Alle vier Kanten passen.",cases:[
   {id:"kreuz-nachbarn",name:"Nebeneinander",tip:"Zwei Kanten passen und liegen nebeneinander. Halte sie hinten und rechts.",blocks:[free("Kanten-Folge",EDGES,edges),free("Ausrichten","U","Jetzt fehlt nur noch eine Drehung oben.")]},
   {id:"kreuz-drehen",name:"Erst drehen",tip:"Keine Kante passt. Drehe zuerst oben, bis zwei passen.",blocks:[place("U2","Jetzt passen hinten und rechts."),free("Kanten-Folge",EDGES,edges),free("Ausrichten","U","Jetzt fehlt nur noch eine Drehung oben.")]},
   {id:"kreuz-gegenueber",name:"Gegenüber",tip:"Zwei Kanten passen, liegen aber gegenüber. Die Haltung ist hier egal.",blocks:[free("Kanten-Folge",EDGES,"Die erste Folge macht aus Gegenüber ein Nebeneinander."),free("Kanten-Folge",EDGES,"Halte die zwei passenden hinten und rechts. Dann dieselbe Folge noch einmal.",3),free("Ausrichten","U","Jetzt fehlt nur noch eine Drehung oben.",3)]}]}]
 },{
  id:"level-plaetze",level:7,title:"Ecken an den Platz",stage:5,flat:true,goal:"Jede Ecke liegt zwischen ihren drei Mitten.",
  intro:"Eine Ecke ist richtig, wenn sie dieselben drei Farben hat wie die Mitten um sie herum. Sie darf noch verdreht sein.",
  why:"Dreimal der Griff rechts bewegt Ecken, aber am Ende keine Kante. Dreimal links von der Nachbarseite repariert unten wieder alles. Übrig bleibt: Drei Ecken oben haben getauscht.",
  groups:[{title:"Wie viele Ecken sind richtig?",done:"Alle Ecken liegen an ihrem Platz.",cases:[
   {id:"platz-eine",name:"Eine, einmal",tip:"Genau eine Ecke ist richtig. Halte sie vorne rechts.",blocks:[right(3,swap),left(3,swap,1)]},
   {id:"platz-zweimal",name:"Eine, zweimal",tip:"Wieder ist nur die Ecke vorne rechts richtig. Die anderen brauchen zwei Runden.",blocks:[right(3,swap),left(3,swap,1),right(3,"Noch nicht fertig? Halte die richtige Ecke wieder vorne rechts und wiederhole."),left(3,swap,1)]},
   {id:"platz-keine",name:"Keine",tip:"Keine Ecke ist richtig. Fang einfach irgendwo an.",blocks:[right(3,"Die Haltung ist egal. Nach einer Runde ist eine Ecke richtig."),left(3,swap,1),right(3,"Eine Ecke ist jetzt richtig. Halte sie vorne rechts und wiederhole.",1),left(3,swap,2)]}]}]
 },{
  id:"level-drehen",level:8,title:"Ecken drehen",stage:6,base:WHITE,goal:"Der Würfel ist gelöst.",
  intro:"Halte Weiß wieder oben. Eine falsche Ecke kommt nach unten rechts. Wiederhole den Griff rechts, bis ihr Gelb unten liegt.",
  why:"Der Griff dreht die Ecke unten rechts. Dabei geraten andere Steine durcheinander. Am Ende heben sich alle Griffe auf. Das klappt nur, wenn du den Würfel nie umgreifst.",
  groups:[{title:"Wie viele Ecken sind verdreht?",done:"Der Würfel ist gelöst!",cases:[
   {id:"drehen-zwei",name:"Zwei",tip:"Zwei Ecken sind verdreht. Die erste liegt unten rechts.",blocks:[right(2,twist),free("Nächste Ecke","D",next),right(4,more),free("Ausrichten","D'","Drehe die untere Schicht zurück.")]},
   {id:"drehen-drei",name:"Drei",tip:"Drei Ecken sind verdreht. Die erste liegt unten rechts.",blocks:[right(2,twist),free("Nächste Ecke","D",next),right(2,twist),free("Nächste Ecke","D",next),right(2,twist),free("Ausrichten","D2","Drehe die untere Schicht zurück.")]},
   {id:"drehen-vier",name:"Vier",tip:"Alle vier Ecken sind verdreht. Die erste liegt unten rechts.",blocks:[right(2,twist),free("Nächste Ecke","D",next),right(4,more),free("Nächste Ecke","D",next),right(2,twist),free("Nächste Ecke","D",next),right(4,more),free("Ausrichten","D","Drehe die untere Schicht zurück.")]}]}]
 },{
  id:"level-ganz",level:9,title:"Ganzer Würfel",stage:6,show:9,base:WHITE,free:true,time:0,goal:"Löse einen verdrehten Würfel von Anfang bis Ende.",
  intro:"Hier kommt alles zusammen: die sieben Schritte aus dem Video an einem frisch verdrehten Würfel.",
  why:"Jeder Schritt lässt das Fertige ganz. Darum ist die Reihenfolge wichtig: unten anfangen, oben aufhören. Steckst du fest, wechselst du zu „Mit Anleitung“. Sie hilft dir genau ab dort weiter.",
  groups:[{title:"Dein Würfel",done:"Du hast den ganzen Würfel gelöst!",cases:[{id:"ganz",name:"Neu verdreht",tip:"Beginne mit dem weißen Kreuz. Halte Weiß oben.",free:true}]}]
 }];
 for(const course of list){
  course.hold=course.base||UP;course.time??=C.times[course.stage];
  for(const c of course.groups.flatMap(g=>g.cases))Object.assign(c,{stage:course.stage,show:course.show??course.stage,hold:course.hold,flat:!!course.flat});
 }
 const paint=ids=>ids.map(v=>Math.floor(v/9)),inverse=seq=>seq.slice().reverse().map(Course.back);
 const reached=(ids,stage)=>C.stageStatus(paint(ids)).slice(0,stage+1).every(Boolean);
 // From the yellow edges on, a last turn of the yellow layer may be missing.
 const almost=(ids,stage)=>stage>3&&!reached(ids,stage)&&["U","U2","U'"].some(m=>reached(C.apply(ids,m),stage));
 // Stickers that already matter; id is a sticker of the solved cube.
 const edge=C.cubies.map(g=>g.length===2),touches=f=>C.cubies.map(g=>g.some(i=>S[i].f===f)),yellow=touches(0),white=touches(3);
 function shown(stage,id){
  const p=C.pieceId[id];
  if(stage>6||id%9===4)return true;
  if(white[p])return edge[p]||stage>0;
  if(!yellow[p])return stage>1;
  return edge[p]?stage>3||stage===3&&id<9:stage>4;
 }
 const corner=S.findIndex(s=>s.f===3&&s.p.join()==="1,-1,1");
 // Two corners stay twisted, so that placing them does not finish the cube.
 const twisted=C.run(UP,[...split(times("D R D' R'",2)),"U",...split(times("D R D' R'",4)),"U'"]);
 function plan(item){
  const blocks=item.blocks.flatMap(b=>Array.from({length:b.n||1},(_,i)=>({title:b.title,count:b.n>1?i+1+" / "+b.n:"",hold:turn(item.hold,b.hold),moves:split(b.seq),why:b.why})));
  let ids=C.run(item.stage===5?twisted:UP,inverse(blocks.flatMap(b=>b.moves.map(m=>Spin.toCube(m,b.hold)))));
  const start=ids,loose=[...new Set(C.pieceId)].filter(p=>C.cubies[p].some(i=>shown(item.stage,i)&&start.indexOf(i)!==i));
  for(const [i,b] of blocks.entries()){
   // Every other grip lifts the corner out, so a series keeps its first target.
   b.target=i&&blocks[i-1].title===b.title&&item.stage===6?blocks[i-1].target:item.show<3&&loose.length===1?loose[0]:item.stage===6&&item.show===6&&b.title==="Griff rechts"?C.pieceId[ids[b.hold[corner]]]:null;
   ids=C.run(ids,b.moves.map(m=>Spin.toCube(m,b.hold)));
  }
  return {start,blocks};
 }
 function scramble(n=22){
  const seq=[];
  while(seq.length<n){const m=C.allMoves[Math.floor(Math.random()*18)];if(m[0]!==seq.at(-1)?.[0])seq.push(m)}
  return C.run(UP,seq);
 }
 // A whole solution the way the video teaches it, with the same grips.
 const grips=[0,1,2,3].map(n=>turn(UP,n)),onCube=(seq,hold)=>split(seq).map(m=>Spin.toCube(m,hold));
 const insert=[
  C.allMoves.map(m=>({seq:[m],parts:[]})),
  grips.map(h=>({seq:onCube(R,h),parts:[["Griff rechts",h,R,over+" "+again]]})),
  grips.flatMap((h,n)=>[[R,L,1,"rechts","links"],[L,R,-1,"links","rechts"]].map(([a,b,d,x,y])=>{const to=turn(UP,n+d);return {seq:[...onCube(a,h),...onCube(b,to)],parts:[["Griff "+x,h,a,opened],["Griff "+y,to,b,closed]]}}))];
 const colour=p=>C.cubies[p].map(i=>name(DEMO[S[i].f])).sort((a,b)=>(b==="Weiß")-(a==="Weiß")).join("-");
 function full(from){
  const blocks=[];let ids=from.slice(),stage=0,hold=WHITE;
  const add=(title,h,seq,why,target=null)=>{const moves=Array.isArray(seq)?seq:split(seq);hold=h;blocks.push({title,count:"",hold:h,moves,why,target,stage});ids=C.run(ids,moves.map(m=>Spin.toCube(m,h)))};
  // Steps 1 to 3: one piece after the other, always the nearest one.
  for(;stage<3;stage++){
   const options=[...(stage?["U","U2","U'"].map(m=>({seq:[m],parts:null})):[]),...insert[stage]],macros=options.map(o=>o.seq),fixed=[];
   let open=C.plans[stage][0].slice();
   while(open.length){
    const where=C.locate(paint(ids)),paths=open.map(i=>C.searchPositions([...fixed,i],[...fixed,i].map(j=>where[j]),macros));
    const k=paths.reduce((best,p,i)=>p.length<paths[best].length?i:best,0),piece=C.pieceId[open[k]],path=paths[k].map(seq=>options[macros.indexOf(seq)]);
    const what=(C.cubies[piece].length===2?"Die Kante ":"Die Ecke ")+colour(piece);
    if(!stage&&path.length)add("Kante "+colour(piece),WHITE,path.map(o=>Spin.toView(o.seq[0],WHITE)),what+" kommt an ihre Mitte. Weiß zeigt dann nach oben.",piece);
    if(stage)path.forEach((o,i)=>{
     if(o.parts)for(const [title,h,seq,why] of o.parts)add(title,h,seq,why,piece);
     else{const then=path.slice(i+1).find(x=>x.parts);add("Hinstellen",then?then.parts[0][1]:hold,o.seq,stage===1?what+" kommt über ihre Lücke.":what+" kommt zu ihrer Mitte.",piece)}
    });
    fixed.push(...open.splice(k,1));
   }
  }
  const round=[1,5,7,3],ring=(test,h)=>round.map(i=>test(h[i]));
  // 4: the pattern decides how to hold the cube, the sequence stays the same.
  while(!C.stageStatus(paint(ids))[3]){
   const up=h=>ring(i=>ids[i]<9,h).map(Number).join(""),count=[...up(UP)].filter(x=>x==="1").length;
   const h=count?grips.find(g=>["1001","0101"].includes(up(g))):grips.find(g=>g===hold)||UP;
   add("Kreuz-Folge",h,CROSS,!count?"Nur ein Punkt. Die Haltung ist egal.":up(h)==="0101"?"Ein Strich. Er liegt quer.":"Ein Winkel. Er liegt hinten und links.");
  }
  // 5: turn the top until two neighbours fit, hold them at the back and right.
  stage=4;
  while(!C.stageStatus(paint(ids))[4]){
   const tries=["","U","U'","U2"].map(m=>{const s=m?C.apply(ids,m):ids;return {m,fit:h=>ring(i=>s[i]===i,h).map(Number).join("")}});
   const all=tries.find(t=>t.fit(UP)==="1111");
   if(all){add("Ausrichten",hold,all.m,"Drehe oben, bis alle vier Kanten passen.");break}
   const side=tries.find(t=>grips.some(g=>t.fit(g)==="1100")),t=side||tries.find(t=>["1010","0101"].includes(t.fit(UP))),h=side?grips.find(g=>t.fit(g)==="1100"):grips.includes(hold)?hold:UP;
   if(t.m)add("Hinstellen",h,t.m,"Drehe oben, bis zwei Kanten zu ihren Mitten passen.");
   add("Kanten-Folge",h,EDGES,side?"Die zwei passenden Kanten liegen hinten und rechts.":"Zwei passende liegen gegenüber. Eine Folge macht daraus Nachbarn.");
  }
  // 6: the one corner that is right stays at the front right.
  stage=5;
  while(!C.stageStatus(paint(ids))[5]){
   const good=grips.find(h=>C.pieceId[ids[h[8]]]===C.pieceId[h[8]]),h=good||(grips.includes(hold)?hold:UP),to=turn(h,1);
   for(const [title,g,seq] of [["Griff rechts",h,R],["Griff links",to,L]])for(let i=1;i<4;i++){add(title,g,seq,good?"Die Ecke vorne rechts ist richtig. Die anderen drei tauschen.":"Keine Ecke ist richtig. Nach dieser Runde stimmt eine.");blocks.at(-1).count=i+" / 3"}
  }
  // 7: white on top again, and the cube is never re-gripped from here on.
  stage=6;let wait=0;
  const go=(title,why)=>{if(wait&3)add(title,WHITE,["","D","D2","D'"][wait&3],why);wait=0};
  for(let k=0;k<4;k++,wait++){
   const at=WHITE[corner],after=C.run(ids,Array(wait).fill("U"));
   if(after[at]<9)continue;
   go("Nächste Ecke",next);
   const piece=C.pieceId[ids[at]];
   while(ids[at]>=9)for(let i=0;i<2;i++)add("Griff rechts",WHITE,R,"Wiederhole den Griff, bis Gelb unten liegt. Halte den Würfel fest.",piece);
  }
  const rest=["","U","U2","U'"].findIndex(m=>(m?C.apply(ids,m):ids).every((v,i)=>v===i));
  wait=rest;go("Ausrichten","Drehe die untere Schicht, bis alle Farben passen.");
  // Count grips that repeat on the same piece.
  for(let i=0,n;i<blocks.length;i+=n){
   for(n=1;blocks[i+n]?.title===blocks[i].title&&blocks[i+n].target===blocks[i].target&&blocks[i+n].stage===blocks[i].stage;n++);
   if(n>1&&!blocks[i].count)for(let k=0;k<n;k++)blocks[i+k].count=k+1+" / "+n;
  }
  return blocks;
 }
 return {list,plan,full,scramble,reached,almost,shown,paint,WHITE};
})();
