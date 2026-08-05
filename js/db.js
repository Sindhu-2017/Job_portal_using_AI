/* =========================================================
   js/db.js
   ========================================================= */

const API_URL = "http://localhost:3000";

let _cache = {
  users: [],
  jobs: [],
  applications: []
};

async function fetchCollection(collection) {
  try {
    const res = await fetch(`${API_URL}/${collection}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`Error fetching ${collection}:`, err);
    return [];
  }
}

window.DB = {
  async init() {
    _cache.users = (await fetchCollection("users")) || [];
    _cache.jobs = (await fetchCollection("jobs")) || [];
    _cache.applications = (await fetchCollection("applications")) || [];
  },

  Users: {
    all: () => _cache.users,
    findById: id => _cache.users.find(u => u.id === id),
    findByEmail: email => _cache.users.find(u => u.email.toLowerCase() === String(email).toLowerCase()),
    async add(user) {
      _cache.users.push(user);
      await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user)
      });
      return user;
    }
  },

  Jobs: {
    all: () => _cache.jobs.filter(j => !j.deleted),
    allIncludingDeleted: () => _cache.jobs,
    findById: id => _cache.jobs.find(j => j.id === id),
    byRecruiter: recId => _cache.jobs.filter(j => j.recruiterId === recId && !j.deleted),
    byRecruiterTrash: recId => _cache.jobs.filter(j => j.recruiterId === recId && j.deleted),
    async add(job) {
      job.deleted = false;
      _cache.jobs.push(job);
      await fetch(`${API_URL}/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job)
      });
      return job;
    },
    async update(id, data) {
      const idx = _cache.jobs.findIndex(j => j.id === id);
      if (idx !== -1) Object.assign(_cache.jobs[idx], data);
      await fetch(`${API_URL}/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    },
    async remove(id) {
      _cache.jobs = _cache.jobs.filter(j => j.id !== id);
      await fetch(`${API_URL}/jobs/${id}`, { method: "DELETE" });
    }
  },

Applications: {
    all: () => _cache.applications || [],
    findById: id => (_cache.applications || []).find(a => a.id === id),
    byApplicant: applicantId => (_cache.applications || []).filter(a => a.applicantId === applicantId),
    byJob: jobId => (_cache.applications || []).filter(a => a.jobId === jobId),
    byRecruiter(recruiterId) {
      const recJobIds = new Set((_cache.jobs || []).filter(j => j.recruiterId === recruiterId).map(j => j.id));
      return (_cache.applications || []).filter(a => recJobIds.has(a.jobId));
    },
    hasApplied: (jobId, applicantId) => (_cache.applications || []).some(a => a.jobId === jobId && a.applicantId === applicantId),
    async add(app) {
      _cache.applications.push(app);
      try {
        await fetch(`${API_URL}/applications`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(app)
        });
      } catch (err) {
        console.error("Error saving application to server:", err);
      }
      return app;
    },
    async update(id, data) {
      const idx = _cache.applications.findIndex(a => a.id === id);
      if (idx !== -1) Object.assign(_cache.applications[idx], data);
      await fetch(`${API_URL}/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    },
    async remove(id) {
      _cache.applications = _cache.applications.filter(a => a.id !== id);
      await fetch(`${API_URL}/applications/${id}`, { method: "DELETE" });
    }
  }
};
