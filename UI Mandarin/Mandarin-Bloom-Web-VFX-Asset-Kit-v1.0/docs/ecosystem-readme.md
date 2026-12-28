# Mandarin Bloom Master Ecosystem v2.0 — Foundation

This package contains a usable starter system: brand tokens, independently addressable SVG icon files, decorative SVGs, CSS motion primitives, festival theme configuration scaffolds, a visual reference board, and an asset manifest.

## Important production status
- SVG icons and decorations are independent starter assets, not bespoke illustrated final iconography.
- The reference board is a visual direction board; it is not a source of individually extracted character PNGs.
- Character/mascot transparent pose libraries, authored scene backgrounds, production sprite animations, Lottie/Rive files, full UI component implementation, sound design, and lesson-specific illustrations remain to be produced and validated.
- Festival JSON files are theme configuration scaffolds; they do not imply the corresponding art assets already exist.

## Integration
Import `brand/design-tokens.json`, load `animations/css/mandarin-bloom-motion.css`, and resolve asset paths via `manifest/asset-manifest.json`. Respect `prefers-reduced-motion`.
