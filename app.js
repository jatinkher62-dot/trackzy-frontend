const API_BASE = "http://localhost:5000";
const DEMO_MODE = true; // change to true only if backend/db is unavailable

const els = {
  // auth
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

  // workout
  workoutType: document.getElementById("workoutType"),
  workoutDuration: document.getElementById("workoutDuration"),
  workoutCalories: document.getElementById("workoutCalories"),
  workoutHeartRate: document.getElementById("workoutHeartRate"),
  addWorkoutBtn: document.getElementById("addWorkoutBtn"),
  workoutOut: document.getElementById("workoutOut"),

  // hydration
  hydrationAmount: document.getElementById("hydrationAmount"),
  addHydrationBtn: document.getElementById("addHydrationBtn"),
  hydrationOut: document.getElementById("hydrationOut"),

  // coach
  coachMessage: document.getElementById("coachMessage"),
  coachSendBtn: document.getElementById("coachSendBtn"),
  coachHistoryBtn: document.getElementById("coachHistoryBtn"),
  coachOut: document.getElementById("coachOut"),
  chatBox: document.getElementById("chatBox")
};

// ---------- UI / Toast ----------
const toastEl = document.getElementById("toast");
const demoBadge = document.getElementById("demoBadge");

if (demoBadge) {
  demoBadge.style.display = DEMO_MODE ? "inline-flex" : "none";
}

function toast(type, title, desc = "") {
  if (!toastEl) return;

  toastEl.className = `toast show ${type === "good" ? "good" : "bad"}`;
  toastEl.innerHTML = `
    <div class="t">${title}</div>
    <div class="d">${desc}</div>
  `;

  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2500);
}

function pretty(outEl, msg, type = "") {
  if (!outEl) return;
  outEl.textContent = msg || "";
  outEl.classList.remove("good", "bad");

  if (type === "good") outEl.classList.add("good");
  if (type === "bad") outEl.classList.add("bad");
}

// ---------- Token Helpers ----------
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
  renderQR();
}

function refreshAuthUI() {
  const loggedIn = !!getToken();

  if (els.logoutBtn) {
    els.logoutBtn.disabled = !loggedIn;
  }

  if (els.statusPill) {
    els.statusPill.textContent = loggedIn ? "Logged in" : "Not logged in";
    els.statusPill.classList.toggle("pill-on", loggedIn);
    els.statusPill.classList.toggle("pill-off", !loggedIn);
  }
}

