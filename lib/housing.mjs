import { createHash } from "node:crypto";

export const origin = "https://www.habirove.com";
export const roomTypes = { single_room: "Single room", shared_room: "Shared room", private_room: "Private room", entire_pg: "Entire PG" };
export const validId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const publicColumns = "id,title,address,city,monthly_rent,security_deposit,room_type,food_included,available_from,description";
export const money = value => typeof value === "number" && Number.isFinite(value) && value >= 0
  ? "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "Ask the manager";
export const mealText = value => value === true ? "Included in rent" : value === false ? "Separate from rent" : "Ask the manager";

export function filtersFrom(params) {
  const budget = params.get("budget") || "";
  return {
    budget: /^\d{1,7}$/.test(budget) && Number(budget) > 0 ? budget : "",
    room: Object.hasOwn(roomTypes, params.get("room")) ? params.get("room") : "",
    page: Math.min(1000, Math.max(1, Number.parseInt(params.get("page"), 10) || 1)),
  };
}

export async function getRooms({ id, filters = {} }, env = process.env, fetcher = fetch) {
  const base = env.HABIROVE_SUPABASE_URL || env.EXPO_PUBLIC_SUPABASE_URL;
  const key = env.HABIROVE_SUPABASE_PUBLISHABLE_KEY || env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return { state: "unconfigured" };
  try {
    const url = new URL("/rest/v1/properties", base);
    const params = url.searchParams;
    params.set("select", publicColumns);
    params.set("is_sold", "eq.false");
    params.set("monthly_rent", "not.is.null");
    if (id) {
      params.set("id", "eq." + id);
      params.set("limit", "1");
    } else {
      params.set("city", "ilike.*delhi*");
      params.set("or", "(address.ilike.*dwarka*,address.ilike.*kakrola*,address.ilike.*nsut*,title.ilike.*dwarka*,title.ilike.*kakrola*,title.ilike.*nsut*)");
      if (filters.budget) params.append("monthly_rent", "lte." + filters.budget);
      if (filters.room) params.set("room_type", "eq." + filters.room);
      params.set("order", "monthly_rent.asc,id.asc");
      params.set("limit", "13");
      params.set("offset", String(((filters.page || 1) - 1) * 12));
    }
    const res = await fetcher(url, { headers: { apikey: key }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return { state: "offline" };
    const rows = await res.json();
    if (!Array.isArray(rows)) return { state: "offline" };
    return { state: "ready", rooms: rows.slice(0, 12), more: rows.length > 12 };
  } catch {
    return { state: "offline" };
  }
}

export const enquiryKinds = ["housing", "listing", "tiffin", "owner", "deletion"];
// One schema drives the server form and POST validation. A preference is never a reservation.
export const preferences = {
  housing: [
    ["ceiling", "Total monthly budget, including extras", [["under8", "Up to ₹8,000"], ["8to10", "₹8,001 to ₹10,000"], ["10to12", "₹10,001 to ₹12,000"], ["over12", "Over ₹12,000"]]],
    ["move", "When do you need a room?", [["soon", "Within 30 days"], ["later", "In 1 to 3 months"], ["looking", "Just comparing"]]],
  ],
  tiffin: [
    ["dinners", "Preferred dinners per week", [["3", "3 dinners"], ["5", "5 dinners"]]],
    ["window", "Preferred pickup time (IST)", [["early", "7 to 8 pm"], ["late", "8 to 9 pm"]]],
  ],
  listing: [], owner: [], deletion: [],
};
export function validateEnquiry(data) {
  const val = key => typeof data[key] === "string" ? data[key].trim() : "";
  const kind = val("kind");
  const email = val("email");
  const place = kind === "deletion" ? "" : val("place");
  const listing = val("listing");
  const note = kind === "deletion" ? "" : val("note");
  const token = val("token");
  const errors = {};
  if (!enquiryKinds.includes(kind) || (kind === "listing" && !validId(listing))) errors.kind = "Choose a housing, owner or tiffin request.";
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) errors.token = "Please reopen the enquiry form.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter an email address we can reply to.";
  if ((kind !== "listing" && kind !== "deletion" && !place) || place.length > 120) errors.place = "Enter a building or locality, up to 120 characters.";
  if (kind === "deletion" && val("confirm") !== "delete") errors.confirm = "Confirm that you want to request permanent deletion.";
  const choices = {};
  for (const [name, , options] of Object.hasOwn(preferences, kind) ? preferences[kind] : []) {
    if (!val(name)) continue;
    if (!options.some(([id]) => id === val(name))) errors[name] = "Choose one of the available preferences or leave it open.";
    else choices[name] = val(name);
  }
  if (note.length > 600) errors.note = "Keep your message to 600 characters.";
  return { errors, token, payload: { kind, email, place, listing: (kind === "listing" || kind === "tiffin") && validId(listing) ? listing : "", note, ...choices } };
}

// A retry after a lost response must produce the original receipt, even on simultaneous requests.
export async function recordEnquiry(store, token, payload) {
  const key = (payload.kind === "deletion" ? "deletion-requests/" : "requests/") + token;
  const reference = "HB-" + token.slice(0, 13).toUpperCase();
  const digest = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  const { modified } = await store.setJSON(key, { ...payload, reference, digest, receivedAt: new Date().toISOString() }, { onlyIfNew: true });
  if (!modified) {
    const saved = await store.get(key, { type: "json", consistency: "strong" });
    if (!saved) throw new Error("Receipt temporarily unavailable");
    if (saved.digest !== digest) return { conflict: true };
  }
  return { reference };
}
