# Mandarin Bloom — Theme, Layout & VFX Pack 05

This pack expands the brand system beyond character stickers and motion presets.

## Included
- 12 switchable visual themes (brand default, study moods and seasonal/festival palettes).
- 16 responsive page-layout recipes for dashboard, lessons, flashcards, quizzes, calendar, journey map, achievements, reports, catalog, stories, profile and festival landing pages.
- 20 independent SVG decorative VFX overlays.
- React `ThemeRoot` and `PageShell` starter components.
- JSON catalogs and a top-level manifest.

## Quick integration
Import both CSS files once:
```tsx
import "./themes/mandarin-bloom-themes.css";
import "./layouts/mandarin-bloom-layouts.css";
```
Wrap the app or page:
```tsx
<ThemeRoot theme="spring-garden">
  <PageShell title="Your learning garden" layout="dashboard">
    <div className="mb-card">Continue learning</div>
    <aside className="mb-card">Weekly goal</aside>
  </PageShell>
</ThemeRoot>
```
Switch theme by changing the `theme` prop or setting `data-theme` on a root element.
Use layout classes as composition recipes, not as a replacement for the app's existing routing, business logic or accessibility semantics.

## Important
- This is a design-system starter pack. It does not inspect or modify your existing web app.
- Keep the brand's `spring-garden` as the default; use festival themes as temporary seasonal skins.
- Avoid applying multiple high-motion VFX layers to lesson text or controls.
- Test contrast and responsive behavior with your actual content before production.
