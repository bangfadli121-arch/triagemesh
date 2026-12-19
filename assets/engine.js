// TriageMesh engine — deterministic multi-agent incident command.
// Built fresh for the Zyrelyx Global AI Hackathon (Dec 2026 window).
// No external APIs, no keys: every agent decision is reproducible and auditable.

export const AGENTS = [
  { id: "sentinel", name: "Sentinel", role: "Intake & anomaly detection", color: "#38bdf8",
    blurb: "Watches telemetry streams and opens an incident when signals breach learned baselines." },
  { id: "classifier", name: "Classifier", role: "Severity & blast radius", color: "#a78bfa",
    blurb: "Scores severity from user impact, error budget burn and affected surfaces." },
  { id: "investigator", name: "Investigator", role: "Root-cause hypotheses", color: "#34d399",
    blurb: "Correlates logs, deploys and dependency health into ranked, evidence-backed hypotheses." },
  { id: "remediator", name: "Remediator", role: "Runbook planner", color: "#fbbf24",
    blurb: "Turns the leading hypothesis into an ordered, reversible action plan." },
  { id: "guardian", name: "Guardian", role: "Policy & safety gate", color: "#f87171",
    blurb: "Vetoes unsafe actions and forces human approval above a risk threshold." },
  { id: "scribe", name: "Scribe", role: "Comms & postmortem", color: "#f472b6",
    blurb: "Drafts stakeholder updates and a blameless postmortem from the shared blackboard." },
];

