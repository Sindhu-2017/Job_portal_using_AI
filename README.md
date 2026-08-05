# JobBridge — Online Job Portal

A fully responsive, client-side Online Job Portal built with **HTML, CSS, Bootstrap 5, JavaScript, jQuery and JSON**. There is **no backend or database** — all data is stored and managed as JSON.

---

## ✨ Features

- **Two dashboards**: Recruiter and Applicant, each with its own sidebar navigation
- **Jobs**: Add / Edit / Delete / View job listings (recruiter)
- **Applications**: Apply to jobs, track status, withdraw (applicant); review & update status (recruiter)
- **Search & filters**: keyword search + filters by location, job type, category, experience, status
- **Full form validation** on every form (login, register, post job, apply) with inline Bootstrap error states
- **Simple dashboards** with stat cards, recent activity, and (for applicants) recommended jobs based on skill overlap
- **Resume upload** (PDF, max 1MB) stored as base64 inside the JSON application record
- **Fully responsive** — collapsible sidebar/offcanvas on mobile, responsive grid everywhere
- **JSON data storage** — see "How data storage works" below

---

## 📁 Project Structure

```
job-portal/
├── index.html                     # Landing page + Login/Register modal
├── css/
│   └── style.css                  # All custom styling (design tokens + components)
├── js/
│   ├── utils.js                   # Validators, formatters, toast notifications
│   ├── db.js                      # JSON data-access layer (the "database")
│   ├── auth.js                    # Register / login / logout / route guards
│   ├── layout.js                  # Shared sidebar + topbar renderer for dashboards
│   ├── landing.js                 # index.html page logic
│   ├── recruiter-dashboard.js
│   ├── recruiter-jobs.js
│   ├── recruiter-applications.js
│   ├── applicant-dashboard.js
│   ├── applicant-browse.js
│   └── applicant-applications.js
├── data/
│   ├── jobs.json                  # Seed data — job listings
│   ├── users.json                 # Seed data — recruiters & applicants
│   └── applications.json          # Seed data — applications
└── pages/
    ├── recruiter-dashboard.html
    ├── recruiter-jobs.html
    ├── recruiter-applications.html
    ├── applicant-dashboard.html
    ├── applicant-browse-jobs.html
    └── applicant-applications.html
```

---

## 🚀 How to run

Because the app loads its seed data with `fetch()`, most browsers require it to be served over `http://` rather than opened directly as a `file://` path (this is a standard browser security restriction, not specific to this app). Two easy options:

**Option A — VS Code Live Server**
1. Open the `job-portal` folder in VS Code.
2. Install the "Live Server" extension.
3. Right-click `index.html` → "Open with Live Server".

**Option B — Any local static server**
```bash
cd job-portal
python3 -m http.server 8080
# then open http://localhost:8080 in your browser
```

> Note: the app also ships with an in-memory fallback copy of the seed data, so if you simply double-click `index.html` and your browser blocks the `fetch()` call, the app will still boot correctly using that fallback — you won't see a broken page either way.

---

## 🔑 Demo credentials

| Role      | Email                          | Password         |
|-----------|---------------------------------|-------------------|
| Recruiter | ananya@nimbussoft.com           | Recruiter@123     |
| Recruiter | karthik@vertexcloud.com         | Recruiter@123     |
| Applicant | rahul@example.com               | Applicant@123     |
| Applicant | sneha@example.com               | Applicant@123     |

Or click **Sign Up** to create your own recruiter or applicant account.

---

## 🗄 How data storage works (important — please read)

The brief requires **JSON files only, no backend or database**. Since this is a static, client-only site, there is no server process that can write back to the `.json` files on disk from the browser — that would require a backend. To honor the "JSON only" requirement while still letting Add/Edit/Delete actually persist between page loads and browser sessions, the app works like this:

1. On first visit, `js/db.js` **fetches the seed `.json` files** from the `/data` folder (`jobs.json`, `users.json`, `applications.json`).
2. That JSON is stored as-is (via `JSON.stringify` / `JSON.parse`) in the browser's `localStorage`, which simply acts as the persistence layer for the JSON documents — think of it as the "disk" the JSON is read from and written to.
3. Every Add / Edit / Delete operation in `db.js` reads the JSON array, modifies it in plain JavaScript, and writes the JSON straight back. **No database engine, ORM, or server API is involved anywhere.**
4. Data therefore persists across page reloads and browser restarts (on the same browser/device), exactly like a real JSON-backed app would — the only difference from a server-backed version is *where* the JSON physically lives.

If you'd like to reset the app back to the original seed data at any time, open the browser console on any page and run:
```js
DB.resetToSeed();
location.reload();
```

---

## ✅ Validation implemented

- **Login**: required email format, required password, role/email mismatch detection
- **Register**: required name, valid email (with duplicate check), valid 10-digit Indian mobile number, password strength (6+ chars, letters + numbers), password confirmation match, conditional company field for recruiters
- **Post/Edit Job**: required title (min 3 chars), company, location, type, category, experience; salary must be a positive number and max ≥ min; skills required; description min 30 characters
- **Apply for Job**: required name, valid phone, valid email, cover letter min 30 characters, resume required and restricted to PDF ≤ 1MB
- All forms give inline Bootstrap `is-invalid` / `is-valid` feedback and a toast summary on failed submit

---

## 📱 Responsive design

- Bootstrap 5 grid throughout (`col-*`, `row`, breakpoints)
- Sidebar collapses into an off-canvas drawer with a hamburger toggle below the `lg` breakpoint
- Job cards, stat cards, and tables all reflow for mobile
- Modals scroll internally on small screens (`modal-dialog-scrollable`)

---

## 🛠 Tech stack

- HTML5, CSS3 (custom design system in `css/style.css`)
- Bootstrap 5.3 (via CDN) for layout/components
- Bootstrap Icons (via CDN)
- Vanilla JavaScript (ES6+) for all app logic
- jQuery 3.7 for DOM/event convenience
- JSON for all data (seed files + localStorage persistence, see above)
- Google Fonts: Sora (headings) + Inter (body)

No frameworks (React/Angular/Vue), no build step, no backend, no database — open it and it runs.
