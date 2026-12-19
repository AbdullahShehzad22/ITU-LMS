let currentUser = null;
let authMode = "login";

let courses = [
  {
    id: "c1",
    code: "CS150",
    name: "Applications of ICT & AI",
    instructor: "Sarfraz Raza",
    description: "Web development, Git version control, databases, and applied AI tools."
  },
  {
    id: "c2",
    code: "CS101",
    name: "Programming Fundamentals",
    instructor: "Dr. Ali Ahmed",
    description: "Core problem-solving, control flow, functions, and file handling in C++."
  }
];

let assignments = [
  {
    id: "a1",
    courseId: "c1",
    title: "Lab 14: ITU LMS Deployment",
    description: "Connect Firebase Auth & Firestore, make 5+ Git commits, and deploy on GitHub Pages.",
    dueDate: "2026-12-26",
    completed: false
  },
  {
    id: "a2",
    courseId: "c2",
    title: "Console Game Project",
    description: "Submit C++ source files with documentation and sample test runs.",
    dueDate: "2026-12-29",
    completed: true
  }
];

// Auth Tabs
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const nameField = document.getElementById("name-field");
const authSubmit = document.getElementById("auth-submit");
const authMessage = document.getElementById("auth-message");

function setAuthMode(mode) {
  authMode = mode;
  tabLogin.classList.toggle("active", mode === "login");
  tabRegister.classList.toggle("active", mode === "register");
  nameField.style.display = mode === "register" ? "block" : "none";
  authSubmit.textContent = mode === "login" ? "Log In" : "Create Account";
  authMessage.textContent = "";
}
tabLogin.addEventListener("click", () => setAuthMode("login"));
tabRegister.addEventListener("click", () => setAuthMode("register"));

document.getElementById("auth-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("auth-email").value.trim();
  const nameInput = document.getElementById("auth-name").value.trim();
  currentUser = {
    name: authMode === "register" && nameInput ? nameInput : email.split("@")[0],
    email
  };
  document.getElementById("user-display").textContent = currentUser.name;
  document.getElementById("auth-view").style.display = "none";
  document.getElementById("app-view").style.display = "flex";
  renderAll();
});

document.getElementById("logout-btn").addEventListener("click", () => {
  currentUser = null;
  document.getElementById("app-view").style.display = "none";
  document.getElementById("auth-view").style.display = "flex";
});

