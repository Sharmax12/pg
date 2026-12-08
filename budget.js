(() => {
  const form = document.getElementById("budget-form");
  if (!form) return;
  const fields = ["rent", "deposit", "food", "electricity", "laundry", "other"];
  const monthlyOutput = document.getElementById("monthly-total");
  const upfrontOutput = document.getElementById("upfront-total");
  const status = document.getElementById("budget-status");
  const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value / 100);
  function read(key) {
    const input = document.getElementById("budget-" + key);
    const raw = input.value.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 && value <= 10000000 ? Math.round(value * 100) : null;
  }
  function calculate() {
    const values = Object.fromEntries(fields.map(key => [key, read(key)]));
    const required = ["rent", "food", "electricity", "laundry", "other"];
    const missing = required.filter(key => values[key] === null);
    const monthly = missing.length ? null : required.reduce((sum, key) => sum + values[key], 0);
    const upfront = monthly === null || values.deposit === null ? null : monthly + values.deposit;
    monthlyOutput.textContent = monthly === null ? "Incomplete" : money(monthly);
    upfrontOutput.textContent = upfront === null ? "Incomplete" : money(upfront);
    status.textContent = missing.length
      ? "Enter valid amounts for rent and all monthly extras (0–₹1 crore, up to two decimal places)."
      : values.deposit === null
        ? "Monthly estimate ready. Enter a valid deposit to estimate first-month costs."
        : "Your estimate is ready. Confirm all charges with the property manager.";
  }
  form.addEventListener("submit", event => { event.preventDefault(); calculate(); });
  form.addEventListener("input", calculate);
  form.addEventListener("reset", () => {
    monthlyOutput.textContent = "Incomplete";
    upfrontOutput.textContent = "Incomplete";
    status.textContent = "Enter rent and all four monthly extras to calculate a total.";
  });
})();
