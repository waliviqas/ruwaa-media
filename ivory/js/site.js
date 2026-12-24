// Page wiring: header, phone menu, contact links, fade-ins, photo slots,
// the Home roulette, and the Galleries tabs.
(function () {
  const cfg = window.RUWAA_CONFIG;
  const G = window.RUWAA_GALLERY;
  const P = window.RuwaaPhotos;
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hero = document.querySelector(".hero");
  if (hero && !reduce && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${e.clientX - r.left}px`);
      hero.style.setProperty("--my", `${e.clientY - r.top}px`);
      hero.classList.add("is-lit");
    });
    hero.addEventListener("pointerleave", () => hero.classList.remove("is-lit"));
  }

  const header = document.querySelector("[data-header]");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = document.querySelector("[data-menu-toggle]");
  const setMenu = (open) => {
    root.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
  document.querySelectorAll("[data-menu] a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
  });
  // Otherwise the page stays locked if the window is widened with the menu open.
  window.matchMedia("(min-width: 961px)").addEventListener("change", (m) => { if (m.matches) setMenu(false); });

  // Links come from config.js. Empty ones are removed, except the logos at the top,
  // which stay (pointing nowhere) until the real link is added.
  document.querySelectorAll("[data-link]").forEach((a) => {
    const k = a.dataset.link;
    if (k === "email") {
      a.href = `mailto:${cfg.email}`;
      if (a.hasAttribute("data-show")) a.textContent = cfg.email;
    } else if (cfg[k]) a.href = cfg[k];
    else if (a.hasAttribute("data-keep")) { a.removeAttribute("target"); a.addEventListener("click", (e) => e.preventDefault()); }
    else a.remove();
  });
  document.querySelectorAll("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  const watch = (el) => el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
  watch(document);

  // Single photos: <div data-photo="weddings:3">
  document.querySelectorAll("[data-photo]").forEach((el) => {
    const [cat, i] = el.dataset.photo.split(":");
    const p = P.list(cat)[Number(i) || 0];
    if (p) P.fill(el, p);
  });

  const gallery = document.querySelector("[data-gallery]");
  document.querySelectorAll("[data-reel][data-decks]").forEach((el) => new window.RuwaaReel(el).setItems(P.decks()));
  if (!gallery) return;

  // Galleries: one tab per section, each showing its whole album top to bottom.
  const tabs = document.querySelector("[data-tabs]");
  const wall = gallery.querySelector("[data-wall]");
  const title = gallery.querySelector("[data-gallery-title]");

  G.categories.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.cat = c.id;
    b.textContent = c.title;
    tabs.appendChild(b);
  });

  function drawWall(list) {
    wall.replaceChildren();
    list.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "wall-item";
      b.setAttribute("aria-label", `Open ${p.catTitle} photo ${p.index + 1} full screen`);
      b.setAttribute("data-reveal", "");
      b.style.setProperty("--d", `${(i % 3) * 80}ms`);
      const ph = document.createElement("span");
      ph.style.aspectRatio = p.ratio;
      P.fill(ph, p, { label: true });
      b.appendChild(ph);
      b.addEventListener("click", () => window.RuwaaViewer.open(list, i));
      wall.appendChild(b);
    });
    watch(wall);
  }

  function show(cat) {
    const c = G.categories.find((x) => x.id === cat);
    const list = P.list(cat);
    title.textContent = c.title;
    tabs.querySelectorAll("[data-cat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
    // On a screen too narrow for every tab, bring the chosen one into view.
    const on = tabs.querySelector(`[data-cat="${cat}"]`);
    tabs.scrollLeft += on.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - on.offsetWidth) / 2;
    drawWall(list);
  }

  const fromHash = (location.hash || "").slice(1);
  let current = G.categories.some((c) => c.id === fromHash) ? fromHash : G.categories[0].id;
  show(current);

  tabs.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b || b.dataset.cat === current) return;
    current = b.dataset.cat;
    history.replaceState(null, "", `#${current}`);
    if (reduce) return show(current);
    gallery.classList.add("is-swapping");
    setTimeout(() => { show(current); gallery.classList.remove("is-swapping"); }, 300);
  });
})();
