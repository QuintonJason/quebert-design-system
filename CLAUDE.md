# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
npm test                                        # all tests
node --test --test-name-pattern="WCAG"          # one test, matched by name
```

There is no build, lint or install step: no dependencies, and `tokens.css` ships to npm as written. Tests need Node 20 or later; CI runs them on Node 22 for every PR and push to `main`. When Claude finishes with code that differs from `main`, a hook (`.claude/hooks/test-on-stop.mjs`) runs the tests and sends Claude back if they fail.

## Architecture

The whole package is one file, `tokens.css`: a set of `--qds-*` custom properties used by three sites on different stacks: quintonjason.com (Gatsby), learn.quintonjason.com (Astro) and Transcript Grading (TypeScript, Tailwind). Each imports `quebert-design-system/tokens.css` once and aliases the values locally, so token names are the public API.

**Tokens only.** Don't add resets, element styles, layout rules or components. Shared component styles are added only when more than one product needs the same implementation.

**Two color layers, one palette.** `--qds-color-*` holds ready-to-use values for plain CSS. `--qds-hsl-*` holds bare HSL channels (`124 47% 48%`, no `hsl()`) named for shadcn/ui-style Tailwind themes. They are separate hand-written values, and nothing checks that they agree, so a palette change usually means editing both layers in both themes. The names don't map one to one: `color-accent` is blue, while `hsl-accent` is a pale green surface.

**Themes.** Light values are in `:root`. Dark values are in one block for `:root[data-theme="dark"]`, `:root.dark` and `.dark`; keep all three selectors, since the sites switch themes differently. Every color and HSL token needs a dark value. Space, radius, font and font-size tokens are light-only.

## Changing tokens

- Adding or removing a token also means updating the hard-coded count (69) in `test/tokens.test.js`, and the total and group table in `README.md`. Space and font-size steps also have their own counts in the scale test, and must be declared smallest to largest.
- `font-size-*` matches Tailwind's default `text-*` sizes, so the Tailwind site and the plain CSS sites agree. It sets sizes only, not line heights.
- Renaming or removing a token breaks the sites that use it. They depend on `^0.1.0`, so they accept any `0.1.x` release but not `0.2.0`. Put breaking changes in a new minor version.
- The tests parse `tokens.css` with regexes and read only the first `:root {` block and the first dark block, each up to its first `}`. Tokens declared anywhere else aren't tested.

## Contrast tests

Text must meet WCAG AA 4.5:1 on its surface in both themes, but only pairs listed in `hexPairs` and `hslPairs` are checked. Add new text and surface pairs there. A hex pair is silently skipped if either value isn't a hex color.

Known gap: these light-theme pairs are left out of the tests because they are below 4.5:1. Sites should not put text on `color-brand` in light mode; learn.quintonjason.com maps a local `--color-brand-fill` to `color-brand-strong` for that.

| Pair | Ratio |
|---|---|
| `color-inverse-text` on `color-brand` | 2.62:1 |
| `color-success` as text on `color-surface` | 2.77:1 |

For white text on green, use `color-brand-strong` (5.75:1). Light `hsl-primary` is the same green, so it is darker than `color-brand` on purpose.
