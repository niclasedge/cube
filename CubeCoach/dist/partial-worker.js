importScripts("solver.js","partial.js","fast.js");
onmessage=e=>{try{
 const {state,mode}=Array.isArray(e.data)?{state:e.data,mode:"video"}:e.data;
 if(mode!=="fast"){const result=Partial.teach(state);if(result.full)FastCube.read(result.state);return postMessage({ok:true,result});}
 const inferred=Partial.infer(state).state;
 if(inferred.some(v=>v<0))return postMessage({ok:true,result:{state:inferred,segments:[],stage:-1,scan:Partial.scanView(inferred),full:false,mode:"fast"}});
 const result=FastCube.solve(inferred),segments=[];
 for(let i=0;i<result.moves.length;i+=8)segments.push({stage:-1,seq:result.moves.slice(i,i+8)});
 postMessage({ok:true,result:{state:inferred,segments,complete:!result.moves.length,stage:-1,full:true,mode:"fast",optimal:result.optimal,method:result.method,length:result.moves.length}});
}catch(err){postMessage({ok:false,error:err.message})}};
