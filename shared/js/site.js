// Page wiring shared by every design: header, mobile menu, scroll reveals,
// contact links, roulettes, gallery walls and category covers.
(function () {
  const cfg = window.RUWAA_CONFIG;
  const P = window.RuwaaPhotos;
  const G = window.RUWAA_GALLERY;

  // Header turns solid after scrolling.
  const header = document.querySelector("[data-header]");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Mobile menu.
  const toggle = document.querySelector("[data-menu-toggle]");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = document.documentElement.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll("[data-menu] a").forEach((a) =>
      a.addEventListener("click", () => document.documentElement.classList.remove("menu-open"))
    );
  }

  // Contact links from config.
  document.querySelectorAll("[data-link]").forEach((a) => {
    const k = a.dataset.link;
    if (k === "email") { a.href = `mailto:${cfg.email}`; if (a.hasAttribute("data-show")) a.textContent = cfg.email; }
    else if (cfg[k]) a.href = cfg[k];
    else a.remove();
  });
  document.querySelectorAll("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));

  // Scroll reveals.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  const watch = (root) => root.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
  watch(document);

  // Single photo slots: <div data-photo="weddings:3">
  document.querySelectorAll("[data-photo]").forEach((el) => {
    const [cat, i] = el.dataset.photo.split(":");
    const p = P.list(cat)[Number(i) || 0];
    if (p) P.fill(el, p, { label: el.dataset.label !== "off" });
  });

  // Roulettes with category filter chips.
  document.querySelectorAll("[data-roulette]").forEach((el) => {
    const opts = el.dataset.rouletteOpts ? JSON.parse(el.dataset.rouletteOpts) : {};
    const r = new window.RuwaaRoulette(el, opts);
    const set = (cat) => r.setItems(cat === "all" ? P.all() : P.list(cat));
    const hashCat = (location.hash || "").slice(1);
    const first = el.hasAttribute("data-hash") && G.categories.some((c) => c.id === hashCat) ? hashCat : el.dataset.roulette || "all";
    set(first);
    const chips = document.querySelector(el.dataset.chips || "[data-roulette-chips]");
    if (chips) {
      chips.querySelectorAll("[data-cat]").forEach((b) =>
        b.addEventListener("click", () => {
          chips.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          set(b.dataset.cat);
        })
      );
    }
  });

  // Gallery wall (mixed sizes) with tabs.
  document.querySelectorAll("[data-wall]").forEach((wall) => {
    const tabs = document.querySelector(wall.dataset.tabs || "[data-wall-tabs]");
    const counter = document.querySelector("[data-wall-count]");
    const draw = (cat) => {
      const list = cat === "all" ? P.all() : P.list(cat);
      wall.innerHTML = "";
      list.forEach((p, i) => {
        const b = document.createElement("button");
        b.className = "rm-wall-item";
        b.setAttribute("data-reveal", "");
        b.style.setProperty("--d", `${(i % 6) * 60}ms`);
        b.setAttribute("aria-label", `Open ${p.catTitle} photo ${p.index + 1}`);
        const inner = document.createElement("div");
        inner.style.aspectRatio = p.ratio;
        P.fill(inner, p);
        b.appendChild(inner);
        b.addEventListener("click", () => window.RuwaaLightbox.open(list, i));
        wall.appendChild(b);
      });
      if (counter) counter.textContent = `${list.length} photographs`;
      watch(wall);
    };
    const start = (location.hash || "").slice(1);
    const initial = G.categories.some((c) => c.id === start) ? start : wall.dataset.wall || "all";
    draw(initial);
    if (tabs) {
      tabs.querySelectorAll("[data-cat]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.cat === initial));
        b.addEventListener("click", () => {
          tabs.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          history.replaceState(null, "", b.dataset.cat === "all" ? location.pathname : `#${b.dataset.cat}`);
          draw(b.dataset.cat);
        });
      });
    }
  });
})();
