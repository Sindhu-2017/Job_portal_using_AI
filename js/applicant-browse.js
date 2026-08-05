/* =========================================================
   applicant-browse.js
   ========================================================= */

let APPLICANT = null;
let jobDetailModal, applyModal;
let resumeBase64 = "";
let resumeFileName = "";

$(async function () {
  await DB.init();
  APPLICANT = Auth.guard("applicant");
  if (!APPLICANT) return;
  DashLayout.render("browse", APPLICANT);

  jobDetailModal = new bootstrap.Modal(document.getElementById("jobDetailModal"));
  applyModal = new bootstrap.Modal(document.getElementById("applyModal"));

  populateFilters();
  applyProfileDefaults();
  renderJobsGrid();

  $("#searchInput").on("input", Utils.debounce(renderJobsGrid, 200));
  $("#filterLocation, #filterType, #filterCategory, #filterExperience").on("change", renderJobsGrid);
  $("#submitApplyBtn").on("click", submitApplication);
  $("#applyResume").on("change", handleResumeSelect);

  $("#applyForm").on("input change", ".form-control", function () {
    if ($(this).hasClass("is-invalid")) Utils.clearFieldState(this);
  });

  // deep link: ?job=job-1001 opens the detail modal directly
  const params = new URLSearchParams(window.location.search);
  const jobParam = params.get("job");
  if (jobParam) viewJobDetail(jobParam);
});

function populateFilters() {
  const jobs = DB.Jobs.all().filter(j => j.status === "Active");
  const locations = [...new Set(jobs.map(j => j.location))].sort();
  const categories = [...new Set(jobs.map(j => j.category))].sort();
  const experiences = [...new Set(jobs.map(j => j.experience))];

  $("#filterLocation").append(locations.map(l => `<option value="${Utils.escapeHtml(l)}">${Utils.escapeHtml(l)}</option>`).join(""));
  $("#filterCategory").append(categories.map(c => `<option value="${Utils.escapeHtml(c)}">${Utils.escapeHtml(c)}</option>`).join(""));
  $("#filterExperience").append(experiences.map(e => `<option value="${Utils.escapeHtml(e)}">${Utils.escapeHtml(e)}</option>`).join(""));
}

// Pre-select filters from the applicant's saved profile (set at sign-up),
// so their first view of this page is already narrowed to relevant roles.
function applyProfileDefaults() {
  if (APPLICANT.preferredCategory && $(`#filterCategory option[value="${APPLICANT.preferredCategory}"]`).length) {
    $("#filterCategory").val(APPLICANT.preferredCategory);
  }
  if (APPLICANT.experience && $(`#filterExperience option[value="${APPLICANT.experience}"]`).length) {
    $("#filterExperience").val(APPLICANT.experience);
  }
}

function getFilteredJobs() {
  const q = $("#searchInput").val().trim().toLowerCase();
  const location = $("#filterLocation").val();
  const type = $("#filterType").val();
  const category = $("#filterCategory").val();
  const experience = $("#filterExperience").val();

  let jobs = DB.Jobs.all().filter(j => j.status === "Active");
  if (q) {
    jobs = jobs.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      (j.skills || []).some(s => s.toLowerCase().includes(q))
    );
  }
  if (location) jobs = jobs.filter(j => j.location === location);
  if (type) jobs = jobs.filter(j => j.type === type);
  if (category) jobs = jobs.filter(j => j.category === category);
  if (experience) jobs = jobs.filter(j => j.experience === experience);

  return jobs.sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate));
}

