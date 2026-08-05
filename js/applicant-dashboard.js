/* =========================================================
   applicant-dashboard.js
   ========================================================= */

$(async function () {
  await DB.init();
  const user = Auth.guard("applicant");
  if (!user) return;
  DashLayout.render("dashboard", user);

  $("#welcomeName").text(`Welcome back, ${user.name.split(" ")[0]}!`);

  const apps = DB.Applications.byApplicant(user.id);
  renderStats(apps);
  renderRecentApps(apps);
  renderRecommended(user);
});

function renderStats(apps) {
  const shortlisted = apps.filter(a => a.status === "Shortlisted").length;
  const hired = apps.filter(a => a.status === "Hired").length;
  const pending = apps.filter(a => a.status === "Pending").length;

  const cards = [
    { label: "Applications Sent", value: apps.length, icon: "bi-send-fill", color: "var(--color-primary)", bg: "#e8edf7" },
    { label: "Pending Review", value: pending, icon: "bi-hourglass-split", color: "#a06a12", bg: "var(--color-amber-soft)" },
    { label: "Shortlisted", value: shortlisted, icon: "bi-star-fill", color: "#2c4ba0", bg: "#e7ecfb" },
    { label: "Hired", value: hired, icon: "bi-trophy-fill", color: "var(--color-accent-dark)", bg: "var(--color-accent-soft)" }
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
}

function renderRecentApps(apps) {
  const recent = [...apps].sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate)).slice(0, 5);
  if (recent.length === 0) {
    $("#recentAppsList").html(emptyState("bi-file-earmark-text", "No applications yet", "Browse jobs and apply to see them listed here."));
    return;
  }
  $("#recentAppsList").html(recent.map(a => {
    const job = DB.Jobs.findById(a.jobId);
    return `
    <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div>
        <div class="fw-semibold" style="font-size:0.92rem;">${job ? Utils.escapeHtml(job.title) : "Job removed"}</div>
        <div class="text-muted-soft" style="font-size:0.8rem;">${job ? Utils.escapeHtml(job.company) : ""} &middot; Applied ${Utils.formatDate(a.appliedDate)}</div>
      </div>
      <span class="status-badge status-${a.status}">${a.status}</span>
    </div>`;
  }).join(""));
}

function renderRecommended(user) {
  const appliedJobIds = new Set(DB.Applications.byApplicant(user.id).map(a => a.jobId));
  const active = DB.Jobs.all().filter(j => j.status === "Active" && !appliedJobIds.has(j.id));
  const userSkills = (user.skills || []).map(s => s.toLowerCase());

  const scored = active.map(j => {
    let score = (j.skills || []).filter(s => userSkills.includes(s.toLowerCase())).length;
    if (user.preferredCategory && j.category === user.preferredCategory) score += 2;
    if (user.experience && j.experience === user.experience) score += 1;
    if (user.location && j.location && j.location.toLowerCase().includes(user.location.toLowerCase())) score += 1;
    return { job: j, score };
  }).sort((a, b) => b.score - a.score || new Date(b.job.postedDate) - new Date(a.job.postedDate));

  const top = scored.slice(0, 4).map(s => s.job);

  if (top.length === 0) {
    $("#recommendedList").html(emptyState("bi-search", "No jobs to show", "Check back later for new openings."));
    return;
  }
  $("#recommendedList").html(top.map(j => `
    <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div>
        <div class="fw-semibold" style="font-size:0.9rem;">${Utils.escapeHtml(j.title)}</div>
        <div class="text-muted-soft" style="font-size:0.78rem;">${Utils.escapeHtml(j.company)} &middot; ${Utils.escapeHtml(j.location)}</div>
      </div>
      <a href="applicant-browse-jobs.html?job=${j.id}" class="btn btn-sm btn-outline-accent">View</a>
    </div>
  `).join(""));
}

function emptyState(icon, title, sub) {
  return `<div class="empty-state py-4"><i class="bi ${icon}"></i><div class="fw-semibold text-dark">${title}</div><div style="font-size:0.85rem;">${sub}</div></div>`;
}
