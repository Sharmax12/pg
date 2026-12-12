import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getRooms } from "../lib/housing.mjs";
import { handle } from "../netlify/functions/housing.mjs";

const origin = "https://www.habirove.com";
const request = path => new Request(origin + path);
const room = { id: "sample", title: "Sample <Room>", monthly_rent: 8000, security_deposit: 8000, room_type: "shared_room", food_included: null };
function submit(data) {
  return new Request(origin + "/enquire/", { method: "POST", body: new URLSearchParams(data) });
}
function memoryStore() {
  const values = new Map();
  return { values, get: async key => values.get(key), setJSON: async (key, data, opts) => {
    assert.equal(opts.onlyIfNew, true);
    if (values.has(key)) return { modified: false };
    values.set(key, data);
    return { modified: true };
  } };
}
test("campus feed is scoped, filters are inclusive and page 2 is stable", async () => {
  const feed = await getRooms({ filters: { budget: "8000", room: "shared_room", page: 2 } }, { HABIROVE_SUPABASE_URL: "https://example.test", HABIROVE_SUPABASE_PUBLISHABLE_KEY: "fixture" }, async url => {
    assert.equal(url.searchParams.get("is_sold"), "eq.false");
    assert.deepEqual(url.searchParams.getAll("monthly_rent"), ["not.is.null", "lte.8000"]);
    assert.match(url.searchParams.get("or"), /kakrola/);
    assert.equal(url.searchParams.get("offset"), "12");
    assert.equal(url.searchParams.get("order"), "monthly_rent.asc,id.asc");
    return Response.json(Array(13).fill(room));
  });
  assert.equal(feed.rooms.length, 12); assert.equal(feed.more, true);
});
test("unconfigured, empty, lost connection and withdrawn rooms have distinct recoveries", async () => {
  for (const [state, match, status] of [["unconfigured", /public room list/, 200], ["ready", /No rooms match/, 200], ["offline", /Retry rooms/, 503]]) {
    const res = await handle(request("/housing/?budget=9000"), { rooms: async () => ({ state, rooms: [] }) });
    assert.equal(res.status, status); assert.match(await res.text(), match);
  }
  for (const [state, status] of [["ready", 404], ["offline", 503]]) {
    const res = await handle(request("/property/sample"), { rooms: async () => ({ state, rooms: [] }) });
    assert.equal(res.status, status); assert.match(await res.text(), /Find other rooms/);
  }
});
test("public room comparison escapes titles, distinguishes unknown meals and preserves selection", async () => {
  const rooms = async ({ id }) => ({ state: "ready", rooms: id ? [{ ...room, id }] : [room, { ...room, id: "second" }] });
  const res = await handle(request("/housing/?compare=sample&compare=second"), { rooms });
  const body = await res.text();
  assert.match(body, /scope="row">Rent \+ deposit/); assert.match(body, /₹16,000/);
  assert.match(body, /Sample &lt;Room&gt;/); assert.match(body, /Ask the manager/);
  assert.match(body, /value="sample" checked/);
  const single = await handle(request("/housing/?compare=sample"), { rooms });
  assert.match(await single.text(), /Choose two or three rooms, then select Compare again/);
});
test("active listing and guest request carry the same room reference", async () => {
  const res = await handle(request("/property/sample"), { rooms: async () => ({ state: "ready", rooms: [room] }) });
  assert.match(await res.text(), /kind=listing&amp;listing=sample/);
  const form = await handle(request("/enquire/?kind=listing&listing=sample"));
  assert.match(await form.text(), /name="listing" value="sample"/);
});
test("simultaneous submissions produce one record and one reference, a changed payload needs separate confirmation", async () => {
  const db = memoryStore();
  const form = { token: randomUUID(), kind: "tiffin", email: "student@example.test", place: "Test Building", note: "" };
  const opts = { store: () => db };
  const both = await Promise.all([handle(submit(form), opts), handle(submit(form), opts)]);
  assert.ok(both.every(r => r.status === 201));
  assert.equal(db.values.size, 1);
  const receipts = await Promise.all(both.map(r => r.text()));
  assert.equal(receipts[0], receipts[1]); assert.match(receipts[0], /Your building interest is recorded/);
  assert.equal((await handle(submit({ ...form, place: "Other" }), opts)).status, 409);
});
test("invalid fields and store outages preserve the form without a false receipt", async () => {
  const data = { token: randomUUID(), kind: "housing", email: "wrong", place: "Dwarka" };
  const invalid = await handle(submit(data));
  assert.equal(invalid.status, 422); assert.match(await invalid.text(), /aria-invalid="true"/);
  const res = await handle(submit({ ...data, email: "student@example.test" }), { store: () => { throw Error("test outage"); } });
  const body = await res.text();
  assert.equal(res.status, 503); assert.match(body, /value="Dwarka"/); assert.ok(body.includes(data.token)); assert.doesNotMatch(body, /Your housing enquiry is in/);
});
test("a building request can record non-binding preferences against a public room", async () => {
  const form = await handle(request("/enquire/?kind=tiffin&listing=room-7"));
  const html = await form.text();
  assert.match(html, /Room reference · room-7/);
  assert.match(html, /5 dinners/);
  const db = memoryStore(), token = randomUUID();
  const payload = {token, email:"test@example.test", kind:"tiffin", listing:"room-7", place:"Example, Kakrola", dinners:"3", window:"late", ceiling:"under8"};
  const res = await handle(submit(payload), {store:()=>db});
  assert.equal(res.status, 201);
  const saved = db.values.get("requests/"+token);
  assert.equal(saved.dinners, "3"); assert.equal(saved.window, "late");
  assert.equal(saved.listing, "room-7"); assert.equal(saved.ceiling, undefined);
  assert.match(await res.text(), /No dinner has been booked/);
  const bad = await handle(submit({...payload,dinners:"7"}),{store:()=>db});
  assert.equal(bad.status,422);
  assert.match(await bad.text(), /value="late" selected/);
});
test("owner requests have their own receipts and housing capture keeps the ceiling separate", async () => {
  const db = memoryStore();
  for (const kind of ["owner","housing"]) {
    const token = randomUUID();
    const res = await handle(submit({kind, token, email:"a@example.test", place:"Dwarka", move:"soon", ceiling:"8to10", dinners:"5"}), {store:()=>db});
    const record = db.values.get("requests/"+token);
    assert.equal(res.status,201);assert.equal(record.kind,kind);
    assert.equal(record.move, kind==="housing" ? "soon" : undefined);
    assert.equal(record.ceiling, kind==="housing" ? "8to10" : undefined);
    assert.equal(record.dinners,undefined);
    if (kind==="owner") assert.match(await res.text(), /No listing has been created/);
  }
});
test("support and deletion need no app, disclose scope and require explicit confirmation",async()=>{
  const support=await handle(request("/support/"));
  assert.match(await support.text(), /delete-account/);
  const start=await handle(request("/delete-account/"));
  assert.match(await start.text(),/permanently delete/);
  const db=memoryStore();
  const token=randomUUID(), details={token,kind:"deletion",email:"sample@example.test",note:"do not save this",place:"discard this"};
  const opts={store:()=>db};
  assert.equal((await handle(submit(details),opts)).status,422);
  assert.equal(db.values.size,0);
  const result=await handle(submit({...details,confirm:"delete"}),opts);
  assert.equal(result.status,201);
  assert.match(await result.text(), /verify your email/);
  const record=db.values.get("deletion-requests/"+token);
  assert.equal(record.note,"");assert.equal(record.place,"");
});