// ---------- API ----------
async function api(path, { method = "GET", body = null, auth = false } = {}) {
  try {
    const headers = {
      "Content-Type": "application/json"
    };

    if (auth) {
      const token = getToken();
      if (!token) {
        throw new Error("Please login first.");
      }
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
  } catch (err) {
    if (!DEMO_MODE) throw err;
    return mockApi(path, { method, body, auth, error: err.message });
  }
}

// ---------- QR ----------
function renderQR() {
  const qrBox = document.getElementById("qrBox");
  if (!qrBox) return;

  qrBox.innerHTML = "";

  const userId = localStorage.getItem("trackzy_userId");
  if (!userId) {
    qrBox.innerHTML = `<div class="muted">Login to generate your QR code.</div>`;
    return;
  }

  if (typeof QRCode === "undefined") {
    console.error("QRCode library not loaded");
    qrBox.innerHTML = `<div class="muted">QR library not loaded.</div>`;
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

// ---------- Chat Helpers ----------
function addBubble(role, text) {
  if (!els.chatBox) return;

  const div = document.createElement("div");
  div.className = role === "user" ? "bubble user" : "bubble coach";
  div.textContent = text;

  els.chatBox.appendChild(div);
  els.chatBox.scrollTop = els.chatBox.scrollHeight;
}

function renderChat(messages) {
  if (!els.chatBox) return;

  els.chatBox.innerHTML = "";
  messages.forEach(msg => {
    const role = msg.role || "coach";
    const text = msg.content || msg.reply || "";
    addBubble(role, text);
  });
}

// ---------- Auth ----------
els.registerBtn?.addEventListener("click", async () => {
  try {
    pretty(els.registerOut, "Registering account...");

    const data = await api("/api/auth/register", {
      method: "POST",
      body: {
        name: els.regName.value.trim(),
        email: els.regEmail.value.trim(),
        password: els.regPassword.value
      }
    });

    pretty(els.registerOut, "Account created successfully ✅", "good");
    toast("good", "Registration successful", data?.message || "Now login using the same email and password.");
  } catch (e) {
    pretty(els.registerOut, e.message || "Registration failed", "bad");
    toast("bad", "Registration failed", e.message);
  }
});

els.loginBtn?.addEventListener("click", async () => {
  try {
    pretty(els.loginOut, "Logging in...");

    const data = await api("/api/auth/login", {
      method: "POST",
      body: {
        email: els.loginEmail.value.trim(),
        password: els.loginPassword.value
      }
    });

    if (data?.token) {
      setToken(data.token);
    }

    if (data?.id) {
      localStorage.setItem("trackzy_userId", data.id);
    }

    renderQR();

    pretty(els.loginOut, "Login successful ✅", "good");
    toast("good", "Welcome back!", "QR code generated below.");
  } catch (e) {
    pretty(els.loginOut, e.message || "Login failed", "bad");
    toast("bad", "Login failed", e.message);
  }
});

els.logoutBtn?.addEventListener("click", () => {
  clearToken();
  pretty(els.loginOut, "Logged out successfully ✅", "good");
  toast("good", "Logged out", "See you next time.");
});

// ---------- Workout ----------
els.addWorkoutBtn?.addEventListener("click", async () => {
  try {
    pretty(els.workoutOut, "Saving workout...");

    const data = await api("/api/workouts", {
      method: "POST",
      auth: true,
      body: {
        type: els.workoutType.value,
        duration: Number(els.workoutDuration.value),
        calories: Number(els.workoutCalories.value),
        heartRate: Number(els.workoutHeartRate.value)
      }
    });

    pretty(els.workoutOut, "Workout saved successfully ✅", "good");
    toast("good", "Workout saved", "Your workout was added.");
    console.log("Workout response:", data);
  } catch (e) {
    pretty(els.workoutOut, e.message || "Workout failed", "bad");
    toast("bad", "Workout failed", e.message);
    console.error("Workout error:", e);
  }
});

// ---------- Hydration ----------
els.addHydrationBtn?.addEventListener("click", async () => {
  try {
    pretty(els.hydrationOut, "Saving hydration...");

    const data = await api("/api/hydration", {
      method: "POST",
      auth: true,
      body: {
        amount: Number(els.hydrationAmount.value)
      }
    });

    pretty(els.hydrationOut, "Hydration saved successfully 💧", "good");
    toast("good", "Hydration saved", "Water intake recorded.");
    console.log("Hydration response:", data);
  } catch (e) {
    pretty(els.hydrationOut, e.message || "Hydration failed", "bad");
    toast("bad", "Hydration failed", e.message);
    console.error("Hydration error:", e);
  }
});

// ---------- AI Coach ----------
els.coachSendBtn?.addEventListener("click", async () => {
  try {
    const msg = els.coachMessage.value.trim();

    if (!msg) {
      pretty(els.coachOut, "Please enter a message first.", "bad");
      return;
    }

    pretty(els.coachOut, "Sending message...");

    addBubble("user", msg);
    els.coachMessage.value = "";

    const data = await api("/api/coach/message", {
      method: "POST",
      auth: true,
      body: { message: msg }
    });

    addBubble("coach", data.reply || "Coach replied.");
    pretty(els.coachOut, "Coach replied successfully 🤖", "good");
    toast("good", "AI Coach", "Response received.");
    console.log("Coach response:", data);
  } catch (e) {
    pretty(els.coachOut, e.message || "Coach failed", "bad");
    toast("bad", "AI Coach failed", e.message);
    console.error("Coach send error:", e);
  }
});

els.coachHistoryBtn?.addEventListener("click", async () => {
  try {
    pretty(els.coachOut, "Loading chat history...");

    const history = await api("/api/coach/history", {
      method: "GET",
      auth: true
    });

    renderChat(history);
    pretty(els.coachOut, "Chat history loaded successfully ✅", "good");
    toast("good", "History loaded", `${history.length} messages loaded.`);
    console.log("Coach history:", history);
  } catch (e) {
    pretty(els.coachOut, e.message || "History failed", "bad");
    toast("bad", "History failed", e.message);
    console.error("Coach history error:", e);
  }
});

// ---------- Demo Mode ----------
function mockApi(path, { method, body }) {
  if (path === "/api/auth/register" && method === "POST") {
    return {
      message: "Registration successful",
      id: "demo-user-id"
    };
  }

  if (path === "/api/auth/login" && method === "POST") {
    return {
      message: "Login successful",
      token: "demo-token",
      id: "demo-user-id"
    };
  }

  if (path === "/api/workouts" && method === "POST") {
    return {
      message: "Workout saved",
      workout: body
    };
  }

  if (path === "/api/hydration" && method === "POST") {
    return {
      message: "Hydration saved",
      hydration: body
    };
  }

  if (path === "/api/coach/message" && method === "POST") {
    return {
      reply: "Demo Coach: Great job. Keep tracking your health and stay hydrated."
    };
  }

  if (path === "/api/coach/history" && method === "GET") {
    return [
      { role: "user", content: "water intake average" },
      { role: "coach", content: "Demo Coach: Try drinking 500ml now and another 500ml later." }
    ];
  }

  return { message: "Demo response" };
}

// ---------- Init ----------
refreshAuthUI();
renderQR();