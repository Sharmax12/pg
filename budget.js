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
  form.addEventListener("submit",event=>{event.preventDefault();calculate();});
  form.addEventListener("input",calculate);
  form.addEventListener("reset",()=>{monthlyOutput.textContent=upfrontOutput.textContent="—";status.textContent="Enter your base rent to start. Blank extras are not included in the estimate.";});
  calculate();
})();
