"use strict";
const DiagnosticAI=(()=>{
const m=AI_MODEL;
function predict(readings){
 const x=m.features.map((k,i)=>(Number(readings[k])-m.mean[i])/m.scale[i]);
 const logits=m.weights.map((w,i)=>w.reduce((sum,v,j)=>sum+v*x[j],m.bias[i]));
 const peak=Math.max(...logits),exps=logits.map(v=>Math.exp(v-peak)),total=exps.reduce((s,v)=>s+v,0);
 const ranked=exps.map((v,i)=>({label:m.labels[i],score:v/total,index:i})).sort((a,b)=>b.score-a.score);
 const top=ranked[0],runner=ranked[1];
 let contributions=m.features.map((k,i)=>({name:k,reading:readings[k],weight:x[i]*(m.weights[top.index][i]-m.weights[runner.index][i])})).sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight));
 return {top,ranked,contributions,lowConfidence:top.score<.65||top.score-runner.score<.2};
}
return{predict,model:m}
})();
