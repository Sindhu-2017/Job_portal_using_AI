/* =========================================================
   recruiter-dashboard.js
   ========================================================= */

$(async function () {
  await DB.init();
  const user = Auth.guard("recruiter");
  if (!user) return;
  DashLayout.render("dashboard", user);

  $("#welcomeName").text(`Welcome back, ${user.name.split(" ")[0]}!`);

  const jobs = DB.Jobs.byRecruiter(user.id);
  const apps = DB.Applications.byRecruiter(user.id);

  renderStats(jobs, apps);
  renderRecentJobs(jobs);
  renderRecentApps(apps);
});

function renderStats(jobs, apps) {
  const activeJobs = jobs.filter(j => j.status === "Active").length;
  const pending = apps.filter(a => a.status === "Pending").length;
  const hired = apps.filter(a => a.status === "Hired").length;

  const cards = [
    { label: "Total Jobs Posted", value: jobs.length, icon: "bi-briefcase-fill", color: "var(--color-primary)", bg: "#e8edf7" },
    { label: "Active Listings", value: activeJobs, icon: "bi-broadcast", color: "var(--color-accent-dark)", bg: "var(--color-accent-soft)" },
    { label: "Total Applications", value: apps.length, icon: "bi-people-fill", color: "#2c4ba0", bg: "#e7ecfb" },
    { label: "Pending Review", value: pending, icon: "bi-hourglass-split", color: "#a06a12", bg: "var(--color-amber-soft)" }
  ];

  $("#statCards").html(cards.map(c => `
    <div class="col-6 col-lg-3">
      <div class="stat-card d-flex align-items-center gap-3">
        <div class="stat-icon" style="background:${c.bg}; color:${c.color};"><i class="bi ${c.icon}"></i></div>
        <div>
          <div class="stat-num">${c.value}</div>
          <div class="stat-lbl">${c.label}</div>
        </div>
      </div>
    </div>
  `).join(""));

  if (hired >= 0) { /* reserved for future use */ }
}

function renderRecentJobs(jobs) {
  const recent = [...jobs].sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate)).slice(0, 5);
  if (recent.length === 0) {
    $("#recentJobsList").html(emptyState("bi-briefcase", "No jobs posted yet", "Post your first job to start receiving applications."));
    return;
  }
  $("#recentJobsList").html(recent.map(j => `
    <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div>
        <div class="fw-semibold" style="font-size:0.92rem;">${Utils.escapeHtml(j.title)}</div>
        <div class="text-muted-soft" style="font-size:0.8rem;">${Utils.escapeHtml(j.location)} &middot; ${Utils.formatDate(j.postedDate)}</div>
      </div>
      <span class="job-type-badge job-type-${j.type.replace(/\s/g, "")}">${j.status}</span>
    </div>
  `).join(""));
}

function renderRecentApps(apps) {
  const recent = [...apps].sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate)).slice(0, 5);
  if (recent.length === 0) {
    $("#recentAppsList").html(emptyState("bi-inbox", "No applications yet", "Applications will appear here once candidates apply."));
    return;
  }
  $("#recentAppsList").html(recent.map(a => {
    const job = DB.Jobs.findById(a.jobId);
    return `
    <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div class="d-flex align-items-center gap-2">
        <div class="avatar-circle" style="width:34px;height:34px;font-size:0.8rem;">${Utils.initials(a.applicantName)}</div>
        <div>
          <div class="fw-semibold" style="font-size:0.9rem;">${Utils.escapeHtml(a.applicantName)}</div>
          <div class="text-muted-soft" style="font-size:0.78rem;">${job ? Utils.escapeHtml(job.title) : "—"}</div>
        </div>
      </div>
      <span class="status-badge status-${a.status}">${a.status}</span>
    </div>`;
  }).join(""));
}

function emptyState(icon, title, sub) {
  return `<div class="empty-state py-4"><i class="bi ${icon}"></i><div class="fw-semibold text-dark">${title}</div><div style="font-size:0.85rem;">${sub}</div></div>`;
}
