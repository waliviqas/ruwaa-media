// Small page helpers for Direction B: menu closing and gallery intros.
(function () {
  const root = document.documentElement;
  const toggle = document.querySelector("[data-menu-toggle]");
  const closeMenu = (refocus) => {
    if (!root.classList.contains("menu-open")) return;
    root.classList.remove("menu-open");
    if (toggle) { toggle.setAttribute("aria-expanded", "false"); if (refocus) toggle.focus(); }
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(true); });
  // Otherwise the page stays scroll-locked if the window is widened with the menu open.
  window.matchMedia("(min-width: 961px)").addEventListener("change", (m) => { if (m.matches) closeMenu(false); });

  document.querySelectorAll('.form input[type="date"], .form input[type="time"]').forEach((f) => {
    const sync = () => f.classList.toggle("is-empty", !f.value);
    sync();
    f.addEventListener("input", sync);
    f.addEventListener("change", sync);
    if (f.form) f.form.addEventListener("reset", () => setTimeout(sync));
  });

  const intro = document.querySelector("[data-intro]");
  if (!intro) return;
  const TEXT = {
    all: ["All work", "Weddings, events, sports and photo shoots in one place. Tap any photograph to see it full screen."],
    weddings: ["Weddings", "Nikkahs, mehndis, walimas and receptions. We photograph Muslim weddings most often, and every kind of wedding with the same care."],
    events: ["Events", "Galas, university MSA events and celebrations, covered with discretion and an eye for detail."],
    sports: ["Sports", "Game days, mostly basketball: the speed, the reactions and the moments between plays."],
    shoots: ["Photo Shoots", "Graduation, portraits and brands, planned around you."],
  };
  const title = intro.querySelector("[data-intro-title]");
  const text = intro.querySelector("[data-intro-text]");
  const show = (cat) => { const t = TEXT[cat] || TEXT.all; title.textContent = t[0]; text.textContent = t[1]; };
  const start = (location.hash || "").slice(1);
  show(TEXT[start] ? start : "all");
  document.querySelectorAll("[data-wall-tabs] [data-cat]").forEach((b) => b.addEventListener("click", () => show(b.dataset.cat)));
})();
