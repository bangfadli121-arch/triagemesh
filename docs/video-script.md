# TriageMesh — demo video script (max 3:00)

Format: screen recording of the live demo + voiceover. Target 2:30–2:50.

## 0:00–0:20 — Hook
[Screen: hero section]
"When production breaks at 3 a.m., a lean team has one sleepy human and a wall of dashboards.
TriageMesh puts six cooperating AI agents on the incident — and keeps a human in control of
anything risky. This is the live demo, running the real engine in the browser. No keys, no mocks."

## 0:20–0:45 — The mesh
[Screen: agent cards]
"Sentinel detects. Classifier declares severity. Investigator ranks root causes from evidence.
Remediator plans the safest fix first. Guardian is the policy gate. Scribe writes the update
and the postmortem. They never call each other directly — they coordinate through a shared
blackboard and an append-only event log, so every decision can be replayed and audited."

## 0:45–1:40 — Live run: payment latency
[Screen: click Run, feed plays]
"Checkout latency just jumped from 240 milliseconds to 2.9 seconds. Sentinel opens the incident
and seeds the blackboard with five breached signals. Classifier calls it SEV-1 — eighteen
thousand shoppers an hour, conversion down 31 percent. Investigator ranks three hypotheses:
74 percent it's the new order-history JOIN saturating the connection pool — and you can see
exactly which evidence drove that score. Remediator orders the plan safest-first: freeze
deploys, roll back, raise the pool ceiling as a bridge."

## 1:40–2:10 — The Guardian gate
[Screen: Guardian HOLD line + action plan badges]
"Here's the part most agent demos skip. The last step — purging the cache namespace — is
high-risk and irreversible. Guardian holds it. Everything reversible was auto-cleared;
this one waits for a human. One click approves it, and the approval itself is recorded
in the event log. Speed where it's safe, a human where it matters."

## 2:10–2:35 — Second scenario + postmortem
[Screen: switch to credential-stuffing, run briefly, then Download postmortem]
"Same mesh, different incident: a credential-stuffing attack. Severity, ranked causes,
gated plan — in seconds. And Scribe turns the whole run into a blameless postmortem
you can download as Markdown, generated from the blackboard, not from memory."

## 2:35–2:55 — Close
[Screen: architecture section]
"TriageMesh is deterministic and test-covered — 22 checks across four incidents — and the
blackboard contract means an LLM-backed Investigator or live Prometheus telemetry drops in
without rewiring. Six agents on the incident, one human on the risky button. That's TriageMesh."
