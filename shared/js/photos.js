// Builds the photo list for each category: real photos when listed in
// gallery-data.js, otherwise moody black-and-gold placeholders.
(function () {
  const G = window.RUWAA_GALLERY;
  const RATIOS = [4 / 5, 3 / 2, 2 / 3, 1, 4 / 5, 16 / 10, 4 / 5, 3 / 4, 3 / 2, 2 / 3];

  const TONES = {
    weddings: { glow: [232, 201, 135], base: ["#1d1812", "#0b0a08"], accent: [246, 241, 231] },
    events: { glow: [201, 163, 92], base: ["#14191a", "#08090a"], accent: [74, 122, 96] },
    sports: { glow: [214, 186, 128], base: ["#17181b", "#09090a"], accent: [190, 196, 204] },
    shoots: { glow: [222, 180, 120], base: ["#1c1510", "#0a0807"], accent: [240, 220, 190] },
  };

  const ICONS = {
    weddings: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M12 3l1.6 2.2L12 7.4 10.4 5.2z"/>',
    events: '<path d="M12 3l1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-1.8z"/>',
    sports: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>',
    shoots: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="4"/><path d="M8 7l1.5-3h5L16 7"/>',
  };

  function rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function placeholderStyle(cat, i) {
    const t = TONES[cat] || TONES.weddings;
    const r = rng(cat.length * 997 + i * 131 + 7);
    const layers = [];
    // soft bokeh dots
    const dots = 5 + Math.floor(r() * 6);
    for (let d = 0; d < dots; d++) {
      const x = Math.round(r() * 100), y = Math.round(r() * 100), s = 3 + Math.round(r() * 9);
      layers.push(`radial-gradient(circle at ${x}% ${y}%, ${rgba(t.glow, 0.35 + r() * 0.35)} 0, ${rgba(t.glow, 0)} ${s}%)`);
    }
    // main light source and a cooler accent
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
      out.push({
        cat,
        catTitle: c ? c.title : cat,
        index: i,
        src: real[i] || null,
        ratio: RATIOS[(i + cat.length) % RATIOS.length],
        bg: real[i] ? null : placeholderStyle(cat, i),
      });
    }
    return out;
  }

  function all() {
    // Interleave categories so a mixed reel feels varied.
    const lists = G.categories.map((c) => list(c.id));
    const out = [];
    const max = Math.max(...lists.map((l) => l.length));
    for (let i = 0; i < max; i++) lists.forEach((l) => l[i] && out.push(l[i]));
    return out;
  }

  // Renders one photo (or placeholder) into a container element.
  function fill(el, p, opts = {}) {
    el.classList.add("rm-photo");
    if (p.src) {
      const img = document.createElement("img");
      img.src = p.src;
      img.alt = `${p.catTitle} photograph by ${window.RUWAA_CONFIG.businessName}`;
      img.loading = opts.eager ? "eager" : "lazy";
      img.decoding = "async";
      el.appendChild(img);
    } else {
      el.classList.add("rm-ph");
      el.style.backgroundImage = p.bg;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", `${p.catTitle} placeholder ${p.index + 1}`);
      if (opts.icon !== false && ICONS[p.cat]) {
        const ic = document.createElement("span");
        ic.className = "rm-ph-icon";
        ic.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=".8" aria-hidden="true">${ICONS[p.cat]}</svg>`;
        el.appendChild(ic);
      }
      if (opts.label !== false) {
        const tag = document.createElement("span");
        tag.className = "rm-ph-label";
        tag.textContent = `${p.catTitle} · ${String(p.index + 1).padStart(2, "0")}`;
        el.appendChild(tag);
      }
    }
    return el;
  }

  window.RuwaaPhotos = { list, all, fill };
})();
