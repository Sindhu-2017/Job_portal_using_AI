/* =========================================================
   recruiter-jobs.js
   ========================================================= */

let CURRENT_USER = null;
let jobModalInstance, viewJobModalInstance, deleteJobModalInstance;
let jobPendingDeleteId = null;

$(async function () {
  await DB.init();
  CURRENT_USER = Auth.guard("recruiter");
  if (!CURRENT_USER) return;
  DashLayout.render("jobs", CURRENT_USER);

  jobModalInstance = new bootstrap.Modal(document.getElementById("jobModal"));
  viewJobModalInstance = new bootstrap.Modal(document.getElementById("viewJobModal"));
  deleteJobModalInstance = new bootstrap.Modal(document.getElementById("deleteJobModal"));

  renderJobsTable();

  $("#searchInput").on("input", Utils.debounce(renderJobsTable, 200));
  $("#filterStatus, #filterType").on("change", renderJobsTable);

  $("#openAddJobBtn").on("click", () => openJobModal(null));
  $("#saveJobBtn").on("click", saveJob);
  $("#confirmDeleteJobBtn").on("click", confirmDeleteJob);

  // clear validation state as user edits
  $("#jobForm").on("input change", ".form-control, .form-select", function () {
    if ($(this).hasClass("is-invalid")) Utils.clearFieldState(this);
  });

  // deep link support: recruiter-jobs.html?new=1 opens the add-job modal directly
  const params = new URLSearchParams(window.location.search);
  if (params.get("new") === "1") openJobModal(null);
});

function getFilteredJobs() {
  const q = $("#searchInput").val().trim().toLowerCase();
  const status = $("#filterStatus").val();
  const type = $("#filterType").val();
  let jobs = DB.Jobs.byRecruiter(CURRENT_USER.id);
  if (q) jobs = jobs.filter(j => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q));
  if (status) jobs = jobs.filter(j => j.status === status);
  if (type) jobs = jobs.filter(j => j.type === type);
  return jobs.sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate));
}

function renderJobsTable() {
  const jobs = getFilteredJobs();
  if (jobs.length === 0) {
    $("#jobsTableBody").html("");
    $("#jobsEmptyState").html(`
      <div class="empty-state">
        <i class="bi bi-briefcase"></i>
        <div class="fw-semibold text-dark">No jobs found</div>
        <div style="font-size:0.88rem;">Try changing your search or filters, or post a new job.</div>
      </div>`);
    return;
  }
  $("#jobsEmptyState").html("");
  $("#jobsTableBody").html(jobs.map(j => {
    const count = DB.Applications.byJob(j.id).length;
    return `
    <tr>
      <td>
        <div class="fw-semibold">${Utils.escapeHtml(j.title)}</div>
        <div class="text-muted-soft" style="font-size:0.78rem;">${Utils.escapeHtml(j.category)}</div>
      </td>
      <td>${Utils.escapeHtml(j.location)}</td>
      <td><span class="job-type-badge job-type-${j.type.replace(/\s/g, "")}">${j.type}</span></td>
      <td><span class="badge rounded-pill text-bg-light border">${count}</span></td>
      <td>${Utils.formatDate(j.postedDate)}</td>
      <td><span class="status-badge ${j.status === "Active" ? "status-Hired" : "status-Rejected"}">${j.status}</span></td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-1" title="View" onclick="viewJob('${j.id}')"><i class="bi bi-eye"></i></button>
        <button class="btn btn-sm btn-outline-accent me-1" title="Edit" onclick="openJobModal('${j.id}')"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" title="Delete" onclick="askDeleteJob('${j.id}')"><i class="bi bi-trash"></i></button>
      </td>
    </tr>`;
  }).join(""));
}

function openJobModal(jobId) {
  $("#jobForm")[0].reset();
  $("#jobForm .form-control, #jobForm .form-select").each(function () { Utils.clearFieldState(this); });
  if (jobId) {
    const job = DB.Jobs.findById(jobId);
    $("#jobModalTitle").text("Edit Job");
    $("#jobId").val(job.id);
    $("#jobTitle").val(job.title);
    $("#jobCompany").val(job.company);
    $("#jobLocation").val(job.location);
    $("#jobType").val(job.type);
    $("#jobCategory").val(job.category);
    $("#jobExperience").val(job.experience);
    $("#jobSalaryMin").val(job.salaryMin);
    $("#jobSalaryMax").val(job.salaryMax);
    $("#jobSkills").val((job.skills || []).join(", "));
    $("#jobDescription").val(job.description);
    $("#jobStatus").val(job.status);
  } else {
    $("#jobModalTitle").text("Post a New Job");
    $("#jobId").val("");
    $("#jobCompany").val(CURRENT_USER.company || "");
    $("#jobLocation").val(CURRENT_USER.companyLocation || "");
    if (CURRENT_USER.industry) $("#jobCategory").val(CURRENT_USER.industry);
    $("#jobStatus").val("Active");
  }
  jobModalInstance.show();
}

