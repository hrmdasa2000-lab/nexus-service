/* ==========================================================================
   NEXUS SERVICE — Dashboard Section (js/dashboard.js)
   ========================================================================== */

window.NexusDashboard = (() => {
  const STATUS_COLORS = {
    "New": "#0284c7",
    "Pending": "#d97706",
    "Assigned": "#2563eb",
    "In Progress": "#6366f1",
    "Waiting for Parts": "#ea580c",
    "Completed": "#059669",
    "Cancelled": "#94a3b8"
  };

  function buildStatusDonutSvg(requests) {
    const statuses = Object.keys(STATUS_COLORS);
    const counts = statuses.map((s) => ({
      status: s,
      count: requests.filter((r) => r.status === s).length,
      color: STATUS_COLORS[s]
    })).filter((item) => item.count > 0);

    const total = requests.length || 1;
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const segments = counts.map((item) => {
      const len = (item.count / total) * circumference;
      const seg = `<circle cx="80" cy="80" r="${radius}" fill="none" stroke="${item.color}" stroke-width="20" stroke-dasharray="${len} ${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)" />`;
      offset += len;
      return seg;
    }).join("");

    const legend = counts.map((item) => `
      <div class="legend-item">
        <span class="legend-left">
          <span class="legend-dot" style="background:${item.color}"></span>
          <span>${window.NexusUtils.escapeHtml(window.NexusUtils.tStatus(item.status))}</span>
        </span>
        <strong>${item.count}</strong>
      </div>
    `).join("");

    return `
      <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">
        <svg width="160" height="160" viewBox="0 0 160 160" aria-label="Status Distribution">
          ${segments}
          <text x="80" y="76" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text-primary)">${requests.length}</text>
          <text x="80" y="95" text-anchor="middle" font-size="11" fill="var(--text-muted)">${window.NexusUtils.t("totalRequests")}</text>
        </svg>
        <div class="status-legend" style="flex:1;min-width:180px;">${legend}</div>
      </div>
    `;
  }

  function buildMonthlyBarSvg(requests) {
    const byMonth = {};
    requests.forEach((r) => {
      const m = (r.requestDate || "").slice(0, 7);
      if (m) byMonth[m] = (byMonth[m] || 0) + 1;
    });
    const months = Object.keys(byMonth).sort();
    if (!months.length) return `<div class="empty-state">No monthly data</div>`;

    const maxVal = Math.max(...months.map((m) => byMonth[m]), 1);
    const width = 460;
    const height = 180;
    const padX = 28;
    const chartH = 130;
    const step = (width - padX * 2) / months.length;
    const barW = Math.min(38, step * 0.58);

    const bars = months.map((m, idx) => {
      const val = byMonth[m];
      const barH = Math.max(6, (val / maxVal) * chartH);
      const x = padX + idx * step + (step - barW) / 2;
      const y = 145 - barH;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="5" fill="var(--accent)" opacity="0.88" />
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-primary)">${val}</text>
          <text x="${x + barW / 2}" y="166" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${m.slice(2)}</text>
        </g>
      `;
    }).join("");

    return `
      <div class="chart-wrap">
        <svg class="svg-chart" viewBox="0 0 ${width} ${height}" aria-label="Monthly Activity">
          <line x1="${padX}" y1="145" x2="${width - padX}" y2="145" stroke="var(--border-color)" stroke-width="1" />
          ${bars}
        </svg>
      </div>
    `;
  }

  function render(container) {
    const { t, formatCurrency, getStatusBadge, getPriorityBadge, escapeHtml } = window.NexusUtils;
    const state = window.AppState;
    const m = state.getMetrics();
    const reqs = state.data.serviceRequests;

    const recentReqs = reqs.slice(0, 6);
    const techOverview = state.data.technicians.slice(0, 5).map((tech) => {
      const active = reqs.filter((r) => r.technicianId === tech.id && ["Assigned", "In Progress", "Waiting for Parts"].includes(r.status)).length;
      const completed = reqs.filter((r) => r.technicianId === tech.id && r.status === "Completed").length;
      const pct = Math.min(100, Math.round((tech.rating / 5) * 100));
      return `
        <div class="tech-overview-row">
          <div style="min-width:140px;">
            <div style="font-weight:600;font-size:13px;">${escapeHtml(state.lang === "fa" && tech.nameFa ? tech.nameFa : tech.name)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${completed} ${t("completedJobs")} · ${active} ${t("activeJobs")}</div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <strong style="font-size:12.5px;min-width:36px;text-align:end;">${tech.rating}</strong>
        </div>
      `;
    }).join("");

    const activityHtml = state.activities.slice(0, 6).map((act) => `
      <div class="activity-item">
        <span class="activity-dot"></span>
        <div>
          <div class="activity-text">${escapeHtml(act.text)}</div>
          <div class="activity-time">${escapeHtml(act.time)}</div>
        </div>
      </div>
    `).join("");

    container.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${t("totalRequests")}</span><span class="kpi-icon">📋</span></div>
          <div class="kpi-value">${m.total}</div>
          <div class="kpi-meta">${m.pending} ${t("pendingRequests")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${t("inProgressRequests")}</span><span class="kpi-icon info">⚙️</span></div>
          <div class="kpi-value">${m.inProgress}</div>
          <div class="kpi-meta">${m.activeTechs} ${t("activeTechnicians")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${t("completedRepairs")}</span><span class="kpi-icon success">✓</span></div>
          <div class="kpi-value">${m.completed}</div>
          <div class="kpi-meta">${t("avgCompletionTime")}: ${m.avgDays} ${t("daysUnit")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">${t("totalRevenue")}</span><span class="kpi-icon warning">$</span></div>
          <div class="kpi-value">${formatCurrency(m.revenue)}</div>
          <div class="kpi-meta">${m.lowStockCount} ${t("lowStockParts")}</div>
        </div>
      </section>

      <section class="dashboard-grid-2">
        <div class="card">
          <div class="card-header"><h2 class="card-title">${t("monthlyChartTitle")}</h2></div>
          <div class="card-body">${buildMonthlyBarSvg(reqs)}</div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">${t("statusChartTitle")}</h2></div>
          <div class="card-body">${buildStatusDonutSvg(reqs)}</div>
        </div>
      </section>

      <section class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header"><h2 class="card-title">${t("techOverviewTitle")}</h2></div>
          <div class="card-body"><div class="tech-overview-list">${techOverview}</div></div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">${t("recentActivityTitle")}</h2></div>
          <div class="card-body"><div class="activity-list">${activityHtml}</div></div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${t("recentRequestsTitle")}</h2>
          <button class="btn btn-outline btn-sm" id="dash-view-all-reqs" type="button">${t("navRequests")}</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${t("id")}</th>
                <th>${t("customer")}</th>
                <th>${t("equipment")}</th>
                <th>${t("priority")}</th>
                <th>${t("status")}</th>
                <th>${t("technician")}</th>
                <th>${t("cost")}</th>
              </tr>
            </thead>
            <tbody>
              ${recentReqs.map((r) => {
                const cust = state.getCustomer(r.customerId);
                const eq = state.getEquipment(r.customerId, r.equipmentId);
                const tech = state.getTechnician(r.technicianId);
                return `
                  <tr>
                    <td><strong>${escapeHtml(r.id)}</strong></td>
                    <td>${escapeHtml(cust ? cust.company : "-")}</td>
                    <td>${escapeHtml(eq ? eq.name : "-")}</td>
                    <td>${getPriorityBadge(r.priority)}</td>
                    <td>${getStatusBadge(r.status)}</td>
                    <td>${escapeHtml(tech ? tech.name : t("unassigned"))}</td>
                    <td>${formatCurrency(r.totalCost)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("dash-view-all-reqs").addEventListener("click", () => {
      window.NexusNav.navigateTo("requests");
    });
  }

  return { render };
})();
