// Noir-only touches: the opening curtain (once per visit) and the gallery heading.
(function () {
  const curtain = document.querySelector("[data-curtain]");
  if (curtain) {
    const seen = sessionStorage.getItem("rm-curtain");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) {
      curtain.remove();
    } else {
      sessionStorage.setItem("rm-curtain", "1");
      document.documentElement.classList.add("rm-noscroll");
      const lift = () => {
        curtain.classList.add("is-lifting");
        document.documentElement.classList.remove("rm-noscroll");
        setTimeout(() => curtain.remove(), 1200);
      };
      setTimeout(lift, 1700);
      curtain.addEventListener("click", lift, { once: true });
    }
  }

  const head = document.querySelector("[data-wall-head]");
  const tabs = document.querySelector("[data-wall-tabs]");
  if (head && tabs) {
    const G = window.RUWAA_GALLERY;
    const show = (cat) => {
      const c = G.categories.find((x) => x.id === cat);
      head.querySelector("h2").textContent = c ? c.title : "All work";
      head.querySelector("p").textContent = c ? c.blurb : "A selection from every collection.";
    };
    const current = tabs.querySelector('[aria-pressed="true"]');
    show(current ? current.dataset.cat : "all");
    if (current) tabs.scrollLeft = current.offsetLeft - (tabs.clientWidth - current.offsetWidth) / 2;
    tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) show(b.dataset.cat); });
  }
})();

// Soft fade between pages of the site.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || url.protocol === "mailto:") return;
    e.preventDefault();
    document.body.classList.add("is-leaving");
    setTimeout(() => (location.href = url.href), 320);
  });
  window.addEventListener("pageshow", () => document.body.classList.remove("is-leaving"));
})();
