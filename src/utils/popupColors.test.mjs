import test from "node:test";
import assert from "node:assert/strict";
import { contrast, popupColors, runColor } from "./popupColors.js";

test("the ready sets, and the button's text by contrast", () => {
  const green = popupColors({ colors: "green" });
  assert.equal(green.bg, "#15201a");
  assert.equal(green.text, "#eef3e6");
  assert.equal(green.btn, "#4fdb86");
  assert.equal(green.buttonText, "#070b14");
  assert.equal(popupColors({ colors: "light" }).buttonText, "#ffffff");
  assert.equal(popupColors({ colors: "gold" }).bg, "#e8c96a");
  assert.equal(popupColors({ colors: "gold" }).buttonText, "#ffffff");
});

test("own colours, and a missing or broken one falls back to the green set", () => {
  const own = popupColors({ colors: "own", own_bg: "#000000", own_text: "#ffffff", own_button: "red" });
  assert.equal(own.bg, "#000000");
  assert.equal(own.text, "#ffffff");
  assert.equal(own.btn, "#4fdb86");
});

test("the softer text stays readable", () => {
  const green = popupColors({ colors: "green" });
  assert.notEqual(green.soft, green.text);
  assert.ok(contrast(green.soft, green.bg) >= 4.5);
  // Too little room to be quieter: the text colour itself
  const tight = popupColors({ colors: "own", own_bg: "#ffffff", own_text: "#767676", own_button: "#000000" });
  assert.equal(tight.soft, "#767676");
});

test("gold and green take the shade that reads on the background", () => {
  assert.equal(runColor("gold", "#070b14"), "#e8c96a");
  assert.equal(runColor("green", "#15201a"), "#4fdb86");
  assert.equal(runColor("gold", "#ffffff"), "#8a6512");
  assert.equal(runColor("green", "#ffffff"), "#14794a");
  assert.equal(runColor("gold", "#e8c96a"), "#5f4200");
  assert.equal(runColor("#ff0000", "#ffffff"), "#ff0000");
});

test("any other colour is ignored", () => {
  for (const color of [undefined, "red", "#fff", "#ff0000;x", "url(x)", "constructor"]) {
    assert.equal(runColor(color, "#070b14"), undefined, String(color));
  }
});
