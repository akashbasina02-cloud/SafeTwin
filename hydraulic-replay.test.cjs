const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const m=JSON.parse(fs.readFileSync(__dirname+"/hydraulic-model.json","utf8"));
const {END,second,frame,advance}=require("./hydraulic-replay.js");
test("bounded replay state rejects non-finite values",()=>{
 assert.equal(second(-10),1);assert.equal(second(60.9),60);assert.equal(second(10.9),10);assert.equal(advance(60),60);
 assert.throws(()=>second(Infinity));assert.throws(()=>second(NaN));
});
test("all 12 held-out cycles replay all six measured channels faithfully",()=>{
 for(const sample of m.samples){
  for(let t=1;t<=END;t++){
   const rows=frame(sample,m.sensors,t);
   assert.equal(rows.length,6);
   for(const row of rows){
    assert.equal(row.reading,sample.traces[row.id][t-1]);
    assert.deepEqual(row.prefix,sample.traces[row.id].slice(0,t));
   }
  }
 }
});
test("malformed measured traces do not silently manufacture readings",()=>{
 const broken={traces:{...m.samples[0].traces,[m.sensors[0].id]:[1]}};
 assert.throws(()=>frame(broken,m.sensors,1));
});
