import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../tokens.css", import.meta.url), "utf8");

// Split tokens.css into its light (:root) and dark theme blocks.
function block(selectorStart) {
  const start = css.indexOf(selectorStart);
  assert.notEqual(start, -1, `missing block: ${selectorStart}`);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

function declarations(body) {
  const out = [];
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out.push([m[1], m[2].trim()]);
  return out;
}

const light = declarations(block(":root {"));
const dark = declarations(block(':root[data-theme="dark"]'));
const lightMap = new Map(light);
const darkMap = new Map(dark);

test("light theme defines 96 tokens", () => {
  assert.equal(light.length, 96);
});

test("every token uses the --qds- prefix", () => {
  for (const [name] of [...light, ...dark]) assert.match(name, /^--qds-/, name);
});

test("no token is declared twice in the same theme", () => {
  for (const decls of [light, dark]) {
    const names = decls.map(([n]) => n);
    assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
  }
});

test("dark theme only overrides tokens that exist in light", () => {
  for (const [name] of dark) assert.ok(lightMap.has(name), `${name} has no light value`);
});

test("every color token has a dark value", () => {
  const themed = light.map(([n]) => n).filter((n) => /^--qds-(color|hsl)-/.test(n));
  for (const name of themed) assert.ok(darkMap.has(name), `${name} has no dark value`);
});

test("dark selectors cover data-theme and the .dark class", () => {
  assert.ok(css.includes(':root[data-theme="dark"]'));
  assert.ok(css.includes(":root.dark"));
  assert.match(css, /^\.dark\s*\{/m);
});

test("space and font-size scales are in rem and ascend", () => {
  for (const [prefix, count] of [["--qds-space-", 15], ["--qds-font-size-", 9]]) {
    const steps = light.filter(([n]) => n.startsWith(prefix));
    assert.equal(steps.length, count, `${prefix}* count`);
    let previous = 0;
    for (const [name, value] of steps) {
      assert.match(value, /^\d*\.?\d+rem$/, name);
      assert.ok(parseFloat(value) > previous, `${name} is not larger than the step before it`);
      previous = parseFloat(value);
    }
  }
});

test("line heights are unitless, letter spacing is in em, and both ascend", () => {
  for (const [prefix, format] of [["--qds-line-height-", /^\d*\.?\d+$/], ["--qds-letter-spacing-", /^\d*\.?\d+em$/]]) {
    const steps = light.filter(([n]) => n.startsWith(prefix));
    assert.equal(steps.length, 3, `${prefix}* count`);
    let previous = 0;
    for (const [name, value] of steps) {
      assert.match(value, format, name);
      assert.ok(parseFloat(value) > previous, `${name} is not larger than the step before it`);
      previous = parseFloat(value);
    }
  }
});

test("durations are whole milliseconds and ascend", () => {
  const steps = light.filter(([n]) => n.startsWith("--qds-duration-"));
  assert.equal(steps.length, 4);
  let previous = 0;
  for (const [name, value] of steps) {
    assert.match(value, /^\d+ms$/, name);
    assert.ok(parseInt(value) > previous, `${name} is not larger than the step before it`);
    previous = parseInt(value);
  }
});

test("easings are cubic-bezier curves with x values from 0 to 1", () => {
  const curves = light.filter(([n]) => n.startsWith("--qds-easing-"));
  assert.equal(curves.length, 4);
  for (const [name, value] of curves) {
    const points = value.match(/^cubic-bezier\(([^)]+)\)$/)?.[1].split(",").map(Number);
    assert.equal(points?.length, 4, name);
    assert.ok(points.every(Number.isFinite), name);
    // CSS drops the whole declaration if an x value is outside this range.
    for (const x of [points[0], points[2]]) assert.ok(x >= 0 && x <= 1, name);
  }
});

test("reduced motion cuts every duration to 1ms and changes nothing else", () => {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
  // After the base values, or they would win.
  assert.ok(start > css.indexOf("--qds-duration-"));
  const reduced = declarations(css.slice(css.indexOf(":root {", start), css.indexOf("}", start)));
  const durations = light.map(([n]) => n).filter((n) => n.startsWith("--qds-duration-"));
  assert.deepEqual(reduced, durations.map((name) => [name, "1ms"]));
});

test("space-N is N quarter-rems, and space-N-5 is N and a half", () => {
  for (const [name, value] of light) {
    const step = name.match(/^--qds-space-(\d+(?:-5)?)$/);
    if (step) assert.equal(parseFloat(value), Number(step[1].replace("-", ".")) / 4, name);
  }
});

// WCAG 2.x contrast for text on its surface.
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function hslToRgb(value) {
  const [h, s, l] = value.split(/\s+/).map(parseFloat);
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}

function luminance([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const hexPairs = [
  ["--qds-color-ink", "--qds-color-surface"],
  ["--qds-color-text", "--qds-color-surface"],
  ["--qds-color-muted", "--qds-color-surface"],
  ["--qds-color-text", "--qds-color-surface-soft"],
  ["--qds-color-muted", "--qds-color-surface-soft"],
  ["--qds-color-inverse-text", "--qds-color-brand-strong"],
  ["--qds-color-inverse-text", "--qds-color-brand-hover"],
  ["--qds-color-inverse-text", "--qds-color-brand-fill"],
  ["--qds-color-inverse-text", "--qds-color-brand-fill-hover"],
  ["--qds-color-code-text", "--qds-color-code-surface"],
  ["--qds-color-footer-text", "--qds-color-footer-surface"],
];

const hslPairs = [
  ["--qds-hsl-foreground", "--qds-hsl-background"],
  ["--qds-hsl-card-foreground", "--qds-hsl-card"],
  ["--qds-hsl-popover-foreground", "--qds-hsl-popover"],
  ["--qds-hsl-muted-foreground", "--qds-hsl-muted"],
  ["--qds-hsl-secondary-foreground", "--qds-hsl-secondary"],
  ["--qds-hsl-accent-foreground", "--qds-hsl-accent"],
  ["--qds-hsl-primary-foreground", "--qds-hsl-primary"],
  ["--qds-hsl-destructive-foreground", "--qds-hsl-destructive"],
];

for (const [theme, map] of [["light", lightMap], ["dark", new Map([...lightMap, ...darkMap])]]) {
  test(`${theme}: text pairs meet WCAG AA 4.5:1`, () => {
    for (const [fg, bg] of hexPairs) {
      const f = map.get(fg);
      const b = map.get(bg);
      if (!f.startsWith("#") || !b.startsWith("#")) continue; // translucent values need a backdrop
      const ratio = contrast(hexToRgb(f), hexToRgb(b));
      assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
    }
    for (const [fg, bg] of hslPairs) {
      const ratio = contrast(hslToRgb(map.get(fg)), hslToRgb(map.get(bg)));
      assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
    }
  });
}

// Resolve a hex or rgb(r g b / a) color to RGB, blending any alpha over a backdrop.
function resolve(value, backdrop) {
  if (value.startsWith("#")) return hexToRgb(value);
  const m = value.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/);
  assert.ok(m, `unsupported color: ${value}`);
  const alpha = Number(m[4] ?? 1);
  return [1, 2, 3].map((i) => Number(m[i]) * alpha + backdrop[i - 1] * (1 - alpha));
}

const surfaces = ["--qds-color-surface", "--qds-color-surface-soft", "--qds-color-surface-raised"];
const hslSurfaces = ["--qds-hsl-background", "--qds-hsl-card", "--qds-hsl-popover"];

for (const [theme, map] of [["light", lightMap], ["dark", new Map([...lightMap, ...darkMap])]]) {
  test(`${theme}: success text meets WCAG AA 4.5:1 on every surface and on success-soft`, () => {
    for (const name of surfaces) {
      const surface = hexToRgb(map.get(name));
      const success = resolve(map.get("--qds-color-success"), surface);
      const soft = resolve(map.get("--qds-color-success-soft"), surface);
      for (const [label, bg] of [[name, surface], [`success-soft over ${name}`, soft]]) {
        const ratio = contrast(success, bg);
        assert.ok(ratio >= 4.5, `--qds-color-success on ${label}: ${ratio.toFixed(2)}:1`);
      }
    }
  });

  // WCAG 1.4.11: focus indicators need 3:1 against what is behind them.
  test(`${theme}: focus rings meet WCAG AA 3:1 on every surface`, () => {
    for (const name of surfaces) {
      const surface = hexToRgb(map.get(name));
      const ratio = contrast(resolve(map.get("--qds-color-focus-ring"), surface), surface);
      assert.ok(ratio >= 3, `--qds-color-focus-ring on ${name}: ${ratio.toFixed(2)}:1`);
    }
    for (const name of hslSurfaces) {
      const ratio = contrast(hslToRgb(map.get("--qds-hsl-ring")), hslToRgb(map.get(name)));
      assert.ok(ratio >= 3, `--qds-hsl-ring on ${name}: ${ratio.toFixed(2)}:1`);
    }
  });
}
