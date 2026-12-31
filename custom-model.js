"use strict";
const CustomModel=(()=>{
const base={load:25,heat:20,vibration:15,wear:5},fields=Object.keys(base);
const normalize=v=>Object.fromEntries(fields.map(k=>[k,Math.max(0,Math.min(100,Number.isFinite(Number(v?.[k]))?Number(v[k]):base[k]))]));
const level=score=>score>=80?"critical":score>=55?"warn":"healthy";
function evaluate(f,catalog,inputs={},time=0){
 const d=Object.create(null),sources=[];
 const own=f.assets.map(a=>{const parts=(catalog[a.id]||[]).map((name,i)=>{const v=normalize(inputs[a.id+":"+i]||base),score=Math.max(...Object.values(v)),maxField=fields.find(k=>v[k]===score);return {id:a.id+":"+i,index:i,name,asset:a.id,assetName:a.name,inputs:v,score,maxField,status:level(score),damage:Math.max(0,(score-40)/60*100)}});
 const peak=parts.reduce((v,p)=>Math.max(v,p.score),0),damage=parts.reduce((v,p)=>Math.max(v,p.damage),0);
 if(peak>=55)sources.push(...parts.filter(p=>p.score>=55));return {...a,parts,score:peak,ownDamage:damage};});
 const dt=Math.max(0,Math.min(time,60));
 for(const a of own){if(a.ownDamage<=0)continue;const dist=SafeModel.distances(f,a.id);for(const b of own){const hops=dist[b.id];if(hops===undefined||hops===0)continue;const impact=a.ownDamage*Math.pow(.57,hops)*Math.min(1,dt/(hops*12));d[b.id]=Math.max(d[b.id]||0,impact)}}
 const assets=own.map(a=>{const propagated=d[a.id]||0,damage=Math.max(a.ownDamage,propagated),status=a.score>=80?"critical":a.score>=55||propagated>=25?"warn":"healthy";return {...a,damage,propagated,health:Math.round(100-damage),status};});
 const average=assets.reduce((n,a)=>n+a.damage,0)/Math.max(1,assets.length),max=Math.max(0,...assets.map(a=>a.damage)),allParts=assets.flatMap(a=>a.parts);
 return {assets,parts:allParts,sources:sources.sort((a,b)=>b.score-a.score),health:Math.round(100-average),production:Math.round(Math.max(0,100-average*1.55)),risk:Math.min(100,Math.round(max*.8+average*.7)),incidents:assets.filter(a=>a.status!=="healthy").length,affected:assets.filter(a=>a.status!=="healthy"||a.damage>=5).length,criticalParts:allParts.filter(p=>p.status==="critical").length,warningParts:allParts.filter(p=>p.status==="warn").length};
}
return{base,fields,normalize,level,evaluate};
})();
if(typeof module!=="undefined"){global.SafeModel=require("./model.js");module.exports=CustomModel}
