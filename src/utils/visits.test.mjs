import test from "node:test";
import assert from "node:assert/strict";
import { createVisits, endWatcher, isOutsideLink, newId, sendAction, startVisits } from "./visits.js";

const ID = /^[A-Za-z0-9_-]{22}$/;
const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
};

// A page load with a clock and a visibility the test moves by hand
function setup(options = {}) {
  const sent = [];
  const timers = new Map();
  let time = 0;
  let visible = true;
  let nextTimer = 0;
  const clock = {
    now: () => time,
    setInterval: (run, ms) => (timers.set(++nextTimer, { run, ms, at: time + ms }), nextTimer),
    clearInterval: (id) => timers.delete(id),
  };
  const visits = createVisits({
    storage: fakeStorage(),
    clock,
    isVisible: () => visible,
    send: (body) => sent.push(body),
    source: "bing.com",
    ...options,
  });
  const pass = (seconds) => {
    const end = time + seconds * 1000;
    for (;;) {
      const due = [...timers.values()].filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      time = due.at;
      due.at += due.ms;
      due.run();
    }
    time = end;
  };
  const turn = (on) => {
    visible = on;
    visits.visibility();
  };
  const stays = () => sent.filter((e) => e.type === "stay").map((e) => e.seconds);
  return { visits, sent, timers, pass, turn, stays };
}

test("ids are 22 characters, and the visitor id is kept in the browser", () => {
  assert.match(newId(), ID);
  assert.notEqual(newId(), newId());
  const storage = fakeStorage();
  const first = setup({ storage });
  first.visits.open("/");
  const second = setup({ storage });
  second.visits.open("/");
  assert.match(first.sent[0].visitor, ID);
  assert.equal(second.sent[0].visitor, first.sent[0].visitor);
});

test("storage that throws, is missing or holds junk still counts", () => {
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
  for (const storage of [broken, null, fakeStorage({ ss_visitor: "junk" })]) {
    const { visits, sent } = setup({ storage });
    visits.open("/");
    assert.match(sent[0].visitor, ID);
  }
});

test("each new path is a view, the same path is not, and only the first one names the source", () => {
  const { visits, sent } = setup();
  visits.open("/");
  visits.open("/");
  visits.open("/pricing");
  visits.open("/");
  assert.deepEqual(sent.map((e) => [e.type, e.path, e.source]), [
    ["view", "/", "bing.com"],
    ["view", "/pricing", undefined],
    ["view", "/", undefined],
  ]);
  assert.equal(new Set(sent.map((e) => e.view)).size, 3);
});

test("stay is the visible total: every 60 seconds, on hiding, and nothing while hidden", () => {
  const { visits, timers, pass, turn, stays } = setup();
  visits.open("/");
  pass(125);
  assert.deepEqual(stays(), [60, 120]);
  turn(false);
  assert.deepEqual(stays(), [60, 120, 125]);
  assert.equal(timers.size, 0);
  pass(500);
  turn(false);
  visits.pause(); // pagehide after hiding
  assert.deepEqual(stays(), [60, 120, 125]);
  turn(true);
  turn(true);
  assert.equal(timers.size, 1);
  pass(10.9);
  visits.pause();
  assert.deepEqual(stays(), [60, 120, 125, 135]);
});

test("another page sends the old page's time first, and starts from nothing", () => {
  const { visits, sent, pass, stays } = setup();
  visits.open("/");
  pass(7);
  visits.open("/gallery");
  assert.deepEqual(sent.map((e) => e.type), ["view", "stay", "view"]);
  assert.equal(sent[1].view, sent[0].view);
  pass(3);
  visits.pause();
  assert.deepEqual(stays(), [7, 3]);
});

test("a page opened in a hidden tab counts no time until it is seen", () => {
  const { visits, timers, pass, turn, stays } = setup({ isVisible: () => false });
  visits.open("/");
  pass(100);
  turn(true);
  assert.equal(timers.size, 0);
  assert.deepEqual(stays(), []);
});

test("time stops at an hour", () => {
  const { visits, pass, stays } = setup();
  visits.open("/");
  pass(4000);
  assert.equal(stays().at(-1), 3600);
  assert.equal(stays().length, 60);
});

test("a page back from the back/forward cache is a new view without a source", () => {
  const { visits, sent, pass } = setup();
  visits.open("/");
  visits.pause();
  visits.restored();
  assert.deepEqual(sent.map((e) => [e.type, e.path, e.source]), [["view", "/", "bing.com"], ["view", "/", undefined]]);
  assert.notEqual(sent[1].view, sent[0].view);
  pass(5);
  visits.pause();
  assert.equal(sent.at(-1).view, sent[1].view);
});

test("actions go to the current view; the end of a page counts once per view", () => {
  const { visits, sent } = setup();
  visits.action("download"); // before any page
  visits.open("/");
  for (const name of ["read_end", "read_end", "download", "download"]) visits.action(name);
  visits.open("/a");
  visits.action("read_end");
  const views = sent.filter((e) => e.type === "view").map((e) => e.view);
  assert.deepEqual(sent.filter((e) => e.type === "action").map((e) => [e.name, views.indexOf(e.view)]), [
    ["read_end", 0],
    ["download", 0],
    ["download", 0],
    ["read_end", 1],
  ]);
});

test("sendAction does nothing before the count starts, then uses the one count", () => {
  assert.doesNotThrow(() => sendAction("search"));
  const sent = [];
  const options = { storage: null, isVisible: () => false, send: (body) => sent.push(body) };
  const visits = startVisits(options);
  assert.equal(startVisits(options), visits);
  visits.open("/");
  sendAction("search");
  assert.deepEqual(sent.at(-1), { type: "action", view: sent[0].view, name: "search" });
});

test("the end of a page counts only when it was below the screen first", () => {
  const entry = (isIntersecting, top) => ({ isIntersecting, boundingClientRect: { top } });
  let reached = 0;
  const short = endWatcher(() => (reached += 1));
  short([entry(true, 400)]);
  short([entry(false, -200)]); // scrolled past it upwards is not "below"
  short([entry(true, 0)]);
  assert.equal(reached, 0);
  const long = endWatcher(() => (reached += 1));
  long([entry(false, 3000)]);
  long([entry(true, 700)]);
  assert.equal(reached, 1);
});

test("outside links are web links to a host that is not ours", () => {
  const ours = ["sketchshaper.com", "localhost", "res.cloudinary.com"];
  for (const href of ["https://youtube.com/x", "http://notsketchshaper.com/", "https://cloudinary.com/"]) {
    assert.equal(isOutsideLink(href, ours), true, href);
  }
  for (const href of [
    "https://www.sketchshaper.com/a",
    "https://api.sketchshaper.com/api/google/start",
    "http://localhost:3000/",
    "https://res.cloudinary.com/a.jpg",
    "mailto:support@sketchshaper.com",
    "blob:https://youtube.com/1",
    "",
  ]) {
    assert.equal(isOutsideLink(href, ours), false, href);
  }
});
