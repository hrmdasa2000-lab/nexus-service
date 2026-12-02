/* ==========================================================================
   NEXUS SERVICE — Navigation & Layout Controller (js/navigation.js)
   ========================================================================== */

window.NexusNav = (() => {
  const SECTION_META = {
    dashboard: { titleKey: "navDashboard", subKey: "subtitleDashboard" },
    requests: { titleKey: "navRequests", subKey: "subtitleRequests" },
    technicians: { titleKey: "navTechnicians", subKey: "subtitleTechnicians" },
    inventory: { titleKey: "navInventory", subKey: "subtitleInventory" },
    customers: { titleKey: "navCustomers", subKey: "subtitleCustomers" },
    reports: { titleKey: "navReports", subKey: "subtitleReports" },
    python: { titleKey: "navPython", subKey: "subtitlePython" },
    settings: { titleKey: "navSettings", subKey: "subtitleSettings" }
  };

  function updateBadges() {
    const m = window.AppState.getMetrics();
    const reqBadge = document.getElementById("nav-badge-requests");
    const stockBadge = document.getElementById("nav-badge-lowstock");
    if (reqBadge) reqBadge.textContent = m.pending + m.inProgress;
    if (stockBadge) {
      stockBadge.textContent = m.lowStockCount;
      stockBadge.style.display = m.lowStockCount > 0 ? "inline-flex" : "none";
    }
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.remove("open");
  }

  function navigateTo(section) {
    if (!SECTION_META[section]) section = "dashboard";
    window.AppState.activeSection = section;

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === section);
    });

    const meta = SECTION_META[section];
    document.getElementById("page-title").textContent = window.NexusUtils.t(meta.titleKey);
    document.getElementById("page-subtitle").textContent = window.NexusUtils.t(meta.subKey);

    closeMobileSidebar();
    renderCurrentSection();
  }

  function renderCurrentSection() {
    updateBadges();
    const container = document.getElementById("main-content");
    const section = window.AppState.activeSection;

    switch (section) {
      case "dashboard":
        window.NexusDashboard.render(container);
        break;
      case "requests":
        window.NexusRequests.render(container);
        break;
      case "technicians":
        window.NexusTechnicians.render(container);
        break;
      case "inventory":
        window.NexusInventory.render(container);
        break;
      case "customers":
        window.NexusCustomers.render(container);
        break;
      case "reports":
        window.NexusReports.render(container);
        break;
      case "python":
        window.NexusPythonLogic.render(container);
        break;
      case "settings":
        window.NexusApp.renderSettings(container);
        break;
      default:
        window.NexusDashboard.render(container);
    }
  }

  return { navigateTo, renderCurrentSection, updateBadges, closeMobileSidebar };
})();
