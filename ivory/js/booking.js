// The booking request form. Every field is required. Nothing is booked automatically:
// the request goes to Ruwaa Media's email and stays pending until the team replies.
(function () {
  const cfg = window.RUWAA_CONFIG;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function init(form) {
    const date = form.querySelector('[name="date"]');
    if (date) date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    const fields = [...form.elements].filter((f) => f.name);
    fields.forEach((f) => {
      f.required = true;
      f.addEventListener("blur", () => check(f));
      f.addEventListener("input", () => { if (f.closest(".field").classList.contains("has-error")) check(f); });
    });

    // Empty date and time boxes look like the other placeholders.
    form.querySelectorAll('input[type="date"], input[type="time"]').forEach((f) => {
      const sync = () => f.classList.toggle("is-empty", !f.value);
      sync();
      f.addEventListener("input", sync);
      f.addEventListener("change", sync);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      send(form, fields);
    });
  }

  function check(f) {
    const v = (f.value || "").trim();
    let msg = "";
    if (!v) msg = "Please fill this in.";
    else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = "Please enter a valid email.";
    else if (f.type === "tel" && v.replace(/\D/g, "").length < 10) msg = "Please enter a number we can call or text.";
    else if (f.name === "date" && f.min && v < f.min) msg = "Please choose a date from today on.";
    else if (f.name === "details" && v.length < 20) msg = "A few sentences helps us understand your event.";
    const wrap = f.closest(".field");
    wrap.classList.toggle("has-error", !!msg);
    wrap.querySelector(".field-error").textContent = msg;
    f.setAttribute("aria-invalid", String(!!msg));
    return !msg;
  }

  async function send(form, fields) {
    const bad = fields.filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    const btn = form.querySelector('[type="submit"]');
    const err = form.querySelector(".form-error");
    btn.disabled = true;
    btn.classList.add("is-sending");
    err.textContent = "";
    if (!cfg.formEndpoint) return done(form, d, false);
    try {
      const r = await fetch(cfg.formEndpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ _subject: subject(d), ...d }),
      });
      if (!r.ok) throw new Error(String(r.status));
      done(form, d, true);
    } catch (e) {
      btn.disabled = false;
      btn.classList.remove("is-sending");
      err.textContent = `Sorry, your request didn't send. Please email us at ${cfg.email}.`;
    }
  }

  function niceDate(s) {
    if (!s) return "";
    const [y, m, day] = s.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  function niceTime(s) {
    if (!s) return "";
    const [h, m] = s.split(":").map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  const subject = (d) => `Booking request: ${d.eventType} on ${niceDate(d.date)}`;

  function done(form, d, sent) {
    const panel = form.parentElement.querySelector("[data-done]");
    panel.querySelector("[data-done-name]").textContent = d.name.trim().split(/\s+/)[0];
    panel.querySelector("[data-done-summary]").textContent = [d.eventType, niceDate(d.date), niceTime(d.time), d.location].join(" · ");
    if (!sent) {
      const status = panel.querySelector(".status");
      status.lastChild.nodeValue = "Preview only";
      status.nextElementSibling.textContent = `Nothing was sent, because this is a preview. On the live site, requests go straight to ${cfg.email}.`;
    }
    form.hidden = true;
    panel.hidden = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }

  document.querySelectorAll("form[data-booking]").forEach(init);
})();
