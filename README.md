# Quebert Design System

A token-only CSS design system: one shared visual foundation for [quintonjason.com](https://quintonjason.com), [learn.quintonjason.com](https://learn.quintonjason.com) and Transcript Grading.

**npm:** [`quebert-design-system`](https://www.npmjs.com/package/quebert-design-system) (v0.1.0)

## The problem

Three sites on three different stacks (Gatsby, Astro, and a TypeScript app) need to look like one family. Without a shared source, each site keeps its own copy of the colors, fonts and spacing, and every change has to be made three times.

## Why it matters

Shared tokens keep the sites recognizably one family and make a change once. Sharing *components* across three different frameworks would cost more than it saves, so Quebert shares only the decisions underneath them.

## How it works

One file, [`tokens.css`](tokens.css), defines 59 `--qds-*` custom properties:

| Group | Tokens | What they cover |
|---|---|---|
| Color | 24 | Semantic roles: `text`, `muted`, `surface`, `surface-raised`, `brand`, `accent`, `border`, `focus-ring`, `success`, `danger`, code, header and footer colors |
| HSL channels | 19 | Bare HSL channels named to match shadcn/ui-style Tailwind themes (`background`, `foreground`, `primary`, `card`, `ring`…), so Tailwind apps can use them with opacity |
| Space | 8 | `space-1` to `space-16` |
| Radius | 4 | `sm`, `md`, `lg`, `pill` |
| Font | 3 | `sans`, `display`, `mono` families |
| Shadow | 1 | `shadow-subtle` |

**Decisions**
- **Tokens only.** The package applies no resets, element styles, components or layout rules. Each site keeps its own components and layouts and aliases these values where it needs site-specific names.
- **Semantic names, not raw values.** Sites reference roles such as `--qds-color-text` or `--qds-color-surface`, not hex values, so a palette change doesn't touch site code.
- **Two naming layers.** `--qds-color-*` serves plain CSS. `--qds-hsl-*` exposes the same palette as HSL channels for Tailwind apps, so one package serves both.
- **Dark mode by attribute or class.** Dark values apply when the root has `data-theme="dark"` or a `.dark` class, so it works with both attribute-based and class-based theme switchers.
- **Components only when proven.** Shared component styles are added only when more than one product needs the same implementation.

## Use it

```sh
npm install quebert-design-system
```

Import the tokens once, from each app's global stylesheet entry point:

```js
import 'quebert-design-system/tokens.css'
```

In an Astro or plain CSS stylesheet:

```css
@import 'quebert-design-system/tokens.css';
```

Then use the variables:

```css
.card {
  background: var(--qds-color-surface-raised);
  color: var(--qds-color-text);
  padding: var(--qds-space-4);
  border-radius: var(--qds-radius-md);
  box-shadow: var(--qds-shadow-subtle);
  font-family: var(--qds-font-sans);
}

.card:focus-visible {
  outline: 2px solid var(--qds-color-focus-ring);
}
```

## What's next

- A token reference page with color swatches and contrast ratios.
- A check in CI that the light and dark text and surface pairs meet WCAG AA contrast.

## License

MIT
