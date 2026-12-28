# Icon naming and usage

- Prefix all asset IDs with `mb-`.
- Icon filenames use `mb-{concept}.svg`; preserve the 24x24 viewBox.
- Use `currentColor`; set size through CSS or component props.
- Keep icons decorative with `aria-hidden=true` when adjacent text already names the action.
- Give icon-only controls an accessible label in the consuming UI.
- Use filled/solid variants only for selected or active states; do not mix unrelated icon families.
- Use the `icons` section of `manifest.json` as the source of truth.
