// Use the deployed Apps Script web app URL ending in /exec.
(() => {
  const endpoint = "https://script.google.com/macros/s/AKfycby9yn6vtkOcV_5fon12cgoihS1NN-N-23c7dAZQWQi5D_MQSbPdcfkz5EwMISskzJ2t/exec";
  const storage = "immunity-attempt-v1";
  const form = document.getElementById("student-registration");
  const maxima = [11, 13, 11];
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
    n => n.toString(16).padStart(2,"0")).join("");
  let state;
  try { state = JSON.parse(sessionStorage.getItem(storage)); } catch (_) {}
  const store = () => sessionStorage.setItem(storage, JSON.stringify(state));
  const now = () => performance.now();
  let since = now();
  let visible = !document.hidden;
  let frozen = false;

  function tick() {
    const time = now();
    if (state && visible && !frozen && !form) state.ms += Math.max(0, time - since);
    since = time;
    if (state) store();
  }

  function message(text) {
    let bar = document.getElementById("record-status");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "record-status";
      bar.setAttribute("role","status");
      bar.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:9999;background:#fff3ca;color:#321500;font:600 15px/1.45 system-ui;padding:12px 18px;border-radius:8px;max-width:90vw";
      document.body.append(bar);
    }
    bar.hidden = !text;
    bar.textContent = text;
  }

  async function post(payload) {
    if (!endpoint.endsWith("/exec")) throw new Error("Set the web app URL in tracking.js.");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    try {
      const result = await fetch(endpoint, {
        method: "POST", redirect: "follow", credentials: "omit",
        body: new URLSearchParams({ payload: JSON.stringify(payload) }),
        signal: controller.signal, keepalive: true
      });
      const reply = await result.json();
      if (!reply.ok) throw new Error("The sheet could not save this attempt.");
      return reply;
    } finally { clearTimeout(timer); }
  }

  function snapshot(type) {
    tick();
    return { type, id:state.id, key:state.key, marks:state.marks, seconds:Math.floor(state.ms / 1000) };
  }

  function sync() {
    if (!state || frozen || form) return;
    post(snapshot("progress")).then(() => {
      if (!frozen) message("");
    }).catch(() => {
      if (!frozen) message("Saved in this tab. Waiting to sync with your teacher.");
    });
  }

  if (form) {
    const resume = document.getElementById("resume");
    resume.hidden = !state;
    let pending;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const info = Object.fromEntries(new FormData(form));
      if (Object.values(info).some(value => !value.trim())) {
        message("Fill in your school, full name and class.");
        return;
      }
      if (state && !confirm("Start a new attempt? You can resume the current one instead.")) return;
      const submit = form.querySelector("button");
      submit.disabled = true;
      const identity = JSON.stringify(info);
      if (pending?.identity !== identity) pending = { identity, id:id(), key:id() };
      message("Registering your attempt…");
      try {
        sessionStorage.setItem("immunity-check","ok");
        sessionStorage.removeItem("immunity-check");
        const reply = await post({ type:"start", id:pending.id, key:pending.key, ...info });
        state = { id:pending.id, key:pending.key, link:reply.link, ms:0, marks:[null,null,null] };
        store();
        // Reset only these known quiz saves for a new student.
        ["second-defence-quiz-progress-v1","immunity-third-defence-single-quiz-v1"]
          .forEach(key => sessionStorage.removeItem(key));
        location.replace("induction.html");
      } catch (_) {
        message("Registration was not confirmed. Check your connection or ask your teacher, then try again.");
        submit.disabled = false;
      }
    });
    return;
  }

  // Call once from each quiz's actual submission handler.
  window.Immunity = {
    record(number, score) {
      if (!state) { message("No attempt is active. Register on the home page to save marks."); return; }
      const i = number - 1;
      if (!Number.isInteger(i) || i < 0 || i > 2 || !Number.isInteger(score) ||
          score < 0 || score > maxima[i]) return;
      if (state.marks[i] === null) state.marks[i] = score;
      sync();
    }
  };

  const exam = document.querySelector("iframe.google-form");
  const fallback = document.querySelector(".exam-fallback a");
  const finish = document.querySelector("[data-finish], a.home[href='index.html']");
  const isConclusion = location.pathname.endsWith("/conclusion.html");
  const home = location.pathname.endsWith("/index.html") || location.pathname.endsWith("/");
  if (!state) {
    if (exam || isConclusion || (!home && location.pathname.endsWith(".html"))) {
      location.replace("registration.html");
    }
    return;
  }

  if (exam) {
    const link = new URL(state.link);
    if (link.hostname === "docs.google.com" && link.protocol === "https:") {
      if (fallback) {
        fallback.href = link.href;
        fallback.target = "_self";
      }
      link.searchParams.set("embedded","true");
      exam.src = link.href;
    }
  }

  if (home) {
    document.querySelectorAll('a[href="registration.html"]').forEach(a => {
      a.href = "induction.html";
    });
  }

  document.addEventListener("visibilitychange", () => {
    tick();
    visible = !document.hidden;
    if (!visible) sync();
  });
  window.addEventListener("pagehide", () => {
    tick();
    visible = false;
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
  window.addEventListener("online", sync);
  setInterval(() => { if (visible && !frozen) tick(); }, 5000);
  setInterval(() => { if (visible) sync(); }, 120000);

  if (finish && isConclusion) {
    finish.addEventListener("click", async event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (frozen) return;
      const missing = state.marks.map((v,i) => v === null ? i+1 : null).filter(Boolean);
      if (missing.length && !confirm("Missing quiz marks for " + missing.join(", ") +
          ". Finish with an incomplete record?")) return;
      const data = snapshot("finish");
      frozen = true;
      message("Saving your results…");
      try {
        await post(data);
        sessionStorage.removeItem(storage);
        state = null;
        location.replace("index.html");
      } catch (_) {
        frozen = false;
        since = now();
        message("Save not confirmed. Stay on this page and press Finish again.");
      }
    }, true);
  }
})();
