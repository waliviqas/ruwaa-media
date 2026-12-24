// One section per album Asaad sent, named as he named it: a tab on Galleries and a deck on Home.
// A deck's cover is his photo number `cover`, or his first; `focus` places a tall cover in its card.
// The photos are in js/photo-list.js (made by tools/photos/make.py); a section with no photos shows placeholders.
window.RUWAA_GALLERY = {
  categories: [
    { id: "weddings", title: "Weddings", count: 24, cover: 3 },
    { id: "events", title: "Events", count: 18, cover: 5 },
    { id: "sports", title: "Sports", count: 20, cover: 25 },
    { id: "photoshoots", title: "Photoshoots", count: 18, cover: 2 },
    { id: "grads", title: "Grads", count: 18, cover: 3 },
  ],
  photos: {},
};

(function () {
  const G = window.RUWAA_GALLERY;
  // Photos come in many shapes, so the placeholders do too.
  const RATIOS = [4 / 5, 3 / 2, 2 / 3, 1, 4 / 5, 16 / 10, 4 / 5, 3 / 4, 3 / 2, 2 / 3];
  const TONES = {
    weddings: { glow: [232, 201, 135], base: ["#1d1812", "#0b0a08"], accent: [246, 241, 231] },
    events: { glow: [201, 163, 92], base: ["#14191a", "#08090a"], accent: [74, 122, 96] },
    sports: { glow: [214, 186, 128], base: ["#17181b", "#09090a"], accent: [190, 196, 204] },
    photoshoots: { glow: [222, 180, 120], base: ["#1c1510", "#0a0807"], accent: [240, 220, 190] },
  };
  TONES.team = TONES.photoshoots;

  function rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // Soft out-of-focus lights, the same every visit for a given photo.
  function placeholder(cat, i) {
    const t = TONES[cat] || TONES.weddings;
    const r = rng(cat.length * 997 + i * 131 + 7);
    const layers = [];
    const dots = 5 + Math.floor(r() * 6);
    for (let d = 0; d < dots; d++) {
      const x = Math.round(r() * 100), y = Math.round(r() * 100), s = 3 + Math.round(r() * 9);
      layers.push(`radial-gradient(circle at ${x}% ${y}%, ${rgba(t.glow, 0.35 + r() * 0.35)} 0, ${rgba(t.glow, 0)} ${s}%)`);
    }
    const lx = 20 + Math.round(r() * 60), ly = 15 + Math.round(r() * 50);
    layers.push(`radial-gradient(ellipse at ${lx}% ${ly}%, ${rgba(t.glow, 0.42)} 0, ${rgba(t.glow, 0)} ${38 + Math.round(r() * 22)}%)`);
    layers.push(`radial-gradient(ellipse at ${100 - lx}% ${90 - ly / 2}%, ${rgba(t.accent, 0.12)} 0, ${rgba(t.accent, 0)} 45%)`);
    layers.push(`linear-gradient(${120 + Math.round(r() * 90)}deg, ${t.base[0]}, ${t.base[1]})`);
    return layers.join(",");
  }

  function list(cat) {
    const c = G.categories.find((x) => x.id === cat);
    const real = (G.photos && G.photos[cat]) || [];
    const n = real.length || (c ? c.count : 12);
    const out = [];
    for (let i = 0; i < n; i++) {
      const r = real[i];
      out.push({
        cat,
        catTitle: c ? c.title : cat,
        index: i,
        src: r ? r.src : null,
        full: r ? r.full : null,
        ratio: r ? r.ratio : RATIOS[(i + cat.length) % RATIOS.length],
        bg: r ? null : placeholder(cat, i),
      });
    }
    return out;
  }

  function decks() {
    return G.categories.map((c) => {
      const photos = list(c.id);
      const cover = photos[Math.min(c.cover || 1, photos.length) - 1];
      return { id: c.id, title: c.title, count: photos.length, cover: { ...cover, focus: c.focus } };
    });
  }

  function fill(el, p, opts = {}) {
    el.classList.add("photo");
    if (p.src) {
      const img = document.createElement("img");
      img.src = p.src;
      img.alt = `${p.catTitle} photograph by ${window.RUWAA_CONFIG.name}`;
      img.loading = opts.eager ? "eager" : "lazy";
      img.decoding = "async";
      if (p.focus) img.style.objectPosition = p.focus;
      el.appendChild(img);
      return el;
    }
    el.classList.add("ph");
    el.style.backgroundImage = p.bg;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", `${p.catTitle} photo ${p.index + 1} (placeholder)`);
    if (opts.label) {
      const tag = document.createElement("span");
      tag.className = "ph-label";
      tag.textContent = `${p.catTitle} · ${String(p.index + 1).padStart(2, "0")}`;
      el.appendChild(tag);
    }
    return el;
  }

  window.RuwaaPhotos = { list, decks, fill };
})();
