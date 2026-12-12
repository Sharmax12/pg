import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { getRooms, filtersFrom, validId, enquiryKinds, validateEnquiry, recordEnquiry } from "../../lib/housing.mjs";
import { campusPage, compareRooms, propertyPage, enquiryPage, receiptPage, supportPage } from "../../lib/housing-pages.mjs";

export const config = { path: ["/housing", "/housing/", "/property/:id", "/enquire", "/enquire/", "/delete-account", "/delete-account/", "/support", "/support/"] };
const html = (body, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

export async function handle(request, { rooms = getRooms, store = () => getStore({ name: "student-enquiries", consistency: "strong" }) } = {}) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  if (!["GET", "HEAD", "POST"].includes(request.method) || (request.method === "POST" && path !== "/enquire")) {
    return new Response(null, { status: 405, headers: { Allow: path === "/enquire" ? "GET, HEAD, POST" : "GET, HEAD" } });
  }
  if (path === "/support") return html(supportPage());
  if (path === "/delete-account") return html(enquiryPage({kind:"deletion"}));
  if (path === "/housing") {
    const filters = filtersFrom(url.searchParams);
    const selected = [...new Set(url.searchParams.getAll("compare").filter(validId))];
    const comparing = selected.length > 0 || url.searchParams.get("view") === "compare";
    const validSelection = selected.length >= 2 && selected.length <= 3;
    const [result, details] = await Promise.all([
      rooms({ filters }),
      validSelection ? Promise.all(selected.map(id => rooms({ id }))) : [],
    ]);
    const comparison = !comparing ? "" : validSelection ? compareRooms(details) : '<p id="comparison" role="status" class="desk-state">Choose two or three rooms, then select Compare again.</p>';
    return html(campusPage(result, filters, selected, comparison), result.state === "offline" ? 503 : 200);
  }
  if (path.startsWith("/property/")) {
    const id = path.slice("/property/".length);
    const result = validId(id) ? await rooms({ id }) : { state: "ready", rooms: [] };
    return html(propertyPage(id, result), result.state !== "ready" ? 503 : !result.rooms.length ? 404 : 200);
  }
  if (path !== "/enquire") return new Response(null, { status: 404 });
  if (request.method !== "POST") {
    let kind = url.searchParams.get("kind");
    const listing = url.searchParams.get("listing");
    if (!enquiryKinds.includes(kind) || (kind === "listing" && !validId(listing))) kind = "housing";
    return html(enquiryPage({ kind, listing }));
  }
  if (request.headers.get("origin") && request.headers.get("origin") !== url.origin) return new Response(null, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return new Response(null, { status: 415 });
  if (Number(request.headers.get("content-length")) > 8192) return new Response(null, { status: 413 });
  const body = await request.text();
  if (body.length > 8192) return new Response(null, { status: 413 });
  const data = Object.fromEntries(new URLSearchParams(body));
  if (data.website) return new Response(null, { status: 422 });
  const { errors, token, payload } = validateEnquiry(data);
  if (Object.keys(errors).length) {
    if (errors.token) data.token = randomUUID();
    if (errors.kind) { data.kind = "housing"; data.listing = ""; }
    return html(enquiryPage(data, errors, "Review your details and send again."), 422);
  }
  try {
    const result = await recordEnquiry(store(), token, payload);
    if (result.conflict) {
      return html(enquiryPage({ ...data, token: randomUUID() }, {}, "The earlier version of this request was received. Send only if you want to submit a separate enquiry."), 409);
    }
    return html(receiptPage(payload.kind, result.reference), 201);
  } catch {
    return html(enquiryPage(data, {}, "We couldn’t confirm receipt. Your details are below. Retry to check or send this same request."), 503);
  }
}

export default request => handle(request);
