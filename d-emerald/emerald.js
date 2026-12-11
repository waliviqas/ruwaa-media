// Emerald: the crossfading photos inside the hero arch.
(function () {
  const arch = document.querySelector("[data-arch-slides]");
  if (!arch) return;
  const P = window.RuwaaPhotos;
  const picks = [P.list("weddings")[2], P.list("events")[1], P.list("weddings")[5], P.list("shoots")[2], P.list("sports")[3]];
  const slides = picks.map((p, i) => {
    const s = document.createElement("div");
    s.className = "slide" + (i === 0 ? " on" : "");
    const inner = document.createElement("div");
    P.fill(inner, p, { label: false, eager: i === 0 });
    s.appendChild(inner);
    arch.prepend(s);
    return s;
  });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let at = 0, visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(arch);
  setInterval(() => {
    if (!visible || document.hidden) return;
    slides[at].classList.remove("on");
    at = (at + 1) % slides.length;
    slides[at].classList.add("on");
  }, 4800);
})();
