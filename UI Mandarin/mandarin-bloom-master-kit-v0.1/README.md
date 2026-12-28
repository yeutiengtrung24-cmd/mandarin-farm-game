# Mandarin Bloom — Master Asset Kit (Foundation v0.1)

**Brand line:** Small Steps, Big Chinese Dreams!

This package establishes the visual direction and the first reference boards for the Mandarin Bloom asset ecosystem. It is a foundation release, not yet the complete production-ready library of individually exported assets.

## Included

- `01-brand-core/`: consolidated brand-system reference board.
- `02-character-master/`: character and mascot reference boards showing the current visual direction, poses and expressions.
- `03-reference-boards/`: wider ecosystem boards covering icons, UI samples, badges, effects, backgrounds, learning scenes and seasonal motifs.
- `docs/BRAND_GUIDELINES.md`: initial visual rules and character identity constraints.
- `docs/PRODUCTION_ROADMAP.md`: staged plan for turning reference boards into individual usable assets.
- `manifest/asset-manifest.json`: starter registry. Board images are registered; individual assets are intentionally marked as planned until separately exported and reviewed.

## Important production note

The generated boards are composite reference sheets. Their small icons, badges, characters and backgrounds are not yet individual transparent files. Do not crop them automatically and treat the crops as final assets without visual QA. The next production stage should generate/export individual assets or clean sprite sheets, then add exact paths, dimensions, formats and license/provenance notes to the manifest.

## Integration

Keep this package separate from application source until the project audit confirms the existing asset conventions. After that, map the approved files into the app's existing asset pipeline rather than introducing a parallel loader unnecessarily.
