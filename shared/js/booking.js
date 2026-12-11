// Booking request form: checks every field, then sends the request.
// No availability is shown and nothing is booked automatically: every
// request arrives as "pending" and the team replies by email and phone.
(function () {
  function init(form) {
    const cfg = window.RUWAA_CONFIG;
    const date = form.querySelector('[name="date"]');
    if (date) date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    const fields = [...form.querySelectorAll("input, select, textarea")].filter((f) => f.name);
    fields.forEach((f) => {
      f.required = true;
      f.addEventListener("blur", () => check(f));
      f.addEventListener("input", () => f.closest(".rm-field")?.classList.contains("has-error") && check(f));
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const bad = fields.filter((f) => !check(f));
      if (bad.length) { bad[0].focus(); return; }
      const data = Object.fromEntries(new FormData(form));
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      btn.classList.add("is-sending");
      try {
        if (cfg.formEndpoint) {
          const r = await fetch(cfg.formEndpoint, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(Object.assign({ _subject: subject(data) }, data)),
          });
          if (!r.ok) throw new Error("send failed");
        } else {
          window.location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(subject(data))}&body=${encodeURIComponent(body(data))}`;
        }
        done(form, data);
      } catch (err) {
        btn.disabled = false;
        btn.classList.remove("is-sending");
        const msg = form.querySelector(".rm-form-error");
        if (msg) msg.textContent = `Something went wrong sending your request. Please email us at ${cfg.email}.`;
      }
    });
  }

  function check(f) {
    const wrap = f.closest(".rm-field");
    let msg = "";
    const v = (f.value || "").trim();
    if (!v) msg = "This field is required.";
    else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = "Please enter a valid email.";
    else if (f.type === "tel" && v.replace(/\D/g, "").length < 10) msg = "Please enter a phone number we can call or text.";
    else if (f.name === "details" && v.length < 20) msg = "A few sentences helps us understand your event.";
    if (wrap) {
      wrap.classList.toggle("has-error", !!msg);
      const out = wrap.querySelector(".rm-field-error");
      if (out) out.textContent = msg;
    }
    f.setAttribute("aria-invalid", String(!!msg));
    return !msg;
  }

  function nice(d) {
    if (!d.date) return "";
    const [y, m, day] = d.date.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  function time(t) {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  const subject = (d) => `Booking request: ${d.eventType} on ${nice(d)}`;
  const body = (d) =>
    [
      `Name: ${d.name}`, `Email: ${d.email}`, `Phone: ${d.phone}`, "",
      `Event: ${d.eventType}`, `Date: ${nice(d)}`, `Start time: ${time(d.time)}`, `Duration: ${d.duration}`, `Location: ${d.location}`, "",
      "About the event:", d.details,
    ].join("\n");

  function done(form, d) {
    const panel = form.parentElement.querySelector(".rm-form-done");
    if (!panel) return;
    panel.querySelector("[data-done-name]").textContent = d.name.split(" ")[0];
    panel.querySelector("[data-done-summary]").textContent = `${d.eventType} · ${nice(d)} · ${time(d.time)} · ${d.location}`;
    form.hidden = true;
    panel.hidden = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  window.RuwaaBooking = { init };
  document.querySelectorAll("form[data-booking]").forEach(init);
})();
