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
});