# TriageMesh — Autonomous Incident Command for Lean Teams

**Live demo:** https://bangfadli121-arch.github.io/triagemesh/
**Built for:** Zyrelyx Global AI Hackathon (December 2026 window)

When production breaks at 3 a.m., a lean team has one sleepy human and a wall of dashboards.
TriageMesh puts **six cooperating agents** on the incident instead:

| Agent | Job |
|---|---|
| **Sentinel** | Watches telemetry, detects anomalies against baselines, opens the incident |
| **Classifier** | Scores severity (SEV-1/2/3) from signal pressure, impact and error-budget burn |
| **Investigator** | Ranks root-cause hypotheses with evidence-weighted confidence |
| **Remediator** | Drafts an ordered, safest-first action plan |
| **Guardian** | Policy gate: auto-clears low-risk reversible steps, **holds high-risk or irreversible actions for explicit human approval** |
| **Scribe** | Drafts the stakeholder update and a blameless postmortem |

![TriageMesh UI](docs/screenshot-hero.png)

## Why this architecture

- **Shared blackboard, not agent-to-agent calls.** Agents read/write facts and decisions on one
  blackboard and append to an event log. The whole run is replayable and auditable, and any agent
  can be swapped, scaled or replaced by an LLM-backed version without rewiring the others.
- **Evidence-weighted reasoning.** Hypothesis confidence is computed from signal weights and priors,
  and the coordination feed shows exactly which evidence drove each score. Same input → same ranking.
- **Safety by construction.** Speed where it is safe, a human where it matters. Guardian's approval
  threshold is a single, explicit policy constant (`APPROVAL_THRESHOLD` in `assets/engine.js`).
- **Zero-key, zero-backend demo.** The live page runs the real orchestration engine in your browser.
  No API keys, no mocked responses. Demo telemetry is simulated incident data and labelled as such.

## The four demo incidents

1. **Payment API latency spike** — a new JOIN saturates the DB pool during peak checkout.
2. **Credential-stuffing attack** — login failures surge 40× from rotating residential IPs.
3. **Disk exhaustion** — DEBUG logging left on plus a retention job blocked by a stale lock.
4. **Order queue backlog** — an oversized batch config causes redelivery loops.

Each run: detection → severity → ranked hypotheses → action plan → Guardian gate → human approval
for held actions → downloadable Markdown postmortem.

## Run it

Static site, no build step:

```bash
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

## Tests

```bash
node tests/engine.test.mjs
# 22 checks: pipeline completeness, hypothesis ranking, Guardian gating,
# determinism, severity and postmortem shape — across all four scenarios.
```

## Project layout

```
index.html            UI shell
assets/engine.js      Agent definitions, scenarios, orchestrator, scoring, postmortem
assets/app.js         UI controller (feed playback, approval, export)
assets/style.css      Command-center theme
tests/engine.test.mjs Deterministic engine test suite (node, no deps)
docs/                 Screenshots + 3-minute video script
```

## Credits & originality

All code, agent logic, prompts/copy and visual assets in this repo were written fresh during the
hackathon window. No third-party libraries are used. Incident scenarios are original, simulated data.

## Roadmap

- Live telemetry adapters (Prometheus / OpenTelemetry) behind Sentinel's intake interface
- LLM-backed Investigator as a drop-in agent on the same blackboard contract
- Slack/Telegram approval surface for Guardian-held actions
- Runbook execution sandbox with dry-run diffs before any real action
