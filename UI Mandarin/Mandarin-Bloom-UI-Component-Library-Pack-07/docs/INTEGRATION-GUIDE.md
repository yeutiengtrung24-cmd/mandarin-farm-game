# Batch 07 integration guide

## Install
Copy the `themes/` folder into the app's design-system directory. Import `themes/mandarin-bloom-ui.css` once at the application root.

## Activate a theme
Set `data-mb-theme="storybook-core"` on the app shell. Available theme IDs are listed in `themes/theme-tokens.json`.

## Use recipes
The HTML files in `components/` and `layouts/` are design recipes and structural references. They are not drop-in React components: adapt them to your app's existing component system, routing, state, and accessibility patterns.

## Recommended integration order
1. Add theme tokens and CSS.
2. Map existing buttons, cards, inputs, badges and progress indicators to the new classes.
3. Integrate navigation and responsive layouts.
4. Adapt lesson-specific recipes to the current lesson data model.
5. Add feedback states and test keyboard navigation, mobile layouts and reduced motion.

## Guardrails
- Preserve all existing lesson data, IDs, routing, authentication, progress and scheduling logic.
- Do not replace application logic with static HTML snippets.
- Do not create 1,095 bespoke page components; render lesson screens from reusable templates and data.
- Validate color contrast and focus indicators in every theme.
- Seasonal themes should change tokens and optional decoration layers, not the underlying learning workflow.
