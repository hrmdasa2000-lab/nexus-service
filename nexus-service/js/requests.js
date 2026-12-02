/* ==========================================================================
   NEXUS SERVICE — Service Request Management (js/requests.js)
   ========================================================================== */

window.NexusRequests = (() => {
  let filters = { search: "", status: "ALL", priority: "ALL", category: "ALL", sort: "newest" };

  const PRIORITY_WEIGHT = { Critical: 4, High: 3, Medium: 2, Low: 1 };
  const STATUSES = ["New", "Pending", "Assigned", "In Progress", "Waiting for Parts", "Completed", "Cancelled"];
  const PRIORITIES = ["Low", "Medium", "High", "Critical"];

  function getFilteredRequests() {
    const state = window.AppState;
    const q = filters.search.trim().toLowerCase();

    let list = state.data.serviceRequests.filter((r) => {
      if (filters.status !== "ALL" && r.status !== filters.status) return false;
      if (filters.priority !== "ALL" && r.priority !== filters.priority) return false;
      if (filters.category !== "ALL" && r.category !== filters.category) return false;
      if (q) {
        const cust = state.getCustomer(r.customerId);
        const eq = state.getEquipment(r.customerId, r.equipmentId);
        const hay = `${r.id} ${r.description} ${cust ? cust.name + " " + cust.company : ""} ${eq ? eq.name + " " + eq.model : ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (filters.sort === "oldest") return a.requestDate.localeCompare(b.requestDate);
      if (filters.sort === "priority") return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      if (filters.sort === "cost") return (b.totalCost || 0) - (a.totalCost || 0);
      return b.requestDate.localeCompare(a.requestDate) || b.id.localeCompare(a.id);
    });

    return list;
  }

  function openNewRequestModal(preselectedCustomerId = null) {
    const { t, escapeHtml } = window.NexusUtils;
    const customers = window.AppState.data.customers;
    const firstCustId = preselectedCustomerId || customers[0].id;
    const firstCust = window.AppState.getCustomer(firstCustId);

    const html = `
      <form id="new-request-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">${t("customer")}</label>
          <select class="select" id="nr-customer" required>
            ${customers.map((c) => `<option value="${c.id}" ${c.id === firstCustId ? "selected" : ""}>${escapeHtml(c.company)} (${escapeHtml(c.name)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("equipment")}</label>
          <select class="select" id="nr-equipment" required>
            ${firstCust.equipment.map((e) => `<option value="${e.id}">${escapeHtml(e.name)} — ${escapeHtml(e.model)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("priority")}</label>
          <select class="select" id="nr-priority">
            ${PRIORITIES.map((p) => `<option value="${p}" ${p === "Medium" ? "selected" : ""}>${escapeHtml(window.NexusUtils.tPriority(p))}</option>`).join("")}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">${t("problemDescription")}</label>
          <textarea class="textarea" id="nr-desc" rows="3" required placeholder="Describe symptoms, error codes, or failure..."></textarea>
        </div>
        <div class="form-group full" style="flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" onclick="window.NexusUtils.closeModal()">${t("cancel")}</button>
          <button type="submit" class="btn btn-primary">${t("create")}</button>
        </div>
      </form>
    `;

    window.NexusUtils.openModal(t("newRequest"), html);

    document.getElementById("nr-customer").addEventListener("change", (e) => {
      const c = window.AppState.getCustomer(e.target.value);
      const eqSel = document.getElementById("nr-equipment");
      eqSel.innerHTML = c.equipment.map((eq) => `<option value="${eq.id}">${escapeHtml(eq.name)} — ${escapeHtml(eq.model)}</option>`).join("");
    });

    document.getElementById("new-request-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const created = window.AppState.createRequest({
        customerId: document.getElementById("nr-customer").value,
        equipmentId: document.getElementById("nr-equipment").value,
        priority: document.getElementById("nr-priority").value,
        description: document.getElementById("nr-desc").value
      });
      if (created) {
        window.NexusUtils.closeModal();
        window.NexusUtils.showToast(`${created.id} created`, "success");
        window.NexusNav.renderCurrentSection();
      }
    });
  }

  function openManageRequestModal(requestId) {
    const { t, escapeHtml, formatCurrency, getStatusBadge } = window.NexusUtils;
    const state = window.AppState;
    const req = state.data.serviceRequests.find((r) => r.id === requestId);
    if (!req) return;

    const cust = state.getCustomer(req.customerId);
    const eq = state.getEquipment(req.customerId, req.equipmentId);
    const techs = state.data.technicians;
    const parts = state.data.spareParts;

    const partsUsedHtml = req.partsUsed.length
      ? req.partsUsed.map((pu) => {
          const p = state.getPart(pu.partId);
          return `<li>${escapeHtml(p ? p.name : pu.partId)} × ${pu.quantity} (${formatCurrency(pu.quantity * pu.unitPrice)})</li>`;
        }).join("")
      : `<li style="color:var(--text-muted);list-style:none;">None recorded yet</li>`;

    const html = `
      <div style="margin-bottom:14px;padding:12px;background:var(--bg-subtle);border-radius:8px;border:1px solid var(--border-color);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>${escapeHtml(req.id)} — ${escapeHtml(cust ? cust.company : "")}</strong>
          ${getStatusBadge(req.status)}
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(eq ? eq.name + " (" + eq.model + ")" : "")}</div>
        <div style="font-size:13px;margin-top:6px;">${escapeHtml(req.description)}</div>
      </div>

      <form id="manage-request-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">${t("technician")}</label>
          <select class="select" id="mr-tech">
            <option value="">${t("unassigned")}</option>
            ${techs.map((tc) => `<option value="${tc.id}" ${req.technicianId === tc.id ? "selected" : ""}>${escapeHtml(tc.name)} (${escapeHtml(tc.specialization)} · ${escapeHtml(tc.availability)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("status")}</label>
          <select class="select" id="mr-status">
            ${STATUSES.map((s) => `<option value="${s}" ${req.status === s ? "selected" : ""}>${escapeHtml(window.NexusUtils.tStatus(s))}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("priority")}</label>
          <select class="select" id="mr-priority">
            ${PRIORITIES.map((p) => `<option value="${p}" ${req.priority === p ? "selected" : ""}>${escapeHtml(window.NexusUtils.tPriority(p))}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("laborHours")}</label>
          <input type="number" step="0.5" min="0" class="input" id="mr-hours" value="${req.laborHours || 0}" />
        </div>
        <div class="form-group">
          <label class="form-label">${t("additionalCharges")}</label>
          <input type="number" step="5" min="0" class="input" id="mr-extra" value="${req.additionalCharges || 0}" />
        </div>
        <div class="form-group">
          <label class="form-label">${t("cost")}</label>
          <input type="text" class="input" value="${formatCurrency(req.totalCost)}" disabled />
        </div>
        <div class="form-group full">
          <label class="form-label">${t("notes")}</label>
          <textarea class="textarea" id="mr-notes" rows="2">${escapeHtml(req.notes || "")}</textarea>
        </div>
        <div class="form-group full" style="flex-direction:row;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" onclick="window.NexusUtils.closeModal()">${t("cancel")}</button>
          <button type="submit" class="btn btn-primary">${t("save")}</button>
        </div>
      </form>

      <hr style="border:none;border-top:1px solid var(--border-color);margin:16px 0;" />
      <div>
        <h3 style="margin:0 0 8px 0;font-size:14px;">${t("partsUsed")}</h3>
        <ul style="margin:0 0 12px 0;padding-inline-start:18px;font-size:13px;">${partsUsedHtml}</ul>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select class="select" id="mr-part-id" style="flex:1;min-width:180px;">
            ${parts.map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (${p.quantity} in stock · ${formatCurrency(p.unitPrice)})</option>`).join("")}
          </select>
          <input type="number" id="mr-part-qty" class="input" value="1" min="1" style="width:76px;" />
          <button type="button" id="mr-add-part-btn" class="btn btn-outline btn-sm">${t("add")}</button>
        </div>
      </div>
    `;

    window.NexusUtils.openModal(`${t("edit")} ${req.id}`, html);

    document.getElementById("manage-request-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const techId = document.getElementById("mr-tech").value || null;
      const status = document.getElementById("mr-status").value;
      if (techId && techId !== req.technicianId) {
        state.assignTechnician(req.id, techId);
      }
      state.updateRequest(req.id, {
        technicianId: techId,
        status,
        priority: document.getElementById("mr-priority").value,
        laborHours: parseFloat(document.getElementById("mr-hours").value) || 0,
        additionalCharges: parseFloat(document.getElementById("mr-extra").value) || 0,
        notes: document.getElementById("mr-notes").value
      });
      window.NexusUtils.closeModal();
      window.NexusUtils.showToast(`${req.id} updated`, "success");
      window.NexusNav.renderCurrentSection();
    });

    document.getElementById("mr-add-part-btn").addEventListener("click", () => {
      const partId = document.getElementById("mr-part-id").value;
      const qty = document.getElementById("mr-part-qty").value;
      const res = state.consumeSparePart(req.id, partId, qty);
      if (!res.ok) {
        window.NexusUtils.showToast(res.error, "error");
        return;
      }
      window.NexusUtils.showToast("Spare part recorded & inventory updated", "success");
      openManageRequestModal(req.id);
      window.NexusNav.renderCurrentSection();
    });
  }

  function render(container) {
    const { t, escapeHtml, formatCurrency, getStatusBadge, getPriorityBadge } = window.NexusUtils;
    const state = window.AppState;
    const categories = [...new Set(state.data.serviceRequests.map((r) => r.category))];
    const rows = getFilteredRequests();

    container.innerHTML = `
      <div class="toolbar">
        <input type="text" class="input" id="req-search" value="${escapeHtml(filters.search)}" placeholder="${t("searchPlaceholder")}" />
        <select class="select" id="req-filter-status">
          <option value="ALL">${t("allStatuses")}</option>
          ${STATUSES.map((s) => `<option value="${s}" ${filters.status === s ? "selected" : ""}>${escapeHtml(window.NexusUtils.tStatus(s))}</option>`).join("")}
        </select>
        <select class="select" id="req-filter-priority">
          <option value="ALL">${t("allPriorities")}</option>
          ${PRIORITIES.map((p) => `<option value="${p}" ${filters.priority === p ? "selected" : ""}>${escapeHtml(window.NexusUtils.tPriority(p))}</option>`).join("")}
        </select>
        <select class="select" id="req-filter-category">
          <option value="ALL">${t("allCategories")}</option>
          ${categories.map((c) => `<option value="${c}" ${filters.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
        </select>
        <select class="select" id="req-sort">
          <option value="newest" ${filters.sort === "newest" ? "selected" : ""}>${t("sortNewest")}</option>
          <option value="oldest" ${filters.sort === "oldest" ? "selected" : ""}>${t("sortOldest")}</option>
          <option value="priority" ${filters.sort === "priority" ? "selected" : ""}>${t("sortPriority")}</option>
          <option value="cost" ${filters.sort === "cost" ? "selected" : ""}>${t("sortCost")}</option>
        </select>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${t("id")}</th>
                <th>${t("customer")}</th>
                <th>${t("equipment")}</th>
                <th>${t("category")}</th>
                <th>${t("priority")}</th>
                <th>${t("status")}</th>
                <th>${t("technician")}</th>
                <th>${t("date")}</th>
                <th>${t("cost")}</th>
                <th>${t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((r) => {
                const cust = state.getCustomer(r.customerId);
                const eq = state.getEquipment(r.customerId, r.equipmentId);
                const tech = state.getTechnician(r.technicianId);
                return `
                  <tr>
                    <td><strong>${escapeHtml(r.id)}</strong></td>
                    <td>
                      <div style="font-weight:600;">${escapeHtml(cust ? cust.company : "-")}</div>
                      <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(cust ? cust.name : "")}</div>
                    </td>
                    <td>
                      <div>${escapeHtml(eq ? eq.name : "-")}</div>
                      <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(eq ? eq.model : "")}</div>
                    </td>
                    <td>${escapeHtml(r.category)}</td>
                    <td>${getPriorityBadge(r.priority)}</td>
                    <td>${getStatusBadge(r.status)}</td>
                    <td>${escapeHtml(tech ? tech.name : t("unassigned"))}</td>
                    <td>${escapeHtml(r.requestDate)}</td>
                    <td>${formatCurrency(r.totalCost)}</td>
                    <td><button class="btn btn-outline btn-sm req-manage-btn" data-id="${escapeHtml(r.id)}" type="button">${t("edit")}</button></td>
                  </tr>
                `;
              }).join("") : `<tr><td colspan="10" class="empty-state">No matching service requests found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("req-search").addEventListener("input", (e) => { filters.search = e.target.value; render(container); });
    document.getElementById("req-filter-status").addEventListener("change", (e) => { filters.status = e.target.value; render(container); });
    document.getElementById("req-filter-priority").addEventListener("change", (e) => { filters.priority = e.target.value; render(container); });
    document.getElementById("req-filter-category").addEventListener("change", (e) => { filters.category = e.target.value; render(container); });
    document.getElementById("req-sort").addEventListener("change", (e) => { filters.sort = e.target.value; render(container); });

    container.querySelectorAll(".req-manage-btn").forEach((btn) => {
      btn.addEventListener("click", () => openManageRequestModal(btn.dataset.id));
    });
  }

  return { render, openNewRequestModal, openManageRequestModal };
})();
