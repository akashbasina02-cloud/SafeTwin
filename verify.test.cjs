"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the exact browser model scripts in an isolated Node context.
const root = __dirname;
const context = vm.createContext({});
for (const filename of ["model.js", "custom-model.js", "production.js", "ai-model.js", "ai.js", "report.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), "utf8"), context, { filename });
}
const { SafeModel, CustomModel, Production, DiagnosticAI, ScenarioReport } = vm.runInContext(
  "({SafeModel, CustomModel, Production, DiagnosticAI, ScenarioReport})", context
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


const scenario = (facility = SafeModel.facilities[0], mode = "fault", observation = 8) => {
  const [, id, index, field, value] = facility.demos[1];
  return { facility_id: facility.id, catalog: catalogFor(facility),
    inputs: { [id + ":" + index]: { ...CustomModel.base, [field]: value } },
    horizon_minutes: 30, onset_minutes: 3, recovery_minutes: 10,
    active_case: mode, observation_minutes: observation, selected_part: id + ":" + index };
};
const portable = object => JSON.parse(JSON.stringify(object));
for (const facility of SafeModel.facilities) {
  test(facility.id + " / report captures all three deterministic case timelines", () => {
    const configuration = scenario(facility);
    const report = ScenarioReport.build(configuration);
    assert.equal(report.report_schema_version, 1);
    assert.equal(report.scenario.facility_id, facility.id);
    assert.equal(report.virtual_step_minutes, Production.step);
    const { baseline, fault, recovery } = report.cases;
    assert.ok(baseline.summary.completed_units > fault.summary.completed_units);
    assert.ok(recovery.summary.completed_units > fault.summary.completed_units);
    assert.equal(report.comparison.baseline_minus_fault, baseline.summary.completed_units - fault.summary.completed_units);
    assert.equal(report.comparison.recovery_minus_fault, recovery.summary.completed_units - fault.summary.completed_units);
    for (const value of [baseline, fault, recovery]) {
      assert.equal(value.timeline.length, 151);
      assert.equal(value.timeline[0].time_minutes, 0);
      assert.equal(value.timeline.at(-1).time_minutes, 30);
      assert.equal(value.summary.completed_units, value.timeline.at(-1).completed_units);
      for (const row of value.timeline) {
        assert.equal(row.stations.length, facility.line.length);
        assert.equal(row.queued_units, row.stations.reduce((n, station) => n + station.waiting, 0));
        assert.equal(row.stopped_stations, row.stations.filter(station => station.state === "STOPPED").length);
      }
    }
    assert.equal(JSON.stringify(report), JSON.stringify(ScenarioReport.build(portable(configuration))));
  });
}

test("diagnostic observation and horizon end use explicit scheduled conditions", () => {
  const beforeFault = ScenarioReport.build(scenario(undefined, "fault", 2));
  assert.equal(beforeFault.diagnostics.observation.rule_status, "healthy");
  assert.equal(beforeFault.diagnostics.horizon_end.rule_status, "critical");
  assert.equal(beforeFault.diagnostics.observation.elapsed_minutes, 2);
  assert.equal(beforeFault.diagnostics.horizon_end.elapsed_minutes, 30);
  const recovered = ScenarioReport.build(scenario(undefined, "recovery", 8));
  assert.equal(recovered.diagnostics.observation.rule_status, "critical");
  assert.equal(recovered.diagnostics.horizon_end.rule_status, "healthy");
  const afterRestore = ScenarioReport.build(scenario(undefined, "recovery", 10));
  assert.equal(afterRestore.diagnostics.observation.rule_status, "healthy");
});

test("CSV exports precisely one numeric time-series row per case and sample", () => {
  const report = ScenarioReport.build(scenario());
  const csv = ScenarioReport.toCSV(report).trimEnd().split("\n");
  assert.equal(csv.shift(), "case,elapsed_minutes,completed_units,queued_units,stopped_stations,supply_factor");
  assert.equal(csv.length, 453);
  let rowIndex = 0;
  for (const mode of ["baseline", "fault", "recovery"]) {
    for (const sample of report.cases[mode].timeline) {
      assert.deepEqual(csv[rowIndex++].split(","), [mode, ...[sample.time_minutes, sample.completed_units,
        sample.queued_units, sample.stopped_stations, sample.supply_factor].map(String)]);
    }
  }
});

test("scenario report rejects unknown components, out-of-bounds values and schedules", () => {
  for (const overrides of [
    { facility_id: "unknown" }, { horizon_minutes: 999 }, { onset_minutes: 5 },
    { recovery_minutes: 3 }, { recovery_minutes: 30 }, { observation_minutes: 31 },
    { active_case: "unknown" }, { selected_part: "P-102:999" },
    { inputs: { "bad:0": { ...CustomModel.base } } },
    { inputs: { "P-102:1": { ...CustomModel.base, heat: 101 } } },
    { inputs: { "P-102:1": { heat: 95 } } }, { catalog: {} }
  ]) assert.throws(() => ScenarioReport.build({ ...scenario(), ...overrides }), /Invalid scenario/);
});

test("CLI replay accepts a generated report and detects altered output", () => {
  const os = require("node:os");
  const { spawnSync } = require("node:child_process");
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "safetwin-report-"));
  try {
    const filename = path.join(temporary, "scenario.json");
    const exportReport = portable(ScenarioReport.build(scenario()));
    fs.writeFileSync(filename, JSON.stringify(exportReport));
    const command = [path.join(root, "replay-report.cjs"), filename];
    const accepted = spawnSync(process.execPath, command, { encoding: "utf8" });
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.match(accepted.stdout, /Replay verified/);
    exportReport.cases.fault.summary.completed_units++;
    fs.writeFileSync(filename, JSON.stringify(exportReport));
    const rejected = spawnSync(process.execPath, command, { encoding: "utf8" });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /Report differs from recomputed scenario/);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});
