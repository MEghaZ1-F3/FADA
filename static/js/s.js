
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
        statusBadge.textContent = grievance.status;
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
        department: document.getElementById("g-dept").value,
        priority: document.getElementById("g-priority").value,
        description: document.getElementById("g-desc").value.trim(),
        is_confidential: document.getElementById("g-confidential").checked
      };

      if (!payload.subject || !payload.department || !payload.description) {
        alert("Please fill all required fields.");
        return;
      }

      const submitButton = grievanceForm.querySelector('[type="submit"]');

      if (submitButton) submitButton.disabled = true;

      try {

        const response = await fetch("/api/grievances/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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
          headers: {
            "Content-Type": "application/json",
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
