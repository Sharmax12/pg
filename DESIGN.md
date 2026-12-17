# Habirove design direction

## Visual identity
Forest green (#173d32), warm ivory (#fbf9f4), muted gold (#c99a45), dark gold for text (#80591e), dark green ink (#162d26). The design should feel calm, practical and residential rather than a generic SaaS template.

## Typography
Manrope for headings and DM Sans for body text; restrained Georgia italic accent. Use readable 16px body copy, balanced headlines, visible focus and clear contrast. Gold is a brand accent, not low-contrast small text.

## Layout
One dominant action per surface. The homepage leads with Delhi-wide PG discovery; the housing route supports locality or campus search, budget and room-type filters. Keep the result address visible and state that suggestions are search terms, not inventory promises. Prefer editorial sections and dividers to repeating cards, ornamental badges or floating overlays. Keep controls comfortably tappable, and switch two-column content to a single column on phones.

## Accessibility and behavior
Use native semantics, visible keyboard focus, Escape to dismiss mobile navigation, reduced-motion support, readable calculator states and persistent privacy notice. Locality search uses a plain text field with suggestions and must work by keyboard as well as touch. Maintain the existing form, download and calculator contracts. Do not introduce production live overlays, trackers or additional runtime libraries.

## Homepage experience

- Start with an actual locality/campus search form; it is the primary action, not a decorative link to a later section.
- Offer a small set of direct campus/locality search shortcuts, but explain that search suggestions do not promise inventory.
- The adjacent quote worksheet is illustrative only. It must never look like a live property card or use fabricated rents, photos, reviews or availability.
- Keep the budget calculator immediately after the hero so visitors can compare owner-provided amounts before joining early access.
- Keep the forest / ivory / gold identity and Manrope + DM Sans pairing. Use editorial dividers, strong type hierarchy and a responsive split layout rather than generic feature-card grids.

## Premium homepage visual treatment

- Use the locally hosted, optimised WebP interior image as concept photography in the homepage hero. The image is visual context, never a live listing, and must carry a visible caption and descriptive alt text.
- Keep the hero search form as the primary action. The image supports the product story; it must not obscure the search field or become a fake room detail card.
- Place a restrained comparison-factor band between the hero and budget calculator: rent, move-in cash, everyday costs, and living context.
- Keep motion limited to a gentle image hover affordance; respect reduced-motion preferences. Do not autoplay video or add a video control unless a real, approved tour asset exists.
- Keep the calculator and search readable on mobile, with the concept image stacked below the search content and its comparison note adapted to a compact layout.
- Social preview imagery should use the same first-party concept asset, with metadata describing it as illustrative.
