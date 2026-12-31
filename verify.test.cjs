"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the exact browser model scripts in an isolated Node context.
const root = __dirname;
const context = vm.createContext({});
for (const filename of ["model.js", "custom-model.js", "production.js", "ai-model.js", "ai.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), "utf8"), context, { filename });
}
const { SafeModel, CustomModel, Production, DiagnosticAI } = vm.runInContext(
  "({SafeModel, CustomModel, Production, DiagnosticAI})", context
);
const last = frames => frames.at(-1);
const catalogFor = facility => Object.fromEntries(
  facility.assets.map(asset => [asset.id, Array.from({ length: 8 }, (_, i) => "Test component " + i)])
);

test("two facility networks contain unique equipment and valid references", () => {
  assert.equal(SafeModel.facilities.length, 2);
  let count = 0;
  for (const facility of SafeModel.facilities) {
    const ids = new Set(facility.assets.map(asset => asset.id));
    assert.equal(ids.size, facility.assets.length);
    count += ids.size;
    for (const [from, to] of facility.edges) {
      assert.ok(ids.has(from) && ids.has(to));
    }
    for (const id of [...facility.line, ...facility.supply]) assert.ok(ids.has(id));
    for (const [name, id, index, feature, value] of facility.demos) {
      assert.ok(ids.has(id), name);
      assert.ok(index >= 0 && index < catalogFor(facility)[id].length);
      assert.ok(CustomModel.fields.includes(feature));
      assert.ok(value >= 80 && value <= 100);
    }
  }
  assert.equal(count, 20);
});

test("health thresholds and bounded custom inputs are deterministic", () => {
  assert.equal(CustomModel.level(54), "healthy");
  assert.equal(CustomModel.level(55), "warn");
  assert.equal(CustomModel.level(79), "warn");
  assert.equal(CustomModel.level(80), "critical");
  const normalized = CustomModel.normalize({ load: -10, heat: 120, vibration: "invalid" });
  assert.equal(normalized.load, 0);
  assert.equal(normalized.heat, 100);
  assert.equal(normalized.vibration, CustomModel.base.vibration);
  assert.equal(normalized.wear, CustomModel.base.wear);
});

for (const facility of SafeModel.facilities) {
  for (const [name, id, partIndex, field, value] of facility.demos) {
    test(facility.id + " / " + name + ": loss, restoration, and bounded queues", () => {
      const catalog = catalogFor(facility);
      const edit = { [id + ":" + partIndex]: { ...CustomModel.base, [field]: value } };
      const base = Production.build(facility, catalog, {}, 30);
      const fault = Production.build(facility, catalog, edit, 30, 3);
      const restored = Production.build(facility, catalog, edit, 30, 3, 10);
      assert.ok(last(base).completed > last(fault).completed, "fault reduces throughput");
      assert.ok(last(restored).completed > last(fault).completed, "restoration improves throughput");
      assert.ok(last(restored).completed <= last(base).completed);
      assert.equal(Production.at(fault, 0).completed, Production.at(base, 0).completed);
      assert.equal(Production.at(fault, 2).completed, Production.at(base, 2).completed);
      const evaluated = CustomModel.evaluate(facility, catalog, edit, 8);
      assert.equal(evaluated.parts.find(part => part.id === id + ":" + partIndex).status, "critical");
      for (const frames of [base, fault, restored]) {
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          assert.ok(frame.station.every(s => s.count <= 4 && s.count >= 0));
          assert.ok(frame.units.every(u => u.p >= 0 && u.p <= 1));
          if (i) assert.ok(frame.completed >= frames[i-1].completed && frame.time >= frames[i-1].time);
        }
      }
      assert.equal(JSON.stringify(Production.build(facility, catalog, edit, 30, 3)), JSON.stringify(fault));
    });
  }
}

test("browser ML inference scores sum to one and produce a thermal pattern", () => {
  const prediction = DiagnosticAI.predict({ load: 25, heat: 95, vibration: 15, wear: 5 });
  const total = prediction.ranked.reduce((sum, label) => sum + label.score, 0);
  assert.ok(Math.abs(1 - total) < 1e-10);
  assert.equal(prediction.ranked.length, 6);
  assert.equal(prediction.top.label, "Thermal anomaly");
  assert.equal(prediction.contributions.length, 4);
  assert.ok(prediction.ranked.every(label => Number.isFinite(label.score) && label.score >= 0 && label.score <= 1));
});
