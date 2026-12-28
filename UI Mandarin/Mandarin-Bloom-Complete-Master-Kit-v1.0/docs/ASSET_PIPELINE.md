# Asset Pipeline

1. Create new art from the approved character references and palette.
2. Export individual assets with transparent backgrounds where appropriate.
3. Name files using lowercase kebab-case; use stable IDs in the manifest.
4. Prefer SVG for UI icons, WebP for large scenes, PNG for transparent character art, and Lottie only after animation validation.
5. Provide 1x/2x sizes only where raster scaling requires them.
6. Compress raster assets and lazy-load below-the-fold illustrations.
7. Never map a manifest ID to a file that does not exist.

## Lesson mapping
Do not generate one bespoke image per lesson by default. Map lesson topics to reusable scenes, objects, character reactions and vocabulary illustrations. Store lesson-to-asset relationships in data, not in component conditionals.