export const SCENARIOS = [
  {
    id: "payment-latency",
    title: "Payment API latency spike",
    service: "checkout-api · ap-southeast",
    summary: "p95 checkout latency jumps from 240ms to 2.9s during evening peak; conversion is dropping.",
    telemetry: [238, 245, 251, 260, 310, 480, 920, 1540, 2210, 2870, 2640, 2310],
    unit: "ms p95",
    signals: [
      { label: "p95 latency", value: "2,870ms", baseline: "240ms", weight: 0.34 },
      { label: "5xx rate", value: "4.8%", baseline: "0.2%", weight: 0.27 },
      { label: "DB connection pool", value: "96% saturated", baseline: "41%", weight: 0.22 },
      { label: "CPU (app tier)", value: "58%", baseline: "52%", weight: 0.05 },
      { label: "Deploy in last hour", value: "checkout-api v1.42.0", baseline: "—", weight: 0.12 },
    ],
    logs: [
      "WARN pool wait queue depth=184 checkout-api",
      "ERROR upstream timeout after 2000ms route=/pay/confirm",
      "INFO deploy v1.42.0 finished 38m ago (adds order-history join)",
      "WARN slow query 1,940ms SELECT ... JOIN order_items",
    ],
    hypotheses: [
      { title: "New order-history JOIN saturates the DB connection pool", evidence: [0, 2, 3], prior: 0.52,
        fix: "Rollback checkout-api to v1.41.3, then re-ship the JOIN behind a feature flag with an index." },
      { title: "Payment gateway regional degradation", evidence: [1], prior: 0.21,
        fix: "Fail over to the secondary gateway route and page the provider." },
      { title: "Traffic surge beyond provisioned capacity", evidence: [3], prior: 0.14,
        fix: "Scale the app tier from 6 to 10 replicas." },
    ],
    impact: { users: "≈18,400 shoppers/hour", revenue: "conversion −31%", errorBudget: "burning 14×" },
    actions: [
      { text: "Freeze further deploys to checkout-api", risk: "low", reversible: true },
      { text: "Rollback checkout-api v1.42.0 → v1.41.3", risk: "medium", reversible: true },
      { text: "Raise DB pool ceiling 100 → 140 as a bridge", risk: "medium", reversible: true },
      { text: "Purge the order-history cache namespace", risk: "high", reversible: false },
    ],
  },
  {
    id: "auth-attack",
    title: "Credential-stuffing attack on login",
    service: "identity-api · global",
    summary: "Login failures surge 40× from rotating residential IPs; a small share of attempts succeeds.",
    telemetry: [120, 118, 131, 140, 260, 640, 1500, 3100, 4800, 5200, 4900, 4300],
    unit: "failed logins/min",
    signals: [
      { label: "Failed logins", value: "5,200/min", baseline: "125/min", weight: 0.36 },
      { label: "Success-after-failures", value: "0.9% of attempts", baseline: "0.01%", weight: 0.3 },
      { label: "Distinct source IPs", value: "38,000 in 10m", baseline: "2,100", weight: 0.18 },
      { label: "MFA challenge pass rate", value: "normal", baseline: "normal", weight: 0.04 },
      { label: "Password-reset requests", value: "+212%", baseline: "flat", weight: 0.12 },
    ],
    logs: [
      "WARN auth failure burst asn=rotating-residential ua=varied",
      "INFO breached-credential corpus match on 3.1% of attempts",
      "WARN account lockouts triggered: 412 accounts",
      "INFO MFA enrolment unchanged; no token-signing anomalies",
    ],
    hypotheses: [
      { title: "Credential stuffing with a fresh breached-password corpus", evidence: [0, 1, 2], prior: 0.61,
        fix: "Force step-up MFA + breached-password screening on all password logins for 24h." },
      { title: "Broken mobile release retrying logins", evidence: [3], prior: 0.16,
        fix: "Throttle the affected app version and ship a hotfix." },
      { title: "Insider token misuse", evidence: [], prior: 0.05,
        fix: "Rotate signing keys and audit admin sessions." },
    ],
    impact: { users: "412 accounts locked, ≈47 possibly compromised", revenue: "support queue +212%", errorBudget: "security SLO at risk" },
    actions: [
      { text: "Enable breached-password screening at login", risk: "low", reversible: true },
      { text: "Step-up MFA for password logins from new devices (24h)", risk: "medium", reversible: true },
      { text: "Force password reset for the 47 flagged accounts", risk: "medium", reversible: true },
      { text: "Block entire residential ASN ranges at the edge", risk: "high", reversible: true },
    ],
  },
  {
    id: "disk-full",
    title: "Disk exhaustion on log cluster",
    service: "log-ingest-03 · eu-west",
    summary: "One log node is at 97% disk and ingest lag is climbing; other nodes are healthy.",
    telemetry: [61, 63, 66, 70, 75, 81, 86, 90, 93, 95, 96, 97],
    unit: "% disk used",
    signals: [
      { label: "Disk used (node 03)", value: "97%", baseline: "62%", weight: 0.38 },
      { label: "Ingest lag", value: "11 min", baseline: "20s", weight: 0.24 },
      { label: "Log volume from payments", value: "6.2× normal", baseline: "1×", weight: 0.2 },
      { label: "Retention job", value: "failed 2 nights", baseline: "nightly ok", weight: 0.14 },
      { label: "Other nodes", value: "58–64%", baseline: "60%", weight: 0.04 },
    ],
    logs: [
      "ERROR retention sweep aborted: snapshot lock held by backup-2214",
      "WARN debug logging enabled for payments-svc (level=DEBUG, 31h)",
      "INFO ingest rebalance paused: node-03 above high watermark",
      "WARN write throttling engaged on log-ingest-03",
    ],
    hypotheses: [
      { title: "DEBUG logging left on + retention job blocked by a stale snapshot lock", evidence: [0, 2, 3], prior: 0.58,
        fix: "Restore INFO level, clear the stale lock, run the retention sweep." },
      { title: "Runaway client retry storm flooding ingest", evidence: [2], prior: 0.19,
        fix: "Rate-limit the top producer and shed debug traffic." },
      { title: "Failing disk returning short writes", evidence: [], prior: 0.07,
        fix: "Drain the node and replace the volume." },
    ],
    impact: { users: "observability degraded, no customer impact yet", revenue: "none yet", errorBudget: "ingest SLO burning 3×" },
    actions: [
      { text: "Set payments-svc log level back to INFO", risk: "low", reversible: true },
      { text: "Clear stale snapshot lock and run retention sweep", risk: "medium", reversible: true },
      { text: "Rebalance shards off log-ingest-03", risk: "medium", reversible: true },
      { text: "Delete the oldest index without a snapshot", risk: "high", reversible: false },
    ],
  },
  {
    id: "queue-backlog",
    title: "Order queue backlog after a bad config push",
    service: "order-worker · us-east",
    summary: "Order confirmations are delayed 26 minutes; the queue grows while workers look idle.",
    telemetry: [40, 42, 38, 45, 120, 480, 1400, 3200, 6100, 9800, 13400, 17100],
    unit: "queued jobs",
    signals: [
      { label: "Queue depth", value: "17,100 jobs", baseline: "40", weight: 0.34 },
      { label: "Worker CPU", value: "9%", baseline: "55%", weight: 0.18 },
      { label: "Consumer lag errors", value: "visibility timeouts ×900", baseline: "rare", weight: 0.24 },
      { label: "Config push 52m ago", value: "batchSize 50 → 5,000", baseline: "—", weight: 0.18 },
      { label: "DB writes", value: "normal", baseline: "normal", weight: 0.06 },
    ],
    logs: [
      "WARN batch fetch 5,000 msgs exceeds 30s visibility window",
      "ERROR redelivery loop: msg group order-confirm requeued ×14",
      "INFO config rev 881 applied: batchSize=5000 prefetch=5000",
      "INFO worker heartbeat healthy on all 24 consumers",
    ],
    hypotheses: [
      { title: "Oversized batch config causes visibility-timeout redelivery loops", evidence: [0, 2, 3], prior: 0.64,
        fix: "Revert batchSize to 50 and raise visibility timeout to 120s." },
      { title: "Poison message blocking a partition", evidence: [2], prior: 0.15,
        fix: "Quarantine the head message to the dead-letter queue." },
      { title: "Downstream email provider outage", evidence: [], prior: 0.09,
        fix: "Switch confirmation sending to the backup provider." },
    ],
    impact: { users: "≈9,600 orders awaiting confirmation", revenue: "support contacts +380%", errorBudget: "burning 9×" },
    actions: [
      { text: "Revert config rev 881 (batchSize 5,000 → 50)", risk: "low", reversible: true },
      { text: "Raise visibility timeout 30s → 120s", risk: "low", reversible: true },
      { text: "Scale workers 24 → 40 until the backlog drains", risk: "medium", reversible: true },
      { text: "Purge and replay the whole queue from the event log", risk: "high", reversible: false },
    ],
  },
];

