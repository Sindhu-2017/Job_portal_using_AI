/* =========================================================
   applicant-applications.js
   ========================================================= */

let APPLICANT_USER = null;
let appDetailModal, withdrawModal;
let pendingWithdrawId = null;

$(async function () {
  await DB.init();
  APPLICANT_USER = Auth.guard("applicant");
  if (!APPLICANT_USER) return;
  DashLayout.render("myapps", APPLICANT_USER);

  appDetailModal = new bootstrap.Modal(document.getElementById("appDetailModal"));
  withdrawModal = new bootstrap.Modal(document.getElementById("withdrawModal"));

  renderApps();

  $("#searchInput").on("input", Utils.debounce(renderApps, 200));
  $("#filterStatus").on("change", renderApps);
  $("#confirmWithdrawBtn").on("click", confirmWithdraw);
});

function getFilteredApps() {
  const q = $("#searchInput").val().trim().toLowerCase();
  const status = $("#filterStatus").val();
  let apps = DB.Applications.byApplicant(APPLICANT_USER.id).map(a => ({ app: a, job: DB.Jobs.findById(a.jobId) }));
  if (q) apps = apps.filter(({ job }) => job && (job.title.toLowerCase().includes(q) || job.company.toLowerCase().includes(q)));
  if (status) apps = apps.filter(({ app }) => app.status === status);
  return apps.sort((a, b) => new Date(b.app.appliedDate) - new Date(a.app.appliedDate));
}

function renderApps() {
  const rows = getFilteredApps();
  if (rows.length === 0) {
    $("#appsList").html("");
    $("#appsEmptyState").html(`
      <div class="empty-state">
        <i class="bi bi-file-earmark-text"></i>
        <div class="fw-semibold text-dark">No applications found</div>
        <div style="font-size:0.88rem;">Browse open jobs and apply to start tracking them here.</div>
        <a href="applicant-browse-jobs.html" class="btn btn-accent btn-sm mt-3">Browse Jobs</a>
      </div>`);
    return;
  }
  $("#appsEmptyState").html("");
  $("#appsList").html(rows.map(({ app, job }) => `
    <div class="col-md-6">
      <div class="card p-3 h-100">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div class="fw-bold">${job ? Utils.escapeHtml(job.title) : "Job no longer available"}</div>
            <div class="text-muted-soft" style="font-size:0.85rem;">${job ? Utils.escapeHtml(job.company) + " · " + Utils.escapeHtml(job.location) : ""}</div>
          </div>
          <span class="status-badge status-${app.status}">${app.status}</span>
        </div>
        <div class="text-muted-soft mb-3" style="font-size:0.8rem;">Applied on ${Utils.formatDate(app.appliedDate)}</div>
        <div class="mt-auto d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm flex-fill" onclick="openAppDetail('${app.id}')">View Status</button>
          <button class="btn btn-outline-danger btn-sm flex-fill" ${["Hired","Rejected"].includes(app.status) ? "disabled title='Cannot withdraw a finalized application'" : ""} onclick="askWithdraw('${app.id}')">Withdraw</button>
        </div>
      </div>
    </div>
  `).join(""));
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
  const job = DB.Jobs.findById(app.jobId);
  const statusMsg = {
    Pending: "Your application has been received and is awaiting review.",
    Shortlisted: "Good news — you've been shortlisted for this role!",
    Hired: "Congratulations! You've been selected for this role.",
    Rejected: "The recruiter has decided not to move forward this time."
  }[app.status];

  $("#appDetailBody").html(`
    ${pipelineHtml(app.status)}
    <div class="alert ${app.status === "Rejected" ? "alert-danger" : (app.status === "Hired" ? "alert-success" : "alert-light border")} mt-3">${statusMsg}</div>
    <hr>
    <h6 class="fw-bold mb-1">${job ? Utils.escapeHtml(job.title) : "Job no longer available"}</h6>
    <div class="text-muted-soft mb-3">${job ? Utils.escapeHtml(job.company) + " · " + Utils.escapeHtml(job.location) : ""}</div>
    <h6 class="fw-bold">Your Cover Letter</h6>
    <p class="text-muted-soft" style="white-space:pre-wrap;">${Utils.escapeHtml(app.coverLetter || "-")}</p>
    <div class="text-muted-soft" style="font-size:0.8rem;">Applied on ${Utils.formatDate(app.appliedDate)}</div>
  `);
  appDetailModal.show();
}

function askWithdraw(appId) {
  pendingWithdrawId = appId;
  withdrawModal.show();
}

function confirmWithdraw() {
  if (!pendingWithdrawId) return;
  DB.Applications.remove(pendingWithdrawId);
  pendingWithdrawId = null;
  withdrawModal.hide();
  Utils.toast("Application withdrawn.");
  renderApps();
}
