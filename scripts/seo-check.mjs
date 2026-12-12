import {readFileSync, existsSync} from "node:fs";
import assert from "node:assert/strict";
import { campusPage, supportPage, enquiryPage } from "../lib/housing-pages.mjs";
const dynamicCampus = campusPage({ state: "unconfigured" }, { budget: "", room: "", page: 1 });
const functionRoutes = new Map([["housing/",dynamicCampus],["support/",supportPage()],["delete-account/",enquiryPage({kind:"deletion"})]]);
for(const [route, html] of functionRoutes) assert(html.includes("<h1>"), "Missing heading on "+route);
const origin = "https://www.habirove.com";
const read = p => readFileSync(p, "utf8");
const sitemap = read("sitemap.xml");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert(urls.length >= 7, "Missing sitemap URLs");
assert.equal(new Set(urls).size,urls.length,"Duplicate sitemap URL");
assert(read("robots.txt").includes("Sitemap: "+origin+"/sitemap.xml"));
const titles = new Set();
for (const value of urls) {
 const u = new URL(value);
 assert.equal(u.origin,origin);
 const path = u.pathname.endsWith("/") ? u.pathname.slice(1)+"index.html" : u.pathname.slice(1);
 const html = u.pathname === "/housing/" ? dynamicCampus : read(path);
 assert(html.includes('rel="canonical" href="'+value+'"'), "Canonical mismatch: "+path);
 assert(!/<meta[^>]+noindex/i.test(html),"Indexable page marked noindex: "+path);
 const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
 assert(title && !titles.has(title),"Missing or duplicate title: "+path); titles.add(title);
 assert(/<meta name="description" content="[^"]+"/.test(html),"Missing description: "+path);
 assert.equal((html.match(/<h1(?:\s|>)/gi)||[]).length,1,"Expected one H1: "+path);
 for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
 for(const m of html.matchAll(/href="(\/[^"#?]*)(?:#[^"]*)?"/g)){
  const p=m[1].slice(1); if (!p) continue;
  assert(functionRoutes.has(p) || existsSync(p.endsWith("/")?p+"index.html":p),"Missing local link: "+p+" in "+path);
 }
 console.log("PASS",value);
}
assert(/noindex/.test(read("thanks.html")));
assert(/noindex/.test(read("404.html")));
console.log("Static SEO checks passed.");
