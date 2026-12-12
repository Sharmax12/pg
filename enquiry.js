// The HTML form also submits directly when JavaScript or tab storage is unavailable.
(() => {
  const form = document.querySelector(".enquiry-form");
  if (!form) return;
  const main = document.querySelector("#main");
  const value = name => form.elements.namedItem(name)?.value || "";
  const key = "habirove.enquiry." + value("kind") + "." + value("listing");
  const fields = ["email", "place", "note", "token", "dinners", "window", "move", "ceiling"];
  const maxAge = 30 * 60 * 1000;
  const feedback = form.querySelector(".draft-state");
  const submit = form.querySelector('button[type="submit"]');

  function forget() {
    try { sessionStorage.removeItem(key); } catch { /* Tab storage is optional. */ }
  }
  function saveDraft() {
    if (value("kind") === "deletion") return;
    const draft = Object.fromEntries(fields.map(name => [name, value(name)]));
    try { sessionStorage.setItem(key, JSON.stringify({ draft, expires: Date.now() + maxAge })); } catch { /* Form still works. */ }
  }
  if (value("kind") === "deletion") forget();
  try {
    const entry = JSON.parse(sessionStorage.getItem(key) || "null");
    if (entry && entry.expires > Date.now() && form.dataset.returned !== "true") {
      for (const name of fields) {
        const input = form.elements.namedItem(name);
        if (input && typeof entry.draft[name] === "string") input.value = entry.draft[name];
      }
      feedback.textContent = "Your unfinished enquiry has been restored.";
    } else if (entry && entry.expires <= Date.now()) forget();
  } catch { forget(); }

  form.addEventListener("input", saveDraft);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    saveDraft();
    if (!navigator.onLine) {
      feedback.textContent = "You’re offline. Reconnect and send this enquiry again.";
      return;
    }
    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    feedback.textContent = "Sending your request…";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.action, {
        method: "POST", body: new URLSearchParams(new FormData(form)), signal: controller.signal,
      });
      if (![201, 409, 422, 503].includes(response.status)) throw new Error("Temporary error");
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      const next = doc.querySelector("#main");
      if (!next) throw new Error("Unexpected response");
      if (response.status === 201 && next.querySelector(".detail-ledger")) {
        forget();
        document.title = doc.title;
        main.replaceChildren(...next.childNodes);
        const heading = main.querySelector("h1");
        heading.tabIndex = -1;
        heading.focus();
        return;
      }
      const returnedForm = next.querySelector(".enquiry-form");
      if (!returnedForm) throw new Error("Temporary error");
      const nextToken = returnedForm.elements.namedItem("token")?.value;
      if (nextToken) form.elements.namedItem("token").value = nextToken;
      saveDraft();
      feedback.textContent = [returnedForm.querySelector(".form-problem")?.textContent,
        ...Array.from(returnedForm.querySelectorAll(".desk-error"), el => el.textContent)].filter(Boolean).join(" ");
      const invalid = returnedForm.querySelector('[aria-invalid="true"]');
      if (invalid) form.elements.namedItem(invalid.name)?.focus();
    } catch {
      feedback.textContent = "We couldn’t confirm receipt. Your details are still here. Retry this request to get its reference.";
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
})();
