/* =========================================================
   landing.js - index.html page logic
   ========================================================= */

$(async function () {
  await DB.init();
  Auth.redirectIfLoggedIn();
  renderHeroStats();
  wireAuthModal();
});

function renderHeroStats() {
  const jobs = DB.Jobs.all().filter(j => j.status === "Active");
  const companies = new Set(DB.Jobs.all().map(j => j.company));
  const applicants = DB.Users.all().filter(u => u.role === "applicant");
  $("#statJobs").text(jobs.length);
  $("#statCompanies").text(companies.size);
  $("#statApplicants").text(applicants.length);
}

function wireAuthModal() {
  let currentMode = "login";
  let currentRole = "applicant";

  function setMode(mode) {
    currentMode = mode;
    $("#tabLoginBtn").toggleClass("active", mode === "login");
    $("#tabRegisterBtn").toggleClass("active", mode === "register");
    $("#loginForm").toggleClass("d-none", mode !== "login");
    $("#registerForm").toggleClass("d-none", mode !== "register");
    $("#loginAlert, #registerAlert").addClass("d-none");
  }

  function setRole(role) {
    currentRole = role;
    $("#roleToggle button").removeClass("active");
    $(`#roleToggle button[data-role="${role}"]`).addClass("active");
    $("#regCompanyWrap").toggleClass("d-none", role !== "recruiter");
    $("#regRecruiterExtra").toggleClass("d-none", role !== "recruiter");
    $("#regApplicantExtra").toggleClass("d-none", role !== "applicant");
  }

  // Open modal with requested mode/role via trigger buttons
  document.querySelectorAll('[data-bs-target="#authModal"]').forEach(btn => {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.mode || "login");
      setRole(btn.dataset.role || "applicant");
      clearFormStates();
    });
  });

  $("#tabLoginBtn").on("click", () => setMode("login"));
  $("#tabRegisterBtn").on("click", () => setMode("register"));
  $("#roleToggle button").on("click", function () { setRole($(this).data("role")); });

  function clearFormStates() {
    $("#loginForm, #registerForm").find(".form-control").each(function () { Utils.clearFieldState(this); });
    $("#loginAlert, #registerAlert").addClass("d-none").text("");
  }

  // ---------------- LOGIN ----------------
  $("#loginForm").on("submit", function (e) {
    e.preventDefault();
    let valid = true;
    const email = $("#loginEmail")[0];
    const password = $("#loginPassword")[0];

    if (!Utils.Validators.required(email.value) || !Utils.Validators.email(email.value)) {
      Utils.setFieldError(email, "Enter a valid email address.");
      valid = false;
    } else Utils.setFieldValid(email);

    if (!Utils.Validators.required(password.value)) {
      Utils.setFieldError(password, "Password is required.");
      valid = false;
    } else Utils.setFieldValid(password);

    if (!valid) return;

    const result = Auth.login(email.value.trim(), password.value);
    if (!result.ok) {
      $("#loginAlert").removeClass("d-none").text(result.message);
      return;
    }
    Utils.toast(`Welcome back, ${result.user.name}!`);
    setTimeout(() => {
      window.location.href = "pages/" + (result.user.role === "recruiter" ? "recruiter-dashboard.html" : "applicant-dashboard.html");
    }, 400);
  });

  // ---------------- REGISTER ----------------
  $("#registerForm").on("submit", async function (e) {
    e.preventDefault();
    let valid = true;
    const name = $("#regName")[0];
    const company = $("#regCompany")[0];
    const email = $("#regEmail")[0];
    const phone = $("#regPhone")[0];
    const pass = $("#regPassword")[0];
    const confirm = $("#regConfirmPassword")[0];
    const experience = $("#regExperience")[0];
    const location = $("#regLocation")[0];
    const companyLocation = $("#regCompanyLocation")[0];
    const terms = $("#regTerms")[0];

    if (!Utils.Validators.required(name.value) || !Utils.Validators.minLength(name.value, 2)) {
      Utils.setFieldError(name, "Enter your full name (min 2 characters).");
      valid = false;
    } else Utils.setFieldValid(name);

    if (currentRole === "recruiter") {
      if (!Utils.Validators.required(company.value)) {
        Utils.setFieldError(company, "Company name is required.");
        valid = false;
      } else Utils.setFieldValid(company);
    }

    if (!Utils.Validators.required(email.value) || !Utils.Validators.email(email.value)) {
      Utils.setFieldError(email, "Enter a valid email address.");
      valid = false;
    } else Utils.setFieldValid(email);

    if (!Utils.Validators.required(phone.value) || !Utils.Validators.phone(phone.value)) {
      Utils.setFieldError(phone, "Enter a valid 10-digit mobile number starting 6-9.");
      valid = false;
    } else Utils.setFieldValid(phone);

    if (!Utils.Validators.password(pass.value)) {
      Utils.setFieldError(pass, "Min 6 characters, with at least 1 letter and 1 number.");
      valid = false;
    } else Utils.setFieldValid(pass);

    if (confirm.value !== pass.value || !Utils.Validators.required(confirm.value)) {
      Utils.setFieldError(confirm, "Passwords do not match.");
      valid = false;
    } else Utils.setFieldValid(confirm);

    if (currentRole === "applicant") {
      if (!Utils.Validators.required(experience.value)) {
        Utils.setFieldError(experience, "Select your experience level.");
        valid = false;
      } else Utils.setFieldValid(experience);
    }

    if (!terms.checked) {
      $(terms).addClass("is-invalid");
      valid = false;
    } else {
      $(terms).removeClass("is-invalid");
    }

    if (!valid) return;

    const payload = {
      role: currentRole,
      name: name.value.trim(),
      email: email.value.trim(),
      phone: phone.value.trim(),
      password: pass.value,
      agreedToTerms: true
    };

    if (currentRole === "recruiter") {
      payload.company = company.value.trim();
      payload.companyLocation = companyLocation.value.trim();
    } else {
      payload.skills = []; // Added back to prevent recommendation failures on the dashboard
      payload.experience = experience.value;
      payload.preferredCategory = $("#regPreferredCategory").val();
      payload.location = location.value.trim();
    }

    const result = await Auth.register(payload);
    if (!result.ok) {
      $("#registerAlert").removeClass("d-none").text(result.message);
      return;
    }
    Utils.toast(`Account created. Welcome, ${result.user.name}!`);
    setTimeout(() => {
      window.location.href = "pages/" + (result.user.role === "recruiter" ? "recruiter-dashboard.html" : "applicant-dashboard.html");
    }, 400);
  });

  // live-clear invalid state as user types
  $("#loginForm, #registerForm").on("input change", ".form-control, .form-select", function () {
    if ($(this).hasClass("is-invalid")) Utils.clearFieldState(this);
  });
  $("#regTerms").on("change", function () {
    if (this.checked) $(this).removeClass("is-invalid");
  });
}