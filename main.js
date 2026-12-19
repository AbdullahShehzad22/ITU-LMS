import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Your Firebase project config (already inserted from your screenshot)
const firebaseConfig = {
  apiKey: "AIzaSyCkWyJKdy3nX00Q6iPUlN-V9ELVVeNRzRY",
  authDomain: "itu-lms-lab14.firebaseapp.com",
  projectId: "itu-lms-lab14",
  storageBucket: "itu-lms-lab14.firebasestorage.app",
  messagingSenderId: "860719077091",
  appId: "1:860719077091:web:6ea8cfc224494d8bfa17d6",
  measurementId: "G-PRBC59BBSP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// App state (loaded from Firestore)
let currentUser = null;
let authMode = "login";
let courses = [];
let assignments = [];
let completedIds = new Set();
let selectedCourseId = null;
let courseSearchQuery = "";
document.getElementById("course-search")?.addEventListener("input", (e) => {
  courseSearchQuery = e.target.value.trim().toLowerCase();
  renderAll();
});

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getFriendlyAuthError(err) {
  switch (err.code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Switch to Log In.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in isn't enabled in Firebase Authentication yet.";
    case "auth/invalid-api-key":
      return "Invalid API key. Double-check firebaseConfig in main.js.";
    default:
      return err.message || "Authentication failed. Please try again.";
  }
}

// Auth UI
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const nameField = document.getElementById("name-field");
const authSubmit = document.getElementById("auth-submit");
const authMessage = document.getElementById("auth-message");
const authForm = document.getElementById("auth-form");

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

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  const nameInput = document.getElementById("auth-name").value.trim();

  authMessage.textContent = "";
  authSubmit.disabled = true;

  try {
    if (authMode === "register") {
      const displayName = nameInput || email.split("@")[0];
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      await setDoc(doc(db, "users", cred.user.uid), {
        name: displayName,
        email,
        role: "student",
        createdAt: serverTimestamp()
      });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    authForm.reset();
  } catch (err) {
    authMessage.textContent = getFriendlyAuthError(err);
  } finally {
    authSubmit.disabled = false;
  }
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    currentUser = null;
    courses = [];
    assignments = [];
    completedIds = new Set();
    selectedCourseId = null;
    document.getElementById("app-view").style.display = "none";
    document.getElementById("auth-view").style.display = "flex";
    return;
  }

  let displayName = user.displayName || user.email.split("@")[0];
  try {
    const profileSnap = await getDoc(doc(db, "users", user.uid));
    if (profileSnap.exists() && profileSnap.data().name) {
      displayName = profileSnap.data().name;
    }
  } catch (err) {
    console.warn("Could not load user profile:", err);
  }

  currentUser = { uid: user.uid, email: user.email, name: displayName };
  document.getElementById("user-display").textContent = currentUser.name;
  document.getElementById("auth-view").style.display = "none";
  document.getElementById("app-view").style.display = "flex";
  showPage("dashboard");
  await loadData();
});

async function loadData() {
  if (!currentUser) return;
  try {
    const [courseSnap, assignSnap, compSnap] = await Promise.all([
      getDocs(collection(db, "courses")),
      getDocs(collection(db, "assignments")),
      getDocs(collection(db, "users", currentUser.uid, "completions"))
    ]);

    courses = courseSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    assignments = assignSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || "")));

    completedIds = new Set(
      compSnap.docs.filter((d) => d.data().completed === true).map((d) => d.id)
    );

    renderAll();
    if (selectedCourseId && document.getElementById("page-course-details").classList.contains("active")) {
      renderCourseDetails(selectedCourseId);
    }
  } catch (err) {
    console.error("Error loading Firestore data:", err);
    alert("Could not load data from Firestore: " + err.message);
  }
}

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
courseForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  try {
    await addDoc(collection(db, "courses"), {
      code: document.getElementById("course-code").value.trim().toUpperCase(),
      name: document.getElementById("course-name").value.trim(),
      instructor: document.getElementById("course-instructor").value.trim(),
      description: document.getElementById("course-desc").value.trim(),
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
      createdAt: serverTimestamp()
    });
    courseForm.reset();
    courseForm.style.display = "none";
    await loadData();
  } catch (err) {
    alert("Could not save course: " + err.message);
  }
});

