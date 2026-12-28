# Mandarin Bloom — Master Asset Kit v1.0

**Brand direction:** Storybook Anime  
**Tagline:** Small Steps, Big Chinese Dreams!

## Package status

This is the **Master Reference & Production Foundation** package. It contains the generated master visual board, brand direction, character identity notes, asset taxonomy, naming rules, and a starter manifest for future integration.

It is **not yet a complete production-ready library of individually exported assets**. The visual board is a composite reference image; individual icons, character cutouts, backgrounds, and animation files still need to be produced/exported as separate assets and quality-checked before use in the application.

## Character identity anchors

### Main character
- Young woman with short, softly layered dark-brown/black hair and a friendly smile.
- Black short-sleeve blouse with a small black-and-white gingham collar.
- Light/white wide-leg trousers in the established reference outfit.
- Warm, approachable, encouraging personality.

### Flower mascot
- Round cream-white flower character with soft rounded petals.
- Green sprout/leaves on top and green leaf accents near the body.
- Orange scarf as the key recognition feature.
- Cute expressive face, rosy cheeks, small rounded body proportions.

Keep these visual anchors stable across future poses, seasonal variants, and animations. New outfits should be treated as explicit variants, not silent redesigns.

## Visual direction
- Storybook anime illustration, hand-painted feel, soft warm lighting.
- Warm cream base, coral/orange accents, botanical greens, sky blues, gentle pinks.
- Friendly rounded UI details; keep functional UI icons simpler and clearer than decorative illustrations.
- Avoid copying third-party logos, café signage, copyrighted character designs, or branded props from source photos.

## Folder map

- `01-brand-core/` — brand system references and rules.
- `02-character-master/` — character identity and character-sheet references.
- `03-icon-library/` — icon system specification.
- `04-stickers-effects/` — sticker and effect specification.
- `05-backgrounds/` — world/scene specification.
- `06-animation-reference/` — motion principles and key-pose references.
- `07-gamification/` — badge/reward specification.
- `08-manifest/` — machine-readable asset manifest.
- `docs/` — production and integration guidelines.

## Suggested production order
1. Export clean character masters (transparent PNG/WebP) and separate mascot master.
2. Create expression/pose variants while preserving the identity anchors.
3. Build functional SVG icons and illustrated learning icons as separate files.
4. Create backgrounds and learning illustrations by reusable theme families.
5. Build motion assets (Lottie or sprite sequences) from approved character masters.
6. Map asset IDs to lesson themes through the manifest; do not hardcode paths across 1,095 lessons.

## Integration notes
Use the stable `assetId` in application code and resolve file paths through the manifest. Lazy-load large illustrations and backgrounds. Prefer SVG for functional icons, WebP for large raster scenes, transparent PNG/WebP for character cutouts, and Lottie only when animation complexity justifies it.
