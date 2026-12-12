document.addEventListener("DOMContentLoaded", () => {
  // 1. Current Date Set Karna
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

  // 2. Dynamic Section Switching (Sirf active section dikhega, baaki hide)
  const navButtons = document.querySelectorAll(".nav-btn");
  const sections = document.querySelectorAll(".view-section");

  function switchSection(targetId) {
    sections.forEach(sec => {
      sec.classList.toggle("active", sec.id === targetId);
    });

    navButtons.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.target === targetId);
    });
  }

  navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      switchSection(btn.dataset.target);
    });
  });

  // 3. Quick Action Buttons se seedha us section par jump karna
  const jumpButtons = document.querySelectorAll("[data-jump]");
  jumpButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      switchSection(btn.dataset.jump);
    });
  });

  // Principal Grievance Backend Integration
  const principalGrievanceBody =
    document.getElementById("principal-grievance-body");

  function getPrincipalCSRF() {
    const cookie = document.cookie.split("; ")
      .find(row => row.startsWith("csrftoken="));

    return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
  }

  async function loadPrincipalGrievances() {
    if (!principalGrievanceBody) return;

    principalGrievanceBody.innerHTML =
      '<tr><td colspan="8">Loading grievances...</td></tr>';

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch("/api/grievances/", {
        credentials: "same-origin",
        headers: token ? { "Authorization": `Token ${token}` } : {}
      });

      if (!response.ok) throw new Error("Could not load grievances.");

      const data = await response.json();
      const grievances = Array.isArray(data) ? data : data.results || [];

      principalGrievanceBody.replaceChildren();

      if (!grievances.length) {
        principalGrievanceBody.innerHTML =
          '<tr><td colspan="8">No grievances found.</td></tr>';
        return;
      }

      grievances.forEach(item => {
        const row = document.createElement("tr");
        row.dataset.id = item.id;

        const values = [
          "#" + item.id,
          item.student_username || "Student",
          item.grievance_type === "COLLEGE" ? "College" : "Department",
          item.subject || "-",
          item.department || "-",
          item.priority || "-",
          item.status || "-"
        ];

        values.forEach(value => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });

        const action = document.createElement("td");

        if (item.grievance_type === "COLLEGE") {
          const select = document.createElement("select");
          select.className = "principal-grievance-status";

          [
            ["PENDING", "Pending"],
            ["IN_PROGRESS", "In Progress"],
            ["RESOLVED", "Resolved"],
            ["REJECTED", "Rejected"]
          ].forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            select.appendChild(option);
          });

          select.value = item.status;
          action.appendChild(select);
        } else {
          action.textContent = "Handled by Department";
        }

        row.appendChild(action);
        principalGrievanceBody.appendChild(row);
      });

    } catch (error) {
      console.error(error);
      principalGrievanceBody.innerHTML =
        '<tr><td colspan="8">Unable to load grievances.</td></tr>';
    }
  }

  if (principalGrievanceBody) {
    principalGrievanceBody.addEventListener("change", async event => {
      if (!event.target.classList.contains("principal-grievance-status")) return;

      const row = event.target.closest("tr");
      const select = event.target;
      const newStatus = select.value;

      select.disabled = true;

      try {
        const token = localStorage.getItem("authToken");
        const response = await fetch(
          `/api/grievances/${row.dataset.id}/`,
          {
            method: "PATCH",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              "X-CSRFToken": getPrincipalCSRF(),
              ...(token ? { "Authorization": `Token ${token}` } : {})
            },
            body: JSON.stringify({ status: newStatus })
          }
        );

        if (!response.ok) throw new Error("Status update failed.");

        row.children[6].textContent = newStatus;

      } catch (error) {
        alert("Unable to update grievance status.");
        loadPrincipalGrievances();
      } finally {
        select.disabled = false;
      }
    });

    loadPrincipalGrievances();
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
        sessionStorage.setItem("principal_active_section", section);
    }
});

document.addEventListener("DOMContentLoaded", function () {
    const savedSection = sessionStorage.getItem("principal_active_section");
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
        sessionStorage.removeItem("principal_active_section");
    });
});