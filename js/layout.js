/* =========================================================
   layout.js - renders the sidebar + topbar shared by every
   recruiter/applicant dashboard page, and wires the mobile
   offcanvas toggle + logout button.
   ========================================================= */

const DashLayout = (function () {

  const NAV = {
    recruiter: [
      { href: "recruiter-dashboard.html", icon: "bi-speedometer2", label: "Dashboard", key: "dashboard" },
      { href: "recruiter-jobs.html", icon: "bi-briefcase-fill", label: "Manage Jobs", key: "jobs" },
      { href: "recruiter-applications.html", icon: "bi-people-fill", label: "Applications", key: "applications" },
      { href: "recruiter-trash.html", icon: "bi-trash-fill", label: "Trash", key: "trash" } // Added
    ],
    applicant: [
      { href: "applicant-dashboard.html", icon: "bi-speedometer2", label: "Dashboard", key: "dashboard" },
      { href: "applicant-browse-jobs.html", icon: "bi-search", label: "Browse Jobs", key: "browse" },
      { href: "applicant-applications.html", icon: "bi-file-earmark-text-fill", label: "My Applications", key: "myapps" }
    ]
  };

  function render(activeKey, user) {
    const links = NAV[user.role];
    const sidebarHtml = `
      <div class="brand-mark">
        <i class="bi bi-bootstrap-reboot brand-dot"></i> Job<span class="brand-dot">Bridge</span>
      </div>
      <div class="dash-nav-section-label">Menu</div>
      ${links.map(l => `
        <a href="${l.href}" class="dash-nav-link ${l.key === activeKey ? "active" : ""}">
          <i class="bi ${l.icon}"></i> ${l.label}
        </a>`).join("")}
      <div class="dash-nav-section-label">Account</div>
      <a href="#" id="logoutLink" class="dash-nav-link">
        <i class="bi bi-box-arrow-right"></i> Logout
      </a>
    `;
    const sidebarEl = document.getElementById("dashSidebar");
    if (sidebarEl) sidebarEl.innerHTML = sidebarHtml;

    const pageTitle = (links.find(l => l.key === activeKey) || {}).label || "Dashboard";
    const roleLabel = user.role === "recruiter" ? (user.company || "Recruiter") : "Applicant";
    const topbarHtml = `
      <div class="d-flex align-items-center gap-2">
        <button class="btn btn-outline-primary btn-sm sidebar-toggle-btn" id="sidebarToggleBtn" aria-label="Toggle menu">
          <i class="bi bi-list fs-5"></i>
        </button>
        <h5 class="mb-0 display-font">${pageTitle}</h5>
      </div>
      <div class="d-flex align-items-center gap-2">
        <button class="theme-toggle-btn" type="button" aria-label="Toggle dark mode" title="Toggle dark mode">
          <i class="bi bi-moon-stars-fill"></i>
        </button>
        <div class="text-end d-none d-sm-block">
          <div class="fw-semibold" style="font-size:0.9rem;">${Utils.escapeHtml(user.name)}</div>
          <div class="text-muted-soft" style="font-size:0.76rem;">${Utils.escapeHtml(roleLabel)}</div>
        </div>
        <div class="avatar-circle">${Utils.initials(user.name)}</div>
      </div>
    `;
    const topbarEl = document.getElementById("dashTopbar");
    if (topbarEl) topbarEl.innerHTML = topbarHtml;

    // the topbar (and its theme toggle button) is injected after theme.js
    // has already run its initial icon sync, so refresh it here
    if (window.Theme) Theme.apply(Theme.current());

    // wire logout
    document.getElementById("logoutLink").addEventListener("click", (e) => {
      e.preventDefault();
      Auth.logout();
    });

    // mobile sidebar toggle
    const toggleBtn = document.getElementById("sidebarToggleBtn");
    const sidebar = document.getElementById("dashSidebar");
    let backdrop = document.querySelector(".sidebar-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "sidebar-backdrop";
      document.body.appendChild(backdrop);
    }
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        backdrop.classList.toggle("show");
      });
    }
    backdrop.addEventListener("click", () => {
      sidebar.classList.remove("open");
      backdrop.classList.remove("show");
    });
  }

  return { render };
})();
