document.addEventListener("DOMContentLoaded", () => {
  // Common helper: safely attach listeners only when the element exists.
  const on = (selector, event, handler) => {
    const el = document.querySelector(selector);
    if (el) el.addEventListener(event, handler);
    return el;
  };

  // 1. Date and time
  const dtEl = document.getElementById("current-datetime");
  function updateClock() {
    if (!dtEl) return;
    dtEl.textContent = new Date().toLocaleString("en-IN", {
      weekday: "short", day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }
  updateClock();
  setInterval(updateClock, 30000);

  // 2. Sidebar navigation
  const navButtons = [...document.querySelectorAll(".nav-btn")];
  const sections = [...document.querySelectorAll(".view-section")];

  function switchSection(targetId) {
    if (!sections.some(section => section.id === targetId)) return;
    sections.forEach(section => section.classList.toggle("active", section.id === targetId));
    navButtons.forEach(button => button.classList.toggle("active", button.dataset.target === targetId));
  }

  navButtons.forEach(button => {
    button.addEventListener("click", () => switchSection(button.dataset.target));
  });
  document.querySelectorAll("[data-jump]").forEach(button => {
    button.addEventListener("click", () => switchSection(button.dataset.jump));
  });

  // 3. Semester filter (currently filters the classes already rendered in HTML).
  on("#filter-semester", "change", event => {
    document.querySelectorAll("#classes-table-body tr").forEach(row => {
      row.hidden = !(event.target.value === "all" || row.dataset.sem === event.target.value);
    });
  });

  // 4. Class selection heading.
  document.querySelectorAll(".view-students-btn").forEach(button => {
    button.addEventListener("click", () => {
      const heading = document.getElementById("selected-class-title");
      if (heading) heading.textContent = button.dataset.class || "Selected Class";
    });
  });

  // 5. Activity log helper. Use textContent so user-entered text is not parsed as HTML.
  const activityLog = document.getElementById("faculty-activity-log");
  function logActivity(title, detail) {
    if (!activityLog) return;
    const li = document.createElement("li");
    const left = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = title;
    left.append(strong, document.createTextNode(` — ${detail}`));
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "Just now";
    li.append(left, tag);
    activityLog.prepend(li);
  }

  // NOTE: These UI forms are not database-connected yet.
  // They are intentionally not shown as "successfully saved" until their APIs exist.

  // 6. Conversation reply: keep the reply form disabled until API integration.
  const replyForm = document.getElementById("chat-reply-form");
  if (replyForm) {
    replyForm.addEventListener("submit", event => {
      event.preventDefault();
      alert("Message API integration is pending. Your reply has not been saved.");
    });
  }

  // 7. Doubt actions: no backend endpoint is currently confirmed for faculty query handling.
  on("#doubts-table-body", "click", event => {
    if (event.target.closest(".query-done-btn") || event.target.closest(".query-reply-btn")) {
      alert("Doubt/Query backend integration is pending. No status has been changed.");
    }
  });

  // 8. Grievance actions: the existing grievance API permissions and faculty assignment
  // need to be confirmed before allowing status changes from this dashboard.
  on("#faculty-grievance-body", "click", event => {
    if (event.target.closest(".grv-progress-btn") ||
        event.target.closest(".grv-resolve-btn") ||
        event.target.closest(".grv-respond-btn")) {
      alert("Grievance API integration/permissions need to be connected first. No change was saved.");
    }
  });

  // 9. Forms without confirmed backend endpoints must not pretend to save.
  [
    "#faculty-announce-form",
    "#material-upload-form",
    "#assignment-create-form",
    "#profile-update-form",
    "#password-change-form"
  ].forEach(selector => {
    on(selector, "submit", event => {
      event.preventDefault();
      alert("This feature's backend API is not connected yet. Data has not been saved.");
    });
  });

  // 10. Notifications UI only (read state is currently local display state).
  on("#mark-all-read-btn", "click", () => {
    document.querySelectorAll("#notifications-list .notif-item").forEach(item => {
      item.classList.remove("unread");
      const tag = item.querySelector(".tag");
      if (tag) tag.textContent = "Read";
    });
    const count = document.getElementById("nav-notif-count");
    if (count) count.textContent = "0";
  });

  // 11. Logout is handled securely by the Django POST form in faculty.html.
});
