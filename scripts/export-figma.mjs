// Generate the Figma variable files in figma/ from tokens.css.
// Run with: npm run figma
//
// Figma imports DTCG JSON, one file per mode:
// https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables
// It creates a variable only when the token is in every file imported together,
// so themed colors and single-mode scales go in separate collections.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROOT_FONT_SIZE = 16;

// Left out on purpose: hsl-* repeats the color palette as Tailwind channels, and
// Figma variables can't hold a shadow. Figma reads a number variable as px, so a
// line height of 1.2 or a letter spacing in em would come out wrong: set those
// as percentages in Figma text styles. Figma's list of supported types has no
// easing curve.
const SKIPPED = ["hsl", "shadow", "line-height", "letter-spacing", "easing"];

function declarations(css, selectorStart) {
  const start = css.indexOf(selectorStart);
  if (start === -1) throw new Error(`missing block: ${selectorStart}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return [...body.matchAll(/--qds-([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
}

function color(value) {
  const hex = value.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  const rgb = value.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/);
  if (!hex && !rgb) throw new Error(`unsupported color: ${value}`);
  const channels = hex ? hex.slice(1).map((c) => parseInt(c, 16)) : rgb.slice(1, 4).map(Number);
  return {
    $type: "color",
    $value: {
      colorSpace: "srgb",
      components: channels.map((c) => Number((c / 255).toFixed(6))),
      alpha: Number(rgb?.[4] ?? 1),
      hex: `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`,
    },
  };
}

// Figma accepts only px.
function dimension(value) {
  const m = value.match(/^(\d*\.?\d+)(rem|px)$/);
  if (!m) throw new Error(`unsupported dimension: ${value}`);
  return { $type: "dimension", $value: { value: Number(m[1]) * (m[2] === "rem" ? ROOT_FONT_SIZE : 1), unit: "px" } };
}

// Figma accepts one family name, not a fallback stack.
function fontFamily(value) {
  return { $type: "fontFamily", $value: value.split(",")[0].trim().replace(/^"|"$/g, "") };
}

// Figma doesn't import the DTCG fontWeight type, but a number works as a weight.
function fontWeight(value) {
  if (!/^[1-9]00$/.test(value)) throw new Error(`unsupported font weight: ${value}`);
  return { $type: "number", $value: Number(value) };
}

// A plain number, in seconds: importing the DTCG duration type gives an error.
function duration(value) {
  const m = value.match(/^(\d+)ms$/);
  if (!m) throw new Error(`unsupported duration: ${value}`);
  return { $type: "number", $value: Number(m[1]) / 1000 };
}

// "font-size" and "font-weight" come before "font" so the longer prefix wins.
const GROUPS = {
  color,
  space: dimension,
  radius: dimension,
  "font-size": dimension,
  "font-weight": fontWeight,
  font: fontFamily,
  duration,
};

function split(name) {
  const group = [...Object.keys(GROUPS), ...SKIPPED].find((g) => name.startsWith(`${g}-`));
  if (!group) throw new Error(`--qds-${name} is in a new group: add it to GROUPS or SKIPPED`);
  return [group, name.slice(group.length + 1)];
}

function toTokens(decls, include) {
  const out = {};
  for (const [name, value] of decls) {
    const [group, key] = split(name);
    if (SKIPPED.includes(group) || !include(group)) continue;
    (out[group] ??= {})[key] = GROUPS[group](value);
  }
  return out;
}

/** Map each output path, relative to the repo root, to its token object. */
export function buildFigmaFiles(css) {
  const light = declarations(css, ":root {");
  const dark = declarations(css, ':root[data-theme="dark"]');
  const themed = (group) => group === "color";
  // Dark falls back to light, as in the browser.
  const darkResolved = [...new Map([...light, ...dark])];
  return {
    "figma/color/light.json": toTokens(light, themed),
    "figma/color/dark.json": toTokens(darkResolved, themed),
    "figma/scale/default.json": toTokens(light, (group) => !themed(group)),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL("../", import.meta.url);
  const css = readFileSync(new URL("tokens.css", root), "utf8");
  for (const [path, tokens] of Object.entries(buildFigmaFiles(css))) {
    const url = new URL(path, root);
    mkdirSync(new URL("./", url), { recursive: true });
    writeFileSync(url, `${JSON.stringify(tokens, null, 2)}\n`);
    console.log(`wrote ${path}`);
  }
}
