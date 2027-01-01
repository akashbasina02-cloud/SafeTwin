"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

// Load the same model and export scripts shipped to the browser (no dependencies).
const context = vm.createContext({});
for (const filename of ["model.js", "custom-model.js", "production.js", "ai-model.js", "ai.js", "report.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, filename), "utf8"), context, { filename });
}
const ScenarioReport = vm.runInContext("ScenarioReport", context);

function replay(filename) {
  // Bound local input before parsing; an ordinary 60-minute export is much smaller.
  if (fs.statSync(filename).size > 10_000_000) throw new Error("Report exceeds the 10 MB replay limit");
  const report = JSON.parse(fs.readFileSync(filename, "utf8"));
  if (report.report_schema_version !== ScenarioReport.schemaVersion) throw new Error("Unsupported report schema version");
  const recomputed = JSON.parse(JSON.stringify(ScenarioReport.build(report.scenario)));
  assert.deepEqual(report, recomputed, "Report differs from recomputed scenario (different model, data, or tampering)");
  return recomputed;
}
if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw new Error("Usage: node replay-report.cjs <report.json>");
    const report = replay(process.argv[2]);
    console.log("Replay verified: " + report.facility_name + " / " + report.scenario.horizon_minutes + " min");
    for (const [name, value] of Object.entries(report.cases)) console.log(`${name}: ${value.summary.completed_units} completed virtual units`);
    console.log("All exported fields match the deterministic model. Synthetic simulation only.");
  } catch (err) {
    console.error("Replay failed:", err.message);
    process.exitCode = 1;
  }
}
module.exports = { replay };
