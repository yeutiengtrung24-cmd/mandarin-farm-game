# Codex Integration Notes

1. Keep this asset library separate from lesson content and scheduling logic.
2. Resolve assets by stable IDs through `08-manifest/asset-manifest.json` (or a generated app-side manifest module).
3. Do not hardcode image paths in 1,095 lesson records. Map theme/lesson metadata to reusable asset IDs.
4. Lazy-load large illustrations and backgrounds; preload only critical above-the-fold assets.
5. Use SVG for functional icons, WebP for large raster illustrations, transparent PNG/WebP for character cutouts, and Lottie/sprite assets for motion.
6. Include `prefers-reduced-motion` handling and static fallbacks.
7. Validate mobile crops, image dimensions, file sizes, alt text, and CJK font coverage.
8. Do not replace existing app assets or components until the repository has been audited and a migration plan approved.
