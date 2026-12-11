// Full-screen photo viewer: arrows, keyboard, swipe.
(function () {
  let root, stage, counter, caption, items = [], at = 0, lastFocus = null;

  function build() {
    root = document.createElement("div");
    root.className = "rm-lightbox";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Photo viewer");
    root.innerHTML = `
      <button class="rm-lb-close" aria-label="Close">&times;</button>
      <button class="rm-lb-nav rm-lb-prev" aria-label="Previous photo">&#8249;</button>
      <figure class="rm-lb-figure"><div class="rm-lb-stage"></div>
        <figcaption><span class="rm-lb-caption"></span><span class="rm-lb-counter"></span></figcaption></figure>
      <button class="rm-lb-nav rm-lb-next" aria-label="Next photo">&#8250;</button>`;
    document.body.appendChild(root);
    stage = root.querySelector(".rm-lb-stage");
    counter = root.querySelector(".rm-lb-counter");
    caption = root.querySelector(".rm-lb-caption");
    root.querySelector(".rm-lb-close").onclick = close;
    root.querySelector(".rm-lb-prev").onclick = () => go(-1);
    root.querySelector(".rm-lb-next").onclick = () => go(1);
    root.addEventListener("click", (e) => { if (e.target === root) close(); });
    let sx = null;
    root.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    root.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      sx = null;
    });
    document.addEventListener("keydown", (e) => {
      if (!root.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });
  }

  function render() {
    const p = items[at];
    stage.innerHTML = "";
    const frame = document.createElement("div");
    frame.className = "rm-lb-frame";
    frame.style.aspectRatio = p.ratio;
    frame.style.width = `min(${window.innerWidth < 700 ? 92 : 84}vw, ${(window.innerWidth < 700 ? 70 : 78) * p.ratio}vh)`;
    window.RuwaaPhotos.fill(frame, p, { eager: true });
    stage.appendChild(frame);
    caption.textContent = p.catTitle;
    counter.textContent = `${String(at + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
  }

  function go(d) { at = (at + d + items.length) % items.length; render(); }

  function open(list, index) {
    if (!root) build();
    items = list; at = index; lastFocus = document.activeElement;
    render();
    root.classList.add("open");
    document.documentElement.classList.add("rm-noscroll");
    root.querySelector(".rm-lb-close").focus();
  }

  function close() {
    root.classList.remove("open");
    document.documentElement.classList.remove("rm-noscroll");
    if (lastFocus) lastFocus.focus();
  }

  window.RuwaaLightbox = { open, close };
})();