function renderJobsGrid() {
  const jobs = getFilteredJobs();
  $("#resultsCount").text(`${jobs.length} job${jobs.length === 1 ? "" : "s"} found`);

  if (jobs.length === 0) {
    $("#jobsGrid").html("");
    $("#jobsEmptyState").html(`
      <div class="empty-state">
        <i class="bi bi-search"></i>
        <div class="fw-semibold text-dark">No jobs match your search</div>
        <div style="font-size:0.88rem;">Try broadening your filters or search term.</div>
      </div>`);
    return;
  }
  $("#jobsEmptyState").html("");
  $("#jobsGrid").html(jobs.map(j => {
    const applied = DB.Applications.hasApplied(j.id, APPLICANT.id);
    return `
    <div class="col-md-6 col-xl-4">
      <div class="card job-card p-3 h-100 d-flex flex-column">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <span class="job-type-badge job-type-${j.type.replace(/\s/g, "")}">${j.type}</span>
          ${applied ? '<span class="status-badge status-Shortlisted">Applied</span>' : ""}
        </div>
        <div class="job-title mb-1">${Utils.escapeHtml(j.title)}</div>
        <div class="company-name mb-2"><i class="bi bi-building me-1"></i>${Utils.escapeHtml(j.company)}</div>
        <div class="text-muted-soft mb-2" style="font-size:0.85rem;"><i class="bi bi-geo-alt me-1"></i>${Utils.escapeHtml(j.location)} &middot; <i class="bi bi-cash-coin me-1"></i>${Utils.formatSalary(j.salaryMin, j.salaryMax)}</div>
        <div class="d-flex flex-wrap gap-1 mb-3">
          ${(j.skills || []).slice(0, 3).map(s => `<span class="job-tag">${Utils.escapeHtml(s)}</span>`).join("")}
        </div>
        <div class="mt-auto d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm flex-fill" onclick="viewJobDetail('${j.id}')">View Details</button>
          ${applied
            ? `<button class="btn btn-sm flex-fill" disabled>Applied</button>`
            : `<button class="btn btn-accent btn-sm flex-fill" onclick="openApplyModal('${j.id}')">Apply Now</button>`}
        </div>
      </div>
    </div>`;
  }).join(""));
}

