// Film-strip reel (Home and Galleries): mixed-width photos drifting slowly and endlessly.
// Pauses on hover and keyboard focus, has a pause button, drags and swipes,
// steps with arrows, and a click opens the photo full screen.
(function () {
  const P = window.RuwaaPhotos;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 26; // pixels per second
  const MAX = 14;

  class Reel {
    constructor(el) {
      this.el = el;
      this.vp = el.querySelector("[data-reel-viewport]");
      this.track = el.querySelector("[data-reel-track]");
      this.toggleBtn = el.querySelector("[data-reel-toggle]");
      this.items = [];
      this.o = 0; // how far the strip has moved left, kept within one set's width
      this.v = 0;
      this.fling = 0;
      this.target = null;
      this.setW = 0;
      this.pos = [];
      this.sets = 0;
      this.hover = false;
      this.focused = false;
      this.visible = true;
      this.down = null;
      this.dragging = false;
      this.moved = false;

      el.querySelector("[data-reel-prev]").addEventListener("click", () => this.step(-1));
      el.querySelector("[data-reel-next]").addEventListener("click", () => this.step(1));
      this.toggleBtn.addEventListener("click", () => this.setPaused(!this.paused));
      this.setPaused(reduce);
      this.bind();

      new IntersectionObserver(([e]) => (this.visible = e.isIntersecting)).observe(el);
      let rt;
      window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => this.measure(), 150); });
      if (document.fonts) document.fonts.ready.then(() => this.measure());
      this.last = performance.now();
      requestAnimationFrame((t) => this.tick(t));
    }

    setItems(list) {
      this.items = list.slice(0, MAX);
      this.o = 0;
      this.target = null;
      this.fling = 0;
      this.setW = 0;
      this.build(2);
    }

    // The strip is the same set repeated so it can loop; only the first set is focusable.
    build(sets) {
      this.sets = sets;
      this.track.innerHTML = "";
      for (let s = 0; s < sets; s++) this.items.forEach((p, i) => this.track.appendChild(this.frame(p, i, s > 0)));
      this.measure();
    }

    frame(p, i, clone) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "reel-frame";
      b.dataset.i = i;
      if (clone) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
      b.setAttribute("aria-label", `Open ${p.catTitle} photo ${p.index + 1} full screen`);
      const mat = document.createElement("span");
      mat.className = "reel-mat";
      const ph = document.createElement("span");
      ph.className = "reel-photo";
      ph.style.aspectRatio = p.ratio;
      P.fill(ph, p, { label: false });
      mat.appendChild(ph);
      const cap = document.createElement("span");
      cap.className = "reel-cap";
      const num = document.createElement("b");
      num.textContent = String(i + 1).padStart(2, "0");
      cap.append(num, document.createElement("i"), document.createTextNode(p.catTitle));
      b.append(mat, cap);
      b.addEventListener("click", () => window.RuwaaLightbox.open(this.items, i));
      return b;
    }

    measure() {
      const n = this.items.length;
      const frames = this.track.children;
      if (!n || frames.length < n * 2) return;
      const old = this.setW;
      const x0 = frames[0].offsetLeft;
      const w = frames[n].offsetLeft - x0;
      if (!w) return;
      this.setW = w;
      this.pos = [];
      for (let i = 0; i < n; i++) this.pos.push(frames[i].offsetLeft - x0);
      const need = Math.ceil(this.vp.clientWidth / w) + 1;
      if (need > this.sets) return this.build(need);
      if (old && old !== w) this.o = (this.o / old) * w;
      this.apply();
    }

    inset() { return Math.min(72, this.vp.clientWidth * 0.06); }

    apply() {
      if (!this.setW) return;
      const shift = Math.floor(this.o / this.setW) * this.setW;
      if (shift) {
        this.o -= shift;
        if (this.target !== null) this.target -= shift;
        if (this.down) this.down.o -= shift;
      }
      this.track.style.transform = `translate3d(${-this.o}px,0,0)`;
    }

    goTo(t) {
      this.fling = 0;
      this.target = t;
      if (reduce) { this.o = t; this.target = null; this.apply(); }
    }

    step(dir) {
      if (!this.setW) return;
      const inset = this.inset();
      const cur = (this.target ?? this.o) + inset;
      const cands = [];
      for (const k of [-1, 0, 1, 2]) this.pos.forEach((p) => cands.push(p + k * this.setW));
      cands.sort((a, b) => a - b);
      const next = dir > 0 ? cands.find((p) => p > cur + 2) : cands.reverse().find((p) => p < cur - 2);
      if (next !== undefined) this.goTo(next - inset);
    }

    // Bring a keyboard-focused frame fully into view.
    reveal(f) {
      const L = f.offsetLeft - this.track.children[0].offsetLeft;
      const fw = f.offsetWidth;
      const vw = this.vp.clientWidth;
      const copies = [L - this.setW, L, L + this.setW];
      if (copies.some((x) => x >= this.o && x + fw <= this.o + vw)) return;
      const inset = this.inset();
      const best = copies.reduce((a, b) => (Math.abs(b - inset - this.o) < Math.abs(a - inset - this.o) ? b : a));
      this.goTo(best - inset);
    }

    setPaused(b) {
      this.paused = b;
      this.toggleBtn.classList.toggle("is-paused", b);
      this.toggleBtn.setAttribute("aria-label", b ? "Play the photo reel" : "Pause the photo reel");
      this.toggleBtn.querySelector("[data-reel-toggle-label]").textContent = b ? "Play" : "Pause";
    }

    tick(t) {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      if (this.setW && this.visible && !document.hidden && !this.dragging) {
        if (this.target !== null) {
          const d = this.target - this.o;
          if (Math.abs(d) < 0.5) { this.o = this.target; this.target = null; }
          else this.o += d * Math.min(1, dt * 6);
          this.v = 0;
        } else if (Math.abs(this.fling) > 8) {
          this.o += this.fling * dt;
          this.fling *= Math.pow(0.05, dt);
        } else {
          this.fling = 0;
          const want = this.paused || this.hover || this.focused ? 0 : SPEED;
          this.v += (want - this.v) * Math.min(1, dt * 2.5);
          if (!want && Math.abs(this.v) < 0.5) this.v = 0;
          this.o += this.v * dt;
        }
        this.apply();
      }
      requestAnimationFrame((n) => this.tick(n));
    }

    bind() {
      const vp = this.vp;
      vp.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") this.hover = true; });
      vp.addEventListener("pointerleave", () => (this.hover = false));
      vp.addEventListener("dragstart", (e) => e.preventDefault());

      vp.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        this.down = { x: e.clientX, o: this.o, id: e.pointerId };
        this.lastX = e.clientX;
        this.lastT = e.timeStamp;
        this.vel = 0;
        this.moved = false;
      });
      vp.addEventListener("pointermove", (e) => {
        const d = this.down;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x;
        if (!this.dragging) {
          if (Math.abs(dx) < 6) return;
          this.dragging = this.moved = true;
          this.target = null;
          this.fling = 0;
          this.v = 0;
          // Capture only once a drag starts, so a plain tap still clicks the photo.
          vp.setPointerCapture(e.pointerId);
          this.el.classList.add("is-dragging");
        }
        const ms = Math.max(1, e.timeStamp - this.lastT);
        this.vel = this.vel * 0.6 + (-(e.clientX - this.lastX) / ms) * 1000 * 0.4;
        this.lastX = e.clientX;
        this.lastT = e.timeStamp;
        this.o = d.o - dx;
        this.apply();
      });
      const end = (e) => {
        if (!this.down || e.pointerId !== this.down.id) return;
        if (this.dragging) {
          this.dragging = false;
          this.el.classList.remove("is-dragging");
          const still = e.timeStamp - this.lastT > 90;
          if (!reduce && !still) this.fling = Math.max(-2400, Math.min(2400, this.vel));
        }
        this.down = null;
      };
      vp.addEventListener("pointerup", end);
      vp.addEventListener("pointercancel", end);
      vp.addEventListener("click", (e) => {
        if (this.moved) { e.preventDefault(); e.stopPropagation(); this.moved = false; }
      }, true);

      // Focus can scroll an overflow-hidden box; the strip moves by transform only.
      vp.addEventListener("scroll", () => (vp.scrollLeft = 0));
      this.track.addEventListener("focusin", (e) => {
        const f = e.target.closest(".reel-frame");
        if (!f || !f.matches(":focus-visible")) return;
        this.focused = true;
        vp.scrollLeft = 0;
        this.reveal(f);
      });
      this.track.addEventListener("focusout", (e) => {
        if (!e.relatedTarget || !this.track.contains(e.relatedTarget)) this.focused = false;
      });
      this.track.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const f = e.target.closest(".reel-frame");
        if (!f) return;
        e.preventDefault();
        const n = this.items.length;
        const i = (Number(f.dataset.i) + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
        this.track.children[i].focus();
      });
    }
  }

  // data-chips="<selector>" lets an outside tab group (the Galleries tabs) drive the reel; data-hash starts on the URL's category.
  document.querySelectorAll("[data-reel]").forEach((el) => {
    const r = new Reel(el);
    const show = (cat) => r.setItems(cat === "all" ? P.all() : P.list(cat));
    const hash = (location.hash || "").slice(1);
    let cur = el.hasAttribute("data-hash") && window.RUWAA_GALLERY.categories.some((c) => c.id === hash) ? hash : "all";
    show(cur);
    const group = el.dataset.chips ? document.querySelector(el.dataset.chips) : el.querySelector("[data-reel-chips]");
    const chips = group ? group.querySelectorAll("[data-cat]") : [];
    chips.forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.cat === cur) return;
        cur = b.dataset.cat;
        chips.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (reduce) return show(cur);
        el.classList.add("is-swapping");
        setTimeout(() => { show(cur); el.classList.remove("is-swapping"); }, 260);
      })
    );
  });
})();
