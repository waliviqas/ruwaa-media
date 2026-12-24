// Full-screen photo viewer: arrows, keyboard and swipe.
(function () {
  let root, stage, items = [], at = 0, lastFocus = null;

  function build() {
    root = document.createElement("div");
    root.className = "viewer";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Photo viewer");
    root.innerHTML = `
      <button class="viewer-close" type="button" aria-label="Close">&times;</button>
      <button class="viewer-nav viewer-prev" type="button" aria-label="Previous photo">&#8249;</button>
      <figure><div class="viewer-stage"></div></figure>
      <button class="viewer-nav viewer-next" type="button" aria-label="Next photo">&#8250;</button>`;
    document.body.appendChild(root);
    stage = root.querySelector(".viewer-stage");
    root.querySelector(".viewer-close").addEventListener("click", close);
    root.querySelector(".viewer-prev").addEventListener("click", () => go(-1));
    root.querySelector(".viewer-next").addEventListener("click", () => go(1));
    // A click anywhere but the photo, the arrows or the close button closes the viewer.
    root.addEventListener("click", (e) => { if (!e.target.closest(".viewer-stage .photo, button")) close(); });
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
    const small = window.innerWidth < 700;
    const frame = document.createElement("div");
    frame.style.aspectRatio = p.ratio;
    frame.style.width = `min(${small ? 92 : 84}vw, ${(small ? 70 : 78) * p.ratio}vh)`;
    window.RuwaaPhotos.fill(frame, p, { eager: true });
    // The roulette's copy shows at once; the sharper one fades in over it once it arrives.
    if (p.full) {
      const big = document.createElement("img");
      big.className = "viewer-full";
      big.alt = "";
      big.decoding = "async";
      big.onload = () => big.classList.add("is-ready");
      big.src = p.full;
      frame.appendChild(big);
    }
    stage.replaceChildren(frame);
  }

  function go(d) { at = (at + d + items.length) % items.length; render(); }

  function open(list, index) {
    if (!root) build();
    items = list;
    at = index;
    lastFocus = document.activeElement;
    render();
    root.classList.add("open");
    document.documentElement.classList.add("noscroll");
    root.querySelector(".viewer-close").focus();
  }

  function close() {
    root.classList.remove("open");
    document.documentElement.classList.remove("noscroll");
    if (lastFocus) lastFocus.focus();
  }

  window.RuwaaViewer = { open, close };
})();
