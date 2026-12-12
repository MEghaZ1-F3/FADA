
document.addEventListener("DOMContentLoaded", () => {

  // 1. Current Date
  const dateEl = document.getElementById("current-date");

  if (dateEl) {
    const today = new Date();

    dateEl.textContent = today.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }


  // 2. Sidebar Navigation
  const navButtons = document.querySelectorAll(".nav-btn");
  const sections = document.querySelectorAll(".view-section");

  function switchSection(targetId) {

    const targetSection = document.getElementById(targetId);

    if (!targetSection || !targetSection.classList.contains("view-section")) {
      return;
    }

    sections.forEach(section => {
      section.classList.toggle("active", section.id === targetId);
    });

    navButtons.forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.target === targetId
      );
    });
  }

  navButtons.forEach(button => {
    button.addEventListener("click", () => {
      switchSection(button.dataset.target);
    });
  });


  // 3. Quick Action / Jump Buttons
  const jumpButtons = document.querySelectorAll("[data-jump]");

  jumpButtons.forEach(button => {
    button.addEventListener("click", () => {
      switchSection(button.dataset.jump);
    });
  });




  // 4. Grievance API Integration

  const grievanceForm = document.getElementById("grievance-form");
  const grievanceTableBody = document.getElementById("my-grievance-body");


  // Load grievances from database
  async function loadMyGrievances() {

    const token = localStorage.getItem("authToken");

    if (!token || !grievanceTableBody) return;

    try {
      const response = await fetch("/api/grievances/", {
        headers: {
          "Authorization": `Token ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Unable to load grievances.");
      }

      const data = await response.json();

      const grievances = Array.isArray(data)
        ? data
        : (data.results || []);

      grievanceTableBody.replaceChildren();

      if (grievances.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.textContent = "No grievances submitted yet.";
        row.appendChild(cell);
        grievanceTableBody.appendChild(row);
        return;
      }

      grievances.forEach(grievance => {

        const row = document.createElement("tr");

        const id = document.createElement("td");
        id.textContent = "#" + String(grievance.id).padStart(3, "0");

        const subject = document.createElement("td");
        subject.textContent = grievance.subject;

        if (grievance.is_confidential) {
          const badge = document.createElement("span");
          badge.className = "tag";
          badge.textContent = "Confidential";
          subject.appendChild(document.createTextNode(" "));
          subject.appendChild(badge);
        }

        const priority = document.createElement("td");
        const priorityBadge = document.createElement("span");
        priorityBadge.className = "tag";
        priorityBadge.textContent = grievance.priority;
        priority.appendChild(priorityBadge);

        const status = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = "tag";
        statusBadge.textContent = {
          PENDING: "Pending",
          IN_PROGRESS: "In Progress",
          RESOLVED: "Resolved",
          REJECTED: "Rejected"
        }[grievance.status] || grievance.status;
        status.appendChild(statusBadge);

        row.append(id, subject, priority, status);
        grievanceTableBody.appendChild(row);

      });

    } catch (error) {
      console.error("Grievance loading error:", error);

      grievanceTableBody.replaceChildren();

      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.textContent = "Could not load grievances.";
      row.appendChild(cell);
      grievanceTableBody.appendChild(row);
    }
  }

  // Load College Announcements
  async function loadAnnouncements() {
    const token = localStorage.getItem("authToken");
    const announcementList = document.getElementById("student-announcement-list");
    const announcementCount = document.getElementById("stat-announcements");

    if (!token || !announcementList) return;

    try {
      const response = await fetch("/api/broadcasts/", {
        headers: {
          "Authorization": `Token ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Unable to load announcements.");
      }

      const data = await response.json();
      const announcements = Array.isArray(data) ? data : (data.results || []);

      announcementList.replaceChildren();

      if (announcementCount) {
        announcementCount.textContent = announcements.length;
      }

      if (announcements.length === 0) {
        announcementList.textContent = "No announcements available.";
        return;
      }

      announcements.forEach(item => {
        const card = document.createElement("article");
        card.className = "announce-card";

        const top = document.createElement("div");
        top.className = "announce-top";

        const heading = document.createElement("h4");
        heading.textContent = item.title || "Announcement";

        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = item.target_department || "All Departments";

        const description = document.createElement("p");
        description.textContent = item.message || item.content || item.description || "";

        const meta = document.createElement("div");
        meta.className = "announce-meta";

        const date = document.createElement("span");
        date.textContent = item.created_at
          ? new Date(item.created_at).toLocaleDateString()
          : "";

        top.append(heading, tag);
        meta.appendChild(date);
        card.append(top, description, meta);
        announcementList.appendChild(card);
      });

    } catch (error) {
      console.error("Announcements Error:", error);
      announcementList.textContent = "Could not load announcements.";
    }
  }

  async function loadFacultyConversations() {
    const tbody = document.getElementById("faculty-chat-body");
    if (!tbody) return;

    const token = localStorage.getItem("authToken");

    try {
      const response = await fetch("/api/communication/messages/", {
        headers: {
          "Authorization": "Token " + token
        }
      });

      if (!response.ok) {
        throw new Error("Messages load failed: " + response.status);
      }

      const data = await response.json();
      const messages = Array.isArray(data) ? data : (data.results || []);
      const userId = Number(document.body.dataset.userId);
      const conversations = new Map();

      messages.forEach(message => {
        const otherId = message.sender === userId
          ? message.recipient
          : message.sender;

        if (!otherId) return;

        const previous = conversations.get(otherId);

        if (
          !previous ||
          new Date(message.created_at) > new Date(previous.created_at)
        ) {
          conversations.set(otherId, message);
        }
      });

      tbody.replaceChildren();

      if (!conversations.size) {
        tbody.innerHTML =
          '<tr><td colspan="6">No conversations found.</td></tr>';
        return;
      }

      conversations.forEach(message => {
        const row = document.createElement("tr");
        const facultyName = message.sender === userId
          ? message.recipient_username
          : message.sender_username;

        const values = [
          facultyName || "Faculty",
          message.department || "—",
          message.subject || "—",
          message.body || "—",
          new Date(message.created_at).toLocaleString(),
          message.sender === userId ? "Sent" : "Reply received"
        ];

        values.forEach(value => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });

        tbody.appendChild(row);
      });

    } catch (error) {
      console.error(error);
      tbody.innerHTML =
        '<tr><td colspan="6">Unable to load conversations.</td></tr>';
    }
  }

  loadFacultyConversations();

  // Class group chat
  const classChatBox = document.getElementById("class-chat-messages");
  const classChatForm = document.getElementById("class-chat-form");
  const classChatInput = document.getElementById("class-chat-input");
  const currentUserId = Number(document.body.dataset.userId);

  function getCSRFToken() {
    const cookie = document.cookie
      .split("; ")
      .find(row => row.startsWith("csrftoken="));

    return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
  }

  async function loadClassMessages() {
    if (!classChatBox) return;

    try {
      const response = await fetch("/api/classchat/messages/", {
        credentials: "same-origin"
      });

      if (!response.ok) {
        throw new Error("Unable to load chat.");
      }

      const data = await response.json();
      const messages = Array.isArray(data) ? data : data.results || [];

      classChatBox.replaceChildren();

      messages.forEach(item => {
        const message = document.createElement("div");
        message.className = "class-chat-message";
        if (Number(item.sender) === currentUserId) {
          message.classList.add("mine");
        }

        const sender = document.createElement("strong");
        sender.textContent = item.sender_name || "Student";

        const text = document.createElement("p");
        text.textContent = item.message;

        const createdAt = document.createElement("small");
        createdAt.textContent = new Date(item.created_at).toLocaleString();

        message.append(sender, text, createdAt);
        classChatBox.appendChild(message);
      });

      classChatBox.scrollTop = classChatBox.scrollHeight;

    } catch (error) {
      console.error(error);
      classChatBox.textContent = "Unable to load class messages.";
    }
  }

  if (classChatForm) {
    classChatForm.addEventListener("submit", async event => {
      event.preventDefault();

      const message = classChatInput.value.trim();
      if (!message) return;

      try {
        const response = await fetch("/api/classchat/messages/", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCSRFToken()
          },
          body: JSON.stringify({ message })
        });

        if (!response.ok) {
          throw new Error("Message not sent.");
        }

        classChatInput.value = "";
        await loadClassMessages();

      } catch (error) {
        alert("Message send failed.");
        console.error(error);
      }
    });

    loadClassMessages();
    setInterval(loadClassMessages, 5000);
  }

  // Submit grievance to database
  if (grievanceForm) {

    grievanceForm.addEventListener("submit", async (event) => {

      event.preventDefault();

      const token = localStorage.getItem("authToken");

      if (!token) {
        alert("Please login again.");
        return;
      }

      const payload = {
        subject: document.getElementById("g-subject").value.trim(),
        grievance_type: document.getElementById("g-type").value,
        priority: document.getElementById("g-priority").value.toUpperCase(),
        description: document.getElementById("g-desc").value.trim(),
        is_confidential: document.getElementById("g-confidential").checked
      };

      if (!payload.subject || !payload.grievance_type || !payload.description) {
        alert("Please fill all required fields.");
        return;
      }

      const submitButton = grievanceForm.querySelector('[type="submit"]');

      if (submitButton) submitButton.disabled = true;

      try {

        const response = await fetch("/api/grievances/", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCSRFToken(),
            "Authorization": `Token ${token}`
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail ||
            data.error ||
            JSON.stringify(data)
          );
        }

        grievanceForm.reset();

        await loadMyGrievances();

        switchSection("sec-my-grievances");

        alert("Grievance submitted successfully!");

      } catch (error) {
        alert("Grievance submission failed: " + error.message);

      } finally {
        if (submitButton) submitButton.disabled = false;
      }

    });

  }


  // Load database records when dashboard opens
  loadMyGrievances();
  loadAnnouncements();

  // Faculty Communication
  const chatModal = document.getElementById("new-chat-modal");
  const newChatBtn = document.getElementById("btn-new-chat");
  const closeChatBtn = document.getElementById("close-chat-modal");
  const cancelChatBtn = document.getElementById("cancel-chat");
  const facultySelect = document.getElementById("chat-faculty");
  const newChatForm = document.getElementById("new-chat-form");
  const sendChatBtn = document.getElementById("send-chat-btn");

  function openChatModal() {
    if (!chatModal) return;
    chatModal.classList.add("active");
    loadFacultyList();
  }

  function closeChatModal() {
    if (chatModal) {
      chatModal.classList.remove("active");
    }
  }

  if (newChatBtn) {
    newChatBtn.addEventListener("click", openChatModal);
  }
  if (closeChatBtn) {
    closeChatBtn.addEventListener("click", closeChatModal);
  }
  if (cancelChatBtn) {
    cancelChatBtn.addEventListener("click", closeChatModal);
  }

  async function loadFacultyList() {
    const token = localStorage.getItem("authToken");
    if (!facultySelect) return;

    if (!token) {
      facultySelect.innerHTML = '<option value="">Please log in again</option>';
      return;
    }

    facultySelect.innerHTML = '<option value="">Loading faculty...</option>';

    try {
      const response = await fetch("/api/communication/faculty/", {
        headers: {
          "Authorization": `Token ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Unable to load faculty.");
      }

      const faculty = await response.json();
      facultySelect.replaceChildren();

      if (faculty.length === 0) {
        facultySelect.innerHTML = '<option value="">No faculty available</option>';
        return;
      }

      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Select Faculty";
      facultySelect.appendChild(placeholder);

      faculty.forEach(member => {
        const option = document.createElement("option");
        option.value = member.id;
        option.textContent = member.name;
        facultySelect.appendChild(option);
      });

    } catch (error) {
      facultySelect.innerHTML = '<option value="">Failed to load faculty</option>';
      console.error("Faculty loading error:", error);
      alert(error.message);
    }
  }

  if (newChatForm) {
    newChatForm.addEventListener("submit", async event => {
      event.preventDefault();

      const token = localStorage.getItem("authToken");
      if (!token) {
        alert("Please login again.");
        return;
      }

      const payload = {
        recipient: Number(facultySelect.value),
        subject: document.getElementById("chat-subject").value.trim(),
        body: document.getElementById("chat-body").value.trim()
      };

      if (!payload.recipient || !payload.subject || !payload.body) {
        alert("Please fill all fields.");
        return;
      }

      if (sendChatBtn) {
        sendChatBtn.disabled = true;
        sendChatBtn.textContent = "Sending...";
      }

      try {
        const response = await fetch("/api/communication/messages/", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCSRFToken(),
            "Authorization": `Token ${token}`
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || data.detail || JSON.stringify(data)
          );
        }

        alert("Message sent successfully!");
        newChatForm.reset();
        closeChatModal();
        await loadFacultyConversations();

      } catch (error) {
        alert("Message failed: " + error.message);
      } finally {
        if (sendChatBtn) {
          sendChatBtn.disabled = false;
          sendChatBtn.textContent = "Send Message";
        }
      }
    });
  }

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
        sessionStorage.setItem("student_active_section", section);
    }
});

document.addEventListener("DOMContentLoaded", function () {
    const savedSection = sessionStorage.getItem("student_active_section");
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
        sessionStorage.removeItem("student_active_section");
    });
});
