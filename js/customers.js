/* ==========================================================================
   NEXUS SERVICE — Customer Self-Service Portal (js/customers.js)
   ========================================================================== */

window.NexusCustomers = (() => {
  function openInvoiceModal(requestId) {
    const { t, escapeHtml, formatCurrency } = window.NexusUtils;
    const state = window.AppState;
    const req = state.data.serviceRequests.find((r) => r.id === requestId);
    if (!req) return;

    const cust = state.getCustomer(req.customerId);
    const eq = state.getEquipment(req.customerId, req.equipmentId);
    const tech = state.getTechnician(req.technicianId);
    const rate = tech ? tech.hourlyRate : 85;
    const laborCost = (req.laborHours || 0) * rate;
    const partsRows = (req.partsUsed || []).map((pu) => {
      const p = state.getPart(pu.partId);
      return `<tr><td>${escapeHtml(p ? p.name : pu.partId)}</td><td>${pu.quantity}</td><td>${formatCurrency(pu.unitPrice)}</td><td>${formatCurrency(pu.quantity * pu.unitPrice)}</td></tr>`;
    }).join("");

    const html = `
      <div style="border:1px solid var(--border-color);border-radius:10px;padding:16px;background:var(--bg-subtle);">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;">
          <div>
            <div style="font-weight:700;font-size:16px;">NEXUS SERVICE — INVOICE</div>
            <div style="font-size:12px;color:var(--text-muted);">Ticket: ${escapeHtml(req.id)} · Date: ${escapeHtml(req.completedDate || req.requestDate)}</div>
          </div>
          <div style="text-align:end;">
            <div style="font-weight:600;">${escapeHtml(cust ? cust.company : "")}</div>
            <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(cust ? cust.name : "")}</div>
          </div>
        </div>
        <div style="font-size:13px;margin-bottom:12px;">
          <strong>${t("equipment")}:</strong> ${escapeHtml(eq ? eq.name + " (" + eq.model + ")" : "")}<br/>
          <strong>${t("technician")}:</strong> ${escapeHtml(tech ? tech.name : t("unassigned"))}
        </div>
        <table class="data-table" style="background:var(--bg-surface);border-radius:6px;">
          <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead>
          <tbody>
            <tr><td>Labor (${req.laborHours || 0} hrs)</td><td>${req.laborHours || 0}</td><td>${formatCurrency(rate)}</td><td>${formatCurrency(laborCost)}</td></tr>
            ${partsRows}
            <tr><td>Additional Charges</td><td>1</td><td>${formatCurrency(req.additionalCharges || 0)}</td><td>${formatCurrency(req.additionalCharges || 0)}</td></tr>
          </tbody>
        </table>
        <div style="display:flex;justify-content:flex-end;margin-top:14px;font-size:16px;font-weight:700;">
          Total: ${formatCurrency(req.totalCost)}
        </div>
      </div>
    `;

    window.NexusUtils.openModal(`${t("viewInvoice")} — ${req.id}`, html);
  }

  function render(container) {
    const { t, escapeHtml, formatCurrency, getStatusBadge } = window.NexusUtils;
    const state = window.AppState;
    const cust = state.getCustomer(state.selectedCustomerPortalId) || state.data.customers[0];
    const myRequests = state.data.serviceRequests.filter((r) => r.customerId === cust.id);

    container.innerHTML = `
      <div class="portal-banner">
        <div>
          <h2>${t("portalTitle")}</h2>
          <p>${t("portalSubtitle")}</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <label style="font-size:12.5px;opacity:0.9;">${t("selectCustomer")}</label>
          <select class="select" id="portal-customer-select" style="color:var(--text-primary);">
            ${state.data.customers.map((c) => `<option value="${c.id}" ${c.id === cust.id ? "selected" : ""}>${escapeHtml(c.company)} (${escapeHtml(c.name)})</option>`).join("")}
          </select>
          <button class="btn btn-outline" id="portal-submit-req-btn" type="button" style="background:#fff;color:#1e40af;border-color:#fff;">+ ${t("submitServiceRequest")}</button>
        </div>
      </div>

      <div class="portal-grid">
        <div class="card">
          <div class="card-header"><h3 class="card-title">${t("registeredEquipment")} (${cust.equipment.length})</h3></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            ${cust.equipment.map((eq) => `
              <div style="padding:12px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-subtle);">
                <div style="font-weight:700;">${escapeHtml(eq.name)}</div>
                <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(eq.model)} · S/N: ${escapeHtml(eq.serial)}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${escapeHtml(eq.category)} · Installed: ${escapeHtml(eq.installDate)}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">${t("myRequests")} (${myRequests.length})</h3></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${t("id")}</th>
                  <th>${t("equipment")}</th>
                  <th>${t("status")}</th>
                  <th>${t("cost")}</th>
                  <th>${t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                ${myRequests.length ? myRequests.map((r) => {
                  const eq = state.getEquipment(cust.id, r.equipmentId);
                  return `
                    <tr>
                      <td><strong>${escapeHtml(r.id)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(r.requestDate)}</div></td>
                      <td>${escapeHtml(eq ? eq.name : r.category)}<div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(r.notes || "")}</div></td>
                      <td>${getStatusBadge(r.status)}</td>
                      <td>${formatCurrency(r.totalCost)}</td>
                      <td><button class="btn btn-outline btn-sm portal-invoice-btn" data-id="${escapeHtml(r.id)}" type="button">${t("viewInvoice")}</button></td>
                    </tr>
                  `;
                }).join("") : `<tr><td colspan="5" class="empty-state">No service requests for this customer yet.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById("portal-customer-select").addEventListener("change", (e) => {
      state.selectedCustomerPortalId = e.target.value;
      render(container);
    });

    document.getElementById("portal-submit-req-btn").addEventListener("click", () => {
      window.NexusRequests.openNewRequestModal(cust.id);
    });

    container.querySelectorAll(".portal-invoice-btn").forEach((btn) => {
      btn.addEventListener("click", () => openInvoiceModal(btn.dataset.id));
    });
  }

  return { render };
})();
