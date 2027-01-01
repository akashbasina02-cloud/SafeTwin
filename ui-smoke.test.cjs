"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// A lightweight DOM fixture executes the actual application event handlers.
// This checks wiring/state/download contents, NOT browser layout or WebGL rendering.
test("published entry-point scripts and run/export/recovery/reset handlers are connected", async () => {
  const root = __dirname;
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);
  assert.deepEqual(scripts, ["model.js", "custom-model.js", "production.js", "ai-model.js", "ai.js", "report.js", "app.js", "studio.js"]);
  const nodes = new Map();
  const empty = () => [];
  const noop = () => {};
  const draw = new Proxy({}, { get: () => noop });
  function element(id = "") {
    return { id, value: "", textContent: "", innerHTML: "", hidden: false, disabled: false,
      style: {}, dataset: {}, className: "", classList: { toggle: noop, add: noop, remove: noop },
      addEventListener: noop, querySelectorAll: empty, getBoundingClientRect: () => ({ width: 0 }),
      getContext: () => draw };
  }
  for (const match of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const node = element(match[1]);
    node.disabled = /\bdisabled\b/.test(match[0]);
    for (const [attribute, value] of [...match[0].matchAll(/\b(min|max|value)="([^"]+)"/g)].map(m => [m[1], m[2]])) node[attribute] = value;
    nodes.set(match[1], node);
  }
  const downloads = [], blobs = [];
  const document = { getElementById: id => nodes.get(id) || null, querySelectorAll: empty,
    createElement: tag => ({ click() { if (tag === "a") downloads.push(this.download); } }) };
  const context = vm.createContext({ document, window: {}, Blob, URL: {
    createObjectURL(blob) { blobs.push(blob); return "blob:test-" + blobs.length; }, revokeObjectURL: noop },
    ResizeObserver: class { observe() {} }, performance: { now: () => 0 }, setTimeout: noop, clearTimeout: noop });
  // Renderer-specific geometry is exercised separately in deployment. Supply schematic labels here.
  for (const filename of scripts.slice(0, -1)) {
    vm.runInContext(fs.readFileSync(path.join(root, filename), "utf8"), context, { filename });
  }
  const execute = code => vm.runInContext(code, context);
  execute(`window.studioCatalog=()=>Object.fromEntries(F().assets.map(a=>[a.id, Array.from({length:8},(_,i)=>"Fixture component "+i)]));
    window.initCustom(window.studioCatalog());`);
  assert.equal(nodes.get("exportReport").disabled, true);
  assert.equal(nodes.get("exportCSV").disabled, true);
  execute(`state.demo=1; const demo=F().demos[1];state.selected=demo[1];state.part=demo[2];
    state.drafts[state.plant][partKey(demo[1],demo[2])]={...CM.base,[demo[3]]:demo[4]};`);
  nodes.get("run").onclick();
  assert.equal(nodes.get("exportReport").disabled, false);
  assert.equal(nodes.get("exportCSV").disabled, false);
  execute("seek(2)");
  nodes.get("exportReport").onclick();
  nodes.get("exportCSV").onclick();
  assert.deepEqual(downloads, ["SafeTwin-BV-01-report.json", "SafeTwin-BV-01-report.csv"]);
  const report = JSON.parse(await blobs[0].text());
  assert.equal(report.diagnostics.observation.rule_status, "healthy");
  assert.equal(report.diagnostics.horizon_end.rule_status, "critical");
  assert.equal(report.cases.fault.summary.completed_units, Number(nodes.get("cmpFault").textContent));
  assert.equal((await blobs[1].text()).trimEnd().split("\n").length, 454);
  nodes.get("runRecovery").onclick();
  execute("seek(11)");
  nodes.get("recoveryTime").value = "12";
  nodes.get("recoveryTime").onchange();
  assert.equal(execute("state.recovery"), 12);
  assert.equal(execute("state.frames===state.comparison.recovered"), true);
  nodes.get("exportReport").onclick();
  const restored = JSON.parse(await blobs[2].text());
  assert.equal(restored.scenario.recovery_minutes, 12);
  assert.equal(restored.diagnostics.observation.rule_status, "critical");
  assert.equal(restored.diagnostics.horizon_end.rule_status, "healthy");
  execute("plantChange(1)");
  assert.equal(nodes.get("exportReport").disabled, true);
  assert.equal(nodes.get("exportCSV").disabled, true);
  nodes.get("run").onclick();
  nodes.get("exportReport").onclick();
  assert.equal(JSON.parse(await blobs[3].text()).scenario.facility_id, "AU-02");
  nodes.get("reset").onclick();
  assert.equal(nodes.get("exportReport").disabled, true);
  assert.equal(nodes.get("exportCSV").disabled, true);
});
