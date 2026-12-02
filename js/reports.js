/* ==========================================================================
   NEXUS SERVICE — Reports & Analytics (js/reports.js)
   ========================================================================== */

window.NexusReports = (() => {
  function render(container) {
    const { t, escapeHtml, formatCurrency } = window.NexusUtils;
    const state = window.AppState;
    const reqs = state.data.serviceRequests;
    const m = state.getMetrics();

    // Category breakdown
    const catCounts = {};
    reqs.forEach((r) => { catCounts[r.category] = (catCounts[r.category] || 0) + 1; });
    const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
    const maxCat = sortedCats.length ? sortedCats[0][1] : 1;

    // Spare parts consumption across all requests
    const partUsage = {};
    reqs.forEach((r) => {
      (r.partsUsed || []).forEach((pu) => {
        partUsage[pu.partId] = (partUsage[pu.partId] || 0) + pu.quantity;
      });
    });
    const topParts = Object.entries(partUsage)
      .map(([partId, qty]) => ({ part: state.getPart(partId), qty }))
      .filter((x) => x.part)
      .sort((a, b) => b.qty - a.qty);

    // Technician productivity
    const techRows = state.data.technicians.map((tc) => {
      const assigned = reqs.filter((r) => r.technicianId === tc.id);
      const completed = assigned.filter((r) => r.status === "Completed").length;
      const hours = assigned.reduce((s, r) => s + (Number(r.laborHours) || 0), 0);
      const rev = assigned.filter((r) => r.status === "Completed").reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
      return { tc, completed, hours, rev };
    }).sort((a, b) => b.rev - a.rev);

    container.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">${t("totalRequests")}</div>
          <div class="kpi-value">${m.total}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("completedRepairs")}</div>
          <div class="kpi-value">${m.completed}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("avgCompletionTime")}</div>
          <div class="kpi-value">${m.avgDays} ${t("daysUnit")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("totalRevenue")}</div>
          <div class="kpi-value">${formatCurrency(m.revenue)}</div>
        </div>
      </section>

      <section class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Most Common Equipment Categories</h3></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            ${sortedCats.map(([cat, count]) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                  <span>${escapeHtml(cat)}</span><strong>${count}</strong>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.round((count / maxCat) * 100)}%"></div></div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Spare Parts Consumption</h3></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Part</th><th>Consumed</th><th>Value</th></tr></thead>
              <tbody>
                ${topParts.map((item) => `
                  <tr>
                    <td>${escapeHtml(item.part.name)}</td>
                    <td><strong>${item.qty}</strong></td>
                    <td>${formatCurrency(item.qty * item.part.unitPrice)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header"><h3 class="card-title">Technician Productivity & Revenue</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>${t("technician")}</th><th>${t("category")}</th><th>${t("completedJobs")}</th><th>${t("laborHours")}</th><th>${t("totalRevenue")}</th></tr>
            </thead>
            <tbody>
              ${techRows.map((row) => `
                <tr>
                  <td><strong>${escapeHtml(row.tc.name)}</strong></td>
                  <td>${escapeHtml(row.tc.specialization)}</td>
                  <td>${row.completed}</td>
                  <td>${row.hours.toFixed(1)} hrs</td>
                  <td>${formatCurrency(row.rev)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  return { render };
})();
