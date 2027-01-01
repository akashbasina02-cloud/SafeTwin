"use strict";
(async function(){
 const el=id=>document.getElementById(id), pct=v=>(v*100).toFixed(1)+"%", fixed=v=>v.toFixed(3);
 const set=(id,t)=>el(id).textContent=t;
 function opt(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
 try {
  const res=await fetch("hydraulic-model.json");if(!res.ok)throw Error("Could not load model evidence");
  const d=await res.json(), inf=globalThis.HydraulicInference;
  const winner=d.models.find(r=>r.name===d.winner), names=["None","Weak","Severe"];
  set("total",d.split.reduce((a,b)=>a+b.cycles,0).toLocaleString());
  set("accuracy",pct(winner.test.accuracy));set("f1",pct(winner.test.macro_f1));set("winner",d.winner);
  set("groups",d.split[2].groups);set("testCount",d.split[2].cycles+" unseen cycles");
  d.samples.forEach((s,i)=>opt(el("cycle"),i,"Cycle "+s.cycle+" · held-out"));
  d.sensors.forEach(s=>opt(el("sensor"),s.id,s.name+" ("+s.unit+")"));
  el("sensor").value="FS1";
  const fmt=(s)=>s<0?"bad":"good";
  function renderTrace(){
    const sample=d.samples[Number(el("cycle").value)], sensor=d.sensors.find(s=>s.id===el("sensor").value), values=sample.traces[sensor.id];
    const min=Math.min(...values),max=Math.max(...values),range=max-min||1;
    const xp=i=>55+i/59*463, yp=v=>205-(v-min)/range*175;
    const pts=values.map((v,i)=>xp(i).toFixed(2)+","+yp(v).toFixed(2)).join(" ");
    el("trace").innerHTML=Array.from({length:5},(_,i)=>{const t=min+range*i/4,y=yp(t);return '<line x1="55" x2="518" y1="'+y+'" y2="'+y+'" stroke="#31434c"/><text x="48" y="'+(y+4)+'" fill="#a4b8bf" text-anchor="end" font-size="10">'+t.toFixed(2)+'</text>'}).join("")+
    '<polyline points="'+pts+'" fill="none" stroke="#5de0d0" stroke-width="2.5"/>'+
    [0,15,30,45,59].map(i=>'<text x="'+xp(i)+'" y="226" fill="#a4b8bf" text-anchor="middle" font-size="12">'+(i+1)+'s</text>').join("");
    set("traceInfo",sensor.name+" · "+sensor.hz+" Hz original measurements, averaged to one point per second. Unit: "+sensor.unit+".");
  }
  function run(){
    const s=d.samples[Number(el("cycle").value)], p=inf.predict(d.model,s.features), label=p.indexOf(Math.max(...p)), z=inf.novelty(d.anomaly,s.features);
    set("pred",d.classes[label]);el("pred").className=label===0?"good":label===1?"warn":"bad";
    set("actual","Measured label: "+d.classes[s.actual]+" · "+(label===s.actual?"Match":"Mismatch"));
    el("probabilities").innerHTML=p.map((v,i)=>'<div class="prob"><div class="row"><span>'+d.classes[i]+'</span><b>'+pct(v)+'</b></div><div class="track"><i style="width:'+pct(v)+'"></i></div></div>').join("");
    set("novelty",z.toFixed(2));set("noveltyStatus",(z>d.anomaly.threshold?"Above":"Below")+" experimental threshold "+d.anomaly.threshold.toFixed(2)+".");
    el("explanation").innerHTML=inf.explain(d.model,s.features).slice(0,5).map(f=>'<div class="row feature"><span>'+d.sensors[Math.floor(f.index/4)].name+' · '+d.stats[f.index%4]+'</span><b class="'+fmt(f.contribution)+'">'+(f.contribution>=0?"+":"")+f.contribution.toFixed(2)+'</b></div>').join("")||"Global importance shown below.";
    renderTrace();
  }
  el("models").innerHTML=d.models.map(r=>'<tr class="'+(r.name===d.winner?"winner":"")+'"><td>'+r.name+'</td><td>'+fixed(r.validation.macro_f1)+'</td><td>'+fixed(r.test.macro_f1)+'</td><td>'+pct(r.test.accuracy)+'</td></tr>').join("");
  el("split").innerHTML=d.split.map(s=>'<span style="width:'+s.cycles/2205*100+'%"></span>').join("");
  set("splitText",d.split.map(s=>s.name+": "+s.cycles+" cycles / "+s.groups+" groups").join(" · "));
  set("anomalyMetric","ROC-AUC "+fixed(d.anomaly.test.roc_auc)+" · precision "+pct(d.anomaly.test.precision)+" · recall "+pct(d.anomaly.test.recall));
  el("matrix").innerHTML="<thead><tr><th>Actual ↓ / Pred. →</th>"+names.map(n=>"<th>"+n+"</th>").join("")+"</tr></thead><tbody>"+winner.test.confusion.map((r,i)=>"<tr><th>"+names[i]+"</th>"+r.map((n,j)=>'<td style="background:'+(i===j?"rgba(93,224,208,":"rgba(255,117,135,")+Math.min(.75,.07+n/Math.max(...r)*.6)+')">'+n+"</td>").join("")+"</tr>").join("")+"</tbody>";
  el("classMetrics").innerHTML=winner.test.per_class.map((r,i)=>"<tr><td>"+names[i]+"</td><td>"+pct(r.precision)+"</td><td>"+pct(r.recall)+"</td><td>"+pct(r.f1)+"</td></tr>").join("");
  const max=Math.max(...d.importance.map(r=>Math.abs(r.mean_drop)),.000001);
  el("importance").innerHTML=d.importance.map(r=>'<div class="sensor-bar"><div class="row"><span>'+d.sensors.find(s=>s.id===r.sensor).name+'</span><b>'+r.mean_drop.toFixed(3)+'</b></div><div class="track"><i style="width:'+Math.abs(r.mean_drop)/max*100+'%;background:'+(r.mean_drop>=0?"#5de0d0":"#ff7587")+'"></i></div></div>').join("");
  el("sensor").addEventListener("change",renderTrace);el("cycle").addEventListener("change",run);el("run").addEventListener("click",run);
  el("content").hidden=false;run();
 }catch(e){el("error").classList.remove("hidden");set("error","Research lab could not load. "+e.message);}
})();
