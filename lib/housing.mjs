import { createHash } from "node:crypto";
import { delhiCityNames, termsFor } from "./delhi.mjs";

export const origin = "https://www.habirove.com";
export const roomTypes = { single_room: "Single room", shared_room: "Shared room", private_room: "Private room", entire_pg: "Entire PG" };
export const validId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const publicColumns = "id,title,address,city,monthly_rent,security_deposit,room_type,food_included,available_from,description";
export const money = value => typeof value === "number" && Number.isFinite(value) && value >= 0
  ? "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "Ask the manager";
export const mealText = value => value === true ? "Included in rent" : value === false ? "Separate from rent" : "Ask the manager";
const cleanLocality = value => typeof value === "string"
  ? value.trim().replace(/[^a-zA-Z0-9 -]/g, "").replace(/\s+/g, " ").slice(0, 80)
  : "";

export function filtersFrom(params) {
  const budget = params.get("budget") || "";
  return {
    budget: /^\d{1,7}$/.test(budget) && Number(budget) > 0 ? budget : "",
    room: Object.hasOwn(roomTypes, params.get("room")) ? params.get("room") : "",
    locality: cleanLocality(params.get("locality") || ""),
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
      params.set("city", "in.(" + delhiCityNames.map(city => '"' + city + '"').join(",") + ")");
      const locality = cleanLocality(filters.locality || "");
      if (locality) {
        const terms = termsFor(locality);
        const columns = terms.length === 1 ? ["title", "city", "address", "description"] : ["title", "address"];
        const clauses = terms.flatMap(term => columns.map(column => column + ".ilike.*" + term + "*"));
        if (clauses.length) params.set("or", "(" + clauses.join(",") + ")");
      }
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

export const enquiryKinds = ["housing", "listing", "tiffin"];
export function validateEnquiry(data) {
  const val = key => typeof data[key] === "string" ? data[key].trim() : "";
  const kind = val("kind");
  const email = val("email");
  const place = val("place");
  const listing = val("listing");
  const note = val("note");
  const token = val("token");
  const errors = {};
  if (!enquiryKinds.includes(kind) || (kind === "listing" && !validId(listing))) errors.kind = "Choose a housing or tiffin enquiry.";
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) errors.token = "Please reopen the enquiry form.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter an email address we can reply to.";
  if ((kind !== "listing" && !place) || place.length > 120) errors.place = "Enter a building or locality, up to 120 characters.";
  if (note.length > 600) errors.note = "Keep your message to 600 characters.";
  return { errors, token, payload: { kind, email, place, listing: kind === "listing" ? listing : "", note } };
}

// A retry after a lost response must produce the original receipt, even on simultaneous requests.
export async function recordEnquiry(store, token, payload) {
  const key = "requests/" + token;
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
