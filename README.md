# Quebert Design System

Quebert is a token-only CSS package for the visual foundation shared by
`quintonjason.com`, `learn.quintonjason.com`, and Transcript Grading.

The package exports design tokens only. It does not apply resets, element
styles, components, or layout rules.

## Install

```sh
npm install quebert-design-system
```

## Import

Import the tokens once from each app's global stylesheet entry point:

```js
import 'quebert-design-system/tokens.css'
```

For Astro stylesheets:

```css
@import 'quebert-design-system/tokens.css';
```

The `--qds-*` variables provide semantic colors, HSL channels for utility
framework integrations, typography, spacing, radii, and elevation. Dark values
activate when the root element has `data-theme="dark"` or a `.dark` class.
Site-specific token names can alias these shared values without forcing sites
to share components or page layouts.

## Scope

Start with the shared token foundation. Add component styles only when multiple
products have a proven need for the same implementation.

## License

MIT
