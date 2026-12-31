<div align="center">

# SafeTwin
### AI-powered factory-wide process digital twin

**Predict. Simulate. Prevent.**

![Version](https://img.shields.io/badge/version-3.1-18BFA0?style=for-the-badge)
![WebGL](https://img.shields.io/badge/WebGL-3D-7E57C2?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-ML-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Simulation](https://img.shields.io/badge/scope-software_only-FF657A?style=for-the-badge)

# [▶ Launch live demo](https://akashbasina02-cloud.github.io/SafeTwin/)

[Project overview](#project-overview) · [Factory environments](#factory-environments) · [Simulation walkthrough](#simulation-walkthrough) · [ML validation](#machine-learning-validation) · [Run locally](#run-locally)

</div>

![SafeTwin beverage manufacturing factory studio](beverage-factory.jpg)

## Project overview

SafeTwin is an interactive educational software prototype for exploring factory equipment, virtual faults, production bottlenecks, and maintenance decisions. It represents two contrasting manufacturing processes and links individual modeled machine components to a deterministic virtual production network.

Unlike a monitoring-only dashboard, SafeTwin lets visitors explore the factory, inspect individual components, change fictional operating conditions, run a simulation, and see how its effects propagate.

> **Scope:** All geometry, process conditions, equipment IDs, simulation outputs and ML data are fictional. SafeTwin is not a validated physical replica, an industrial safety assessment tool, or a controller for real machinery. No IoT hardware or real equipment integration is included.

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
    D --> E[Discrete-event production model]
    E --> F[3D factory visualization and timeline]
    E --> G[Baseline / Fault / Virtual recovery]
    C --> H[Learned pattern and score evidence]
    H --> I[ML validation lab]
    F --> J[Optional JSON report export]
    G --> J
```

- **3D visualization:** native WebGL with a Canvas polygon-rendering fallback; procedural geometry, component selection, camera orbit and explosion views.
- **Production simulation:** deterministic finite stage queues, virtual material movement, station stoppage and recovery.
- **Health / risk:** explicit fictional thresholds and dependency propagation, maintained separately from the learned classifier.
- **Machine learning:** Python / NumPy / scikit-learn trains a multiclass logistic-regression classifier; trained parameters are exported for in-browser inference.
- **Deployment:** static HTML, CSS and JavaScript. No backend, account secrets or external API required.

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
| `app.js` | Interactions, timeline, editor, forecasts and reports |
| `train.py` | Synthetic data generation and supervised model training |
| `ai-model.js`, `ai.js` | Learned parameters and in-browser inference |
| `model-card.json` | Reproducible synthetic evaluation and limitations |
| `verify.test.cjs` | Automated simulation and ML inference regression checks |

## Verification

**Automated regression tests:** `node --test verify.test.cjs` (Node.js 20+). All 11 tests passed, covering both facility networks, threshold boundaries, normalized input limits, each guided scenario's deterministic production loss and restoration, bounded queues, and browser-model inference. Test fixtures are schematic component labels, not validation of real equipment or 3D rendering.


The eight guided scenarios were tested for nominal operation, failure-driven production loss and restoration. Browser checks covered component editing, red danger rendering, both facility environments, timeline rewind and thermal-pattern classification.

### Future development

- Validated equipment geometry and production data from an authorized industrial source.
- Sensor time-series models trained and evaluated on independent real-world datasets.
- More detailed process physics, uncertainty, finite buffer behavior and matched baseline comparisons.

---

<div align="center">

**Basina Akash** · [GitHub](https://github.com/akashbasina02-cloud)

SafeTwin is a software-first learning and research prototype.

</div>
