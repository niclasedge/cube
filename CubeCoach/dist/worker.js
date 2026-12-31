importScripts("solver.js");
onmessage=e=>{try{postMessage({ok:true,segments:Cube.solve(e.data)})}catch(err){postMessage({ok:false,error:err.message})}};
