// The photo roulette: a slowly turning 3D ring of photos.
// It pauses on hover, can be stopped, dragged, stepped with arrows,
// and a click opens the photo full screen.
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  class Roulette {
    constructor(el, opts = {}) {
      this.el = el;
      this.opts = Object.assign({ cards: 16, speed: 7, widthRatio: 0.145, minW: 140, maxW: 236, spacing: 1.16, tilt: 0 }, opts);
      this.angle = 0;
      this.vel = 0;
      this.paused = reduce;
      this.hover = false;
      this.visible = true;
      this.target = null;
      this.items = [];
      el.classList.add("rm-roulette");
      el.innerHTML = `<div class="rm-roulette-stage"><div class="rm-roulette-ring"></div></div>
        <div class="rm-roulette-controls">
          <button class="rm-rc rm-rc-prev" aria-label="Previous photo">&#8592;</button>
          <button class="rm-rc rm-rc-toggle" aria-label="Pause the roulette" aria-pressed="false"><span class="rm-rc-pause"></span></button>
          <button class="rm-rc rm-rc-next" aria-label="Next photo">&#8594;</button>
        </div>`;
      this.stage = el.querySelector(".rm-roulette-stage");
      this.ring = el.querySelector(".rm-roulette-ring");
      this.toggleBtn = el.querySelector(".rm-rc-toggle");
      el.querySelector(".rm-rc-prev").onclick = () => this.step(1);
      el.querySelector(".rm-rc-next").onclick = () => this.step(-1);
      this.toggleBtn.onclick = () => this.setPaused(!this.paused);
      this.setPaused(this.paused);
      this.bindDrag();
      this.stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") this.hover = true; });
      this.stage.addEventListener("pointerleave", () => (this.hover = false));
      new IntersectionObserver(([en]) => (this.visible = en.isIntersecting)).observe(el);
      window.addEventListener("resize", () => this.layout());
      this.last = performance.now();
      requestAnimationFrame((t) => this.tick(t));
    }

    setItems(list) {
      let items = list.slice(0, this.opts.cards);
      while (items.length < 8 && list.length) items = items.concat(list).slice(0, 8);
      this.items = items;
      this.ring.innerHTML = "";
      this.cards = items.map((p, i) => {
        const c = document.createElement("button");
        c.className = "rm-roulette-card";
        c.setAttribute("aria-label", `Open ${p.catTitle} photo ${p.index + 1}`);
        const inner = document.createElement("div");
        window.RuwaaPhotos.fill(inner, p, { label: this.opts.labels !== false });
        c.appendChild(inner);
        c.addEventListener("click", (e) => {
          if (this.dragged) { e.preventDefault(); return; }
          window.RuwaaLightbox.open(items, i);
        });
        this.ring.appendChild(c);
        return c;
      });
      this.layout();
      this.el.classList.remove("rm-swap");
      void this.el.offsetWidth;
      this.el.classList.add("rm-swap");
    }

    layout() {
      if (!this.cards) return;
      const n = this.cards.length;
      let w = Math.max(this.opts.minW, Math.min(this.opts.maxW, this.el.clientWidth * this.opts.widthRatio));
      if (this.opts.cardVh) w = Math.max(this.opts.minW, Math.min(w, (window.innerHeight * this.opts.cardVh) / 1.25));
      const h = w * 1.25;
      this.stepDeg = 360 / n;
      this.radius = (w * this.opts.spacing) / (2 * Math.tan(Math.PI / n));
      this.stage.style.height = `${h * (this.opts.stageRatio || 1.18)}px`;
      this.stage.style.perspective = `${this.radius * (this.opts.depth || 2.2)}px`;
      this.cards.forEach((c, i) => {
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
        c.style.marginLeft = `${-w / 2}px`;
        c.style.marginTop = `${-h / 2}px`;
        c.style.transform = `rotateY(${i * this.stepDeg}deg) translateZ(${this.radius}px)`;
      });
      this.apply();
    }

    apply() {
      this.ring.style.transform = `translateZ(${-this.radius}px) rotateX(${this.opts.tilt}deg) rotateY(${this.angle}deg)`;
      this.cards.forEach((c, i) => {
        let th = (((i * this.stepDeg + this.angle) % 360) + 540) % 360 - 180;
        const f = Math.cos((th * Math.PI) / 180);
        const edge = window.innerWidth < 480 && this.opts.edgeMobile != null ? this.opts.edgeMobile : (this.opts.edge != null ? this.opts.edge : 0.05);
        const vis = Math.max(0, (f - edge) / (1 - edge));
        c.style.opacity = (vis <= 0 && edge > 0.05 ? 0 : 0.05 + 0.95 * Math.pow(vis, 1.4)).toFixed(3);
        c.style.visibility = vis <= 0 && edge > 0.05 ? "hidden" : "";
        c.style.filter = `brightness(${(0.45 + 0.55 * vis).toFixed(3)})`;
        c.tabIndex = f > 0.85 ? 0 : -1;
        c.classList.toggle("is-front", Math.abs(th) < this.stepDeg / 2);
      });
    }

    setPaused(p) {
      this.paused = p;
      this.toggleBtn.setAttribute("aria-pressed", String(p));
      this.toggleBtn.setAttribute("aria-label", p ? "Play the roulette" : "Pause the roulette");
      this.toggleBtn.classList.toggle("is-paused", p);
      this.el.classList.toggle("is-paused", p);
      if (p) this.snap();
    }

    snap() {
      if (!this.stepDeg) return;
      this.target = Math.round(this.angle / this.stepDeg) * this.stepDeg;
    }

    step(dir) {
      const base = this.target !== null ? this.target : Math.round(this.angle / this.stepDeg) * this.stepDeg;
      this.target = base + dir * this.stepDeg;
      if (!this.paused) this.setPaused(true);
    }

    bindDrag() {
      let sx = 0, lx = 0, lt = 0, down = false;
      this.stage.addEventListener("pointerdown", (e) => {
        down = true; this.dragged = false; sx = lx = e.clientX; lt = performance.now();
        this.vel = 0; this.target = null;
      });
      window.addEventListener("pointermove", (e) => {
        if (!down) return;
        const dx = e.clientX - lx, now = performance.now();
        if (Math.abs(e.clientX - sx) > 6) this.dragged = true;
        if (this.dragged) {
          this.angle += dx * 0.22;
          this.vel = (dx * 0.22) / Math.max(1, now - lt) * 16;
          this.apply();
        }
        lx = e.clientX; lt = now;
      });
      window.addEventListener("pointerup", () => {
        if (!down) return;
        down = false;
        if (this.dragged && this.paused) setTimeout(() => this.snap(), 350);
        setTimeout(() => (this.dragged = false), 0);
      });
    }

    tick(t) {
      const dt = Math.min(64, t - this.last);
      this.last = t;
      if (this.visible && this.cards) {
        if (this.target !== null) {
          const d = this.target - this.angle;
          this.angle += d * Math.min(1, dt / 120);
          if (Math.abs(d) < 0.05) { this.angle = this.target; this.target = null; }
        } else if (Math.abs(this.vel) > 0.02) {
          this.angle += this.vel * (dt / 16);
          this.vel *= Math.pow(0.94, dt / 16);
          if (Math.abs(this.vel) <= 0.02 && this.paused) this.snap();
        } else if (!this.paused && !this.hover) {
          this.angle -= (this.opts.speed * dt) / 1000;
        }
        this.apply();
      }
      requestAnimationFrame((n) => this.tick(n));
    }
  }

  window.RuwaaRoulette = Roulette;
})();
