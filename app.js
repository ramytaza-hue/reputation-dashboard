const state = {
  view: "overview",
  counts: { 5: 1120, 4: 210, 3: 54, 2: 22, 1: 22 },
  responseRate: "94.2%",
  velocity: "+42 / mo"
};

function calcStats(counts) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const weighted = Object.entries(counts).reduce((sum, [star, n]) => sum + Number(star) * n, 0);
  const avg = total ? (weighted / total).toFixed(2) : "0.00";
  return { total, weighted, avg };
}

function render() {
  const stats = calcStats(state.counts);
  document.getElementById("navReviewCount").textContent = stats.total.toLocaleString();

  document.querySelectorAll(".nav-card").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === state.view);
  });

  const container = document.getElementById("viewContainer");

  if (state.view === "calc") {
    container.innerHTML = `
      <div class="card">
        <h2>Rating Math Simulator</h2>
        <p class="muted">Adjust star counts to test weighted rating sensitivity.</p>
        <div class="sim-grid">
          ${[5, 4, 3, 2, 1].map((s) => `
            <label>
              ${s}★
              <input type="number" min="0" data-star="${s}" value="${state.counts[s]}" />
            </label>
          `).join("")}
        </div>
        <div class="kpi-value">${stats.avg} ★</div>
        <div class="muted">Total: ${stats.total.toLocaleString()} · Weighted Sum: ${stats.weighted.toLocaleString()}</div>
      </div>
    `;
    container.querySelectorAll("input[data-star]").forEach((input) => {
      input.addEventListener("input", (e) => {
        const star = Number(e.target.dataset.star);
        state.counts[star] = Math.max(0, Number(e.target.value) || 0);
        render();
      });
    });
    return;
  }

  if (state.view === "reviews") {
    container.innerHTML = `
      <div class="card">
        <h2>Review Breakdown</h2>
        <p class="muted">Weighted average: <strong>${stats.avg} ★</strong> across ${stats.total.toLocaleString()} logged reviews.</p>
        <ul>
          ${[5, 4, 3, 2, 1].map((s) => `<li>${s} stars: ${state.counts[s].toLocaleString()}</li>`).join("")}
        </ul>
      </div>
    `;
    return;
  }

  if (state.view === "disclosure") {
    container.innerHTML = `
      <div class="card">
        <h2>Guardrail & Compliance Checklist</h2>
        <ul>
          <li>Checkout acceptance required before $299/mo or annual billing.</li>
          <li>No guaranteed rankings, star lifts, or revenue claims.</li>
          <li>Human sign-off required on AI-drafted responses.</li>
          <li>TCPA/CAN-SPAM consent & opt-out tracking before sending links.</li>
        </ul>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="card">
        <div class="muted">Weighted Average Rating</div>
        <div class="kpi-value">${stats.avg} ★</div>
        <div class="muted">Formula: Σ(Star × Count) / Total</div>
      </div>
      <div class="card">
        <div class="muted">Response Rate</div>
        <div class="kpi-value">${state.responseRate}</div>
        <div class="muted">1,345 replies / ${stats.total.toLocaleString()} reviews</div>
      </div>
      <div class="card">
        <div class="muted">Review Velocity</div>
        <div class="kpi-value">${state.velocity}</div>
        <div class="muted">30-day rolling window</div>
      </div>
    </div>
  `;
}

document.getElementById("navCards").addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-card");
  if (!btn) return;
  state.view = btn.dataset.view;
  render();
});

render();
