const state = {
  view: "overview",
  counts: { 5: 1120, 4: 210, 3: 54, 2: 22, 1: 22 },
  responseRate: "94.2%",
  velocity: "+42 / mo",
  importStatus: "Sample demo data loaded. Upload a CSV or JSON export to replace it.",
  sourceName: "Sample dataset"
};

function calcStats(counts) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const weighted = Object.entries(counts).reduce(
    (sum, [star, n]) => sum + Number(star) * n,
    0
  );
  const avg = total ? (weighted / total).toFixed(2) : "0.00";
  return { total, weighted, avg };
}

function dataSafe(str) {
  return str.replace(/^\uFEFF/, "");
}

function parseReviewFile(text, filename) {
  const nextCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let validRows = 0;

  if (filename.toLowerCase().endsWith(".json")) {
    const data = JSON.parse(dataSafe(text));
    const list = Array.isArray(data) ? data : data.reviews || [];
    list.forEach((item) => {
      const r = Math.round(Number(item.rating ?? item.stars ?? item.score));
      if (r >= 1 && r <= 5) {
        nextCounts[r] += 1;
        validRows += 1;
      }
    });
  } else {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return { nextCounts, validRows: 0 };

    const header = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/["']/g, ""));
    const ratingIdx = header.findIndex((h) => ["rating", "stars", "star", "score"].includes(h));
    const startRow = ratingIdx !== -1 ? 1 : 0;

    for (let i = startRow; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/["']/g, ""));
      const val = ratingIdx !== -1 ? cols[ratingIdx] : cols.find((c) => /^[1-5](\.0+)?$/.test(c));
      const r = Math.round(Number(val));
      if (r >= 1 && r <= 5) {
        nextCounts[r] += 1;
        validRows += 1;
      }
    }
  }

  return { nextCounts, validRows };
}

function handleFileUpload(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = String(e.target.result || "");
      const { nextCounts, validRows } = parseReviewFile(text, file.name);
      if (validRows === 0) {
        state.importStatus = `No valid 1–5 ratings found in "${file.name}". Include a "rating" or "stars" column.`;
      } else {
        state.counts = nextCounts;
        state.sourceName = file.name;
        state.importStatus = `Imported ${validRows.toLocaleString()} reviews from "${file.name}" (processed locally in browser).`;
      }
    } catch (err) {
      state.importStatus = `Could not read "${file.name}". Please upload a valid CSV or JSON file.`;
    }
    render();
  };
  reader.readAsText(file);
}

function renderDistributionBars(counts, total) {
  return [5, 4, 3, 2, 1].map((s) => {
    const pct = total ? Math.round((counts[s] / total) * 100) : 0;
    const tone = s >= 4 ? "" : s === 3 ? "mid" : "low";
    return `
      <div class="bar-row">
        <span>${s} ★</span>
        <div class="bar-track">
          <div class="bar-fill ${tone}" style="width:${pct}%"></div>
        </div>
        <span class="bar-count">${counts[s].toLocaleString()}</span>
      </div>
    `;
  }).join("");
}