const RISK_SCORE = { low: 1, medium: 2, high: 3 };
export const APPROVAL_THRESHOLD = 3; // Guardian forces human approval at/above this risk score.

export function scoreHypotheses(scenario) {
  return scenario.hypotheses
    .map((h) => {
      const evidenceWeight = h.evidence.reduce((sum, i) => sum + (scenario.signals[i]?.weight ?? 0), 0);
      const score = Math.min(0.97, h.prior * 0.55 + evidenceWeight * 0.75);
      return { ...h, score: Number(score.toFixed(3)) };
    })
    .sort((a, b) => b.score - a.score);
}

export function severityOf(scenario) {
  const signalPressure = scenario.signals.reduce((s, x) => s + x.weight, 0);
  const top = scoreHypotheses(scenario)[0];
  const raw = signalPressure * 0.6 + top.score * 0.4;
  const level = raw >= 0.78 ? "SEV-1" : raw >= 0.62 ? "SEV-2" : "SEV-3";
  return { level, score: Number(raw.toFixed(3)) };
}

// The orchestrator: agents communicate only through the shared blackboard and
// an append-only event log, so the whole run can be replayed and audited.
export function runIncident(scenario) {
  const events = [];
  const blackboard = { facts: [], decisions: [] };
  const emit = (agent, kind, text) => events.push({ seq: events.length + 1, agent, kind, text });
  const fact = (text) => blackboard.facts.push(text);

  emit("sentinel", "detect", `Anomaly on ${scenario.service}: ${scenario.summary}`);
  for (const s of scenario.signals) fact(`${s.label}: ${s.value} (baseline ${s.baseline})`);
  emit("sentinel", "report", `${scenario.signals.length} signals breached baseline; incident opened and blackboard seeded.`);

  const sev = severityOf(scenario);
  emit("classifier", "assess", `Severity ${sev.level} (score ${sev.score}). Impact: ${scenario.impact.users}; ${scenario.impact.revenue}; error budget ${scenario.impact.errorBudget}.`);
  blackboard.decisions.push(`Declared ${sev.level}`);

  const ranked = scoreHypotheses(scenario);
  for (const h of ranked) {
    emit("investigator", "hypothesis", `${Math.round(h.score * 100)}% — ${h.title} [evidence: ${h.evidence.length ? h.evidence.map((i) => scenario.signals[i].label).join(", ") : "none"}]`);
  }
  const lead = ranked[0];
  emit("investigator", "conclude", `Leading root cause (${Math.round(lead.score * 100)}%): ${lead.title}. Proposed fix: ${lead.fix}`);
  blackboard.decisions.push(`Root cause: ${lead.title}`);

  const plan = scenario.actions.map((a) => ({
    ...a,
    needsApproval: RISK_SCORE[a.risk] >= APPROVAL_THRESHOLD || !a.reversible,
  }));
  emit("remediator", "plan", `Action plan (${plan.length} steps, ordered safest-first): ${plan.map((a, i) => `${i + 1}. ${a.text}`).join(" ")}`);

  for (const a of plan) {
    if (a.needsApproval) {
      emit("guardian", "gate", `HOLD: "${a.text}" is ${a.risk} risk${a.reversible ? "" : " and irreversible"} — human approval required before execution.`);
    } else {
      emit("guardian", "approve", `Cleared: "${a.text}" (${a.risk} risk, reversible).`);
    }
  }
  blackboard.decisions.push(`${plan.filter((a) => !a.needsApproval).length} actions auto-cleared, ${plan.filter((a) => a.needsApproval).length} held for a human`);

  emit("scribe", "update", `Stakeholder update drafted: ${sev.level} on ${scenario.service}. Cause identified with ${Math.round(lead.score * 100)}% confidence; mitigation plan is ${plan.some((a) => a.needsApproval) ? "partially gated on human approval" : "fully cleared"}. Next update in 15 minutes or on mitigation.`);

  return { scenario, severity: sev, hypotheses: ranked, plan, events, blackboard };
}

