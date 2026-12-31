import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("..", import.meta.url));

// Class names the design tokens in tailwind.config.js replaced; each hit means a stray ad-hoc class
const BANNED = [
  // shape === "rounded" is a footer icon shape's name, not a class
  [/(?<![\w-])(?<!shape === ")rounded(?!(?:-(?:t|b|l|r|tl|tr|bl|br|s|e|ss|se|es|ee))?-(?:tag|control|tile|panel|full|none)(?![\w-]))/, "radius: use rounded-tag/control/tile/panel/full"],
  [/(?<![\w-])shadow-(?:(?:xs|sm|md|lg|xl|2xl|inner)(?![\w-])|(?:black|action)\/|\[)/, "shadow: use shadow-raise/float/glow or none"],
  [/(bg|border)-white\//, "white tint: use bg-tint-N or border-hairline(-strong)"],
  [/text-fg-secondary\/|text-line-control/, "faint text: use text-fg-muted"],
  [/text-\[(8|9|10)px\]/, "small text: use text-[11px] or text-xs"],
  [/(?<![\w-])(?:bg|text|border|from|via|to|ring|fill|stroke|outline|decoration)-\[#/, "hex colour: add a token in tailwind.config.js"],
  [/(?<![\w-])(?:bg|text|border|from|via|to|ring|fill|stroke|outline|decoration)-(?:gray|zinc|slate|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d/, "palette colour: use a design token"],
];

test("source files use the design tokens, not ad-hoc classes", () => {
  const hits = [];
  for (const rel of readdirSync(SRC, { recursive: true })) {
    if (!/\.(js|jsx|css)$/.test(rel)) continue;
    readFileSync(join(SRC, rel), "utf8").split("\n").forEach((line, i) => {
      for (const [re, msg] of BANNED) if (re.test(line)) hits.push(`src/${rel}:${i + 1} ${msg}`);
    });
  }
  assert.deepEqual(hits, []);
});
