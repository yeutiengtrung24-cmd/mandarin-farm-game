# Mandarin Bloom — Complete Master Asset Kit v1.0

A practical starter library for the Mandarin Bloom learning app. It includes eight individually cropped transparent main-character poses, a mascot source strip, 26 hand-authored SVG icons, four decorative effect SVGs, brand tokens, React wrappers, visual reference boards, and a machine-readable manifest.

## Install
1. Copy `icons/`, `characters/`, and `effects/` to your app's `public/mandarin-bloom/` directory.
2. Copy `tokens/brand.css` into your global stylesheet import path.
3. Adapt the React wrappers in `components/` to your app's framework and asset base path.
4. Use `manifest/asset-manifest.json` as the source of truth for available files.

## Important asset status
- `characters/main-character/poses/*.png`: individually cropped transparent pose images, ready to use.
- `icons/**/*.svg`: standalone editable vector icons, ready to use.
- `effects/svg/*.svg`: standalone decorative vector effects, ready to use.
- `characters/mascot/reference/mascot-original-strip.webp`: original mascot strip reference; it has a baked checkerboard and is **not** a clean transparent production sprite.
- `illustrations/reference-boards/*`: overview boards for art direction only, not individual lesson assets.

This is a complete **foundation kit**, not a claim that 1,095 lesson-specific illustrations or finished Lottie animations have already been produced. Those need separate batches and validation.