// Assignment Form
const assignForm = document.getElementById("assignment-form");
document.getElementById("toggle-assignment-form").addEventListener("click", () => {
  if (courses.length === 0) {
    alert("Please add at least one course first.");
    showPage("courses");
    return;
  }
  assignForm.style.display = assignForm.style.display === "none" ? "grid" : "none";
});
document.getElementById("cancel-assignment-form").addEventListener("click", () => {
  assignForm.style.display = "none";
  assignForm.reset();
});
assignForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const courseId = document.getElementById("assign-course").value;
  if (!courseId) {
    alert("Please add a course first.");
    return;
  }

  try {
    await addDoc(collection(db, "assignments"), {
      courseId,
      title: document.getElementById("assign-title").value.trim(),
      dueDate: document.getElementById("assign-due").value,
      description: document.getElementById("assign-desc").value.trim(),
      createdBy: currentUser.uid,
      createdAt: serverTimestamp()
    });
    assignForm.reset();
    assignForm.style.display = "none";
    await loadData();
  } catch (err) {
    alert("Could not save assignment: " + err.message);
  }
});

// Dynamic button clicks
document.getElementById("app-view").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn || !currentUser) return;

  const { action, id } = btn.dataset;

  if (action === "open-course") {
    openCourseDetails(id);
  } else if (action === "toggle-complete") {
    await toggleComplete(id);
  } else if (action === "delete-course") {
    if (!confirm("Delete this course?")) return;
    try {
      await deleteDoc(doc(db, "courses", id));
      if (selectedCourseId === id) {
        selectedCourseId = null;
        showPage("courses");
      }
      await loadData();
    } catch (err) {
      alert("Permission denied or error deleting course: " + err.message);
    }
  } else if (action === "delete-assignment") {
    if (!confirm("Delete this assignment?")) return;
    try {
      await deleteDoc(doc(db, "assignments", id));
      await loadData();
    } catch (err) {
      alert("Permission denied or error deleting assignment: " + err.message);
    }
  }
});

async function toggleComplete(assignmentId) {
  const nextState = !completedIds.has(assignmentId);
  try {
    await setDoc(doc(db, "users", currentUser.uid, "completions", assignmentId), {
      completed: nextState,
      updatedAt: serverTimestamp()
    });
    if (nextState) {
      completedIds.add(assignmentId);
    } else {
      completedIds.delete(assignmentId);
    }
    renderAll();
    if (selectedCourseId && document.getElementById("page-course-details").classList.contains("active")) {
      renderCourseDetails(selectedCourseId);
    }
  } catch (err) {
    alert("Could not update completion status: " + err.message);
  }
}

function openCourseDetails(courseId) {
  selectedCourseId = courseId;
  renderCourseDetails(courseId);
  showPage("course-details");
}

function renderCourseDetails(courseId) {
  const course = courses.find((c) => c.id === courseId);
  if (!course) return;

  document.getElementById("course-detail-header").innerHTML = `
    <span class="course-code">${escapeHtml(course.code)}</span>
    <h2 style="margin-top:8px;">${escapeHtml(course.name)}</h2>
    <p class="muted" style="margin-top:4px;">Instructor: ${escapeHtml(course.instructor)}</p>
    <p style="margin-top:10px;">${escapeHtml(course.description)}</p>
  `;

  const related = assignments.filter((a) => a.courseId === courseId);
  document.getElementById("course-detail-assignments").innerHTML = related.length
    ? related
        .map((a) => {
          const done = completedIds.has(a.id);
          return `
            <div class="mini-item">
              <div>
                <strong>${escapeHtml(a.title)}</strong>
                <div class="muted">Due: ${escapeHtml(a.dueDate)}</div>
              </div>
              <button class="btn ${done ? "ghost" : "primary"} small" data-action="toggle-complete" data-id="${escapeHtml(a.id)}">
                ${done ? "Completed ✓" : "Mark Complete"}
              </button>
            </div>
          `;
        })
        .join("")
    : `<p class="muted">No assignments yet for this course.</p>`;
}

