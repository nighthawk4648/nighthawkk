import test from "node:test";
import assert from "node:assert/strict";
import { BOX_SANDBOX, boxSrc, isBadge, isOneColour, linkGroups, svgSrc } from "./socialLook.js";

test("svgSrc keeps the drawing and leaves nothing that could break out of url()", () => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox="0 0 24 24"><path transform="rotate(3)" d="M0 0h1"/></svg>`;
  const prefix = "data:image/svg+xml,";
  const src = svgSrc(svg);
  assert.ok(src.startsWith(prefix));
  assert.doesNotMatch(src.slice(prefix.length), /["'()<>\s]/);
  assert.equal(decodeURIComponent(src.slice(prefix.length)), svg);
});

test("a drawing without colours of its own takes the icons' colour", () => {
  const oneColour = [
    `<svg><path d="M0 0h1"/></svg>`,
    `<svg fill="currentColor"><path d="M0 0h1"/></svg>`,
    `<svg fill="none" stroke="currentColor" stroke-width="2"></svg>`,
    `<svg><path fill="none" fill-rule="evenodd"/></svg>`,
    `<svg fill="inherit" stroke="transparent"></svg>`,
  ];
  for (const svg of oneColour) assert.equal(isOneColour(svg), true, svg);
});

test("a drawing with colours of its own keeps them", () => {
  const coloured = [
    `<svg fill="#ff0000"></svg>`,
    `<svg><path stroke='red'/></svg>`,
    `<svg><path fill=white /></svg>`,
    `<svg><path style="fill: #000"/></svg>`,
    `<svg><linearGradient id="g"><stop stop-color="#f00"/></linearGradient><path fill="url(#g)"/></svg>`,
    `<svg><style>.a{}</style></svg>`,
    `<svg><image href="data:image/png;base64,AA"/></svg>`,
  ];
  for (const svg of coloured) assert.equal(isOneColour(svg), false, svg);
});

test("a box that runs a script never shares the page's origin", () => {
  assert.equal(BOX_SANDBOX, "allow-scripts allow-popups allow-popups-to-escape-sandbox");
  assert.doesNotMatch(BOX_SANDBOX, /allow-same-origin/);
});

test("the box holds the code, opens links outside and matches the text to its background", () => {
  const src = boxSrc("<script>go()</script>", "none");
  // A page of its own, not a srcdoc, which could read the address around it
  assert.ok(src.startsWith("data:text/html;charset=utf-8,"));
  const doc = decodeURIComponent(src.slice(src.indexOf(",") + 1));
  assert.ok(doc.endsWith("<script>go()</script>"));
  assert.match(doc, /color:#eef3e6/);
  assert.match(boxSrc("x", "light"), /color%3A%2315201a/);
});

test("only badges and code go in the badge row", () => {
  assert.equal(isBadge({ type: "badge" }), true);
  assert.equal(isBadge({ type: "code" }), true);
  assert.equal(isBadge({ type: "network" }), false);
  assert.equal(isBadge({ type: "icon" }), false);
});

test("neighbouring pieces with the same link share one link", () => {
  const a = "https://a.example";
  const pieces = [{ img: "i", a }, { t: "one", a }, { br: true }, { t: "two" }, { t: "three", a }];
  assert.deepEqual(linkGroups(pieces), [
    { a, pieces: [pieces[0], pieces[1]] },
    { a: undefined, pieces: [pieces[2], pieces[3]] },
    { a, pieces: [pieces[4]] },
  ]);
  assert.deepEqual(linkGroups([]), []);
});

test("half an emoji does not break the footer", () => {
  assert.doesNotThrow(() => svgSrc("<svg>\ud800</svg>"));
  assert.doesNotThrow(() => boxSrc("\ud800", "none"));
});

test("long runs of spaces do not slow isOneColour down", () => {
  const start = performance.now();
  isOneColour(`<svg fill=${" ".repeat(19900)}`);
  assert.ok(performance.now() - start < 100);
});
