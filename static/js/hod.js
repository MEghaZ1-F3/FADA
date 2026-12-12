document.addEventListener("DOMContentLoaded", () => {
  // 1. Live Date & Time
  const dtEl = document.getElementById("current-datetime");
  function updateClock() {
    const now = new Date();
    dtEl.textContent = now.toLocaleString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

  }
  updateClock();
  setInterval(updateClock, 30000);

  // 2. Dynamic Sidebar Navigation (Sirf active section dikhega)
  const navButtons = document.querySelectorAll(".nav-btn");
  const sections = document.querySelectorAll(".view-section");

  function switchSection(targetId) {
    sections.forEach(sec => sec.classList.toggle("active", sec.id === targetId));
    navButtons.forEach(btn => btn.classList.toggle("active", btn.dataset.target === targetId));
  }

  navButtons.forEach(btn => {
    btn.addEventListener("click", () => switchSection(btn.dataset.target));
  });

  document.querySelectorAll("[data-jump]").forEach(btn => {
    btn.addEventListener("click", () => switchSection(btn.dataset.jump));
  });

  // Helper: Activity & History Log mein entry add karna
  const activityLog = document.getElementById("hod-activity-log");
  function logActivity(category, text) {
    const li = document.createElement("li");
    li.innerHTML = `
      <div><strong>${category}</strong> — ${text}</div>
      <span class="tag">Just now</span>
    `;
    activityLog.prepend(li);
  }

  // 3. Faculty Management: Add Faculty & Activate/Deactivate
  document.getElementById("add-faculty-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("new-fac-id").value.trim();
    const name = document.getElementById("new-fac-name").value.trim();
    const email = document.getElementById("new-fac-email").value.trim();
    const desig = document.getElementById("new-fac-desig").value.trim();

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${id}</td>
      <td><strong>${name}</strong></td>
      <td>${email}</td>
      <td>${desig}</td>
      <td class="acc-status"><span class="tag">Active</span></td>
      <td class="action-cell">
        <button class="btn-sm view-fac-btn">View Profile</button>
        <button class="btn-sm toggle-status-btn">Deactivate</button>
      </td>
    `;
    document.getElementById("hod-faculty-body").prepend(tr);
    logActivity("Faculty Management", `Added faculty ${name} (${id}).`);
    e.target.reset();
  });

  document.getElementById("hod-faculty-body").addEventListener("click", (e) => {
    const row = e.target.closest("tr");
    if (!row) return;

    if (e.target.classList.contains("toggle-status-btn")) {
      const statusCell = row.querySelector(".acc-status .tag");
      const isCurrentlyActive = statusCell.textContent === "Active";
      statusCell.textContent = isCurrentlyActive ? "Inactive" : "Active";
      e.target.textContent = isCurrentlyActive ? "Activate" : "Deactivate";
      logActivity("Faculty Management", `Changed ${row.cells[1].textContent} status to ${statusCell.textContent}.`);
    } else if (e.target.classList.contains("view-fac-btn")) {
      alert(`Faculty Profile:\nID: ${row.cells[0].textContent}\nName: ${row.cells[1].textContent}\nEmail: ${row.cells[2].textContent}\nRole: ${row.cells[3].textContent}`);
    }
  });

  // 4. Student Management: Search & Filter by Class/Semester
  const stuSearch = document.getElementById("student-search-input");
  const stuFilter = document.getElementById("student-sem-filter");

  function filterStudents() {
    const query = stuSearch.value.toLowerCase().trim();
    const sem = stuFilter.value;
    document.querySelectorAll("#hod-student-body tr").forEach(row => {
      const text = row.textContent.toLowerCase();
      const matchSearch = text.includes(query);
      const matchSem = (sem === "all" || row.dataset.sem === sem);
      row.style.display = (matchSearch && matchSem) ? "" : "none";
    });
  }

  stuSearch.addEventListener("input", filterStudents);
  stuFilter.addEventListener("change", filterStudents);

  document.getElementById("hod-student-body").addEventListener("click", (e) => {
    if (e.target.classList.contains("view-stu-btn")) {
      const row = e.target.closest("tr");
      alert(`Student Profile:\nRoll No: ${row.cells[0].textContent}\nName: ${row.cells[1].textContent}\nEmail: ${row.cells[2].textContent}\nCourse: ${row.cells[3].textContent}`);
    }
  });

  // 5. Grievance Management: Backend Integration

  const grievanceBody = document.getElementById("hod-grievance-body");

  function getCSRFToken() {
    const cookie = document.cookie
      .split("; ")
      .find(row => row.startsWith("csrftoken="));

    return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
  }

  function formatGrievanceDate(dateString) {
    if (!dateString) return "-";

    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function getStatusLabel(status) {
    const labels = {
      PENDING: "Pending",
      IN_PROGRESS: "In Progress",
      RESOLVED: "Resolved",
      REJECTED: "Rejected"
    };

    return labels[status] || status;
  }

  let hodFaculty = [];

  async function loadHODFaculty() {
    try {
      const response = await fetch("/api/users/", {
        credentials: "same-origin"
      });

      if (!response.ok) {
        throw new Error("Faculty list could not load.");
      }

      const data = await response.json();
      const users = Array.isArray(data) ? data : data.results || [];

      hodFaculty = users.filter(user => user.role === "FACULTY");

    } catch (error) {
      console.error("HOD Faculty Error:", error);
    }
  }

  function getFacultyName(facultyId) {
    const faculty = hodFaculty.find(user => user.id == facultyId);

    if (!faculty) return facultyId ? `User ID: ${facultyId}` : "Unassigned";

    return `${faculty.first_name} ${faculty.last_name}`.trim()
      || faculty.username;
  }

  function loadHODGrievances() {
    grievanceBody.innerHTML =
      '<tr><td colspan="9">Loading grievances...</td></tr>';

    fetch("/api/grievances/", {
      method: "GET",
      credentials: "same-origin"
    })
      .then(response => {
        if (!response.ok) {
          throw new Error("Unable to load grievances.");
        }
        return response.json();
      })
      .then(data => {
        const grievances = Array.isArray(data) ? data : data.results || [];

        grievanceBody.replaceChildren();

        if (grievances.length === 0) {
          grievanceBody.innerHTML =
            '<tr><td colspan="9">No grievances found.</td></tr>';
          return;
        }

        grievances.forEach(item => {
          const row = document.createElement("tr");
          row.dataset.id = item.id;

          const studentCell = document.createElement("td");
          studentCell.textContent =
            (item.student_username || "Student") +
            " (" + (item.student_roll_number || "-") + ")";

          const subjectCell = document.createElement("td");
          const subject = document.createElement("strong");
          subject.textContent = item.subject || "-";

          const description = document.createElement("small");
          description.textContent = item.description || "";

          subjectCell.append(subject, document.createElement("br"), description);

          const assignedCell = document.createElement("td");
          assignedCell.className = "assigned-fac";
          assignedCell.textContent = getFacultyName(item.assigned_to);

          const statusCell = document.createElement("td");
          statusCell.className = "grv-stat";

          const statusTag = document.createElement("span");
          statusTag.className = "tag";
          statusTag.textContent = getStatusLabel(item.status);
          statusCell.appendChild(statusTag);

          const actionCell = document.createElement("td");
          actionCell.className = "action-cell";

          const facultySelect = document.createElement("select");
          facultySelect.className = "glass-input-sm assign-fac-select";

          const defaultOption = document.createElement("option");
          defaultOption.value = "";
          defaultOption.textContent = "Assign Faculty...";
          facultySelect.appendChild(defaultOption);

          hodFaculty.forEach(faculty => {
            const option = document.createElement("option");
            option.value = faculty.id;
            option.textContent =
              `${faculty.first_name} ${faculty.last_name}`.trim()
              || faculty.username;
            facultySelect.appendChild(option);
          });

          facultySelect.value = item.assigned_to || "";
          actionCell.appendChild(facultySelect);

          [
            "#" + item.id,
            studentCell,
            subjectCell,
            item.priority,
            item.is_confidential ? "Confidential" : "Standard",
            assignedCell,
            formatGrievanceDate(item.created_at),
            statusCell,
            actionCell
          ].forEach((value, index) => {
            if (index === 0) {
              const cell = document.createElement("td");
              const strong = document.createElement("strong");
              strong.textContent = value;
              cell.appendChild(strong);
              row.appendChild(cell);
            } else if (value instanceof HTMLElement) {
              row.appendChild(value);
            } else {
              const cell = document.createElement("td");
              cell.textContent = value ?? "—";
              row.appendChild(cell);
            }
          });

          grievanceBody.appendChild(row);
        });
      })
      .catch(error => {
        console.error("HOD Grievance Error:", error);
        grievanceBody.innerHTML =
          '<tr><td colspan="9">Unable to load grievances.</td></tr>';
      });
  }

  grievanceBody.addEventListener("change", async (e) => {
    if (!e.target.classList.contains("assign-fac-select")) return;

    const row = e.target.closest("tr");
    const grievanceId = row.dataset.id;
    const facultyId = e.target.value;

    e.target.disabled = true;

    try {
      const response = await fetch(`/api/grievances/${grievanceId}/`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCSRFToken()
        },
        body: JSON.stringify({
          assigned_to: facultyId || null
        })
      });

      if (!response.ok) {
        throw new Error("Faculty assignment failed.");
      }

      row.querySelector(".assigned-fac").textContent =
        getFacultyName(facultyId);

      logActivity(
        "Grievance Updates",
        `Grievance #${grievanceId} assigned to ${getFacultyName(facultyId)}.`
      );

    } catch (error) {
      console.error(error);
      alert("Faculty assignment failed.");
      loadHODGrievances();
    } finally {
      e.target.disabled = false;
    }
  });

  loadHODFaculty().then(() => {
    loadHODGrievances();
  });

  // 6. Department Announcements
  document.getElementById("hod-announce-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("hod-ann-title").value.trim();
    const batch = document.getElementById("hod-ann-batch").value;
    const priority = document.getElementById("hod-ann-priority").value;
    const date = document.getElementById("hod-ann-date").value;
    const desc = document.getElementById("hod-ann-desc").value.trim();

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${title}</strong></td>
      <td>${desc}</td>
      <td>${batch}</td>
      <td><span class="tag">${priority}</span></td>
      <td>${date}</td>
      <td class="action-cell">
        <button class="btn-sm">Edit</button>
        <button class="btn-sm del-row-btn">Delete</button>
      </td>
    `;
    document.getElementById("hod-ann-body").prepend(tr);
    logActivity("Announcement History", `Published "${title}" for ${batch}.`);
    e.target.reset();
  });

  // 7. Faculty Communication
  document.querySelectorAll(".open-fchat-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById("fchat-name").textContent = btn.dataset.name;
    });
  });

  document.getElementById("fchat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("fchat-input");
    if (!input.value.trim()) return;
    const div = document.createElement("div");
    div.className = "msg-bubble msg-hod";
    div.innerHTML = `<div class="msg-meta">You (HOD) &bull; Just now</div><p>${input.value.trim()}</p>`;
    const box = document.getElementById("fchat-box");
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    input.value = "";
  });

  // 8. Student Communication
  document.querySelectorAll(".open-schat-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById("schat-name").textContent = btn.dataset.name;
    });
  });

  document.getElementById("schat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("schat-input");
    if (!input.value.trim()) return;
    const div = document.createElement("div");
    div.className = "msg-bubble msg-hod";
    div.innerHTML = `<div class="msg-meta">You (HOD) &bull; Just now</div><p>${input.value.trim()}</p>`;
    const box = document.getElementById("schat-box");
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    input.value = "";
  });

  // 9. Broadcast / Circulars
  let broadcastMode = "Published Now";
  document.querySelectorAll(".bc-submit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      broadcastMode = btn.dataset.mode;
    });
  });

  document.getElementById("hod-broadcast-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("bc-title").value.trim();
    const audience = document.getElementById("bc-audience").value;
    const priority = document.getElementById("bc-priority").value;
    const dt = document.getElementById("bc-datetime").value || "Immediate";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${title}</strong></td>
      <td>${audience}</td>
      <td><span class="tag">${priority}</span></td>
      <td>${dt}</td>
      <td><span class="tag">${broadcastMode}</span></td>
    `;
    document.getElementById("hod-broadcast-body").prepend(tr);
    logActivity("Broadcast History", `${broadcastMode}: "${title}" (${audience}).`);
    e.target.reset();
  });

  // 10. Timetable Management
  document.getElementById("hod-timetable-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const cls = document.getElementById("tt-class").value;
    const sub = document.getElementById("tt-subject").value.trim();
    const fac = document.getElementById("tt-faculty").value.trim();
    const day = document.getElementById("tt-day").value;
    const time = document.getElementById("tt-time").value.trim();
    const room = document.getElementById("tt-room").value.trim();

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${cls}</td>
      <td>${sub}</td>
      <td>${fac}</td>
      <td>${day}</td>
      <td>${time}</td>
      <td>${room}</td>
    `;
    document.getElementById("hod-timetable-body").prepend(tr);
    logActivity("Timetable Management", `Added ${sub} (${cls}) on ${day} at ${time}.`);
    e.target.reset();
  });

  // Delete Row Helper
  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("del-row-btn")) {
      const row = e.target.closest("tr");
      if (row) row.remove();
    }
  });

  // 11. Notifications Read / Mark All Read
  const notifCountEl = document.getElementById("nav-notif-count");
  function refreshNotifCount() {
    const unread = document.querySelectorAll("#hod-notif-list .notif-item.unread").length;
    notifCountEl.textContent = unread;
  }

  document.getElementById("hod-notif-list").addEventListener("click", (e) => {
    if (e.target.classList.contains("mark-single-read")) {
      const item = e.target.closest(".notif-item");
      item.classList.remove("unread");
      e.target.outerHTML = `<span class="tag">Read</span>`;
      refreshNotifCount();
    }
  });

  document.getElementById("hod-mark-all-read").addEventListener("click", () => {
    document.querySelectorAll("#hod-notif-list .notif-item").forEach(item => {
      item.classList.remove("unread");
      const btn = item.querySelector(".mark-single-read");
      if (btn) btn.outerHTML = `<span class="tag">Read</span>`;
    });
    refreshNotifCount();
  });

  // 12. My Profile & Password Update
  document.getElementById("hod-profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("hdr-hod-name").textContent = document.getElementById("hod-prof-name").value;
    alert("HOD profile updated successfully.");
  });

  document.getElementById("hod-pass-form").addEventListener("submit", (e) => {
    e.preventDefault();
    alert("HOD password updated successfully.");
    e.target.reset();
  });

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
        sessionStorage.setItem("hod_active_section", section);
    }
});

// Restore previously active section
document.addEventListener("DOMContentLoaded", function () {
    const savedSection = sessionStorage.getItem("hod_active_section");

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

// Clear saved section on logout
document.querySelectorAll('form[action*="logout"]').forEach(function (form) {
    form.addEventListener("submit", function () {
        sessionStorage.removeItem("hod_active_section");
    });
});