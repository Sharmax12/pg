(() => {
  const form = document.getElementById("budget-form");
  if (!form) return;
  const extras = ["food","electricity","laundry","other"];
  const fields = ["rent","deposit",...extras];
  const monthlyOutput = document.getElementById("monthly-total");
  const upfrontOutput = document.getElementById("upfront-total");
  const status = document.getElementById("budget-status");
  const money = cents => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0}).format(cents / 100);
  function read(key) {
    const input = document.getElementById("budget-" + key);
    const raw = input.value.trim();
    if (input.validity.badInput || !input.validity.valid) return {invalid:true};
    if (!raw) return {blank:true};
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return {invalid:true};
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 && value <= 10000000 ? {cents:Math.round(value*100)} : {invalid:true};
  }
  function calculate() {
    const values = Object.fromEntries(fields.map(k=>[k,read(k)]));
    const invalid = fields.some(k=>values[k].invalid);
    if (invalid || values.rent.blank) {
      monthlyOutput.textContent = upfrontOutput.textContent = "—";
      status.textContent = invalid ? "Use valid non-negative amounts up to ₹1 crore, with at most two decimal places." : "Enter your base rent to start. Blank extras are not included in the estimate.";
      return;
    }
    const missing = extras.filter(k=>values[k].blank);
    const monthly = values.rent.cents + extras.reduce((sum,k)=>sum+(values[k].cents ?? 0),0);
    monthlyOutput.textContent = money(monthly);
    upfrontOutput.textContent = values.deposit.blank ? "—" : money(monthly+values.deposit.cents);
    const notes = [];
    if(missing.length) notes.push("Partial estimate: "+missing.length+" monthly "+(missing.length===1?"extra is":"extras are")+" unknown and excluded.");
    if(values.deposit.blank) notes.push("Enter your deposit (0 if none) for first-month costs.");
    if(!notes.length) notes.push("Estimate ready. Confirm all charges with the property manager.");
    status.textContent = notes.join(" ");
  }
  const controls = document.getElementById("quote-controls");
  const summary = document.getElementById("quote-summary");
  const buttons = [...controls.querySelectorAll("button")];
  const inputs = fields.map(key => document.getElementById("budget-" + key));
  const emptyRoom = () => fields.map(() => "");
  const storeKey = "habirove.pgQuotes.v1";
  let rooms = [emptyRoom(), emptyRoom()];
  let active = 0;
  let comparing = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storeKey));
    if (Array.isArray(saved?.rooms) && saved.rooms.length === 2 && saved.rooms.every(room =>
      Array.isArray(room) && room.length === fields.length && room.every(value => typeof value === "string" && value.length <= 24))) {
      rooms = saved.rooms;
      comparing = saved.comparing === true;
      active = comparing && saved.active === 1 ? 1 : 0;
    }
  } catch { /* Private browsing can disable storage. */ }

  function remember() {
    rooms[active] = inputs.map(input => input.value);
    try { sessionStorage.setItem(storeKey, JSON.stringify({ rooms, active, comparing })); } catch { /* Keep the in-memory quotes. */ }
  }
  function quoteAmounts(room) {
    const amounts = room.map(raw => {
      if (raw === "") return null;
      const value = Number(raw);
      return /^\d+(?:\.\d{1,2})?$/.test(raw) && value <= 10000000 ? Math.round(value * 100) : NaN;
    });
    if (amounts.some(Number.isNaN)) return ["Check amounts", "Check amounts", "—"];
    if (amounts[0] === null) return ["Add rent", "Add rent", "—"];
    const unknown = amounts.slice(2).filter(value => value === null).length;
    const monthly = amounts[0] + amounts.slice(2).reduce((sum, value) => sum + (value ?? 0), 0);
    const show = total => money(total) + (unknown ? " so far" : "");
    return [show(monthly), amounts[1] === null ? "Deposit unknown" : show(monthly + amounts[1]), unknown ? String(unknown) : "All entered"];
  }
  function showQuotes() {
    summary.hidden = !comparing;
    buttons[1].textContent = comparing ? "Room B" : "Add Room B";
    buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === active)));
    if (!comparing) return;
    const totals = rooms.map(quoteAmounts);
    const body = summary.querySelector("tbody");
    body.replaceChildren();
    ["Monthly", "First month + deposit", "Unknown extras"].forEach((label, index) => {
      const row = body.insertRow();
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = label;
      row.append(heading);
      for (const values of totals) row.insertCell().textContent = values[index];
    });
  }
  function displayRoom() {
    inputs.forEach((input, index) => { input.value = rooms[active][index]; });
    calculate();
    showQuotes();
  }
  controls.hidden = false;
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    remember();
    active = index;
    if (index === 1) comparing = true;
    displayRoom();
    remember();
    inputs[0].focus();
  }));
  form.addEventListener("submit", event => { event.preventDefault(); calculate(); remember(); showQuotes(); });
  form.addEventListener("input", () => { calculate(); remember(); showQuotes(); });
  form.addEventListener("reset", event => {
    event.preventDefault();
    rooms[active] = emptyRoom();
    displayRoom();
    remember();
  });
  // The form is usable while the deferred script downloads. Preserve values
  // entered or autofilled during that interval when restoring the active quote.
  inputs.forEach((input, index) => {
    if (input.value !== "") rooms[active][index] = input.value;
  });
  displayRoom();
})();
