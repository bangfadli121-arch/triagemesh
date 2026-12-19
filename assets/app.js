import { AGENTS, SCENARIOS, runIncident, postmortemMarkdown } from "./engine.js";

const $ = (id) => document.getElementById(id);
const agentById = Object.fromEntries(AGENTS.map((a) => [a.id, a]));
let current = SCENARIOS[0];
let lastResult = null;
let timers = [];

function renderTabs() {
  $("scenario-tabs").innerHTML = SCENARIOS.map(
    (s) => `<button class="tab ${s.id === current.id ? "active" : ""}" data-id="${s.id}" role="tab">${s.title}</button>`
  ).join("");
  for (const btn of document.querySelectorAll(".tab")) {
    btn.addEventListener("click", () => {
      current = SCENARIOS.find((s) => s.id === btn.dataset.id);
      reset();
      renderTabs();
      renderScenario();
    });
  }
}

function renderAgents() {
  $("agents").innerHTML = AGENTS.map(
    (a) => `<div class="agent" id="agent-${a.id}" style="--c:${a.color}">
      <div class="name">${a.name}</div><div class="role">${a.role}</div>
      <div class="blurb">${a.blurb}</div></div>`
  ).join("");
}

function drawChart(scenario) {
  const canvas = $("chart");
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  const data = scenario.telemetry;
  const max = Math.max(...data) * 1.12;
  const stepX = w / (data.length - 1);
  ctx.strokeStyle = "#1e2a47";
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(0, (h / 4) * i); ctx.lineTo(w, (h / 4) * i); ctx.stroke();
  }
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "rgba(248,113,113,.45)");
  grad.addColorStop(1, "rgba(248,113,113,0)");
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = i * stepX, y = h - (v / max) * (h - 18) - 4;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = "#f87171"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.fillStyle = "#93a4c3"; ctx.font = "12px system-ui";
  ctx.fillText(`peak ${Math.max(...data).toLocaleString()} ${scenario.unit}`, 8, 16);
}

function renderScenario() {
  $("telemetry-title").textContent = `${current.service} · ${current.unit} (simulated)`;
  $("severity-badge").textContent = "—";
  drawChart(current);
  $("signals").innerHTML = current.signals.map(
    (s) => `<div class="signal"><b>${s.value}</b>${s.label}<br><span>baseline ${s.baseline}</span></div>`
  ).join("");
  $("feed").innerHTML = `<li class="empty">Press “Run incident response” — the six agents will coordinate here, step by step.</li>`;
}

function reset() {
  timers.forEach(clearTimeout); timers = [];
  lastResult = null;
  $("plan-box").hidden = true;
  $("approval-note").hidden = true;
  $("run-btn").disabled = false;
  renderAgents();
}

function run() {
  reset();
  renderScenario();
  const result = runIncident(current);
  lastResult = result;
  $("run-btn").disabled = true;
  $("feed").innerHTML = "";
  $("severity-badge").textContent = result.severity.level;

  result.events.forEach((ev, i) => {
    timers.push(setTimeout(() => {
      for (const a of AGENTS) $(`agent-${a.id}`).classList.remove("active");
      const card = $(`agent-${ev.agent}`);
      card.classList.add("active", "done");
      const agent = agentById[ev.agent];
      const li = document.createElement("li");
      li.style.setProperty("--c", agent.color);
      li.innerHTML = `<span class="who">${agent.name}</span><span class="kind">${ev.kind}</span><br>${ev.text}`;
      $("feed").appendChild(li);
      li.scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (i === result.events.length - 1) finish(result);
    }, 650 * (i + 1)));
  });
}

function finish(result) {
  $("run-btn").disabled = false;
  $("plan-box").hidden = false;
  renderPlan(result, false);
  const held = result.plan.some((a) => a.needsApproval);
  $("approve-btn").hidden = !held;
}

function renderPlan(result, approved) {
  $("plan").innerHTML = result.plan.map((a) => {
    const badge = a.needsApproval
      ? (approved ? `<span class="badge approved">human approved</span>` : `<span class="badge hold">held · ${a.risk} risk</span>`)
      : `<span class="badge clear">auto-cleared · ${a.risk} risk</span>`;
    return `<li>${a.text}${badge}</li>`;
  }).join("");
}

$("run-btn").addEventListener("click", run);
$("approve-btn").addEventListener("click", () => {
  if (!lastResult) return;
  renderPlan(lastResult, true);
  $("approve-btn").hidden = true;
  const note = $("approval-note");
  note.hidden = false;
  note.textContent = "Human approval recorded in the event log. Held actions are now cleared to execute; Guardian keeps watching for new risk.";
});
$("export-btn").addEventListener("click", () => {
  if (!lastResult) return;
  const blob = new Blob([postmortemMarkdown(lastResult)], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `postmortem-${current.id}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
});

renderTabs();
renderAgents();
renderScenario();
