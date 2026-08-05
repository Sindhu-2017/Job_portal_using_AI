/* =========================================================
   js/auth.js
   ========================================================= */

window.Auth = {
  getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem("currentUser"));
    } catch (e) {
      return null;
    }
  },

  guard(requiredRole) {
    const user = this.getCurrentUser();
    if (!user) {
      const isPagesDir = window.location.pathname.includes('/pages/');
      window.location.href = isPagesDir ? "../index.html" : "index.html";
      return null;
    }
    if (requiredRole && user.role !== requiredRole) {
      const isPagesDir = window.location.pathname.includes('/pages/');
      const target = user.role === 'recruiter' ? 'recruiter-dashboard.html' : 'applicant-dashboard.html';
      window.location.href = isPagesDir ? target : `pages/${target}`;
      return null;
    }
    return user;
  },

  redirectIfLoggedIn() {
    const user = this.getCurrentUser();
    if (user) {
      const isPagesDir = window.location.pathname.includes('/pages/');
      const target = user.role === 'recruiter' ? 'recruiter-dashboard.html' : 'applicant-dashboard.html';
      window.location.href = isPagesDir ? target : `pages/${target}`;
    }
  },

  login(email, password, role) {
    const user = DB.Users.findByEmail(email);
    if (!user) {
      return { ok: false, message: "No account found with this email." };
    }
    if (user.password !== password) {
      return { ok: false, message: "Incorrect password." };
    }
    if (role && user.role !== role) {
      return { ok: false, message: `This email is registered as an ${user.role}.` };
    }
    sessionStorage.setItem("currentUser", JSON.stringify(user));
    return { ok: true, user };
  },

  async register(payload) {
    const existing = DB.Users.findByEmail(payload.email);
    if (existing) {
      return { ok: false, message: "An account with this email already exists." };
    }
    const newUser = {
      id: Utils.generateId(payload.role === "recruiter" ? "rec" : "app"),
      createdDate: new Date().toISOString().split("T")[0],
      ...payload
    };
    await DB.Users.add(newUser);
    sessionStorage.setItem("currentUser", JSON.stringify(newUser));
    return { ok: true, user: newUser };
  },

  logout() {
    sessionStorage.removeItem("currentUser");
    const isPagesDir = window.location.pathname.includes('/pages/');
    window.location.href = isPagesDir ? "../index.html" : "index.html";
  }
};