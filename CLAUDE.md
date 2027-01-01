# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
npm test                                        # all tests
npm run figma                                   # regenerate figma/ from tokens.css
node --test --test-name-pattern="WCAG"          # one test, matched by name
```

There is no lint or install step: no dependencies, and `tokens.css` ships to npm as written. Tests need Node 20 or later; CI runs them on Node 22 for every PR and push to `main`. When Claude finishes with code that differs from `main`, a hook (`.claude/hooks/test-on-stop.mjs`) runs the tests and sends Claude back if they fail.

## Architecture

The whole package is one file, `tokens.css`: a set of `--qds-*` custom properties used by three sites on different stacks: quintonjason.com (Gatsby), learn.quintonjason.com (Astro) and Transcript Grading (TypeScript, Tailwind). Each imports `quebert-design-system/tokens.css` once and aliases the values locally, so token names are the public API.

**Tokens only.** Don't add resets, element styles, layout rules or components. Shared component styles are added only when more than one product needs the same implementation.

**Two color layers, one palette.** `--qds-color-*` holds ready-to-use values for plain CSS. `--qds-hsl-*` holds bare HSL channels (`125 53% 30%`, no `hsl()`) named for shadcn/ui-style Tailwind themes. They are separate hand-written values, and nothing checks that they agree, so a palette change usually means editing both layers in both themes. The names don't map one to one: `color-accent` is blue, while `hsl-accent` is a pale green surface.

**Themes.** Light values are in `:root`. Dark values are in one block for `:root[data-theme="dark"]`, `:root.dark` and `.dark`; keep all three selectors, since the sites switch themes differently. Every color and HSL token needs a dark value. Every other token except the shadow is light-only.

**Reduced motion.** A `prefers-reduced-motion: reduce` block at the end of `tokens.css` sets every duration to `1ms`. A new duration needs a value there too. It comes after `:root` so it wins, and it isn't counted as a theme.

## Changing tokens

- After any token change, run `npm run figma` and include the updated `figma/` files; a test fails if they are out of date. Never edit those files by hand. A new token group must be added to `GROUPS` or `SKIPPED` in `scripts/export-figma.mjs`.
- Adding or removing a token also means updating the hard-coded count (96) in `test/tokens.test.js`, and the total and group table in `README.md`. Space, font-size, line-height, letter-spacing, duration and easing tokens also have their own counts in the tests, and all but easing must be declared smallest to largest.
- `font-size-*` matches Tailwind's default `text-*` sizes, so the Tailwind site and the plain CSS sites agree. It sets sizes only. `line-height-*` is separate and uses the sites' own values, not Tailwind's `leading-*`.
- Renaming or removing a token breaks the sites that use it. They depend on `^0.1.0`, so they accept any `0.1.x` release but not `0.2.0`. Put breaking changes in a new minor version.
- The tests parse `tokens.css` with regexes and read only the first `:root {` block and the first dark block, each up to its first `}`. The reduced-motion block has its own test. Tokens declared anywhere else aren't tested.

## Look at it

Passing tests don't show how a color looks. After changing any color, HSL, shadow or motion token, and before calling the work done or opening a pull request:

1. Open `preview.html` in a browser. It shows light and dark side by side, on every surface.
2. For motion, press **Play motion**, then again with reduced motion on (DevTools, Rendering tab): the bars should jump, not slide.
3. Compare it with the old values from `main`, at 1200px and 375px, and Tab through the buttons to see the focus ring.
4. Say what you looked at. If you couldn't open it, say the change wasn't checked visually.

If the token you changed isn't on the page, add it. `preview.html` is not in the `files` list in `package.json`, so it doesn't ship to npm.

## Contrast tests

Text must meet WCAG AA 4.5:1 on its surface in both themes, but only pairs listed in `hexPairs` and `hslPairs` are checked. Add new text and surface pairs there. A hex pair is silently skipped if either value isn't a hex color.

Success text (4.5:1, also on `color-success-soft`) and both focus rings (3:1) have their own tests, which check every surface and blend translucent values over it.

Known gap: this light-theme pair is left out of the tests because it is below 4.5:1. Sites should not put text on `color-brand` in light mode; use `color-brand-fill` instead.

| Pair | Ratio |
|---|---|
| `color-inverse-text` on `color-brand` | 2.62:1 |

For white text on green, use `color-brand-fill` (5.75:1), which is `color-brand-strong` in light mode and `color-brand` with dark text in dark mode. Light `hsl-primary` is the same green, so it is darker than `color-brand` on purpose.
