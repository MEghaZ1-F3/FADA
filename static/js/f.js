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

  // 6. Faculty communication API
  const API_BASE = "/api/communication/messages/";
  const messageBody = document.getElementById("faculty-message-body");
  const conversationWindow = document.getElementById("conversation-window");
  const chatHistory = document.getElementById("chat-history-box");
  const replyForm = document.getElementById("chat-reply-form");
  const replyInput = document.getElementById("chat-reply-input");
  const currentUserId = messageBody
    ? Number(messageBody.dataset.currentUser)
    : null;

  let activeStudentId = null;
  let activeParentId = null;

  function getCSRFToken() {
    const cookie = document.cookie
      .split("; ")
      .find(row => row.startsWith("csrftoken="));
    return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
  }

  function appendMessage(message) {
    if (!chatHistory) return;

    const bubble = document.createElement("div");
    bubble.className = Number(message.sender) === currentUserId
      ? "msg-bubble msg-faculty"
      : "msg-bubble msg-student";

    const meta = document.createElement("div");
    meta.className = "msg-meta";
    meta.textContent = message.sender_username || "User";

    const body = document.createElement("p");
    body.textContent = message.body || "";

    bubble.append(meta, body);
    chatHistory.appendChild(bubble);
  }

  async function loadFacultyMessages() {
    if (!messageBody) return;

    try {
      const response = await fetch(API_BASE, {
        credentials: "same-origin"
      });

      if (!response.ok) {
        throw new Error("Messages load nahi hue.");
      }

      const data = await response.json();
      const messages = Array.isArray(data) ? data : (data.results || []);
      const receivedMessages = messages.filter(
        message => Number(message.recipient) === currentUserId
      );

      messageBody.replaceChildren();

      if (!receivedMessages.length) {
        messageBody.innerHTML =
          '<tr><td colspan="8">No student messages found.</td></tr>';
        return;
      }

      receivedMessages.forEach(message => {
        const row = document.createElement("tr");

        const sender = document.createElement("td");
        sender.textContent = message.sender_username || "Student";

        const rollNumber = document.createElement("td");
        rollNumber.textContent = "—";

        const department = document.createElement("td");
        department.textContent = message.department || "—";

        const subject = document.createElement("td");
        subject.textContent = message.subject || "";

        const body = document.createElement("td");
        body.textContent = message.body || "";

        const date = document.createElement("td");
        date.textContent = message.created_at
          ? new Date(message.created_at).toLocaleString()
          : "";

        const status = document.createElement("td");
        const statusTag = document.createElement("span");
        statusTag.className = message.is_read ? "tag" : "tag unread-dot";
        statusTag.textContent = message.is_read ? "Read" : "Unread";
        status.appendChild(statusTag);

        const action = document.createElement("td");
        const openButton = document.createElement("button");
        openButton.textContent = "Open Conversation";
        openButton.type = "button";
        openButton.className = "btn-sm open-conv-btn";
        openButton.addEventListener("click", () => {
          openFacultyConversation(message);
        });
        action.appendChild(openButton);

        row.append(
          sender,
          rollNumber,
          department,
          subject,
          body,
          date,
          status,
          action
        );
        messageBody.appendChild(row);
      });

    } catch (error) {
      console.error("Faculty messages:", error);
      messageBody.innerHTML =
        '<tr><td colspan="8">Unable to load messages.</td></tr>';
    }
  }

  async function openFacultyConversation(message) {
    activeStudentId = message.sender;
    activeParentId = message.id;

    const nameElement = document.getElementById("conv-student-name");
    const subjectElement = document.getElementById("conv-subject");

    if (nameElement) {
      nameElement.textContent = message.sender_username || "Student";
    }
    if (subjectElement) {
      subjectElement.textContent = message.subject || "";
    }
    if (conversationWindow) {
      conversationWindow.style.display = "block";
    }

    try {
      const response = await fetch(API_BASE + message.id + "/", {
        credentials: "same-origin"
      });
      if (!response.ok) {
        throw new Error("Conversation load failed.");
      }

      const latestMessage = await response.json();
      if (chatHistory) {
        chatHistory.replaceChildren();
        appendMessage(latestMessage);
      }
      await loadFacultyMessages();

    } catch (error) {
      console.error(error);
      alert("Conversation load nahi hui.");
    }
  }

  if (replyForm) {
    replyForm.addEventListener("submit", async event => {
      event.preventDefault();

      const body = replyInput ? replyInput.value.trim() : "";
      if (!body || !activeStudentId) {
        alert("Pehle student conversation open karo.");
        return;
      }

      try {
        const response = await fetch(API_BASE, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCSRFToken()
          },
          body: JSON.stringify({
            recipient: activeStudentId,
            subject: "Re: Student Query",
            body: body,
            parent: activeParentId
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || data.detail || JSON.stringify(data));
        }

        alert("Reply sent successfully!");
        if (replyInput) replyInput.value = "";
        appendMessage(data);
        await loadFacultyMessages();

      } catch (error) {
        console.error(error);
        alert("Reply send nahi hua: " + error.message);
      }
    });
  }

  loadFacultyMessages();

  // 7. Doubt actions: no backend endpoint is currently confirmed for faculty query handling.
  on("#doubts-table-body", "click", event => {
    if (event.target.closest(".query-done-btn") || event.target.closest(".query-reply-btn")) {
      alert("Doubt/Query backend integration is pending. No status has been changed.");
    }
  });

  async function loadFacultyGrievances() {
    const tbody = document.getElementById("faculty-grievance-body");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8">Loading grievances...</td></tr>';

    try {
      const response = await fetch("/api/grievances/", {
        credentials: "same-origin"
      });

      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      const data = await response.json();
      const grievances = Array.isArray(data) ? data : (data.results || []);

      tbody.replaceChildren();

      if (!grievances.length) {
        tbody.innerHTML =
          '<tr><td colspan="8">No assigned grievances found.</td></tr>';
        return;
      }

      grievances.forEach(item => {
        const row = document.createElement("tr");
        row.dataset.id = item.id;

        const idCell = document.createElement("td");
        idCell.textContent = `#GRV-${String(item.id).padStart(3, "0")}`;

        const studentCell = document.createElement("td");
        const studentName = document.createElement("strong");
        studentName.textContent = item.student_username || "Student";
        const studentRoll = document.createElement("small");
        studentRoll.textContent = item.student_roll_number || "Roll number unavailable";
        studentCell.append(studentName, document.createElement("br"), studentRoll);

        const subjectCell = document.createElement("td");
        const subject = document.createElement("strong");
        subject.textContent = item.subject || "—";
        const description = document.createElement("small");
        description.textContent = item.description || "—";
        subjectCell.append(subject, document.createElement("br"), description);

        const departmentCell = document.createElement("td");
        departmentCell.textContent = [
          item.department || "—",
          item.created_at
            ? new Date(item.created_at).toLocaleDateString()
            : "—"
        ].join(" — ");

        const priorityCell = document.createElement("td");
        const priorityTag = document.createElement("span");
        priorityTag.className = "tag";
        priorityTag.textContent = item.priority || "—";
        priorityCell.appendChild(priorityTag);

        const confidentialityCell = document.createElement("td");
        const confidentialityTag = document.createElement("span");
        confidentialityTag.className = "tag";
        confidentialityTag.textContent = item.is_confidential
          ? "Confidential"
          : "Standard";
        confidentialityCell.appendChild(confidentialityTag);

        const statusCell = document.createElement("td");
        statusCell.className = "g-status";
        const statusTag = document.createElement("span");
        statusTag.className = "tag";
        statusTag.textContent = (item.status || "PENDING").replace(/_/g, " ");
        statusCell.appendChild(statusTag);

        const actionCell = document.createElement("td");
        actionCell.className = "action-cell";

        const progressBtn = document.createElement("button");
        progressBtn.type = "button";
        progressBtn.className = "btn-sm grv-progress-btn";
        progressBtn.textContent = "In Progress";
        progressBtn.disabled = ["IN_PROGRESS", "RESOLVED"].includes(item.status);

        const resolveBtn = document.createElement("button");
        resolveBtn.type = "button";
        resolveBtn.className = "btn-sm grv-resolve-btn";
        resolveBtn.textContent = "Resolve";
        resolveBtn.disabled = item.status === "RESOLVED";

        actionCell.append(progressBtn, resolveBtn);
        row.append(
          idCell,
          studentCell,
          subjectCell,
          departmentCell,
          priorityCell,
          confidentialityCell,
          statusCell,
          actionCell
        );
        tbody.appendChild(row);
      });

    } catch (error) {
      console.error("Faculty grievances:", error);
      tbody.innerHTML =
        '<tr><td colspan="8">Unable to load grievances.</td></tr>';
    }
  }

  // 8. Faculty grievance status updates
  on("#faculty-grievance-body", "click", async event => {
    const progressBtn = event.target.closest(".grv-progress-btn");
    const resolveBtn = event.target.closest(".grv-resolve-btn");

    if (!progressBtn && !resolveBtn) return;

    const button = progressBtn || resolveBtn;
    const row = button.closest("tr");
    const grievanceId = row?.dataset.id;

    if (!grievanceId) {
      alert("Grievance ID missing hai. Row mein data-id add karna hoga.");
      return;
    }

    const newStatus = progressBtn ? "IN_PROGRESS" : "RESOLVED";

    try {
      const response = await fetch(`/api/grievances/${grievanceId}/`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCSRFToken()
        },
        body: JSON.stringify({
          status: newStatus
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(JSON.stringify(data));
      }

      alert("Grievance status updated successfully!");
      loadFacultyGrievances();

    } catch (error) {
      console.error("Grievance update error:", error);
      alert("Status update failed: " + error.message);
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

  loadFacultyGrievances();

  // 11. Logout is handled securely by the Django POST form in faculty.html.
});

// Remember active dashboard section after refresh
document.addEventListener("click", function (event) {
    const navItem = event.target.closest(
        '[data-section], [data-target], a[href^="#sec-"]'
    );

    if (!navItem) return;

    let section = navItem.dataset.section || navItem.dataset.target || navItem.getAttribute("href");
    if (!section) return;

    section = section.replace("#", "");
    if (section.startsWith("sec-")) {
        sessionStorage.setItem("faculty_active_section", section);
    }
});

document.addEventListener("DOMContentLoaded", function () {
    const savedSection = sessionStorage.getItem("faculty_active_section");
    if (!savedSection) return;

    const navItems = document.querySelectorAll(
        '[data-section], [data-target], a[href^="#sec-"]'
    );

    navItems.forEach(function (item) {
        const target = item.dataset.section ||
                       item.dataset.target ||
                       item.getAttribute("href");
        if (target && target.replace("#", "") === savedSection) {
            item.click();
        }
    });
});

document.querySelectorAll('form[action*="logout"]').forEach(function (form) {
    form.addEventListener("submit", function () {
        sessionStorage.removeItem("faculty_active_section");
    });
});
