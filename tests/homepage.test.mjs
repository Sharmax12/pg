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

test("homepage offers one-tap starting points for common campus areas", () => {
  assert.match(homepage, /aria-label="Popular starting points"/);
  assert.match(homepage, /\/housing\/\?locality=NSUT%20Dwarka/);
  assert.match(homepage, /\/housing\/\?locality=North%20Campus/);
  assert.match(homepage, /\/housing\/\?locality=Satya%20Niketan/);
  assert.match(homepage, /\/housing\/\?locality=Karol%20Bagh/);
});

test("homepage comparison preview is explicitly illustrative, not live inventory", () => {
  assert.match(homepage, /Illustrative worksheet/);
  assert.match(homepage, /Illustrative comparison layout, not live listing data/);
  assert.doesNotMatch(homepage, /verified rooms|verified PGs|guaranteed availability/i);
});

test("homepage keeps the housing route, budget calculator and waitlist contract", () => {
  assert.match(homepage, /action="\/housing\/" method="get"/);
  assert.match(homepage, /id="budget-form"/);
  assert.match(homepage, /name="pgfinders-waitlist"/);
  assert.match(homepage, /form-name" value="pgfinders-waitlist"/);
});

test("homepage uses a locally hosted, optimised concept interior image", () => {
  assert.match(homepage, /\/assets\/habirove-room-interior\.webp/);
  assert.match(homepage, /fetchpriority="high"/);
  assert.match(homepage, /width="1200"\s+height="800"/);
  assert.match(homepage, /Concept photography for visual context only/);
  assert.match(homepage, /not a live Habirove property listing/);
  assert.doesNotMatch(homepage, /images\.unsplash\.com/);
});

test("homepage explains the four practical factors behind a useful PG comparison", () => {
  assert.match(homepage, /The details make the difference/);
  assert.match(homepage, /Monthly rent/);
  assert.match(homepage, /Move-in cash/);
  assert.match(homepage, /Everyday costs/);
  assert.match(homepage, /Living context/);
});
