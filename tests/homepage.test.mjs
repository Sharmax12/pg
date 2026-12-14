import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const homepage = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("homepage offers a direct locality and campus search", () => {
  assert.match(homepage, /<form class="hero-search" action="\/housing\/" method="get">/);
  assert.match(homepage, /<input id="hero-locality" name="locality" type="search"/);
  assert.match(homepage, /list="hero-locality-suggestions"/);
  assert.match(homepage, /<datalist id="hero-locality-suggestions">[\s\S]*NSUT Dwarka[\s\S]*Karol Bagh[\s\S]*<\/datalist>/);
  assert.match(homepage, /Search published rooms by locality or campus/);
});
