// The Home roulette: Asaad's albums as decks of cards, drifting slowly and endlessly.
// It scrolls like any strip (finger, trackpad, Shift and the mouse wheel) and a mouse can drag it.
// The drift stops on hover and while someone scrolls; tapping a deck opens its album on Galleries.
(function () {
  const P = window.RuwaaPhotos;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 26; // pixels per second
  const MAX = 14;
  const REST = 1500; // milliseconds after someone stops scrolling before the drift comes back

  class Reel {
    constructor(el) {
      this.el = el;
      this.win = el.querySelector("[data-reel-window]");
      this.track = el.querySelector("[data-reel-track]");
      this.items = [];
      // Where the strip is, to a fraction of a pixel: the window scrolls whole pixels
      // and the track is nudged by the rest, so the slow drift stays smooth.
      this.pos = 0;
      this.shown = 0;
      this.v = 0;
      this.fling = 0;
      this.target = null;
      this.setW = 0;
      this.starts = [];
      this.sets = 0;
      this.mid = 0;
      this.hover = false;
      this.focused = false;
      this.touching = false;
      this.visible = true;
      this.down = null;
      this.dragging = false;
      this.moved = false;
      this.userAt = -Infinity;

      el.querySelector("[data-reel-prev]").addEventListener("click", () => this.step(-1));
      el.querySelector("[data-reel-next]").addEventListener("click", () => this.step(1));
      this.paused = reduce;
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
      this.target = null;
      this.fling = 0;
      this.build(this.sets || 5, 0);
    }

    // One set of photos repeated so the strip can loop. The middle set is the real one: only it
    // can be focused, and the strip moves back into it (an invisible jump) whenever nobody is scrolling.
    build(sets, within) {
      this.sets = sets;
      this.mid = (sets - 1) >> 1;
      this.track.replaceChildren();
      for (let s = 0; s < sets; s++) this.items.forEach((p, i) => this.track.appendChild(this.frame(p, i, s !== this.mid)));
      this.setW = 0;
      this.measure(within);
    }

    // An album as a deck of cards, the cover on top and two cards fanned behind it, linking to its gallery.
    frame(d, i, clone) {
      const b = document.createElement("a");
      b.className = "reel-frame deck";
      b.dataset.i = i;
      if (clone) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
      b.href = `galleries.html#${d.id}`;
      b.draggable = false;
      b.setAttribute("aria-label", `Open the ${d.title} gallery, ${d.count} photographs`);
      const body = document.createElement("span");
      body.className = "deck-body";
      for (let k = 0; k < 2; k++) {
        const card = document.createElement("span");
        card.className = "deck-card";
        body.appendChild(card);
      }
      const cover = document.createElement("span");
      cover.className = "deck-cover";
      P.fill(cover, d.cover);
      body.appendChild(cover);
      const title = document.createElement("span");
      title.className = "deck-title";
      title.textContent = d.title;
      b.append(body, title);
      return b;
    }

    measure(within) {
      const n = this.items.length;
      const frames = this.track.children;
      if (!n || frames.length < n * 2) return;
      const x = (f) => f.getBoundingClientRect().left;
      const x0 = x(frames[0]);
      const w = x(frames[n]) - x0;
      if (!w) return;
      const sets = 2 * Math.ceil(this.win.clientWidth / w) + 3;
      if (w === this.setW && sets === this.sets) return;
      if (within === undefined) within = this.setW ? (this.pos - this.mid * this.setW) / this.setW : 0;
      within -= Math.floor(within);
      if (sets !== this.sets) return this.build(sets, within);
      this.setW = w;
      this.starts = [];
      for (let i = 0; i < n; i++) this.starts.push(x(frames[i]) - x0);
      this.pos = (this.mid + within) * w;
      this.target = null;
      this.apply();
    }

    inset() { return Math.min(72, this.win.clientWidth * 0.06); }

    wrap() {
      const lo = this.mid * this.setW;
      let shift = 0;
      while (this.pos + shift < lo) shift += this.setW;
      while (this.pos + shift >= lo + this.setW) shift -= this.setW;
      if (!shift) return;
      this.pos += shift;
      if (this.target !== null) this.target += shift;
      if (this.down) this.down.pos += shift;
    }

    apply() {
      if (!this.setW) return;
      const whole = Math.floor(this.pos);
      if (this.win.scrollLeft !== whole) this.win.scrollLeft = whole;
      this.shown = this.win.scrollLeft;
      const rest = this.pos - this.shown;
      this.track.style.transform = rest ? `translate3d(${-rest}px,0,0)` : "";
    }

    goTo(t) {
      this.fling = 0;
      this.target = t;
      if (reduce) { this.pos = t; this.target = null; this.wrap(); this.apply(); }
    }

    step(dir) {
      if (!this.setW) return;
      this.userAt = -Infinity;
      const inset = this.inset();
      const cur = (this.target ?? this.pos) + inset;
      const cands = [];
      for (let s = 0; s < this.sets; s++) this.starts.forEach((p) => cands.push(p + s * this.setW));
      const next = dir > 0 ? cands.find((p) => p > cur + 2) : cands.reverse().find((p) => p < cur - 2);
      if (next !== undefined) this.goTo(next - inset);
    }

    tick(t) {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      if (this.setW && this.visible && !document.hidden) {
        const at = this.win.scrollLeft;
        if (Math.abs(at - this.shown) > 1) {
          // A finger, trackpad, scroll bar or keyboard focus moved the strip.
          this.userAt = t;
          this.pos = this.shown = at;
          this.target = null;
          this.fling = 0;
          this.v = 0;
          this.track.style.transform = "";
        }
        if (!this.touching && !this.dragging && t - this.userAt > REST) this.move(dt);
      }
      requestAnimationFrame((n) => this.tick(n));
    }

    move(dt) {
      if (this.target !== null) {
        const d = this.target - this.pos;
        if (Math.abs(d) < 0.5) { this.pos = this.target; this.target = null; }
        else this.pos += d * Math.min(1, dt * 6);
        this.v = 0;
      } else if (Math.abs(this.fling) > 8) {
        this.pos += this.fling * dt;
        this.fling *= Math.pow(0.05, dt);
      } else {
        this.fling = 0;
        const want = this.paused || this.hover || this.focused ? 0 : SPEED;
        this.v += (want - this.v) * Math.min(1, dt * 2.5);
        if (!want && Math.abs(this.v) < 0.5) this.v = 0;
        this.pos += this.v * dt;
      }
      this.wrap();
      this.apply();
    }

    bind() {
      const win = this.win;
      win.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") this.hover = true; });
      win.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") this.hover = false; });
      win.addEventListener("dragstart", (e) => e.preventDefault());

      // Fingers scroll the strip natively; the drift just waits while one is down.
      win.addEventListener("touchstart", () => (this.touching = true), { passive: true });
      const lift = () => { this.touching = false; this.userAt = performance.now(); };
      win.addEventListener("touchend", lift, { passive: true });
      win.addEventListener("touchcancel", lift, { passive: true });

      win.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        this.down = { x: e.clientX, pos: this.pos, id: e.pointerId };
        this.lastX = e.clientX;
        this.lastT = e.timeStamp;
        this.vel = 0;
        this.moved = false;
      });
      win.addEventListener("pointermove", (e) => {
        const d = this.down;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x;
        if (!this.dragging) {
          if (Math.abs(dx) < 6) return;
          this.dragging = this.moved = true;
          this.target = null;
          this.fling = 0;
          this.v = 0;
          // Capture only once a drag starts, so a plain click still opens the photo.
          win.setPointerCapture(e.pointerId);
          this.el.classList.add("is-dragging");
        }
        const ms = Math.max(1, e.timeStamp - this.lastT);
        this.vel = this.vel * 0.6 + (-(e.clientX - this.lastX) / ms) * 1000 * 0.4;
        this.lastX = e.clientX;
        this.lastT = e.timeStamp;
        this.pos = d.pos - dx;
        this.wrap();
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
      win.addEventListener("pointerup", end);
      win.addEventListener("pointercancel", end);
      win.addEventListener("click", (e) => {
        if (this.moved) { e.preventDefault(); e.stopPropagation(); this.moved = false; }
      }, true);

      this.track.addEventListener("focusin", (e) => {
        const f = e.target.closest(".reel-frame");
        if (f && f.matches(":focus-visible")) this.focused = true;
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
        this.track.children[this.mid * n + i].focus();
      });
    }
  }

  window.RuwaaReel = Reel;
})();
