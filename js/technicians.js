/* ==========================================================================
   NEXUS SERVICE — Technician Management (js/technicians.js)
   ========================================================================== */

window.NexusTechnicians = (() => {
  let search = "";
  let availFilter = "ALL";

  function openTechProfile(techId) {
    const { t, escapeHtml, getStatusBadge, formatCurrency } = window.NexusUtils;
    const state = window.AppState;
    const tech = state.getTechnician(techId);
    if (!tech) return;

    const assigned = state.data.serviceRequests.filter((r) => r.technicianId === tech.id);

    const html = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
        <div class="avatar">${window.NexusUtils.getInitials(tech.name)}</div>
        <div>
          <h3 style="margin:0;">${escapeHtml(tech.name)}</h3>
          <div style="font-size:13px;color:var(--text-muted);">${escapeHtml(tech.specialization)} · ${tech.experienceYears} ${t("years")} · ${formatCurrency(tech.hourlyRate)}/hr</div>
          <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(tech.email)} · ${escapeHtml(tech.phone)}</div>
        </div>
      </div>

      <h4 style="margin:0 0 10px 0;">Assigned Service Requests (${assigned.length})</h4>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>${t("id")}</th><th>${t("equipment")}</th><th>${t("status")}</th><th>${t("actions")}</th></tr>
          </thead>
          <tbody>
            ${assigned.length ? assigned.map((r) => {
              const eq = state.getEquipment(r.customerId, r.equipmentId);
              return `
                <tr>
                  <td><strong>${escapeHtml(r.id)}</strong></td>
                  <td>${escapeHtml(eq ? eq.name : r.category)}</td>
                  <td>${getStatusBadge(r.status)}</td>
                  <td><button class="btn btn-outline btn-sm tech-open-req" data-req="${escapeHtml(r.id)}" type="button">${t("edit")}</button></td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="4" class="empty-state">No requests assigned.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    window.NexusUtils.openModal(tech.name, html);
    document.querySelectorAll(".tech-open-req").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.NexusRequests.openManageRequestModal(btn.dataset.req);
      });
    });
  }

  function render(container) {
    const { t, escapeHtml, formatCurrency, getInitials, tAvail } = window.NexusUtils;
    const state = window.AppState;
    const q = search.trim().toLowerCase();

    const techs = state.data.technicians.filter((tc) => {
      if (availFilter !== "ALL" && tc.availability !== availFilter) return false;
      if (q && !`${tc.name} ${tc.specialization} ${tc.id}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="toolbar">
        <input type="text" class="input" id="tech-search" value="${escapeHtml(search)}" placeholder="${t("searchPlaceholder")}" />
        <select class="select" id="tech-avail-filter">
          <option value="ALL">${t("allStatuses")}</option>
          <option value="Available" ${availFilter === "Available" ? "selected" : ""}>${tAvail("Available")}</option>
          <option value="Busy" ${availFilter === "Busy" ? "selected" : ""}>${tAvail("Busy")}</option>
          <option value="On Leave" ${availFilter === "On Leave" ? "selected" : ""}>${tAvail("On Leave")}</option>
        </select>
      </div>

      <div class="cards-grid-3">
        ${techs.map((tc) => {
          const activeCount = state.data.serviceRequests.filter((r) => r.technicianId === tc.id && ["Assigned", "In Progress", "Waiting for Parts"].includes(r.status)).length;
          const completedCount = tc.completedJobsBase + state.data.serviceRequests.filter((r) => r.technicianId === tc.id && r.status === "Completed").length;
          return `
            <div class="tech-card">
              <div class="tech-header">
                <div class="avatar">${getInitials(tc.name)}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;font-size:15px;">${escapeHtml(state.lang === "fa" && tc.nameFa ? tc.nameFa : tc.name)}</div>
                  <div style="font-size:12.5px;color:var(--text-muted);">${escapeHtml(state.lang === "fa" && tc.specializationFa ? tc.specializationFa : tc.specialization)}</div>
                </div>
              </div>
              <div class="tech-meta-grid">
                <div><span style="color:var(--text-muted);">${t("activeJobs")}:</span> <strong>${activeCount}</strong></div>
                <div><span style="color:var(--text-muted);">${t("completedJobs")}:</span> <strong>${completedCount}</strong></div>
                <div><span style="color:var(--text-muted);">${t("rating")}:</span> <strong>★ ${tc.rating}</strong></div>
                <div><span style="color:var(--text-muted);">${t("hourlyRate")}:</span> <strong>${formatCurrency(tc.hourlyRate)}</strong></div>
              </div>
              <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;">
                <select class="select tech-avail-select" data-id="${escapeHtml(tc.id)}" style="flex:1;">
                  <option value="Available" ${tc.availability === "Available" ? "selected" : ""}>${tAvail("Available")}</option>
                  <option value="Busy" ${tc.availability === "Busy" ? "selected" : ""}>${tAvail("Busy")}</option>
                  <option value="On Leave" ${tc.availability === "On Leave" ? "selected" : ""}>${tAvail("On Leave")}</option>
                </select>
                <button class="btn btn-outline btn-sm tech-profile-btn" data-id="${escapeHtml(tc.id)}" type="button">${t("viewProfile")}</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    document.getElementById("tech-search").addEventListener("input", (e) => { search = e.target.value; render(container); });
    document.getElementById("tech-avail-filter").addEventListener("change", (e) => { availFilter = e.target.value; render(container); });

    container.querySelectorAll(".tech-avail-select").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        state.updateTechnicianAvailability(e.target.dataset.id, e.target.value);
        window.NexusUtils.showToast("Technician availability updated", "success");
        window.NexusNav.updateBadges();
      });
    });

    container.querySelectorAll(".tech-profile-btn").forEach((btn) => {
      btn.addEventListener("click", () => openTechProfile(btn.dataset.id));
    });
  }

  return { render };
})();
