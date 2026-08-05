/* =========================================================
   recruiter-applications.js
   ========================================================= */

let RECRUITER = null;
let appDetailModal;
let activeAppId = null;

$(async function () {
  await DB.init();
  RECRUITER = Auth.guard("recruiter");
  if (!RECRUITER) return;
  DashLayout.render("applications", RECRUITER);

  appDetailModal = new bootstrap.Modal(document.getElementById("appDetailModal"));

  populateJobFilter();
  renderAppsTable();

  $("#searchInput").on("input", Utils.debounce(renderAppsTable, 200));
  $("#filterJob, #filterStatus").on("change", renderAppsTable);
  $("#updateStatusBtn").on("click", updateStatus);
});

function populateJobFilter() {
  const jobs = DB.Jobs.byRecruiter(RECRUITER.id);
  $("#filterJob").append(jobs.map(j => `<option value="${j.id}">${Utils.escapeHtml(j.title)}</option>`).join(""));
}

function getFilteredApps() {
  const q = $("#searchInput").val().trim().toLowerCase();
  const jobId = $("#filterJob").val();
  const status = $("#filterStatus").val();
  let apps = DB.Applications.byRecruiter(RECRUITER.id);
  if (q) apps = apps.filter(a => a.applicantName.toLowerCase().includes(q));
  if (jobId) apps = apps.filter(a => a.jobId === jobId);
  if (status) apps = apps.filter(a => a.status === status);
  return apps.sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate));
}

function renderAppsTable() {
  const apps = getFilteredApps();
  if (apps.length === 0) {
    $("#appsTableBody").html("");
    $("#appsEmptyState").html(`
      <div class="empty-state">
        <i class="bi bi-people"></i>
        <div class="fw-semibold text-dark">No applications found</div>
        <div style="font-size:0.88rem;">Try adjusting your search or filters.</div>
      </div>`);
    return;
  }
  $("#appsEmptyState").html("");
  $("#appsTableBody").html(apps.map(a => {
    const job = DB.Jobs.findById(a.jobId);
    return `
    <tr>
      <td>
        <div class="d-flex align-items-center gap-2">
          <div class="avatar-circle" style="width:36px;height:36px;font-size:0.8rem;">${Utils.initials(a.applicantName)}</div>
          <div>
            <div class="fw-semibold">${Utils.escapeHtml(a.applicantName)}</div>
            <div class="text-muted-soft" style="font-size:0.78rem;">${Utils.escapeHtml(a.applicantEmail)}</div>
          </div>
        </div>
      </td>
      <td>${job ? Utils.escapeHtml(job.title) : "<span class='text-muted-soft'>Job removed</span>"}</td>
      <td>${Utils.formatDate(a.appliedDate)}</td>
      <td><span class="status-badge status-${a.status}">${a.status}</span></td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary" onclick="openAppDetail('${a.id}')"><i class="bi bi-eye me-1"></i>View</button>
      </td>
    </tr>`;
  }).join(""));
}

function pipelineHtml(status) {
  const steps = ["Pending", "Shortlisted", "Hired"];
  if (status === "Rejected") {
    return `
      <div class="pipeline-stepper mb-2">
        <div class="p-step done"><div class="p-dot"><i class="bi bi-check"></i></div><div class="p-label">Pending</div></div>
        <div class="p-step rejected"><div class="p-line"></div><div class="p-dot"><i class="bi bi-x"></i></div><div class="p-label">Rejected</div></div>
      </div>`;
  }
  const currentIdx = steps.indexOf(status);
  return `
    <div class="pipeline-stepper mb-2">
      ${steps.map((s, i) => `
        <div class="p-step ${i < currentIdx ? "done" : (i === currentIdx ? "current" : "")}">
          ${i > 0 ? `<div class="p-line"></div>` : ""}
          <div class="p-dot">${i < currentIdx ? '<i class="bi bi-check"></i>' : i + 1}</div>
          <div class="p-label">${s}</div>
        </div>`).join("")}
    </div>`;
}

function openAppDetail(appId) {
  const app = DB.Applications.findById(appId);
  if (!app) return;
  activeAppId = appId;
  const job = DB.Jobs.findById(app.jobId);
  const applicant = DB.Users.findById(app.applicantId);

  $("#appDetailBody").html(`
    ${pipelineHtml(app.status)}
    <hr>
    <div class="row mb-3">
      <div class="col-md-6">
        <h6 class="fw-bold mb-1">${Utils.escapeHtml(app.applicantName)}</h6>
        <div class="text-muted-soft" style="font-size:0.88rem;"><i class="bi bi-envelope me-1"></i>${Utils.escapeHtml(app.applicantEmail)}</div>
        <div class="text-muted-soft" style="font-size:0.88rem;"><i class="bi bi-telephone me-1"></i>${Utils.escapeHtml(app.applicantPhone || "-")}</div>
      </div>
      <div class="col-md-6">
        <div class="text-muted-soft" style="font-size:0.8rem;">Applied for</div>
        <div class="fw-semibold">${job ? Utils.escapeHtml(job.title) : "Job removed"}</div>
        <div class="text-muted-soft" style="font-size:0.8rem;">on ${Utils.formatDate(app.appliedDate)}</div>
      </div>
    </div>
    ${applicant ? `
    <div class="row mb-3">
      <div class="col-md-6">
        <div class="text-muted-soft" style="font-size:0.8rem;">Experience</div>
        <div class="fw-semibold" style="font-size:0.92rem;">${Utils.escapeHtml(applicant.experience || "Not specified")}</div>
      </div>
      <div class="col-md-6">
        <div class="text-muted-soft" style="font-size:0.8rem;">Location</div>
        <div class="fw-semibold" style="font-size:0.92rem;">${Utils.escapeHtml(applicant.location || "Not specified")}</div>
      </div>
    </div>
    ${(applicant.skills && applicant.skills.length) ? `
    <div class="mb-3">
      <div class="text-muted-soft mb-1" style="font-size:0.8rem;">Skills</div>
      ${applicant.skills.map(s => `<span class="job-tag me-1 mb-1 d-inline-block">${Utils.escapeHtml(s)}</span>`).join("")}
    </div>` : ""}
    ${applicant.linkedin ? `
    <div class="mb-3">
      <a href="${Utils.escapeHtml(applicant.linkedin)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary"><i class="bi bi-link-45deg me-1"></i>View LinkedIn / Portfolio</a>
    </div>` : ""}
    ` : ""}
    <h6 class="fw-bold">Cover Letter</h6>
    <p class="text-muted-soft" style="white-space:pre-wrap;">${Utils.escapeHtml(app.coverLetter || "No cover letter provided.")}</p>
    <h6 class="fw-bold">Resume</h6>
    ${app.resumeData
      ? `<a href="${app.resumeData}" download="${Utils.escapeHtml(app.resumeName || "resume.pdf")}" class="btn btn-outline-accent btn-sm"><i class="bi bi-download me-1"></i>${Utils.escapeHtml(app.resumeName || "Download resume")}</a>`
      : `<div class="text-muted-soft" style="font-size:0.88rem;"><i class="bi bi-file-earmark"></i> ${Utils.escapeHtml(app.resumeName || "No resume uploaded")}</div>`}
  `);
  $("#appStatusSelect").val(app.status);
  appDetailModal.show();
}

function updateStatus() {
  if (!activeAppId) return;
  const newStatus = $("#appStatusSelect").val();
  DB.Applications.update(activeAppId, { status: newStatus });
  Utils.toast(`Application marked as ${newStatus}.`);
  appDetailModal.hide();
  renderAppsTable();
}
