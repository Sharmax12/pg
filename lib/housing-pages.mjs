import { randomUUID } from "node:crypto";
import { origin, roomTypes, money, mealText, validId, preferences } from "./housing.mjs";

const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (href, label, primary = false) => `<a class="${primary ? "button button-primary" : "desk-link"}" href="${escape(href)}">${escape(label)}<span aria-hidden="true"> →</span></a>`;
const field = (term, detail) => `<div><dt>${escape(term)}</dt><dd>${escape(detail)}</dd></div>`;
const enquiryURL = (kind, listing = "") => "/enquire/?" + new URLSearchParams(listing ? { kind, listing } : { kind });

export function page(title, description, body, canonical, index = false) {
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | Habirove</title><meta name="description" content="${escape(description)}">
<meta name="robots" content="${index ? "index, follow" : "noindex, follow"}"><link rel="canonical" href="${origin}${escape(canonical)}">
<meta name="theme-color" content="#173d32"><link rel="icon" href="/assets/habirove-favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&amp;family=Manrope:wght@500;650;700&amp;display=swap"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/housing.css"></head>
<body class="desk"><a class="skip-link" href="#main">Skip to content</a><header class="site-header"><div class="container nav-wrap">
<a class="brand" href="/" aria-label="Habirove home"><img src="/assets/pgfinders-mark.svg" alt="" width="42" height="42"><span class="brand-word"><strong>Habi</strong><span>rove</span></span></a>
<nav aria-label="Housing"><a class="desk-link" href="/#budget">Budget calculator</a></nav></div></header>
<main class="desk-main" id="main">${body}</main><footer class="desk-footer"><div><a href="/">Habirove</a><a href="/guides/pg-near-nsut/">NSUT housing guide</a><a href="/privacy.html">Privacy</a></div></footer></body></html>`;
}
function roomRow(room, selected) {
  const path = "/property/" + encodeURIComponent(room.id);
  return `<li class="room-row"><div><h3><a href="${path}">${escape(room.title || "PG room")}</a></h3><p>${escape([room.address, room.city].filter(Boolean).join(", "))}</p></div>
<dl class="room-costs">${field("Rent / month", money(room.monthly_rent))}${field("Deposit", money(room.security_deposit))}${field("Meals", mealText(room.food_included))}</dl><div class="row-actions">${link(path, "View room")}<label class="compare-check"><input type="checkbox" name="compare" value="${escape(room.id)}" ${selected.includes(room.id) ? "checked" : ""} aria-label="Compare ${escape(room.title || "this room")}">Compare</label></div></li>`;
}
export function compareRooms(results) {
  const rows = [
    ["Rent / month", room => money(room.monthly_rent)],
    ["Move-in deposit", room => money(room.security_deposit)],
    ["Rent + deposit", room => typeof room.monthly_rent === "number" && typeof room.security_deposit === "number" ? money((Math.round(room.monthly_rent * 100) + Math.round(room.security_deposit * 100)) / 100) : "Ask the manager"],
    ["PG meals", room => mealText(room.food_included)],
    ["Room type", room => roomTypes[room.room_type] || "Ask the manager"],
  ];
  const rooms = results.flatMap(result => result.rooms || []);
  const unavailable = results.some(result => result.state !== "ready");
  const note = unavailable ? "Some room details couldn’t load. Try this comparison again." : rooms.length < results.length ? "A selected room is no longer listed." : "";
  const table = rooms.length < 2 ? "" : `<div class="comparison-scroll" role="region" aria-label="Room comparison" tabindex="0"><table><caption>Published room details</caption><thead><tr><th scope="col">Cost or detail</th>${rooms.map(r => `<th scope="col"><a href="/property/${encodeURIComponent(r.id)}">${escape(r.title)}</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label, get]) => `<tr><th scope="row">${label}</th>${rooms.map(r => `<td>${escape(get(r))}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p>Rent + deposit covers those two charges only. Confirm utilities and other fees before visiting.</p>`;
  return `<section id="comparison" class="room-comparison" aria-label="Selected rooms"><h2>Room comparison</h2>${note ? "<p>" + note + "</p>" : ""}${table}</section>`;
}
export function campusPage(result, filters, selected = [], comparison = "") {
  const { budget, room, page: number = 1 } = filters;
  const filtered = Boolean(budget || room || number > 1);
  if (result.state === "unconfigured") {
    return page("PGs near NSUT Dwarka", "Send a housing enquiry near NSUT or compare the rent and deposits you have been quoted.",
      `<nav aria-label="Breadcrumb" class="crumb"><a href="/">Home</a><span>/</span>Delhi housing</nav>
<header class="desk-heading"><h1>PGs near <em>NSUT Dwarka</em></h1><p>The public room list is being prepared. If you’re looking around Dwarka or Kakrola, tell us your area and budget so the housing team can follow up.</p></header>
<div class="desk-grid"><section aria-labelledby="ask"><h2 id="ask">Looking for a room?</h2>${link(enquiryURL("housing"), "Send a housing enquiry", true)}
<div class="quote-invite"><h2>Already have two rent quotes?</h2><p>Compare what you’d spend each month and how much you’d need on move-in day.</p>${link("/#budget", "Compare my PG quotes")}</div></section>
<aside class="campus-notes"><h2>Before you visit</h2>${link("/guides/pg-near-nsut/", "Read the NSUT guide")}<h2>Looking for tiffin?</h2><p>Register your building for updates about a future dinner service.</p>${link(enquiryURL("tiffin"), "Request tiffin for my building")}</aside></div>`, "/housing/", !filtered);
  }
  const params = new URLSearchParams();
  if (room) params.set("room", room);
  if (budget) params.set("budget", budget);
  const pageUrl = n => { const p = new URLSearchParams(params); p.set("page", String(n)); return "/housing/?" + p + "#rooms"; };
  const options = Object.entries(roomTypes).map(([value, label]) => `<option value="${value}"${room === value ? " selected" : ""}>${label}</option>`).join("");
  let results;
  if (result.state === "ready" && result.rooms.length) {
    results = `<p>Lowest monthly rent first. Confirm the commute from each address.</p><form method="get" action="/housing/#comparison"><input type="hidden" name="room" value="${escape(room)}"><input type="hidden" name="budget" value="${escape(budget)}"><input type="hidden" name="page" value="${number}"><ul class="rooms">${result.rooms.filter(r => validId(r.id)).map(r => roomRow(r, selected)).join("")}</ul><button type="submit" class="button compare-submit" name="view" value="compare">Compare selected rooms</button><p>Choose two or three rooms on this page.</p></form>`;
  } else {
    const heading = result.state === "offline" ? "Room details couldn’t load" : filtered ? "No rooms match this search" : "No rooms listed here yet";
    const detail = result.state === "offline" ? "Your filters are still here. Try loading the rooms again, or send an enquiry." : filtered ? "Try a higher budget or another room type. You can also tell us what you need." : "Send your preferred locality and budget to the Habirove team.";
    results = `<div class="desk-state"><h3>${heading}</h3><p>${detail}</p><div class="desk-actions">${link(enquiryURL("housing"), "Send a housing enquiry", true)}${result.state === "offline" ? link(pageUrl(number), "Retry rooms") : ""}${filtered ? link("/housing/#rooms", "Clear filters") : ""}</div></div>`;
  }
  return page("PGs near NSUT Dwarka", "Browse published PGs near NSUT Dwarka, compare rent and deposits, or send Habirove a housing enquiry.",
    `<nav aria-label="Breadcrumb" class="crumb"><a href="/">Home</a><span>/</span> Delhi housing</nav>
<header class="desk-heading"><h1>PGs near <em>NSUT Dwarka</em></h1><p>Rooms around Dwarka and Kakrola for students at the main campus. Compare base rent, deposits and whether meals are included. Confirm the vacancy and travel time before visiting.</p></header>
<div class="desk-grid"><section aria-labelledby="rooms"><h2 id="rooms" tabindex="-1">Published rooms</h2>
<form class="desk-filters" action="/housing/#rooms" method="get"><label>Max rent / month (₹)<input name="budget" type="number" min="1" max="9999999" step="1" inputmode="numeric" placeholder="Any budget" value="${escape(budget)}"></label>
<label>Room type<select name="room"><option value="">Any room type</option>${options}</select></label><button class="button button-primary" type="submit">Apply filters</button></form>
${comparison}${results}<nav class="desk-actions" aria-label="Results pages">${number > 1 ? link(pageUrl(number - 1), "Previous rooms") : ""}${result.more ? link(pageUrl(number + 1), "More rooms") : ""}</nav></section>
<aside class="campus-notes"><h2>Before you visit</h2><p>Ask for the deposit, the notice period and the route to your campus gate.</p>${link("/guides/pg-near-nsut/", "Read the NSUT guide")}
<h2>Looking for tiffin?</h2><p>We’re mapping demand by building. Register interest if you’d like dinner service where you live.</p>${link(enquiryURL("tiffin"), "Request tiffin for my building")}</aside></div>`, "/housing/", !filtered && !comparison);
}
export function propertyPage(id, result) {
  const room = result.rooms?.[0];
  const path = "/property/" + encodeURIComponent(id);
  const crumb = '<nav aria-label="Breadcrumb" class="crumb"><a href="/housing/">NSUT housing</a><span>/</span>Room details</nav>';
  if (!room) {
    const missing = result.state === "ready";
    const title = missing ? "This room is no longer listed" : "Room details are temporarily unavailable";
    return page(title, title, crumb + `<header class="desk-heading"><h1>${title}</h1><p>${missing ? "Browse other rooms near campus or tell us what you need." : "Try again, or send the listing reference to Habirove so we can check availability."}</p></header><div class="desk-actions">${link("/housing/", "Find other rooms", true)}${missing ? "" : link(path, "Retry room")}${link(enquiryURL(missing ? "housing" : "listing", missing ? "" : id), "Ask Habirove")}</div>`, path);
  }
  return page(room.title || "PG room", "View rent, move-in costs and meal details for this PG room.", crumb +
    `<header class="desk-heading"><h1>${escape(room.title || "PG room")}</h1><p>${escape([room.address, room.city].filter(Boolean).join(", "))}</p></header>
<div class="desk-grid"><section><h2>Quoted costs</h2><dl class="detail-ledger">${field("Monthly rent", money(room.monthly_rent))}${field("Move-in deposit", money(room.security_deposit))}${field("PG meals", mealText(room.food_included))}${field("Room type", roomTypes[room.room_type] || "Ask the manager")}${field("Available from", room.available_from || "Check with the manager")}</dl>
${room.description ? "<p>" + escape(room.description) + "</p>" : ""}</section><aside class="campus-notes"><h2>Interested in this room?</h2><p>Ask about availability or arrange a visit. Habirove will use your email to follow up.</p>${link(enquiryURL("listing", id), "Enquire about this room", true)}
<h2>Before you budget for dinner</h2><p>${room.food_included === true ? "Ask which dinners the rent covers and whether you can opt out." : room.food_included === false ? "Add a food estimate to your monthly costs." : "Ask the manager which meals the rent covers."}</p>
${link("/#budget", "Compare my quotes")}
<p>Future tiffin service. A request only tells us where to look for demand.</p>${link(enquiryURL("tiffin", id), "Request tiffin updates")}</aside></div>`, path, true);
}

const forms = {
  deletion: ["Delete your Habirove account", "", "", "Request deletion"],
  owner: ["Request owner access", "Tell us about the PG you manage. We’ll use your email to discuss access. This request does not publish a listing.", "PG name and locality", "Request owner access"],
  housing: ["Send a housing enquiry", "Tell us where you want to live. The housing team can email you about your request.", "Preferred locality or building", "Send enquiry"],
  listing: ["Enquire about this room", "Ask about availability or a visit. Your enquiry includes the room reference.", "", "Send room enquiry"],
  tiffin: ["Request tiffin for your building", "We’re collecting interest in a future dinner service. We’ll email you if there’s news for your building. There’s no subscription or payment.", "PG or building and locality", "Register my interest"],
};
export function enquiryPage(data, errors = {}, status = "") {
  const kind = Object.hasOwn(forms, data.kind) ? data.kind : "housing";
  const [title, description, placeLabel, submit] = forms[kind];
  const id = validId(data.listing) ? data.listing : "";
  const attrs = name => errors[name] ? ` aria-invalid="true" aria-describedby="${name}-error"` : "";
  const err = name => errors[name] ? `<span class="desk-error" id="${name}-error">${escape(errors[name])}</span>` : "";
  if (kind === "deletion") {
    const days = process.env.HABIROVE_DELETION_DAYS;
    const timing = days && /^[1-9]\d?$/.test(days) ? " Allow up to " + days + " days after verification." : "";
    const body = `<header class="desk-heading"><h1>Delete your Habirove account</h1>
      <p>Use your account email even if you no longer have the app. We’ll contact that address to verify you before deleting anything.${timing}</p></header>
      <div class="desk-grid"><form class="enquiry-form" action="/enquire/" method="post" data-returned="${Boolean(status)}">
      ${status ? '<p class="form-problem" role="alert">'+escape(status)+'</p>' : ""}
      <input type="hidden" name="kind" value="deletion"><input type="hidden" name="token" value="${escape(data.token || randomUUID())}">
      <div hidden><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <label>Habirove account email<input name="email" type="email" autocomplete="email" required maxlength="254" value="${escape(data.email)}"${attrs("email")}>${err("email")}</label>
      <p>We’ll remove your login, profile photo, saved rooms, owner submissions and linked personal data. We may retain records required by law. We’ll email you when deletion is complete.</p>
      <label class="confirm-delete"><input type="checkbox" name="confirm" value="delete" required${attrs("confirm")}>I want to permanently delete my account and associated data.</label>${err("confirm")}
      <p class="draft-state" role="status"></p><button type="submit" class="button button-primary">Request deletion</button>
      <p class="form-fine">Never send a password, OTP or ID. <a href="/privacy.html">Privacy notice</a></p></form>
      <aside class="campus-notes"><h2>Still have the app?</h2><p>Go to Profile, open Settings and tap Delete account. You only need to request deletion once.</p>${link("/support/", "Get help")}</aside></div>
      <script src="/enquiry.js" defer></script>`;
    return page(title, "Request deletion of your Habirove account and associated data.",body,"/delete-account/");
  }
  const questions = preferences[kind].map(([name, label, options]) =>
    `<label>${label} (optional)<select name="${name}"${attrs(name)}><option value="">Not sure yet</option>${options.map(([key, text]) =>
      `<option value="${key}"${data[name] === key ? " selected" : ""}>${text}</option>`).join("")}</select>${err(name)}</label>`).join("");
  const body = `<nav aria-label="Breadcrumb" class="crumb"><a href="${kind === "listing" && id ? "/property/" + escape(id) : "/housing/"}">${kind === "listing" && id ? "Room details" : "NSUT housing"}</a><span>/</span>Enquiry</nav>
<header class="desk-heading"><h1>${title}</h1><p>${description}</p></header><form class="enquiry-form" action="/enquire/" method="post" data-returned="${Boolean(status)}">${status ? '<p class="form-problem" role="alert">' + escape(status) + "</p>" : ""}
<input type="hidden" name="kind" value="${kind}"><input type="hidden" name="listing" value="${escape(id)}"><input type="hidden" name="token" value="${escape(data.token || randomUUID())}">
<div hidden aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
${kind === "listing" ? '<p class="room-ref">Room reference · ' + escape(id) + "</p>" : `<label>${placeLabel}<input name="place" value="${escape(data.place)}" maxlength="120" required${attrs("place")}>${err("place")}</label>`}
${kind === "tiffin" ? `<p class="form-fine">${id ? "Room reference · " + escape(id) + ". " : ""}Use the building name and area only. Leave out your room number. Times are preferences for planning.</p>` : ""}
${questions}
<label>Email for a reply<input name="email" type="email" maxlength="254" autocomplete="email" required value="${escape(data.email)}"${attrs("email")}>${err("email")}</label>
<label>${kind === "tiffin" ? "Anything else about your building?" : kind === "owner" ? "Questions about listing your PG" : "Move-in date or questions"} <span>(optional)</span><textarea name="note" maxlength="600" rows="3"${attrs("note")}>${escape(data.note)}</textarea>${err("note")}</label>
<p class="draft-state" role="status" aria-live="polite"></p><p class="form-fine">We’ll use these details for this request. <a href="/privacy.html">Privacy notice</a></p><button class="button button-primary" type="submit">${submit}<span aria-hidden="true"> →</span></button></form><script src="/enquiry.js" defer></script>`;
  return page(title, description, body, "/enquire/");
}
export function receiptPage(kind, reference) {
  if (kind === "deletion") return page("Deletion request received", "Pending verification",
    `<header class="desk-heading"><h1>Deletion request received</h1><p>We’ll verify your email before taking action. This receipt does not mean the account has been deleted.</p></header>
     <dl class="detail-ledger">${field("Request reference",reference)}</dl>${link("/support/","Contact Habirove")}`, "/delete-account/");
  if (kind === "owner") return page("Owner request received", "Owner access request",
    `<header class="desk-heading"><h1>Owner request received</h1><p>Our team can contact you by email. No listing has been created.</p></header><dl class="detail-ledger">${field("Your reference", reference)}</dl>${link("/#owners", "Back to owner information")}`, "/enquire/");
  const title = kind === "tiffin" ? "Your building interest is recorded" : "Your housing enquiry is in";
  return page(title, title, `<header class="desk-heading"><h1>${title}</h1><p>${kind === "tiffin" ? "We’ll email you if plans reach your building. No dinner has been booked or charged." : "The Habirove team can reply to the email you gave us about availability or a visit. A room is only reserved once you agree with the manager."}</p></header><dl class="detail-ledger"><div><dt>Your reference</dt><dd>${escape(reference)}</dd></div></dl>${link("/housing/", "Back to NSUT housing", true)}`, "/enquire/");
}

export function supportPage(){
  return page("Habirove app support","Get help with Delhi PG searches, reports and account requests.",
    `<header class="desk-heading"><h1>Habirove app support</h1><p>For help with your account, a PG listing or an enquiry, include the reference if you have one. Leave out passwords, codes and identity documents.</p></header>
    <div class="desk-grid"><section><h2>Contact the team</h2>
    ${link("mailto:aniruddhsharma669@gmail.com","aniruddhsharma669@gmail.com")}
    <h2>Report a listing</h2><p>In the app, open a room, tap Report listing or publisher and choose a reason. If the room is no longer listed, email us its reference.</p>
    </section><aside class="campus-notes"><h2>Account and privacy</h2>
    ${link("/delete-account/","Delete your account")}<br>${link("/privacy.html","Privacy notice")}</aside></div>`, "/support/");
}
