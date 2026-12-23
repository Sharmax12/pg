# Habirove — Student Accommodation in Delhi

**Official website:** [habirove.com](https://www.habirove.com/) · [Early access](https://www.habirove.com/#early-access) · [Housing guides](https://www.habirove.com/#housing-guides)

Habirove, formerly PGFinders, is building a clearer way for students and young professionals to compare PG accommodation in Delhi. The new canonical website is `www.habirove.com`.

A responsive static marketing site for Habirove (formerly PGFinders), using the forest-green / warm-ivory / muted-gold brand identity. It is intentionally separate from the Expo mobile app repository so marketing-site changes don't destabilize the app.

## What's included

- `index.html` — homepage, value propositions, how-it-works, early-access form, and FAQs
- `styles.css` — responsive layouts and brand styling
- `script.js` — mobile navigation, current footer year, and Netlify Forms submission
- `netlify/functions/on-waitlist.mjs` — verified submission event and Zoho SMTP confirmation
- `mail.js` — legacy standalone Express API, not used by the production form
- `thanks.html` — post-signup confirmation page
- `privacy.html` — launch-stage privacy notice for early-access signups
- `robots.txt` and `sitemap.xml` — basic discovery metadata
- `assets/habirove-logo.png` — current house emblem used for the site logo and favicon
- `assets/pgfinders-linkedin-cover.png` — legacy LinkedIn cover artwork, not referenced by current site pages
- `netlify.toml` — static publish configuration and basic response headers

## Preview locally

Because this is a static site, you can open `index.html` directly. For a more realistic preview, run a local server from this folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

The waitlist form is disabled in localhost JavaScript preview. Test capture in a deployed Netlify preview.

## Deploy with Netlify

1. Enable form detection in Netlify and deploy this repository again.
2. Confirm the existing `pgfinders-waitlist` form appears in Forms. The legacy internal form name is deliberately retained to avoid splitting the existing submission history.
3. Set Functions-scoped environment variables in the Netlify dashboard: SMTP_HOST (exact Zoho server from account settings), SMTP_PORT (465 or 587), SMTP_USER (authenticated mailbox), SMTP_PASS (app-specific password), EMAIL_FROM (authorized mailbox or sending alias).
4. Redeploy and submit a test email you control. Check verified Forms submissions, the on-waitlist function log and inbox/spam separately.
5. Netlify's verified form event sends the welcome email asynchronously. Capture is independent of SMTP success. A successful signup does not guarantee delivery; failed sends must be reviewed in function logs. Duplicate suppression and durable retry are not implemented. Monitor abuse and Zoho sending limits before wider launch.

The public form posts URL-encoded data directly to Netlify Forms. The old standalone Express `mail.js` is retained for legacy/local use only, not used by the deployed form. Do not expose that endpoint publicly. No secrets belong in source control.

## Before production

- Keep the homepage comparison concept clearly labelled; replace remaining illustrative social preview imagery with owned or licensed brand assets as appropriate.
- Verify Netlify form capture in a deployed preview.
- Add the production app link once the mobile/web app has a stable public URL; do not send users to an unfinished login flow.
- Review the launch-stage `privacy.html` and confirm your data-retention process/contact channel with the team before collecting signups at scale. The page does not invent an email address or claim live listing verification.
- Confirm the copy about the Delhi launch is still accurate.

## Suggested architecture

- `www.habirove.com`: marketing, product story, FAQs, SEO, and early access
- `app.habirove.com` (proposed, later): authenticated web experience, if/when you deploy one
- Mobile app: Expo application from `application_Pg_finders`

This is a proposed split, not a claim that the subdomain or app is configured today.


## Impeccable design workflow (developer-only)

The project uses the upstream [Impeccable](https://github.com/pbakaus/impeccable) design playbooks. Install the pinned Codex skill in a local checkout with Node 18.19+:

```sh
npm run design:install
```

Restart Codex, approve the project's design hook in `/hooks` if you choose to enable it, then use `$impeccable critique index.html` or `$impeccable polish index.html`. PRODUCT.md and DESIGN.md describe the existing product and visual direction. Run `npm run design:check` for source detection and `npm run design:check:live` for the deployed page (requires Chrome or Edge). Exit code 2 indicates findings; exit code 1 means a scan failure. Check mobile and desktop in a browser before merging. The installer is a developer command, never part of the Netlify build.



## Search visibility and release checks

- Run `npm run seo:check` locally (Node 20+; no dependencies required for this check). It checks the sitemap, canonical URLs, title uniqueness, headings, JSON-LD and local links.
- After deployment, verify `https://www.habirove.com/robots.txt`, `https://www.habirove.com/sitemap.xml`, all seven public pages and a genuinely missing URL returning HTTP 404. Confirm the primary domain, HTTPS and old public-page redirects in Netlify. Do not redirect legacy API endpoints without a mobile-app migration.
- Verify both old and new domains in Google Search Console; submit the sitemap and request indexing for the homepage and new guides. Use Change of Address only after the redirects and ownership are confirmed.
- Verify the canonical site in Bing Webmaster Tools and submit the sitemap. The IndexNow key file is public and is not an account secret. After the key is live, notify changed URLs with `npm run seo:indexnow -- / /about.html /guides/pg-near-nsut/ /guides/pg-safety-checklist/ /guides/pg-budget-delhi/`. Do not repeatedly submit unchanged URLs. This is not Google's indexing API.
- Review PageSpeed Insights on mobile and desktop; track actual LCP, INP and CLS instead of assuming a passing score. Check keyboard navigation, contrast, mobile layouts, the form and APK link in a deployed preview.
- Keep useful first-party guides updated as evidence changes. No fake inventory, reviews, certificates or unsupported claims. Do not create thin locality pages. Publish original research only with methodology, dates and appropriate consent.
- Search crawlers are permitted; OpenAI search access is explicit. Existing wildcard access for other bots is unchanged. Google says llms.txt is not required for its AI features; there is no special AI ranking guarantee.
- Update genuine social profiles to link to the canonical domain. Do not create a Google Business Profile unless the business meets in-person eligibility requirements.

References: [Google AI search guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [Google Search Essentials](https://developers.google.com/search/docs/essentials), [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [IndexNow protocol](https://www.indexnow.org/documentation), [Google Business Profile eligibility](https://support.google.com/business/answer/13763036).

### Student housing and enquiries

The first-party routes are `/housing/`, `/property/<id>` and `/enquire/`. They render in a Netlify Function and work without client JavaScript. Set function-scoped `HABIROVE_SUPABASE_URL` and `HABIROVE_SUPABASE_PUBLISHABLE_KEY` to the same public listing project used by the Android app. Retain anonymous row-level read policies for published listings. Use the publishable key only. When the Delhi feed is unconfigured the housing page accepts enquiries; a feed outage offers retry.

Review housing, room and tiffin submissions in the site's **Blobs → student-enquiries** store under `requests/`. Each record includes the reply email, type, reference and received time. The team must review this inbox to reply. Tiffin requests measure building interest only. Retries of the same form preserve its receipt. No account or payment is required. Run `npm test` and `npm run seo:check` before deployment.
