# Mandarin Bloom — Initial Brand Guidelines

## Brand essence
- Name: Mandarin Bloom
- Tagline: Small Steps, Big Chinese Dreams!
- Promise: make learning Chinese feel welcoming, joyful, encouraging and achievable from the first step.
- Personality: warm, curious, playful, gentle, optimistic and supportive.

## Visual direction
- Storybook anime illustration with hand-painted warmth, soft daylight, gentle texture and expressive faces.
- Chinese cultural details should be welcoming and contextually accurate: traditional streets, gardens, lanterns, tea houses, classroom objects and everyday life.
- Use rounded shapes and soft edges for friendly learning UI.
- Keep functional UI legible and restrained; detailed illustration belongs in hero scenes, lesson moments and reward moments.

## Character identity — heroine
- Young woman with a short, dark, softly layered bob and a friendly expressive face.
- Signature outfit reference: dark short-sleeve blouse with a small checked collar and light wide-leg trousers.
- Friendly learner/guide energy; can read, write, listen, explain, celebrate and explore.
- Preserve face shape, hairstyle silhouette, outfit cues and overall proportions across new poses.

## Character identity — flower mascot
- Small, round, cream-white flower character with soft petal silhouette.
- Green sprout/leaves on top, warm orange scarf, rosy cheeks and simple expressive face.
- Often carries a red learning book with the character 中, but props may change by context.
- Preserve petal count/silhouette, sprout, scarf, face placement and rounded proportions.

## Initial palette (working tokens; refine against approved source files)
- Bloom Coral: `#F27D68`
- Petal Peach: `#F7B49A`
- Warm Cream: `#FFF3E2`
- Storybook Paper: `#F8E7D0`
- Leaf Green: `#91B66B`
- Sky Blue: `#8EC8E8`
- Ink Brown: `#51372F`
- Soft Gold: `#F4B84D`

## Typography direction
- Display: rounded, friendly handwritten/script display face for the brand wordmark only.
- UI: highly legible rounded sans-serif; use a proper font with Chinese glyph coverage for Chinese text.
- Avoid using decorative script for body copy, pronunciation, lesson instructions or controls.

## Asset rules
1. Do not use Studio Ghibli logos, characters, names or protected franchise elements. Treat the approved look as an original storybook-anime direction.
2. No third-party brand marks in generated scenes.
3. Prefer transparent PNG/WebP for character cutouts and stickers; SVG for simple icons; WebP/AVIF for large scenes; Lottie or code-based motion for animations.
4. Export individual assets with consistent padding and predictable anchor points.
5. Keep a source/reference, asset ID, dimensions, format, variant and usage note in the manifest.
6. Never change character identity to fit a single scene. Change pose, prop or expression instead.
7. Keep text out of reusable illustration assets unless the text itself is the asset; render lesson text in the app for localization and accessibility.

## Accessibility and performance
- Provide descriptive alt text for meaningful images.
- Do not encode essential learning instructions only inside images.
- Lazy-load below-the-fold scenes and use responsive image sizes.
- Prefer vector icons and CSS motion for simple UI states.
- Respect reduced-motion preferences; provide static fallbacks for motion assets.
