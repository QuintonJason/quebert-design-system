import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildFigmaFiles } from "../scripts/export-figma.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("tokens.css");
const built = buildFigmaFiles(css);
const [light, dark, scale] = ["figma/color/light.json", "figma/color/dark.json", "figma/scale/default.json"].map(
  (path) => JSON.parse(read(path)),
);

test("committed Figma files match tokens.css (if not, run: npm run figma)", () => {
  for (const [path, tokens] of Object.entries(built)) {
    assert.deepEqual(JSON.parse(read(path)), tokens, `${path} is out of date: run npm run figma`);
  }
});

test("Figma files cover every token except HSL channels, the shadow, line heights, letter spacing and easings", () => {
  const exported = [light, scale].flatMap((file) =>
    Object.entries(file).flatMap(([group, tokens]) => Object.keys(tokens).map((key) => `--qds-${group}-${key}`)),
  );
  const root = css.slice(css.indexOf(":root {"), css.indexOf("}"));
  const expected = [...root.matchAll(/(--qds-[\w-]+)\s*:/g)]
    .map((m) => m[1])
    .filter((name) => !/^--qds-(hsl|shadow|line-height|letter-spacing|easing)-/.test(name));
  assert.deepEqual(exported.sort(), expected.sort());
});

// Figma drops any variable that is missing from one of the files imported together.
test("light and dark Figma files have the same tokens", () => {
  assert.deepEqual(Object.keys(dark.color), Object.keys(light.color));
});

// A fixture, so changing a real token doesn't break the conversion tests.
const fixture = `:root {
  --qds-color-surface: #ffffff;
  --qds-color-header: rgb(255 255 255 / 0.92);
  --qds-hsl-card: 0 0% 100%;
  --qds-font-mono: "JetBrains Mono", Consolas, monospace;
  --qds-font-size-sm: 0.875rem;
  --qds-font-weight-bold: 700;
  --qds-line-height-tight: 1.2;
  --qds-letter-spacing-wide: 0.04em;
  --qds-space-4: 1rem;
  --qds-radius-pill: 9999px;
  --qds-shadow-subtle: 0 1px 2px #000000;
  --qds-duration-fast: 150ms;
  --qds-easing-standard: cubic-bezier(0.2, 0, 0, 1);
}
:root[data-theme="dark"] {
  --qds-color-surface: #08140d;
}`;

test("Figma values are converted correctly", () => {
  const white = { colorSpace: "srgb", components: [1, 1, 1], alpha: 1, hex: "#ffffff" };
  const header = { $type: "color", $value: { ...white, alpha: 0.92 } };
  const darkSurface = { colorSpace: "srgb", components: [0.031373, 0.078431, 0.05098], alpha: 1, hex: "#08140d" };
  const px = (value) => ({ $type: "dimension", $value: { value, unit: "px" } });
  assert.deepEqual(buildFigmaFiles(fixture), {
    "figma/color/light.json": { color: { surface: { $type: "color", $value: white }, header } },
    "figma/color/dark.json": { color: { surface: { $type: "color", $value: darkSurface }, header } },
    "figma/scale/default.json": {
      font: { mono: { $type: "fontFamily", $value: "JetBrains Mono" } },
      "font-size": { sm: px(14) },
      "font-weight": { bold: { $type: "number", $value: 700 } },
      space: { 4: px(16) },
      radius: { pill: px(9999) },
      duration: { fast: { $type: "duration", $value: { value: 0.15, unit: "s" } } },
    },
  });
});

test("the Figma export rejects tokens it can't convert", () => {
  const withChange = (from, to) => () => buildFigmaFiles(fixture.replace(from, to));
  assert.throws(withChange("--qds-space-4", "--qds-motion-4"), /new group/);
  assert.throws(withChange("#ffffff", "oklch(70% 0.2 145)"), /unsupported color/);
  assert.throws(withChange("1rem", "1em"), /unsupported dimension/);
  assert.throws(withChange("700", "bold"), /unsupported font weight/);
  assert.throws(withChange("150ms", "0.15s"), /unsupported duration/);
});
