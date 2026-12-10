# Habirove marketing website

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
- `assets/pgfinders-mark.svg` — brand mark / favicon
- `assets/pgfinders-linkedin-cover.png` — legacy LinkedIn cover artwork (replace before the full rebrand)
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

- Replace the sample accommodation photography with Habirove-owned photos or licensed images before a large public launch. Current imagery is loaded from Unsplash URLs and requires internet access.
- Verify Netlify form capture in a deployed preview.
- Add the production app link once the mobile/web app has a stable public URL; do not send users to an unfinished login flow.
- Review the launch-stage `privacy.html` and confirm your data-retention process/contact channel with the team before collecting signups at scale. The page does not invent an email address or claim live listing verification.
- Confirm the copy about the Delhi launch is still accurate.

## Suggested architecture

- `pgfinders.com`: marketing, product story, FAQs, SEO, and early access
- `app.pgfinders.com` (later): authenticated web experience, if/when you deploy one
- Mobile app: Expo application from `application_Pg_finders`

This is a proposed split, not a claim that the subdomain or app is configured today.


## Impeccable design workflow (developer-only)

The project uses the upstream [Impeccable](https://github.com/pbakaus/impeccable) design playbooks. Install the pinned Codex skill in a local checkout with Node 18.19+:

```sh
npm run design:install
```

Restart Codex, approve the project's design hook in `/hooks` if you choose to enable it, then use `$impeccable critique index.html` or `$impeccable polish index.html`. PRODUCT.md and DESIGN.md describe the existing product and visual direction. Run `npm run design:check` for source detection and `npm run design:check:live` for the deployed page (requires Chrome or Edge). Exit code 2 indicates findings; exit code 1 means a scan failure. Check mobile and desktop in a browser before merging. The installer is a developer command, never part of the Netlify build.

