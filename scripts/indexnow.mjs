// Run after the canonical site is deployed. Supply only changed paths.
const host = "www.habirove.com";
const key = "b00eef55b46af6b794268a60a24d4a6db";
const origin = "https://" + host;
const keyLocation = origin + "/" + key + ".txt";
const args = process.argv.slice(2);
if (!args.length) throw new Error("Pass changed paths, e.g. npm run seo:indexnow -- / /guides/pg-near-nsut/");
const urlList = [...new Set(args.map(value => {
  const url = new URL(value, origin);
  if (url.origin !== origin || url.search || url.hash) throw new Error("Expected canonical same-host URL: " + value);
  return url.href;
}))];
const ownership = await fetch(keyLocation, { redirect: "error", signal: AbortSignal.timeout(15000) });
if (!ownership.ok || (await ownership.text()).trim() !== key) throw new Error("Deploy the IndexNow key file first.");
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation, urlList }), signal: AbortSignal.timeout(15000)
});
console.log("IndexNow status:", response.status);
if (![200, 202].includes(response.status)) throw new Error(await response.text());
console.log("Notification accepted or pending validation; indexing is not guaranteed.");
