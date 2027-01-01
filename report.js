"use strict";
// One deterministic reporting path shared by the browser and Node replay tools.
const ScenarioReport = (() => {
  const schemaVersion = 1;
  const modes = ["baseline", "fault", "recovery"];
  const numberIn = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
  const fail = message => { throw new Error("Invalid scenario: " + message); };

  function normalizeScenario(raw) {
    if (!raw || typeof raw !== "object") fail("missing configuration");
    const facility = SafeModel.facilities.find(f => f.id === raw.facility_id);
    if (!facility) fail("unknown facility");
    if (!numberIn(raw.horizon_minutes, 5, 60) || raw.horizon_minutes % 5 !== 0) fail("horizon must be 5–60 minutes in steps of five");
    if (![0, 3].includes(raw.onset_minutes)) fail("fault onset must be 0 or 3 minutes");
    if (!Number.isInteger(raw.recovery_minutes) || !numberIn(raw.recovery_minutes, raw.onset_minutes + 1, raw.horizon_minutes - 1)) fail("restoration must follow fault onset and precede the horizon");
    if (!["fault", "recovery"].includes(raw.active_case)) fail("unknown playback case");
    if (!numberIn(raw.observation_minutes, 0, raw.horizon_minutes)) fail("observation outside horizon");
    const catalog = {};
    if (!raw.catalog || typeof raw.catalog !== "object" || Object.keys(raw.catalog).length !== facility.assets.length) fail("catalog does not match facility");
    for (const asset of facility.assets) {
      const components = raw.catalog[asset.id];
      if (!Array.isArray(components) || !components.length || components.length > 64 || !components.every(n => typeof n === "string" && n.length > 0 && n.length <= 200)) fail("invalid component catalog for " + asset.id);
      catalog[asset.id] = [...components];
    }
    const validParts = new Set(Object.entries(catalog).flatMap(([id, components]) => components.map((_, i) => id + ":" + i)));
    if (!validParts.has(raw.selected_part)) fail("selected component not in catalog");
    if (!raw.inputs || typeof raw.inputs !== "object" || Array.isArray(raw.inputs)) fail("invalid input map");
    const inputs = {};
    for (const key of Object.keys(raw.inputs).sort()) {
      if (!validParts.has(key)) fail("unknown input component " + key);
      const reading = raw.inputs[key];
      if (!reading || typeof reading !== "object" || Object.keys(reading).length !== CustomModel.fields.length || !CustomModel.fields.every(k => numberIn(reading[k], 0, 100))) fail("all four condition indices must be numbers in [0, 100]");
      inputs[key] = CustomModel.normalize(reading);
    }
    return { facility_id: facility.id, catalog, inputs,
      horizon_minutes: raw.horizon_minutes, onset_minutes: raw.onset_minutes,
      recovery_minutes: raw.recovery_minutes, active_case: raw.active_case,
      observation_minutes: raw.observation_minutes, selected_part: raw.selected_part };
  }

  const inputsAt = (s, mode, t) => mode === "baseline" || t < s.onset_minutes || (mode === "recovery" && t >= s.recovery_minutes) ? {} : s.inputs;
  const productionRow = frame => ({ time_minutes: Number(frame.time.toFixed(6)), completed_units: frame.completed,
    queued_units: frame.queued, stopped_stations: frame.stopped, supply_factor: frame.supplyFactor,
    stations: frame.station.map(st => ({ asset_id: st.id, in_process: st.count, waiting: st.queue, speed_factor: st.speed, state: st.state })) });

  function build(raw) {
    const s = normalizeScenario(raw);
    const f = SafeModel.facilities.find(facility => facility.id === s.facility_id);
    const frames = {
      baseline: Production.build(f, s.catalog, {}, s.horizon_minutes),
      fault: Production.build(f, s.catalog, s.inputs, s.horizon_minutes, s.onset_minutes),
      recovery: Production.build(f, s.catalog, s.inputs, s.horizon_minutes, s.onset_minutes, s.recovery_minutes)
    };
    const cases = Object.fromEntries(modes.map(mode => {
      const rows = frames[mode].map(productionRow), final = rows.at(-1);
      const ending = CustomModel.evaluate(f, s.catalog, inputsAt(s, mode, s.horizon_minutes), Math.max(0, s.horizon_minutes - s.onset_minutes));
      return [mode, { summary: { completed_units: final.completed_units, queued_units: final.queued_units,
        stopped_stations: final.stopped_stations, peak_queued_units: Math.max(...rows.map(r => r.queued_units)),
        ending_health_index: ending.health, ending_production_index: ending.production, ending_risk_index: ending.risk }, timeline: rows }];
    }));
    function selectedAt(t) {
      const evaluated = CustomModel.evaluate(f, s.catalog, inputsAt(s, s.active_case, t), Math.max(0, t - s.onset_minutes));
      const part = evaluated.parts.find(p => p.id === s.selected_part);
      return { elapsed_minutes: t, component_id: part.id, component_name: part.name,
        condition_indices: part.inputs, rule_status: part.status, condition_score: part.score,
        ml_prediction: DiagnosticAI.predict(part.inputs) };
    }
    const base = cases.baseline.summary.completed_units, fault = cases.fault.summary.completed_units,
      recovery = cases.recovery.summary.completed_units;
    return { application: "SafeTwin 3.1", report_schema_version: schemaVersion,
      scope: "Educational synthetic simulation. No real equipment measurements, industrial predictions or equipment control.",
      scenario: s, facility_name: f.name, virtual_step_minutes: Production.step,
      cases, comparison: { baseline_minus_fault: base - fault, recovery_minus_fault: recovery - fault },
      diagnostics: { synthetic_held_out_accuracy: DiagnosticAI.model.test.accuracy,
        synthetic_shifted_accuracy: DiagnosticAI.model.stress.accuracy,
        observation: selectedAt(s.observation_minutes), horizon_end: selectedAt(s.horizon_minutes) } };
  }

  function toCSV(report) {
    const rows = ["case,elapsed_minutes,completed_units,queued_units,stopped_stations,supply_factor"];
    for (const mode of modes) {
      for (const row of report.cases[mode].timeline) {
        rows.push([mode, row.time_minutes, row.completed_units, row.queued_units, row.stopped_stations, row.supply_factor].join(","));
      }
    }
    return rows.join("\n") + "\n";
  }
  return { build, toCSV, schemaVersion };
})();
