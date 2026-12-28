# Mandarin Bloom — Character Motion Pack 04

A reusable motion and ambient-effect library for a large learning web app.

## Contents
- 45 CSS animation presets for mascot-like motion, UI entrances, feedback, progress, celebration, and ambient decoration.
- 12 standalone editable SVG effects with transparent backgrounds.
- React `MotionPreset` and `MascotReaction` starter components.
- JSON manifest and motion catalog.

## Install
1. Copy `css/mandarin-bloom-motion.css` into your app's global styles or import it once.
2. Copy `svg-effects/` and the previous mascot sticker batch into your public asset directory.
3. Copy the React components and adjust import paths to match your app.
4. Use classes such as `mb-breathe`, `mb-mascot-enter`, `mb-level-up`, `mb-petal-drift`, and `mb-sparkle`.

## Example
```tsx
import "./mandarin-bloom-motion.css";
import { MotionPreset } from "./MotionPreset";

<MotionPreset motion="mascot-enter" delayMs={120}>
  <img src="/assets/mandarin-bloom/stickers/mb-mascot-hello.svg" alt="Mascot says hello" />
</MotionPreset>
```

## Notes
- CSS presets are reusable primitives, not 45 separate character drawings.
- SVG effects are independent decorative layers and can be composed with UI or character assets.
- The React reaction component references filenames from Batch 03; keep that batch's sticker files at the matching public path.
- Use motion sparingly on dense lesson screens. Respect reduced-motion preferences and avoid animating large groups simultaneously.
