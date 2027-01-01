"use strict";
/* Deterministic playback of saved measured per-second averages (never a live hardware feed). */
(function(root){
 const END=60;
 function second(value){
  const n=Number(value);
  if(!Number.isFinite(n)) throw new TypeError("Replay position must be finite");
  return Math.max(1,Math.min(END,Math.floor(n)));
 }
 function frame(sample,sensors,position){
  const t=second(position);
  if(!sample || !sample.traces || !Array.isArray(sensors)) throw new TypeError("Invalid sample");
  return sensors.map(sensor=>{
   const trace=sample.traces[sensor.id];
   if(!Array.isArray(trace)||trace.length!==END||!trace.every(Number.isFinite)) throw new TypeError("Invalid trace for "+sensor.id);
   return {id:sensor.id,name:sensor.name,unit:sensor.unit,reading:trace[t-1],prefix:trace.slice(0,t)};
  });
 }
 function advance(position){return second(second(position)+1);}
 const api={END,second,frame,advance};
 if(typeof module==="object"&&module.exports) module.exports=api;
 else root.HydraulicReplay=api;
})(globalThis);
