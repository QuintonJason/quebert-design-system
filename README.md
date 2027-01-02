# Quebert Design System

A token-only CSS design system: one shared visual foundation for [quintonjason.com](https://quintonjason.com), [learn.quintonjason.com](https://learn.quintonjason.com) and Transcript Grading.

## Resources

- [Figma file](https://www.figma.com/design/hrc0tIEniy7pVD5aLDibLJ/Quebert): every color in light and dark with contrast ratios, plus type, spacing and radius
- [npm package](https://www.npmjs.com/package/quebert-design-system) (v0.1.7)
- [Case study](https://quintonjason.com/work/quebert-design-system/)

## The problem

Three sites on three different stacks (Gatsby, Astro, and a TypeScript app) need to look like one family. Without a shared source, each site keeps its own copy of the colors, fonts and spacing, and every change has to be made three times.

## Why it matters

Shared tokens keep the sites recognizably one family and make a change once. Sharing *components* across three different frameworks would cost more than it saves, so Quebert shares only the decisions underneath them.

## How it works

One file, [`tokens.css`](tokens.css), defines 96 `--qds-*` custom properties:

| Group | Tokens | What they cover |
|---|---|---|
| Color | 26 | Semantic roles: `text`, `muted`, `surface`, `surface-raised`, `brand`, `brand-fill` (green behind text), `accent`, `border`, `focus-ring`, `success`, `danger`, code, header and footer colors |
| HSL channels | 19 | Bare HSL channels named to match shadcn/ui-style Tailwind themes (`background`, `foreground`, `primary`, `card`, `ring`…), so Tailwind apps can use them with opacity |
| Space | 15 | `space-1` (4px) to `space-20` (80px). The number is the size in quarter-rems, so `space-2-5` is 2.5 steps, or 10px |
| Radius | 5 | `sm` (4px), `sm-md` (6px), `md` (8px), `lg` (10px), `pill` |
| Font | 3 | `sans`, `display`, `mono` families |
| Font size | 9 | `font-size-xs` (12px) to `font-size-5xl` (48px), the same sizes as Tailwind's `text-xs` to `text-5xl` |
| Font weight | 4 | `regular` (400), `medium` (500), `semibold` (600), `bold` (700) |
| Line height | 3 | `tight` (1.2) for headings, `normal` (1.55), `relaxed` (1.65) for long text |
| Letter spacing | 3 | `wide` (0.04em), `wider` (0.06em), `widest` (0.08em), for uppercase labels |
| Shadow | 1 | `shadow-subtle` |
| Duration | 4 | `instant` (80ms) for presses, `fast` (150ms) for hover and exits, `base` (250ms) for things that enter or move, `slow` (400ms) for large areas |
| Easing | 4 | `standard` for moving between two places, `enter` (slows down), `exit` (speeds up), `emphasized` (overshoots slightly, for small things only) |

**Decisions**
- **Tokens only.** The package applies no resets, element styles, components or layout rules. Each site keeps its own components and layouts and aliases these values where it needs site-specific names.
- **Semantic names, not raw values.** Sites reference roles such as `--qds-color-text` or `--qds-color-surface`, not hex values, so a palette change doesn't touch site code.
- **Two naming layers.** `--qds-color-*` serves plain CSS. `--qds-hsl-*` exposes the same palette as HSL channels for Tailwind apps, so one package serves both.
- **Dark mode by attribute or class.** Dark values apply when the root has `data-theme="dark"` or a `.dark` class, so it works with both attribute-based and class-based theme switchers.
- **Reduced motion built in.** When someone asks their device for less motion, every duration becomes `1ms`, so anything timed with these tokens jumps to its end state with no extra code.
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
  font-size: var(--qds-font-size-base);
}

.card:focus-visible {
  outline: 2px solid var(--qds-color-focus-ring);
}
```

### Motion

Use a duration with an easing, and animate only `transform` and `opacity`, which don't cause layout:

```css
.button {
  transition: transform var(--qds-duration-fast) var(--qds-easing-standard);
}

.button:active {
  transform: translateY(1px);
}
```

With reduced motion on, the durations are `1ms` rather than `0`, so `transitionend` and `animationend` still fire. Three things the tokens can't do for you:

- **Looping animations.** At `1ms` a loop would flash. Turn it off in your own `prefers-reduced-motion` rule.
- **Scroll-driven animations.** They follow the scroll position and ignore durations, so turn them off the same way.
- **Focus.** Never put a transition on a focus outline. It should show at once.

## Use it in Figma

`tokens.css` is the source, and the Figma variables are generated from it. The JSON files in [`figma/`](figma) cover color in light and dark, spacing, radius, font size, font weight, font family and duration. They aren't in the npm package.

To import them, open the Variables view in Figma:

1. Create a collection named `Color`, then drag in `figma/color/light.json` and `figma/color/dark.json` together. Each file becomes a mode with the same name.
2. Create a collection named `Scale`, then drag in `figma/scale/default.json`.

Figma lists this import for paid and Education plans, not the free Starter plan. Names follow the CSS: `--qds-color-brand-hover` becomes `color/brand-hover`.

After changing a token, run `npm run figma`. Then, in Figma, right-click each mode, choose **Import mode** and pick its file. Figma says this updates variables whose names match, so check that new tokens appear, and add any missing ones by hand.

Five things differ from the CSS:

- Sizes are in px, at 16px to 1rem, because Figma doesn't import rem.
- Font families have only the first name in each stack.
- The `--qds-hsl-*` channels are left out because they repeat the palette for Tailwind, and `--qds-shadow-subtle` is left out because Figma variables can't hold a shadow.
- `--qds-line-height-*` and `--qds-letter-spacing-*` are left out because Figma reads number variables as px. Set them as percentages in text styles: `1.2` is 120% and `0.04em` is 4%.
- Durations are plain numbers, in seconds, and have no reduced-motion values. Figma's docs list a duration type, but importing it gave an error. `--qds-easing-*` is left out because Figma's [supported types](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables) don't include easing curves.

## Test

```sh
npm test
```

The tests use Node's built-in test runner (Node 20 or later), with no dependencies. They check that:

- the light theme defines all 96 tokens, each with the `--qds-` prefix and none declared twice;
- every color token has a dark value, and dark mode only overrides tokens that exist in light;
- the space and font-size scales use `rem` and each step is larger than the last;
- line heights are unitless, letter spacing uses `em`, and each step is larger than the last;
- durations are whole milliseconds, each longer than the last, and easings are valid curves;
- reduced motion cuts every duration to `1ms`;
- text and surface pairs, including success text on `success-soft`, meet WCAG AA 4.5:1 contrast in both light and dark;
- focus rings meet WCAG AA 3:1 contrast on every surface in both light and dark;
- the Figma files match `tokens.css`.

GitHub Actions runs them on every push to `main` and on every pull request.

The contrast checks have caught two failures so far:

- Light `--qds-hsl-accent-foreground` on `--qds-hsl-accent` was 3.48:1. Version 0.1.1 darkens it to 4.64:1.
- Light `--qds-hsl-primary-foreground` on `--qds-hsl-primary` was 2.68:1. Version 0.1.2 darkens the green to reach 5.74:1.

## License

MIT
