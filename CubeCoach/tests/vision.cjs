const vm=require("vm"),fs=require("fs"),assert=require("assert");
const ctx=vm.createContext({});ctx.self=ctx;vm.runInContext(fs.readFileSync("dist/vision.js","utf8"),ctx);
const V=ctx.CubeVision,colors=[[247,247,239],[244,211,40],[216,62,57],[244,139,50],[49,164,105],[54,121,214]],faces=[[0,3,2,1],[1,2,5,4],[2,3,6,5]];
let seed=12345;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
function synth(k,palettes=null,hand=false){
 const w=420,h=360,rgba=new Uint8ClampedArray(w*h*4);
 const bg=k%3===0?[225,227,223]:k%3===1?[175,164,145]:[70,78,90];
 for(let i=0;i<rgba.length;i+=4){for(let j=0;j<3;j++)rgba[i+j]=bg[j]+(rnd()-.5)*8;rgba[i+3]=255}
 function poly(q,c){
  const minx=Math.max(0,Math.floor(Math.min(...q.map(p=>p[0])))),maxx=Math.min(w-1,Math.ceil(Math.max(...q.map(p=>p[0])))),miny=Math.max(0,Math.floor(Math.min(...q.map(p=>p[1])))),maxy=Math.min(h-1,Math.ceil(Math.max(...q.map(p=>p[1]))));
  for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){let signs=q.map((a,i)=>{let b=q[(i+1)%q.length];return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])});if(signs.every(s=>s>=0)||signs.every(s=>s<=0)){let idx=(y*w+x)*4;for(let j=0;j<3;j++)rgba[idx+j]=c[j]+(rnd()-.5)*5}}
 }
 // Vary perspective, size, offset and mild tilt. Projected affine cube gets
 // a common perspective transform across its seven vertices.
 const base=[[0,-1.15],[-1,-.60],[0,-.05],[1,-.60],[-1,.48],[0,1.05],[1,.48]];
 const scale=93+k%4*11,angle=(k%5-2)*.045,c=Math.cos(angle),s=Math.sin(angle),ox=185+k%3*24,oy=183+(k%4-2)*7;
 const points=base.map(([x,y])=>{let px=x*c-y*s,py=x*s+y*c,den=1+(k%4-1.5)*.045*x+(k%3-1)*.025*y;return [ox+scale*px/den,oy+scale*py/den]});
 const raw=Array.from({length:27},()=>Math.floor(rnd()*6));raw[4]=0;raw[13]=4;raw[22]=2;
 if(hand){
  // A warm region under the cube has high saturation but low chroma.
  poly([[0,230],[230,215],[410,240],[410,359],[0,359]],[98,90,46]);
  raw.splice(0,27,...Array.from("155412031452321225451341144",Number));
 }
 faces.forEach((f,j)=>{const q=f.map(i=>points[i]);poly(q,[26,35,39]);const project=V.project(q);for(let r=0;r<3;r++)for(let c=0;c<3;c++){
 const inset=hand?0:.06;poly([project((c+inset)/3,(r+inset)/3),project((c+1-inset)/3,(r+inset)/3),project((c+1-inset)/3,(r+1-inset)/3),project((c+inset)/3,(r+1-inset)/3)],(palettes?palettes[j]:colors)[raw[j*9+r*3+c]])
 }});
 return {rgba,w,h,raw,points};
}
let detected=0,exact=0;
for(let k=0;k<12;k++){const a=synth(k),r=V.detect(a.rgba,a.w,a.h);if(r){detected++;const correct=r.colors.filter((c,i)=>c===a.raw[i]).length;if(correct===27)exact++;console.log(k,correct,r.quality.toFixed(3),r.boundary.toFixed(3))}else console.log(k,"uncertain")}
assert.ok(detected>=10&&exact>=10,"automatic detection must be accurate on the synthetic geometry");
const blank=new Uint8ClampedArray(200*200*4).fill(230);assert.equal(V.detect(blank,200,200),null);
console.log({detected,exact});

// Independent colour-reader regression: real-world lighting can make white
// grey and warm orange dark red. The photo editor uses this exact reader.
const shadowPalettes=[
 [[165,195,184],[179,212,1],[176,17,13],[243,93,0],[1,150,7],[0,87,184]],
 [[67,69,64],[70,68,0],[100,34,27],[165,53,31],[2,42,8],[59,65,78]],
 [[120,167,210],[177,226,1],[175,19,15],[171,62,10],[0,174,51],[0,73,168]]
];
// White on the third side is neutral; bright blue logo is tested separately.
shadowPalettes[2][0]=[130,138,140];
for(let k=0;k<12;k++){
 const a=synth(k,shadowPalettes),r=V.readColors(a.rgba,a.w,a.h,a.points);
 assert.deepStrictEqual(Array.from(r.raw),a.raw);
 assert.ok(r.confidence.every(c=>c>=.68));
}
console.log("12 shadowed colour grids: 324/324 stickers");

// Dark red and shadowed orange are close in hue; blue must remain blue
// even on a face that is significantly darker than the other two.
assert.equal(V.stickerColor(59,65,78),5);
assert.equal(V.stickerColor(100,34,27),2);
assert.equal(V.stickerColor(165,53,31),3);
assert.equal(V.stickerColor(121,47,36),2);
assert.equal(V.stickerColor(67,69,64),0);

// Stickerless cube in front of a warm background. No vertices are supplied
// to detect() and colour sampling uses only its proposed points.
const lowLight=[
 [[175,178,163],[175,185,58],[136,73,65],[226,106,58],[76,137,84],[64,86,119]],
 [[120,120,115],[171,167,0],[134,48,36],[208,84,37],[60,123,60],[54,74,99]],
 [[220,225,222],[201,233,0],[157,47,38],[165,68,34],[41,182,38],[47,94,135]]
];
for(const k of [1,2,3]){
 const a=synth(k,lowLight,true);
 const result=V.detect(a.rgba,a.w,a.h);
 assert.ok(result&&result.points.length===7);
 const shot=V.readColors(a.rgba,a.w,a.h,result.points);
 assert.deepStrictEqual(Array.from(shot.raw),a.raw);
 assert.ok(shot.confidence.every(x=>x>=.68));
}
console.log("Stickerless cube with warm background: 3 x 27 colours");

// Reflections on glossy stickers should prompt a manual check, while
// a yellow highlight must stay distinguishable from a white sticker.
for(const [rgb,expected] of [[[231,214,228],null],[[253,170,155],null],[[213,245,140],1],[[235,237,240],0]]){
 const pixels=new Uint8ClampedArray(128*128*4);
 for(let i=0;i<pixels.length;i+=4)pixels.set([...rgb,255],i);
 const shot=V.readColors(pixels,128,128,[[64,14],[12,30],[64,46],[116,30],[12,93],[64,109],[116,93]]);
 if(expected==null)assert.ok(shot.confidence.every(x=>x<.68));
 else assert.ok(shot.raw.every(c=>c===expected)&&shot.confidence.every(x=>x>=.68));
}
console.log("Glare and pale yellow colour tests passed");
