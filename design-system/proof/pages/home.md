# Page override: home

Overrides MASTER.md for the homepage. Generated with ui-ux-pro-max (nextlevelbuilder/ui-ux-pro-max-skill, commit 3442615, 2026-11-26).

## What is taken from MASTER.md
- Style: Minimalism & Swiss Style (grid-based, spacious, high contrast, no decoration, radius 0, no shadows).
- Pattern: Trust & Authority + Conversion. Section order: Hero (credibility) > Proof (stats, certificate) > Solution overview > Clear CTA.
- Spacing: density 3/10, scale 24 / 32 / 48 / 64 / 96 px.
- Motion: subtle scroll reveal, 300–400 ms, small y offset (12 px), final state under reduced motion.
- Typography pairing: Playfair Display (display, 900, tight) + Inter (body) + JetBrains Mono (labels and numbers). Type-as-hero.
- Anti-patterns and the pre-delivery checklist apply in full.

## What is overridden, and why
- **Colour.** MASTER.md proposes trust blue + gold. The product already has an approved palette (paper #efede8, ink #111, muted #5e5e5e, one signal green #1f5c3a for verified states). Keeping it: a single accent used only for verified states and the primary CTA, as the Swiss style prescribes. Contrast checked: ink on paper 15:1, muted on paper 6.3:1, green on paper 6.9:1.
- **Buttons.** No 8 px radius and no translateY hover (layout-shifting hover is an anti-pattern in the same file). Radius 2 px, colour-shift hover, 200 ms.
- **Shadows.** None. The style says "sharp shadows if any"; the certificate uses a 1 px ink border instead.

## Section plan
1. Hero: label, H1 (two lines), one sentence, one primary CTA + one text link. Object on the right: the signed certificate.
2. Proof: four live numbers (unique backers, payments, teams, credibility) with the source stated ("Mollie test mode"). Labelled "example numbers" until the first backer.
3. Solution overview: three steps on a 12-column grid with hairlines.
4. Clear CTA: one serif sentence, one button.
