/* ==========================================================================
   NEXUS SERVICE — Utility Functions (js/utils.js)
   ========================================================================== */

window.NexusUtils = (() => {
  function t(key) {
    const lang = window.AppState ? window.AppState.lang : "en";
    const dict = window.NEXUS_I18N[lang] || window.NEXUS_I18N.en;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function tStatus(status) {
    const lang = window.AppState ? window.AppState.lang : "en";
    const map = (window.NEXUS_I18N[lang] || window.NEXUS_I18N.en).statusMap;
    return map[status] || status;
  }

  function tPriority(priority) {
    const lang = window.AppState ? window.AppState.lang : "en";
    const map = (window.NEXUS_I18N[lang] || window.NEXUS_I18N.en).priorityMap;
    return map[priority] || priority;
  }

  function tAvail(avail) {
    const lang = window.AppState ? window.AppState.lang : "en";
    const map = (window.NEXUS_I18N[lang] || window.NEXUS_I18N.en).availMap;
    return map[avail] || avail;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(val) {
    const num = Number(val) || 0;
    return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getStatusBadge(status) {
    const clsMap = {
      "New": "badge-new",
      "Pending": "badge-pending",
      "Assigned": "badge-assigned",
      "In Progress": "badge-progress",
      "Waiting for Parts": "badge-parts",
      "Completed": "badge-completed",
      "Cancelled": "badge-cancelled"
    };
    return `<span class="badge ${clsMap[status] || "badge-pending"}">${escapeHtml(tStatus(status))}</span>`;
  }

  function getPriorityBadge(priority) {
    const clsMap = {
      "Low": "badge-low",
      "Medium": "badge-medium",
      "High": "badge-high",
      "Critical": "badge-critical"
    };
    return `<span class="badge ${clsMap[priority] || "badge-medium"}">${escapeHtml(tPriority(priority))}</span>`;
  }

  function getInitials(name) {
    return String(name || "NX")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
  }

  function openModal(title, htmlContent) {
    const overlay = document.getElementById("modal-overlay");
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = htmlContent;
    overlay.classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
    document.getElementById("modal-body").innerHTML = "";
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  return {
    t,
    tStatus,
    tPriority,
    tAvail,
    escapeHtml,
    formatCurrency,
    getStatusBadge,
    getPriorityBadge,
    getInitials,
    openModal,
    closeModal,
    showToast
  };
})();