function render() {
  const stats = calcStats(state.counts);
  document.getElementById("navReviewCount").textContent = stats.total.toLocaleString();
  const sourcePill = document.getElementById("headerSourcePill");
  if (sourcePill) sourcePill.textContent = state.sourceName;

  document.querySelectorAll(".nav-card").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === state.view);
  });

  const container = document.getElementById("viewContainer");

  if (state.view === "calc") {
    container.innerHTML = `
      <div class="card">
        <div class="kpi-top">
          <h2>Rating Math Simulator</h2>
          <span class="kpi-chip chip-sky">Live Formula</span>
        </div>
        <p class="muted">Adjust star counts to test how new reviews shift your weighted average.</p>
        <div class="sim-grid">
          ${[5, 4, 3, 2, 1].map((s) => `
            <label>
              ${s} Star Count
              <input type="number" min="0" data-star="${s}" value="${state.counts[s]}" />
            </label>
          `).join("")}
        </div>
        <div class="kpi-value">${stats.avg} ★</div>
        <div class="muted">Total Reviews: <strong>${stats.total.toLocaleString()}</strong> · Weighted Sum: <strong>${stats.weighted.toLocaleString()}</strong></div>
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
      <div class="card" style="margin-bottom: 16px;">
        <div class="kpi-top">
          <h2>Import Review Export (CSV / JSON)</h2>
          <span class="kpi-chip chip-mint">100% Local</span>
        </div>
        <p class="muted">Files stay inside your browser—nothing is uploaded to an external server.</p>
        <div class="upload-zone">
          <input id="reviewFileInput" class="file-input" type="file" accept=".csv,.json,text/csv,application/json" />
          <button id="resetDemoBtn" class="btn-secondary" type="button">Reset Sample Data</button>
        </div>
        <div class="muted"><strong>Status:</strong> ${state.importStatus}</div>
      </div>

      <div class="card">
        <h2>Review Breakdown</h2>
        <p class="muted">Source: <strong>${state.sourceName}</strong> · Weighted average: <strong>${stats.avg} ★</strong> across ${stats.total.toLocaleString()} reviews.</p>
        <div class="bar-list">
          ${renderDistributionBars(state.counts, stats.total)}
        </div>
      </div>
    `;

    document.getElementById("reviewFileInput").addEventListener("change", (e) => {
      handleFileUpload(e.target.files[0]);
    });
    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      state.counts = { 5: 1120, 4: 210, 3: 54, 2: 22, 1: 22 };
      state.sourceName = "Sample dataset";
      state.importStatus = "Sample demo data restored.";
      render();
    });
    return;
  }

  if (state.view === "disclosure") {
    container.innerHTML = `
      <div class="bento-row" style="margin-top:0;">
        <div class="card">
          <h2>How This App Works</h2>
          <ul class="clean-list">
            <li><strong>Local Calculation Only:</strong> When you import a CSV or JSON file, your browser reads the 1–5 star ratings directly on your device to compute weighted averages and counts.</li>
            <li><strong>No Hidden Uploads:</strong> Uploaded review files are not transmitted to or stored on our servers in this version. Refreshing the page clears imported data.</li>
            <li><strong>Transparent Math:</strong> Every score uses the standard weighted formula: <code>Σ(Star × Count) ÷ Total Reviews</code>.</li>
          </ul>
        </div>
        <div class="card">
          <h2>Privacy &amp; Guardrails</h2>
          <ul class="clean-list">
            <li><strong>No-Guarantee Notice:</strong> Analytics are for informational and operational planning only—no guarantee of rankings, volume, star ratings, or revenue.</li>
            <li><strong>Data Responsibility:</strong> Do not import sensitive personal, medical (HIPAA/PHI), or financial records into review CSV exports.</li>
            <li><strong>Platform Compliance:</strong> Follow Google/Yelp/Facebook policies (no review gating, fake reviews, or prohibited incentives).</li>
            <li><strong>Messaging Consent:</strong> TCPA/CAN-SPAM consent and opt-out rules apply to any SMS or email review requests.</li>
          </ul>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="card">
        <div class="kpi-top">
          <span class="muted">Weighted Average Rating</span>
          <span class="kpi-chip chip-mint">Verified Math</span>
        </div>
        <div class="kpi-value">${stats.avg} ★</div>
        <div class="muted">Formula: Σ(Star × Count) / Total</div>
      </div>

      <div class="card">
        <div class="kpi-top">
          <span class="muted">Response Rate</span>
          <span class="kpi-chip chip-sky">Active</span>
        </div>
        <div class="kpi-value">${state.responseRate}</div>
        <div class="muted">${stats.total.toLocaleString()} total reviews tracked</div>
      </div>

      <div class="card">
        <div class="kpi-top">
          <span class="muted">Review Velocity</span>
          <span class="kpi-chip chip-dark">30-day window</span>
        </div>
        <div class="kpi-value">${state.velocity}</div>
        <div class="muted">Rolling monthly inflow</div>
      </div>
    </div>

    <div class="bento-row">
      <div class="card">
        <div class="kpi-top">
          <h2>Rating Distribution</h2>
          <span class="kpi-chip chip-mint">${stats.total.toLocaleString()} reviews</span>
        </div>
        <div class="bar-list">
          ${renderDistributionBars(state.counts, stats.total)}
        </div>
      </div>

      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
        <div>
          <h2>Active Dataset</h2>
          <p class="muted" style="margin-top:8px;"><strong>${state.sourceName}</strong></p>
          <p class="muted">${state.importStatus}</p>
        </div>
        <button class="btn-primary" id="jumpImportBtn" type="button">Import CSV / JSON →</button>
      </div>
    </div>
  `;

  const jumpBtn = document.getElementById("jumpImportBtn");
  if (jumpBtn) {
    jumpBtn.addEventListener("click", () => {
      state.view = "reviews";
      render();
    });
  }
}

document.getElementById("navCards").addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-card");
  if (!btn) return;
  state.view = btn.dataset.view;
  render();
});

render();