function renderAll() {
  const completedCount = assignments.filter((a) => completedIds.has(a.id)).length;
  const pendingCount = assignments.length - completedCount;

  document.getElementById("stat-courses").textContent = courses.length;
  document.getElementById("stat-pending").textContent = pendingCount;
  document.getElementById("stat-completed").textContent = completedCount;

  document.getElementById("dashboard-courses").innerHTML = courses.length
    ? courses
        .map(
          (c) => `
            <div class="mini-item">
              <div><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.name)}</div>
              <button class="btn ghost small" data-action="open-course" data-id="${escapeHtml(c.id)}">Open</button>
            </div>
          `
        )
        .join("")
    : `<p class="muted">No courses added yet.</p>`;

  document.getElementById("dashboard-assignments").innerHTML = assignments.length
    ? assignments
        .map((a) => {
          const c = courses.find((x) => x.id === a.courseId);
          const done = completedIds.has(a.id);
          return `
            <div class="mini-item">
              <div>
                <strong>${escapeHtml(a.title)}</strong>
                <div class="muted">${c ? escapeHtml(c.code) : "Course"} · Due ${escapeHtml(a.dueDate)}</div>
              </div>
              ${done ? `<span class="badge-done">Done</span>` : `<span class="muted">Pending</span>`}
            </div>
          `;
        })
        .join("")
    : `<p class="muted">No upcoming assignments.</p>`;

  const filteredCourses = courses.filter((c) => {
  if (!courseSearchQuery) return true;
  return [c.code, c.name, c.instructor, c.description].some((val) =>
    String(val || "").toLowerCase().includes(courseSearchQuery)
  );
});

document.getElementById("courses-grid").innerHTML = filteredCourses.length
  ? filteredCourses
      .map((c) => {
        const isOwner = c.createdBy === currentUser?.uid;
        return `
          <div class="course-card">
            <span class="course-code">${escapeHtml(c.code)}</span>
            <h3>${escapeHtml(c.name)}</h3>
            <p class="muted">Instructor: ${escapeHtml(c.instructor)}</p>
            <p>${escapeHtml(c.description)}</p>
            <div class="form-actions" style="margin-top:auto;">
              <button class="btn ghost small" data-action="open-course" data-id="${escapeHtml(c.id)}">View Details</button>
              ${isOwner ? `<button class="btn ghost small" data-action="delete-course" data-id="${escapeHtml(c.id)}">Delete</button>` : ""}
            </div>
          </div>
        `;
      })
      .join("")
  : `<p class="muted">${
      courses.length
        ? "No courses match your search."
        : "No courses yet. Click <strong>+ Add Course</strong> to create your first ITU course."
    }</p>`;

  document.getElementById("assign-course").innerHTML = courses.length
    ? courses
        .map(
          (c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.code)} — ${escapeHtml(c.name)}</option>`
        )
        .join("")
    : `<option value="">Add a course first</option>`;

  document.getElementById("assignments-list").innerHTML = assignments.length
    ? assignments
        .map((a) => {
          const c = courses.find((x) => x.id === a.courseId);
          const done = completedIds.has(a.id);
          const isOwner = a.createdBy === currentUser?.uid;
          return `
            <div class="assign-card ${done ? "done" : ""}">
              <div>
                <span class="course-code">${c ? escapeHtml(c.code) : "Course"}</span>
                <h3 style="margin-top:6px;">${escapeHtml(a.title)}</h3>
                <p class="muted">${escapeHtml(a.description)}</p>
                <p class="muted" style="margin-top:4px;">Due: ${escapeHtml(a.dueDate)}</p>
              </div>
              <div class="form-actions">
                <button class="btn ${done ? "ghost" : "primary"} small" data-action="toggle-complete" data-id="${escapeHtml(a.id)}">
                  ${done ? "Completed ✓" : "Mark Complete"}
                </button>
                ${isOwner ? `<button class="btn ghost small" data-action="delete-assignment" data-id="${escapeHtml(a.id)}">Delete</button>` : ""}
              </div>
            </div>
          `;
        })
        .join("")
    : `<p class="muted">No assignments yet. Click <strong>+ Add Assignment</strong> once you have a course.</p>`;
}