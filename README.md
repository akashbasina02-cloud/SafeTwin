<div align="center">

# SafeTwin

<p align="center"><a href="https://akashbasina02-cloud.github.io/SafeTwin/"><img src="readme-overview.svg" width="100%" alt="SAFETWIN 3.2: 20 Machine twins; 08 Fault scenarios; 26 regression tests"/></a></p>

[![Try: Live demo](https://img.shields.io/badge/Try-Live%20demo-16A085?style=for-the-badge)](https://akashbasina02-cloud.github.io/SafeTwin/) [![Inspect: Reproduce reports](https://img.shields.io/badge/Inspect-Reproduce%20reports-7C3AED?style=for-the-badge)](report.js) [![Verify SafeTwin](https://github.com/akashbasina02-cloud/SafeTwin/actions/workflows/verify.yml/badge.svg)](https://github.com/akashbasina02-cloud/SafeTwin/actions/workflows/verify.yml)

### AI-powered factory-wide process digital twin

**Predict. Simulate. Prevent.**

![Version](https://img.shields.io/badge/version-3.2-18BFA0?style=for-the-badge)
![WebGL](https://img.shields.io/badge/WebGL-3D-7E57C2?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-ML-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Simulation](https://img.shields.io/badge/scope-software_only-FF657A?style=for-the-badge)

# [▶ Launch live demo](https://akashbasina02-cloud.github.io/SafeTwin/)

[![Explore: Real sensor AI research lab](https://img.shields.io/badge/Explore-Real%20sensor%20AI%20lab-E052A9?style=for-the-badge)](https://akashbasina02-cloud.github.io/SafeTwin/hydraulic-lab.html)

[Project overview](#project-overview) · [Factory environments](#factory-environments) · [Simulation walkthrough](#simulation-walkthrough) · [Scenario reports](#reproducible-scenario-reports) · [ML validation](#machine-learning-validation) · [Measured sensor research](#measured-hydraulic-sensor-research) · [Run locally](#run-locally)

</div>

![SafeTwin beverage manufacturing factory studio](beverage-factory.jpg)

## Project overview

SafeTwin is an interactive educational software prototype for exploring factory equipment, virtual faults, production bottlenecks, and maintenance decisions. It represents two contrasting manufacturing processes and links individual modeled machine components to a deterministic virtual production network.

Unlike a monitoring-only dashboard, SafeTwin lets visitors explore the factory, inspect individual components, change fictional operating conditions, run a simulation, and see how its effects propagate.

> **Scope:** The factory geometry, process conditions, equipment IDs, simulation outputs and original simulation classifier training data are fictional. The new, separate hydraulic research lab uses measured experimental data. SafeTwin is not a validated physical replica, an industrial safety assessment tool, or a controller for real machinery. No IoT hardware or real equipment integration is included.

## Factory environments

| Beverage manufacturing | Automobile assembly |
| :--- | :--- |
| ![Beverage plant](beverage-factory.jpg) | ![Automobile plant](automobile-factory.jpg) |
| Virtual water storage, sanitary pump, blending, filtration, chilling, filling, capping, labelling, inspection and case packing. | Virtual body infeed, welding, paint, powertrain assembly, transfer, wheel installation, interior assembly, inspection, dispatch and electrical distribution. |

Twenty modeled equipment assets across the two facilities can be explored in facility, top, orbit and close station views. Clicking a machine opens assembled and exploded component views.

## Simulation walkthrough

1. Choose **Beverage plant** or **Automobile plant**.
2. Select a machine and open **Asset anatomy**. Choose an individual component.
3. Edit the fictional load, heat, vibration or wear index (0–100), then select **Run simulation**.
4. Inspect the marked parts: green is normal, amber is warning, and red is danger under the illustrative thresholds.
5. Watch virtual products move, queue, or stop. Use play/pause, rewind, speed and the timeline slider.
6. Compare baseline output, persistent failure and a hypothetical virtual restoration time.
7. Download **JSON** (top bar) for replayable results and **Timeline CSV** (comparison panel) for spreadsheet or SQL analysis. Exports refer to the last completed simulation configuration, not unsaved component edits.

![An individual drive motor highlighted red while its other components remain inspectable](component-diagnostics.jpg)

### Eight demonstration scenarios

| Beverage | Automotive |
| --- | --- |
| Pipeline leak | Conveyor stoppage |
| Pump failure | Welding robot malfunction |
| Filler malfunction | Electrical failure |
| Chiller failure | Inspection failure |

Guided scenarios inject a simulated condition after three virtual minutes. Custom edited conditions can be combined across machines and take effect at the start of the run.

## Architecture

```mermaid
flowchart TD
    A[Virtual component condition editor] --> B[Rule-based component health]
    A --> C[Trained diagnostic classifier]
    B --> D[Dependency network]
    D --> E[Fixed-step production model]
    E --> F[3D factory visualization and timeline]
    E --> G[Baseline / Fault / Virtual recovery]
    C --> H[Learned pattern and score evidence]
    H --> I[ML validation lab]
    F --> J[Replayable JSON + timeline CSV]
    G --> J
```

- **3D visualization:** native WebGL with a Canvas polygon-rendering fallback; procedural geometry, component selection, camera orbit and explosion views.
- **Production simulation:** deterministic 0.20-minute steps, finite stage queues, virtual material movement, station stoppage and recovery.
- **Health / risk:** explicit fictional thresholds and dependency propagation, maintained separately from the learned classifier.
- **Machine learning:** Python / NumPy / scikit-learn trains a multiclass logistic-regression classifier; trained parameters are exported for in-browser inference.
- **Deployment:** static HTML, CSS and JavaScript. No backend, account secrets or external API required.

## Reproducible scenario reports

A versioned, deterministic report connects the interactive studio to data analysis. Run a scenario first; both exports become available. Changing the recovery time while playing the recovery case updates the active timeline and the report together. Resetting or changing facility disables exports until another run.

| Output | What it contains |
| --- | --- |
| JSON (schema v1) | Facility/component catalog, four virtual condition indices for each edited component, fault onset, hypothetical restoration time, active playback case, all three case summaries, per-step station queues and states, and separate selected-component ML diagnostics at the observation minute and horizon end. |
| Timeline CSV | One row per case per 0.20 virtual minute: elapsed time, cumulative completed units, queued units, stopped station count and supply factor. A 30-minute comparison exports 453 data rows (151 samples × 3 cases). |

To verify a **downloaded JSON report** against the same local model version (Node.js 20+):

```bash
node replay-report.cjs /path/to/SafeTwin-BV-01-report.json
```

Replay regenerates all three cases from the exported scenario and compares every field; a mismatch or invalid scenario exits nonzero. Reports with identical configuration, selected part and observation time are deterministic on the same runtime and code version. This is a reproducibility check, not a digital signature or proof of data authenticity. A changed model or runtime floating-point implementation can also change a report. The exports contain only illustrative synthetic simulation data, not recorded industrial telemetry or real-world failure predictions.

## Machine learning validation

Supervised classification of fictional normalized readings into six patterns: nominal, mechanical overload, thermal anomaly, vibration anomaly, wear degradation and combined abnormality.

| Evaluation | Samples | Accuracy |
| --- | ---: | ---: |
| Training set | 3,600 | Not reported as test accuracy |
| Independently generated held-out synthetic set | 900 | **86.2%** |
| Noisier shifted synthetic set | 900 | **63.1%** |

Held-out macro F1: **0.863**. The shifted test deliberately changes the feature distributions. These are results on generated data, **not measured accuracy on real industrial equipment**. Model scores are not calibrated real-world failure probabilities. The explicit virtual danger rules remain separate from the classifier.

![AI validation lab](model-validation.jpg)

See [model-card.json](model-card.json) for the exact test results, confusion matrices, class metrics and limitations.

## Measured hydraulic sensor research

[**Open the interactive Industrial AI Research Lab**](https://akashbasina02-cloud.github.io/SafeTwin/hydraulic-lab.html)

The research lab adds a completely separate, reproducible machine-learning pipeline for pump leakage severity on **actual measured hydraulic test-rig data**, not the fictional production lines. It classifies current condition; it does not predict time to failure or control equipment.

| Data / protocol | Value |
| --- | --- |
| Source | [UCI Condition Monitoring of Hydraulic Systems](https://doi.org/10.24432/C5CW21), CC BY 4.0 |
| Observations | 2,205 × 60-second cycles |
| Features | 24 statistics (mean, std, min, max) from 6 physical sensor channels |
| Labels | No leakage, weak leakage, severe leakage |
| Training | 1,353 cycles / 28 equipment-setting groups |
| Validation | 539 cycles / 10 groups |
| Held-out test | 313 cycles / 10 groups |

Groups are exact combinations of the *other* controlled component settings (cooler, valve, accumulator); no group appears in more than one partition. GroupShuffleSplit seeds 42 and 43 are fixed. Fit preprocessing and models on training only; select the winner using validation macro F1 only. Test observations are not used to tune the model or novelty threshold. This is a laboratory benchmark, not external plant validation; cycles within the rig can be correlated.

| Model | Validation macro F1 | Test macro F1 | Test accuracy |
| --- | ---: | ---: | ---: |
| Majority baseline | 0.255 | 0.175 | 35.5% |
| **Logistic regression** | **0.967** | **0.984** | **98.4%** |
| Decision tree | 0.890 | 0.864 | 87.2% |
| Random forest | 0.904 | 0.884 | 89.1% |

The browser runs the exported selected classifier on 12 evenly sampled held-out experiments, compares predictions with measured labels, graphs the six 60-second sensor traces (per-second means), and displays local log-odds contributions, global grouped permutation importance, confusion matrices and per-class precision/recall/F1. It does not treat scores as calibrated probabilities.

### Interactive measured-sensor replay (v3.2)

Open the research lab, choose any of the 12 held-out cycles, then use **Restart**, **Play/Pause**, **+1 s**, seek or 1×/2×/4× playback to watch the recorded per-second samples. Six synchronized readouts expose the exact recorded averages and the chosen chart reveals only the prefix through the current second, on a fixed full-trace scale. Changing cycles resets the replay to its full record; changing sensor retains the replay position. The original classifier continues to use all 60 seconds of features and is **not** an online partial-cycle predictor. The replay is a repeatable archive playback, not a live equipment feed.

The experimental robust-deviation novelty detector (healthy-training median and scale; validation 95th percentile threshold) obtained **0.772 ROC-AUC, 70.0% precision and 20.8% recall** on the held-out set. Its low recall is an important limitation: it should not be relied on for detection, operational decisions or safety. This benchmark does not validate SafeTwin’s virtual machinery or imply future industrial performance.

### Reproduce the measured benchmark

Download the original ZIP from the [official UCI repository](https://archive.ics.uci.edu/dataset/447/condition%20monitoring%20of%20hydraulic%20systems). SHA-256: `24128aad2ee45eea7e6b63ebbd9992cdf25d0483a2cebefbfc13bc69079af1f2`.

```bash
python -m pip install -r requirements-ml.txt
python hydraulic_train.py path/to/condition-monitoring-of-hydraulic-systems.zip
node --test hydraulic.test.cjs
python -m http.server 8000
```

Open <http://localhost:8000/hydraulic-lab.html>. The JSON is generated by training, not hand-entered. Browser inference and Python outputs agree on all 12 included test examples. Raw full archive is not bundled. [Training script](hydraulic_train.py) · [Exported evidence](hydraulic-model.json) · [Inference implementation](hydraulic-inference.js) · [Tests](hydraulic.test.cjs).

**Data credit:** Helwig, N., Pignanelli, E., & Schütze, A. (2015). Condition monitoring of hydraulic systems [Dataset]. UCI Machine Learning Repository. DOI: 10.24432/C5CW21. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Derived per-cycle statistics and per-second sensor averages are included with attribution.

## Run locally

No build or API keys needed. Clone this repository:

```bash
git clone https://github.com/akashbasina02-cloud/SafeTwin.git
cd SafeTwin
python -m http.server 8000
```

Open <http://localhost:8000> in a modern browser. The application also supports a lightweight software-rendered fallback where WebGL is unavailable.

### Reproduce the classifier

```bash
python -m pip install -r requirements-ml.txt
python train.py
```

Training uses fixed independent random seeds for training, held-out and shifted samples. It regenerates `ai-model.js` and `model-card.json`.

## Source map

| File | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Studio interface and responsive styling |
| `studio.js` | Procedural 3D models, component anatomy, camera and renderers |
| `model.js` | Factory inventory and process dependencies |
| `custom-model.js` | Virtual component health and propagation |
| `production.js` | Deterministic production and recovery simulation |
| `app.js` | Interactions, timeline, editor, forecasts and download controls |
| `report.js`, `replay-report.cjs` | Deterministic scenario report schema, CSV export and offline replay validation |
| `train.py` | Synthetic data generation and supervised model training |
| `ai-model.js`, `ai.js` | Learned parameters and in-browser inference |
| `model-card.json` | Reproducible synthetic evaluation and limitations |
| `hydraulic-replay.js`, `hydraulic-lab.js` | Recorded sensor replay, synchronized readings, and measured model evidence |
| `hydraulic.test.cjs`, `hydraulic-replay.test.cjs` | Numerical parity and exact archive replay checks |
| `browser.spec.cjs`, `playwright.config.cjs` | Chromium browser coverage of software WebGL, Canvas fallback and the measured lab |
| `verify.test.cjs`, `ui-smoke.test.cjs` | Model and report regression checks; entry-point and UI event wiring with a schematic DOM fixture |
| `.github/workflows/verify.yml` | Automated syntax and test checks on push and pull request |

## Verification

**Automated regression suite** (Node.js 20+):

```bash
npm test
```

The 26 regression tests cover the original facility networks, all eight guided scenarios, deterministic report/export replay, UI wiring, measured classifier parity, and exact archive playback for all 12 included cycles × 60 seconds × 6 channels (4,320 readings). Replay tests reject nonfinite positions and malformed traces rather than manufacturing readings.

**Real browser integration tests** (Chromium installed through Playwright):

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

Three independent browser scenarios exercise the actual WebGL rendering path using software SwiftShader (not physical GPU certification), assembled/exploded geometry and facility switching, a forced WebGL-unavailable Canvas fallback with non-empty rendered pixels, and the interactive measured replay including six readouts, controls and model predictions. GitHub Actions runs both regression and browser jobs. Browser-specific dependencies are for testing only; the static live website requires no npm install. Check the current [CI run history](https://github.com/akashbasina02-cloud/SafeTwin/actions/workflows/verify.yml) for remote results.

### Future development

- Validated equipment geometry and production data from an authorized industrial source.
- Further evaluation on independent rigs and real operational datasets, including temporal forecasting and calibrated uncertainty. The current hydraulic dataset labels condition rather than remaining time to breakdown; no remaining useful life or failure-time estimate is claimed.
- More detailed process physics, uncertainty, finite buffer behavior and matched baseline comparisons.

---

<div align="center">

**Basina Akash** · [GitHub](https://github.com/akashbasina02-cloud)

SafeTwin is a software-first learning and research prototype.

</div>
