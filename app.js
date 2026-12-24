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
    // Simple CSV parser: looks for a header with rating/stars/score, or first 1-5 number column
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return { nextCounts, validRows: 0 };

    const header = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/["']/g, ""));
    let ratingIdx = header.findIndex((h) => ["rating", "stars", "star", "score"].includes(h));
    const startRow = ratingIdx !== -1 ? 1 : 0;

    for (let i = startRow; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/["']/g, ""));
      let val = ratingIdx !== -1 ? cols[ratingIdx] : cols.find((c) => /^[1-5](\.0+)?$/.test(c));
      const r = Math.round(Number(val));
      if (r >= 1 && r <= 5) {
        nextCounts[r] += 1;
        validRows += 1;
      }
    }
  }

  return { nextCounts, validRows };
}

function dataSafe(str) {
  return str.replace(/^\uFEFF/, "");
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
      <div class="card" style="margin-bottom: 14px;">
        <h2>Import Review Export (CSV / JSON)</h2>
        <p class="muted">Files stay inside your browser—nothing is uploaded to an external server.</p>
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin:12px 0;">
          <input id="reviewFileInput" type="file" accept=".csv,.json,text/csv,application/json" style="color:var(--text);" />
          <button id="resetDemoBtn" class="nav-card" style="min-height:40px; padding:8px 12px;">Reset Sample Data</button>
        </div>
        <div class="muted" style="font-size:0.82rem;"><strong>Status:</strong> ${state.importStatus}</div>
      </div>

      <div class="card">
        <h2>Review Breakdown</h2>
        <p class="muted">Source: <strong>${state.sourceName}</strong> · Weighted average: <strong>${stats.avg} ★</strong> across ${stats.total.toLocaleString()} reviews.</p>
        <ul>
          ${[5, 4, 3, 2, 1].map((s) => `<li>${s} stars: ${state.counts[s].toLocaleString()}</li>`).join("")}
        </ul>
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
      <div class="card" style="margin-bottom:14px;">
        <h2>How This App Works</h2>
        <ul>
          <li><strong>Local Calculation Only:</strong> When you import a CSV or JSON file, your browser reads the 1–5 star ratings directly on your device to compute weighted averages and counts.</li>
          <li><strong>No Hidden Uploads:</strong> Uploaded review files are not transmitted to or stored on our servers in this version. Refreshing the page clears imported data.</li>
          <li><strong>Manual & Transparent Math:</strong> Every score uses the standard weighted formula: <code>Σ(Star × Count) ÷ Total Reviews</code>.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Privacy Terms & Guardrail Checklist</h2>
        <ul>
          <li><strong>No-Guarantee Notice:</strong> Analytics and simulators are for informational and operational planning only—they do not guarantee rankings, star ratings, review volume, or revenue.</li>
          <li><strong>User Data Responsibility:</strong> Do not import sensitive personal, medical (HIPAA/PHI), or financial records into general review CSV exports.</li>
          <li><strong>Platform Compliance:</strong> Users remain solely responsible for following Google/Yelp/Facebook policies (no review gating, fake reviews, or prohibited incentives).</li>
          <li><strong>Messaging Consent:</strong> If you later send review links via SMS or email, TCPA/CAN-SPAM consent and opt-out rules apply.</li>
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
    <div class="card">
      <div class="muted">Active Dataset: <strong>${state.sourceName}</strong> · ${state.importStatus}</div>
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
