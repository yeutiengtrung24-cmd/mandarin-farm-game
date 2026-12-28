# Asset Naming Convention

Use lowercase kebab-case for filenames and stable dot-separated IDs in the manifest.

Examples:
- `character-main-smile-front.webp` → `character.main.expression.smile.front`
- `mascot-happy-transparent.webp` → `character.mascot.expression.happy`
- `ic-learning-audio-24.svg` → `icon.learning.audio.24`
- `bg-chinese-garden-spring-wide.webp` → `background.garden.spring.wide`
- `fx-petal-drift.json` → `effect.petal.drift`
- `anim-mascot-wave.json` → `animation.mascot.wave`

Do not encode mutable lesson numbers into reusable asset IDs. Store lesson-to-asset mappings separately.
