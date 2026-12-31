"use strict";
const Production=(()=>{
const step=.20, capacity=4, service=.95, entryEvery=1.1;
function build(f,catalog,inputs,horizon,onset=0,recovery=Infinity){
let units=[],completed=0,nextID=0,entry=0,frames=[],baseline=CustomModel.evaluate(f,catalog,{},0);
let line=f.line, maxSteps=Math.ceil(horizon/step);units=line.map((_,i)=>({id:nextID++,s:i,p:.35+(i%3)*.14}));
for(let k=0;k<=maxSteps;k++){
 const time=Math.min(horizon,k*step),r=time<onset||time>=recovery?baseline:CustomModel.evaluate(f,catalog,inputs,time-onset);
 const by=Object.fromEntries(r.assets.map(a=>[a.id,a])),supply=f.supply.map(id=>by[id]),supplyFactor=supply.some(a=>a.status==="critical")?0:Math.min(1,...supply.map(a=>a.health/100));
 if(!supply.length||supplyFactor>0){entry+=k===0?1:step*supplyFactor;if(entry>=entryEvery&&units.filter(u=>u.s===0).length<capacity){entry-=entryEvery;units.push({id:nextID++,s:0,p:0})}}
 const counts=()=>line.map((_,i)=>units.filter(u=>u.s===i).length);
 let queues=counts(),speeds=line.map((id,i)=>{const a=by[id];if(a.status==="critical"||f.edges.some(([src,dst])=>dst===id&&by[src]?.type==="power"&&by[src].status==="critical"))return 0;if(i===0&&f.supply.length)return supplyFactor*Math.max(.18,a.health/100);return Math.max(.12,a.health/100)});
 for(let i=line.length-1;i>=0;i--){
  const same=units.filter(u=>u.s===i).sort((a,b)=>b.p-a.p||a.id-b.id);
  if(!same.length)continue;
  const first=same[0];
  if(k>0)first.p=Math.min(1,first.p+step*speeds[i]/service);
  if(first.p>=1&&speeds[i]>0){
   if(i===line.length-1){units=units.filter(u=>u.id!==first.id);completed++;}
   else if(queues[i+1]<capacity){first.s=i+1;first.p=0;queues[i+1]++;}
  }
 }
 queues=counts();
 const station=line.map((id,i)=>({id,count:queues[i],queue:Math.max(0,queues[i]-1),speed:speeds[i],state:speeds[i]===0?"STOPPED":queues[i]>1?"QUEUED":queues[i]===0?"WAITING":"RUNNING"}));
 frames.push({time,units:units.map(u=>({...u,rank:units.filter(v=>v.s===u.s&&v.id<u.id).length})),station,completed,queued:station.reduce((n,s)=>n+s.queue,0),stopped:station.filter(s=>s.state==="STOPPED").length,supplyFactor});
}
return frames;
}
function at(frames,t){if(!frames?.length)return {time:0,units:[],station:[],completed:0,queued:0,stopped:0,supplyFactor:1};const idx=Math.min(frames.length-1,Math.max(0,t/step)),i=Math.floor(idx),f=idx-i,a=frames[i],b=frames[Math.min(i+1,frames.length-1)];if(f<=0||a===b)return a;const next=new Map(b.units.map(u=>[u.id,u]));return {...a,units:a.units.map(u=>{const v=next.get(u.id);return v&&v.s===u.s?{...u,p:u.p+(v.p-u.p)*f}:u})}}
return{build,at,step}
})();
if(typeof module!=="undefined")module.exports=Production;