export function postmortemMarkdown(result) {
  const { scenario, severity, hypotheses, plan, blackboard } = result;
  const lines = [
    `# Postmortem — ${scenario.title}`,
    ``,
    `- Service: ${scenario.service}`,
    `- Severity: ${severity.level} (score ${severity.score})`,
    `- Impact: ${scenario.impact.users}; ${scenario.impact.revenue}; error budget ${scenario.impact.errorBudget}`,
    ``,
    `## Summary`,
    scenario.summary,
    ``,
    `## Evidence (blackboard facts)`,
    ...blackboard.facts.map((f) => `- ${f}`),
    ``,
    `## Ranked root-cause hypotheses`,
    ...hypotheses.map((h) => `- ${Math.round(h.score * 100)}% — ${h.title}. Fix: ${h.fix}`),
    ``,
    `## Action plan`,
    ...plan.map((a, i) => `${i + 1}. [${a.risk}${a.needsApproval ? ", human approval required" : ", auto-cleared"}] ${a.text}`),
    ``,
    `## Decisions`,
    ...blackboard.decisions.map((d) => `- ${d}`),
    ``,
    `_Generated by TriageMesh (Sentinel · Classifier · Investigator · Remediator · Guardian · Scribe). Deterministic and replayable from the event log._`,
  ];
  return lines.join("\n");
}
