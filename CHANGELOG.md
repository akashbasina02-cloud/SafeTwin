# Changelog

## 3.2.0 — 2027-01-02

- Replay all 12 bundled held-out hydraulic cycles at 1×, 2× or 4× with play/pause, restart, scrub and single-second step. Display all six measured sensor averages at the selected second.
- Preserve the original virtual factory and its report schema, original synthetic classifier and measured hydraulic benchmark. The measured classifier still uses full-cycle features; no live IoT connection, partial stream classification or failure-time estimation is introduced.
- Extend the Node regression suite from 23 to 26 tests; add pinned Playwright tests for real browser interaction, a software WebGL context, and forced Canvas rendering fallback.
- Add reproducible npm verification commands and a GitHub Actions browser verification job.