function saveJob() {
  const fields = {
    title: $("#jobTitle")[0],
    company: $("#jobCompany")[0],
    location: $("#jobLocation")[0],
    type: $("#jobType")[0],
    category: $("#jobCategory")[0],
    experience: $("#jobExperience")[0],
    salaryMin: $("#jobSalaryMin")[0],
    salaryMax: $("#jobSalaryMax")[0],
    skills: $("#jobSkills")[0],
    description: $("#jobDescription")[0]
  };
  let valid = true;

  if (!Utils.Validators.required(fields.title.value) || !Utils.Validators.minLength(fields.title.value, 3)) {
    Utils.setFieldError(fields.title, "Job title must be at least 3 characters."); valid = false;
  } else Utils.setFieldValid(fields.title);

  if (!Utils.Validators.required(fields.company.value)) {
    Utils.setFieldError(fields.company, "Company name is required."); valid = false;
  } else Utils.setFieldValid(fields.company);

  if (!Utils.Validators.required(fields.location.value)) {
    Utils.setFieldError(fields.location, "Location is required."); valid = false;
  } else Utils.setFieldValid(fields.location);

  if (!Utils.Validators.required(fields.type.value)) {
    Utils.setFieldError(fields.type, "Select a job type."); valid = false;
  } else Utils.setFieldValid(fields.type);

  if (!Utils.Validators.required(fields.category.value)) {
    Utils.setFieldError(fields.category, "Select a category."); valid = false;
  } else Utils.setFieldValid(fields.category);

  if (!Utils.Validators.required(fields.experience.value)) {
    Utils.setFieldError(fields.experience, "Select experience level."); valid = false;
  } else Utils.setFieldValid(fields.experience);

  if (!Utils.Validators.positiveNumber(fields.salaryMin.value)) {
    Utils.setFieldError(fields.salaryMin, "Enter a valid minimum salary."); valid = false;
  } else Utils.setFieldValid(fields.salaryMin);

  if (!Utils.Validators.positiveNumber(fields.salaryMax.value)) {
    Utils.setFieldError(fields.salaryMax, "Enter a valid maximum salary."); valid = false;
  } else if (Number(fields.salaryMax.value) < Number(fields.salaryMin.value)) {
    Utils.setFieldError(fields.salaryMax, "Maximum salary must be greater than or equal to minimum."); valid = false;
  } else Utils.setFieldValid(fields.salaryMax);

  if (!Utils.Validators.required(fields.skills.value)) {
    Utils.setFieldError(fields.skills, "List at least one required skill."); valid = false;
  } else Utils.setFieldValid(fields.skills);

  if (!Utils.Validators.required(fields.description.value) || !Utils.Validators.minLength(fields.description.value, 30)) {
    Utils.setFieldError(fields.description, "Description must be at least 30 characters."); valid = false;
  } else Utils.setFieldValid(fields.description);

  if (!valid) {
    Utils.toast("Please fix the highlighted fields.", "danger");
    return;
  }

  const jobId = $("#jobId").val();
  const skillsArr = fields.skills.value.split(",").map(s => s.trim()).filter(Boolean);

  const payload = {
    title: fields.title.value.trim(),
    company: fields.company.value.trim(),
    location: fields.location.value.trim(),
    type: fields.type.value,
    category: fields.category.value,
    experience: fields.experience.value,
    salaryMin: Number(fields.salaryMin.value),
    salaryMax: Number(fields.salaryMax.value),
    skills: skillsArr,
    description: fields.description.value.trim(),
    status: $("#jobStatus").val()
  };

  if (jobId) {
    DB.Jobs.update(jobId, payload);
    Utils.toast("Job updated successfully.");
  } else {
    payload.id = Utils.generateId("job");
    payload.recruiterId = CURRENT_USER.id;
    payload.postedDate = new Date().toISOString().slice(0, 10);
    DB.Jobs.add(payload);
    Utils.toast("Job posted successfully.");
  }

  jobModalInstance.hide();
  renderJobsTable();
}

function viewJob(jobId) {
  const job = DB.Jobs.findById(jobId);
  if (!job) return;
  const appCount = DB.Applications.byJob(job.id).length;
  $("#viewJobBody").html(`
    <div class="d-flex justify-content-between align-items-start mb-2">
      <div>
        <h4 class="fw-bold mb-1">${Utils.escapeHtml(job.title)}</h4>
        <div class="text-muted-soft">${Utils.escapeHtml(job.company)} &middot; ${Utils.escapeHtml(job.location)}</div>
      </div>
      <span class="status-badge ${job.status === "Active" ? "status-Hired" : "status-Rejected"}">${job.status}</span>
    </div>
    <div class="d-flex flex-wrap gap-2 my-3">
      <span class="job-type-badge job-type-${job.type.replace(/\s/g, "")}">${job.type}</span>
      <span class="job-tag">${Utils.escapeHtml(job.category)}</span>
      <span class="job-tag">${Utils.escapeHtml(job.experience)}</span>
      <span class="job-tag">${Utils.formatSalary(job.salaryMin, job.salaryMax)}</span>
      <span class="job-tag"><i class="bi bi-people"></i> ${appCount} applicant${appCount === 1 ? "" : "s"}</span>
    </div>
    <h6 class="fw-bold mt-4">Description</h6>
    <p class="text-muted-soft">${Utils.escapeHtml(job.description)}</p>
    <h6 class="fw-bold mt-3">Required Skills</h6>
    <div class="d-flex flex-wrap gap-2">${(job.skills || []).map(s => `<span class="job-tag">${Utils.escapeHtml(s)}</span>`).join("")}</div>
    <div class="text-muted-soft mt-3" style="font-size:0.8rem;">Posted on ${Utils.formatDate(job.postedDate)}</div>
  `);
  viewJobModalInstance.show();
}

function askDeleteJob(jobId) {
  jobPendingDeleteId = jobId;
  deleteJobModalInstance.show();
}

async function confirmDeleteJob() {
  if (!jobPendingDeleteId) return;
  await DB.Jobs.update(jobPendingDeleteId, { deleted: true });
  jobPendingDeleteId = null;
  deleteJobModalInstance.hide();
  Utils.toast("Job moved to trash.");
  renderJobsTable();
}
