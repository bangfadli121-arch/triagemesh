import assert from "node:assert/strict";
import { AGENTS, SCENARIOS, runIncident, scoreHypotheses, severityOf, postmortemMarkdown } from "../assets/engine.js";

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`ok - ${name}`); };

check("six agents with unique ids", () => {
  assert.equal(AGENTS.length, 6);
  assert.equal(new Set(AGENTS.map((a) => a.id)).size, 6);
});

check("four scenarios, each fully specified", () => {
  assert.equal(SCENARIOS.length, 4);
  for (const s of SCENARIOS) {
    assert.ok(s.signals.length >= 4 && s.hypotheses.length >= 3 && s.actions.length >= 3);
    assert.ok(s.telemetry.length >= 8);
  }
});

for (const s of SCENARIOS) {
  check(`${s.id}: pipeline runs end to end`, () => {
    const r = runIncident(s);
    const agentsSeen = new Set(r.events.map((e) => e.agent));
    for (const a of AGENTS) assert.ok(agentsSeen.has(a.id), `${a.id} never spoke`);
    assert.ok(r.events.length >= 10);
    assert.equal(r.blackboard.facts.length, s.signals.length);
  });

  check(`${s.id}: hypotheses ranked, scores in (0,1)`, () => {
    const ranked = scoreHypotheses(s);
    for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].score >= ranked[i].score);
    for (const h of ranked) assert.ok(h.score > 0 && h.score < 1);
  });

  check(`${s.id}: guardian holds high-risk or irreversible actions`, () => {
    const r = runIncident(s);
    for (const a of r.plan) {
      if (a.risk === "high" || !a.reversible) assert.equal(a.needsApproval, true, a.text);
      if (a.risk === "low" && a.reversible) assert.equal(a.needsApproval, false, a.text);
    }
    assert.ok(r.plan.some((a) => a.needsApproval), "expected at least one held action");
    assert.ok(r.events.some((e) => e.agent === "guardian" && e.kind === "gate"));
  });

  check(`${s.id}: deterministic — same input, same event log`, () => {
    assert.deepEqual(runIncident(s).events, runIncident(s).events);
  });

  check(`${s.id}: severity and postmortem are well-formed`, () => {
    const sev = severityOf(s);
    assert.match(sev.level, /^SEV-[123]$/);
    const md = postmortemMarkdown(runIncident(s));
    assert.ok(md.includes(s.title) && md.includes("Action plan") && md.includes("human approval required"));
  });
}

console.log(`\n${passed} checks passed`);