function viewJobDetail(jobId) {
  const job = DB.Jobs.findById(jobId);
  if (!job) return;
  const applied = DB.Applications.hasApplied(job.id, APPLICANT.id);
  $("#jobDetailBody").html(`
    <div class="d-flex justify-content-between align-items-start mb-2">
      <div>
        <h4 class="fw-bold mb-1">${Utils.escapeHtml(job.title)}</h4>
        <div class="text-muted-soft">${Utils.escapeHtml(job.company)} &middot; ${Utils.escapeHtml(job.location)}</div>
      </div>
      <span class="job-type-badge job-type-${job.type.replace(/\s/g, "")}">${job.type}</span>
    </div>
    <div class="d-flex flex-wrap gap-2 my-3">
      <span class="job-tag">${Utils.escapeHtml(job.category)}</span>
      <span class="job-tag">${Utils.escapeHtml(job.experience)}</span>
      <span class="job-tag">${Utils.formatSalary(job.salaryMin, job.salaryMax)}</span>
    </div>
    <h6 class="fw-bold mt-4">Description</h6>
    <p class="text-muted-soft">${Utils.escapeHtml(job.description)}</p>
    <h6 class="fw-bold mt-3">Required Skills</h6>
    <div class="d-flex flex-wrap gap-2 mb-3">${(job.skills || []).map(s => `<span class="job-tag">${Utils.escapeHtml(s)}</span>`).join("")}</div>
    <div class="text-muted-soft mb-3" style="font-size:0.8rem;">Posted ${Utils.timeAgo(job.postedDate)}</div>
    ${applied
      ? `<button class="btn w-100" disabled>You've already applied to this job</button>`
      : `<button class="btn btn-accent w-100" onclick="bootstrap.Modal.getInstance(document.getElementById('jobDetailModal')).hide(); openApplyModal('${job.id}')">Apply Now</button>`}
  `);
  jobDetailModal.show();
}

function openApplyModal(jobId) {
  const job = DB.Jobs.findById(jobId);
  if (!job) return;
  if (DB.Applications.hasApplied(jobId, APPLICANT.id)) {
    Utils.toast("You have already applied to this job.", "danger");
    return;
  }
  $("#applyForm")[0].reset();
  $("#applyForm .form-control").each(function () { Utils.clearFieldState(this); });
  resumeBase64 = "";
  resumeFileName = "";
  $("#applyJobTitle").text(job.title);
  $("#applyJobId").val(job.id);
  $("#applyName").val(APPLICANT.name);
  $("#applyEmail").val(APPLICANT.email);
  const fullUser = DB.Users.findById(APPLICANT.id);
  $("#applyPhone").val(fullUser ? fullUser.phone : "");
  applyModal.show();
}

function handleResumeSelect(e) {
  const file = e.target.files[0];
  const input = e.target;
  if (!file) { resumeBase64 = ""; resumeFileName = ""; return; }

  if (file.type !== "application/pdf") {
    Utils.setFieldError(input, "Only PDF files are allowed.");
    input.value = "";
    resumeBase64 = ""; resumeFileName = "";
    return;
  }
  if (file.size > 1024 * 1024) {
    Utils.setFieldError(input, "File must be smaller than 1MB.");
    input.value = "";
    resumeBase64 = ""; resumeFileName = "";
    return;
  }
  Utils.setFieldValid(input);
  resumeFileName = file.name;
  const reader = new FileReader();
  reader.onload = (ev) => { resumeBase64 = ev.target.result; };
  reader.readAsDataURL(file);
}

function submitApplication() {
  const name = $("#applyName")[0];
  const phone = $("#applyPhone")[0];
  const email = $("#applyEmail")[0];
  const cover = $("#applyCoverLetter")[0];
  const resumeInput = $("#applyResume")[0];
  let valid = true;

  if (!Utils.Validators.required(name.value) || !Utils.Validators.minLength(name.value, 2)) {
    Utils.setFieldError(name, "Enter your full name."); valid = false;
  } else Utils.setFieldValid(name);

  if (!Utils.Validators.required(phone.value) || !Utils.Validators.phone(phone.value)) {
    Utils.setFieldError(phone, "Enter a valid 10-digit mobile number."); valid = false;
  } else Utils.setFieldValid(phone);

  if (!Utils.Validators.required(email.value) || !Utils.Validators.email(email.value)) {
    Utils.setFieldError(email, "Enter a valid email address."); valid = false;
  } else Utils.setFieldValid(email);

  if (!Utils.Validators.required(cover.value) || !Utils.Validators.minLength(cover.value, 30)) {
    Utils.setFieldError(cover, "Cover letter must be at least 30 characters."); valid = false;
  } else Utils.setFieldValid(cover);

  if (!resumeFileName && resumeInput.files.length === 0) {
    Utils.setFieldError(resumeInput, "Please attach your resume (PDF).");
    valid = false;
  }

  if (!valid) {
    Utils.toast("Please fix the highlighted fields.", "danger");
    return;
  }

  const jobId = $("#applyJobId").val();
  if (DB.Applications.hasApplied(jobId, APPLICANT.id)) {
    Utils.toast("You have already applied to this job.", "danger");
    applyModal.hide();
    renderJobsGrid();
    return;
  }

const application = {
    id: Utils.generateId("appl"),
    jobId,
    applicantId: APPLICANT.id,
    applicantName: name.value.trim(),
    applicantEmail: email.value.trim(),
    applicantPhone: phone.value.trim(),
    coverLetter: cover.value.trim(),
    resumeName: resumeFileName || "",
    resumeData: "", // <-- KEEP THIS EMPTY OR OMIT IT SO JSON SERVER DOES NOT CRASH
    appliedDate: new Date().toISOString().slice(0, 10),
    status: "Pending"
  };
  DB.Applications.add(application);
  Utils.toast("Application submitted successfully!");
  applyModal.hide();
  renderJobsGrid();
}
