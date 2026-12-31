import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { barFor, barScript, closeBar, showNewRound, siteInfo } from "./siteInfo.js";

const memory = (items = {}) => () => ({
  getItem: (key) => items[key] ?? null,
  setItem: (key, value) => {
    items[key] = String(value);
  },
});
const blocked = () => {
  throw new Error("denied");
};

test("no answer or empty fields: today's texts, no bar, no WhatsApp", () => {
  const defaults = {
    bar: null,
    whatsappUrl: "",
    email: "support@sketchshaper.com",
    shareImage: "",
    footerText:
      "A curated cloud library of 1000+ textures and SketchUp-ready 3D models crafted by architectural visualization experts.",
    googleText:
      "Discover free and pro SketchUp 3D models, high-quality textures, and helpful plugins for your next creative project.",
  };
  assert.deepEqual(siteInfo(undefined), defaults);
  assert.deepEqual(siteInfo(null), defaults);
  assert.deepEqual(siteInfo({ bar: null, whatsapp: "", email: "", share_image: "", footer_text: "", google_text: "" }), defaults);
});

test("what the server has wins, field by field", () => {
  const bar = { round: 1, text: "Hello" };
  const info = siteInfo({ bar, share_image: "card.jpg", footer_text: "Footer" });
  assert.equal(info.bar, bar);
  assert.equal(info.shareImage, "card.jpg");
  assert.equal(info.footerText, "Footer");
  assert.equal(info.email, "support@sketchshaper.com");
  assert.equal(siteInfo({ email: "hello@example.com", google_text: "Google" }).email, "hello@example.com");
  assert.equal(siteInfo({ google_text: "Google" }).googleText, "Google");
});

test("WhatsApp: an address only from 8 to 15 digits", () => {
  assert.equal(siteInfo({ whatsapp: "447700900000" }).whatsappUrl, "https://wa.me/447700900000");
  for (const bad of [undefined, null, "", "1234567", "1234567890123456", "+447700900000", "44 7700 900000", "4477009000/x"]) {
    assert.equal(siteInfo({ whatsapp: bad }).whatsappUrl, "", String(bad));
  }
});

test("which bar a visitor and a member get", () => {
  const today = "2027-01-07";
  const bar = { who: "free", pro_text: "Happy New Year", last_day: today };
  assert.equal(barFor(bar, { member: false, today }), "full", "the last day counts");
  assert.equal(barFor(bar, { member: true, today }), "member");
  assert.equal(barFor({ ...bar, pro_text: "" }, { member: true, today }), null);
  assert.equal(barFor({ ...bar, who: "all" }, { member: true, today }), "full");
  assert.equal(barFor({ ...bar, last_day: null }, { member: false, today }), "full");
  assert.equal(barFor(bar, { member: false, today: "2027-01-08" }), null);
  assert.equal(barFor(null, { member: false, today }), null);
});

test("the head script hides only the round that was closed, and takes nothing but an integer", () => {
  const run = (script, storage = memory({ ss_bar: "3" })) => {
    const root = { dataset: {} };
    const localStorage = { getItem: (key) => storage().getItem(key) };
    vm.runInNewContext(script, { localStorage, document: { documentElement: root } });
    return root.dataset.bar;
  };
  const script = barScript({ can_close: true, round: 3 });
  assert.equal(run(script), "closed");
  assert.equal(run(barScript({ can_close: true, round: 4 })), undefined);
  assert.equal(run(script, memory()), undefined);
  assert.equal(run(script, blocked), undefined);
  assert.equal(barScript({ can_close: false, round: 3 }), "");
  assert.equal(barScript(null), "");
  for (const round of ['1");alert(1);("', "3", 1.5, null, undefined]) {
    assert.equal(barScript({ can_close: true, round }), "", String(round));
  }
});

test("the head script hides a bar whose last day is over, and takes nothing but a day", () => {
  const over = (last_day, now) => {
    const root = { dataset: {} };
    vm.runInNewContext(barScript({ last_day }), {
      document: { documentElement: root },
      Date: class extends Date { constructor() { super(now); } },
    });
    return "barOver" in root.dataset;
  };
  assert.equal(over("2027-01-07", "2027-01-07T23:59:59Z"), false);
  assert.equal(over("2027-01-07", "2027-01-08T00:00:00Z"), true);
  for (const last_day of [null, undefined, "", '2027-01-07";alert(1);"', 5]) assert.equal(barScript({ last_day }), "");
});

test("closing is remembered for this round; a newer round shows again", () => {
  const items = {}, root = { dataset: {} };
  closeBar(3, memory(items), root);
  assert.equal(items.ss_bar, "3");
  assert.equal(root.dataset.bar, "closed");
  showNewRound(3, memory(items), root);
  assert.equal(root.dataset.bar, "closed");
  showNewRound(4, memory(items), root);
  assert.equal(root.dataset.bar, undefined);
});

test("blocked storage never throws, and the bar still closes", () => {
  const root = { dataset: {} };
  assert.doesNotThrow(() => closeBar(3, blocked, root));
  assert.doesNotThrow(() => showNewRound(3, blocked, root));
  assert.equal(root.dataset.bar, "closed");
});
