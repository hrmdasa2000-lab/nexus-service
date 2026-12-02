/* ==========================================================================
   NEXUS SERVICE — Main Application Bootstrap & Settings (js/app.js)
   ========================================================================== */

window.NexusApp = (() => {
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const sun = document.getElementById("theme-icon-sun");
    const moon = document.getElementById("theme-icon-moon");
    if (theme === "dark") {
      sun.classList.remove("hidden");
      moon.classList.add("hidden");
    } else {
      sun.classList.add("hidden");
      moon.classList.remove("hidden");
    }
  }

  function applyLanguage(lang) {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "fa" ? "rtl" : "ltr");
    document.getElementById("lang-toggle-label").textContent = lang === "fa" ? "English" : "فارسی";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = window.NexusUtils.t(key);
    });
  }

  function renderSettings(container) {
    const { t } = window.NexusUtils;
    const state = window.AppState;

    container.innerHTML = `
      <div class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header"><h3 class="card-title">${t("navSettings")}</h3></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:16px;">
            <div>
              <div class="form-label" style="margin-bottom:6px;">${t("languageSetting")}</div>
              <div style="display:flex;gap:8px;">
                <button class="btn ${state.lang === "en" ? "btn-primary" : "btn-outline"} btn-sm" id="set-lang-en" type="button">English (LTR)</button>
                <button class="btn ${state.lang === "fa" ? "btn-primary" : "btn-outline"} btn-sm" id="set-lang-fa" type="button">فارسی (RTL)</button>
              </div>
            </div>

            <div>
              <div class="form-label" style="margin-bottom:6px;">${t("themeSetting")}</div>
              <div style="display:flex;gap:8px;">
                <button class="btn ${state.theme === "light" ? "btn-primary" : "btn-outline"} btn-sm" id="set-theme-light" type="button">${t("lightMode")}</button>
                <button class="btn ${state.theme === "dark" ? "btn-primary" : "btn-outline"} btn-sm" id="set-theme-dark" type="button">${t("darkMode")}</button>
              </div>
            </div>

            <hr style="border:none;border-top:1px solid var(--border-color);" />

            <div>
              <div class="form-label" style="margin-bottom:4px;">${t("resetDemoData")}</div>
              <p style="margin:0 0 10px 0;font-size:12.5px;color:var(--text-muted);">${t("resetDemoDesc")}</p>
              <button class="btn btn-danger btn-sm" id="set-reset-demo" type="button">${t("resetDemoData")}</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">${t("architectureTitle")}</h3></div>
          <div class="card-body">
            <p style="margin:0;color:var(--text-secondary);line-height:1.7;">${t("architectureDesc")}</p>
          </div>
        </div>
      </div>
    `;

    document.getElementById("set-lang-en").addEventListener("click", () => switchLanguage("en"));
    document.getElementById("set-lang-fa").addEventListener("click", () => switchLanguage("fa"));
    document.getElementById("set-theme-light").addEventListener("click", () => switchTheme("light"));
    document.getElementById("set-theme-dark").addEventListener("click", () => switchTheme("dark"));
    document.getElementById("set-reset-demo").addEventListener("click", () => {
      window.AppState.reset(true);
      window.NexusNav.renderCurrentSection();
    });
  }

  function switchLanguage(lang) {
    window.AppState.lang = lang;
    applyLanguage(lang);
    window.NexusNav.navigateTo(window.AppState.activeSection);
  }

  function switchTheme(theme) {
    window.AppState.theme = theme;
    applyTheme(theme);
    if (window.AppState.activeSection === "settings") {
      renderSettings(document.getElementById("main-content"));
    }
  }

  function bootstrap() {
    window.AppState.init();
    applyTheme(window.AppState.theme);
    applyLanguage(window.AppState.lang);

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => window.NexusNav.navigateTo(btn.dataset.section));
    });

    document.getElementById("quick-new-request-btn").addEventListener("click", () => {
      window.NexusRequests.openNewRequestModal();
    });

    document.getElementById("lang-toggle-btn").addEventListener("click", () => {
      switchLanguage(window.AppState.lang === "en" ? "fa" : "en");
    });

    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      switchTheme(window.AppState.theme === "light" ? "dark" : "light");
    });

    document.getElementById("modal-close-btn").addEventListener("click", window.NexusUtils.closeModal);
    document.getElementById("modal-overlay").addEventListener("click", (e) => {
      if (e.target.id === "modal-overlay") window.NexusUtils.closeModal();
    });

    document.getElementById("menu-toggle-btn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.add("open");
      document.getElementById("sidebar-backdrop").classList.add("open");
    });
    document.getElementById("sidebar-close-btn").addEventListener("click", window.NexusNav.closeMobileSidebar);
    document.getElementById("sidebar-backdrop").addEventListener("click", window.NexusNav.closeMobileSidebar);

    window.NexusNav.navigateTo("dashboard");
  }

  document.addEventListener("DOMContentLoaded", bootstrap);

  return { renderSettings, switchLanguage, switchTheme };
})();
