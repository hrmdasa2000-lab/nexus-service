/* ==========================================================================
   NEXUS SERVICE — Spare Parts & Inventory (js/inventory.js)
   ========================================================================== */

window.NexusInventory = (() => {
  let search = "";
  let catFilter = "ALL";

  function render(container) {
    const { t, escapeHtml, formatCurrency } = window.NexusUtils;
    const state = window.AppState;
    const parts = state.data.spareParts;
    const categories = [...new Set(parts.map((p) => p.category))];
    const q = search.trim().toLowerCase();

    const filtered = parts.filter((p) => {
      if (catFilter !== "ALL" && p.category !== catFilter) return false;
      if (q && !`${p.name} ${p.partNumber} ${p.supplier}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const lowStockList = parts.filter((p) => p.quantity <= p.minStock);

    container.innerHTML = `
      ${lowStockList.length ? `
        <div class="python-notice" style="background:var(--warning-soft);border-color:rgba(217,119,6,0.3);margin-bottom:16px;">
          <strong>⚠ ${lowStockList.length} ${t("lowStockParts")}:</strong>
          ${lowStockList.map((p) => `${escapeHtml(p.name)} (${p.quantity}/${p.minStock})`).join(" · ")}
        </div>
      ` : ""}

      <div class="toolbar">
        <input type="text" class="input" id="inv-search" value="${escapeHtml(search)}" placeholder="${t("searchPlaceholder")}" />
        <select class="select" id="inv-cat-filter">
          <option value="ALL">${t("allCategories")}</option>
          ${categories.map((c) => `<option value="${c}" ${catFilter === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
        </select>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${t("partNumber")}</th>
                <th>${t("equipment")}</th>
                <th>${t("category")}</th>
                <th>${t("inStock")}</th>
                <th>${t("minStock")}</th>
                <th>${t("unitPrice")}</th>
                <th>${t("supplier")}</th>
                <th>${t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((p) => {
                const isLow = p.quantity <= p.minStock;
                return `
                  <tr>
                    <td><strong>${escapeHtml(p.partNumber)}</strong></td>
                    <td>
                      <div style="font-weight:600;">${escapeHtml(state.lang === "fa" && p.nameFa ? p.nameFa : p.name)}</div>
                      <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(p.id)} · ${escapeHtml(p.lastUpdated)}</div>
                    </td>
                    <td>${escapeHtml(p.category)}</td>
                    <td>
                      <span class="badge ${isLow ? "badge-critical" : "badge-completed"}">${p.quantity} ${isLow ? "· " + t("lowStockAlert") : ""}</span>
                    </td>
                    <td>${p.minStock}</td>
                    <td>${formatCurrency(p.unitPrice)}</td>
                    <td>${escapeHtml(p.supplier)}</td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button class="btn btn-outline btn-sm inv-in-btn" data-id="${escapeHtml(p.id)}" type="button">${t("stockIn")}</button>
                        <button class="btn btn-outline btn-sm inv-out-btn" data-id="${escapeHtml(p.id)}" type="button">${t("stockOut")}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("inv-search").addEventListener("input", (e) => { search = e.target.value; render(container); });
    document.getElementById("inv-cat-filter").addEventListener("change", (e) => { catFilter = e.target.value; render(container); });

    container.querySelectorAll(".inv-in-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.adjustInventory(btn.dataset.id, 1);
        window.NexusUtils.showToast("Stock increased (+1)", "success");
        window.NexusNav.renderCurrentSection();
      });
    });

    container.querySelectorAll(".inv-out-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = state.adjustInventory(btn.dataset.id, -1);
        if (!res.ok) {
          window.NexusUtils.showToast(res.error, "error");
          return;
        }
        window.NexusUtils.showToast("Stock decreased (-1)", "info");
        window.NexusNav.renderCurrentSection();
      });
    });
  }

  return { render };
})();
