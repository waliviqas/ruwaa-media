// Direction C: hero reel, panoramic ring, chapter screen.
(function () {
  const P = window.RuwaaPhotos;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ICONS = `<svg class="i-pause" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3" height="12"/><rect x="9" y="1" width="3" height="12"/></svg><svg class="i-play" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1l10 6-10 6z"/></svg>`;
  const pad = (n) => String(n).padStart(2, "0");

  const onScreen = (el, cb, margin = "0px") =>
    new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: margin }).observe(el);

  // Hero: slow crossfading reel with Ken Burns.
  function heroReel(hero) {
    const reel = hero.querySelector(".reel");
    const picks = (hero.dataset.heroReel || "weddings:0,events:2,sports:1,shoots:3,weddings:4").split(",");
    const origins = [["30%", "40%"], ["70%", "30%"], ["50%", "70%"], ["20%", "60%"], ["75%", "65%"]];
    const slides = picks.map((s, i) => {
      const [cat, n] = s.split(":");
      const p = P.list(cat)[Number(n) || 0];
      const el = document.createElement("div");
      el.className = "slide";
      el.style.setProperty("--ox", origins[i % origins.length][0]);
      el.style.setProperty("--oy", origins[i % origins.length][1]);
      el.appendChild(P.fill(document.createElement("div"), p, { label: false, eager: i === 0 }));
      reel.appendChild(el);
      return { el, p };
    });

    const catOut = hero.querySelector("[data-reel-cat]");
    const countOut = hero.querySelector("[data-reel-count]");
    const bar = hero.querySelector(".credits-progress i");
    const btn = hero.querySelector("[data-reel-toggle]");
    const HOLD = 7000;
    let at = 0, elapsed = 0, last = 0, paused = reduce, visible = true;

    const show = (i) => {
      const prev = slides[at];
      at = (i + slides.length) % slides.length;
      if (prev !== slides[at]) {
        prev.el.classList.remove("is-active");
        prev.el.classList.add("is-leaving");
        setTimeout(() => prev.el.classList.remove("is-leaving"), 2700);
      }
      slides[at].el.classList.add("is-active");
      if (catOut) catOut.textContent = slides[at].p.catTitle;
      if (countOut) countOut.textContent = `${pad(at + 1)} / ${pad(slides.length)}`;
      elapsed = 0;
    };
    show(0);

    if (reduce) {
      [btn, bar && bar.parentElement].forEach((n) => n && (n.hidden = true));
      return;
    }

    const setPaused = (p) => {
      paused = p;
      hero.classList.toggle("is-paused", p || !visible);
      if (btn) {
        btn.setAttribute("aria-pressed", String(p));
        btn.setAttribute("aria-label", p ? "Play the slideshow" : "Pause the slideshow");
      }
    };
    if (btn) btn.addEventListener("click", () => setPaused(!paused));
    onScreen(hero, (v) => { visible = v; setPaused(paused); });
    setPaused(false);

    const tick = (t) => {
      const dt = last ? Math.min(100, t - last) : 0;
      last = t;
      if (!paused && visible) {
        elapsed += dt;
        if (elapsed >= HOLD) show(at + 1);
        if (bar) bar.style.transform = `scaleX(${Math.min(1, elapsed / HOLD).toFixed(4)})`;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Panoramic ring: the camera sits inside a cylinder of photos that face inward.
  class CinemaRing {
    constructor(root) {
      this.root = root;
      this.angle = 0;
      this.vel = 0;
      this.cur = 0;
      this.target = null;
      this.paused = reduce;
      this.hover = false;
      this.visible = false;
      this.dirty = true;
      this.src = [];
      this.front = -1;
      this.speed = 3.2;
      root.classList.add("ring");
      root.innerHTML = `<div class="ring-stage"><div class="ring-track"></div></div>
        <div class="ring-bar">
          <p class="ring-caption" aria-hidden="true"></p>
          <div class="ring-ctls">
            <button class="ctl" data-dir="-1" aria-label="Previous photo"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M9.5 1.5L4 7l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
            <button class="ctl" data-toggle aria-pressed="false" aria-label="Pause the reel">${ICONS}</button>
            <button class="ctl" data-dir="1" aria-label="Next photo"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4.5 1.5L10 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
          </div>
          <p class="ring-hint">Drag to look around</p>
        </div>`;
      this.stage = root.querySelector(".ring-stage");
      this.track = root.querySelector(".ring-track");
      this.caption = root.querySelector(".ring-caption");
      this.toggleBtn = root.querySelector("[data-toggle]");
      root.querySelectorAll("[data-dir]").forEach((b) => b.addEventListener("click", () => this.step(Number(b.dataset.dir))));
      this.toggleBtn.addEventListener("click", () => this.setPaused(!this.paused));
      root.addEventListener("keydown", (e) => {
        if (!e.target.classList.contains("ring-card")) return;
        if (e.key === "ArrowRight") { e.preventDefault(); this.step(1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); this.step(-1, true); }
      });
      this.stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") this.hover = true; });
      this.stage.addEventListener("pointerleave", () => (this.hover = false));
      root.addEventListener("focusin", (e) => (this.focusIn = e.target.matches(":focus-visible")));
      root.addEventListener("focusout", () => (this.focusIn = false));
      this.bindDrag();
      onScreen(root, (v) => { this.visible = v; this.dirty = true; }, "100px");
      let rt;
      window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => this.build(), 150); });
      this.setPaused(this.paused);
      this.last = performance.now();
      requestAnimationFrame((t) => this.tick(t));
    }

    setItems(list) {
      this.src = list;
      if (!this.cards) return this.build();
      this.root.classList.add("is-swapping");
      clearTimeout(this.swapT);
      this.swapT = setTimeout(() => { this.build(); this.root.classList.remove("is-swapping"); }, reduce ? 0 : 420);
    }

    build() {
      const W = this.stage.clientWidth || window.innerWidth;
      const n = W < 640 ? 10 : W < 1024 ? 12 : 14;
      const w = Math.round(W < 640 ? W * 0.5 : W < 1024 ? W * 0.26 : Math.min(W * 0.15, 250));
      const h = Math.round(w * 1.25);
      const k = 0.6; // camera sits this fraction of the radius behind the center
      this.n = n;
      this.stepDeg = 360 / n;
      this.R = w / (2 * Math.sin(Math.PI / n) * 0.86);
      this.persp = (1 + k) * this.R;
      this.k = k;
      this.stage.style.height = `${Math.round(h * (W < 640 ? 1.32 : 1.42))}px`;
      this.stage.style.perspective = `${this.persp}px`;
      const shown = this.src.slice(0, Math.min(n, this.src.length));
      this.shown = shown;
      this.track.innerHTML = "";
      this.cards = [];
      if (!shown.length) return;
      for (let i = 0; i < n; i++) {
        const idx = i % shown.length;
        const p = shown[idx];
        const c = document.createElement("button");
        c.className = "ring-card";
        c.setAttribute("aria-label", `Open ${p.catTitle} photo ${p.index + 1}`);
        c.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:rotateY(${-i * this.stepDeg}deg) translateZ(${-this.R}px)`;
        c.appendChild(P.fill(document.createElement("div"), p, { label: false }));
        c.addEventListener("click", (e) => {
          if (this.dragged) { e.preventDefault(); return; }
          window.RuwaaLightbox.open(shown, idx);
        });
        c.addEventListener("focus", () => {
          if (c.matches(":focus-visible")) { this.goTo(i); }
        });
        this.track.appendChild(c);
        this.cards.push({ el: c, p, i });
      }
      this.front = -1;
      this.dirty = true;
      this.apply();
    }

    apply() {
      if (!this.cards || !this.cards.length) return;
      this.track.style.transform = `translateZ(${(this.persp - this.k * this.R).toFixed(2)}px) rotateY(${this.angle.toFixed(3)}deg)`;
      let front = 0, best = 999;
      this.cards.forEach((c) => {
        const phi = ((((this.angle - c.i * this.stepDeg) % 360) + 540) % 360) - 180;
        const a = Math.abs(phi);
        const cos = Math.cos((phi * Math.PI) / 180);
        const hidden = a > 84;
        c.el.style.visibility = hidden ? "hidden" : "visible";
        c.el.style.setProperty("--dim", Math.min(0.88, (1 - cos) * 1.15).toFixed(3));
        c.el.tabIndex = a < this.stepDeg * 1.5 ? 0 : -1;
        if (a < best) { best = a; front = c.i; }
      });
      if (front !== this.front) {
        if (this.front >= 0) this.cards[this.front].el.classList.remove("is-front");
        this.cards[front].el.classList.add("is-front");
        this.front = front;
        const p = this.cards[front].p;
        this.caption.innerHTML = `Now showing <b>${p.catTitle} · ${pad(p.index + 1)}</b>`;
      }
    }

    setPaused(p) {
      this.paused = p;
      this.toggleBtn.setAttribute("aria-pressed", String(p));
      this.toggleBtn.setAttribute("aria-label", p ? "Play the reel" : "Pause the reel");
      if (p) this.snap();
    }

    snap() {
      if (!this.stepDeg) return;
      this.goTo(Math.round(this.angle / this.stepDeg), true);
    }

    // Moves card i (or a slot number) to the front.
    goTo(slot, raw) {
      let t = slot * this.stepDeg;
      if (!raw) {
        const turns = Math.round((this.angle - t) / 360);
        t += turns * 360;
      }
      this.vel = 0;
      if (reduce) { this.angle = t; this.target = null; this.dirty = true; return; }
      this.target = t;
    }

    step(dir) {
      if (!this.stepDeg) return;
      if (!this.paused) this.setPaused(true);
      const base = this.target !== null ? this.target : Math.round(this.angle / this.stepDeg) * this.stepDeg;
      this.goTo(base / this.stepDeg + dir, true);
      if (document.activeElement && document.activeElement.classList.contains("ring-card")) {
        const slot = ((Math.round((this.target ?? this.angle) / this.stepDeg) % this.n) + this.n) % this.n;
        this.cards[slot].el.tabIndex = 0;
        this.cards[slot].el.focus({ preventScroll: true });
      }
    }

    bindDrag() {
      let sx = 0, lx = 0, lt = 0, down = false;
      this.stage.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        down = this.down = true; this.dragged = false; sx = lx = e.clientX; lt = performance.now();
        this.vel = 0;
      });
      window.addEventListener("pointermove", (e) => {
        if (!down) return;
        const now = performance.now();
        const dx = e.clientX - lx;
        if (!this.dragged && Math.abs(e.clientX - sx) > 6) { this.dragged = true; this.target = null; }
        if (this.dragged) {
          // Degrees per pixel so the front card tracks the finger.
          const d = -dx * ((1 + this.k) / this.persp) * (180 / Math.PI);
          this.angle += d;
          this.vel = (d / Math.max(1, now - lt)) * 16;
          this.dirty = true;
        }
        lx = e.clientX; lt = now;
      });
      const end = () => {
        if (!down) return;
        down = this.down = false;
        if (reduce) this.vel = 0;
        if (this.dragged && this.paused && Math.abs(this.vel) <= 0.02) this.snap();
        setTimeout(() => (this.dragged = false), 0);
      };
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    }

    tick(t) {
      const dt = Math.min(64, t - this.last);
      this.last = t;
      if (this.visible && this.cards && this.cards.length) {
        const want = this.paused || this.hover || this.focusIn || this.down || this.target !== null ? 0 : this.speed;
        // Ease to a stop on hover; stop at once when paused or snapping.
        this.cur = this.paused || this.target !== null ? 0 : this.cur + (want - this.cur) * Math.min(1, dt / 500);
        if (this.down) {
          // The pointer drives the angle directly while held.
        } else if (this.target !== null) {
          const d = this.target - this.angle;
          this.angle += d * Math.min(1, dt / 160);
          if (Math.abs(d) < 0.03) { this.angle = this.target; this.target = null; }
          this.dirty = true;
        } else if (Math.abs(this.vel) > 0.02) {
          this.angle += this.vel * (dt / 16);
          this.vel *= Math.pow(0.93, dt / 16);
          if (Math.abs(this.vel) <= 0.02 && this.paused) this.snap();
          this.dirty = true;
        } else if (Math.abs(this.cur) > 0.001) {
          this.angle += (this.cur * dt) / 1000;
          this.dirty = true;
        }
        if (this.dirty) { this.apply(); this.dirty = false; }
      }
      requestAnimationFrame((n) => this.tick(n));
    }
  }

  function chapters(root) {
    const links = root.querySelectorAll("[data-chapter]");
    const frames = root.querySelectorAll("[data-chapter-frame]");
    const show = (id) => {
      links.forEach((l) => l.classList.toggle("is-active", l.dataset.chapter === id));
      frames.forEach((f) => f.classList.toggle("is-active", f.dataset.chapterFrame === id));
    };
    links.forEach((l) => {
      l.addEventListener("pointerenter", () => show(l.dataset.chapter));
      l.addEventListener("focus", () => show(l.dataset.chapter));
    });
  }

  document.querySelectorAll("[data-hero-reel]").forEach(heroReel);

  document.querySelectorAll("[data-cinema-ring]").forEach((el) => {
    const ring = new CinemaRing(el);
    const set = (cat) => ring.setItems(cat === "all" ? P.all() : P.list(cat));
    const hashCat = location.hash.slice(1);
    set(el.hasAttribute("data-hash") && window.RUWAA_GALLERY.categories.some((c) => c.id === hashCat) ? hashCat : el.dataset.cinemaRing || "all");
    const chips = document.querySelector(el.dataset.chips);
    if (chips) {
      chips.querySelectorAll("[data-cat]").forEach((b) =>
        b.addEventListener("click", () => {
          chips.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          set(b.dataset.cat);
        })
      );
    }
  });

  document.querySelectorAll("[data-chapters]").forEach(chapters);

  // Pause decorative CSS motion while it is off-screen.
  document.querySelectorAll("[data-offscreen-pause]").forEach((el) =>
    onScreen(el, (v) => el.classList.toggle("is-offscreen", !v))
  );
})();
