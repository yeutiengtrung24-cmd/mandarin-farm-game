# Asset performance guidance

1. Import the CSS effects once at the application root.
2. Lazy-load SVG decorations and VFX that are not in the first viewport.
3. Prefer CSS for simple hover, press, focus, fade and shimmer states.
4. Do not mount many particle layers simultaneously; use one or two ambient layers per screen.
5. Disable or simplify motion under `prefers-reduced-motion`.
6. Keep lesson content and answer controls readable; never place high-contrast VFX behind text.
7. Use festival VFX as seasonal overlays rather than permanently active global effects.
8. For the 1,095-lesson curriculum, reuse category assets and load by lesson context instead of creating a unique heavy image per lesson.
