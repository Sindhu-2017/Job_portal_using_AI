let RECRUITER = null;

$(async function () {
  await DB.init();
  RECRUITER = Auth.guard("recruiter");
  if (!RECRUITER) return;
  DashLayout.render("trash", RECRUITER);
  renderTrashTable();
});

function renderTrashTable() {
  const trashedJobs = DB.Jobs.byRecruiterTrash(RECRUITER.id);
  
  if (trashedJobs.length === 0) {
    $("#trashTableBody").html("");
    $("#trashEmptyState").html(`
      <div class="empty-state py-5 text-center">
        <i class="bi bi-trash fs-1 text-muted"></i>
        <div class="fw-semibold text-dark mt-2">Trash is empty</div>
        <div class="text-muted" style="font-size:0.88rem;">Deleted jobs will appear here.</div>
      </div>`);
    return;
  }
  
  $("#trashEmptyState").html("");
  $("#trashTableBody").html(trashedJobs.map(j => `
    <tr>
      <td>
        <div class="fw-semibold">${Utils.escapeHtml(j.title)}</div>
        <div class="text-muted" style="font-size:0.78rem;">${Utils.escapeHtml(j.category)}</div>
      </td>
      <td>${Utils.escapeHtml(j.location)}</td>
      <td>${Utils.formatDate(j.updatedDate || j.postedDate)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-success me-1" onclick="restoreJob('${j.id}')"><i class="bi bi-arrow-counterclockwise me-1"></i>Restore</button>
        <button class="btn btn-sm btn-outline-danger" onclick="permanentDelete('${j.id}')"><i class="bi bi-x-circle me-1"></i>Delete Forever</button>
      </td>
    </tr>
  `).join(""));
}

async function restoreJob(jobId) {
  await DB.Jobs.update(jobId, { deleted: false });
  Utils.toast("Job restored successfully.");
  renderTrashTable();
}

async function permanentDelete(jobId) {
  if (confirm("Are you sure you want to permanently delete this job?")) {
    await DB.Jobs.remove(jobId);
    Utils.toast("Job permanently deleted.");
    renderTrashTable();
  }
}