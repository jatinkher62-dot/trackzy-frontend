const API_BASE = "http://localhost:5000";
const DEMO_MODE = false;

const els = {
  regName: document.getElementById("regName"),
  regEmail: document.getElementById("regEmail"),
  regPassword: document.getElementById("regPassword"),
  registerBtn: document.getElementById("registerBtn"),
  registerOut: document.getElementById("registerOut"),

  loginEmail: document.getElementById("loginEmail"),
  loginPassword: document.getElementById("loginPassword"),
  loginBtn: document.getElementById("loginBtn"),
  loginOut: document.getElementById("loginOut"),

  logoutBtn: document.getElementById("logoutBtn"),
  statusPill: document.getElementById("statusPill"),

  workoutType: document.getElementById("workoutType"),
  workoutDuration: document.getElementById("workoutDuration"),
  workoutCalories: document.getElementById("workoutCalories"),
  workoutHeartRate: document.getElementById("workoutHeartRate"),
  addWorkoutBtn: document.getElementById("addWorkoutBtn"),
  workoutOut: document.getElementById("workoutOut"),

  hydrationAmount: document.getElementById("hydrationAmount"),
  addHydrationBtn: document.getElementById("addHydrationBtn"),
  hydrationOut: document.getElementById("hydrationOut"),

  coachMessage: document.getElementById("coachMessage"),
  coachSendBtn: document.getElementById("coachSendBtn"),
  coachHistoryBtn: document.getElementById("coachHistoryBtn"),
  coachOut: document.getElementById("coachOut"),
  chatBox: document.getElementById("chatBox")
};

const toastEl = document.getElementById("toast");
const demoBadge = document.getElementById("demoBadge");
if (demoBadge) demoBadge.style.display = DEMO_MODE ? "inline-flex" : "none";

function toast(type, title, desc = "") {
  if (!toastEl) return;
  toastEl.className = `toast show ${type === "good" ? "good" : "bad"}`;
  toastEl.innerHTML = `<div class="t">${title}</div><div class="d">${desc}</div>`;
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
}

function pretty(outEl, msg, type = "") {
  if (!outEl) return;
  outEl.textContent = msg || "";
  outEl.classList.remove("good", "bad");
  if (type) outEl.classList.add(type);
}

function getToken() {
  return localStorage.getItem("trackzy_token");
}
function setToken(token) {
  localStorage.setItem("trackzy_token", token);
  refreshAuthUI();
}
function clearToken() {
  localStorage.removeItem("trackzy_token");
  localStorage.removeItem("trackzy_userId");
  refreshAuthUI();
  renderQR(); // clear QR
}

function refreshAuthUI() {
  const loggedIn = !!getToken();
  if (els.logoutBtn) els.logoutBtn.disabled = !loggedIn;
  if (els.statusPill) {
    els.statusPill.textContent = loggedIn ? "Logged in" : "Not logged in";
    els.statusPill.classList.toggle("pill-on", loggedIn);
    els.statusPill.classList.toggle("pill-off", !loggedIn);
  }
}

async function api(path, { method = "GET", body = null, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getToken();
    if (!token) throw new Error("Please login first.");
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = data?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

// ---------- QR ----------
function renderQR() {
  const qrBox = document.getElementById("qrBox");
  if (!qrBox) return;

  qrBox.innerHTML = "";
  const userId = localStorage.getItem("trackzy_userId");
  if (!userId) return;

  // make sure QRCode library is loaded
  if (typeof QRCode === "undefined") {
    console.error("QRCode library not loaded");
    return;
  }

  new QRCode(qrBox, {
    text: `TrackzyUser:${userId}`,
    width: 180,
    height: 180
  });
}

// ---------- Tabs ----------
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tabpanel").forEach(p => p.classList.remove("active"));

    btn.classList.add("active");
    const id = btn.dataset.tab;
    const panel = document.getElementById(`tab-${id}`);
    if (panel) panel.classList.add("active");
  });
});

// ---------- Auth ----------
els.registerBtn?.addEventListener("click", async () => {
  try {
    pretty(els.registerOut, "Working…");
    const data = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: els.regName.value.trim(),
        email: els.regEmail.value.trim(),
        password: els.regPassword.value
      }
    });

    pretty(els.registerOut, "Account created successfully ✅", "good");
    toast("good", "Registration successful", "Now login using the same email/password.");
  } catch (e) {
    // 409 will come here with message "User already exists..."
    pretty(els.registerOut, e.message, "bad");
    toast("bad", "Registration failed", e.message);
  }
});

els.loginBtn?.addEventListener("click", async () => {
  try {
    pretty(els.loginOut, "Working…");
    const data = await api("/api/auth/login", {
      method: "POST",
      body: {
        email: els.loginEmail.value.trim(),
        password: els.loginPassword.value
      }
    });

    if (data?.token) setToken(data.token);

    // backend returns id; store for QR
    if (data?.id) localStorage.setItem("trackzy_userId", data.id);

    renderQR();

    pretty(els.loginOut, "Login successful ✅", "good");
    toast("good", "Welcome back!", "QR code generated below.");
  } catch (e) {
    pretty(els.loginOut, e.message, "bad");
    toast("bad", "Login failed", e.message);
  }
});

els.logoutBtn?.addEventListener("click", () => {
  clearToken();
  pretty(els.loginOut, "Logged out.", "good");
  toast("good", "Logged out", "See you next time!");
});

// ---------- Init ----------
refreshAuthUI();
renderQR();