/* Portable, read-only inference for measured hydraulic cycles. */
(function(root){
  "use strict";
  function predict(model, x) {
    if (!Array.isArray(x) || x.length !== 24 || !x.every(Number.isFinite)) throw new Error("Expected 24 finite sensor features");
    if (model.kind === "logistic") {
      const z=x.map((v,i)=>(v-model.mean[i])/model.scale[i]);
      const logits=model.coef.map((w,k)=>w.reduce((a,v,i)=>a+v*z[i],model.intercept[k]));
      const m=Math.max(...logits), e=logits.map(v=>Math.exp(v-m)), sum=e.reduce((a,b)=>a+b,0);
      return e.map(v=>v/sum);
    }
    if (model.kind !== "trees") throw new Error("Unknown model");
    const p=[0,0,0];
    for(const t of model.trees){
      let j=0;
      while(t.left[j]>=0) j=Math.fround(x[t.feature[j]])<=t.threshold[j]?t.left[j]:t.right[j];
      t.proba[j].forEach((v,i)=>{p[i]+=v/model.trees.length});
    }
    return p;
  }
  function novelty(a,x){
    if(!Array.isArray(x)||x.length!==24||!x.every(Number.isFinite)) throw new Error("Expected 24 finite sensor features");
    return x.map((v,i)=>Math.abs((v-a.center[i])/a.scale[i])).sort((a,b)=>b-a).slice(0,4).reduce((a,b)=>a+b,0)/4;
  }
  function explain(model,x){
    if(model.kind!=="logistic") return [];
    const p=predict(model,x), ranked=[0,1,2].sort((a,b)=>p[b]-p[a]), [top,next]=ranked;
    return x.map((v,i)=>({index:i, contribution:(model.coef[top][i]-model.coef[next][i])*(v-model.mean[i])/model.scale[i]}))
      .sort((a,b)=>Math.abs(b.contribution)-Math.abs(a.contribution));
  }
  const api={predict,novelty,explain};
  if(typeof module==="object"&&module.exports) module.exports=api; else root.HydraulicInference=api;
})(globalThis);
