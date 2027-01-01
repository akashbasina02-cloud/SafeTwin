const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const m=JSON.parse(fs.readFileSync(__dirname+'/hydraulic-model.json','utf8'));
const {predict,novelty,explain}=require('./hydraulic-inference.js');
test('source provenance and grouped split accounting',()=>{
 assert.equal(m.schema,1); assert.equal(m.split.reduce((a,b)=>a+b.cycles,0),2205);
 assert.equal(m.split.reduce((a,b)=>a+b.groups,0),48);
 for(const s of m.split) assert.equal(s.class_counts.reduce((a,b)=>a+b,0),s.cycles);
 assert.equal(m.archive_sha256.length,64);
});
test('winner selected by validation only; all test matrices reconcile',()=>{
 assert.equal(m.models.slice(1).sort((a,b)=>b.validation.macro_f1-a.validation.macro_f1)[0].name,m.winner);
 for(const r of m.models) {
  assert.equal(r.test.confusion.flat().reduce((a,b)=>a+b,0),m.split[2].cycles);
  assert.ok(Math.abs(r.test.accuracy-r.test.confusion.reduce((a,b,i)=>a+b[i],0)/m.split[2].cycles)<1e-12);
 }
});
test('browser predictions agree with Python probabilities on every held-out example',()=>{
 for(const s of m.samples){
  const p=predict(m.model,s.features);
  assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-12);
  p.forEach((n,i)=>assert.ok(Math.abs(n-s.probabilities[i])<1e-10));
  assert.equal(p.indexOf(Math.max(...p)),s.predicted);
  assert.ok(Math.abs(novelty(m.anomaly,s.features)-s.novelty)<1e-10);
  for(const sensor of m.sensors) assert.equal(s.traces[sensor.id].length,60);
 }
});
test('explanation algebra matches winner-runner-up log odds',()=>{
 if(m.model.kind!=='logistic') return;
 for(const s of m.samples){
  const p=predict(m.model,s.features), rank=[0,1,2].sort((a,b)=>p[b]-p[a]);
  const [a,b]=rank; const sum=explain(m.model,s.features).reduce((x,y)=>x+y.contribution,0)+m.model.intercept[a]-m.model.intercept[b];
  assert.ok(Math.abs(sum-Math.log(p[a]/p[b]))<1e-9);
 }
});
test('invalid input rejected; experimental anomaly test reconciles',()=>{
 assert.throws(()=>predict(m.model,[1,2]));
 assert.throws(()=>novelty(m.anomaly,Array(24).fill(NaN)));
 assert.equal(m.anomaly.test.confusion.flat().reduce((a,b)=>a+b,0),m.split[2].cycles);
});