// Navigation
function showPage(pageId) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${pageId}`).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

document.getElementById("back-to-courses").addEventListener("click", () => showPage("courses"));

// Course Form
const courseForm = document.getElementById("course-form");
document.getElementById("toggle-course-form").addEventListener("click", () => {
  courseForm.style.display = courseForm.style.display === "none" ? "grid" : "none";
});
document.getElementById("cancel-course-form").addEventListener("click", () => {
  courseForm.style.display = "none";
  courseForm.reset();
});
courseForm.addEventListener("submit", (e) => {
  e.preventDefault();
  courses.push({
    id: "c" + Date.now(),
    code: document.getElementById("course-code").value.trim().toUpperCase(),
    name: document.getElementById("course-name").value.trim(),
    instructor: document.getElementById("course-instructor").value.trim(),
    description: document.getElementById("course-desc").value.trim()
  });
  courseForm.reset();
  courseForm.style.display = "none";
  renderAll();
});

// Assignment Form
const assignForm = document.getElementById("assignment-form");
document.getElementById("toggle-assignment-form").addEventListener("click", () => {
  assignForm.style.display = assignForm.style.display === "none" ? "grid" : "none";
});
document.getElementById("cancel-assignment-form").addEventListener("click", () => {
  assignForm.style.display = "none";
  assignForm.reset();
});
assignForm.addEventListener("submit", (e) => {
  e.preventDefault();
  assignments.push({
    id: "a" + Date.now(),
    courseId: document.getElementById("assign-course").value,
    title: document.getElementById("assign-title").value.trim(),
    dueDate: document.getElementById("assign-due").value,
    description: document.getElementById("assign-desc").value.trim(),
    completed: false
  });
  assignForm.reset();
  assignForm.style.display = "none";
  renderAll();
});

function toggleComplete(id) {
  const item = assignments.find((a) => a.id === id);
  if (item) item.completed = !item.completed;
  renderAll();
}

function openCourseDetails(courseId) {
  const course = courses.find((c) => c.id === courseId);
  if (!course) return;
  document.getElementById("course-detail-header").innerHTML = `
    <span class="course-code">${course.code}</span>
    <h2 style="margin-top:8px;">${course.name}</h2>
    <p class="muted" style="margin-top:4px;">Instructor: ${course.instructor}</p>
    <p style="margin-top:10px;">${course.description}</p>
  `;
  const related = assignments.filter((a) => a.courseId === courseId);
  document.getElementById("course-detail-assignments").innerHTML = related.length
    ? related.map((a) => `
        <div class="mini-item">
          <div>
            <strong>${a.title}</strong>
            <div class="muted">Due: ${a.dueDate}</div>
          </div>
          <button class="btn ${a.completed ? "ghost" : "primary"} small" onclick="toggleComplete('${a.id}')">
            ${a.completed ? "Completed ✓" : "Mark Complete"}
          </button>
        </div>
      `).join("")
    : `<p class="muted">No assignments yet for this course.</p>`;
  showPage("course-details");
}

function renderAll() {
  // Stats
  document.getElementById("stat-courses").textContent = courses.length;
  document.getElementById("stat-pending").textContent = assignments.filter((a) => !a.completed).length;
  document.getElementById("stat-completed").textContent = assignments.filter((a) => a.completed).length;

  // Dashboard lists
  document.getElementById("dashboard-courses").innerHTML = courses.map((c) => `
    <div class="mini-item">
      <div><strong>${c.code}</strong> — ${c.name}</div>
      <button class="btn ghost small" onclick="openCourseDetails('${c.id}')">Open</button>
    </div>
  `).join("");

  document.getElementById("dashboard-assignments").innerHTML = assignments.map((a) => {
    const c = courses.find((x) => x.id === a.courseId);
    return `
      <div class="mini-item">
        <div>
          <strong>${a.title}</strong>
          <div class="muted">${c ? c.code : ""} · Due ${a.dueDate}</div>
        </div>
        ${a.completed ? `<span class="badge-done">Done</span>` : `<span class="muted">Pending</span>`}
      </div>
    `;
  }).join("");

  // Course grid
  document.getElementById("courses-grid").innerHTML = courses.map((c) => `
    <div class="course-card">
      <span class="course-code">${c.code}</span>
      <h3>${c.name}</h3>
      <p class="muted">Instructor: ${c.instructor}</p>
      <p>${c.description}</p>
      <button class="btn ghost small" style="margin-top:auto;" onclick="openCourseDetails('${c.id}')">View Details</button>
    </div>
  `).join("");

  // Dropdown for new assignment
  document.getElementById("assign-course").innerHTML = courses.map((c) => `
    <option value="${c.id}">${c.code} — ${c.name}</option>
  `).join("");

  // Assignments list
  document.getElementById("assignments-list").innerHTML = assignments.map((a) => {
    const c = courses.find((x) => x.id === a.courseId);
    return `
      <div class="assign-card ${a.completed ? "done" : ""}">
        <div>
          <span class="course-code">${c ? c.code : "Course"}</span>
          <h3 style="margin-top:6px;">${a.title}</h3>
          <p class="muted">${a.description}</p>
          <p class="muted" style="margin-top:4px;">Due: ${a.dueDate}</p>
        </div>
        <button class="btn ${a.completed ? "ghost" : "primary"} small" onclick="toggleComplete('${a.id}')">
          ${a.completed ? "Completed ✓" : "Mark Complete"}
        </button>
      </div>
    `;
  }).join("");
}